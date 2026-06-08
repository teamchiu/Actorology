import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useT } from '../../i18n';

// Premium Images
import frontImg from '../../assets/anatomy_front.png';
import backImg from '../../assets/anatomy_back.png';

const COLORS = {
  accent: '#B91C1C', // Controlled TEAM CHIU Red
  text: '#1C1B19', // Near-black text
  textMuted: '#6B6862', // Calm neutral gray
  border: 'rgba(28, 27, 25, 0.1)',
  glass: '#FFFFFF', // Clean white
  bgCore: '#FBF9F6', // Warm off-white
  kraft: '#F4F1EA', // Kraft neutral gray
};

interface BodyPart {
  id: string;
  labelKey: string;
  x: string;
  y: string;
  side: 'front' | 'back';
}

export const BODY_PARTS: BodyPart[] = [
  // FRONT - Focused on Joints & Core
  { id: 'neck_f',       labelKey: 'checkin.body.neck',      x: '50%',   y: '14.5%', side: 'front' },
  { id: 'shoulder_fl',  labelKey: 'checkin.body.shoulders', x: '34%',   y: '18%',   side: 'front' },
  { id: 'shoulder_fr',  labelKey: 'checkin.body.shoulders', x: '66%',   y: '18%',   side: 'front' },
  { id: 'elbow_fl',     labelKey: 'checkin.body.elbows',    x: '26%',   y: '33.5%', side: 'front' },
  { id: 'elbow_fr',     labelKey: 'checkin.body.elbows',    x: '74%',   y: '33.5%', side: 'front' },
  { id: 'wrist_fl',     labelKey: 'checkin.body.wrists',   x: '21.5%', y: '47%',   side: 'front' },
  { id: 'wrist_fr',     labelKey: 'checkin.body.wrists',   x: '78.5%', y: '47%',   side: 'front' },
  { id: 'abdomen',      labelKey: 'checkin.body.abdomen',  x: '50%',   y: '39%',   side: 'front' },
  { id: 'pelvis_f',     labelKey: 'checkin.body.pelvis',   x: '50%',   y: '43%',   side: 'front' },
  { id: 'knee_fl',      labelKey: 'checkin.body.joints',   x: '42%',   y: '63%',   side: 'front' },
  { id: 'knee_fr',      labelKey: 'checkin.body.joints',   x: '58%',   y: '63%',   side: 'front' },
  { id: 'ankle_fl',     labelKey: 'checkin.body.ankles',   x: '45%',   y: '92.5%', side: 'front' },
  { id: 'ankle_fr',     labelKey: 'checkin.body.ankles',   x: '55%',   y: '92.5%', side: 'front' },

  // BACK - Focused on Joints & CORE Spine
  { id: 'neck_b',       labelKey: 'checkin.body.neck',      x: '50%',   y: '14.5%', side: 'back' },
  { id: 'shoulder_bl',  labelKey: 'checkin.body.shoulders', x: '34%',   y: '18%',   side: 'back' },
  { id: 'shoulder_br',  labelKey: 'checkin.body.shoulders', x: '66%',   y: '18%',   side: 'back' },
  { id: 'back_up',      labelKey: 'checkin.body.back_up',  x: '50%',   y: '28%',   side: 'back' },
  { id: 'back_low',     labelKey: 'checkin.body.back_low', x: '50%',   y: '44%',   side: 'back' },
  { id: 'elbow_bl',     labelKey: 'checkin.body.elbows',   x: '26%',   y: '33.5%', side: 'back' },
  { id: 'elbow_br',     labelKey: 'checkin.body.elbows',   x: '74%',   y: '33.5%', side: 'back' },
  { id: 'wrist_bl',     labelKey: 'checkin.body.wrists',   x: '21.5%', y: '47%',   side: 'back' },
  { id: 'wrist_br',     labelKey: 'checkin.body.wrists',   x: '78.5%', y: '47%',   side: 'back' },
  { id: 'pelvis_b',     labelKey: 'checkin.body.pelvis',   x: '50%',   y: '45%',   side: 'back' },
  { id: 'knee_bl',      labelKey: 'checkin.body.joints',   x: '42%',   y: '63%',   side: 'back' },
  { id: 'knee_br',      labelKey: 'checkin.body.joints',   x: '58%',   y: '63%',   side: 'back' },
  { id: 'ankle_bl',     labelKey: 'checkin.body.ankles',   x: '45%',   y: '92.5%', side: 'back' },
  { id: 'ankle_br',     labelKey: 'checkin.body.ankles',   x: '55%',   y: '92.5%', side: 'back' },
];

