import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Moon, Zap, Activity, Brain, Shield, Target, Check } from 'lucide-react';
import { useT, useI18nStore } from '../../i18n';
import { calculateReadiness, getAdaptiveBranches, type DailyAnswers, type DayMetrics } from '../../utils/scienceEngine';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';
import { firebaseService } from '../../services/firebaseService';
import { getTodayStr, saveTodayMetricsCache } from '../../utils/storage';
import { BodySelector, BODY_PARTS } from '../../components/ui/BodySelector';

type ScoreStepId = keyof Omit<DailyAnswers, 'focusArea' | 'demandingScene' | 'painType'>;
type CheckinStep =
  | { id: ScoreStepId; question: string; icon: ReactNode; type: 'score'; prefix: string; domain: string; domainColor: string; options?: Record<number, string> }
  | { id: 'focusArea'; question: string; icon: ReactNode; type: 'body'; domain: string; domainColor: string }
  | { id: 'painType'; question: string; icon: ReactNode; type: 'pain_select'; domain: string; domainColor: string }
  | { id: 'demandingScene'; question: string; icon: ReactNode; type: 'text'; domain: string; domainColor: string };

// Domain-specific color mapping
const DOMAIN_COLORS: Record<string, string> = {
  SLEEP:    '#38BDF8',  // sky blue
  BODY:     '#F59E0B',  // amber
  'BODY MAP': '#FF8C00',
  MIND:     '#A78BFA',  // purple
  RESERVE:  '#34D399',  // emerald
  SCENE:    '#00F260',  // green
};

const DOMAIN_LABELS: Record<string, { ko: string; en: string }> = {
  SLEEP: { ko: '수면', en: 'Sleep' },
  BODY: { ko: '몸 상태', en: 'Body' },
  'BODY MAP': { ko: '부위', en: 'Body Map' },
  MIND: { ko: '마음', en: 'Mind' },
  RESERVE: { ko: '예비력', en: 'Reserve' },
  SCENE: { ko: '장면 부담', en: 'Scene Load' },
};

const V7_COPY = {
  ko: {
    questions: {
      hydrationStatus: '지금 수분 상태는 어떤가요?',
      fuelingStatus: '오늘 촬영/훈련을 버틸 에너지 보충은 충분한가요?',
      mentalFatigue: '생각이 평소보다 무겁거나 느리게 느껴지나요?',
      painNovelty: '통증이나 불편감이 오늘 새로 생겼거나 평소보다 악화됐나요?',
      movementLimit: '현재 불편감이 동작 범위나 반복 수행을 제한하나요?',
      historyRelatedPain: '기존 부상/관리 부위와 관련된 불편감인가요?',
      sceneComplexity: '오늘 장면의 반복, 기술, 환경 부담은 어느 정도인가요?',
    },
    options: {
      hydration: {
        5: '충분함 (갈증 거의 없음 / 소변색 양호)',
        4: '대체로 충분함',
        3: '보통',
        2: '부족함 (갈증 또는 입마름)',
        1: '매우 부족함 (어지러움/두통/짙은 소변 느낌)',
      },
      fueling: {
        5: '충분함 (최근 식사/간식 좋음)',
        4: '대체로 충분함',
        3: '보통',
        2: '부족함 (공복감/힘 빠짐)',
        1: '매우 부족함 (버티기 어려움)',
      },
      mentalFatigue: {
        5: '매우 심함 (판단/반응이 확실히 느림)',
        4: '높음 (대사/큐 처리에 부담)',
        3: '보통',
        2: '낮음',
        1: '없음 (머리가 맑음)',
      },
      painNovelty: {
        5: '새롭고 뚜렷하게 악화됨',
        4: '평소보다 악화됨',
        3: '비슷하지만 신경 쓰임',
        2: '평소 수준의 가벼운 불편감',
        1: '새 통증 없음',
      },
      movementLimit: {
        5: '동작 수행이 어렵거나 중단 필요',
        4: '범위/속도/반복에 제한 큼',
        3: '보통 제한',
        2: '가벼운 제한',
        1: '제한 없음',
      },
      historyRelatedPain: {
        5: '같은 부위이며 재발 느낌이 강함',
        4: '같거나 가까운 관리 부위',
        3: '잘 모르겠음',
        2: '관련은 약해 보임',
        1: '기존 부상/관리 부위와 무관함',
      },
      sceneComplexity: {
        5: '매우 높음 (반복+기술+환경 부담)',
        4: '높음 (반복/액션/감정 소모 큼)',
        3: '보통',
        2: '낮음',
        1: '매우 낮음',
      },
    },
  },
  en: {
    questions: {
      hydrationStatus: 'How is your hydration right now?',
      fuelingStatus: 'Have you fueled enough for today\'s shoot or training load?',
      mentalFatigue: 'Does your thinking feel heavier or slower than usual?',
      painNovelty: 'Is today\'s pain or discomfort new, or worse than usual?',
      movementLimit: 'Is discomfort limiting your range of motion or repeated work?',
      historyRelatedPain: 'Is this related to a previous injury or managed area?',
      sceneComplexity: 'How demanding are today\'s repetitions, technical actions, and environment?',
    },
    options: {
      hydration: {
        5: 'Well hydrated',
        4: 'Mostly hydrated',
        3: 'Average',
        2: 'Low hydration',
        1: 'Very low hydration',
      },
      fueling: {
        5: 'Well fueled',
        4: 'Mostly fueled',
        3: 'Average',
        2: 'Under-fueled',
        1: 'Very under-fueled',
      },
      mentalFatigue: {
        5: 'Very high (thinking/reacting clearly slower)',
        4: 'High (cues and decisions feel harder)',
        3: 'Moderate',
        2: 'Low',
        1: 'None (clear and sharp)',
      },
      painNovelty: {
        5: 'New and clearly worse',
        4: 'Worse than usual',
        3: 'Similar but noticeable',
        2: 'Mild usual discomfort',
        1: 'No new pain',
      },
      movementLimit: {
        5: 'Hard to perform or should stop',
        4: 'Major limit to range, speed, or repeats',
        3: 'Moderate limit',
        2: 'Mild limit',
        1: 'No limitation',
      },
      historyRelatedPain: {
        5: 'Same area and strongly feels recurrent',
        4: 'Same or nearby managed area',
        3: 'Not sure',
        2: 'Probably weakly related',
        1: 'Not related to previous injury or care',
      },
      sceneComplexity: {
        5: 'Very high (repetition + skill + environment)',
        4: 'High (repetition, action, or emotion-heavy)',
        3: 'Moderate',
        2: 'Low',
        1: 'Very low',
      },
    },
  },
} as const;

