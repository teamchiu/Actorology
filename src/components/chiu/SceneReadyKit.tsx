/* eslint-disable react-refresh/only-export-components */
import type { ElementType, ReactNode } from 'react';
import { CheckCircle2, CircleAlert, Clock3 } from 'lucide-react';
import type { ActionLevel, DayMetrics, ReadinessStatus } from '../../utils/scienceEngine';

export type SceneTone = 'ready' | 'watch' | 'focus' | 'empty';

export function toneFromStatus(status?: ReadinessStatus | string | null): SceneTone {
  if (status === 'Focus') return 'focus';
  if (status === 'Watch') return 'watch';
  if (status === 'OK') return 'ready';
  return 'empty';
}

export function toneFromAction(level?: ActionLevel | string | null): SceneTone {
  if (level === 'Red' || level === 'Orange') return 'focus';
  if (level === 'Yellow') return 'watch';
  if (level === 'Green') return 'ready';
  return 'empty';
}

export const toneCopy: Record<SceneTone, { label: string; text: string; color: string; bg: string }> = {
  ready: { label: '안정', text: '일반 관리', color: 'var(--chiu-ready)', bg: 'var(--chiu-ready-bg)' },
  watch: { label: '확인', text: '회복 확인', color: 'var(--chiu-watch)', bg: 'var(--chiu-watch-bg)' },
  focus: { label: '우선', text: '우선 확인', color: 'var(--chiu-focus)', bg: 'var(--chiu-focus-bg)' },
  empty: { label: '미체크', text: '기록 없음', color: 'var(--chiu-muted)', bg: 'var(--chiu-soft)' },
};

export function statusLabel(status?: ReadinessStatus | string | null) {
  return toneCopy[toneFromStatus(status)].label;
}

export function actionLabel(level?: ActionLevel | string | null) {
  if (level === 'Red') return '즉시 확인';
  if (level === 'Orange') return '부담 검토';
  if (level === 'Yellow') return '회복 확인';
  if (level === 'Green') return '일반 관리';
  return '대기';
}

export function localMessage(value: DayMetrics['coachingMessage'] | DayMetrics['insight'] | undefined) {
  if (!value) return '';
  return typeof value === 'string' ? value : value.ko;
}

export function ScoreRing({ score, tone, size = 148 }: { score: number; tone: SceneTone; size?: number }) {
  const stroke = 2;
  const radius = (size - stroke - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const dash = (value / 100) * circumference;
  const color = toneCopy[tone].color;

  return (
    <div className="chiu-score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--chiu-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="chiu-score-ring__center">
        <span className="chiu-score-ring__status" style={{ color }}>{toneCopy[tone].label}</span>
        <strong style={{ fontSize: size > 120 ? 42 : 28 }}>{value}</strong>
        <span>/100</span>
      </div>
    </div>
  );
}

export function SceneBadge({ tone, children }: { tone: SceneTone; children?: ReactNode }) {
  const cfg = toneCopy[tone];
  return (
    <span className="chiu-badge" style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.color }}>
      {children ?? cfg.label}
    </span>
  );
}

export function SectionHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <header className="chiu-section-head">
      <div>
        {eyebrow && <p className="chiu-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {action}
    </header>
  );
}

function parseValueToPercent(val: unknown): number {
  if (typeof val === 'number') return Math.max(0, Math.min(100, val));
  if (typeof val === 'string') {
    if (val.includes('/')) {
      const [num, den] = val.split('/').map(Number);
      if (den > 0) return Math.round((num / den) * 100);
    }
    const clean = val.trim().toUpperCase();
    if (['GREEN', 'NORMAL', 'OK', 'READY', '안정', '일반 관리'].includes(clean)) return 100;
    if (['YELLOW', 'RECOVERY', 'WATCH', '확인', '회복 확인'].includes(clean)) return 70;
    if (['ORANGE', 'LOAD REVIEW', '부담 검토'].includes(clean)) return 40;
    if (['RED', 'CLEARANCE', 'FOCUS', '우선', '즉시 확인', '우선 확인'].includes(clean)) return 15;
    const parsed = Number.parseFloat(val.replace(/[^0-9.-]/g, ''));
    if (Number.isFinite(parsed)) return Math.max(0, Math.min(100, parsed));
  }
  return 0;
}

export function CircularDial({
  value,
  label,
  icon: Icon,
  tone = 'empty',
  size = 90,
  unit,
}: {
  value: number | string | ReactNode;
  label?: string;
  icon?: ElementType;
  tone?: SceneTone;
  size?: number;
  unit?: string;
}) {
  const percent = parseValueToPercent(value);
  const stroke = 1.5;
  const radius = (size - stroke - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (percent / 100) * circumference;
  const color = toneCopy[tone].color;

  return (
    <div className="chiu-circular-dial" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--chiu-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="chiu-circular-dial__center">
        {Icon && <Icon size={12} color="var(--chiu-subtext)" />}
        <strong>
          {value}
          {unit && <small>{unit}</small>}
        </strong>
        {label && <span>{label}</span>}
      </div>
    </div>
  );
}

export function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  tone = 'empty',
}: {
  icon?: ElementType;
  label: string;
  value: ReactNode;
  detail?: string;
  tone?: SceneTone;
}) {
  const cfg = toneCopy[tone];
  const compactValue = typeof value === 'string' && value.length > 3;
  return (
    <div className={`chiu-metric-card${compactValue ? ' is-compact-value' : ''}`}>
      <div className="chiu-metric-card__top">
        {Icon ? <Icon size={13} color={cfg.color} /> : <CircleAlert size={13} color={cfg.color} />}
        <span>{label}</span>
      </div>
      <strong title={typeof value === 'string' ? value : undefined}>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

export function ProgressLine({ value, tone = 'ready' }: { value: number; tone?: SceneTone }) {
  const cfg = toneCopy[tone];
  return (
    <div className="chiu-progress">
      <div style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: cfg.color }} />
    </div>
  );
}

export function EmptyPanel({ title, body }: { title: string; body: string }) {
  return (
    <div className="chiu-empty-panel">
      <Clock3 size={22} />
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  );
}

export function RecommendedActions({ tone, compact = false }: { tone: SceneTone; compact?: boolean }) {
  const actions =
    tone === 'focus'
      ? ['우선 확인', '동작 강도 조정', '대체 동선 검토']
      : tone === 'watch'
        ? ['3분 Reset', '부담 부위 확인', '장면 사이 회복']
        : ['상태 유지', '수분 보충', '가벼운 순환'];

  return (
    <div className={compact ? 'chiu-action-row compact' : 'chiu-action-row'}>
      {actions.map((action, index) => (
        <div key={action} className="chiu-action-chip">
          {index === 0 ? <CheckCircle2 size={14} /> : <CircleAlert size={14} />}
          <span>{action}</span>
        </div>
      ))}
    </div>
  );
}
