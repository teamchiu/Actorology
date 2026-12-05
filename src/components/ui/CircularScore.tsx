import React from 'react';

interface CircularScoreProps {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: 'ready' | 'watch' | 'focus';
  label?: string;
  subLabel?: string;
  className?: string;
  showPercent?: boolean;
  hideCenterText?: boolean;
  /** If true, show ambient glow behind the ring */
  glow?: boolean;
  /** Custom color override (falls back to tone-based color) */
  color?: string;
}

/* Tone → color mapping (WHOOP green/amber/red) */
const toneColors: Record<string, { main: string; light: string; glow: string }> = {
  ready: { main: 'var(--signal-ready)', light: 'var(--signal-ready-light)', glow: 'var(--signal-ready-glow)' },
  watch: { main: 'var(--signal-watch)', light: 'var(--signal-watch-light)', glow: 'var(--signal-watch-glow)' },
  focus: { main: 'var(--signal-focus)', light: 'var(--signal-focus-light)', glow: 'var(--signal-focus-glow)' },
};

export const CircularScore: React.FC<CircularScoreProps> = ({
  score,
  max = 100,
  size = 200,
  strokeWidth = 6,
  tone = 'ready',
  label,
  subLabel,
  className = '',
  showPercent = true,
  hideCenterText = false,
  glow = true,
  color,
}) => {
  const center = size / 2;
  const radius = center - strokeWidth - 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(score / max, 0), 1);
  const offset = circumference - progress * circumference;

  const colors = toneColors[tone] || toneColors.ready;
  const strokeColor = color || colors.main;
  const gradientId = `ring-gradient-${tone}-${size}`;

  return (
    <div
      className={`metric-ring ${className}`}
      style={{ width: size, height: size, position: 'relative' }}
    >
      {/* Ambient glow behind the ring */}
      {glow && (
        <div
          style={{
            position: 'absolute',
            inset: '-20%',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${colors.glow}, transparent 70%)`,
            pointerEvents: 'none',
          }}
        />
      )}

      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'relative', zIndex: 1 }}>
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.light} />
            <stop offset="50%" stopColor={strokeColor} />
            <stop offset="100%" stopColor={colors.light} />
          </linearGradient>
        </defs>

        {/* Background Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={strokeWidth}
        />

        {/* Progress Ring with gradient */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            filter: `drop-shadow(0 0 8px ${colors.glow})`,
          }}
        />
      </svg>

      {/* Center Text */}
      {!hideCenterText && (
        <div
          className="metric-ring__center"
          style={{ zIndex: 2, rowGap: label ? 16 : 0 }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span
              style={{
                fontSize: size * 0.32,
                fontWeight: 800,
                color: '#F0EFE8',
                letterSpacing: '-0.04em',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1,
              }}
            >
              {Math.round(score)}
            </span>
            {showPercent && (
              <span style={{
                fontSize: size * 0.09,
                fontWeight: 700,
                color: 'rgba(240, 239, 232, 0.3)',
                marginLeft: 2,
              }}>
                %
              </span>
            )}
          </div>

          {label && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginTop: 0,
            }}>
              <span style={{
                fontSize: size * 0.055,
                fontWeight: 800,
                letterSpacing: '0.14em',
                color: strokeColor,
                textTransform: 'uppercase' as const,
                lineHeight: 1,
              }}>
                {label}
              </span>
              {subLabel && (
                <span style={{
                  fontSize: size * 0.035,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: 'rgba(240, 239, 232, 0.25)',
                  textTransform: 'uppercase' as const,
                  marginTop: 4,
                }}>
                  {subLabel}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
