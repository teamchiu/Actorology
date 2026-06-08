import { useEffect, useState } from 'react';
import { motion, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import type { ElementType, ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Battery,
  Brain,
  CalendarClock,
  ChevronRight,
  Globe,
  HeartPulse,
  LineChart as LineChartIcon,
  Moon,
  ShieldCheck,
  Target,
  Zap,
  RotateCcw,
} from 'lucide-react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { analyzeReadinessHistory } from '../../utils/scienceEngine';
import type { ActionLevel, DayMetrics, ReadinessStatus, ReportMetric, ReadinessAnalytics } from '../../utils/scienceEngine';
import { useT, useI18nStore } from '../../i18n';
import { useNavigate } from 'react-router-dom';

interface TodayDashboardProps {
  today: DayMetrics | null;
  history?: DayMetrics[];
}

const STATUS_CONFIG: Record<ReadinessStatus, {
  color: string; glow: string; gradientGlow: string;
  label: string; blurbKo: string; blurbEn: string;
}> = {
  OK: {
    color: 'var(--c-peak)',
    glow: 'rgba(0, 242, 96, 0.22)',
    gradientGlow: 'radial-gradient(ellipse at 50% 50%, rgba(0,242,96,0.14) 0%, transparent 70%)',
    label: '안정',
    blurbKo: '촬영 투입 준비도가 높습니다.',
    blurbEn: 'Health signals are stable today.',
  },
  Watch: {
    color: 'var(--c-moderate)',
    glow: 'rgba(245, 158, 11, 0.22)',
    gradientGlow: 'radial-gradient(ellipse at 50% 50%, rgba(245,158,11,0.14) 0%, transparent 70%)',
    label: '관찰',
    blurbKo: '강도와 회복 시간을 관리해야 합니다.',
    blurbEn: 'Manage load and recovery windows.',
  },
  Focus: {
    color: 'var(--c-reset)',
    glow: 'rgba(255, 51, 102, 0.22)',
    gradientGlow: 'radial-gradient(ellipse at 50% 50%, rgba(255,51,102,0.14) 0%, transparent 70%)',
    label: '확인',
    blurbKo: '촬영 전 조정과 스태프 공유가 필요합니다.',
    blurbEn: 'Review risk signals and adjust the care plan.',
  },
};

const statusColor = (status: ReadinessStatus) => STATUS_CONFIG[status].color;

const ACTION_CONFIG: Record<ActionLevel, {
  color: string; bg: string; ko: string; en: string; detailKo: string; detailEn: string;
}> = {
  Green:  { color: 'var(--c-peak)',     bg: 'rgba(0,242,96,0.07)',    ko: '정상 진행',      en: 'Normal Proceed',     detailKo: '현재 상태와 오늘 장면 부담이 잘 맞습니다.',                          detailEn: "Current state matches today's scene load." },
  Yellow: { color: 'var(--c-moderate)', bg: 'rgba(245,158,11,0.07)',  ko: '워밍업/휴식 관리', en: 'Warm-up / Recovery',  detailKo: '촬영 전 워밍업과 테이크 사이 회복 시간을 확보하세요.',                    detailEn: 'Secure warm-up and recovery time between takes.' },
  Orange: { color: '#FF8C00',           bg: 'rgba(255,140,0,0.07)',   ko: '동작 조정 검토',  en: 'Review Load',         detailKo: '고강도 동작 전 트레이너 또는 스태프 확인이 권장됩니다.',              detailEn: 'Trainer or staff check is recommended before high-demand work.' },
  Red:    { color: 'var(--c-reset)',    bg: 'rgba(255,51,102,0.07)',  ko: '스태프 승인 필요', en: 'Staff Clearance',     detailKo: '고강도 장면 진행 전 강도 조절 또는 대체 동선을 논의하세요.',            detailEn: 'Discuss load reduction or movement alternatives before high-demand scenes.' },
};

function localText(value: string | { ko: string; en: string }, lang: 'ko' | 'en') {
  return typeof value === 'string' ? value : value[lang];
}

function statusBlurb(status: ReadinessStatus, lang: 'ko' | 'en') {
  const copy = {
    OK: {
      ko: '오늘의 건강 신호가 안정적입니다.',
      en: 'Health signals are stable today.',
    },
    Watch: {
      ko: '강도와 회복 시간을 함께 관리하세요.',
      en: 'Manage load and recovery windows.',
    },
    Focus: {
      ko: '위험 신호를 확인하고 현장 부담을 조정하세요.',
      en: 'Review risk signals and adjust the care plan.',
    },
  } as const;
  return copy[status][lang];
}

function actionCopy(level: ActionLevel, lang: 'ko' | 'en') {
  const copy = {
    Green: {
      label: { ko: '정상 진행', en: 'Normal Proceed' },
      detail: { ko: '현재 신호가 오늘 장면 부담과 대체로 맞습니다.', en: "Current state matches today's scene load." },
    },
    Yellow: {
      label: { ko: '가벼운 관리', en: 'Warm-up / Recovery' },
      detail: { ko: '촬영 전 워밍업과 테이크 사이 회복 시간을 확보하세요.', en: 'Secure warm-up and recovery time between takes.' },
    },
    Orange: {
      label: { ko: '부담 검토', en: 'Review Load' },
      detail: { ko: '고부하 동작 전 반복 횟수, 대체 동선, 스태프 확인을 권장합니다.', en: 'Trainer or staff check is recommended before high-demand work.' },
    },
    Red: {
      label: { ko: '우선 확인', en: 'Staff Clearance' },
      detail: { ko: '고부하 장면 전 강도 조정이나 대체 동작을 먼저 논의하세요.', en: 'Discuss load reduction or movement alternatives before high-demand scenes.' },
    },
  } as const;
  return {
    label: copy[level].label[lang],
    detail: copy[level].detail[lang],
  };
}

// ─── Animated Number (countup effect) ─────────────────────────────────────────
function AnimatedNumber({ value, style }: { value: number; style?: React.CSSProperties }) {
  const spring = useSpring(0, { damping: 28, stiffness: 90 });
  const display = useTransform(spring, (v) => Math.round(v).toString());

  useEffect(() => { spring.set(value); }, [spring, value]);

  return <motion.span style={style}>{display}</motion.span>;
}

// ─── Section Label ─────────────────────────────────────────────────────────────
function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p style={{
      fontFamily: "'Outfit', monospace",
      fontSize: 10,
      fontWeight: 800,
      letterSpacing: 0,
      textTransform: 'uppercase',
      color: 'var(--t-muted)',
      margin: '0 0 14px',
    }}>
      {children}
    </p>
  );
}

