import { useMemo } from 'react';
import { ListChecks } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';
import { hasDiscomfortReport } from './discomfortReport';

interface Props {
  checkins: ProductionCheckinSummary[];
}

function getGuidanceStyle(tone: string) {
  if (tone === 'alert') return { icon: '🛑', color: 'var(--sig-red)', border: '1px solid rgba(255, 59, 92, 0.4)', bg: 'rgba(255, 59, 92, 0.05)', shadow: '0 0 16px rgba(255, 59, 92, 0.15)' };
  if (tone === 'watch') return { icon: '⚠️', color: 'var(--c-watch)', border: '1px solid rgba(245, 166, 35, 0.4)', bg: 'rgba(245, 166, 35, 0.05)', shadow: '0 0 16px rgba(245, 166, 35, 0.15)' };
  if (tone === 'quiet') return { icon: '👀', color: 'var(--t-muted)', border: '1px solid rgba(255, 255, 255, 0.1)', bg: 'rgba(255, 255, 255, 0.02)', shadow: 'none' };
  return { icon: '👑', color: 'var(--sig-green)', border: '1px solid rgba(0, 214, 143, 0.4)', bg: 'rgba(0, 214, 143, 0.05)', shadow: '0 0 16px rgba(0, 214, 143, 0.15)' };
}

export function ProductionGuidanceCard({ checkins }: Props) {
  const guidance = useMemo(() => {
    const valid = checkins.filter((item) => item.date !== 'MISSING');
    let fatigueSpikes = 0;
    let tensionSpikes = 0;
    let recoveryDrops = 0;
    let painReports = 0;

    valid.forEach((item) => {
      if (item.metrics.burden.fatigue >= 65) fatigueSpikes += 1;
      if (item.metrics.burden.mental >= 65) tensionSpikes += 1;
      if (item.metrics.subscores.sleepRecovery <= 45) recoveryDrops += 1;
      if (hasDiscomfortReport(item)) painReports += 1;
    });

    const threshold = Math.max(1, Math.ceil(valid.length * 0.3));
    const items: Array<{ title: string; detail: string; tone: string }> = [];

    if (painReports > 0) {
      items.push({
        title: 'PRE-SCENE CHECK',
        detail: '불편 부위 보고가 있습니다. 움직임이 큰 장면 전, 관련 부위가 촬영에 지장을 주지 않는지 현장에서 짧게 확인해 주세요.',
        tone: 'alert',
      });
    }

    if (recoveryDrops >= threshold) {
      items.push({
        title: 'RECOVERY WINDOW',
        detail: '회복 저하 신호가 보입니다. 긴 대기 뒤 바로 고강도 장면으로 들어가지 않도록 워밍업과 휴식 간격을 확보해 주세요.',
        tone: 'watch',
      });
    }

    if (fatigueSpikes >= threshold) {
      items.push({
        title: 'LOAD MANAGEMENT',
        detail: '피로 상승 신호가 누적되어 있습니다. 반복 동작, 액션, 긴 테이크는 배우별 상태 확인 후 진행하는 편이 안전합니다.',
        tone: 'watch',
      });
    }

    if (tensionSpikes >= threshold) {
      items.push({
        title: 'SET TEMPO',
        detail: '긴장 상승 신호가 있습니다. 콜타임 변경, 대기 시간, 장면 설명 방식이 컨디션에 영향을 주지 않는지 확인해 주세요.',
        tone: 'quiet',
      });
    }

    if (items.length === 0) {
      items.push({
        title: 'FIELD STATUS',
        detail: '큰 위험 신호는 없습니다. 현재 촬영 강도와 휴식 리듬을 유지하면서 미체크 배우만 별도로 확인해 주세요.',
        tone: 'good',
      });
    }

    return items;
  }, [checkins]);

  return (
    <section className="premium-glass-card mb-6" style={{ padding: '24px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <ListChecks size={18} color="var(--c-purple)" />
        <h2 style={{ fontSize: 15, fontWeight: 900, margin: 0, color: 'var(--t-primary)' }}>제작 참고 가이드</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {guidance.map((item) => {
          const style = getGuidanceStyle(item.tone);
          return (
            <article 
              key={item.title} 
              style={{
                background: style.bg,
                border: style.border,
                boxShadow: style.shadow,
                padding: '20px',
                borderRadius: 16,
                display: 'flex',
                gap: 16,
                alignItems: 'flex-start'
              }}
            >
              <div style={{ fontSize: 24, lineHeight: 1 }}>{style.icon}</div>
              <div>
                <span style={{ fontSize: 13, fontWeight: 900, color: style.color, letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>{item.title}</span>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--t-muted)', lineHeight: 1.6 }}>{item.detail}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
