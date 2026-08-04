import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Compass,
  LockKeyhole,
  Pencil,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import type { DayMetrics } from '../../utils/scienceEngine';
import { isValidDailyCheckMetric } from '../../utils/scienceEngine';
import { useI18nStore } from '../../i18n';
import { useAuthStore } from '../../stores/useAuthStore';
import { growthService } from '../../services/growthService';
import type {
  ActorGrowthState,
  GrowthMissionEvent,
  GrowthMissionId,
  WeeklyGrowthGoal,
} from '../../types/growth';

interface Props {
  today: DayMetrics | null;
  history: DayMetrics[];
}

type Lang = 'ko' | 'en';
type ObservationMetric = 'tension' | 'recovery' | 'soreness' | 'fatigue';

interface MissionObservation {
  missionId: GrowthMissionId;
  delta: number;
  metric: ObservationMetric;
}

const copy = {
  ko: {
    title: '나의 촬영 리듬',
    subtitle: '점수가 아니라 나에게 맞는 준비 방법을 찾아갑니다.',
    choose: '이번 주에 만들고 싶은 리듬을 선택하세요',
    changeGoal: '목표 변경',
    cancelChange: '변경 닫기',
    rhythm: '이번 주 기록',
    mission: '오늘의 Scene-Ready 미션',
    missionHelp: '추천 미션 또는 대체 미션 중 오늘 가능한 것을 선택하세요.',
    recommended: '추천',
    alternative: '다른 선택',
    start: '미션 시작',
    logComplete: '완료 기록',
    completed: '오늘의 장면 준비 완료',
    completedBody: '작은 준비 행동을 나의 리듬에 기록했습니다.',
    timerReady: '천천히 실행하고 시간이 끝나면 완료를 기록하세요.',
    timerDone: '잘했습니다. 준비가 끝났다면 완료를 기록하세요.',
    seconds: (value: number) => `${value}초`,
    insight: '나의 컨디션 사용 설명서',
    openInsight: '인사이트 보기',
    closeInsight: '인사이트 닫기',
    nextInsight: (remaining: number, target: number) => `${remaining}회 더 기록하면 ${target}회 인사이트가 열립니다.`,
    goals: {
      weekly_rhythm: { title: '꾸준한 관찰', body: '이번 주 4회 솔직하게 체크하기', target: 4 },
      pre_scene_reset: { title: '촬영 전 리셋', body: '호흡 또는 워밍업 미션 3회 실행하기', target: 3 },
      recovery_choice: { title: '회복 선택', body: '수분 또는 다운시프트 미션 3회 실행하기', target: 3 },
    },
    missions: {
      breathing: { title: '90초 호흡 리셋', body: '촬영 전 호흡을 길고 천천히 이어갑니다.', duration: 90 },
      hydrate: { title: '수분 리셋', body: '물을 마시고 몸의 반응을 잠시 확인합니다.', duration: 0 },
      warmup: { title: '가벼운 워밍업', body: '부담 부위를 무리 없이 60초간 준비합니다.', duration: 60 },
      downshift: { title: '2분 다운시프트', body: '강한 장면 뒤 호흡과 긴장을 천천히 낮춥니다.', duration: 120 },
    },
  },
  en: {
    title: 'My Filming Rhythm',
    subtitle: 'Find preparation methods that fit you, rather than chasing a score.',
    choose: 'Choose the rhythm you want to build this week',
    changeGoal: 'Change goal',
    cancelChange: 'Close',
    rhythm: 'This week',
    mission: 'Today’s Scene-Ready mission',
    missionHelp: 'Choose the recommended or alternative mission that works today.',
    recommended: 'Recommended',
    alternative: 'Alternative',
    start: 'Start mission',
    logComplete: 'Log completion',
    completed: 'Ready for today’s scene',
    completedBody: 'This small preparation action is now part of your rhythm.',
    timerReady: 'Move slowly. Log completion when the timer ends.',
    timerDone: 'Nice work. Log it when your preparation is complete.',
    seconds: (value: number) => `${value}s`,
    insight: 'My Condition Playbook',
    openInsight: 'View insight',
    closeInsight: 'Close insight',
    nextInsight: (remaining: number, target: number) => `${remaining} more check-ins unlock the ${target}-record insight.`,
    goals: {
      weekly_rhythm: { title: 'Steady Observation', body: 'Complete 4 honest check-ins this week', target: 4 },
      pre_scene_reset: { title: 'Pre-scene Reset', body: 'Complete 3 breathing or warm-up missions', target: 3 },
      recovery_choice: { title: 'Recovery Choice', body: 'Complete 3 hydration or downshift missions', target: 3 },
    },
    missions: {
      breathing: { title: '90-sec Breathing Reset', body: 'Slow and lengthen your breath before filming.', duration: 90 },
      hydrate: { title: 'Hydration Reset', body: 'Drink water and briefly notice how your body responds.', duration: 0 },
      warmup: { title: 'Light Warm-up', body: 'Gently prepare the area that needs attention for 60 seconds.', duration: 60 },
      downshift: { title: '2-min Downshift', body: 'Let breathing and tension settle after a demanding scene.', duration: 120 },
    },
  },
} as const;

