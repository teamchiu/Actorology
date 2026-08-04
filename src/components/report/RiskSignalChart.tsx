import { useMemo } from 'react';
import { AlertCircle } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';
import { hasDiscomfortReport } from './discomfortReport';

interface Props {
  checkins: ProductionCheckinSummary[];
}

function toneInfo(value: number, total: number) {
  if (value === 0) return { color: 'var(--t-muted)', bg: 'var(--s-raised)', shadow: 'none' };
  const isHigh = value >= Math.max(2, Math.ceil(total * 0.35));
  const color = isHigh ? 'var(--sig-red)' : 'var(--c-watch)';
  const bg = isHigh ? 'linear-gradient(90deg, #FF6B81, #FF3B5C)' : 'linear-gradient(90deg, #FFD93D, #F5A623)';
  const shadow = isHigh ? '0 0 8px rgba(255, 59, 92, 0.5)' : '0 0 8px rgba(245, 166, 35, 0.4)';
  return { color, bg, shadow };
}

export function RiskSignalChart({ checkins }: Props) {
  const { signals, total } = useMemo(() => {
    const valid = checkins.filter((item) => item.date !== 'MISSING');
    let fatigueSpikes = 0;
    let tensionSpikes = 0;
    let recoveryDrops = 0;
    let energyDrops = 0;
    let painReports = 0;

    valid.forEach((item) => {
      if (item.metrics.burden.fatigue >= 65) fatigueSpikes += 1;
      if (item.metrics.burden.mental >= 65) tensionSpikes += 1;
      if (item.metrics.subscores.sleepRecovery <= 45) recoveryDrops += 1;
      if (item.metrics.subscores.strainReserve <= 45) energyDrops += 1;
      if (hasDiscomfortReport(item)) painReports += 1;
    });

    const rows = [
      { id: 'pain', label: '💥 불편 부위 보고', value: painReports, helper: '촬영 전 가볍게 확인' },
      { id: 'recovery', label: '📉 회복 저하', value: recoveryDrops, helper: '대기/휴식 배치 참고' },
      { id: 'fatigue', label: '📈 피로 상승', value: fatigueSpikes, helper: '강한 동작 전 확인' },
      { id: 'tension', label: '⚡ 긴장 상승', value: tensionSpikes, helper: '콜타임·대기 환경 참고' },
      { id: 'energy', label: '🔋 에너지 저하', value: energyDrops, helper: '장면 순서 조정 참고' },
    ].sort((a, b) => b.value - a.value);

    return { signals: rows, total: valid.length || 1 };
  }, [checkins]);

  return (
    <section className="premium-glass-card mb-6" style={{ padding: '24px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <AlertCircle size={18} color="var(--c-watch)" />
        <h2 style={{ fontSize: 15, fontWeight: 900, margin: 0, color: 'var(--t-primary)' }}>위험 신호 분포</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {signals.map((signal) => {
          const percent = Math.round((signal.value / total) * 100);
          const info = toneInfo(signal.value, total);
          
          return (
            <article key={signal.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 14, fontWeight: 800, color: 'var(--t-primary)' }}>{signal.label}</strong>
                  <span style={{ fontSize: 11, color: 'var(--t-muted)' }}>{signal.helper}</span>
                </div>
                <strong style={{ fontSize: 16, fontWeight: 900, color: info.color }}>{signal.value}</strong>
              </div>
              <div style={{ height: 6, background: 'var(--s-void)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ 
                  width: `${Math.max(signal.value ? 5 : 0, percent)}%`, 
                  height: '100%', 
                  background: info.bg, 
                  boxShadow: info.shadow,
                  borderRadius: 3,
                  transition: 'width 0.5s ease-out'
                }} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
