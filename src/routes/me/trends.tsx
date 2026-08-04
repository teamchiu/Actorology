import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ClipboardCheck, LineChart as LineChartIcon, Shield, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useI18nStore } from '../../i18n';
import { isValidDailyCheckMetric, type DayMetrics } from '../../utils/scienceEngine';

const MIN_VALID_TREND_RESPONSES = 7;

type Lang = 'ko' | 'en';
type TrendKey = 'recovery' | 'load' | 'energy' | 'tension';

type TrendAxis = {
  key: TrendKey;
  color: string;
  icon: string;
  lowerIsBetter?: boolean;
  ko: string;
  en: string;
};

const axes: TrendAxis[] = [
  { key: 'recovery', color: '#65d6a6', icon: '↗', ko: '회복감', en: 'Recovery' },
  { key: 'energy', color: '#79b9d8', icon: '●', ko: '에너지', en: 'Energy' },
  { key: 'load', color: '#ef737c', icon: '↓', lowerIsBetter: true, ko: '촬영 부하', en: 'Load' },
  { key: 'tension', color: '#e8b86a', icon: '≈', lowerIsBetter: true, ko: '긴장', en: 'Tension' },
];

const copy = {
  ko: {
    eyebrow: '개인 기준선',
    title: '28일 컨디션 변화',
    body: '내 기록을 기준으로 회복과 부하의 흐름만 보여줍니다.',
    insufficientTitle: '7번의 체크가 필요해요',
    insufficientBody: '체크가 쌓이면 회복·에너지·촬영 부하의 변화를 한눈에 볼 수 있어요.',
    checkCta: '오늘 체크하기',
    chartTitle: '기준선 대비 움직임',
    chartCaption: '가운데 선은 최근 개인 기준선입니다.',
    validCount: '유효 기록',
    direction: '최근 방향',
    stable: '기준선 근처',
    improving: '회복 우세',
    declining: '부담 상승',
    recoveryUp: '회복이 평소보다 좋음',
    recoveryDown: '회복이 평소보다 낮음',
    loadUp: '부담이 평소보다 높음',
    loadNormal: '부담이 기준선 근처',
    noPrediction: '자기 기록 변화만 표시합니다.',
    recentPattern: '최근 3회 평균',
    loadError: '추세 데이터를 불러오지 못했습니다.',
    above: '평소보다 높음',
    below: '평소보다 낮음',
    near: '평소와 비슷함',
  },
  en: {
    eyebrow: 'Personal Baseline',
    title: '28-Day Condition Change',
    body: 'Recent records are compared only with your own baseline. This is not actor comparison, health prediction, or filming clearance.',
    insufficientTitle: 'Not enough data yet',
    insufficientBody: 'Recent 28-day changes appear after at least 7 valid Daily Checks.',
    checkCta: 'Record Daily Check',
    chartTitle: 'Movement vs Baseline',
    chartCaption: 'The center line is your recent personal baseline.',
    validCount: 'Valid Records',
    direction: 'Recent Direction',
    stable: 'Near baseline',
    improving: 'Recovery leading',
    declining: 'Load rising',
    recoveryUp: 'Recovery is above usual',
    recoveryDown: 'Recovery is below usual',
    loadUp: 'Load is above usual',
    loadNormal: 'Load is near baseline',
    noPrediction: 'Only self-record changes are shown.',
    recentPattern: 'Last 3 Average',
    loadError: 'Could not load trend data.',
    above: 'Above usual',
    below: 'Below usual',
    near: 'Near usual',
  },
} as const;

