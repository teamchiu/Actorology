import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Activity, Battery, Brain, Check, ChevronLeft, Home, LockKeyhole, MapPin, Video, Zap } from 'lucide-react';
import { calculateReadiness, sanitizeDailyCheckMetrics, type DailyAnswers, type DayMetrics } from '../../utils/scienceEngine';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';
import { submitDailyCheck } from '../../services/checkinSubmission';
import { getApiErrorDetails } from '../../api/apiClient';
import { clearActorSessionCaches, getTodayMetricsCache, getTodayStr, saveTodayMetricsCache } from '../../utils/storage';
import { useI18nStore, useT } from '../../i18n';
import { firebaseService } from '../../services/firebaseService';
import { createInitialCheckinAnswers } from '../../utils/checkinInitialState';
import { useCheckinDraftStore } from '../../stores/useCheckinDraftStore';

type StepId = 'perceivedRecovery' | 'fatigue' | 'mentalTension' | 'energyLevel' | 'focusArea' | 'sceneDemand';

export function checkinSlideTransform(direction: number, reducedMotion: boolean) {
  return reducedMotion ? 'none' : `translateX(${12 * direction}px)`;
}

interface DailyCheckStep {
  id: StepId;
  icon: ReactNode;
  domainKey: string;
  questionKey: string;
  helperKey: string;
  options: Array<{ value: number | string; labelKey: string }>;
}

const numericOptions = {
  recovery: [
    { value: 5, labelKey: 'daily_check.recovery.5' },
    { value: 4, labelKey: 'daily_check.recovery.4' },
    { value: 3, labelKey: 'daily_check.common.3' },
    { value: 2, labelKey: 'daily_check.recovery.2' },
    { value: 1, labelKey: 'daily_check.recovery.1' },
  ],
  burden: [
    { value: 1, labelKey: 'daily_check.burden.1' },
    { value: 2, labelKey: 'daily_check.burden.2' },
    { value: 3, labelKey: 'daily_check.common.3' },
    { value: 4, labelKey: 'daily_check.burden.4' },
    { value: 5, labelKey: 'daily_check.burden.5' },
  ],
  energy: [
    { value: 5, labelKey: 'daily_check.energy.5' },
    { value: 4, labelKey: 'daily_check.energy.4' },
    { value: 3, labelKey: 'daily_check.common.3' },
    { value: 2, labelKey: 'daily_check.energy.2' },
    { value: 1, labelKey: 'daily_check.energy.1' },
  ],
};

const areaOptions = [
  { value: 'General', labelKey: 'daily_check.area.none' },
  { value: 'Neck', labelKey: 'checkin.body.neck' },
  { value: 'Shoulders', labelKey: 'checkin.body.shoulders' },
  { value: 'Lower Back', labelKey: 'checkin.body.back_low' },
  { value: 'Pelvis', labelKey: 'checkin.body.pelvis' },
  { value: 'Knees/Joints', labelKey: 'checkin.body.joints' },
];

function submissionErrorMessage(error: unknown, lang: 'ko' | 'en') {
  const apiError = getApiErrorDetails(error);
  if (apiError) {
    if (apiError.status === 400 || apiError.code.startsWith('INVALID_DAILY_CHECK_')) {
      return lang === 'ko'
        ? '일부 답변을 확인하지 못했습니다. 이전 단계의 선택을 확인한 뒤 다시 저장해 주세요.'
        : 'Some answers could not be verified. Review the earlier choices and save again.';
    }
    if (apiError.status === 403) {
      return lang === 'ko'
        ? '현재 프로덕션에 저장할 권한을 확인하지 못했습니다. 설정을 확인해 주세요.'
        : 'Your permission for the current production could not be verified. Check Settings.';
    }
    if (apiError.status === 429) {
      return lang === 'ko'
        ? '짧은 시간에 요청이 많았습니다. 잠시 후 다시 저장해 주세요.'
        : 'There were too many requests in a short time. Try saving again shortly.';
    }
  }
  return lang === 'ko'
    ? '저장 연결이 잠시 끊겼습니다. 답변은 화면에 남아 있으니 다시 저장해 주세요.'
    : 'The save connection was interrupted. Your answers are still here; try saving again.';
}

