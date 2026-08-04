import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { ProductionCheckinSummary } from '../../types';
import { Activity } from 'lucide-react';

interface Props {
  checkins: ProductionCheckinSummary[];
  period: 'daily' | 'weekly';
}

export function ReadinessTrendChart({ checkins, period }: Props) {
  const data = useMemo(() => {
    const groups = new Map<string, ProductionCheckinSummary[]>();
    checkins.filter((item) => item.date !== 'MISSING').forEach((item) => {
      const items = groups.get(item.date) ?? [];
      items.push(item);
      groups.set(item.date, items);
    });

    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, items]) => ({
        date: new Date(`${date}T00:00:00`).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }),
        readiness: Math.round(items.reduce((sum, item) => sum + item.metrics.readiness, 0) / items.length),
        fatigue: Math.round(items.reduce((sum, item) => sum + item.metrics.burden.fatigue, 0) / items.length),
        recovery: Math.round(items.reduce((sum, item) => sum + item.metrics.subscores.sleepRecovery, 0) / items.length),
        count: items.length,
      }));
  }, [checkins]);

  return (
    <div className="premium-glass-card mb-6" style={{ padding: '24px 24px 16px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <Activity size={18} color="var(--c-peak)" />
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 900, margin: 0, color: 'var(--t-primary)' }}>실제 체크인 평균</h2>
          <p style={{ margin: '5px 0 0', color: 'var(--t-muted)', fontSize: 11, lineHeight: 1.5 }}>
            {period === 'daily' ? '오늘 제출된 체크인만 집계합니다.' : '최근 7일 내 배우별 최신 체크인만 집계합니다.'} 합성 데이터는 사용하지 않습니다.
          </p>
        </div>
      </div>
      <div style={{ height: 320, minWidth: 0, marginTop: 24, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={320} initialDimension={{ width: 800, height: 320 }}>
          <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorReadiness" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--c-peak)" stopOpacity={0.6}/>
                <stop offset="95%" stopColor="var(--c-peak)" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorFatigue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--sig-red)" stopOpacity={0.6}/>
                <stop offset="95%" stopColor="var(--sig-red)" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'var(--t-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }} 
              dy={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'var(--t-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }} 
            />
            <Tooltip 
              contentStyle={{ backgroundColor: 'var(--s-void)', borderColor: 'var(--b-subtle)', borderRadius: '12px', color: '#fff', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
              itemStyle={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 800 }}
              labelStyle={{ color: 'var(--t-muted)', marginBottom: '4px', fontSize: '12px' }}
            />
            <Area 
              type="monotone" 
              dataKey="readiness" 
              name="준비도"
              stroke="var(--c-peak)" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorReadiness)" 
              activeDot={{ r: 6, stroke: 'var(--c-peak)', strokeWidth: 2, fill: 'var(--bg-core)' }}
            />
            <Area 
              type="monotone" 
              dataKey="fatigue" 
              name="피로"
              stroke="var(--sig-red)" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorFatigue)" 
              activeDot={{ r: 6, stroke: 'var(--sig-red)', strokeWidth: 2, fill: 'var(--bg-core)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
