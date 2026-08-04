import { useEffect, useState } from 'react';
import TodayDashboard from '../../components/dashboard/TodayDashboard';
import { getTodayMetricsCache, getTodayStr } from '../../utils/storage';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useI18nStore } from '../../i18n';
import type { DayMetrics } from '../../utils/scienceEngine';

export default function RitualFlow() {
  const { user } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const lang = useI18nStore((state) => state.lang);
  const [loading, setLoading] = useState(true);
  const [todayData, setTodayData] = useState<DayMetrics | null>(null);
  const [history, setHistory] = useState<DayMetrics[]>([]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      console.warn('[RitualFlow] Data sync timed out, showing fallback.');
      setLoading(false);
    }, 5000);

    async function initData() {
      if (!user) return;
      try {
        const todayStr = getTodayStr();
        const cachedToday = getTodayMetricsCache<DayMetrics>({ uid: user.uid, productionId: activeProductionId });
        if (cachedToday) {
          setTodayData(cachedToday);
        }

        const cloudToday = await firebaseService.getTodayCheckin(user.uid, todayStr);
        if (cloudToday && cloudToday.productionId === activeProductionId) {
          setTodayData(cloudToday.metrics);
        }

        const recent = await firebaseService.getRecentCheckins(user.uid, activeProductionId, 28);
        setHistory(recent.filter((day) => Number.isFinite(day.readiness)).sort((a, b) => a.date.localeCompare(b.date)));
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
      <div className="chiu-screen" style={{ display: 'grid', placeItems: 'center' }}>
        <div
          style={{ fontSize: 11, fontWeight: 900, color: 'var(--chiu-red)' }}
        >
          {lang === 'ko' ? '기록을 불러오는 중' : 'Loading records'}
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--chiu-paper)' }}>
      <TodayDashboard today={todayData} history={history} />
    </div>
  );
}
