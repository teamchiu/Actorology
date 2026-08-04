import { useEffect, useState } from 'react';
import { CalendarDays, FileText } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import type { ProductionCheckinSummary } from '../../types';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { ReportExportPreview } from '../../components/report/ReportExportPreview';

import { ProjectCommandSummary } from '../../components/report/ProjectCommandSummary';
import { ReadinessTrendChart } from '../../components/report/ReadinessTrendChart';
import { RiskSignalChart } from '../../components/report/RiskSignalChart';
import { ActorRiskTable } from '../../components/report/ActorRiskTable';
import { PainAreaFrequency } from '../../components/report/PainAreaFrequency';
import { ProductionGuidanceCard } from '../../components/report/ProductionGuidanceCard';

type ReportPeriod = 'daily' | 'weekly';

export default function StaffReportPage() {
  const { activeProductionId } = useSettingsStore();
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [checkins, setCheckins] = useState<ProductionCheckinSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showExport, setShowExport] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        let data: ProductionCheckinSummary[] = [];
        if (period === 'daily') {
          data = await firebaseService.getProductionLatestCheckins(activeProductionId);
        } else {
          data = await firebaseService.getWeeklyCheckins(activeProductionId);
        }
        if (!cancelled) setCheckins(data);
      } catch (err: unknown) {
        const e = err as Error;
        if (!cancelled) setError(e?.message || 'Failed to load report');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => { cancelled = true; };
  }, [activeProductionId, period]);

  if (loading) {
    return (
      <main className="report-screen chiu-screen with-top-nav command-canvas">
        <div className="chiu-page">
          <div className="skeleton" style={{ height: 44, borderRadius: 8, marginBottom: 14 }} />
          <div className="skeleton" style={{ height: 200, borderRadius: 8 }} />
        </div>
      </main>
    );
  }

  return (
    <main className="report-screen chiu-screen with-top-nav command-canvas">
      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div className="text-center md:text-left">
             <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--c-purple)', letterSpacing: '0.1em' }}>TEAM CHIU REPORT</span>
             <h1 style={{ margin: '4px 0 0', fontSize: 32, fontWeight: 800, color: 'var(--t-primary)' }}>{activeProductionId || 'Production Report'}</h1>
          </div>
          <button 
            type="button" 
            onClick={() => setShowExport(true)}
            style={{
              padding: '10px 20px',
              borderRadius: 30,
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'var(--s-float)',
              color: 'var(--t-primary)',
              fontSize: 14,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
            }}
          >
            <FileText size={16} />
            PDF 내보내기
          </button>
        </div>

        {/* Period Selector */}
        <div className="flex justify-center" style={{ marginBottom: '100px' }}>
          <div className="premium-segmented-control">
            <button 
              type="button" 
              className={`premium-segment-btn ${period === 'daily' ? 'active' : ''}`}
              onClick={() => setPeriod('daily')}
            >
              <FileText size={15} /> 오늘 브리프
            </button>
            <button 
              type="button" 
              className={`premium-segment-btn ${period === 'weekly' ? 'active' : ''}`}
              onClick={() => setPeriod('weekly')}
            >
              <CalendarDays size={15} /> 주간 리포트
            </button>
          </div>
        </div>

        {error && <section className="p-4 bg-[var(--c-reset)] bg-opacity-10 text-[var(--c-reset)] rounded-lg mb-6">{error}</section>}

        {checkins.length === 0 && !error ? (
          <div className="premium-glass-card flex flex-col items-center justify-center p-12">
            <div className="text-[var(--t-muted)] font-mono tracking-widest text-sm uppercase">NO CHECK-IN DATA</div>
            <div className="text-[var(--t-secondary)] text-sm mt-2">아직 표시할 체크인 기록이 없습니다.</div>
          </div>
        ) : (
          <div className="command-grid">
            <ProjectCommandSummary checkins={checkins} />
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-6">
                <ReadinessTrendChart checkins={checkins} period={period} />
                <ActorRiskTable checkins={checkins} />
              </div>
              <div className="lg:col-span-4 space-y-6">
                <RiskSignalChart checkins={checkins} />
                <PainAreaFrequency checkins={checkins} period={period} />
                <ProductionGuidanceCard checkins={checkins} />
              </div>
            </div>
          </div>
        )}

      </div>

      {showExport && (
        <ReportExportPreview
          onClose={() => setShowExport(false)}
          productionId={activeProductionId}
          period={period}
          checkins={checkins}
        />
      )}
    </main>
  );
}
