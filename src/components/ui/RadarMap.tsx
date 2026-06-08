import React from 'react';
import { motion } from 'framer-motion';

interface RadarMapProps {
  data: {
    fatigue: number;
    sleep: number;
    soreness: number;
    stress: number;
    mood: number;
  };
  size?: number;
  color?: string;
}

export const RadarMap: React.FC<RadarMapProps> = ({ data, size = 200, color = 'var(--c-recovery)' }) => {
  const center = size / 2;
  const radius = size * 0.4;
  const categories = ['FATIGUE', 'SLEEP', 'SORENESS', 'STRESS', 'MOOD'];
  const keys = ['fatigue', 'sleep', 'soreness', 'stress', 'mood'] as const;

  // 1 is best, 5 is worst in our system? Or 0-100?
  // Let's assume input is 0-100 for normalization.
  // Actually, handlers.ts uses 1-5 for metrics. Let's normalize 1-5 to 0-1.
  const normalize = (val: number) => (val - 1) / 4;

  const points = keys.map((key, i) => {
    const angle = (Math.PI * 2 * i) / categories.length - Math.PI / 2;
    // For radar, usually higher is better. In our case, 1 is best. So let's invert.
    const value = 1 - normalize(data[key]); 
    const x = center + radius * value * Math.cos(angle);
    const y = center + radius * value * Math.sin(angle);
    return `${x},${y}`;
  }).join(' ');

  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1];

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="overflow-visible">
        {/* Background Grids */}
        {gridLevels.map((level, i) => (
          <circle
            key={i}
            cx={center}
            cy={center}
            r={radius * level}
            fill="none"
            stroke="white"
            strokeWidth="0.5"
            strokeOpacity="0.05"
          />
        ))}

        {/* Axis Lines */}
        {categories.map((_, i) => {
          const angle = (Math.PI * 2 * i) / categories.length - Math.PI / 2;
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={center + radius * Math.cos(angle)}
              y2={center + radius * Math.sin(angle)}
              stroke="white"
              strokeWidth="0.5"
              strokeOpacity="0.1"
            />
          );
        })}

        {/* Data Polygon */}
        <motion.polygon
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          points={points}
          fill={color}
          fillOpacity="0.2"
          stroke={color}
          strokeWidth="2"
          style={{ filter: `drop-shadow(0 0 10px ${color}80)` }}
        />

        {/* Category Labels */}
        {categories.map((cat, i) => {
          const angle = (Math.PI * 2 * i) / categories.length - Math.PI / 2;
          const x = center + (radius + 25) * Math.cos(angle);
          const y = center + (radius + 25) * Math.sin(angle);
          return (
            <text
              key={i}
              x={x}
              y={y}
              textAnchor="middle"
              className="hud-unit-label"
              fill="white"
              fillOpacity="0.4"
              style={{ fontSize: '7px' }}
            >
              {cat}
            </text>
          );
        })}
      </svg>
      
      {/* Decorative HUD corners */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-white/20" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/20" />
    </div>
  );
};