function localDate(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function currentWeekDates() {
  const today = new Date(`${localDate()}T00:00:00`);
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return localDate(date);
  });
}

function missionOptions(today: DayMetrics, goal: WeeklyGrowthGoal | null): [GrowthMissionId, GrowthMissionId] {
  const answers = today.answers;
  if (goal === 'pre_scene_reset') {
    return answers.mentalTension >= 4 ? ['breathing', 'warmup'] : ['warmup', 'breathing'];
  }
  if (goal === 'recovery_choice') {
    return answers.hydrationStatus <= 3 && answers.fatigue < 4
      ? ['hydrate', 'downshift']
      : ['downshift', 'hydrate'];
  }
  if (answers.mentalTension >= 4) return ['breathing', 'downshift'];
  if (answers.sceneDemand >= 4 || (answers.focusArea && answers.focusArea !== 'General')) return ['warmup', 'breathing'];
  if (answers.fatigue >= 4 || answers.energyLevel <= 2 || answers.perceivedRecovery <= 2) return ['downshift', 'hydrate'];
  if (answers.hydrationStatus <= 3) return ['hydrate', 'warmup'];
  return ['warmup', 'hydrate'];
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function daysBetween(from: string, to: string) {
  return Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000);
}

function missionObservation(history: DayMetrics[], events: GrowthMissionEvent[], lang: Lang) {
  const valid = history.filter(isValidDailyCheckMetric).sort((a, b) => a.date.localeCompare(b.date));
  const observations = events.map((event): MissionObservation | null => {
    const current = valid.find((item) => item.date === event.date);
    const next = valid.find((item) => item.date > event.date && daysBetween(event.date, item.date) <= 3);
    if (!current || !next) return null;
    if (event.missionId === 'breathing') return { missionId: event.missionId, delta: current.answers.mentalTension - next.answers.mentalTension, metric: 'tension' };
    if (event.missionId === 'hydrate') return { missionId: event.missionId, delta: next.answers.perceivedRecovery - current.answers.perceivedRecovery, metric: 'recovery' };
    if (event.missionId === 'warmup') return { missionId: event.missionId, delta: current.answers.muscleSoreness - next.answers.muscleSoreness, metric: 'soreness' };
    return { missionId: event.missionId, delta: current.answers.fatigue - next.answers.fatigue, metric: 'fatigue' };
  }).filter((item): item is MissionObservation => item !== null);

  const missionIds: GrowthMissionId[] = ['breathing', 'hydrate', 'warmup', 'downshift'];
  const groups = missionIds
    .map((missionId) => ({ missionId, items: observations.filter((item) => item.missionId === missionId) }))
    .filter((group) => group.items.length >= 2)
    .sort((a, b) => b.items.length - a.items.length);
  const best = groups[0];
  if (!best) return null;

  const delta = average(best.items.map((item) => item.delta));
  const metric = best.items[0].metric;
  const missionName = copy[lang].missions[best.missionId].title;
  const metricName = lang === 'ko'
    ? { tension: '긴장', recovery: '회복감', soreness: '근육 부담', fatigue: '피로' }[metric]
    : { tension: 'tension', recovery: 'recovery', soreness: 'muscle load', fatigue: 'fatigue' }[metric];
  const direction = delta > 0.25 ? 'better' : delta < -0.25 ? 'worse' : 'steady';
  const body = lang === 'ko'
    ? direction === 'better'
      ? `${missionName} 뒤 다음 기록에서 ${metricName}이 평균 ${Math.abs(delta).toFixed(1)}단계 좋아진 흐름이 ${best.items.length}회 관찰됐습니다. 효과의 원인으로 단정하지 말고 다음 촬영에서도 비교해 보세요.`
      : direction === 'worse'
        ? `${missionName} 뒤 다음 기록에서 ${metricName} 개선은 아직 뚜렷하지 않았습니다. 다른 미션과 비교하며 나에게 맞는 방법을 찾아보세요.`
        : `${missionName} 뒤 다음 기록에서 ${metricName}은 대체로 비슷했습니다. 기록을 더 쌓아 나의 반응을 확인해 보세요.`
    : direction === 'better'
      ? `After ${missionName}, the next record showed ${metricName} improving by ${Math.abs(delta).toFixed(1)} on average across ${best.items.length} observations. Treat this as a pattern to compare, not proof of cause.`
      : direction === 'worse'
        ? `${metricName} has not shown a clear improvement after ${missionName} yet. Compare it with another mission to find what fits you.`
        : `${metricName} stayed broadly similar after ${missionName}. Keep observing your response as more records build.`;
  return { body, missionId: best.missionId, sampleSize: best.items.length };
}

