import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18nStore } from '../../i18n';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';

const protectedDraftRoutes = ['/me/checkin', '/me/consent', '/me/health'];

export default function AppUpdatePrompt() {
  const location = useLocation();
  const lang = useI18nStore((state) => state.lang);
  const partial = useMorningDraftStore(state => state.draft);
  const pending = useOfflineQueueStore(state => state.pendingCount);
  const [updating, setUpdating] = useState(false);
  const automaticUpdateStarted = useRef(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisterError(error) {
      console.error('[PWA] Service worker registration failed', error);
    },
  });

  const protectsUnsavedDraft = Boolean(partial) || pending > 0 || protectedDraftRoutes.some((route) => location.pathname.startsWith(route));
  const isReadOnlyMonitor = location.pathname.startsWith('/staff');

  useEffect(() => {
    if (!needRefresh || !isReadOnlyMonitor || protectsUnsavedDraft || automaticUpdateStarted.current) return;
    automaticUpdateStarted.current = true;
    void updateServiceWorker(true).catch((error) => {
      console.error('[PWA] Automatic monitor update failed', error);
      automaticUpdateStarted.current = false;
    });
  }, [isReadOnlyMonitor, needRefresh, protectsUnsavedDraft, updateServiceWorker]);

  if (!needRefresh) return null;

  const copy = lang === 'ko'
    ? {
      title: '새 버전이 준비되었습니다',
      body: protectsUnsavedDraft
        ? '작성 중인 내용을 보호하기 위해 완료 후 업데이트할 수 있습니다.'
        : '최신 저장 기능과 안정성 개선을 적용할 수 있습니다.',
      update: protectsUnsavedDraft ? '작성 완료 후 업데이트' : '지금 업데이트',
      later: '나중에',
      updating: '업데이트 중…',
    }
    : {
      title: 'A new version is ready',
      body: protectsUnsavedDraft
        ? 'Finish the current form before updating so your draft stays safe.'
        : 'Apply the latest saving and reliability improvements.',
      update: protectsUnsavedDraft ? 'Update after finishing' : 'Update now',
      later: 'Later',
      updating: 'Updating…',
    };

  const installUpdate = async () => {
    if (protectsUnsavedDraft || updating) return;
    setUpdating(true);
    try {
      await updateServiceWorker(true);
    } catch (error) {
      console.error('[PWA] Update activation failed', error);
      setUpdating(false);
    }
  };

  return (
    <section className="app-update-prompt" role="status" aria-live="polite" aria-label={copy.title}>
      <div>
        <strong>{copy.title}</strong>
        <span>{copy.body}</span>
      </div>
      <div className="app-update-prompt__actions">
        <button
          type="button"
          className="app-update-prompt__later"
          onClick={() => setNeedRefresh(false)}
          disabled={updating}
        >
          {copy.later}
        </button>
        <button
          type="button"
          className="app-update-prompt__install"
          onClick={installUpdate}
          disabled={protectsUnsavedDraft || updating}
        >
          {updating ? copy.updating : copy.update}
        </button>
      </div>
    </section>
  );
}
