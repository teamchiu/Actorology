import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import TodayDashboard from '../../components/dashboard/TodayDashboard';
import { getTodayMetricsCache, getTodayStr } from '../../utils/storage';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { DayMetrics } from '../../utils/scienceEngine';

export default function RitualFlow() {
  const { user } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const [loading, setLoading] = useState(true);
  const [todayData, setTodayData] = useState<DayMetrics | null>(null);
  const [history, setHistory] = useState<DayMetrics[]>([]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('[RitualFlow] Data sync timed out, showing fallback.');
        setLoading(false);
      }
    }, 5000);

    async function initData() {
      if (!user) return;
      try {
        const todayStr = getTodayStr();
        const cachedToday = getTodayMetricsCache<DayMetrics>(activeProductionId);
        if (cachedToday) {
          setTodayData(cachedToday);
        }
        const cloudToday = await firebaseService.getTodayCheckin(user.uid, todayStr);
        
        if (cloudToday && cloudToday.productionId === activeProductionId) {
          setTodayData(cloudToday.metrics);
        }
        const recent = await firebaseService.getRecentCheckins(user.uid, activeProductionId, 14);
        setHistory(recent);
      } catch (err) {
        console.error('[RitualFlow] Init failed:', err);
      } finally {
        setLoading(false);
        clearTimeout(timeout);
      }
    }

    initData();
    return () => clearTimeout(timeout);
  }, [user, activeProductionId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
        <motion.div
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ fontSize: 10, fontWeight: 900, color: 'rgba(191,90,242,0.8)', letterSpacing: '0.4em' }}
        >
          SYNCING_BIOMETRICS...
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#050505' }}>
      <TodayDashboard today={todayData} history={history} />
    </div>
  );
}
