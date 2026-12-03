import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ChevronRight, Clock, HeartHandshake, Moon, Sparkles } from 'lucide-react';
import { morningQuestions, morningDefinitions } from '../../services/morningCheck';
import { PageShell, TopBar, PrimaryButton, SecondaryButton, InlineError, StatusCard } from '../../components/actor/ActorPrimitives';
import ActorSubmissionState from '../../components/actor/ActorSubmissionState';
import InteractiveBodyConditionMapper from '../../components/actor/InteractiveBodyConditionMapper';
import { useCheckin, useCheckinScope } from './useCheckin';

const groups = [['sleep_duration_min', 'sleep_quality'], ['fatigue_current', 'physical_discomfort_current', 'shooting_related_burden', 'global_condition_anchor'], ['support_request_status', 'body_region_events', 'preferred_support_timing', 'support_request_note']];
const titles = ['수면', '오늘 컨디션', '지원 요청', '마지막 확인'];

export default function CheckinWizard() {
  const { uid, productionId, locked } = useCheckinScope();
  if (!uid || !productionId || locked) return <PageShell><TopBar /><InlineError>본인과 현재 작품을 먼저 확인해 주세요.</InlineError></PageShell>;
  return <ScopedWizard key={JSON.stringify([uid, productionId])} uid={uid} productionId={productionId} />;
}

function ScopedWizard({ uid, productionId }: { uid: string; productionId: string }) {
  const navigate = useNavigate();
  const { draft, step, answers, bodyCondition, support, loading, restored, storageError, error, submitting, completion,
    crossover, crossoverReviewed, crossoverHighlight, answer, setBodyCondition, reviewDate, onNextStep, submit } = useCheckin(uid, productionId);
  const [showManualMapper, setShowManualMapper] = useState(false);
  const crossoverLabelRef = useRef<HTMLLabelElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => {
    if (crossoverHighlight) crossoverLabelRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }, [crossoverHighlight]);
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
            {step === 0 && draft && crossover && (
              <p role="status" className="actor-pilot__notice morning-check__notice-pill ios-system-banner">
                <span className="morning-check__notice-dot" />
                날짜가 바뀌어 입력 내용을 한 번 확인해주세요.
              </p>
            )}
            {storageError && (
              <InlineError>{storageError}</InlineError>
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
                      onChange={event => reviewDate(event.target.checked)}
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
                  <SecondaryButton disabled={submitting} onClick={() => void onNextStep(0)}>수정</SecondaryButton>
                </div>
              </StatusCard>
            )}

            {error && (
              <div className="morning-check__action-error">
                <InlineError>{error}</InlineError>
              </div>
            )}

            <div className="morning-check__actions">
              <SecondaryButton disabled={submitting} onClick={() => (step ? void onNextStep(step - 1) : navigate('/me/today'))}>
                뒤로
              </SecondaryButton>
              <PrimaryButton disabled={submitting} onClick={() => (step === 3 ? void submit() : void onNextStep(step + 1))}>
                {submitting ? '저장하고 있어요...' : step === 3 ? '오늘 체크 완료하기' : '다음'}
              </PrimaryButton>
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}