function unlockedInsight(history: DayMetrics[], events: GrowthMissionEvent[], lang: Lang) {
  const valid = history.filter(isValidDailyCheckMetric).sort((a, b) => a.date.localeCompare(b.date));
  const count = valid.length;
  const nextTarget = [3, 7, 14, 28].find((target) => count < target);
  if (count < 3) return {
    title: lang === 'ko' ? '첫 패턴을 준비하고 있어요' : 'Preparing your first pattern',
    body: copy[lang].nextInsight((nextTarget ?? 3) - count, nextTarget ?? 3),
    level: 0,
  };

  const observation = missionObservation(valid, events, lang);
  if (count >= 28) {
    const recent = valid.slice(-28);
    const recovery = average(recent.map((item) => item.answers.perceivedRecovery));
    const fatigue = average(recent.map((item) => item.answers.fatigue));
    return {
      title: lang === 'ko' ? '28회 · 나의 리셋 도구' : '28 records · My reset tool',
      body: observation?.body ?? (lang === 'ko'
        ? `최근 기록에서 회복감은 평균 ${recovery.toFixed(1)}, 피로는 ${fatigue.toFixed(1)}였습니다. 미션 반응을 더 쌓으면 나에게 맞는 리셋 도구를 비교할 수 있습니다.`
        : `Recent recovery averaged ${recovery.toFixed(1)} and fatigue ${fatigue.toFixed(1)}. Add more mission responses to compare the reset tools that fit you.`),
      level: 4,
    };
  }

  if (count >= 14) {
    const recent = valid.slice(-14);
    const demandingDays = recent.filter((item) => item.answers.sceneDemand >= 4).length;
    return {
      title: lang === 'ko' ? '14회 · 촬영 부하 패턴' : '14 records · Filming-load pattern',
      body: observation?.body ?? (lang === 'ko'
        ? `최근 14회 중 높은 촬영 부하를 기록한 날은 ${demandingDays}회였습니다. 해당 날에 실행한 미션을 함께 비교해 보세요.`
        : `${demandingDays} of your last 14 records had high filming load. Compare the missions used around those days.`),
      level: 3,
    };
  }

  if (count >= 7) {
    const recent = valid.slice(-3);
    const previous = valid.slice(-6, -3);
    const delta = average(recent.map((item) => item.answers.perceivedRecovery)) - average(previous.map((item) => item.answers.perceivedRecovery));
    const direction = Math.abs(delta) < 0.35
      ? (lang === 'ko' ? '비슷하게 유지되고 있습니다' : 'has stayed fairly steady')
      : delta > 0
        ? (lang === 'ko' ? '조금 높아졌습니다' : 'has moved slightly higher')
        : (lang === 'ko' ? '조금 낮아졌습니다' : 'has moved slightly lower');
    return {
      title: lang === 'ko' ? '7회 · 최근 회복 리듬' : '7 records · Recent recovery rhythm',
      body: observation?.body ?? (lang === 'ko'
        ? `최근 3회의 회복감은 그 이전 기록보다 ${direction}. 변화는 참고 신호로만 사용하세요.`
        : `Recovery across your latest 3 records ${direction} than the prior records. Use this only as a reflection cue.`),
      level: 2,
    };
  }

  return {
    title: lang === 'ko' ? '3회 · 관찰 시작' : '3 records · Observation started',
    body: lang === 'ko'
      ? '첫 번째 기록 리듬이 만들어졌습니다. 좋고 나쁨보다 솔직한 변화를 계속 관찰해 보세요.'
      : 'Your first rhythm is taking shape. Keep observing honest changes rather than chasing a better score.',
    level: 1,
  };
}