function CompletionScreen({ queued, onDone }: { metrics: DayMetrics; queued: boolean; onDone: () => void }) {
  const t = useT();
  const lang = useI18nStore((state) => state.lang);
  const shouldReduceMotion = useReducedMotion();
  const enterTransform = shouldReduceMotion ? 'none' : 'translateY(8px)';
  const settledTransform = 'translateY(0)';
  const transition = { duration: shouldReduceMotion ? 0.16 : 0.2, ease: [0.23, 1, 0.32, 1] as const };

  return (
    <main className="chiu-screen clinical-checkin-screen">
      <div className="chiu-page clinical-complete">
        <motion.section
          className="checkin-state-card is-complete"
          aria-live="polite"
          initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.96, filter: shouldReduceMotion ? 'none' : 'blur(6px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: shouldReduceMotion ? 0.16 : 0.35, ease: [0.23, 1, 0.32, 1] }}
        >
          <motion.div
            className="checkin-state-icon"
            initial={{ opacity: 0, transform: shouldReduceMotion ? 'none' : 'scale(0.95)' }}
            animate={{ opacity: 1, transform: 'scale(1)' }}
            transition={transition}
          >
            <Check size={25} />
          </motion.div>
          <motion.p className="clinical-kicker" initial={{ opacity: 0, transform: enterTransform }} animate={{ opacity: 1, transform: settledTransform }} transition={transition}>
            {t('daily_check.title')}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, transform: enterTransform }} animate={{ opacity: 1, transform: settledTransform }} transition={transition}>
            {t(queued ? 'daily_check.queued_title' : 'daily_check.complete_title')}
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={transition}>
            {queued
              ? (lang === 'ko'
                  ? '네트워크 연결이 원활하지 않아 기록을 암호화하여 안전하게 기기에 보관했습니다. 연결이 복구되면 즉시 자동 전송됩니다.'
                  : t('daily_check.queued_body'))
              : t('daily_check.complete_body')}
          </motion.p>
          <motion.button type="button" className="chiu-primary-btn" onClick={onDone} initial={{ opacity: 0, transform: enterTransform }} animate={{ opacity: 1, transform: settledTransform }} transition={transition}>
            <Home size={16} />
            {t('daily_check.complete_cta')}
          </motion.button>
        </motion.section>
      </div>
    </main>
  );
}

function TeamChiuLockedScreen({ onDone }: { onDone: () => void }) {
  const lang = useI18nStore((state) => state.lang);

  return (
    <main className="chiu-screen clinical-checkin-screen">
      <div className="chiu-page team-chiu-lock">
        <section className="checkin-state-card is-locked">
          <div className="checkin-state-icon" aria-hidden="true">
            <LockKeyhole size={24} />
          </div>
          <p className="clinical-kicker">TEAM CHIU</p>
          <h1>{lang === 'ko' ? '오늘 체크는 완료됐어요' : 'Today is locked'}</h1>
          <p>
            {lang === 'ko'
              ? '오늘 기록은 안전하게 저장됐습니다. 데이터의 흐름을 지키기 위해 하루에 한 번만 체크할 수 있어요.'
              : 'Today’s record is safely saved. To keep the trend reliable, check-in is available once per day.'}
          </p>
          <div className="checkin-state-note">{lang === 'ko' ? '내일 다시 체크할 수 있어요' : 'Check in again tomorrow'}</div>
          <button type="button" className="chiu-primary-btn" onClick={onDone}>
            <Home size={16} />
            {lang === 'ko' ? '오늘 화면으로 이동' : 'Go to Today'}
          </button>
        </section>
      </div>
    </main>
  );
}

