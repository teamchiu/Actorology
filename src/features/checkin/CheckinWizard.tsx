import { Activity as QuestionPanel, memo, useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ChevronRight, Clock, HeartHandshake, Moon, Sparkles } from 'lucide-react';
import { morningQuestions, morningDefinitions } from './morningPresentation';
import { PageShell, TopBar, PrimaryButton, SecondaryButton, InlineError, StatusCard } from '../../components/actor/ActorPrimitives';
import ActorSubmissionState from '../../components/actor/ActorSubmissionState';
import InteractiveBodyConditionMapper from '../../components/actor/InteractiveBodyConditionMapper';
import { useCheckin } from './useCheckin';
import { useCheckinScope } from './useCheckinScope';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useAppUpdateState } from '../../stores/useAppUpdateState';

const groups = [['sleep_duration_min', 'sleep_quality'], ['fatigue_current', 'physical_discomfort_current', 'shooting_related_burden', 'global_condition_anchor'], ['support_request_status', 'body_region_events', 'preferred_support_timing', 'support_request_note']];
const CONDITION_REVEAL_DELAY_MS = 120;
const fatigueQuestion = morningQuestions.find(question => question.fieldName === 'fatigue_current')!;
const fatigueMin = fatigueQuestion.min ?? 0;
const fatigueOptions = Array.from({ length: (fatigueQuestion.max ?? 10) - fatigueMin + 1 }, (_, index) => ({
  value: fatigueMin + index, labelKo: '', labelEn: '',
}));
const CheckinTopBar = memo(TopBar);
const titles = { ko: ['수면', '오늘 컨디션', '지원 요청', '마지막 확인'],
  en: ['Sleep', 'Today’s condition', 'Support request', 'Final review'] };

export default function CheckinWizard() {
  const { uid, productionId, locked } = useCheckinScope();
  const lang = useSettingsStore(state => state.lang);
  if (!uid || !productionId || locked) return <PageShell lang={lang}><TopBar lang={lang} /><InlineError>
    {lang === 'ko' ? '본인과 현재 작품을 먼저 확인해 주세요.' : 'Verify your account and current production first.'}
  </InlineError></PageShell>;
  return <ScopedWizard key={JSON.stringify([uid, productionId])} uid={uid} productionId={productionId} />;
}

