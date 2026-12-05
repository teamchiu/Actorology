import { useMemo } from 'react';
import { Users } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';

interface Props {
  checkins: ProductionCheckinSummary[];
}

const statusPriority: Record<string, number> = { Focus: 3, Watch: 2, OK: 1 };

function statusInfo(status: string) {
  if (status === 'Focus') return { label: '🚨 즉시 확인', action: '촬영 전 컨디션 확인', color: 'var(--sig-red)', bg: 'rgba(255, 59, 92, 0.1)' };
  if (status === 'Watch') return { label: '👀 관찰 요망', action: '대기 중 변화 관찰', color: 'var(--c-watch)', bg: 'rgba(245, 166, 35, 0.1)' };
  return { label: '✅ 안정 상태', action: '일정 유지', color: 'var(--sig-green)', bg: 'rgba(0, 214, 143, 0.1)' };
}

function actorLabel(item: ProductionCheckinSummary, index: number) {
  if (item.actorName?.trim()) return item.actorName.trim();
  const source = item.userId || item.id || `${index + 1}`;
  const tail = source.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
  return `배우 ${tail || index + 1}`;
}

function painLabel(item: ProductionCheckinSummary) {
  if (item.answers.focusArea === '비공개 (미공유)') return '상세 부위 비공개';
  if (!item.answers.focusArea || item.answers.focusArea === 'General') return '상세 부위 보고 없음';
  return `확인 부위: ${item.answers.focusArea}`;
}

function insightText(item: ProductionCheckinSummary) {
  const insight = item.metrics.insight;
  if (typeof insight === 'object') return insight.ko || insight.en || '현장 확인이 필요합니다.';
  return insight || '현장 확인이 필요합니다.';
}

function MiniGauge({ label, value, max, invert }: { label: string; value: number | string; max: number; invert: boolean }) {
  const numValue = typeof value === 'number' ? value : parseFloat(value as string) || 0;
  const percent = Math.min(Math.max((numValue / max) * 100, 0), 100);
  
  // Color logic: if invert=true (like Sleep/Recovery), high is green, low is red.
  // If invert=false (like Fatigue/Tension), high is red, low is green.
  const isBad = invert ? percent < 40 : percent > 60;
  const color = isBad ? 'var(--sig-red)' : 'var(--t-muted)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontWeight: 800, color: 'var(--t-secondary)' }}>
        <span>{label}</span>
        <span style={{ color: color }}>{value}</span>
      </div>
      <div style={{ height: 4, background: 'var(--s-void)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${percent}%`, height: '100%', background: color, borderRadius: 2 }} />
      </div>
    </div>
  );
}

export function ActorRiskTable({ checkins }: Props) {
  const sortedCheckins = useMemo(() => {
    return [...checkins]
      .filter((item) => item.date !== 'MISSING')
      .sort((a, b) => {
        const statusDiff = (statusPriority[b.metrics.status] || 0) - (statusPriority[a.metrics.status] || 0);
        if (statusDiff !== 0) return statusDiff;
        return a.metrics.readiness - b.metrics.readiness;
      });
  }, [checkins]);

  if (sortedCheckins.length === 0) return null;

  return (
    <section className="premium-glass-card mb-6" style={{ padding: '24px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Users size={18} color="var(--c-purple)" />
        <h2 style={{ fontSize: 15, fontWeight: 900, margin: 0, color: 'var(--t-primary)' }}>배우 우선 확인 리스트</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {sortedCheckins.map((item, index) => {
          const info = statusInfo(item.metrics.status);

          return (
            <article key={item.id} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 16, padding: 16, border: `1px solid ${info.bg}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 14, background: info.bg, color: info.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 900 }}>
                    {index + 1}
                  </div>
                  <div>
                    <strong style={{ fontSize: 15, fontWeight: 900, color: 'var(--t-primary)', display: 'block' }}>{actorLabel(item, index)}</strong>
                    <span style={{ fontSize: 12, color: 'var(--t-muted)' }}>{painLabel(item)}</span>
                  </div>
                </div>
              </div>

              {/* Vitals as visual gauges */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
                <MiniGauge label="회복" value={item.metrics.subscores.sleepRecovery} max={100} invert={true} />
                <MiniGauge label="피로" value={item.metrics.burden.fatigue} max={100} invert={false} />
                <MiniGauge label="긴장" value={item.metrics.burden.mental} max={100} invert={false} />
                <MiniGauge label="촬영 부담" value={item.metrics.burden.scene} max={100} invert={false} />
              </div>

              <div style={{ background: 'var(--s-void)', padding: '12px', borderRadius: 8, fontSize: 12, color: 'var(--t-secondary)', lineHeight: 1.5, marginBottom: 12 }}>
                💡 {insightText(item)}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: info.bg, borderRadius: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: info.color }}>{info.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: info.color, opacity: 0.8 }}>{info.action}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
