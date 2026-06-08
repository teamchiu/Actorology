import { motion } from 'framer-motion';

interface BlockScale5Props {
  onSelect: (value: number) => void;
  selectedValue: number | null;
}

export function BlockScale5({ onSelect, selectedValue }: BlockScale5Props) {
  const blocks = [
    { value: 100, label: '최상', color: 'bg-emerald-500/20' },
    { value: 75, label: '높음', color: 'bg-teal-500/20' },
    { value: 50, label: '보통', color: 'bg-sky-500/20' },
    { value: 25, label: '낮음', color: 'bg-indigo-500/20' },
    { value: 0, label: '없음', color: 'bg-zinc-500/20' },
  ];

  const handlePointerDown = (val: number) => {
    if (navigator.vibrate) {
      navigator.vibrate(20); 
    }
    onSelect(val);
  };

  return (
    <div className="flex flex-col space-y-3 w-full max-w-sm px-2">
      {blocks.map((block, index) => (
        <motion.button
          key={block.value}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 }}
          onPointerDown={() => handlePointerDown(block.value)}
          className={`relative min-h-[72px] flex items-center justify-between px-6 rounded-2xl transition-all duration-300 group overflow-hidden ${
            selectedValue === block.value
              ? 'ring-2 ring-teal-400/50 shadow-[0_0_30px_rgba(45,212,191,0.2)]'
              : 'hover:bg-white/5 active:scale-[0.98]'
          } glass-card`}
        >
          {/* Active Highlight Background */}
          {selectedValue === block.value && (
            <motion.div 
              layoutId="activeScale"
              className="absolute inset-0 bg-gradient-to-r from-teal-500/10 via-transparent to-transparent z-0"
              initial={false}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
            />
          )}

          <div className="flex flex-col items-start z-10">
            <span className={`text-[10px] uppercase tracking-widest font-bold mb-1 ${
              selectedValue === block.value ? 'text-teal-400' : 'text-zinc-500 group-hover:text-zinc-400'
            }`}>
              긴장도 레벨
            </span>
            <span className={`text-lg font-medium ${
              selectedValue === block.value ? 'text-white' : 'text-zinc-300'
            }`}>
              {block.label}
            </span>
          </div>

          <div className="flex items-center space-x-3 z-10">
            <div className={`h-1.5 w-12 rounded-full bg-zinc-800 overflow-hidden`}>
              <motion.div 
                className={`h-full bg-teal-400`}
                initial={{ width: 0 }}
                animate={{ width: `${block.value}%` }}
                transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
              />
            </div>
            <span className={`text-xs font-mono w-8 text-right ${
              selectedValue === block.value ? 'text-teal-300' : 'text-zinc-500'
            }`}>
              {block.value}
            </span>
          </div>
        </motion.button>
      ))}
    </div>
  );
}
