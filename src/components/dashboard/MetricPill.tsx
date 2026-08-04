interface MetricPillProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  max?: number;
  unit?: string;
  tone?: 'ready' | 'watch' | 'focus' | 'neutral';
  /** Delay for staggered entrance animation */
  delay?: number;
}

const toneColors: Record<string, string> = {
  ready: 'var(--signal-ready)',
  watch: 'var(--signal-watch)',
  focus: 'var(--signal-focus)',
  neutral: 'var(--de-text-muted)',
};

export default function MetricPill({
  icon,
  label,
  value,
  max = 5,
  unit = `/${max}`,
  tone = 'neutral',
  delay = 0,
}: MetricPillProps) {
  void delay;
  const color = toneColors[tone] || toneColors.neutral;
  const percent = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className="metric-pill">
      <div className="metric-pill__icon" style={{ color }}>
        {icon}
      </div>
      <div className="metric-pill__data">
        <span className="metric-pill__label">{label}</span>
        <div className="metric-pill__value">
          <strong style={{ color }}>{value}</strong>
          <span>{unit}</span>
        </div>
      </div>
      {/* Mini progress bar */}
      <div className="metric-pill__bar">
        <div
          className="metric-pill__fill"
          style={{
            background: color,
            transform: `scaleX(${percent / 100})`,
          }}
        />
      </div>
    </div>
  );
}