export default function GrowthLoopCard({ today, history }: Props) {
  const lang = useI18nStore((state) => state.lang);
  const user = useAuthStore((state) => state.user);
  const c = copy[lang];
  const weekDates = useMemo(currentWeekDates, []);
  const [growth, setGrowth] = useState<ActorGrowthState>({
    weekStart: weekDates[0],
    goal: null,
    missionCompletions: [],
    missionHistory: [],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [selectedMission, setSelectedMission] = useState<GrowthMissionId | null>(null);
  const [missionStarted, setMissionStarted] = useState(false);
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const [insightOpen, setInsightOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    growthService.getState()
      .then((state) => { if (!cancelled) setGrowth(state); })
      .catch(() => { if (!cancelled) setError(lang === 'ko' ? '성장 기록을 불러오지 못했습니다.' : 'Could not load growth progress.'); });
    return () => { cancelled = true; };
  }, [lang, user]);

  const checkedDates = useMemo(() => new Set(
    history.filter(isValidDailyCheckMetric).map((item) => item.date),
  ), [history]);
  const options = useMemo(() => today ? missionOptions(today, growth.goal) : null, [growth.goal, today]);
  const insight = useMemo(() => unlockedInsight(history, growth.missionHistory, lang), [growth.missionHistory, history, lang]);
  const todayCompletion = growth.missionCompletions.find((item) => item.date === localDate());
  const missionDone = Boolean(todayCompletion);

  useEffect(() => {
    setSelectedMission(todayCompletion?.missionId ?? options?.[0] ?? null);
    setMissionStarted(false);
    setTimerRemaining(0);
  }, [options, todayCompletion?.missionId, today?.date]);

  useEffect(() => {
    if (!missionStarted || timerRemaining <= 0) return;
    const timer = window.setInterval(() => setTimerRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [missionStarted, timerRemaining]);

  const progress = useMemo(() => {
    if (!growth.goal) return { current: 0, target: 1 };
    const target = c.goals[growth.goal].target;
    if (growth.goal === 'weekly_rhythm') {
      return { current: weekDates.filter((date) => checkedDates.has(date)).length, target };
    }
    const eligible = growth.goal === 'pre_scene_reset'
      ? new Set<GrowthMissionId>(['breathing', 'warmup'])
      : new Set<GrowthMissionId>(['hydrate', 'downshift']);
    return {
      current: growth.missionCompletions.filter((item) => eligible.has(item.missionId)).length,
      target,
    };
  }, [c.goals, checkedDates, growth.goal, growth.missionCompletions, weekDates]);

  const chooseGoal = async (goal: WeeklyGrowthGoal) => {
    setSaving(true);
    setError('');
    try {
      setGrowth(await growthService.setGoal(goal));
      setEditingGoal(false);
    } catch {
      setError(lang === 'ko' ? '목표를 저장하지 못했습니다.' : 'Could not save the goal.');
    } finally {
      setSaving(false);
    }
  };

  const selectMission = (missionId: GrowthMissionId) => {
    if (missionDone || saving) return;
    setSelectedMission(missionId);
    setMissionStarted(false);
    setTimerRemaining(0);
  };

  const startMission = () => {
    if (!selectedMission) return;
    setMissionStarted(true);
    setTimerRemaining(c.missions[selectedMission].duration);
  };

  const completeMission = async () => {
    if (!selectedMission || missionDone || !missionStarted || timerRemaining > 0) return;
    setSaving(true);
    setError('');
    try {
      setGrowth(await growthService.completeMission(selectedMission));
      setCelebrating(true);
      window.setTimeout(() => setCelebrating(false), 2200);
    } catch {
      setError(lang === 'ko' ? '미션 완료를 저장하지 못했습니다.' : 'Could not save mission completion.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="growth-loop-card premium-glass-card" aria-labelledby="growth-loop-title">
      <header className="growth-loop-card__header">
        <div>
          <span className="growth-loop-card__eyebrow">SCENE-READY JOURNEY</span>
          <h2 id="growth-loop-title">{c.title}</h2>
          <p>{c.subtitle}</p>
        </div>
        <Target size={22} aria-hidden="true" />
      </header>

      {(!growth.goal || editingGoal) ? (
        <div className="growth-loop-card__goal-picker">
          <div className="growth-loop-card__section-heading">
            <strong>{c.choose}</strong>
            {growth.goal && (
              <button type="button" className="growth-loop-card__text-button" onClick={() => setEditingGoal(false)}>
                {c.cancelChange}
              </button>
            )}
          </div>
          <div className="growth-loop-card__goal-grid">
            {(Object.keys(c.goals) as WeeklyGrowthGoal[]).map((goal) => (
              <button
                key={goal}
                type="button"
                disabled={saving}
                aria-pressed={growth.goal === goal}
                onClick={() => chooseGoal(goal)}
                className={growth.goal === goal ? 'is-selected' : ''}
              >
                <b>{c.goals[goal].title}</b>
                <span>{c.goals[goal].body}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="growth-loop-card__goal-summary">
          <div>
            <b>{c.goals[growth.goal].title}</b>
            <p>{c.goals[growth.goal].body}</p>
          </div>
          <div className="growth-loop-card__goal-status">
            <strong>{Math.min(progress.current, progress.target)}/{progress.target}</strong>
            <button type="button" onClick={() => setEditingGoal(true)} aria-label={c.changeGoal} title={c.changeGoal}>
              <Pencil size={13} aria-hidden="true" />
            </button>
          </div>
          <div className="growth-loop-card__progress" aria-label={`${progress.current}/${progress.target}`}>
            <i style={{ width: `${Math.min(100, progress.current / progress.target * 100)}%` }} />
          </div>
        </div>
      )}

      <div className="growth-loop-card__rhythm">
        <span>{c.rhythm}</span>
        <div>
          {weekDates.map((date, index) => {
            const checked = checkedDates.has(date);
            const future = date > localDate();
            return (
              <div key={date} title={date} aria-label={`${date} ${checked ? 'complete' : 'open'}`}>
                <i className={checked ? 'is-checked' : future ? 'is-future' : ''} />
                <span>{lang === 'ko' ? ['월', '화', '수', '목', '금', '토', '일'][index] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}</span>
              </div>
            );
          })}
        </div>
      </div>

      {today && options && selectedMission && (
        <div className="growth-loop-card__mission">
          <div className="growth-loop-card__mission-heading">
            <div>
              <span>{c.mission}</span>
              <p>{c.missionHelp}</p>
            </div>
            <Compass size={19} aria-hidden="true" />
          </div>

          {missionDone ? (
            <motion.div
              className="growth-loop-card__mission-complete"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              role="status"
            >
              <CheckCircle2 size={24} aria-hidden="true" />
              <div>
                <strong>{c.completed}</strong>
                <span>{c.completedBody}</span>
              </div>
            </motion.div>
          ) : (
            <>
              <div className="growth-loop-card__mission-options">
                {options.map((missionId, index) => (
                  <button
                    key={missionId}
                    type="button"
                    aria-pressed={selectedMission === missionId}
                    className={selectedMission === missionId ? 'is-selected' : ''}
                    onClick={() => selectMission(missionId)}
                  >
                    <small>{index === 0 ? c.recommended : c.alternative}</small>
                    <b>{c.missions[missionId].title}</b>
                    <span>{c.missions[missionId].body}</span>
                  </button>
                ))}
              </div>

              <div className="growth-loop-card__mission-action">
                {!missionStarted ? (
                  <button type="button" className="growth-loop-card__primary" onClick={startMission}>
                    <Play size={14} fill="currentColor" aria-hidden="true" />
                    {c.start}
                  </button>
                ) : (
                  <>
                    <div className={`growth-loop-card__timer ${timerRemaining === 0 ? 'is-done' : ''}`} role="timer" aria-live="polite">
                      {timerRemaining > 0 ? <Clock3 size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                      <strong>{timerRemaining > 0 ? c.seconds(timerRemaining) : c.timerDone}</strong>
                    </div>
                    <button
                      type="button"
                      className="growth-loop-card__primary"
                      disabled={saving || timerRemaining > 0}
                      onClick={completeMission}
                    >
                      <Check size={14} aria-hidden="true" />
                      {c.logComplete}
                    </button>
                  </>
                )}
              </div>
              {missionStarted && timerRemaining > 0 && <p className="growth-loop-card__timer-help">{c.timerReady}</p>}
            </>
          )}
        </div>
      )}

      <div className="growth-loop-card__insight">
        <div className="growth-loop-card__insight-icon">
          {insight.level > 0 ? <Sparkles size={18} aria-hidden="true" /> : <LockKeyhole size={18} aria-hidden="true" />}
        </div>
        <div>
          <span>{c.insight}</span>
          <h3>{insight.title}</h3>
          {(insight.level === 0 || insightOpen) && <p>{insight.body}</p>}
        </div>
        {insight.level > 0 && (
          <button
            type="button"
            onClick={() => setInsightOpen((value) => !value)}
            aria-expanded={insightOpen}
            aria-label={insightOpen ? c.closeInsight : c.openInsight}
          >
            {insightOpen ? <ChevronUp size={17} aria-hidden="true" /> : <ChevronDown size={17} aria-hidden="true" />}
          </button>
        )}
      </div>

      <AnimatePresence>
        {celebrating && (
          <motion.div
            className="growth-loop-card__celebration"
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            role="status"
          >
            <Sparkles size={18} aria-hidden="true" />
            <strong>{c.completed}</strong>
          </motion.div>
        )}
      </AnimatePresence>

      {error && <p role="status" className="growth-loop-card__error">{error}</p>}
    </section>
  );
}
