import { useMemo } from 'react';
import { ShieldAlert, Users } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';
import { CircularScore } from '../ui/CircularScore';

interface Props {
  checkins: ProductionCheckinSummary[];
}

export function ProjectCommandSummary({ checkins }: Props) {
  const stats = useMemo(() => {
    const valid = checkins.filter((item) => item.date !== 'MISSING');
    const total = checkins.length;
    const missing = checkins.filter((item) => item.date === 'MISSING').length;

    let avgReadiness = 0;
    let avgFatigue = 0;
    let avgRecovery = 0;
    let riskActors = 0;
    let painReports = 0;
    let deltaReadiness = 0;

    valid.forEach((item) => {
      avgReadiness += item.metrics.readiness;
      avgFatigue += item.metrics.burden.fatigue;
      avgRecovery += item.metrics.subscores.sleepRecovery;

      if (item.metrics.status === 'Watch' || item.metrics.status === 'Focus' || item.metrics.readiness < 75) riskActors += 1;
      if (item.metrics.burden.pain > 0 || (item.answers.painType && item.answers.painType !== 'none')) painReports += 1;

      if (item.trendSummary) {
        deltaReadiness += Number(item.trendSummary.recoveryDelta || 0);
      }
    });

    if (valid.length > 0) {
      avgReadiness = Math.round(avgReadiness / valid.length);
      avgFatigue = Math.round(avgFatigue / valid.length);
      avgRecovery = Math.round(avgRecovery / valid.length);
      deltaReadiness = Math.round(deltaReadiness / valid.length);
    }

    return {
      validCount: valid.length,
      total,
      missing,
      participation: total ? Math.round((valid.length / total) * 100) : 0,
      avgReadiness,
      avgFatigue,
      avgRecovery,
      riskActors,
      painReports,
      deltaReadiness,
    };
  }, [checkins]);

  // Determine tone based on readiness score
  let readinessTone: 'ready' | 'watch' | 'focus' = 'ready';
  if (stats.avgReadiness < 40) readinessTone = 'focus';
  else if (stats.avgReadiness < 70) readinessTone = 'watch';

  return (
    <section style={{ marginBottom: 32 }}>
      {/* Oura Style Hero Readiness */}
      <div className="premium-glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 20px', marginBottom: 24 }}>
        <h2 style={{ fontSize: 13, fontWeight: 900, color: 'var(--t-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 24 }}>
          오늘 현장 준비도
        </h2>
        
        <CircularScore 
          score={stats.avgReadiness} 
          tone={readinessTone}
          size={240}
          strokeWidth={8}
          label="팀 현장 신호"
          subLabel={stats.deltaReadiness === 0 ? '최근 기준선과 유사' : `${stats.deltaReadiness > 0 ? '+' : ''}${stats.deltaReadiness} 최근 기준선 대비`}
          glow={true}
        />

        <div style={{ display: 'flex', gap: 24, marginTop: 40, width: '100%', maxWidth: 400 }}>
          <div style={{ flex: 1, textAlign: 'center', background: 'rgba(255,255,255,0.03)', padding: '16px 12px', borderRadius: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: 'var(--t-muted)', marginBottom: 8 }}>
              <Users size={14} />
              <span style={{ fontSize: 11, fontWeight: 800 }}>체크인 완료</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--t-primary)' }}>{stats.participation}%</div>
            <div style={{ fontSize: 10, color: 'var(--t-secondary)', marginTop: 4 }}>{stats.validCount} / {stats.total}명</div>
          </div>
          
          <div style={{ flex: 1, textAlign: 'center', background: stats.riskActors > 0 ? 'rgba(255, 59, 92, 0.05)' : 'rgba(255,255,255,0.03)', border: stats.riskActors > 0 ? '1px solid rgba(255, 59, 92, 0.2)' : '1px solid transparent', padding: '16px 12px', borderRadius: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, color: stats.riskActors > 0 ? 'var(--sig-red)' : 'var(--t-muted)', marginBottom: 8 }}>
              <ShieldAlert size={14} />
              <span style={{ fontSize: 11, fontWeight: 800 }}>우선 확인</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: stats.riskActors > 0 ? 'var(--sig-red)' : 'var(--t-primary)' }}>{stats.riskActors}명</div>
            <div style={{ fontSize: 10, color: 'var(--t-secondary)', marginTop: 4 }}>불편 호소 {stats.painReports}건</div>
          </div>
        </div>
      </div>

      {/* WHOOP Style Strain vs Recovery */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="premium-glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--sig-red)', letterSpacing: '0.1em', marginBottom: 4 }}>피로·부하</div>
              <div style={{ fontSize: 14, color: 'var(--t-muted)' }}>팀 평균 피로/부하</div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--t-primary)', lineHeight: 1 }}>{stats.avgFatigue}</div>
          </div>
          <div style={{ height: 8, background: 'var(--s-void)', borderRadius: 4, overflow: 'hidden', position: 'relative' }}>
            <div style={{ 
              position: 'absolute', top: 0, left: 0, bottom: 0, width: `${stats.avgFatigue}%`, 
              background: 'linear-gradient(90deg, #FF6B81, #FF3B5C)', 
              boxShadow: '0 0 10px rgba(255, 59, 92, 0.5)',
              borderRadius: 4
            }} />
          </div>
        </div>

        <div className="premium-glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--c-info)', letterSpacing: '0.1em', marginBottom: 4 }}>회복</div>
              <div style={{ fontSize: 14, color: 'var(--t-muted)' }}>수면 및 신체 회복</div>
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, color: 'var(--t-primary)', lineHeight: 1 }}>{stats.avgRecovery}</div>
          </div>
          <div style={{ height: 8, background: 'var(--s-void)', borderRadius: 4, overflow: 'hidden', position: 'relative' }}>
            <div style={{ 
              position: 'absolute', top: 0, left: 0, bottom: 0, width: `${stats.avgRecovery}%`, 
              background: 'linear-gradient(90deg, #3B82F6, #60A5FA)', 
              boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)',
              borderRadius: 4
            }} />
          </div>
        </div>
      </div>
    </section>
  );
}
