import React from 'react';
import { motion } from 'framer-motion';

interface CircularScoreProps {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  subLabel?: string;
  className?: string;
  showPercent?: boolean;
  hideCenterText?: boolean;
}

export const CircularScore: React.FC<CircularScoreProps> = ({
  score,
  max = 100,
  size = 200,
  strokeWidth = 14,
  color = 'var(--c-peak)',
  label,
  subLabel,
  className = "",
  showPercent = true,
  hideCenterText = false
}) => {
  const center = size / 2;
  const radius = center - strokeWidth; 
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(score / max, 0), 1);
  const offset = circumference - progress * circumference;

  return (
    <div className={`relative flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Flat Background Track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.03)"
          strokeWidth={strokeWidth}
        />
        
        {/* Flat Progress Ring */}
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          initial={{ strokeDasharray: circumference, strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>

      {/* Center Text (Optional) */}
      {!hideCenterText && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="flex items-baseline">
            <span style={{ fontSize: size * 0.28, fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.05em' }}>
              {Math.round(score)}
            </span>
            {showPercent && (
              <span style={{ fontSize: size * 0.08, fontWeight: 800, color: 'rgba(255,255,255,0.2)', marginLeft: 2 }}>%</span>
            )}
          </div>
          
          {label && (
            <div className="flex flex-col items-center" style={{ marginTop: -4 }}>
              <span style={{ fontSize: size * 0.04, fontWeight: 900, letterSpacing: '0.2em', color: color, textTransform: 'uppercase' }}>
                {label}
              </span>
              {subLabel && (
                <span style={{ fontSize: size * 0.025, fontWeight: 700, letterSpacing: '0.1em', color: 'rgba(255,255,255,0.2)', textTransform: 'uppercase', marginTop: 2 }}>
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
