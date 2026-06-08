import React from 'react';
import { motion } from 'framer-motion';

interface WellnessScaleProps {
  value: number | null;
  onSelect: (val: number) => void;
  labels: [string, string]; // [Min label, Max label]
}

export const WellnessScale: React.FC<WellnessScaleProps> = ({ value, onSelect, labels }) => {
  return (
    <div className="w-full space-y-12 group/scale">
      <div className="flex justify-between items-end px-1">
        <div className="flex flex-col">
          <span className="label-caps opacity-30 mb-2">최소 범위</span>
          <span className="text-[10px] uppercase font-black text-zinc-500 tracking-wider">{labels[0]}</span>
        </div>
        <div className="flex flex-col items-end text-right">
          <span className="label-caps opacity-30 mb-2">최대 범위</span>
          <span className="text-[10px] uppercase font-black text-zinc-500 tracking-wider">{labels[1]}</span>
        </div>
      </div>
      
      <div className="grid grid-cols-5 gap-2 relative">
        {[1, 2, 3, 4, 5].map((num) => {
          const isActive = value === num;
          
          return (
            <motion.button
              key={num}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(num)}
              className="relative flex flex-col items-center space-y-4"
            >
              <div className={`
                w-full h-16 transition-all duration-700
                border-x border-white/[0.03] flex items-center justify-center
                ${isActive 
                  ? 'bg-white/[0.04] border-[#FF4B2B]' 
                  : 'bg-white/[0.01] hover:bg-white/[0.03] border-transparent'
                }
              `}>
                <span className={`
                  text-lg font-black italic tracking-tighter transition-all duration-500
                  ${isActive ? 'text-[#FF4B2B]' : 'text-zinc-800'}
                `}>
                  {num}
                </span>
              </div>

              {isActive && (
                <motion.div 
                  layoutId="indicator"
                  className="w-1 h-1 bg-[#FF4B2B] rounded-full shadow-[0_0_8px_#FF4B2B]"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