function valueFor(day: DayMetrics, key: TrendKey) {
  const answers = day.answers;
  if (key === 'recovery') return answers.perceivedRecovery;
  if (key === 'energy') return answers.energyLevel;
  if (key === 'tension') return answers.mentalTension;
  return (answers.fatigue + answers.sceneDemand) / 2;
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function localDateStr(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDirectTrend(history: DayMetrics[], windowSize = 28) {
  const today = localDateStr();
  const start = new Date(`${today}T00:00:00`);
  start.setDate(start.getDate() - (windowSize - 1));
  const startStr = localDateStr(start);
  const valid = history
    .filter(isValidDailyCheckMetric)
    .filter((day) => day.date >= startStr && day.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-windowSize);
  const hasEnoughData = valid.length >= MIN_VALID_TREND_RESPONSES;

  const baselines = Object.fromEntries(
    axes.map((axis) => [axis.key, hasEnoughData ? average(valid.map((day) => valueFor(day, axis.key))) : null])
  ) as Record<TrendKey, number | null>;

  const points = hasEnoughData ? valid.map((day) => {
    const recovery = valueFor(day, 'recovery') - (baselines.recovery ?? 0);
    const energy = valueFor(day, 'energy') - (baselines.energy ?? 0);
    const load = valueFor(day, 'load') - (baselines.load ?? 0);
    const tension = valueFor(day, 'tension') - (baselines.tension ?? 0);
    return {
      date: day.date,
      label: day.date.slice(5),
      recovery: Number(recovery.toFixed(2)),
      energy: Number(energy.toFixed(2)),
      load: Number(load.toFixed(2)),
      tension: Number(tension.toFixed(2)),
      balance: Number(((recovery + energy) / 2 - (load + tension) / 2).toFixed(2)),
    };
  }) : [];

  return { valid, hasEnoughData, baselines, points };
}

function directionFor(summary: Array<TrendAxis & { delta: number }>, lang: Lang) {
  const c = copy[lang];
  const recovery = average(summary.filter((item) => !item.lowerIsBetter).map((item) => item.delta));
  const load = average(summary.filter((item) => item.lowerIsBetter).map((item) => item.delta));
  if (recovery - load >= 0.35) return { label: c.improving, tone: 'up', icon: TrendingUp, marker: lang === 'ko' ? '상승' : 'Up' };
  if (load - recovery >= 0.35) return { label: c.declining, tone: 'down', icon: TrendingDown, marker: lang === 'ko' ? '부담' : 'Load' };
  return { label: c.stable, tone: 'stable', icon: Sparkles, marker: lang === 'ko' ? '안정' : 'Near' };
}

function readableDelta(delta: number, lowerIsBetter: boolean | undefined, lang: Lang) {
  const c = copy[lang];
  const abs = Math.abs(delta);
  if (abs < 0.25) return c.near;
  if (lowerIsBetter) return delta > 0 ? c.above : c.below;
  return delta > 0 ? c.above : c.below;
}

function generateAIInsight(recoveryDelta: number, loadDelta: number, lang: Lang) {
  if (lang === 'en') {
    if (recoveryDelta >= 0.5 && loadDelta <= 0) return "Your recovery is peaking while load remains managed. You are primed for high-demand scenes today.";
    if (loadDelta >= 0.5 && recoveryDelta <= 0) return "Your filming load and tension have been rising above your baseline. Prioritize active recovery and hydration.";
    if (loadDelta >= 0.5 && recoveryDelta >= 0.5) return "Both load and recovery are elevated. Your body is adapting well, but monitor your energy reserves.";
    if (loadDelta <= -0.5 && recoveryDelta <= -0.5) return "Overall metrics are below baseline. You may be under-recovering or experiencing lingering fatigue. Light stretching recommended.";
    return "Your condition is currently stabilizing near your personal baseline. Keep maintaining your daily routines.";
  }

  if (recoveryDelta >= 0.5 && loadDelta <= 0) return "회복감이 평소보다 매우 높고 부담은 안정적으로 통제되고 있습니다. 오늘 에너지가 많이 소모되는 감정씬이나 액션씬도 훌륭하게 소화할 수 있는 최상의 상태입니다.";
  if (loadDelta >= 0.5 && recoveryDelta <= 0) return "최근 피로와 긴장도가 개인 기준선보다 크게 높아진 상태입니다. 현장에서 대기 시간 동안 짧은 휴식을 취하고 집중적인 수분 보충을 권장합니다.";
  if (loadDelta >= 0.5 && recoveryDelta >= 0.5) return "촬영 부담과 회복감이 동시에 높게 유지되고 있습니다. 몸이 강도 높은 일정에 잘 적응하고 있으나, 번아웃 방지를 위해 수면 관리에 신경 써주세요.";
  if (loadDelta <= -0.5 && recoveryDelta <= -0.5) return "전반적인 활력이 평소보다 낮게 측정되었습니다. 누적된 피로가 다 풀리지 않았을 수 있으므로 촬영 전 충분한 웜업과 호흡을 추천합니다.";
  return "현재 전반적인 컨디션이 개인 기준선 근처에서 안정적으로 유지되고 있습니다. 평소의 루틴을 그대로 이어가시면 좋습니다.";
}

function TrendSignal({ axis, delta, lang }: { axis: TrendAxis; delta: number; lang: Lang }) {
  const width = Math.min(100, Math.max(10, Math.abs(delta) * 38 + 18));
  const isElevatedLoad = axis.lowerIsBetter && delta > 0.25;
  const isPositiveRecovery = !axis.lowerIsBetter && delta > 0.25;
  const tone = isElevatedLoad ? 'down' : isPositiveRecovery ? 'up' : 'stable';
  return (
    <article className={`trend-visual-tile is-${tone}`}>
      <div>
        <span>{axis.icon}</span>
        <small>{lang === 'ko' ? axis.ko : axis.en}</small>
      </div>
      <strong>{delta > 0 ? '+' : ''}{delta.toFixed(1)}</strong>
      <p>{readableDelta(delta, axis.lowerIsBetter, lang)}</p>
      <i><b style={{ width: `${width}%`, background: axis.color }} /></i>
    </article>
  );
}

export default function TrendsPage() {
  const navigate = useNavigate();
  const lang = useI18nStore((state) => state.lang);
  const c = copy[lang];
  const { user, profile } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const [history, setHistory] = useState<DayMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState<7 | 14 | 28>(28);

  useEffect(() => {
    if (profile?.role === 'actor' && profile.consentVersion !== 'v1') {
      navigate('/me/consent', { replace: true });
    }
  }, [profile?.role, profile?.consentVersion, navigate]);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      if (!user) return;
      setLoading(true);
      setError('');
      try {
        const data = await firebaseService.getRecentCheckins(user.uid, activeProductionId, 90);
        if (!cancelled) {
          const validData = data.filter((day) => Number.isFinite(day.readiness)).sort((a, b) => a.date.localeCompare(b.date));
          setHistory(validData);
        }
      } catch (err: unknown) {
        const e = err as Error;
        if (!cancelled) setError(e?.message || c.loadError);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (!user) {
      setLoading(false);
      return () => { cancelled = true; };
    }
    loadData();
    return () => { cancelled = true; };
  }, [c.loadError, user, activeProductionId]);

  const trend = useMemo(() => buildDirectTrend(history, period), [history, period]);
  const recentSummary = useMemo(() => axes.map((axis) => {
    const values = trend.points.slice(-3).map((point) => Number(point[axis.key] ?? 0));
    return { ...axis, delta: average(values) };
  }), [trend.points]);
  const direction = directionFor(recentSummary, lang);
  const DirectionIcon = direction.icon;
  const recoveryDelta = average(recentSummary.filter((item) => !item.lowerIsBetter).map((item) => item.delta));
  const loadDelta = average(recentSummary.filter((item) => item.lowerIsBetter).map((item) => item.delta));

  return (
    <main className="trend-screen" lang={lang} style={{ paddingBottom: 100 }}>
      <header className="trend-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span>{c.eyebrow}</span>
            <h1>{c.title}</h1>
          </div>
          <div className="trend-period-tabs" role="group" aria-label={lang === 'ko' ? '변화 조회 기간' : 'Trend period'}>
            {[7, 14, 28].map((p) => (
              <button
                key={p}
                type="button"
                className={`trend-period-tab ${period === p ? 'is-active' : ''}`}
                aria-pressed={period === p}
                onClick={() => setPeriod(p as 7 | 14 | 28)}
              >
                {p}D
              </button>
            ))}
          </div>
        </div>
        <p style={{ marginTop: 8 }}>{c.body}</p>
      </header>

      {loading ? (
        <div className="trend-stack">
          <div className="skeleton" style={{ height: 132, borderRadius: 8 }} />
          <div className="skeleton" style={{ height: 260, borderRadius: 8 }} />
        </div>
      ) : error ? (
        <section className="trend-empty">
          <Shield size={38} />
          <h2>{c.loadError}</h2>
          <p>{error}</p>
        </section>
      ) : !trend.hasEnoughData ? (
        <section className="trend-empty trend-empty-visual">
          <div className="trend-empty__main">
            <div
              className="trend-progress-ring"
              style={{ background: `conic-gradient(var(--sig-green) ${Math.min(1, trend.valid.length / MIN_VALID_TREND_RESPONSES) * 360}deg, rgba(255,255,255,.08) 0deg)` }}
              aria-label={`${trend.valid.length} / ${MIN_VALID_TREND_RESPONSES}`}
            >
              <div>
                <Calendar size={18} />
                <strong>{trend.valid.length}</strong>
                <span>/ {MIN_VALID_TREND_RESPONSES}</span>
              </div>
            </div>
            <div className="trend-empty__copy">
              <span>{lang === 'ko' ? '기준선 준비 중' : 'Building baseline'}</span>
              <h2>{c.insufficientTitle}</h2>
              <p>{c.insufficientBody}</p>
            </div>
          </div>
          <div className="trend-check-dots" aria-hidden="true">
            {Array.from({ length: MIN_VALID_TREND_RESPONSES }, (_, index) => (
              <i key={index} className={index < trend.valid.length ? 'is-complete' : ''}>
                {index < trend.valid.length ? '✓' : index + 1}
              </i>
            ))}
          </div>
          <button type="button" className="chiu-primary-btn" onClick={() => navigate('/me/checkin')}>
            <ClipboardCheck size={16} />
            {c.checkCta}
          </button>
        </section>
      ) : (
        <div className="trend-stack">
          <section className={`trend-visual-hero is-${direction.tone}`}>
            <div className="trend-visual-hero__emoji">{direction.marker}</div>
            <div>
              <span>{c.direction}</span>
              <h2>{direction.label}</h2>
              <p><DirectionIcon size={14} /> {c.noPrediction}</p>
            </div>
            <article>
              <small>{c.validCount}</small>
              <strong>{trend.valid.length}</strong>
            </article>
          </section>

          <section className="trend-ai-insight premium-glass-card" style={{ padding: 24, marginBottom: 16 }}>
            <header>
              <Sparkles size={16} color="var(--sig-green)" />
              <h3>{lang === 'ko' ? '개인 변화 요약' : 'Personal Change Summary'}</h3>
            </header>
            <p>{generateAIInsight(recoveryDelta, loadDelta, lang)}</p>
          </section>

          <section className="trend-panel premium-glass-card" style={{ padding: '24px 20px', marginBottom: 16 }}>
            <header className="trend-panel-title">
              <LineChartIcon size={17} color="var(--c-info)" />
              <div>
                <h2>{c.chartTitle}</h2>
                <p>{c.chartCaption}</p>
              </div>
            </header>
            <div className="trend-balance-strip">
              <span>{recoveryDelta >= 0 ? c.recoveryUp : c.recoveryDown}</span>
              <span>{loadDelta > 0.25 ? c.loadUp : c.loadNormal}</span>
            </div>
            <div className="trend-chart" aria-label={c.chartTitle}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260} initialDimension={{ width: 600, height: 260 }}>
                <AreaChart data={trend.points} margin={{ top: 10, right: 8, bottom: 0, left: -18 }}>
                  <defs>
                    <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#16856a" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#16856a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(18,18,20,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'rgba(18,18,20,0.46)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[-2, 2]} tick={{ fill: 'rgba(18,18,20,0.46)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <ReferenceLine y={0} stroke="rgba(18,18,20,0.28)" strokeDasharray="4 4" />
                  <Tooltip
                    formatter={(value) => [`${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)}`, c.chartTitle]}
                    labelFormatter={(label) => `${label}`}
                    contentStyle={{ background: 'rgba(255,255,255,.96)', border: '1px solid rgba(18,18,20,.1)', borderRadius: 12, color: '#1d1d1f', fontSize: 11 }}
                  />
                  <Area type="monotone" dataKey="balance" stroke="#16856a" strokeWidth={2.5} fill="url(#balanceFill)" dot={{ r: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="trend-panel premium-glass-card" style={{ padding: '24px 20px', marginBottom: 16 }}>
            <header className="trend-panel-title">
              <Shield size={17} color="var(--c-peak)" />
              <div>
                <h2>{c.recentPattern}</h2>
                <p>{c.chartCaption}</p>
              </div>
            </header>
            <div className="trend-visual-grid">
              {recentSummary.map((axis) => (
                <TrendSignal key={axis.key} axis={axis} delta={axis.delta} lang={lang} />
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