export default function CheckinPage() {
  const navigate = useNavigate();
  const t        = useT();
  const { lang, setLang } = useI18nStore();
  const { user, profile } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const copy = V7_COPY[lang];
  const optionSet = (name: keyof typeof copy.options) => copy.options[name] as Record<number, string>;
  const userRole = profile?.role || 'actor';
  const canSubmitActorCheckin = userRole === 'actor';
  const nonActorRoute = userRole === 'admin' ? '/admin' : (userRole === 'staff' || userRole === 'trainer') ? '/staff' : '/me/today';

  const [step, setStep]               = useState(0);
  const [selectedParts, setSelectedParts] = useState<string[]>([]);
  const [sceneInput, setSceneInput]   = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [answers, setAnswers]         = useState<Partial<DailyAnswers>>({
    focusArea: 'General',
    demandingScene: 'Standard',
  });
  const [completedMetrics, setCompletedMetrics] = useState<DayMetrics | null>(null);

  useEffect(() => {
    if (!canSubmitActorCheckin) {
      navigate(nonActorRoute, { replace: true });
    }
  }, [canSubmitActorCheckin, navigate, nonActorRoute]);

  const buildSteps = (source: Partial<DailyAnswers>): CheckinStep[] => {
    const fastSteps: CheckinStep[] = [];
    const add = (next: CheckinStep) => {
      if (!fastSteps.some(existing => existing.id === next.id)) fastSteps.push(next);
    };

    add({ id: 'sleepDuration', question: t('q_sleep_duration'), icon: <Moon size={22} />, type: 'score', prefix: 'lvl_sleep_duration_', domain: 'SLEEP', domainColor: DOMAIN_COLORS.SLEEP });
    add({ id: 'sleepQuality', question: t('q_sleep'), icon: <Moon size={22} />, type: 'score', prefix: 'lvl_sleep_', domain: 'SLEEP', domainColor: DOMAIN_COLORS.SLEEP });
    add({ id: 'perceivedRecovery', question: t('q_recovery'), icon: <Shield size={22} />, type: 'score', prefix: 'lvl_recovery_', domain: 'BODY', domainColor: DOMAIN_COLORS.BODY });
    add({ id: 'fatigue', question: t('q_fatigue'), icon: <Activity size={22} />, type: 'score', prefix: 'lvl_fatigue_', domain: 'BODY', domainColor: DOMAIN_COLORS.BODY });
    add({ id: 'muscleSoreness', question: t('q_soreness'), icon: <Shield size={22} />, type: 'score', prefix: 'lvl_soreness_', domain: 'BODY', domainColor: DOMAIN_COLORS.BODY });
    add({ id: 'mentalTension', question: t('q_mental'), icon: <Brain size={22} />, type: 'score', prefix: 'lvl_mental_', domain: 'MIND', domainColor: DOMAIN_COLORS.MIND });
    add({ id: 'illnessSignals', question: t('q_illness'), icon: <Shield size={22} />, type: 'score', prefix: 'lvl_illness_', domain: 'RESERVE', domainColor: DOMAIN_COLORS.RESERVE });
    add({ id: 'sceneDemand', question: t('q_scene_demand'), icon: <Target size={22} />, type: 'score', prefix: 'lvl_scene_demand_', domain: 'SCENE', domainColor: DOMAIN_COLORS.SCENE });

    const branches = getAdaptiveBranches(source);

    if (branches.includes('sleep-depth')) {
      add({ id: 'wakeReadiness', question: t('q_wake_readiness'), icon: <Activity size={22} />, type: 'score', prefix: 'lvl_wake_', domain: 'SLEEP', domainColor: DOMAIN_COLORS.SLEEP });
      add({ id: 'sleepContinuity', question: t('q_sleep_continuity'), icon: <Moon size={22} />, type: 'score', prefix: 'lvl_sleep_continuity_', domain: 'SLEEP', domainColor: DOMAIN_COLORS.SLEEP });
    }

    if (branches.includes('body-depth')) {
      add({ id: 'energyLevel', question: t('q_energy'), icon: <Zap size={22} />, type: 'score', prefix: 'lvl_energy_', domain: 'BODY', domainColor: DOMAIN_COLORS.BODY });
      add({ id: 'jointStiffness', question: t('q_joint_stiffness'), icon: <Shield size={22} />, type: 'score', prefix: 'lvl_joint_', domain: 'BODY', domainColor: DOMAIN_COLORS.BODY });
    }

    if (branches.includes('pain-screen')) {
      add({ id: 'focusArea', question: t('q_area'), icon: <Shield size={22} />, type: 'body', domain: 'BODY MAP', domainColor: DOMAIN_COLORS['BODY MAP'] });
      add({ id: 'painType', question: lang === 'ko' ? '해당 부위의 통증 양상은 어떤가요?' : 'What kind of pain is present?', icon: <Shield size={22} />, type: 'pain_select', domain: 'BODY MAP', domainColor: DOMAIN_COLORS['BODY MAP'] });
      add({ id: 'discomfortIntensity', question: t('q_discomfort'), icon: <Target size={22} />, type: 'score', prefix: 'lvl_discomfort_', domain: 'BODY MAP', domainColor: DOMAIN_COLORS['BODY MAP'] });
      add({ id: 'painNovelty', question: copy.questions.painNovelty, icon: <Shield size={22} />, type: 'score', prefix: 'v7_pain_novelty_', domain: 'BODY MAP', domainColor: DOMAIN_COLORS['BODY MAP'], options: optionSet('painNovelty') });
      add({ id: 'movementLimit', question: copy.questions.movementLimit, icon: <Activity size={22} />, type: 'score', prefix: 'v7_movement_limit_', domain: 'BODY MAP', domainColor: DOMAIN_COLORS['BODY MAP'], options: optionSet('movementLimit') });
      add({ id: 'historyRelatedPain', question: copy.questions.historyRelatedPain, icon: <Shield size={22} />, type: 'score', prefix: 'v7_history_related_', domain: 'BODY MAP', domainColor: DOMAIN_COLORS['BODY MAP'], options: optionSet('historyRelatedPain') });
    }

    if (branches.includes('mind-depth')) {
      add({ id: 'focusClarity', question: t('q_focus_clarity'), icon: <Brain size={22} />, type: 'score', prefix: 'lvl_focus_', domain: 'MIND', domainColor: DOMAIN_COLORS.MIND });
      add({ id: 'moodStability', question: t('q_mood'), icon: <Brain size={22} />, type: 'score', prefix: 'lvl_mood_', domain: 'MIND', domainColor: DOMAIN_COLORS.MIND });
      add({ id: 'mentalFatigue', question: copy.questions.mentalFatigue, icon: <Brain size={22} />, type: 'score', prefix: 'v7_mental_fatigue_', domain: 'MIND', domainColor: DOMAIN_COLORS.MIND, options: optionSet('mentalFatigue') });
    }

    const needsReserveDetail =
      branches.includes('illness-screen') ||
      (source.fatigue ?? 0) >= 4 ||
      (source.perceivedRecovery ?? 5) <= 2 ||
      (source.sceneDemand ?? 0) >= 4;

    if (needsReserveDetail) {
      add({ id: 'hydrationStatus', question: copy.questions.hydrationStatus, icon: <Shield size={22} />, type: 'score', prefix: 'v7_hydration_', domain: 'RESERVE', domainColor: DOMAIN_COLORS.RESERVE, options: optionSet('hydration') });
      add({ id: 'fuelingStatus', question: copy.questions.fuelingStatus, icon: <Shield size={22} />, type: 'score', prefix: 'v7_fueling_', domain: 'RESERVE', domainColor: DOMAIN_COLORS.RESERVE, options: optionSet('fueling') });
    }

    if (branches.includes('scene-depth')) {
      add({ id: 'sceneComplexity', question: copy.questions.sceneComplexity, icon: <Target size={22} />, type: 'score', prefix: 'v7_scene_complexity_', domain: 'SCENE', domainColor: DOMAIN_COLORS.SCENE, options: optionSet('sceneComplexity') });
      add({ id: 'demandingScene', question: t('q_demanding'), icon: <Target size={22} />, type: 'text', domain: 'SCENE', domainColor: DOMAIN_COLORS.SCENE });
    }

    return fastSteps;
  };

  const steps = buildSteps(answers);

  const handleChoice = (val: number) => {
    const currentStepConfig = steps[step];
    if (!currentStepConfig) return;
    const newAnswers  = { ...answers, [currentStepConfig.id]: val };
    setAnswers(newAnswers);
    const nextSteps = buildSteps(newAnswers);
    if (step < nextSteps.length - 1) setStep(step + 1);
    else completeCheckin(newAnswers);
  };

  const handleBodyNext = () => {
    const focusAreaString = selectedParts
      .map(id => { const part = BODY_PARTS.find(p => p.id === id); return part ? t(part.labelKey) : id; })
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(', ') || 'General';
    setAnswers({ ...answers, focusArea: focusAreaString });
    setStep(step + 1);
  };

  const handleSceneSubmit = () => {
    completeCheckin({ ...answers, demandingScene: sceneInput.trim() || 'Standard' });
  };

  const completeCheckin = async (finalAnswers: Partial<DailyAnswers>) => {
    if (!user || submitting || !canSubmitActorCheckin) return;
    setSubmitting(true);
    
    const metrics = calculateReadiness(finalAnswers);
    const dateStr = getTodayStr();
    const prodId = profile?.activeProductionId || activeProductionId;
    saveTodayMetricsCache(prodId, metrics);
    
    const checkinPayload = {
      userId: user.uid,
      date: dateStr,
      answers: metrics.answers,
      metrics,
      productionId: prodId
    };

    if (!navigator.onLine) {
      try {
        await useOfflineQueueStore.getState().enqueue(checkinPayload);
        setCompletedMetrics(metrics);
      } catch (queueErr: any) {
        console.error('[CheckinPage] Failed to queue checkin:', queueErr);
        alert(lang === 'ko'
          ? `오프라인 저장에 실패했습니다: ${queueErr.message || queueErr}`
          : `Failed to save offline: ${queueErr.message || queueErr}`);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      await firebaseService.saveCheckin(
        user.uid,
        dateStr,
        metrics.answers,
        metrics,
        prodId
      );
      setCompletedMetrics(metrics);
    } catch (err: any) {
      console.error('[CheckinPage] Failed to save checkin, falling back to local queue:', err);
      try {
        await useOfflineQueueStore.getState().enqueue(checkinPayload);
        setCompletedMetrics(metrics);
      } catch (queueErr: any) {
        console.error('[CheckinPage] Failed to queue after write error:', queueErr);
        alert(lang === 'ko'
          ? `체크인 저장에 실패했습니다. 다시 시도해 주세요. (${err.message || err})`
          : `Failed to save checkin. Please try again. (${err.message || err})`);
      }
    } finally {
      setSubmitting(false);
    }
  };

const handleBack = () => {
  if (step > 0) setStep(step - 1);
  else navigate(-1);
};

const currentStepConfig = steps[step] ?? steps[steps.length - 1];
const progressPercent = Math.round(((step + 1) / steps.length) * 100);
const domainLabel = DOMAIN_LABELS[currentStepConfig?.domain ?? 'BODY']?.[lang] ?? currentStepConfig?.domain;

if (!canSubmitActorCheckin) return null;

if (completedMetrics) {
  const subscores = completedMetrics.subscores ?? {
    sleepRecovery: completedMetrics.labels.sleep,
    bodyReadiness: 100 - completedMetrics.labels.load,
    mentalReadiness: completedMetrics.readiness,
    strainReserve: completedMetrics.readiness,
    sceneTolerance: completedMetrics.labels.scene,
  };
  const sortedSubscores = Object.entries(subscores)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2);

  const subscoreNames: Record<string, { ko: string; en: string }> = {
    sleepRecovery: { ko: '수면 회복', en: 'Sleep Recovery' },
    bodyReadiness: { ko: '신체 가용성', en: 'Body Capacity' },
    mentalReadiness: { ko: '정서 가용성', en: 'Emotional Capacity' },
    strainReserve: { ko: '부하 여유도', en: 'Load Reserve' },
    sceneTolerance: { ko: '장면 대응력', en: 'Scene Tolerance' },
  };

  return (
    <div className="theme-light-chiu" style={{
      minHeight: '100vh',
      background: 'var(--bg-core)',
      color: 'var(--t-primary)',
      padding: '60px 24px 100px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{ maxWidth: 360, width: '100%', textAlign: 'center' }}>
        <div style={{
          width: 54, height: 54, borderRadius: '50%',
          border: '2px solid var(--c-chiu-red)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--c-chiu-red)', margin: '0 auto 32px',
        }}>
          <Check size={26} strokeWidth={2.5} />
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 600, marginBottom: 12, letterSpacing: '-0.02em', color: 'var(--t-primary)' }}>
          {lang === 'ko' ? '기록 완료' : 'Check-in Recorded'}
        </h2>

        <p style={{ fontSize: 13, color: 'var(--t-secondary)', lineHeight: 1.6, margin: '0 0 32px', wordBreak: 'keep-all' }}>
          {lang === 'ko' 
            ? '오늘의 건강 신호가 성공적으로 기록되었습니다. 전송된 정보는 TEAM CHIU 케어팀 외 다른 사람에게 공유되지 않으며, 안전하고 보호된 환경에서 어시스트를 받게 됩니다.'
            : "Today's health signals have been successfully recorded. Your information is delivered securely to the TEAM CHIU care team for your on-set support."}
        </p>

        <div style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--b-subtle)',
          borderRadius: 'var(--r-lg)',
          padding: '20px',
          textAlign: 'left',
          boxShadow: 'var(--shadow-subtle)',
          marginBottom: 32,
        }}>
          <p style={{
            fontSize: 10,
            fontWeight: 800,
            fontFamily: 'var(--font-mono)',
            color: 'var(--t-muted)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            margin: '0 0 14px'
          }}>
            {lang === 'ko' ? '오늘의 집중 케어 영역' : 'Focus Axes for Today'}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {sortedSubscores.map(([key, val]) => {
              const name = subscoreNames[key]?.[lang] ?? key;
              return (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-primary)' }}>
                    {name}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-chiu-red)', fontFamily: 'var(--font-mono)' }}>
                    {Math.round(val)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p style={{ fontSize: 11, color: 'var(--t-muted)', lineHeight: 1.55, margin: '0 0 40px', wordBreak: 'keep-all' }}>
          {lang === 'ko'
            ? '귀하의 모든 기록은 암호화되어 보관되며, 현장 제작진에게는 식별 가능한 개인 정보가 절대 노출되지 않습니다.'
            : 'Your health records are secure and encrypted. Only anonymous summaries are shared with production.'}
        </p>

        <button
          onClick={() => navigate('/me/today')}
          className="chiu-btn-primary"
          style={{ width: '100%' }}
        >
          {lang === 'ko' ? '확인 및 대시보드로 이동' : 'Proceed to Dashboard'}
        </button>
      </div>
    </div>
  );
}

return (
  <div className="theme-light-chiu" style={{
    minHeight: '100vh',
    position: 'relative',
    overflowX: 'hidden',
    paddingBottom: 80,
    background: 'var(--bg-core)',
    color: 'var(--t-primary)',
  }}>
    <div style={{ padding: '34px 20px 18px', display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', position: 'relative', zIndex: 10 }}>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={handleBack}
        style={{
          width: 38,
          height: 38,
          background: 'var(--bg-surface)',
          border: '1px solid var(--b-subtle)',
          borderRadius: 'var(--r-md)',
          padding: 0,
          cursor: 'pointer',
          color: 'var(--t-primary)',
          display: 'grid',
          placeItems: 'center',
          boxShadow: 'var(--shadow-subtle)',
        }}
        aria-label={lang === 'ko' ? '뒤로' : 'Back'}
      >
        <ChevronLeft size={18} />
      </motion.button>

      <div style={{ textAlign: 'center', lineHeight: 1 }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--t-primary)',
        }}>
          My Day
        </div>
        <div style={{
          marginTop: 4,
          fontSize: 9,
          fontWeight: 600,
          color: 'var(--t-secondary)',
        }}>
          {lang === 'ko' ? '오늘의 몸 신호' : 'Daily body signal'}
        </div>
      </div>

      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
        style={{
          width: 38,
          height: 38,
          background: 'var(--bg-surface)',
          border: '1px solid var(--b-subtle)',
          borderRadius: 'var(--r-md)',
          padding: 0,
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--t-primary)',
          cursor: 'pointer',
          justifySelf: 'end',
          boxShadow: 'var(--shadow-subtle)',
        }}
      >
        {lang === 'ko' ? 'EN' : 'KO'}
      </motion.button>
    </div>

    <div style={{ padding: '0 20px 24px', position: 'relative', zIndex: 10 }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
      }}>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--t-secondary)',
        }}>
          {step + 1} / {steps.length}
        </span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--c-chiu-red)',
        }}>
          {progressPercent}%
        </span>
      </div>
      <div className="chiu-progress-track">
        <div className="chiu-progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 10,
      }}>
        <span style={{
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--t-secondary)',
        }}>
          {domainLabel}
        </span>
        <span style={{
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--t-muted)',
        }}>
          {lang === 'ko' ? '차분히 기록 중' : 'Recording calmly'}
        </span>
      </div>
    </div>

    <div style={{ padding: '0 20px', position: 'relative', zIndex: 10 }}>
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <div style={{
              padding: '3px 8px',
              border: '1px solid var(--b-mid)',
              borderRadius: 'var(--r-sm)',
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--t-secondary)',
              textTransform: 'uppercase',
              background: 'var(--bg-surface)',
            }}>
              {domainLabel}
            </div>
          </div>

          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 24,
            fontWeight: 600,
            lineHeight: 1.4,
            margin: '0 0 28px',
            color: 'var(--t-primary)',
            wordBreak: 'keep-all',
          }}>
            {currentStepConfig.question}
          </h2>

          {currentStepConfig.type === 'score' && (
            <>
              {currentStepConfig.id === 'discomfortIntensity' && (
                <div style={{
                  marginBottom: 16,
                  padding: '12px 14px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--b-subtle)',
                  borderRadius: 'var(--r-md)',
                }}>
                  <p style={{ fontSize: 11, color: 'var(--t-secondary)', margin: 0 }}>
                    {lang === 'ko' ? '선택 부위: ' : 'Selected areas: '}
                    <span style={{ color: 'var(--c-chiu-red)', fontWeight: 700 }}>
                      {selectedParts.length > 0
                        ? selectedParts.map(id => t(BODY_PARTS.find(p => p.id === id)?.labelKey || id)).filter((v, i, a) => a.indexOf(v) === i).join(', ')
                        : (lang === 'ko' ? '없음 (전신)' : 'None (Full body)')}
                    </span>
                  </p>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[5, 4, 3, 2, 1].map((val, idx) => {
                  const translationKey = `${currentStepConfig.prefix}${val}`;
                  const label = currentStepConfig.options?.[val] ?? t(translationKey);

                  return (
                    <motion.button
                      key={val}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleChoice(val)}
                      className="chiu-option-card checkin-option"
                    >
                      <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--t-primary)', lineHeight: 1.4, paddingRight: 12, wordBreak: 'keep-all' }}>
                        {label}
                      </span>
                      <span style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--t-secondary)',
                      }}>
                        {val}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </>
          )}

          {currentStepConfig.type === 'body' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <p style={{ fontSize: 12, color: 'var(--t-secondary)', marginTop: -8, lineHeight: 1.5, wordBreak: 'keep-all' }}>
                {lang === 'ko' ? '오늘 근육통, 불편감, 통증이 느껴지는 신체 부위를 선택해 주세요. 없으면 다음 단계로 이동합니다.' : 'Select body parts with soreness or discomfort. Move forward if none.'}
              </p>
              <BodySelector selected={selectedParts} onChange={setSelectedParts} />
              <motion.button
                whileTap={{ scale: 0.99 }}
                onClick={handleBodyNext}
                className="chiu-btn-primary"
                style={{ marginTop: 12 }}
              >
                {lang === 'ko' ? '선택 완료 및 다음 단계로' : 'Confirm & Next'}
              </motion.button>
            </div>
          )}

          {currentStepConfig.type === 'pain_select' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ fontSize: 12, color: 'var(--t-secondary)', marginTop: -8, marginBottom: 12, lineHeight: 1.5, wordBreak: 'keep-all' }}>
                {lang === 'ko' ? '통증의 양상에 따라 촬영 현장 대응 가이드가 다르게 작동합니다.' : 'The response guide is determined by the specific type of discomfort.'}
              </p>
              {[
                { id: 'soreness', labelKo: '근육통 / 뻐근함', labelEn: 'Soreness / Stiffness', descKo: '워밍업으로 움직임을 개선할 수 있는 근육의 피로감', descEn: 'Muscle fatigue that improves with on-set warm-up' },
                { id: 'sharp', labelKo: '날카로운 통증 / 관절통', labelEn: 'Sharp Pain / Joint Pain', descKo: '찌르거나 꺾일 때의 날카로운 통증. 대체 동작 검토 권장', descEn: 'Sharp pain when moving. Alternating actions recommended' },
                { id: 'numb', labelKo: '저림 / 신경성 느낌', labelEn: 'Numbness / Nerve Signal', descKo: '감각이 둔하거나 찌릿한 저림. 자세 및 신호 확인 필요', descEn: 'Numbness or nerve-like tingling. Direct assessment needed' },
              ].map((item, idx) => {
                const label = lang === 'ko' ? item.labelKo : item.labelEn;
                const desc = lang === 'ko' ? item.descKo : item.descEn;
                return (
                  <motion.button
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => {
                      setAnswers({ ...answers, painType: item.id });
                      setStep(step + 1);
                    }}
                    className="chiu-option-card checkin-option"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      padding: '16px 20px',
                      textAlign: 'left',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-primary)', marginBottom: 4 }}>
                      {label}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--t-secondary)', lineHeight: 1.4 }}>
                      {desc}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}

          {currentStepConfig.type === 'text' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input
                type="text"
                value={sceneInput}
                onChange={(e) => setSceneInput(e.target.value)}
                placeholder={lang === 'ko' ? '예: 13번 계단 액션, 야외 추격, 감정 폭발 신' : 'e.g. Stair action, Chase scene, Emotional outburst'}
                className="chiu-input"
                onKeyDown={(e) => { if (e.key === 'Enter') handleSceneSubmit(); }}
              />
              <p style={{ fontSize: 11, color: 'var(--t-secondary)', margin: '0 2px', lineHeight: 1.5, wordBreak: 'keep-all' }}>
                {lang === 'ko' ? '오늘 예정된 촬영 중 신체적/정서적 부담이 큰 장면이 있다면 자유롭게 기록해 주세요.' : 'Record any scheduled scenes that demand high physical or emotional load today.'}
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                <button
                  disabled={submitting}
                  onClick={() => completeCheckin({ ...answers, demandingScene: 'Standard' })}
                  className="chiu-btn-secondary"
                  style={{ flex: 1 }}
                >
                  {lang === 'ko' ? '없음 / 건너뛰기' : 'Skip'}
                </button>
                <button
                  disabled={submitting}
                  onClick={handleSceneSubmit}
                  className="chiu-btn-primary"
                  style={{ flex: 1.6 }}
                >
                  {submitting ? (lang === 'ko' ? '저장 중...' : 'Saving...') : (lang === 'ko' ? '기록 완료' : 'Complete')}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  </div>
);
}

