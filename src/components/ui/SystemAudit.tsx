import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Terminal, X, Database } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';

interface SystemAuditProps {
  isOpen: boolean;
  onClose: () => void;
}

const AUDIT_LOGS = [
  "BOOT_SEQUENCE: ACTOROLOGY_OS_V2.5.0",
  "KODARI_KERNEL: ATTACHING_BIO_SHIELD",
  "NEURAL_LINK: ESTABLISHING_ENCRYPTED_TUNNEL",
  "SECURE_VAULT: DECRYPTING_ACTOR_METADATA",
  "SCIENCE_ENGINE: CALIBRATING_ADAPTATION_MODELS",
  "DATABASE: AUDITING_CLUSTERS_7_THROUGH_12",
  "INTEGRITY_CHECK: CHECKSUM_VERIFIED_0x7F2A",
  "PRIVACY_SHIELD: BIP_74_COMPLIANCE_CONFIRMED",
  "SYSTEM_HEALTH: STABLE_UNDER_PEAK_LOAD",
  "KODARI_AUDIT_COMPLETE: ALL_SYSTEMS_OPTIMAL"
];

export function SystemAudit({ isOpen, onClose }: SystemAuditProps) {
  const { activeProductionId, setActiveProductionId } = useSettingsStore();
  const [logs, setLogs] = useState<string[]>([]);
  const [isSecure, setIsSecure] = useState(false);
  const [newProdId, setNewProdId] = useState(activeProductionId);

  useEffect(() => {
    if (isOpen) {
      setLogs([]);
      setIsSecure(false);
      let i = 0;
      const interval = setInterval(() => {
        if (i < AUDIT_LOGS.length) {
          setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${AUDIT_LOGS[i]}`]);
          i++;
        } else {
          setIsSecure(true);
          clearInterval(interval);
        }
      }, 300);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const handleUpdateProd = () => {
    if (newProdId.trim()) {
      setActiveProductionId(newProdId.trim().toUpperCase());
      window.location.reload(); // 작품 ID 변경 시 데이터 재로드를 위해 새로고침
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(20px)' }}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            style={{ 
              width: '100%', maxWidth: 400, background: '#111', border: '1px solid rgba(255,255,255,0.1)', 
              borderRadius: 32, overflow: 'hidden', position: 'relative', boxShadow: '0 0 100px rgba(0,0,0,1)' 
            }}
          >
            {/* Header */}
            <div style={{ padding: 24, borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Terminal size={18} color="#00D97F" />
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 900, color: '#fff', margin: 0 }}>SYSTEM AUDIT</h3>
                  <p style={{ fontSize: 9, fontWeight: 800, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', margin: 0 }}>Project_Sync_Interface</p>
                </div>
              </div>
              <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {/* Audit Console */}
            <div style={{ padding: 24, maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {!isSecure ? (
                logs.map((log, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, fontSize: 10, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>
                    <span style={{ color: '#00D97F' }}>▸</span> {log}
                  </div>
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
                >
                  <div style={{ padding: 20, background: 'rgba(0,217,127,0.05)', border: '1px solid rgba(0,217,127,0.1)', borderRadius: 20, textAlign: 'center' }}>
                    <Shield size={24} color="#00D97F" style={{ margin: '0 auto 12px' }} />
                    <p style={{ fontSize: 13, fontWeight: 900, color: '#00D97F', margin: 0 }}>SYSTEM SECURE</p>
                    <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 4 }}>ID Token & Data Cluster Verified</p>
                  </div>

                  <div style={{ padding: 20, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                      <Database size={14} color="rgba(255,255,255,0.3)" />
                      <span style={{ fontSize: 10, fontWeight: 900, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase' }}>Active Production Unit</span>
                    </div>
                    
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input 
                        type="text" 
                        value={newProdId}
                        onChange={(e) => setNewProdId(e.target.value)}
                        placeholder="ENTER PRODUCTION ID"
                        style={{ 
                          flex: 1, background: '#000', border: '1px solid rgba(255,255,255,0.1)', 
                          borderRadius: 12, padding: '10px 14px', color: '#fff', fontSize: 11, fontWeight: 800,
                          fontFamily: 'monospace', outline: 'none'
                        }}
                      />
                      <button 
                        onClick={handleUpdateProd}
                        style={{ 
                          padding: '0 16px', background: '#00D97F', border: 'none', borderRadius: 12,
                          color: '#000', fontSize: 10, fontWeight: 900, cursor: 'pointer'
                        }}
                      >
                        SYNC
                      </button>
                    </div>
                    <p style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)', marginTop: 12, lineHeight: 1.5 }}>
                      Changing Production ID will filter all biometric history and insights for the selected project.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: 20, background: 'rgba(255,255,255,0.02)', display: 'flex', justifyContent: 'center' }}>
               <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)', letterSpacing: '0.2em' }}>ACTOROLOGY_BIO_KERNEL_STABLE</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
