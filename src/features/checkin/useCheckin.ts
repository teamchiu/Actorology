import { useCallback, useEffect, useRef, useState } from 'react';
import { MORNING_INTAKE_VERSION, type MorningResponse } from '../../../shared/protocol/contracts';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { saveMorningDraft, type MorningDraft } from '../../utils/encryptedMorningDraft';
import { getTodayStr } from '../../utils/storage';
import type { BodyConditionData } from '../../types';
import { defaultCheckinGateway } from './checkinGateway';
import { changeAnswer, requestsSupport, requiresDateReview, resolveCheckinProduction, serializeMorning } from './checkinRules';
import { createDraftPersistence } from './draftPersistence';

const defaultDeps = { gateway: defaultCheckinGateway, createPersistence: createDraftPersistence };
const STORAGE_ERROR = '기기 저장을 확인하지 못했어요. 화면의 답변은 유지됩니다. 새로고침 전 다시 확인해 주세요.';
const emptyBody: BodyConditionData = { regions: [], symptoms: [], impacts: [] };

export function useCheckinScope() {
  const uid = useAuthStore(state => state.user?.uid);
  const active = useAuthStore(state => state.profile?.activeProductionId);
  const assigned = useAuthStore(state => state.profile?.productionIds);
  const locked = useAuthStore(state => state.isLocked);
  const preferred = useSettingsStore(state => state.activeProductionId);
  return { uid, locked, productionId: resolveCheckinProduction(active, assigned, preferred) };
}