export default function CheckinPage() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const t = useT();
  const lang = useI18nStore((state) => state.lang);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const userRole = profile?.role || 'actor';
  const canSubmitActorCheckin = userRole === 'actor';
  const nonActorRoute = userRole === 'admin' ? '/admin' : userRole === 'staff' || userRole === 'trainer' ? '/staff' : '/me/today';

  const assignedProductionIds = profile?.productionIds ?? [];
  const productionId = [profile?.activeProductionId, activeProductionId]
    .find((candidate): candidate is string => Boolean(candidate) && assignedProductionIds.includes(candidate as string))
    ?? assignedProductionIds[0]
    ?? profile?.activeProductionId
    ?? activeProductionId;
  const initialDraft = useMemo(() => {
    const candidate = useCheckinDraftStore.getState().draft;
    return candidate && candidate.actorId === user?.uid && candidate.productionId === productionId ? candidate : null;
  }, [productionId, user?.uid]);
  const [step, setStep] = useState(initialDraft?.step ?? 0);
  const [answers, setAnswers] = useState<Partial<DailyAnswers>>(initialDraft?.answers ?? createInitialCheckinAnswers());
  const [customFocusArea, setCustomFocusArea] = useState(initialDraft?.customFocusArea ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [checkingLock, setCheckingLock] = useState(true);
  const [todayLocked, setTodayLocked] = useState(false);
  const [completedMetrics, setCompletedMetrics] = useState<DayMetrics | null>(null);
  const [queuedToday, setQueuedToday] = useState(false);
  const [error, setError] = useState('');
  // Apple §7 Spatial Consistency: track step direction for animation
  const stepDirectionRef = useRef<1 | -1>(1);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!checkingLock && !completedMetrics && !todayLocked && !queuedToday) {
      questionHeadingRef.current?.focus();
    }
  }, [checkingLock, completedMetrics, queuedToday, step, todayLocked]);

  useEffect(() => {
    const hasDraft = step > 0 && !completedMetrics && !todayLocked;
    const preventUnload = (event: BeforeUnloadEvent) => {
      if (!hasDraft) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', preventUnload);
    return () => window.removeEventListener('beforeunload', preventUnload);
  }, [completedMetrics, step, todayLocked]);

  useEffect(() => {
    if (!user || step === 0 || completedMetrics || todayLocked) return;
    useCheckinDraftStore.getState().setDraft({
      actorId: user.uid,
      productionId,
      step,
      answers,
      customFocusArea,
    });
  }, [answers, completedMetrics, customFocusArea, productionId, step, todayLocked, user]);

  useEffect(() => {
    if (!canSubmitActorCheckin) {
      navigate(nonActorRoute, { replace: true });
      return;
    }
    if (profile?.consentVersion !== 'v1') {
      navigate('/me/consent', { replace: true });
    }
  }, [canSubmitActorCheckin, navigate, nonActorRoute, profile?.consentVersion]);

  useEffect(() => {
    let cancelled = false;
    async function checkTodayLock() {
      if (!user || !canSubmitActorCheckin || profile?.consentVersion !== 'v1') {
        if (!cancelled) setCheckingLock(false);
        return;
      }

      const prodId = productionId;
      try {
        const hasPending = await useOfflineQueueStore.getState().hasPendingCheckin(user.uid, prodId, getTodayStr());
        if (hasPending) {
          if (!cancelled) {
            setQueuedToday(true);
            setCheckingLock(false);
          }
          return;
        }
      } catch {
        // Continue with the authoritative server lock check when secure local
        // storage is unavailable in a restricted browser.
      }
      const cacheScope = { uid: user.uid, productionId: prodId };
      const cachedToday = getTodayMetricsCache<DayMetrics>(cacheScope);
      if (cachedToday) {
        if (!cancelled) {
          useCheckinDraftStore.getState().clearDraft();
          setTodayLocked(true);
          setCheckingLock(false);
        }
        return;
      }

      try {
        const cloudToday = await firebaseService.getTodayCheckin(user.uid, getTodayStr());
        if (!cancelled && cloudToday && cloudToday.productionId === prodId) {
          useCheckinDraftStore.getState().clearDraft();
          saveTodayMetricsCache(cacheScope, cloudToday.metrics);
          setTodayLocked(true);
          setCheckingLock(false);
          return;
        }
      } catch {
        // If the lock check cannot reach the server, allow the user to proceed.
        // Submission still goes through the normal online/offline queue path.
      }

      if (!cancelled) setCheckingLock(false);
    }

    checkTodayLock();
    return () => {
      cancelled = true;
    };
  }, [canSubmitActorCheckin, navigate, productionId, profile?.consentVersion, user]);

  const steps = useMemo<DailyCheckStep[]>(() => [
    {
      id: 'perceivedRecovery',
      icon: <Battery size={20} />,
      domainKey: 'daily_check.domain.recovery',
      questionKey: 'daily_check.q.recovery',
      helperKey: 'daily_check.helper',
      options: numericOptions.recovery,
    },
    {
      id: 'fatigue',
      icon: <Zap size={20} />,
      domainKey: 'daily_check.domain.fatigue',
      questionKey: 'daily_check.q.fatigue',
      helperKey: 'daily_check.helper',
      options: numericOptions.burden,
    },
    {
      id: 'mentalTension',
      icon: <Brain size={20} />,
      domainKey: 'daily_check.domain.tension',
      questionKey: 'daily_check.q.tension',
      helperKey: 'daily_check.helper',
      options: numericOptions.burden,
    },
    {
      id: 'energyLevel',
      icon: <Activity size={20} />,
      domainKey: 'daily_check.domain.energy',
      questionKey: 'daily_check.q.energy',
      helperKey: 'daily_check.helper',
      options: numericOptions.energy,
    },
    {
      id: 'focusArea',
      icon: <MapPin size={20} />,
      domainKey: 'daily_check.domain.area',
      questionKey: 'daily_check.q.area',
      helperKey: 'daily_check.area_helper',
      options: areaOptions,
    },
    {
      id: 'sceneDemand',
      icon: <Video size={20} />,
      domainKey: 'daily_check.domain.scene',
      questionKey: 'daily_check.q.scene',
      helperKey: 'daily_check.helper',
      options: numericOptions.burden,
    },
  ], []);

  const currentStep = steps[step] ?? steps[steps.length - 1];

  const completeCheckin = async (finalAnswers: Partial<DailyAnswers>) => {
    if (!user || submitting || !canSubmitActorCheckin) return;
    setSubmitting(true);
    setError('');

    const optimisticMetrics = sanitizeDailyCheckMetrics(calculateReadiness(finalAnswers));
    const dateStr = getTodayStr();
    const prodId = productionId;
    const focusArea = finalAnswers.customFocusArea?.trim() || String(finalAnswers.focusArea || '').trim();
    const checkinPayload = {
      userId: user.uid,
      date: dateStr,
      answers: {
        perceivedRecovery: Number(finalAnswers.perceivedRecovery),
        fatigue: Number(finalAnswers.fatigue),
        mentalTension: Number(finalAnswers.mentalTension),
        energyLevel: Number(finalAnswers.energyLevel),
        focusArea,
        customFocusArea: finalAnswers.customFocusArea?.trim() || undefined,
        sceneDemand: Number(finalAnswers.sceneDemand),
      },
      productionId: prodId,
    };

    const complete = (metrics: DayMetrics, queued = false) => {
      useCheckinDraftStore.getState().clearDraft();
      setQueuedToday(queued);
      setCompletedMetrics(metrics);
    };

    try {
      if (!navigator.onLine) {
        await useOfflineQueueStore.getState().enqueue(checkinPayload);
        complete(optimisticMetrics, true);
      } else {
        const response = await submitDailyCheck(checkinPayload);
        saveTodayMetricsCache({ uid: user.uid, productionId: prodId }, response.metrics);
        complete(response.metrics);
      }
    } catch (error) {
      const apiError = getApiErrorDetails(error);
      if (apiError && ['CONSENT_REQUIRED', 'CONSENT_VERSION_MISMATCH', 'CONSENT_INVALID'].includes(apiError.code)) {
        clearActorSessionCaches(user.uid, prodId);
        await useOfflineQueueStore.getState().clearQueueForUser(user.uid);
        useCheckinDraftStore.getState().clearDraft();
        navigate('/me/consent', { replace: true });
        return;
      }
      if (apiError && (apiError.status === 409 || apiError.code === 'DAILY_CHECK_ALREADY_EXISTS' || apiError.message === 'DAILY_CHECK_ALREADY_EXISTS')) {
        useCheckinDraftStore.getState().clearDraft();
        setTodayLocked(true);
        return;
      }

      const canRetryLater = !apiError || apiError.status >= 500;
      if (!canRetryLater) {
        setError(submissionErrorMessage(error, lang));
        return;
      }

      try {
        await useOfflineQueueStore.getState().enqueue(checkinPayload);
        complete(optimisticMetrics, true);
      } catch {
        setError(submissionErrorMessage(error, lang));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleChoice = (value: number | string) => {
    setError('');
    const nextAnswers = { ...answers, [currentStep.id]: value };
    setAnswers(nextAnswers);
    if (step < steps.length - 1) {
      stepDirectionRef.current = 1;
      setStep(step + 1);
    }
  };

  const handleAreaChoice = (value: string) => {
    setError('');
    setCustomFocusArea('');
    setAnswers({ ...answers, focusArea: value, customFocusArea: undefined });
    stepDirectionRef.current = 1;
    setStep(step + 1);
  };

  const handleCustomAreaSubmit = () => {
    const nextArea = customFocusArea.trim();
    if (!nextArea) return;
    setError('');
    setAnswers({ ...answers, focusArea: nextArea, customFocusArea: nextArea });
    stepDirectionRef.current = 1;
    setStep(step + 1);
  };

  const handleBack = () => {
    setError('');
    if (step > 0) { stepDirectionRef.current = -1; setStep(step - 1); }
    else {
      useCheckinDraftStore.getState().clearDraft();
      navigate('/me/today');
    }
  };

  if (!canSubmitActorCheckin) return null;
  if (checkingLock) {
    return (
      <main className="chiu-screen clinical-checkin-screen" lang={lang}>
        <div className="chiu-page clinical-complete">
          <section className="checkin-state-card is-loading">
            <div className="checkin-state-icon"><Activity size={24} /></div>
            <p className="clinical-kicker">{t('daily_check.title')}</p>
            <h1>{lang === 'ko' ? '오늘 기록을 확인하고 있어요' : 'Checking today’s record'}</h1>
          </section>
        </div>
      </main>
    );
  }
  if (todayLocked) return <TeamChiuLockedScreen onDone={() => navigate('/me/today', { replace: true })} />;
  if (queuedToday && !completedMetrics) {
    return (
      <main className="chiu-screen clinical-checkin-screen" lang={lang}>
        <div className="chiu-page clinical-complete">
          <section className="checkin-state-card is-complete" role="status">
            <div className="checkin-state-icon"><LockKeyhole size={24} /></div>
            <p className="clinical-kicker">{t('daily_check.title')}</p>
            <h1>{t('daily_check.queued_title')}</h1>
            <p>{t('daily_check.queued_body')}</p>
            <button type="button" className="chiu-primary-btn" onClick={() => navigate('/me/today')}>
              <Home size={16} />{t('daily_check.complete_cta')}
            </button>
          </section>
        </div>
      </main>
    );
  }
  if (completedMetrics) return <CompletionScreen metrics={completedMetrics} queued={queuedToday} onDone={() => navigate('/me/today')} />;

  const isNumeric = currentStep.id !== 'focusArea';
  // No visual default: an option is highlighted only after the actor chooses it.
  const currentValue = answers[currentStep.id];

  return (
    <main className="chiu-screen clinical-checkin-screen" lang={lang} style={{ position: 'relative' }}>
      <div className="chiu-page clinical-checkin-flow">
        <header className="clinical-checkin-top">
          <button type="button" className="chiu-icon-btn" onClick={handleBack} aria-label={t('daily_check.back')}>
            <ChevronLeft size={18} />
          </button>
          <div>
            <p>{t(currentStep.domainKey)}</p>
            <strong>{t('daily_check.title')}</strong>
          </div>
          <span className="clinical-checkin-count">{step + 1}/{steps.length}</span>
        </header>

        {/* WHOOP-style segment progress bar */}
        <div
          className="segment-bar"
          role="progressbar"
          aria-label={`${step + 1} / ${steps.length}`}
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={step + 1}
        >
          {steps.map((s, i) => (
            <div
              key={s.id}
              className={`segment-slot ${i < step ? 'complete' : i === step ? 'active' : ''}`}
            />
          ))}
        </div>

        {error && (
          <div role="alert" className="chiu-card pad checkin-submit-error" style={{ marginBottom: 14, color: 'var(--chiu-focus)' }}>
            <span>{error}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.section
            key={currentStep.id}
            className="clinical-question premium-glass-card"
            style={{ position: 'relative', overflow: 'hidden' }}
            aria-live="polite"
            initial={{ opacity: 0, transform: checkinSlideTransform(stepDirectionRef.current, Boolean(shouldReduceMotion)) }}
            animate={{ opacity: 1, transform: 'translateX(0)' }}
            exit={{ opacity: 0, transform: checkinSlideTransform(-stepDirectionRef.current, Boolean(shouldReduceMotion)) }}
            transition={{ duration: shouldReduceMotion ? 0.16 : 0.2, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="clinical-question-signal">
              <div className="clinical-question-icon">{currentStep.icon}</div>
              <span className="clinical-step-pill">{t(currentStep.domainKey)}</span>
            </div>
            <h2 ref={questionHeadingRef} tabIndex={-1}>{t(currentStep.questionKey)}</h2>
            <p>{t(currentStep.helperKey)}</p>

            <div className="checkin-interactive-area">
              <div className={isNumeric ? 'checkin-option-list' : 'checkin-chips-grid'}>
                {currentStep.options.map((opt) => {
                  const selected = currentValue === opt.value;
                    return isNumeric ? (
                    <motion.button
                      type="button"
                      key={opt.value}
                      className={`checkin-score-option ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={submitting}
                      onClick={() => handleChoice(opt.value as number)}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                      animate={selected ? { scale: [0.95, 1.02, 1] } : {}}
                      transition={{ type: 'tween', duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                    >
                      <b>{opt.value}</b>
                      <span>{t(opt.labelKey)}</span>
                    </motion.button>
                  ) : (
                    <button
                      type="button"
                      key={opt.value}
                      className={`checkin-chip ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                      disabled={submitting}
                      onClick={() => handleAreaChoice(opt.value as string)}
                    >
                      {t(opt.labelKey)}
                    </button>
                  );
                })}
              </div>

              {!isNumeric && (
                <div className="checkin-custom-area">
                  <label htmlFor="custom-focus-area">{t('daily_check.area.custom_label')}</label>
                  <div>
                    <input
                      id="custom-focus-area"
                      type="text"
                      value={customFocusArea}
                      onChange={(event) => setCustomFocusArea(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') handleCustomAreaSubmit();
                      }}
                      placeholder={t('daily_check.area.custom_placeholder')}
                    />
                    <button
                      type="button"
                      onClick={handleCustomAreaSubmit}
                      disabled={!customFocusArea.trim()}
                    >
                      {t('daily_check.area.custom_submit')}
                    </button>
                  </div>
                </div>
              )}

              {isNumeric && step === steps.length - 1 && currentValue !== undefined && (
                <button
                  type="button"
                  className="checkin-final-submit chiu-primary-btn"
                  onClick={() => completeCheckin(answers)}
                  disabled={submitting}
                >
                  {submitting
                    ? t('daily_check.saving')
                    : t(error ? 'daily_check.retry' : 'daily_check.submit')}
                </button>
              )}
            </div>
          </motion.section>
        </AnimatePresence>
      </div>
    </main>
  );
}
