import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { flushMorningDraftSession } from '../../stores/morningDraftSession';
import { requireAppUpdate, useAppUpdateState } from '../../stores/useAppUpdateState';

const finishFirst = ['/me/consent', '/me/health'];
const FIRST_INSTALL_DELAY_MS = 2500;
const FIRST_INSTALL_MAX_WAIT_MS = 3500;
const INPUT_QUIET_MS = 650;
const IDLE_TIMEOUT_MS = 250;

export default function AppUpdatePrompt() {
  const required = useAppUpdateState(state => state.required);
  const [canRegister, setCanRegister] = useState(() => import.meta.env.MODE === 'test' || Boolean(navigator.serviceWorker?.controller));

  useEffect(() => {
    const workers = navigator.serviceWorker;
    if (canRegister || required || !workers) return;
    let active = true;
    let loadedAt: number | undefined;
    let lastInputAt = -Infinity;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idle: number | undefined;
    const cancelSchedule = () => {
      clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      idle = undefined;
    };
    const register = () => {
      if (!active) return;
      cancelSchedule();
      setCanRegister(true);
    };
    const remaining = () => {
      if (loadedAt === undefined) return FIRST_INSTALL_DELAY_MS;
      const earliest = Math.max(loadedAt + FIRST_INSTALL_DELAY_MS, lastInputAt + INPUT_QUIET_MS);
      const target = Math.min(earliest, loadedAt + FIRST_INSTALL_MAX_WAIT_MS);
      return target - performance.now();
    };
    const waitForIdle = () => {
      if (!active) return;
      const delay = remaining();
      if (delay > 0) {
        timer = setTimeout(waitForIdle, delay);
      } else if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(() => {
          idle = undefined;
          // Input can arrive while the idle callback is queued.
          if (remaining() > 0) waitForIdle();
          else register();
        }, { timeout: IDLE_TIMEOUT_MS });
      } else register();
    };
    const afterLoad = () => { loadedAt = performance.now(); waitForIdle(); };
    const onInput = () => { lastInputAt = performance.now(); };
    const onControllerChange = () => { if (workers.controller) register(); };
    window.addEventListener('pointerdown', onInput, true);
    window.addEventListener('keydown', onInput, true);
    workers.addEventListener('controllerchange', onControllerChange);
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, { once: true });
    void workers.getRegistration().then(existing => {
      if (existing) register();
    }).catch(() => undefined);
    return () => {
      active = false;
      window.removeEventListener('load', afterLoad);
      window.removeEventListener('pointerdown', onInput, true);
      window.removeEventListener('keydown', onInput, true);
      workers.removeEventListener('controllerchange', onControllerChange);
      cancelSchedule();
    };
  }, [canRegister, required]);

  return canRegister || required ? <RegisteredUpdatePrompt /> : null;
}

function RegisteredUpdatePrompt() {
  const { pathname } = useLocation();
  const lang = useSettingsStore(state => state.lang);
  const required = useAppUpdateState(state => state.required);
  const activating = useAppUpdateState(state => state.activating);
  const [failed, setFailed] = useState(false);
  const approvedReload = useRef(false);
  const controllerChanged = useRef(false);
  const registration = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, installed) { registration.current = installed; },
    onNeedReload() { /* Reload is gated by the tab-local draft flush below. */ },
  });

  useEffect(() => {
    const workers = navigator.serviceWorker;
    if (!workers) return;
    let controller = workers.controller;
    const observe = () => {
      const previous = controller;
      controller = workers.controller;
      if (!previous || !controller || previous === controller) return;
      controllerChanged.current = true;
      if (approvedReload.current) window.location.reload();
      else requireAppUpdate();
    };
    workers.addEventListener('controllerchange', observe);
    return () => workers.removeEventListener('controllerchange', observe);
  }, []);

  if (!needRefresh && !required) return null;

  const needsFinish = finishFirst.some(route => pathname.startsWith(route));
  const ko = lang === 'ko';
  const title = required ? (ko ? '앱 업데이트가 필요합니다' : 'An app update is required')
    : (ko ? '새 버전이 준비되었습니다' : 'A new version is ready');
  const body = needsFinish ? (ko ? '현재 입력을 완료한 뒤 업데이트해 주세요.' : 'Finish this form before updating.')
    : (ko ? '작성 중인 체크인을 기기에 저장한 뒤 업데이트합니다.' : 'Your check-in draft will be saved before updating.');

  const installUpdate = async () => {
    if (needsFinish || useAppUpdateState.getState().activating) return;
    useAppUpdateState.setState({ activating: true });
    setFailed(false);
    try {
      await flushMorningDraftSession();
      approvedReload.current = true;
      if (controllerChanged.current) {
        window.location.reload();
      } else if (registration.current?.waiting) {
        registration.current.waiting.postMessage({ type: 'SKIP_WAITING' });
      } else if (needRefresh && !registration.current) {
        await updateServiceWorker(true);
      } else {
        const installed = registration.current;
        if (!installed) {
          window.location.reload();
          return;
        }
        await installed.update();
        if (installed.waiting) installed.waiting.postMessage({ type: 'SKIP_WAITING' });
        else if (installed.installing) {
          // The waiting event will expose the new version once its precache is ready.
          approvedReload.current = false;
          useAppUpdateState.setState({ activating: false });
        } else if (!controllerChanged.current) throw new Error('UPDATE_UNAVAILABLE');
      }
    } catch {
      approvedReload.current = false;
      setFailed(true);
      useAppUpdateState.setState({ activating: false });
    }
  };

  return (
    <section className="app-update-prompt" role="status" aria-live="polite" aria-label={title}>
      <div>
        <strong>{title}</strong>
        <span>{body}</span>
        {failed && <span role="alert">{ko ? '초안 저장 또는 업데이트를 완료하지 못했습니다. 다시 시도해 주세요.'
          : 'The draft or update could not be saved. Please try again.'}</span>}
      </div>
      <div className="app-update-prompt__actions">
        {!required && <button type="button" className="app-update-prompt__later" onClick={() => setNeedRefresh(false)} disabled={activating}>
          {ko ? '나중에' : 'Later'}
        </button>}
        <button type="button" className="app-update-prompt__install" onClick={installUpdate} disabled={needsFinish || activating}>
          {activating ? (ko ? '업데이트 중…' : 'Updating…') : (ko ? '지금 업데이트' : 'Update now')}
        </button>
      </div>
    </section>
  );
}