function ScopedWizard({ uid, productionId }: { uid: string; productionId: string }) {
  const navigate = useNavigate();
  const lang = useSettingsStore(state => state.lang);
  const t = (ko: string, en: string) => lang === 'ko' ? ko : en;
  const updateRequired = useAppUpdateState(state => state.required);
  const updating = useAppUpdateState(state => state.activating);
  const { draft, step, answers, bodyCondition, support, loading, restored, storageError, error, submitting, completion,
    crossover, crossoverReviewed, crossoverHighlight, answer, setBodyCondition, reviewDate, goBack, onNextStep, submit } = useCheckin(uid, productionId);
  const [showManualMapper, setShowManualMapper] = useState(false);
  const [prioritizeFirstCondition, setPrioritizeFirstCondition] = useState(false);
  const showMapper = useCallback(() => setShowManualMapper(true), []);
  const back = useCallback(() => goBack(() => navigate('/me/today')), [goBack, navigate]);
  const advance = useCallback(() => {
    if (step === 0) setPrioritizeFirstCondition(true);
    void onNextStep(step + 1);
  }, [onNextStep, step]);
  const crossoverLabelRef = useRef<HTMLLabelElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    let afterFrame: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      afterFrame = setTimeout(() => heading.current?.focus({ preventScroll: true }), 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(afterFrame);
    };
  }, [step]);
  useEffect(() => {
    if (crossoverHighlight) crossoverLabelRef.current?.scrollIntoView?.({ block: 'center' });
  }, [crossoverHighlight]);
  useEffect(() => {
    if (step !== 1 || !prioritizeFirstCondition) return;
    let afterFrame: ReturnType<typeof setTimeout> | undefined;
    let reveal: ReturnType<typeof setTimeout> | undefined;
    const frame = requestAnimationFrame(() => {
      afterFrame = setTimeout(() => {
        // Reposition after the first frame so the scroll cannot force layout in the click commit.
        document.scrollingElement?.scrollTo?.({ top: 0, behavior: 'instant' });
        reveal = setTimeout(() => setPrioritizeFirstCondition(false), CONDITION_REVEAL_DELAY_MS);
      }, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(afterFrame);
      clearTimeout(reveal);
    };
  }, [step, prioritizeFirstCondition]);
  if (completion) return <ActorSubmissionState pending={completion.pending} date={completion.date} lang={lang} onDone={() => navigate('/me/today')} supportRecorded={completion.support} notice={completion.notice} />;

  return (
    <PageShell lang={lang}>
      <CheckinTopBar lang={lang} />
      <div className="morning-check">
        <CheckinHeader lang={lang} step={step} heading={heading} />

        {step === 0 && (
          <p className="morning-check__intro">
            {t('30초 정도면 끝나요. 필요하면 TEAM CHIU에 지원 요청을 남길 수 있어요.',
              'This takes about 30 seconds. You can also record a support request for TEAM CHIU.')}
          </p>
        )}
        {loading ? (
          <p role="status">{t('기기에 보관한 답변을 확인하고 있어요.', 'Checking for answers saved on this device.')}</p>
        ) : (
          <>
            {step === 0 && restored && (
              <p role="status" className="actor-pilot__notice morning-check__notice-pill ios-system-banner">
                <span className="morning-check__notice-dot" />
                {t('기기에 보관한 답변을 불러왔어요. 내용을 확인한 뒤 이어가세요.', 'Your saved answers were restored. Review them before continuing.')}
              </p>
            )}
            {step === 0 && draft && crossover && (
              <p role="status" className="actor-pilot__notice morning-check__notice-pill ios-system-banner">
                <span className="morning-check__notice-dot" />
                {t('날짜가 바뀌어 입력 내용을 한 번 확인해주세요.', 'The date has changed. Please review your answers.')}
              </p>
            )}
            {storageError && (
              <InlineError>{storageError}</InlineError>
            )}

            <QuestionPanel mode={step === 0 ? 'visible' : 'hidden'}>
              <div className="morning-check__panel" data-active={step === 0}>
                {groups[0].map(field => (
                  <MorningQuestion key={field} field={field} chosen={answers[field]} lang={lang}
                    showManualMapper={false} showMapper={showMapper} answer={answer} setBodyCondition={setBodyCondition} />
                ))}
              </div>
            </QuestionPanel>
            <ConditionQuestions active={step === 1} prioritizeFirst={step === 1 && prioritizeFirstCondition}
              lang={lang} fatigue={answers.fatigue_current} discomfort={answers.physical_discomfort_current}
              burden={answers.shooting_related_burden} condition={answers.global_condition_anchor}
              bodyCondition={bodyCondition} showManualMapper={showManualMapper}
              showMapper={showMapper} answer={answer} setBodyCondition={setBodyCondition} />
            {step === 2 && groups[2].map(field => field === 'support_request_status' || support ? (
                <MorningQuestion key={field} field={field} chosen={answers[field]} lang={lang}
                  bodyCondition={field === 'body_region_events' ? bodyCondition : undefined}
                  showManualMapper={false}
                  showMapper={showMapper} answer={answer} setBodyCondition={setBodyCondition} />
            ) : null)}
            {step === 3 && (
              <StatusCard>
                <div className="morning-check__summary-header">
                  <Sparkles size={18} className="morning-check__summary-icon" />
                  <h2>{t('오늘 기록할 내용', 'Today’s check-in summary')}</h2>
                </div>
                <div className="morning-check__summary-list">
                  <div className="morning-check__summary-item">
                    <div className="morning-check__summary-label">
                      <Moon size={16} />
                      <span>{titles[lang][0]}</span>
                    </div>
                    <span className="morning-check__summary-val">
                      {answers.sleep_duration_min?.responseState === 'ANSWERED'
                        ? `${answers.sleep_duration_min.value}${t('분', ' min')} (${Math.floor(Number(answers.sleep_duration_min.value) / 60)}${t('시간', ' hr')} ${Number(answers.sleep_duration_min.value) % 60}${t('분', ' min')})`
                        : t('응답하지 않음', 'Unanswered')}
                    </span>
                  </div>
                  <div className="morning-check__summary-item">
                    <div className="morning-check__summary-label">
                      <Activity size={16} />
                      <span>{titles[lang][1]}</span>
                    </div>
                    <span className="morning-check__summary-val">
                      {groups[1].filter(field => answers[field]?.responseState === 'ANSWERED').length}{t('개 응답 완료', ' answered')}
                    </span>
                  </div>
                  <div className="morning-check__summary-item">
                    <div className="morning-check__summary-label">
                      <HeartHandshake size={16} />
                      <span>{titles[lang][2]}</span>
                    </div>
                    <span className={`morning-check__summary-val ${support ? 'is-highlight' : ''}`}>
                      {support ? t('요청함', 'Requested') : answers.support_request_status?.responseState === 'ANSWERED' && answers.support_request_status.value === 'NO'
                        ? t('요청하지 않음', 'Declined') : t('미정', 'Undecided')}
                    </span>
                  </div>
                  {(bodyCondition.regions.length > 0 || bodyCondition.symptoms.length > 0 || bodyCondition.impacts.length > 0) && (
                    <div className="morning-check__summary-item">
                      <div className="morning-check__summary-label">
                        <Sparkles size={16} />
                        <span>{t('자가 신체 상태', 'Body self-check')}</span>
                      </div>
                      <span className="morning-check__summary-val is-highlight">
                        {[
                          bodyCondition.regions.length && `${bodyCondition.regions.length}${t('개 부위', ' areas')}`,
                          bodyCondition.symptoms.length && `${bodyCondition.symptoms.length}${t('개 증상', ' symptoms')}`,
                          bodyCondition.impacts.length && `${bodyCondition.impacts.length}${t('개 동작', ' activities')}`,
                        ].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  )}
                </div>

                {support && (
                  <p className="morning-check__support-notice">
                    {t('지원 요청은 기록됩니다. 알림 발송이나 확인 완료를 의미하지 않습니다.',
                      'Your request is recorded. Notification and review are still pending.')}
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
                      <span className="ios-crossover-title">{t('촬영일 확인 (필수)', 'Confirm the production day (required)')}</span>
                      <span className="ios-crossover-desc">
                        {t('작성 시점과 제출 시점의 촬영일이 다를 수 있어요. 답변을 다시 확인했고, 지금 기록으로 제출하겠습니다.',
                          'The production day may have changed since you started. I reviewed my answers and want to submit them for the current day.')}
                      </span>
                    </div>
                  </label>
                )}
                <div className="morning-check__edit-btn-wrap">
                  <SecondaryButton disabled={submitting} onClick={() => void onNextStep(0)}>{t('수정', 'Edit')}</SecondaryButton>
                </div>
              </StatusCard>
            )}

            {error && (
              <div className="morning-check__action-error">
                <InlineError>{error}</InlineError>
              </div>
            )}

            <CheckinActions lang={lang} step={step} submitting={submitting} updating={updating}
              updateRequired={updateRequired} onBack={back} onAdvance={step === 3 ? submit : advance} />
          </>
        )}
      </div>
    </PageShell>
  );
}

type Checkin = ReturnType<typeof useCheckin>;
type QuestionProps = Pick<Checkin, 'answer' | 'setBodyCondition'> & {
  field: string;
  chosen: Checkin['answers'][string] | undefined;
  lang: 'ko' | 'en';
  bodyCondition?: Checkin['bodyCondition'];
  showManualMapper: boolean;
  showMapper: () => void;
};

const CheckinHeader = memo(function CheckinHeader({ lang, step, heading }: { lang: QuestionProps['lang']; step: number;
  heading: RefObject<HTMLHeadingElement | null> }) {
  const t = (ko: string, en: string) => lang === 'ko' ? ko : en;
  return (
    <div className="morning-check__header">
      <div className="morning-check__step-badge">
        <span className="morning-check__step-dot" />
        <span>STEP {step + 1} OF 4</span>
      </div>
      <div className="morning-check__title-row">
        <h1 ref={heading} tabIndex={-1} className="morning-check__heading">
          {titles[lang][step]}
        </h1>
        {step === 0 && (
          <span className="morning-check__time-badge">
            <Clock size={12} /> {t('약 30초 소요', 'About 30 seconds')}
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
        style={{ ['--checkin-progress' as string]: (step + 1) / 4 }}
      />
    </div>
  );
});

const CheckinActions = memo(function CheckinActions({ lang, step, submitting, updating, updateRequired, onBack, onAdvance }: {
  lang: QuestionProps['lang']; step: number; submitting: boolean; updating: boolean; updateRequired: boolean;
  onBack: () => void; onAdvance: () => void;
}) {
  const t = (ko: string, en: string) => lang === 'ko' ? ko : en;
  return (
    <div className="morning-check__actions">
      <SecondaryButton disabled={submitting} onClick={onBack}>
        {t('뒤로', 'Back')}
      </SecondaryButton>
      <PrimaryButton disabled={submitting || updating || step === 3 && updateRequired}
        onClick={onAdvance}>
        {submitting ? t('저장하고 있어요...', 'Saving…') : step === 3 ? t('오늘 체크 완료하기', 'Submit today’s check') : t('다음', 'Next')}
      </PrimaryButton>
    </div>
  );
});

const ConditionQuestions = memo(function ConditionQuestions({ active, prioritizeFirst, lang, fatigue, discomfort, burden,
  condition, bodyCondition, showManualMapper, showMapper, answer, setBodyCondition }:
  Omit<QuestionProps, 'field' | 'chosen'> & { active: boolean; prioritizeFirst: boolean;
    fatigue: QuestionProps['chosen']; discomfort: QuestionProps['chosen'];
    burden: QuestionProps['chosen']; condition: QuestionProps['chosen'];
  }) {
  const responses = [discomfort, burden, condition];
  return (
    <QuestionPanel mode={active ? 'visible' : 'hidden'}>
      <div className="morning-check__panel" data-active={active}>
        <MorningQuestion field={groups[1][0]} chosen={fatigue} lang={lang}
          showManualMapper={false} showMapper={showMapper} answer={answer} setBodyCondition={setBodyCondition} />
        <div className="morning-check__condition-rest" data-prioritize-first={prioritizeFirst}>
          {groups[1].slice(1).map((field, index) => (
            <div className="morning-check__condition-card" key={field}>
              <MorningQuestion field={field} chosen={responses[index]} lang={lang}
                bodyCondition={field === 'physical_discomfort_current' ? bodyCondition : undefined}
                showManualMapper={field === 'physical_discomfort_current' && showManualMapper}
                showMapper={showMapper} answer={answer} setBodyCondition={setBodyCondition} />
            </div>
          ))}
        </div>
      </div>
    </QuestionPanel>
  );
});

const MorningQuestion = memo(function MorningQuestion({ field, chosen, lang, bodyCondition, showManualMapper,
  showMapper, answer, setBodyCondition }: QuestionProps) {
  const t = (ko: string, en: string) => lang === 'ko' ? ko : en;
  const q = morningQuestions.find(item => item.fieldName === field)!;
  const isFatigue = field === 'fatigue_current';
  const selectFatigue = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    answer('fatigue_current', { responseState: 'ANSWERED', value: Number(event.currentTarget.value) });
  }, [answer]);
  const value = chosen?.responseState === 'ANSWERED' ? chosen.value : undefined;
  const localization = (key: string) => morningDefinitions.localization.entries.find(item => item.key === key)?.[lang] ?? '';
  const missing = morningDefinitions.morningQuestionnaire.questions.find(item => item.fieldName === field)?.missingOptionKeys ?? [];
  return (
    <fieldset data-question-id={q.questionId}
      className={field === 'sleep_duration_min' || field === 'sleep_quality'
        ? 'morning-check__card ios-grouped-section morning-check__card--sleep'
        : groups[1].includes(field)
          ? 'morning-check__card ios-grouped-section morning-check__card--condition'
          : 'morning-check__card ios-grouped-section'}>
      <legend className="morning-check__legend ios-section-header">
        {field === 'support_request_status' ? t('오늘 TEAM CHIU와 확인하고 싶은 게 있나요?', 'Is there anything you’d like TEAM CHIU to check today?') : t(q.wordingKo, q.wordingEn)}
      </legend>

      <div className="ios-card-body">
        {field === 'body_region_events' ? (
          <div className="morning-check__body-support-container">
            <InteractiveBodyConditionMapper
              lang={lang}
              compact
              title={t('확인받고 싶은 신체 부위 및 상태', 'Areas and symptoms you’d like checked')}
              helperText={t('오늘 기록에 남길 부위와 증상을 선택해 주세요.', 'Select areas and symptoms to include in today’s record.')}
              value={bodyCondition}
              onChange={setBodyCondition}
            />
          </div>
        ) : q.responseType === 'INTEGER_MINUTES' ? (
          <div className="morning-check__minutes">
            <div className="morning-check__sleep-hero ios-sleep-hero">
              <div className="ios-sleep-icon-row">
                <Moon size={20} className="ios-sleep-icon" />
                <span className="ios-sleep-badge">{t('수면 시간', 'Sleep duration')}</span>
              </div>
              <div className="morning-check__sleep-digital">
                <span className="morning-check__sleep-num">
                  {typeof value === 'number' ? Math.floor(value / 60) : 0}
                </span>
                <span className="morning-check__sleep-unit">{t('시간', 'hr')}</span>
                <span className="morning-check__sleep-num">
                  {typeof value === 'number' ? value % 60 : 0}
                </span>
                <span className="morning-check__sleep-unit">{t('분', 'min')}</span>
              </div>
              <p className="morning-check__sleep-status">
                {value === undefined ? t('슬라이더 또는 빠른 선택으로 설정', 'Use the slider or a preset') : t('선택된 총 수면 시간', 'Selected sleep duration')}
              </p>
            </div>

            <div className="morning-check__presets-label">{t('빠른 선택', 'Presets')}</div>
            <div className="morning-check__choices morning-check__presets ios-segmented-bar">
              {[360, 420, 480, 540].map(minutes => (
                <button
                  key={minutes}
                  type="button"
                  aria-pressed={value === minutes}
                  onClick={() => answer(field, { responseState: 'ANSWERED', value: minutes })}
                  className="ios-segmented-item"
                >
                  {minutes / 60}{t('시간', ' hr')}
                </button>
              ))}
            </div>

            <div className="morning-check__slider-card ios-slider-card">
              <label className="morning-check__slider-label">
                <span className="morning-check__slider-title">{t('수면 시간 직접 조절 (분)', 'Adjust sleep duration (minutes)')}</span>
                <input aria-label={t('수면 시간 (분)', 'Sleep duration (minutes)')} type="range" min={q.min} max={q.max} step={1}
                  value={typeof value === 'number' ? value : 0}
                  onChange={event => answer(field, { responseState: 'ANSWERED', value: Number(event.target.value) })}
                />
              </label>
              <div className="morning-check__stepper-row">
                <span className="morning-check__slider-bounds">0{t('시간', ' hr')}</span>
                <div className="morning-check__choices morning-check__steppers">
                  <button type="button" aria-label={t('수면 1분 줄이기', 'Subtract one minute of sleep')} className="ios-stepper-btn"
                    onClick={() => answer(field, { responseState: 'ANSWERED', value: Math.max(0, Number(value ?? 0) - 1) })}>−1{t('분', ' min')}</button>
                  <button type="button" aria-label={t('수면 1분 늘리기', 'Add one minute of sleep')} className="ios-stepper-btn"
                    onClick={() => answer(field, { responseState: 'ANSWERED', value: Math.min(1440, Number(value ?? 0) + 1) })}>+1{t('분', ' min')}</button>
                </div>
                <span className="morning-check__slider-bounds">24{t('시간', ' hr')}</span>
              </div>
            </div>
          </div>
        ) : q.responseType === 'OPTIONAL_TEXT' ? (
          <div className="morning-check__textarea-wrap">
            <label htmlFor="support-note" className="morning-check__textarea-label">
              {t('전달하고 싶은 내용이 있으면 간단히 적어주세요. (선택)', 'Add a short note for TEAM CHIU (optional).')}
            </label>
            <textarea
              id="support-note"
              maxLength={500}
              placeholder={t('불편한 부위, 요청사항 등을 편하게 입력하세요.', 'Describe any discomfort or support you’d like.')}
              value={typeof value === 'string' ? value : ''}
              onChange={event => answer(field, event.target.value ? { responseState: 'ANSWERED', value: event.target.value } : undefined)}
              className="ios-textarea"
            />
          </div>
        ) : (
          <div className="morning-check__scale-wrapper">
            <div className={`morning-check__choices ${q.responseType.startsWith('ENUM') ? 'morning-check__enum-choices' : 'morning-check__scale-track ios-scale-control'}${isFatigue ? ' morning-check__scale-track--fatigue' : ''}`}>
              {(isFatigue ? fatigueOptions : q.responseType.startsWith('ENUM')
                ? q.anchors ?? []
                : Array.from({ length: (q.max ?? 10) - (q.min ?? 0) + 1 }, (_, i) => ({ value: i + (q.min ?? 0), labelKo: '', labelEn: '' }))
              ).map(option => (
                <button
                  key={option.value}
                  type="button"
                  value={isFatigue ? option.value : undefined}
                  aria-pressed={value === option.value}
                  onClick={isFatigue ? selectFatigue : () => answer(field, { responseState: 'ANSWERED', value: option.value })}
                  className={typeof option.value === 'number' ? 'morning-check__scale-btn ios-segmented-num' : 'ios-enum-btn'}
                >
                  {typeof option.value === 'number' ? option.value : t(option.labelKo, option.labelEn)}
                </button>
              ))}
            </div>

            {!q.responseType.startsWith('ENUM') && (() => {
              const minAnchor = q.anchors?.[0];
              const maxAnchor = q.anchors?.[q.anchors.length - 1];
              const minVal = minAnchor?.value ?? q.min ?? 0;
              const maxVal = maxAnchor?.value ?? q.max ?? 10;
              const minLabel = minAnchor ? t(minAnchor.labelKo, minAnchor.labelEn) : t('없음', 'None');
              const maxLabel = maxAnchor ? t(maxAnchor.labelKo, maxAnchor.labelEn) : t('극심함', 'Extreme');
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
                {(typeof value === 'number' && value > 0) || (Boolean(bodyCondition?.regions.length)) || showManualMapper ? (
                  <InteractiveBodyConditionMapper
                    lang={lang}
                    title={t('신체 불편감 부위 및 양상 (자가 체크)', 'Areas and types of discomfort')}
                    helperText={t('어느 부위가 어떻게 불편한지 구체적으로 짚어두면, 상태 변화를 정밀하게 추적합니다.',
                      'Select where you feel discomfort and what it feels like to track changes over time.')}
                    value={bodyCondition}
                    onChange={setBodyCondition}
                  />
                ) : (
                  <div className="morning-check__expand-mapper-row">
                    <button
                      type="button"
                      className="morning-check__expand-mapper-btn"
                      onClick={showMapper}
                    >
                      <Sparkles size={13} />
                      <span>{t('어디가 어떻게 불편한지 구체적으로 짚어보기', 'Describe where and how it feels uncomfortable')}</span>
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
              <span>{t('지금 답하기 어렵다면', 'If you can’t answer now')}</span>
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

        {(chosen || field === 'sleep_duration_min') && (
          <div className="morning-check__clear-wrap" aria-hidden={!chosen || undefined}>
            <button type="button" className="morning-check__clear ios-clear-btn" disabled={!chosen} onClick={() => answer(field)}>
              {t('선택 지우기', 'Clear selection')}
            </button>
          </div>
        )}
      </div>

      {/* Apple HIG Inset Footnote */}
      {q.helperTextKo && (
        <p className="actor-pilot__muted morning-check__helper ios-section-footer">
          {t(q.helperTextKo, q.helperTextEn ?? '')}
        </p>
      )}
    </fieldset>
  );
});