// ─── Scene Ready Ring (animated SVG) ──────────────────────────────────────────
function SceneReadyRing({ score, status, lang }: { score: number; status: ReadinessStatus; lang: 'ko' | 'en' }) {
  const cfg = STATUS_CONFIG[status];
  const size = 238;
  const stroke = 7;
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (score / 100) * circumference;
  const gap = circumference - dash;
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDrawn(true), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <div style={{
          position: 'absolute',
          inset: '10%',
          borderRadius: '50%',
          background: cfg.gradientGlow,
          filter: 'blur(30px)',
          opacity: 0.72,
          pointerEvents: 'none',
          transition: 'background 0.8s ease',
        }} />
        <div style={{
          position: 'absolute',
          inset: '22%',
          borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.055)',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.01))',
        }} />

        {/* SVG Ring */}
        <svg width={size} height={size} style={{ display: 'block', transform: 'rotate(-90deg)' }}>
          {/* Track */}
          <circle cx={size/2} cy={size/2} r={radius} fill="none"
            stroke="rgba(255,255,255,0.075)" strokeWidth={stroke} />
          {/* Fill */}
          <motion.circle
            cx={size/2} cy={size/2} r={radius}
            fill="none"
            stroke={cfg.color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${drawn ? dash : 0} ${circumference}`}
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${dash} ${gap}` }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
            style={{ filter: `drop-shadow(0 0 5px ${cfg.glow})` }}
          />
        </svg>

        {/* Center Content */}
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: 4,
        }}>
          <span style={{
            fontFamily: "'Outfit', monospace",
            fontSize: 10, fontWeight: 800,
            letterSpacing: 0, color: cfg.color,
          }}>
            {cfg.label}
          </span>
          <AnimatedNumber
            value={score}
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 78, fontWeight: 300,
              letterSpacing: 0, lineHeight: 1,
              color: 'var(--t-primary)',
              fontVariantNumeric: 'tabular-nums',
            }}
          />
          <span style={{
            fontFamily: "'Outfit', monospace",
            fontSize: 9, fontWeight: 700,
            color: 'var(--t-muted)', letterSpacing: 0,
          }}>
            READINESS
          </span>
        </div>
      </div>

      <p style={{ marginTop: 18, fontSize: 13, fontWeight: 500, color: 'var(--t-secondary)', textAlign: 'center', lineHeight: 1.55, maxWidth: 260 }}>
        {statusBlurb(status, lang)}
      </p>
    </div>
  );
}

