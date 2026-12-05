import { useCallback, useEffect, useRef, useState } from 'react';
import { MORNING_INTAKE_VERSION, type MorningResponse } from '../../../shared/protocol/contracts';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { useAppUpdateState } from '../../stores/useAppUpdateState';
import { saveMorningDraft, type MorningDraft } from '../../utils/encryptedMorningDraft';
import { getTodayStr } from '../../utils/storage';
import type { BodyConditionData } from '../../types';
import { defaultCheckinGateway } from './checkinGateway';
import { changeAnswer, requestsSupport, requiresDateReview, serializeMorning } from './checkinRules';
import { resolveCheckinProduction } from './useCheckinScope';
import { createDraftPersistence } from './draftPersistence';

const defaultDeps = { gateway: defaultCheckinGateway, createPersistence: createDraftPersistence };
const STORAGE_ERROR = '기기 저장을 확인하지 못했어요. 화면의 답변은 유지됩니다. 새로고침 전 다시 확인해 주세요.';
const emptyBody: BodyConditionData = { regions: [], symptoms: [], impacts: [] };

export function useCheckin(uid: string, productionId: string, deps = defaultDeps) {
  const lang = useSettingsStore(state => state.lang);
  const t = (ko: string, en: string) => lang === 'ko' ? ko : en;
  const storageMessage = t(STORAGE_ERROR, 'Device storage could not be verified. Your answers are still on this screen. Check again before refreshing.');
  const [input, setInput] = useState<MorningDraft | null>(null);
  const inputRef = useRef<MorningDraft | null>(null);
  const stored = useMorningDraftStore(state => state.draft?.actorId === uid && state.draft.productionId === productionId ? state.draft : null);
  const loading = useMorningDraftStore(state => state.loading);
  const restored = useMorningDraftStore(state => state.restored);
  const storageFailed = useMorningDraftStore(state => state.storageFailed);
  const [saveFailed, setSaveFailed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completion, setCompletion] = useState<{ pending: boolean; date?: string; support?: boolean; notice?: string } | null>(null);
  const [serverDate, setServerDate] = useState<string | null>(() => {
    const { contextSource, offlineContext } = useAuthStore.getState();
    return navigator.onLine && contextSource === 'ONLINE_SERVER_VERIFIED_NOW' &&
      offlineContext?.actorUid === uid && offlineContext.productionId === productionId
      ? offlineContext.serverSubmissionDay ?? null
      : null;
  });
  const serverDateRef = useRef(serverDate);
  const [reviewed, setReviewed] = useState<{ date: string | null } | null>(null);
  const [crossoverHighlight, setCrossoverHighlight] = useState(false);
  const submittingRef = useRef(false);
  const retainedSource = useRef<{ instanceId: string; revision: string } | null>(null);
  const persistenceRef = useRef<ReturnType<typeof createDraftPersistence> | null>(null);
  const scopeReads = useRef<AbortController | null>(null);

  const reportStorageError = useCallback(() => setSaveFailed(true), []);
  const updateServerDate = useCallback((date: string | null) => {
    if (serverDateRef.current === date) return;
    serverDateRef.current = date;
    setServerDate(date);
  }, []);
  const isCurrentScope = useCallback(() => {
    const auth = useAuthStore.getState();
    return auth.user?.uid === uid && !auth.isLocked && auth.contextSource !== 'BLOCKED' &&
      auth.profile?.role === 'actor' && auth.profile.status === 'approved' &&
      resolveCheckinProduction(auth.profile?.activeProductionId, auth.profile?.productionIds, useSettingsStore.getState().activeProductionId) === productionId;
  }, [uid, productionId]);

  const currentDraft = useCallback(() => {
    if (inputRef.current) return inputRef.current;
    const draft = useMorningDraftStore.getState().draft;
    return draft?.actorId === uid && draft.productionId === productionId ? draft : null;
  }, [uid, productionId]);

  useEffect(() => {
    const { hydrate, remember, bindFlush } = useMorningDraftStore.getState();
    let active = true;
    const alive = () => active && isCurrentScope();
    const reportIfAlive = () => { if (alive()) reportStorageError(); };
    const persistence = deps.createPersistence(alive, reportIfAlive, {
      async save(draft, canSave) {
        await saveMorningDraft(draft, canSave);
        if (canSave()) {
          remember(draft);
          setSaveFailed(false);
        }
      },
    });
    persistenceRef.current = persistence;
    const unbind = bindFlush(persistence.flushNow);
    void hydrate(uid, productionId);
    const reads = new AbortController();
    scopeReads.current = reads;
    const stopCheckingAuthority = useAuthStore.subscribe(() => { if (!isCurrentScope()) reads.abort(); });
    if (navigator.onLine) void deps.gateway.getServerDate(reads.signal).then(date => {
      if (alive()) updateServerDate(date);
    }).catch(() => { if (alive()) updateServerDate(null); });

    const onPageHide = () => { void persistence.flushNow().catch(reportIfAlive); };
    const onVisibility = () => { if (document.visibilityState === 'hidden') onPageHide(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      active = false;
      stopCheckingAuthority();
      reads.abort();
      scopeReads.current = null;
      persistenceRef.current = null;
      unbind();
      persistence.dispose();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [deps, uid, productionId, isCurrentScope, reportStorageError, updateServerDate]);

  const draft = input ?? stored;
  const answers = draft?.answers ?? {};
  const crossover = draft !== null && requiresDateReview(draft, serverDate);
  const crossoverReviewed = reviewed !== null && reviewed.date === serverDate;

  const buildDraft = useCallback((changes: Partial<Pick<MorningDraft, 'step' | 'answers' | 'bodyCondition'>>) => {
    const now = Date.now();
    const previous = currentDraft();
    const base: MorningDraft = previous ?? { format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: MORNING_INTAKE_VERSION,
      actorId: uid, productionId, instanceId: crypto.randomUUID(), revision: '',
      answers: {}, step: 0, draftCreatedAt: now, lastEditedAt: now, localUxDate: getTodayStr(),
      serverSubmissionDay: serverDateRef.current ?? useAuthStore.getState().offlineContext?.serverSubmissionDay };
    if (retainedSource.current?.instanceId !== base.instanceId) {
      retainedSource.current = previous ? { instanceId: previous.instanceId, revision: previous.revision } : null;
    }
    return { ...base, ...changes, revision: crypto.randomUUID(), lastEditedAt: now };
  }, [currentDraft, productionId, uid]);

  const updateInput = useCallback((next: MorningDraft) => {
    inputRef.current = next;
    setInput(next);
    setError('');
  }, []);

  const edit = useCallback((changes: Partial<Pick<MorningDraft, 'answers' | 'bodyCondition'>>) => {
    if (!isCurrentScope() || submittingRef.current || useAppUpdateState.getState().activating) return;
    const next = buildDraft(changes);
    updateInput(next);
    persistenceRef.current?.schedule(next);
  }, [buildDraft, isCurrentScope, updateInput]);

  const answer = useCallback((field: string, response?: MorningResponse) => {
    edit({ answers: changeAnswer(currentDraft()?.answers ?? {}, field, response) });
  }, [currentDraft, edit]);

  const setBodyCondition = useCallback((bodyCondition: BodyConditionData) => {
    edit({ bodyCondition });
  }, [edit]);

  const onNextStep = useCallback(async (step: number) => {
    const persistence = persistenceRef.current;
    if (!persistence || !isCurrentScope() || submittingRef.current || useAppUpdateState.getState().activating) return;
    const next = buildDraft({ step });
    updateInput(next);
    try {
      await persistence.flushNow(next, { deferUntilPaint: true });
    } catch {
      if (persistenceRef.current === persistence && isCurrentScope() && currentDraft()?.revision === next.revision) {
        reportStorageError();
      }
    }
  }, [buildDraft, currentDraft, isCurrentScope, reportStorageError, updateInput]);

  const goBack = useCallback((exitCheckin: () => void) => {
    if (!isCurrentScope() || submittingRef.current || useAppUpdateState.getState().activating) return;
    const currentStep = currentDraft()?.step ?? 0;
    if (currentStep === 0) exitCheckin();
    else void onNextStep(currentStep - 1);
  }, [currentDraft, isCurrentScope, onNextStep]);

  async function submit() {
    const update = useAppUpdateState.getState();
    if (update.required || update.activating) return;
    const submitted = currentDraft();
    const persistence = persistenceRef.current;
    const session = useAuthStore.getState();
    const signal = scopeReads.current?.signal;
    if (!submitted || !persistence || !session.user || !signal || !isCurrentScope() || submittingRef.current) return;
    const knownDate = serverDateRef.current;
    if (requiresDateReview(submitted, knownDate) && reviewed?.date !== knownDate) {
      setError(t('작성 시점과 현재 촬영일을 확인한 뒤, 아래 확인 항목을 선택해 주세요.',
        'Review the original and current production days and confirm below.'));
      setCrossoverHighlight(true);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    const scopeStillCurrent = () => persistenceRef.current === persistence && isCurrentScope();
    const same = () => scopeStillCurrent() && currentDraft()?.revision === submitted.revision;
    const offline = !navigator.onLine || session.contextSource === 'OFFLINE_VERIFIED_CONTEXT';
    const payload = serializeMorning(submitted);
    let saveNotice = '';
    try {
      try {
        await persistence.flushNow(submitted);
      } catch {
        if (!same()) return;
        reportStorageError();
        if (offline) return;
        saveNotice = storageMessage;
      }
      if (!same()) return;
      if (offline) {
        await deps.gateway.enqueue(payload, submitted);
        if (same()) setCompletion({ pending: true });
        return;
      }

      await deps.gateway.verifyContext(session.user, productionId, signal, same);
      if (!same()) return;
      const currentDate = await deps.gateway.getServerDate(signal);
      if (!same()) return;
      if (currentDate === null) {
        updateServerDate(null);
        setReviewed(null);
        setError(t('서버 촬영일을 확인하지 못했어요. 응답은 보존됩니다. 다시 시도해 주세요.',
          'The production day could not be verified. Your answers are retained. Please try again.'));
        return;
      }
      if (requiresDateReview(submitted, currentDate) && reviewed?.date !== currentDate) {
        updateServerDate(currentDate);
        setReviewed(null);
        setError(t('촬영일이 바뀌었어요. 답변을 다시 확인한 뒤 제출해 주세요.', 'The production day changed. Review your answers before submitting.'));
        return;
      }
      const current = await deps.gateway.getCheckinSlot(productionId, currentDate, signal);
      if (!same()) return;
      if (current.legacy) {
        setError(t('이 촬영일에는 이전 형식의 기록이 있어요. 기존 기록은 보존하며 새 지원 요청을 제출 완료로 표시하지 않습니다.',
          'An older record already exists for this production day. It was kept, and any new support request is still unsubmitted.'));
        return;
      }
      const response = await deps.gateway.submit(payload, currentDate);
      if (!same()) return;
      let notice = '';
      if (response.existing) {
        notice = t('이미 제출된 기록을 확인했어요. 방금 작성한 변경사항은 추가되지 않았으며 기기에 보관합니다.',
          'A submitted record already exists. Your latest changes were kept on this device.');
      } else {
        try {
          const source = retainedSource.current;
          await deps.gateway.acknowledge(submitted, source?.instanceId === submitted.instanceId ? source.revision : submitted.revision, same);
        } catch {
          notice = t('서버 제출은 완료됐어요. 기기에 남은 임시 답변 정리를 확인하지 못했어요.',
            'Your submission was received. Removal of the local draft could not be verified.');
        }
      }
      if (scopeStillCurrent()) setCompletion({ pending: false, date: response.date,
        support: requestsSupport(submitted.answers) && !response.existing,
        notice: [saveNotice, notice].filter(Boolean).join(' ') || undefined });
    } catch (failure) {
      if (same()) setError(deps.gateway.explainError(failure, lang));
    } finally {
      submittingRef.current = false;
      if (scopeStillCurrent()) setSubmitting(false);
    }
  }

  return {
    draft, answers, bodyCondition: draft?.bodyCondition ?? emptyBody, step: draft?.step ?? 0,
    support: requestsSupport(answers), loading, restored, storageError: saveFailed || storageFailed ? storageMessage : '',
    error, submitting, completion, crossover, crossoverReviewed, crossoverHighlight,
    answer, setBodyCondition,
    reviewDate(checked: boolean) {
      setReviewed(checked ? { date: serverDateRef.current } : null);
      if (checked) { setCrossoverHighlight(false); setError(''); }
    },
    goBack, onNextStep, submit,
  };
}
