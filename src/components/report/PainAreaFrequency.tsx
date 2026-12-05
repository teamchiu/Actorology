import { useMemo } from 'react';
import { MapPin } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';
import { getReportedDiscomfortArea, hasDiscomfortReport } from './discomfortReport';

interface Props {
  checkins: ProductionCheckinSummary[];
  period: 'daily' | 'weekly';
}

export function PainAreaFrequency({ checkins, period }: Props) {
  const { areas, hasUnspecifiedReport } = useMemo(() => {
    const valid = checkins.filter((item) => item.date !== 'MISSING');
    const freqMap: Record<string, number> = {};

    valid.forEach((item) => {
      const area = getReportedDiscomfortArea(item);
      if (area) freqMap[area] = (freqMap[area] || 0) + 1;
    });

    return {
      areas: Object.entries(freqMap)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      hasUnspecifiedReport: valid.some((item) => hasDiscomfortReport(item) && !getReportedDiscomfortArea(item)),
    };
  }, [checkins]);

  const isWeekly = period === 'weekly';
  const title = isWeekly ? '최근 7일 부위 보고 횟수' : '오늘 보고된 불편 부위';
  const countUnit = isWeekly ? '건' : '명';
  const noReportMessage = isWeekly
    ? '최근 7일 동안 보고된 불편 부위가 없습니다.'
    : '오늘 보고된 불편 부위가 없습니다.';

  return (
    <section className="premium-glass-card mb-6" style={{ padding: '24px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <MapPin size={18} color="var(--de-accent)" />
        <h2 style={{ fontSize: 15, fontWeight: 900, margin: 0, color: 'var(--t-primary)' }}>{title}</h2>
      </div>

      {areas.length === 0 ? (
        <div style={{ padding: '20px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 12 }}>
          <span style={{ fontSize: 24, display: 'block', marginBottom: 8 }}>✅</span>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--t-muted)' }}>
            {hasUnspecifiedReport
              ? '불편감 보고는 있으나 구체적인 부위 정보는 없습니다.'
              : noReportMessage}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {areas.map((area) => {
            return (
              <article 
                key={area.name} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  background: 'var(--de-accent-soft)',
                  border: '1px solid var(--de-accent-line)',
                  padding: '8px 16px', 
                  borderRadius: 24 
                }}
              >
                <MapPin size={14} color="var(--de-accent)" aria-hidden="true" />
                <strong style={{ fontSize: 14, fontWeight: 800, color: 'var(--t-primary)' }}>{area.name}</strong>
                <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--de-accent)', marginLeft: 4 }}>{area.count}{countUnit}</span>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