export function useCheckin(uid: string, productionId: string, deps = defaultDeps) {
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
  const [serverDate, setServerDate] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState<{ date: string | null } | null>(null);
  const [crossoverHighlight, setCrossoverHighlight] = useState(false);
  const submittingRef = useRef(false);
  const retainedSource = useRef<{ instanceId: string; revision: string } | null>(null);
  const persistenceRef = useRef<ReturnType<typeof createDraftPersistence> | null>(null);
  const scopeReads = useRef<AbortController | null>(null);

  const reportStorageError = useCallback(() => setSaveFailed(true), []);
  const isCurrentScope = useCallback(() => {
    const auth = useAuthStore.getState();
    return auth.user?.uid === uid && !auth.isLocked && auth.contextSource !== 'BLOCKED' &&
      auth.profile?.role === 'actor' && auth.profile.status === 'approved' &&
      resolveCheckinProduction(auth.profile?.activeProductionId, auth.profile?.productionIds, useSettingsStore.getState().activeProductionId) === productionId;
  }, [uid, productionId]);

  function currentDraft() {
    if (inputRef.current) return inputRef.current;
    const draft = useMorningDraftStore.getState().draft;
    return draft?.actorId === uid && draft.productionId === productionId ? draft : null;
  }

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
      if (alive()) setServerDate(date);
    }).catch(() => { if (alive()) setServerDate(null); });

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
  }, [deps, uid, productionId, isCurrentScope, reportStorageError]);

  const draft = input ?? stored;
  const answers = draft?.answers ?? {};
  const crossover = draft !== null && requiresDateReview(draft, serverDate);
  const crossoverReviewed = reviewed !== null && reviewed.date === serverDate;

  function buildDraft(changes: Partial<Pick<MorningDraft, 'step' | 'answers' | 'bodyCondition'>>) {
    const now = Date.now();
    const previous = currentDraft();
    const base: MorningDraft = previous ?? { format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: MORNING_INTAKE_VERSION,
      actorId: uid, productionId, instanceId: crypto.randomUUID(), revision: '',
      answers: {}, step: 0, draftCreatedAt: now, lastEditedAt: now, localUxDate: getTodayStr(),
      serverSubmissionDay: serverDate ?? useAuthStore.getState().offlineContext?.serverSubmissionDay };
    if (retainedSource.current?.instanceId !== base.instanceId) {
      retainedSource.current = previous ? { instanceId: previous.instanceId, revision: previous.revision } : null;
    }
    return { ...base, ...changes, revision: crypto.randomUUID(), lastEditedAt: now };
  }

  function updateInput(next: MorningDraft) {
    inputRef.current = next;
    setInput(next);
    setError('');
  }

  function edit(changes: Partial<Pick<MorningDraft, 'answers' | 'bodyCondition'>>) {
    if (!isCurrentScope() || submittingRef.current) return;
    const next = buildDraft(changes);
    updateInput(next);
    persistenceRef.current?.schedule(next);
  }

  async function onNextStep(step: number) {
    const persistence = persistenceRef.current;
    if (!persistence || !isCurrentScope() || submittingRef.current) return;
    const next = buildDraft({ step });
    updateInput(next);
    try {
      await persistence.flushNow(next);
    } catch {
      if (persistenceRef.current === persistence && isCurrentScope()) reportStorageError();
    }
  }

  async function submit() {
    const submitted = currentDraft();
    const persistence = persistenceRef.current;
    const session = useAuthStore.getState();
    const signal = scopeReads.current?.signal;
    if (!submitted || !persistence || !session.user || !signal || !isCurrentScope() || submittingRef.current) return;
    if (requiresDateReview(submitted, serverDate) && !crossoverReviewed) {
      setError('작성 시점과 현재 촬영일을 확인한 뒤, 아래 확인 항목을 선택해 주세요.');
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
        saveNotice = STORAGE_ERROR;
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
        setServerDate(null);
        setReviewed(null);
        setError('서버 촬영일을 확인하지 못했어요. 응답은 보존됩니다. 다시 시도해 주세요.');
        return;
      }
      if (requiresDateReview(submitted, currentDate) && reviewed?.date !== currentDate) {
        setServerDate(currentDate);
        setReviewed(null);
        setError('촬영일이 바뀌었어요. 답변을 다시 확인한 뒤 제출해 주세요.');
        return;
      }
      const current = await deps.gateway.getCheckinSlot(productionId, currentDate, signal);
      if (!same()) return;
      if (current.legacy) {
        setError('이 촬영일에는 이전 형식의 기록이 있어요. 기존 기록은 보존하며 새 지원 요청을 제출 완료로 표시하지 않습니다.');
        return;
      }
      const response = await deps.gateway.submit(payload, currentDate);
      if (!same()) return;
      let notice = '';
      if (response.existing) {
        notice = '이미 제출된 기록을 확인했어요. 방금 작성한 변경사항은 추가되지 않았으며 기기에 보관합니다.';
      } else {
        try {
          const source = retainedSource.current;
          await deps.gateway.acknowledge(submitted, source?.instanceId === submitted.instanceId ? source.revision : submitted.revision, same);
        } catch {
          notice = '서버 제출은 완료됐어요. 기기에 남은 임시 답변 정리를 확인하지 못했어요.';
        }
      }
      if (scopeStillCurrent()) setCompletion({ pending: false, date: response.date,
        support: requestsSupport(submitted.answers) && !response.existing,
        notice: [saveNotice, notice].filter(Boolean).join(' ') || undefined });
    } catch (failure) {
      if (same()) setError(deps.gateway.explainError(failure));
    } finally {
      submittingRef.current = false;
      if (scopeStillCurrent()) setSubmitting(false);
    }
  }

  return {
    draft, answers, bodyCondition: draft?.bodyCondition ?? emptyBody, step: draft?.step ?? 0,
    support: requestsSupport(answers), loading, restored, storageError: saveFailed || storageFailed ? STORAGE_ERROR : '',
    error, submitting, completion, crossover, crossoverReviewed, crossoverHighlight,
    answer(field: string, response?: MorningResponse) { edit({ answers: changeAnswer(currentDraft()?.answers ?? {}, field, response) }); },
    setBodyCondition(bodyCondition: BodyConditionData) { edit({ bodyCondition }); },
    reviewDate(checked: boolean) {
      setReviewed(checked ? { date: serverDate } : null);
      if (checked) { setCrossoverHighlight(false); setError(''); }
    },
    onNextStep, submit,
  };
}
