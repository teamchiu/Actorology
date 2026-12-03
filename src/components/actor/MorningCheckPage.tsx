import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ChevronRight, Clock, HeartHandshake, Moon, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';
import { MORNING_VERSION, morningQuestions, morningDefinitions, getMorningServerDate, serializeMorningCheck, type MorningResponse } from '../../services/morningCheck';
import { getApiErrorDetails } from '../../api/apiClient';
import { submitDailyCheck } from '../../services/checkinSubmission';
import { getTodayStr } from '../../utils/storage';
import { firebaseService } from '../../services/firebaseService';
import type { MorningDraft } from '../../utils/encryptedMorningDraft';
import { PageShell, TopBar, PrimaryButton, SecondaryButton, InlineError, StatusCard } from './ActorPrimitives';
import ActorSubmissionState from './ActorSubmissionState';
import { verifyActorContext } from '../../services/actorBootstrap';
import InteractiveBodyConditionMapper from './InteractiveBodyConditionMapper';
import type { BodyConditionData } from '../../types';

const groups = [['sleep_duration_min', 'sleep_quality'], ['fatigue_current', 'physical_discomfort_current', 'shooting_related_burden', 'global_condition_anchor'], ['support_request_status', 'body_region_events', 'preferred_support_timing', 'support_request_note']];
const titles = ['수면', '오늘 컨디션', '지원 요청', '마지막 확인'];
export default function MorningCheckPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const profileProductionId = useAuthStore((state) => state.profile?.activeProductionId);
  const productionIds = useAuthStore((state) => state.profile?.productionIds);
  const isLocked = useAuthStore((state) => state.isLocked);
  const contextSource = useAuthStore((state) => state.contextSource);
  const offlineServerDay = useAuthStore((state) => state.offlineContext?.serverSubmissionDay);
  const active = useSettingsStore(s => s.activeProductionId);
  const assigned = productionIds ?? [];
  const production = [profileProductionId, active].find(p => Boolean(p) && assigned.includes(p as string)) ?? assigned[0] ?? '';
  const { draft, loading, storageFailed, restored, hydrate, edit, flush, acknowledge } = useMorningDraftStore();
  const scoped = draft && draft.actorId === user?.uid && draft.productionId === production ? draft : null;
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completion, setCompletion] = useState<{ pending: boolean; date?: string; support?: boolean; notice?: string } | null>(null);
  const [serverDate, setServerDate] = useState<string | null>(null);
  const [crossoverReviewed, setCrossoverReviewed] = useState(false);
  const [crossoverHighlight, setCrossoverHighlight] = useState(false);
  const [showManualMapper, setShowManualMapper] = useState(false);
  const crossoverLabelRef = useRef<HTMLLabelElement>(null);
  const inFlight = useRef(false);
  const retainedSource = useRef<{ instanceId: string; revision: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = scoped?.step ?? 0;
  const answers = scoped?.answers ?? {};
  const bodyCondition: BodyConditionData = scoped?.bodyCondition ?? { regions: [], symptoms: [], impacts: [] };
  function setBodyCondition(data: BodyConditionData) {
    update({ bodyCondition: data });
  }
  const scope = JSON.stringify([user?.uid, production]);
  useEffect(() => {
    setCompletion(null); setServerDate(null); setCrossoverReviewed(false); setCrossoverHighlight(false); setError('');
    retainedSource.current = null;
    if (user && !isLocked && production) void hydrate(user.uid, production);
    let cancelled = false;
    if (navigator.onLine) void getMorningServerDate().then(date => { if (!cancelled) setServerDate(date); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [scope, hydrate, user, isLocked, production]);
  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => {
    if (scoped && retainedSource.current?.instanceId !== scoped.instanceId) {
      retainedSource.current = { instanceId: scoped.instanceId, revision: scoped.revision };
    }
  }, [scoped]);
  useEffect(() => {
    // Do not rely on unload alone: each edit is persisted immediately.
    const safeSave = () => { void flush().catch(() => setError('기기 저장을 확인하지 못했어요. 화면의 답변은 유지됩니다.')); };
    document.addEventListener('visibilitychange', safeSave); window.addEventListener('pagehide', safeSave);
    return () => { document.removeEventListener('visibilitychange', safeSave); window.removeEventListener('pagehide', safeSave); };
  }, [flush]);
  function update(changes: Partial<MorningDraft>) {
    if (!user || isLocked) return;
    const now = Date.now();
    const base: MorningDraft = scoped ?? { format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: MORNING_VERSION,
      actorId: user.uid, productionId: production, instanceId: crypto.randomUUID(), revision: crypto.randomUUID(),
      answers: {}, step: 0, draftCreatedAt: now, lastEditedAt: now, localUxDate: getTodayStr(),
      serverSubmissionDay: serverDate ?? offlineServerDay };
    edit({ ...base, ...changes, revision: crypto.randomUUID(), lastEditedAt: now }); setError('');
  }
  function answer(field: string, response?: MorningResponse) {
    const next = { ...answers };
    if (response) next[field] = response; else delete next[field];
    if (field === 'support_request_status' && (response?.responseState !== 'ANSWERED' || response.value !== 'YES')) {
      for (const detail of ['body_region_events', 'preferred_support_timing', 'support_request_note']) delete next[detail];
    }
    update({ answers: next });
  }
  const support = answers.support_request_status?.responseState === 'ANSWERED' && answers.support_request_status.value === 'YES';
  const crossover = Boolean(scoped && (!serverDate || !scoped.serverSubmissionDay || scoped.serverSubmissionDay !== serverDate || scoped.localUxDate !== serverDate));
  async function submit() {
    if (inFlight.current || !user || isLocked || !scoped) return;
    if (crossover && !crossoverReviewed) {
      setError('작성 시점과 현재 촬영일을 확인한 뒤, 아래 확인 항목을 선택해 주세요.');
      setCrossoverHighlight(true);
      if (typeof crossoverLabelRef.current?.scrollIntoView === 'function') {
        crossoverLabelRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    inFlight.current = true; setSubmitting(true); setError('');
    const submitted = structuredClone(scoped);
    const payload = serializeMorningCheck(submitted);
    const same = () => useAuthStore.getState().user?.uid === submitted.actorId && !useAuthStore.getState().isLocked &&
      useMorningDraftStore.getState().draft?.revision === submitted.revision;
    try {
      try { await flush(); } catch { if (!navigator.onLine) throw new Error('DRAFT_STORAGE_FAILED'); }
      if (!same()) return;
      if (!navigator.onLine || contextSource === 'OFFLINE_VERIFIED_CONTEXT') {
        await useOfflineQueueStore.getState().enqueue({ ...payload, partialDraftRevision: submitted.revision,
          partialDraftInstanceId: submitted.instanceId,
          serverSubmissionDay: submitted.serverSubmissionDay });
        if (same()) setCompletion({ pending: true });
        return;
      }
      // Existing backend clock path; local metadata never selects record identity.
      const verified = await verifyActorContext(user, production);
      if (!same()) return;
      useAuthStore.setState({ offlineContext: verified.context, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
      const currentDate = await getMorningServerDate();
      if (!same()) return;
      if (currentDate === null) {
        setServerDate(null);
        setCrossoverReviewed(false);
        setError('서버 촬영일을 확인하지 못했어요. 응답은 보존됩니다. 다시 시도해 주세요.');
        return;
      }
      if ((submitted.localUxDate !== currentDate || submitted.serverSubmissionDay !== currentDate) && !crossoverReviewed) {
        setServerDate(currentDate);
        setError('촬영일이 바뀌었어요. 답변을 다시 확인한 뒤 제출해 주세요.');
        return;
      }
      const current = await firebaseService.getTodayCheckin(user.uid, currentDate, production);
      if (!same()) return;
      if (current && !current.questionnaireVersion) {
        setError('이 촬영일에는 이전 형식의 기록이 있어요. 기존 기록은 보존하며 새 지원 요청을 제출 완료로 표시하지 않습니다.'); return;
      }
      const response = await submitDailyCheck(payload, currentDate);
      if (!same()) return;
      // Matching revision only: never delete another tab’s later draft.
      let notice: string | undefined;
      if (response.existing) {
        notice = '이미 제출된 기록을 확인했어요. 방금 작성한 변경사항은 추가되지 않았으며 기기에 보관합니다.';
      } else {
        try {
          const sourceRevision = retainedSource.current?.instanceId === submitted.instanceId ? retainedSource.current.revision : submitted.revision;
          await useOfflineQueueStore.getState().acknowledgeReviewedMorning(user.uid, production, sourceRevision, submitted.instanceId);
          await acknowledge(user.uid, production, submitted.revision);
        }
        catch { notice = '서버 제출은 완료됐어요. 기기에 남은 임시 답변 정리를 확인하지 못했어요.'; }
      }
      setCompletion({ pending: false, date: response.date, support: support && !response.existing, notice });
    } catch (failure) {
      if (!same()) return;
      const api = getApiErrorDetails(failure);
      setError(api?.code === 'CLIENT_UPGRADE_REQUIRED' ? '앱을 새로고침하거나 업데이트한 뒤 다시 시도해 주세요. 답변은 유지됩니다.'
        : api?.status === 429 ? '잠시 후 다시 시도해 주세요. 답변은 그대로 보관합니다.'
        : api?.status === 422 || api?.status === 409 ? '배우·작품·촬영일을 확인하지 못했어요. 완료로 처리하지 않았고 답변은 유지됩니다.'
        : '연결을 확인한 뒤 다시 시도해 주세요. 제출 완료는 아니며 답변은 유지됩니다.');
    } finally { inFlight.current = false; setSubmitting(false); }
  }
  if (!user || !production || isLocked) return <PageShell><TopBar /><InlineError>본인과 현재 작품을 먼저 확인해 주세요.</InlineError></PageShell>;
  if (completion) return <ActorSubmissionState pending={completion.pending} date={completion.date} lang="ko" onDone={() => navigate('/me/today')} supportRecorded={completion.support} notice={completion.notice} />;

  return (
    <PageShell>
      <TopBar />
      <div className="morning-check">
        <div className="morning-check__header">
          <div className="morning-check__step-badge">
            <span className="morning-check__step-dot" />
            <span>STEP {step + 1} OF 4</span>
          </div>
          <div className="morning-check__title-row">
            <h1 ref={heading} tabIndex={-1} className="morning-check__heading">
              {titles[step]}
            </h1>
            {step === 0 && (
              <span className="morning-check__time-badge">
                <Clock size={12} /> 약 30초 소요
              </span>
            )}
          </div>
          <div
            role="progressbar"
            aria-label={`${step + 1} / 4`}
            aria-valuenow={step + 1}
            aria-valuemin={1}
            aria-valuemax={4}
            className="morning-check__progress"
            style={{ ['--step' as string]: step + 1 }}
          />
        </div>

        {loading ? (
          <p role="status">기기에 보관한 답변을 확인하고 있어요.</p>
        ) : (
          <>
            {step === 0 && (
              <p className="morning-check__intro">
                30초 정도면 끝나요. 필요하면 TEAM CHIU에 지원 요청을 남길 수 있어요.
              </p>
            )}
            {step === 0 && restored && (
              <p role="status" className="actor-pilot__notice morning-check__notice-pill ios-system-banner">
                <span className="morning-check__notice-dot" />
                기기에 보관한 답변을 불러왔어요. 내용을 확인한 뒤 이어가세요.
              </p>
            )}
            {step === 0 && scoped && crossover && (
              <p role="status" className="actor-pilot__notice morning-check__notice-pill ios-system-banner">
                <span className="morning-check__notice-dot" />
                날짜가 바뀌어 입력 내용을 한 번 확인해주세요.
              </p>
            )}
            {storageFailed && (
              <InlineError>
                기기 저장을 확인하지 못했어요. 화면의 답변은 유지됩니다. 새로고침 전 다시 확인해 주세요.
              </InlineError>
            )}

            {step < 3 ? (
              groups[step].map(field => {
                const q = morningQuestions.find(item => item.fieldName === field)!;
                const chosen = answers[field];
                if (step === 2 && field !== 'support_request_status' && !support) return null;
                const value = chosen?.responseState === 'ANSWERED' ? chosen.value : undefined;
                const localization = (key: string) => morningDefinitions.localization.entries.find(item => item.key === key)?.ko ?? '';
                const missing = morningDefinitions.morningQuestionnaire.questions.find(item => item.fieldName === field)?.missingOptionKeys ?? [];

                return (
                  <fieldset key={field} data-question-id={q.questionId} className="morning-check__card ios-grouped-section">
                    <legend className="morning-check__legend ios-section-header">
                      {field === 'support_request_status' ? '오늘 TEAM CHIU와 확인하고 싶은 게 있나요?' : q.wordingKo}
                    </legend>

                    <div className="ios-card-body">
                      {field === 'body_region_events' ? (
                        <div className="morning-check__body-support-container">
                          <InteractiveBodyConditionMapper
                            compact
                            title="확인받고 싶은 신체 부위 및 상태"
                            helperText="오늘 기록에 남길 부위와 증상을 선택해 주세요."
                            value={bodyCondition}
                            onChange={setBodyCondition}
                          />
                        </div>
                      ) : q.responseType === 'INTEGER_MINUTES' ? (
                        <div className="morning-check__minutes">
                          <div className="morning-check__sleep-hero ios-sleep-hero">
                            <div className="ios-sleep-icon-row">
                              <Moon size={20} className="ios-sleep-icon" />
                              <span className="ios-sleep-badge">수면 시간</span>
                            </div>
                            <div className="morning-check__sleep-digital">
                              <span className="morning-check__sleep-num">
                                {typeof value === 'number' ? Math.floor(value / 60) : 0}
                              </span>
                              <span className="morning-check__sleep-unit">시간</span>
                              <span className="morning-check__sleep-num">
                                {typeof value === 'number' ? value % 60 : 0}
                              </span>
                              <span className="morning-check__sleep-unit">분</span>
                            </div>
                            <p className="morning-check__sleep-status">
                              {value === undefined ? '슬라이더 또는 빠른 선택으로 설정' : '선택된 총 수면 시간'}
                            </p>
                          </div>

                          <div className="morning-check__presets-label">빠른 선택</div>
                          <div className="morning-check__choices morning-check__presets ios-segmented-bar">
                            {[360, 420, 480, 540].map(minutes => (
                              <button
                                key={minutes}
                                type="button"
                                aria-pressed={value === minutes}
                                onClick={() => answer(field, { responseState: 'ANSWERED', value: minutes })}
                                className="ios-segmented-item"
                              >
                                {minutes / 60}시간
                              </button>
                            ))}
                          </div>

                          <div className="morning-check__slider-card ios-slider-card">
                            <label className="morning-check__slider-label">
                              <span className="morning-check__slider-title">수면 시간 직접 조절 (분)</span>
                              <input aria-label="수면 시간 (분)" type="range" min={q.min} max={q.max} step={1}
                                value={typeof value === 'number' ? value : 0}
                                onChange={event => answer(field, { responseState: 'ANSWERED', value: Number(event.target.value) })}
                              />
                            </label>
                            <div className="morning-check__stepper-row">
                              <span className="morning-check__slider-bounds">0시간</span>
                              <div className="morning-check__choices morning-check__steppers">
                                <button type="button" aria-label="수면 1분 줄이기" className="ios-stepper-btn"
                                  onClick={() => answer(field, { responseState: 'ANSWERED', value: Math.max(0, Number(value ?? 0) - 1) })}>−1분</button>
                                <button type="button" aria-label="수면 1분 늘리기" className="ios-stepper-btn"
                                  onClick={() => answer(field, { responseState: 'ANSWERED', value: Math.min(1440, Number(value ?? 0) + 1) })}>+1분</button>
                              </div>
                              <span className="morning-check__slider-bounds">24시간</span>
                            </div>
                          </div>
                        </div>
                      ) : q.responseType === 'OPTIONAL_TEXT' ? (
                        <div className="morning-check__textarea-wrap">
                          <label htmlFor="support-note" className="morning-check__textarea-label">
                            전달하고 싶은 내용이 있으면 간단히 적어주세요. (선택)
                          </label>
                          <textarea
                            id="support-note"
                            maxLength={500}
                            placeholder="불편한 부위, 요청사항 등을 편하게 입력하세요."
                            value={typeof value === 'string' ? value : ''}
                            onChange={event => answer(field, event.target.value ? { responseState: 'ANSWERED', value: event.target.value } : undefined)}
                            className="ios-textarea"
                          />
                        </div>
                      ) : (
                        <div className="morning-check__scale-wrapper">
                          <div className={`morning-check__choices ${q.responseType.startsWith('ENUM') ? 'morning-check__enum-choices' : 'morning-check__scale-track ios-scale-control'}`}>
                            {(q.responseType.startsWith('ENUM')
                              ? q.anchors ?? []
                              : Array.from({ length: (q.max ?? 10) - (q.min ?? 0) + 1 }, (_, i) => ({ value: i + (q.min ?? 0), labelKo: '' }))
                            ).map(option => (
                              <button
                                key={option.value}
                                type="button"
                                aria-pressed={value === option.value}
                                onClick={() => answer(field, { responseState: 'ANSWERED', value: option.value })}
                                className={typeof option.value === 'number' ? 'morning-check__scale-btn ios-segmented-num' : 'ios-enum-btn'}
                              >
                                {typeof option.value === 'number' ? option.value : option.labelKo}
                              </button>
                            ))}
                          </div>

                          {!q.responseType.startsWith('ENUM') && (() => {
                            const minAnchor = q.anchors?.[0];
                            const maxAnchor = q.anchors?.[q.anchors.length - 1];
                            const minVal = minAnchor?.value ?? q.min ?? 0;
                            const maxVal = maxAnchor?.value ?? q.max ?? 10;
                            const minLabel = minAnchor?.labelKo ?? '없음';
                            const maxLabel = maxAnchor?.labelKo ?? '극심함';
                            const isHigherBetter = q.higherMeans === 'BETTER';

                            return (
                              <div className="morning-check__scale-anchors ios-scale-anchors">
                                <span className={isHigherBetter ? 'morning-check__scale-anchor-warn' : 'morning-check__scale-anchor-positive'}>
                                  {minVal}: {minLabel}
                                </span>
                                <span className={isHigherBetter ? 'morning-check__scale-anchor-positive' : 'morning-check__scale-anchor-warn'}>
                                  {maxVal}: {maxLabel}
                                </span>
                              </div>
                            );
                          })()}

                          {field === 'physical_discomfort_current' && (
                            <div className="morning-check__body-discomfort-extension">
                              {(typeof value === 'number' && value > 0) || (bodyCondition.regions.length > 0) || showManualMapper ? (
                                <InteractiveBodyConditionMapper
                                  title="신체 불편감 부위 및 양상 (자가 체크)"
                                  helperText="어느 부위가 어떻게 불편한지 구체적으로 짚어두면, 상태 변화를 정밀하게 추적합니다."
                                  value={bodyCondition}
                                  onChange={setBodyCondition}
                                />
                              ) : (
                                <div className="morning-check__expand-mapper-row">
                                  <button
                                    type="button"
                                    className="morning-check__expand-mapper-btn"
                                    onClick={() => setShowManualMapper(true)}
                                  >
                                    <Sparkles size={13} />
                                    <span>어디가 어떻게 불편한지 구체적으로 짚어보기</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                        </div>
                      )}

                      {missing.length > 0 && (
                        <details className="morning-check__details ios-details">
                          <summary className="morning-check__summary ios-summary">
                            <span>지금 답하기 어렵다면</span>
                            <ChevronRight size={13} className="morning-check__chevron" />
                          </summary>
                          <div className="morning-check__choices morning-check__missing-choices ios-missing-wrap">
                            {missing.map(key => {
                              const code = key.split('.')[1];
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  aria-pressed={chosen?.responseState === 'MISSING' && chosen.missingCode === code}
                                  onClick={() => answer(field, { responseState: 'MISSING', missingCode: code })}
                                  className="ios-missing-btn"
                                >
                                  {localization(key)}
                                </button>
                              );
                            })}
                          </div>
                        </details>
                      )}

                      {chosen && (
                        <div className="morning-check__clear-wrap">
                          <button type="button" className="morning-check__clear ios-clear-btn" onClick={() => answer(field)}>
                            선택 지우기
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Apple HIG Inset Footnote */}
                    {q.helperTextKo && (
                      <p className="actor-pilot__muted morning-check__helper ios-section-footer">
                        {q.helperTextKo}
                      </p>
                    )}
                  </fieldset>
                );
              })
            ) : (
              <StatusCard>
                <div className="morning-check__summary-header">
                  <Sparkles size={18} className="morning-check__summary-icon" />
                  <h2>오늘 기록할 내용</h2>
                </div>
                <div className="morning-check__summary-list">
                  <div className="morning-check__summary-item">
                    <div className="morning-check__summary-label">
                      <Moon size={16} />
                      <span>수면</span>
                    </div>
                    <span className="morning-check__summary-val">
                      {answers.sleep_duration_min?.responseState === 'ANSWERED'
                        ? `${answers.sleep_duration_min.value}분 (${Math.floor(Number(answers.sleep_duration_min.value) / 60)}시간 ${Number(answers.sleep_duration_min.value) % 60}분)`
                        : '응답하지 않음'}
                    </span>
                  </div>
                  <div className="morning-check__summary-item">
                    <div className="morning-check__summary-label">
                      <Activity size={16} />
                      <span>오늘 컨디션</span>
                    </div>
                    <span className="morning-check__summary-val">
                      {groups[1].filter(field => answers[field]?.responseState === 'ANSWERED').length}개 응답 완료
                    </span>
                  </div>
                  <div className="morning-check__summary-item">
                    <div className="morning-check__summary-label">
                      <HeartHandshake size={16} />
                      <span>지원 요청</span>
                    </div>
                    <span className={`morning-check__summary-val ${support ? 'is-highlight' : ''}`}>
                      {support ? '요청함' : answers.support_request_status?.responseState === 'ANSWERED' && answers.support_request_status.value === 'NO' ? '요청하지 않음' : '미정'}
                    </span>
                  </div>
                  {(bodyCondition.regions.length > 0 || bodyCondition.symptoms.length > 0 || bodyCondition.impacts.length > 0) && (
                    <div className="morning-check__summary-item">
                      <div className="morning-check__summary-label">
                        <Sparkles size={16} />
                        <span>자가 신체 상태</span>
                      </div>
                      <span className="morning-check__summary-val is-highlight">
                        {bodyCondition.regions.length > 0 ? `${bodyCondition.regions.length}개 부위` : ''}
                        {bodyCondition.symptoms.length > 0 ? ` · ${bodyCondition.symptoms.length}개 증상` : ''}
                        {bodyCondition.impacts.length > 0 ? ` · ${bodyCondition.impacts.length}개 동작` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {support && (
                  <p className="morning-check__support-notice">
                    지원 요청은 기록됩니다. 알림 발송이나 확인 완료를 의미하지 않습니다.
                  </p>
                )}
                {crossover && (
                  <label
                    ref={crossoverLabelRef}
                    className={`morning-check__confirm ios-crossover-card ${crossoverHighlight ? 'is-highlighted-error' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={crossoverReviewed}
                      onChange={event => {
                        setCrossoverReviewed(event.target.checked);
                        if (event.target.checked) {
                          setCrossoverHighlight(false);
                          setError('');
                        }
                      }}
                      className="ios-crossover-checkbox"
                    />
                    <div className="ios-crossover-body">
                      <span className="ios-crossover-title">촬영일 확인 (필수)</span>
                      <span className="ios-crossover-desc">
                        작성 시점과 제출 시점의 촬영일이 다를 수 있어요. 답변을 다시 확인했고, 지금 기록으로 제출하겠습니다.
                      </span>
                    </div>
                  </label>
                )}
                <div className="morning-check__edit-btn-wrap">
                  <SecondaryButton onClick={() => update({ step: 0 })}>수정</SecondaryButton>
                </div>
              </StatusCard>
            )}

            {error && (
              <div className="morning-check__action-error">
                <InlineError>{error}</InlineError>
              </div>
            )}

            <div className="morning-check__actions">
              <SecondaryButton disabled={submitting} onClick={() => (step ? update({ step: step - 1 }) : navigate('/me/today'))}>
                뒤로
              </SecondaryButton>
              <PrimaryButton disabled={submitting} onClick={() => (step === 3 ? void submit() : update({ step: step + 1 }))}>
                {submitting ? '저장하고 있어요...' : step === 3 ? '오늘 체크 완료하기' : '다음'}
              </PrimaryButton>
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}
