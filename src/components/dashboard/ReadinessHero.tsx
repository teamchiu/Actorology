import { CircularScore } from '../ui/CircularScore';
import type { DayMetrics } from '../../utils/scienceEngine';
import { useI18nStore } from '../../i18n';

interface ReadinessHeroProps {
  today: DayMetrics;
  tone: 'ready' | 'watch' | 'focus';
}

type Lang = 'ko' | 'en';

const copy = {
  ko: {
    readyTitle: '안정적으로 시작',
    watchTitle: '조절해서 시작',
    focusTitle: '회복을 먼저',
    readyBody: '회복감과 에너지가 안정적입니다.',
    watchBody: '확인할 신호가 있습니다.',
    focusBody: '회복 여유가 낮습니다.',
    sleep: '수면',
    body: '신체',
    mind: '마음',
    setReadiness: '현장 준비도',
  },
  en: {
    readyTitle: 'Steady Start',
    watchTitle: 'Managed Start',
    focusTitle: 'Recovery First',
    readyBody: 'Recovery and energy look steady.',
    watchBody: 'There are signals to check.',
    focusBody: 'Recovery reserve is low.',
    sleep: 'Sleep',
    body: 'Body',
    mind: 'Mind',
    setReadiness: 'Set Readiness',
  },
} as const;

/* Mini ring — small score indicator used beside the hero ring */
function MiniRing({ score, label, tone }: { score: number; label: string; tone: string; delay?: number }) {
  const toneMap: Record<string, string> = {
    ready: 'var(--signal-ready)',
    watch: 'var(--signal-watch)',
    focus: 'var(--signal-focus)',
  };
  const ringColor = toneMap[tone] || 'var(--signal-ready)';
  const size = 56;
  const sw = 3;
  const r = (size / 2) - sw - 1;
  const c = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score / 100, 0), 1);
  const off = c - pct * c;

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
    >
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={ringColor} strokeWidth={sw} strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={off}
            style={{ filter: `drop-shadow(0 0 6px ${ringColor}) drop-shadow(0 0 14px ${ringColor})` }}
          />
        </svg>
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{
            fontSize: 15, fontWeight: 850, color: '#F0EFE8',
            fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em',
            textShadow: `0 0 12px ${ringColor}`,
          }}>
            {Math.round(score)}
          </span>
        </div>
      </div>
      <span style={{
        fontSize: 10.5, fontWeight: 750, letterSpacing: '0.08em',
        textTransform: 'uppercase' as const, color: 'rgba(240,239,232,0.65)',
      }}>
        {label}
      </span>
    </div>
  );
}

export default function ReadinessHero({ today, tone }: ReadinessHeroProps) {
  const lang = useI18nStore((state) => state.lang) as Lang;
  const c = copy[lang];

  const title = tone === 'ready' ? c.readyTitle : tone === 'watch' ? c.watchTitle : c.focusTitle;
  const body = tone === 'ready' ? c.readyBody : tone === 'watch' ? c.watchBody : c.focusBody;

  /* Subscores — derive from today's metrics */
  const subscores = today.subscores || {
    sleepRecovery: 0,
    bodyReadiness: 0,
    mentalReadiness: 0,
  };

  const sleepScore = subscores.sleepRecovery ?? 0;
  const bodyScore = subscores.bodyReadiness ?? 0;
  const mindScore = subscores.mentalReadiness ?? 0;

  return (
    <section className={`readiness-hero aurora-bg is-${tone}`} style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: -60, left: '50%', transform: 'translateX(-50%)',
        width: 320, height: 320,
        background: tone === 'ready'
          ? 'radial-gradient(circle, rgba(103, 219, 173, 0.22) 0%, rgba(67, 160, 245, 0.08) 50%, transparent 75%)'
          : tone === 'watch'
          ? 'radial-gradient(circle, rgba(232, 186, 112, 0.22) 0%, transparent 75%)'
          : 'radial-gradient(circle, rgba(239, 125, 134, 0.22) 0%, transparent 75%)',
        filter: 'blur(50px)', pointerEvents: 'none', zIndex: 0,
      }} />
      <div className="readiness-hero__inner" style={{ position: 'relative', zIndex: 1 }}>
        {/* Eyebrow */}
        <span className="readiness-hero__eyebrow">
          {c.setReadiness}
        </span>

        {/* Main Ring */}
        <div className="readiness-hero__ring">
          <CircularScore
            score={today.readiness}
            size={190}
            strokeWidth={7}
            tone={tone}
            label={title}
            showPercent={false}
            glow
          />
        </div>

        {/* Body text */}
        <p className="readiness-hero__body">
          {body}
        </p>

        {/* 3 Mini Rings — Oura style sub-scores */}
        <div className="readiness-hero__subs">
          <MiniRing score={sleepScore} label={c.sleep} tone={tone} delay={0} />
          <MiniRing score={bodyScore} label={c.body} tone={tone} delay={0.1} />
          <MiniRing score={mindScore} label={c.mind} tone={tone} delay={0.2} />
        </div>
      </div>
    </section>
  );
}