function VitalPill({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div style={{
      minWidth: 0,
      padding: '12px 10px',
      borderRadius: 8,
      background: 'rgba(255,255,255,0.035)',
      border: '1px solid rgba(255,255,255,0.075)',
    }}>
      <div style={{
        fontSize: 10,
        fontWeight: 700,
        color: 'var(--t-muted)',
        marginBottom: 8,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {label}
      </div>
      <div style={{
        fontSize: 22,
        fontWeight: 500,
        color,
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}>
        {value}
      </div>
    </div>
  );
}

// ─── Metric Row ────────────────────────────────────────────────────────────────
function MetricRow({ metric, lang }: { metric: ReportMetric; lang: 'ko' | 'en' }) {
  const label  = lang === 'ko' ? metric.labelKo : metric.labelEn;
  const detail = lang === 'ko' ? metric.detailKo : metric.detailEn;
  const lowerBetter = metric.direction === 'lower-better';
  const fill = lowerBetter ? 100 - metric.value : metric.value;
  const color = statusColor(metric.status);

  return (
    <div style={{ padding: '14px 0', borderBottom: '1px solid var(--b-subtle)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'baseline' }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--t-primary)' }}>{label}</div>
          <div style={{ marginTop: 3, fontSize: 11, lineHeight: 1.5, color: 'var(--t-muted)' }}>{detail}</div>
        </div>
        <div style={{ fontSize: 22, fontWeight: 900, color, minWidth: 38, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
          {metric.value}
        </div>
      </div>
      <div className="metric-bar-track" style={{ marginTop: 10 }}>
        <motion.div
          className="metric-bar-fill"
          initial={{ width: 0 }}
          animate={{ width: `${fill}%` }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          style={{ background: color }}
        />
      </div>
    </div>
  );
}

// ─── Subscore Tile (Bento style) ──────────────────────────────────────────────
function SubscoreTile({ icon: Icon, label, value }: { icon: ElementType; label: string; value: number }) {
  const status = value < 55 ? 'Focus' : value < 75 ? 'Watch' : 'OK';
  const color  = statusColor(status);

  return (
    <motion.div
      whileHover={{ y: -2, borderColor: 'rgba(255,255,255,0.1)' }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--b-subtle)',
        borderRadius: 8,
        padding: 16,
        minHeight: 110,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle status glow in corner */}
      <div style={{
        position: 'absolute', top: -20, right: -20,
        width: 60, height: 60, borderRadius: '50%',
        background: color, opacity: 0.06, filter: 'blur(20px)',
        pointerEvents: 'none',
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <Icon size={16} color={color} />
        <AnimatedNumber
          value={Math.round(value)}
          style={{ fontSize: 11, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums' }}
        />
      </div>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--t-secondary)', lineHeight: 1.3 }}>
        {label}
      </div>
      <div className="metric-bar-track" style={{ height: 3, marginTop: 10 }}>
        <motion.div
          className="metric-bar-fill"
          initial={{ width: 0 }}
          animate={{ width: `${Math.round(value)}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          style={{ background: color }}
        />
      </div>
    </motion.div>
  );
}

// ─── Action Level Panel ────────────────────────────────────────────────────────
function ActionLevelPanel({ today, lang }: { today: DayMetrics; lang: 'ko' | 'en' }) {
  const level = today.actionLevel ?? (today.status === 'Focus' ? 'Orange' : today.status === 'Watch' ? 'Yellow' : 'Green');
  const cfg   = ACTION_CONFIG[level];
  const copy  = actionCopy(level, lang);

  return (
    <div style={{
      background: cfg.bg,
      border: `1px solid ${cfg.color}33`,
      borderLeft: `3px solid ${cfg.color}`,
      borderRadius: 8,
      padding: 20,
      marginBottom: 16,
    }}>
      <SectionLabel>{lang === 'ko' ? '현장 액션 레벨' : 'On-set Action Level'}</SectionLabel>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 26, fontWeight: 900, color: cfg.color, marginBottom: 4, fontFamily: "'Outfit', sans-serif" }}>{copy.label}</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--t-primary)', marginBottom: 6 }}>
            {level}
          </div>
          <div style={{ fontSize: 12, color: 'var(--t-secondary)', lineHeight: 1.55 }}>
            {copy.detail}
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--t-muted)', letterSpacing: '0.14em', fontFamily: "'Outfit', monospace" }}>{lang === 'ko' ? '장면 위험' : 'Scene Risk'}</div>
          <AnimatedNumber
            value={Math.round(today.sceneRisk ?? (100 - today.readiness))}
            style={{ fontSize: 34, fontWeight: 900, color: cfg.color, display: 'block', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}
          />
          <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--t-muted)', letterSpacing: '0.1em', marginTop: 6 }}>
            STRAIN {today.sceneStrain ?? '--'} / 21
          </div>
        </div>
      </div>

      <div className="bento-2col" style={{ marginTop: 14 }}>
        {[
            [lang === 'ko' ? '자료 신뢰도' : 'Confidence', Math.round(today.confidence ?? 70)],
            [lang === 'ko' ? '추정 항목' : 'Inferred',   today.inferredFields?.length ?? 0],
        ].map(([lbl, val]) => (
          <div key={lbl as string} style={{
            background: 'rgba(255,255,255,0.03)',
            borderRadius: 8, padding: '10px 14px',
            border: '1px solid rgba(255,255,255,0.04)',
          }}>
            <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--t-muted)', letterSpacing: '0.14em' }}>{lbl}</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--t-primary)', marginTop: 5, fontVariantNumeric: 'tabular-nums' }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Trend Chart ───────────────────────────────────────────────────────────────
function TrendChart({ history }: { history: DayMetrics[] }) {
  const data = history.slice(-14).map((day) => ({
    date:      day.date.slice(5),
    readiness: Math.round(day.readiness),
    sleep:     Math.round(day.subscores?.sleepRecovery ?? day.labels.sleep),
    body:      Math.round(day.subscores?.bodyReadiness ?? 100 - day.labels.load),
    mental:    Math.round(day.subscores?.mentalReadiness ?? day.readiness),
  }));

  if (data.length < 2) {
    return (
      <div style={{ padding: '28px 20px', textAlign: 'center', color: 'var(--t-muted)', fontSize: 12 }}>
        누적 데이터가 2일 이상 쌓이면 14일 추세 그래프가 표시됩니다.
      </div>
    );
  }

  return (
    <div style={{ height: 200 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -24 }}>
          <XAxis dataKey="date" tick={{ fill: 'var(--t-muted)', fontSize: 9, fontFamily: "'Outfit', monospace" }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: 'var(--t-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
          <ReferenceLine y={70} stroke="rgba(255,255,255,0.05)" strokeDasharray="4 4" />
          <Tooltip
            contentStyle={{
              background: '#0D0F14',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 12,
              color: '#fff',
              fontSize: 11,
              fontFamily: "'Outfit', sans-serif",
              boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
            }}
          />
          <Line type="monotone" dataKey="readiness" stroke="#00F260" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: '#00F260', strokeWidth: 0 }} />
          <Line type="monotone" dataKey="sleep"     stroke="#38BDF8" strokeWidth={1.8} dot={false} activeDot={{ r: 3, fill: '#38BDF8', strokeWidth: 0 }} />
          <Line type="monotone" dataKey="mental"    stroke="#A78BFA" strokeWidth={1.8} dot={false} activeDot={{ r: 3, fill: '#A78BFA', strokeWidth: 0 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Baseline Panel ────────────────────────────────────────────────────────────
function baselineLabel(label: ReadinessAnalytics['readinessDeviation']['label'], lang: 'ko' | 'en') {
  const labels = {
    'baseline-building':  { ko: '기준선 수집 중',  en: 'Building baseline'   },
    'above-baseline':     { ko: '평소보다 좋음',    en: 'Above baseline'      },
    'normal':             { ko: '평소 범위',        en: 'Normal range'        },
    'below-baseline':     { ko: '평소보다 낮음',    en: 'Below baseline'      },
    'well-below-baseline':{ ko: '뚜렷한 저하',      en: 'Well below baseline' },
  };
  return labels[label][lang];
}

function BaselinePanel({ analytics, lang }: { analytics: ReadinessAnalytics; lang: 'ko' | 'en' }) {
  const deviation = analytics.readinessDeviation;
  const color = deviation.label === 'well-below-baseline'
    ? 'var(--c-reset)'
    : deviation.label === 'below-baseline'
      ? 'var(--c-moderate)'
      : deviation.label === 'above-baseline'
        ? 'var(--c-peak)'
        : 'var(--t-secondary)';
  const directionText = {
    improving:          { ko: '상승 추세',   en: 'Improving'        },
    stable:             { ko: '안정 추세',   en: 'Stable'           },
    declining:          { ko: '하락 추세',   en: 'Declining'        },
    'insufficient-data':{ ko: '추세 수집 중', en: 'Collecting trend' },
  }[analytics.trend.direction][lang];

  return (
    <div className="panel-elite" style={{ marginBottom: 16 }}>
      <SectionLabel>PERSONAL BASELINE</SectionLabel>
      <div className="bento-asymmetric" style={{ marginBottom: 12 }}>
        <div style={{ background: 'var(--bg-card-2)', border: '1px solid var(--b-subtle)', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--t-muted)', letterSpacing: '0.14em' }}>READINESS VS SELF</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 10 }}>
            <AnimatedNumber
              value={deviation.delta ?? 0}
              style={{ fontSize: 34, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums' }}
            />
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--t-secondary)' }}>
              {baselineLabel(deviation.label, lang)}
            </span>
          </div>
          <div style={{ marginTop: 8, fontSize: 10, color: 'var(--t-muted)', lineHeight: 1.5 }}>
            {lang === 'ko'
              ? `기준선 ${deviation.baseline ?? '--'} / z-score ${deviation.zScore ?? '--'}`
              : `Baseline ${deviation.baseline ?? '--'} / z ${deviation.zScore ?? '--'}`}
          </div>
        </div>
        <div style={{ background: 'var(--bg-card-2)', border: '1px solid var(--b-subtle)', borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--t-muted)', letterSpacing: '0.14em' }}>7D TREND</div>
          <div style={{ marginTop: 10 }}>
            <AnimatedNumber
              value={analytics.trend.readiness7Delta ?? 0}
              style={{ fontSize: 28, fontWeight: 900, color: analytics.trend.direction === 'declining' ? 'var(--c-reset)' : 'var(--c-peak)', display: 'block', fontVariantNumeric: 'tabular-nums' }}
            />
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--t-secondary)', marginTop: 6 }}>{directionText}</div>
        </div>
      </div>
      <div className="bento-3col">
        {([['7D AVG', analytics.movingAverages.readiness7], ['14D AVG', analytics.movingAverages.readiness14], ['28D AVG', analytics.movingAverages.readiness28]] as [string, number | null][]).map(([label, value]) => (
          <div key={label} style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 10, padding: '10px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 9, color: 'var(--t-muted)', fontWeight: 800, letterSpacing: '0.12em' }}>{label}</div>
            <div style={{ fontSize: 18, color: 'var(--t-primary)', fontWeight: 900, marginTop: 5, fontVariantNumeric: 'tabular-nums' }}>{value ?? '--'}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Empty State ───────────────────────────────────────────────────────────────
function EmptyState({ onStart }: { onStart: () => void }) {
  const t = useT();
  return (
    <div style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 24px' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 24, stiffness: 160 }}
        style={{ width: '100%', textAlign: 'center' }}
      >
        {/* Pulse energy ring */}
        <div style={{ position: 'relative', width: 100, height: 100, margin: '0 auto 32px' }}>
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0, 0.3] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute', inset: 0, borderRadius: '50%',
              border: '1.5px solid rgba(167,139,250,0.5)',
            }}
          />
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.1, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
            style={{
              position: 'absolute', inset: '12%', borderRadius: '50%',
              border: '1px solid rgba(167,139,250,0.4)',
            }}
          />
          <div style={{
            position: 'absolute', inset: '24%', borderRadius: '50%',
            background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Activity size={24} color="#A78BFA" />
          </div>
        </div>

        <h2 style={{
          fontFamily: "'Outfit', sans-serif",
          fontSize: 22, fontWeight: 700,
          color: '#fff', marginBottom: 10,
        }}>
          {t('checkin_cta_start')}
        </h2>
        <p style={{ fontSize: 13, color: 'var(--t-secondary)', lineHeight: 1.65, maxWidth: 300, margin: '0 auto 32px' }}>
          현장 도착 후 한 번만 입력하면 수면 · 피로 · 통증 · 집중 · 오늘 촬영 부하를 종합해 콜타임 리포트를 생성합니다.
        </p>

        <motion.button
          whileHover={{ scale: 1.02, y: -2, boxShadow: '0 8px 40px rgba(124,58,237,0.4)' }}
          whileTap={{ scale: 0.97 }}
          onClick={onStart}
          style={{
            width: '100%',
            maxWidth: 340,
            padding: '20px',
            background: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
            border: 'none',
            borderRadius: 18,
            color: '#fff',
            fontFamily: "'Outfit', sans-serif",
            fontSize: 13,
            fontWeight: 800,
            cursor: 'pointer',
            letterSpacing: '0.14em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            boxShadow: '0 4px 24px rgba(124,58,237,0.3)',
          }}
        >
          START CALLTIME CHECK <ChevronRight size={16} />
        </motion.button>
      </motion.div>
    </div>
  );
}

// ─── Cooldown Timer Component ─────────────────────────────────────────────────
function CooldownTimer() {
  const [elapsed, setElapsed] = useState(0);
  const [isActive, setIsActive] = useState(() => {
    return sessionStorage.getItem('cooldown_active') === 'true';
  });

  useEffect(() => {
    let timer: any;
    if (isActive) {
      const startTimeStr = sessionStorage.getItem('cooldown_start');
      let startTime = startTimeStr ? parseInt(startTimeStr, 10) : Date.now();
      if (!startTimeStr) {
        startTime = Date.now();
        sessionStorage.setItem('cooldown_start', startTime.toString());
        sessionStorage.setItem('cooldown_active', 'true');
      }
      
      timer = setInterval(() => {
        const seconds = Math.floor((Date.now() - startTime) / 1000);
        setElapsed(seconds);
      }, 1000);
    } else {
      setElapsed(0);
    }
    return () => clearInterval(timer);
  }, [isActive]);

  const handleStart = () => {
    sessionStorage.setItem('cooldown_start', Date.now().toString());
    sessionStorage.setItem('cooldown_active', 'true');
    setIsActive(true);
  };

  const handleReset = () => {
    sessionStorage.removeItem('cooldown_start');
    sessionStorage.setItem('cooldown_active', 'false');
    setIsActive(false);
    setElapsed(0);
  };

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // 1.5 hours = 5400 seconds
  const isOver = elapsed >= 5400;

  return (
    <div style={{
      background: 'var(--bg-card-2)',
      border: `1px solid ${isOver ? 'rgba(255,51,102,0.25)' : 'var(--b-subtle)'}`,
      borderRadius: 14,
      padding: 14,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={13} color={isOver ? 'var(--c-reset)' : 'var(--c-peak)'} />
          <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--t-secondary)', fontFamily: "'Outfit', sans-serif", letterSpacing: '0.04em' }}>
            ON-SET COOLDOWN TRACKER
          </span>
        </div>
        <span style={{ fontFamily: "'Outfit', monospace", fontSize: 13, fontWeight: 900, color: isOver ? 'var(--c-reset)' : '#fff' }}>
          {formatTime(elapsed)}
        </span>
      </div>

      {!isActive ? (
        <button
          onClick={handleStart}
          style={{
            padding: '10px 14px', borderRadius: 10, border: '1px solid var(--b-mid)',
            background: 'var(--bg-card)', color: 'var(--t-primary)', fontSize: 11, fontWeight: 700,
            cursor: 'pointer', fontFamily: "'Outfit', monospace",
          }}
        >
          START WAITING TIMER
        </button>
      ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 10.5, color: 'var(--t-muted)' }}>
            {isOver ? '⚠️ 신체 쿨다운 발생! 워밍업 필수' : '대기 시간 기록 중...'}
          </div>
          <button
            onClick={handleReset}
            style={{
              padding: '6px 12px', borderRadius: 8, border: 'none',
              background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.7)',
              fontSize: 10, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            <RotateCcw size={10} /> RESET
          </button>
        </div>
      )}

      {isOver && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: 'rgba(255,51,102,0.06)', border: '1px solid rgba(255,51,102,0.15)',
            borderRadius: 10, padding: 12, fontSize: 11, color: '#FF6B8A', lineHeight: 1.5,
          }}
        >
          대기 시간이 1.5시간을 초과하여 체온이 저하되고 근육 유연성이 감소했습니다. 
          갑작스러운 슛 투입 전 **손목/발목 가벼운 회전 및 햄스트링 활성화 스트레칭**을 진행하십시오.
        </motion.div>
      )}
    </div>
  );
}

// ─── Mental Decompression Component ───────────────────────────────────────────
function MentalDecompressionButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [phaseSeconds, setPhaseSeconds] = useState(4);

  useEffect(() => {
    let timer: any;
    if (isOpen && secondsLeft > 0) {
      timer = setInterval(() => {
        setSecondsLeft(prev => prev - 1);
        
        setPhaseSeconds(prev => {
          if (prev <= 1) {
            if (phase === 'inhale') {
              setPhase('hold');
              return 7;
            } else if (phase === 'hold') {
              setPhase('exhale');
              return 8;
            } else {
              setPhase('inhale');
              return 4;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else if (secondsLeft === 0) {
      setIsOpen(false);
    }
    return () => clearInterval(timer);
  }, [isOpen, phase, phaseSeconds, secondsLeft]);

  const handleOpen = () => {
    setSecondsLeft(180);
    setPhase('inhale');
    setPhaseSeconds(4);
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const ringScale = phase === 'inhale' 
    ? 1.5 - (phaseSeconds / 4) * 0.5
    : phase === 'hold' 
      ? 1.5
      : 1.0 + (phaseSeconds / 8) * 0.5;

  return (
    <>
      <button
        onClick={handleOpen}
        style={{
          width: '100%',
          padding: '14px',
          background: 'linear-gradient(135deg, rgba(167,139,250,0.1) 0%, rgba(124,58,237,0.1) 100%)',
          border: '1px solid rgba(167,139,250,0.2)',
          borderRadius: 14,
          color: '#A78BFA',
          fontFamily: "'Outfit', sans-serif",
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: '0.08em',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <Brain size={14} /> EMOTIONAL DECOMPRESSION (3MIN)
      </button>

      <AnimatePresence>
        {isOpen && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)',
            zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24, backdropFilter: 'blur(16px)',
          }}>
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              style={{
                width: '100%', maxWidth: 360, textAlign: 'center',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
              }}
            >
              <span style={{
                fontFamily: "'Outfit', monospace", fontSize: 10, fontWeight: 900,
                color: '#A78BFA', letterSpacing: '0.3em', textTransform: 'uppercase',
                marginBottom: 12,
              }}>
                자율신경 안정이 필요한 시간
              </span>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: '#fff', margin: '0 0 40px' }}>
                감정 디컴프레션 호흡
              </h2>

              <div style={{
                position: 'relative', width: 220, height: 220,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 48,
              }}>
                <div style={{
                  position: 'absolute', inset: 0, borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(167,139,250,0.14) 0%, transparent 70%)',
                  filter: 'blur(32px)',
                }} />

                <motion.div
                  animate={{ scale: ringScale }}
                  transition={{ duration: 1, ease: 'linear' }}
                  style={{
                    position: 'absolute', width: 120, height: 120, borderRadius: '50%',
                    border: '2px solid rgba(167,139,250,0.4)',
                    boxShadow: '0 0 24px rgba(167,139,250,0.2)',
                  }}
                />

                <div style={{
                  position: 'absolute', width: 80, height: 80, borderRadius: '50%',
                  background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.3)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#A78BFA' }}>
                    {phase === 'inhale' ? '숨들이쉬기' : phase === 'hold' ? '숨참기' : '숨내쉬기'}
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 900, color: '#fff', marginTop: 4, fontFamily: "'Outfit', monospace" }}>
                    {phaseSeconds}s
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 20, fontFamily: "'Outfit', monospace", fontWeight: 800, color: 'rgba(255,255,255,0.8)', marginBottom: 40 }}>
                {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')} LEFT
              </div>

              <button
                onClick={handleClose}
                style={{
                  padding: '14px 28px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)',
                  background: 'rgba(255,255,255,0.03)', color: 'rgba(255,255,255,0.5)',
                  fontSize: 12, fontWeight: 800, cursor: 'pointer', fontFamily: "'Outfit', monospace",
                  letterSpacing: '0.14em',
                }}
              >
                CLOSE SESSION
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Main Export ───────────────────────────────────────────────────────────────
export default function TodayDashboard({ today, history = [] }: TodayDashboardProps) {
  const { lang, setLang } = useI18nStore();
  const navigate = useNavigate();

  if (!today) return <EmptyState onStart={() => navigate('/me/checkin')} />;

  const score      = Math.round(today.readiness);
  const subscores  = today.subscores ?? {
    sleepRecovery:  today.labels.sleep,
    bodyReadiness:  100 - today.labels.load,
    mentalReadiness:today.readiness,
    strainReserve:  today.readiness,
    sceneTolerance: today.labels.scene,
  };
  const riskFlags     = today.riskFlags ?? [];
  const metrics       = today.reportMetrics ?? [];
  const mergedHistory = history.some((d) => d.date === today.date) ? history : [...history, today];
  const analytics     = analyzeReadinessHistory(mergedHistory, today);
  const delta         = analytics.trend.readiness7Delta;
  
  const acwr = today.acwr ?? 1.0;
  const acwrColor = acwr >= 1.5 ? 'var(--c-reset)' : acwr >= 1.2 ? 'var(--c-moderate)' : 'var(--c-peak)';
  const acwrLabel = acwr >= 1.5 ? 'DANGER' : acwr >= 1.2 ? 'WATCH' : 'SAFE';

  return (
    <div style={{
      padding: '0 18px 120px',
      color: 'var(--t-primary)',
      background: 'linear-gradient(180deg, rgba(156,207,255,0.045) 0%, rgba(5,5,7,0) 260px)',
      minHeight: '100vh',
    }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '42px 0 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/trainer-color.png" alt="Logo" style={{
            width: 38,
            height: 38,
            objectFit: 'contain',
            borderRadius: 8,
            background: 'rgba(255,255,255,0.035)',
            border: '1px solid rgba(255,255,255,0.08)',
            padding: 3,
          }} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="pulse-dot" />
              <span style={{
                fontFamily: "'Outfit', monospace",
                fontSize: 8.5, fontWeight: 800,
                color: 'var(--c-peak)', letterSpacing: 0,
              }}>{lang === 'ko' ? '실시간 컨디션' : 'Live Condition'}</span>
            </div>
            <h1 style={{ fontSize: 17, fontWeight: 500, color: 'var(--t-primary)', margin: '4px 0 0' }}>
              {new Date().toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', day: 'numeric', weekday: 'short' })}
            </h1>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
          style={{
            background: 'rgba(255,255,255,0.035)',
            border: '1px solid var(--b-mid)',
            borderRadius: 8, padding: '8px 12px',
            display: 'flex', alignItems: 'center', gap: 5,
            fontSize: 11, fontWeight: 700,
            color: 'var(--t-secondary)', cursor: 'pointer',
          }}
        >
          <Globe size={12} /> {lang === 'ko' ? 'EN' : 'KR'}
        </motion.button>
      </div>

      {/* ── Readiness Ring Card ── */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel-elite"
        style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 18px 18px' }}
      >
        <SectionLabel>{lang === 'ko' ? '오늘의 건강 신호' : 'Today Health Signal'}</SectionLabel>
        <SceneReadyRing score={score} status={today.status} lang={lang} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, width: '100%', marginTop: 22 }}>
          <VitalPill label={lang === 'ko' ? '수면/회복' : 'Restoration'} value={Math.round(subscores.sleepRecovery)} color="var(--c-info)" />
          <VitalPill label={lang === 'ko' ? '신체 가용성' : 'Body Capacity'} value={Math.round(subscores.bodyReadiness)} color="var(--c-peak)" />
          <VitalPill label={lang === 'ko' ? '정서 가용성' : 'Emotional Capacity'} value={Math.round(subscores.mentalReadiness)} color="var(--c-purple)" />
          <VitalPill label={lang === 'ko' ? '케어 레벨' : 'Care Level'} value={today.actionLevel ?? (today.status === 'Focus' ? 'Orange' : today.status === 'Watch' ? 'Yellow' : 'Green')} color={statusColor(today.status)} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, width: '100%', marginTop: 8 }}>
          {[
            { icon: CalendarClock, label: '14D HISTORY', value: delta === null ? '--' : `${delta >= 0 ? '+' : ''}${delta}`, color: delta === null || delta >= 0 ? 'var(--c-peak)' : 'var(--c-reset)' },
            { icon: Activity,      label: 'LOAD RATIO',  value: `${acwr} (${acwrLabel})`,                                  color: acwrColor },
            { icon: AlertTriangle, label: 'RISK SIGNALS', value: riskFlags.length,                                            color: riskFlags.length ? 'var(--c-moderate)' : 'var(--c-peak)' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--b-subtle)', borderRadius: 8, padding: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 8, color: 'var(--t-muted)', fontWeight: 800, letterSpacing: 0, whiteSpace: 'nowrap' }}>
                <Icon size={11} /> {label}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color, marginTop: 7, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', overflow: 'hidden' }}>{value}</div>
            </div>
          ))}
        </div>
      </motion.section>

      {/* ── Active Care System (Cooldown & Mental Recovery) ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}
        className="panel-elite"
        style={{ marginBottom: 16 }}
      >
        <SectionLabel>{lang === 'ko' ? '관리 루틴' : 'Care Plan'}</SectionLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CooldownTimer />
          <MentalDecompressionButton />
        </div>
      </motion.section>

      {/* ── Action Level ── */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <ActionLevelPanel today={today} lang={lang} />
      </motion.div>

      {/* ── Baseline ── */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <BaselinePanel analytics={analytics} lang={lang} />
      </motion.div>

      {/* ── Subscore Bento Grid ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        style={{ marginBottom: 16 }}
      >
        <SectionLabel>{lang === 'ko' ? '건강 축' : 'Health Axes'}</SectionLabel>
        <div className="bento-2col">
          <SubscoreTile icon={Moon}       label={lang === 'ko' ? '수면/회복'    : 'Sleep & Restoration' } value={subscores.sleepRecovery}   />
          <SubscoreTile icon={HeartPulse} label={lang === 'ko' ? '신체 부하'    : 'Body Load' } value={subscores.bodyReadiness}   />
          <SubscoreTile icon={Brain}      label={lang === 'ko' ? '정서 부하'    : 'Emotional Load'  } value={subscores.mentalReadiness} />
          <SubscoreTile icon={Battery}    label={lang === 'ko' ? '부하 여유'    : 'Load Reserve'  } value={subscores.strainReserve}   />
          <SubscoreTile icon={Target}     label={lang === 'ko' ? '장면 대응력'  : 'Scene Tolerance' } value={subscores.sceneTolerance}  />
          <SubscoreTile icon={Zap}        label={lang === 'ko' ? '오늘 컨디션'  : 'Daily Condition'     } value={today.readiness}           />
        </div>
      </motion.section>

      {/* ── Coaching Priority ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="panel-elite"
        style={{ marginBottom: 16 }}
      >
        <SectionLabel>{lang === 'ko' ? '관리 우선순위' : 'Care Priority'}</SectionLabel>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 14 }}>
          <span style={{ background: 'var(--c-reset)', color: '#fff', fontSize: 9, fontWeight: 900, padding: '3px 7px', borderRadius: 6, flexShrink: 0, fontFamily: "'Outfit', monospace", letterSpacing: '0.08em' }}>P1</span>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--t-primary)', lineHeight: 1.6 }}>
            {localText(today.coachingMessage, lang)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ background: 'var(--bg-card-2)', color: 'var(--t-muted)', fontSize: 9, fontWeight: 900, padding: '3px 7px', borderRadius: 6, flexShrink: 0, fontFamily: "'Outfit', monospace", letterSpacing: '0.08em' }}>P2</span>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--t-secondary)', lineHeight: 1.6 }}>
            {localText(today.insight, lang)}
          </span>
        </div>
      </motion.section>

      {/* ── Detailed Metrics ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="panel-elite"
        style={{ marginBottom: 16, padding: '4px 20px' }}
      >
        <div style={{ padding: '18px 0 6px' }}>
          <SectionLabel>{lang === 'ko' ? '컨디션 구성 요소' : 'Vital Contributors'}</SectionLabel>
        </div>
        {metrics.map((metric) => <MetricRow key={metric.id} metric={metric} lang={lang} />)}
      </motion.section>

      {/* ── Risk Flags ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        style={{ marginBottom: 16 }}
      >
        <SectionLabel>{lang === 'ko' ? '위험 신호' : 'Risk Signals'}</SectionLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {riskFlags.length === 0 ? (
            <div className="panel-elite" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <ShieldCheck size={18} color="var(--c-peak)" />
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-secondary)' }}>
                {lang === 'ko' ? '\uC624\uB298 \uAE30\uB85D\uC5D0\uC11C \uACE0\uC704\uD5D8 \uC2E0\uD638\uB294 \uAC10\uC9C0\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.' : 'No high-risk flags detected today.'}
              </div>
              <div style={{ display: 'none', fontSize: 13, fontWeight: 600, color: 'var(--t-secondary)' }}>
                {lang === 'ko' ? '오늘 기록에서 고위험 신호는 감지되지 않았습니다.' : 'No high-risk flags detected today.'}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--t-secondary)' }}>
                {lang === 'ko' ? '오늘 기록에서 고위험 플래그는 감지되지 않았습니다.' : 'No high-risk flags detected today.'}
              </div>
            </div>
          ) : riskFlags.map((flag) => (
            <div key={flag.id} className="panel-elite" style={{
              borderColor: flag.severity === 'high' ? 'rgba(255,51,102,0.3)' : 'rgba(245,158,11,0.2)',
              borderLeft: `3px solid ${flag.severity === 'high' ? 'var(--c-reset)' : 'var(--c-moderate)'}`,
            }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <AlertTriangle size={18} color={flag.severity === 'high' ? 'var(--c-reset)' : 'var(--c-moderate)'} style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 5 }}>
                    {lang === 'ko' ? flag.titleKo : flag.titleEn}
                  </div>
                  <div style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--t-secondary)' }}>
                    {lang === 'ko' ? flag.detailKo : flag.detailEn}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      {/* ── Longitudinal Chart ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
        className="panel-elite"
        style={{ marginBottom: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LineChartIcon size={15} color="var(--c-info)" />
            <span style={{ fontSize: 12, fontWeight: 800 }}>{lang === 'ko' ? '14일 추세' : '14 Day Trend'}</span>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            {[['#00F260','CONDITION'],['#38BDF8','RESTORE'],['#A78BFA','EMOTION']].map(([c,l]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: c }} />
                <span style={{ fontSize: 8.5, color: 'var(--t-muted)', fontWeight: 700, letterSpacing: '0.08em' }}>{l}</span>
              </div>
            ))}
          </div>
        </div>
        <TrendChart history={mergedHistory} />
      </motion.section>

      {/* ── Update Button ── */}
      <motion.button
        whileHover={{ borderColor: 'rgba(255,255,255,0.2)' }}
        whileTap={{ scale: 0.98 }}
        onClick={() => navigate('/me/checkin')}
        style={{
          width: '100%', padding: 18, borderRadius: 8,
          border: '1px solid var(--b-mid)', background: '#F8F7F3',
          color: '#050507', fontSize: 12, fontWeight: 800,
          letterSpacing: 0, cursor: 'pointer', fontFamily: "'Outfit', monospace",
          transition: 'all 0.2s ease',
        }}
      >
        {lang === 'ko' ? '오늘 신호 다시 기록' : 'Update Calltime Check'}
      </motion.button>
    </div>
  );
}