interface BodySelectorProps {
  selected: string[];
  onChange: (ids: string[]) => void;
}

export const BodySelector: React.FC<BodySelectorProps> = ({ selected, onChange }) => {
  const t = useT();
  const [view, setView] = useState<'front' | 'back'>('front');

  const togglePart = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter(p => p !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  const currentParts = BODY_PARTS.filter(p => p.side === view);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center', width: '100%', paddingBottom: '8px' }}>
      
      {/* Premium Toggle */}
      <div style={{ 
        display: 'flex', background: COLORS.kraft, borderRadius: '4px', 
        padding: '3px', border: `1px solid ${COLORS.border}`, width: '160px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
      }}>
        {(['front', 'back'] as const).map(v => (
          <button
            key={v}
            onClick={() => setView(v)}
            style={{ 
              flex: 1, height: '32px', border: 'none', borderRadius: '3px',
              background: view === v ? COLORS.accent : 'transparent',
              color: view === v ? '#FFF' : COLORS.textMuted,
              fontSize: '11px', fontWeight: '700', cursor: 'pointer',
              textTransform: 'uppercase', transition: 'all 0.2s ease', 
              letterSpacing: '0.05em'
            }}
          >
            {v}
          </button>
        ))}
      </div>

      <div style={{ 
        position: 'relative', width: '100%', aspectRatio: '2/3.2', maxWidth: '300px',
        background: COLORS.glass, borderRadius: '8px',
        border: `1px solid ${COLORS.border}`, overflow: 'hidden',
        boxShadow: '0 4px 24px rgba(28,27,25,0.04)'
      }}>
        
        {/* Anatomical Background with Inversion Filter to make dark-designed images display correctly on white background */}
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ position: 'absolute', inset: 0 }}
          >
            <img 
              src={view === 'front' ? frontImg : backImg} 
              alt={view}
              style={{ 
                width: '100%', 
                height: '100%', 
                objectFit: 'cover', 
                opacity: 0.6,
                filter: 'brightness(0.3) invert(1)' 
              }}
            />
            <div style={{ 
              position: 'absolute', inset: 0, 
              background: `radial-gradient(circle at center, transparent 60%, ${COLORS.glass} 100%)`,
              pointerEvents: 'none'
            }} />
          </motion.div>
        </AnimatePresence>

        {/* Selection Points */}
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position: 'absolute', inset: 0 }}
          >
            {currentParts.map(part => {
              const isSelected = selected.includes(part.id);
              return (
                <motion.button
                  key={part.id}
                  whileTap={{ scale: 0.85 }}
                  onClick={() => togglePart(part.id)}
                  style={{ 
                    position: 'absolute', width: '22px', height: '22px', borderRadius: '50%',
                    left: part.x, top: part.y, transform: 'translate(-50%, -50%)',
                    background: isSelected ? COLORS.accent : 'rgba(28,27,25,0.08)',
                    border: `1.5px solid ${isSelected ? '#FFF' : 'rgba(28,27,25,0.35)'}`,
                    boxShadow: isSelected ? `0 2px 10px ${COLORS.accent}44` : 'none',
                    cursor: 'pointer', transition: 'all 0.2s ease', padding: 0, zIndex: isSelected ? 50 : 10
                  }}
                >
                  <AnimatePresence>
                    {isSelected && (
                      <motion.div 
                        initial={{ opacity: 0, y: 8, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.9 }}
                        style={{ 
                          position: 'absolute', bottom: '26px', left: '50%', transform: 'translateX(-50%)',
                          whiteSpace: 'nowrap', pointerEvents: 'none'
                        }}
                      >
                         <span style={{ 
                           fontSize: '9px', fontWeight: '700', color: COLORS.accent, 
                           textTransform: 'uppercase', letterSpacing: '0.05em',
                           background: '#FFFFFF', padding: '3px 8px', borderRadius: '4px',
                           border: `1px solid ${COLORS.accent}`,
                           boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                         }}>
                           {t(part.labelKey)}
                         </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div style={{ fontSize: '9px', color: COLORS.textMuted, fontWeight: '700', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        {t('q_area')}
      </div>
    </div>
  );
};
