import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, FileText } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import type { ProductionCheckinSummary } from '../../types';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { ReportExportPreview } from '../../components/report/ReportExportPreview';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

type ReportPeriod = 'daily' | 'weekly';

export default function StaffReportPage() {
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [checkins, setCheckins] = useState<ProductionCheckinSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showExport, setShowExport] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const request = period === 'daily'
      ? firebaseService.getProductionLatestCheckins(activeProductionId)
      : firebaseService.getWeeklyCheckins(activeProductionId);
    request.then((items) => { if (!cancelled) setCheckins(items); })
      .catch(() => { if (!cancelled) setError('보고용 제출 현황을 불러오지 못했습니다.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeProductionId, period]);

  const submitted = useMemo(() => checkins.filter((item) => item.date !== 'MISSING').length, [checkins]);

  return (
    <main className="report-screen chiu-screen with-top-nav command-canvas" data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics} style={{ minHeight: '100vh', background: '#0a0d14' }}>
      <div className="chiu-page" style={{ maxWidth: 840, margin: '0 auto', padding: '24px 20px 100px' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#00d2ff', textTransform: 'uppercase' }}>
              TEAM CHIU · FIELD INTELLIGENCE
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#f5f5f7', marginTop: 4, letterSpacing: '-0.02em' }}>
              {activeProductionId || '제출 현황 보고서'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowExport(true)}
            style={{
              padding: '10px 18px',
              borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(0, 210, 255, 0.2) 0%, rgba(58, 123, 213, 0.2) 100%)',
              border: '1px solid rgba(0, 210, 255, 0.4)',
              color: '#00d2ff',
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 150ms ease',
            }}
          >
            <FileText size={16} /> 안전 내보내기
          </button>
        </header>

        <div
          role="group"
          aria-label="보고 기간"
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: 16,
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            marginBottom: 24,
          }}
        >
          <button
            type="button"
            aria-pressed={period === 'daily'}
            onClick={() => setPeriod('daily')}
            style={{
              padding: '8px 18px',
              borderRadius: 12,
              background: period === 'daily' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
              color: period === 'daily' ? '#ffffff' : '#86868b',
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <FileText size={14} /> 일일 현황
          </button>
          <button
            type="button"
            aria-pressed={period === 'weekly'}
            onClick={() => setPeriod('weekly')}
            style={{
              padding: '8px 18px',
              borderRadius: 12,
              background: period === 'weekly' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
              color: period === 'weekly' ? '#ffffff' : '#86868b',
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <CalendarDays size={14} /> 주간 누적
          </button>
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 200, borderRadius: 24, background: 'rgba(255,255,255,0.03)' }} />
        ) : error ? (
          <div style={{ padding: 20, borderRadius: 20, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5' }} role="alert">
            {error}
          </div>
        ) : (
          <section
            style={{
              padding: 28,
              borderRadius: 26,
              background: 'linear-gradient(180deg, rgba(26, 31, 40, 0.8) 0%, rgba(13, 16, 23, 0.9) 100%)',
              border: '0.5px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
            }}
          >
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f5f5f7', marginBottom: 20 }}>신체 부하 및 모니터링 집계</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              <div style={{ padding: '20px', borderRadius: 20, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                <span style={{ fontSize: 12, color: '#86868b', fontWeight: 600 }}>현장 등록 크루원</span>
                <p style={{ fontSize: 32, fontWeight: 800, color: '#f5f5f7', margin: '8px 0 0' }}>{checkins.length}<span style={{ fontSize: 16, fontWeight: 500, color: '#86868b', marginLeft: 4 }}>명</span></p>
              </div>
              <div style={{ padding: '20px', borderRadius: 20, background: 'rgba(0, 210, 255, 0.04)', border: '1px solid rgba(0, 210, 255, 0.15)' }}>
                <span style={{ fontSize: 12, color: '#00d2ff', fontWeight: 600 }}>체크인 완료</span>
                <p style={{ fontSize: 32, fontWeight: 800, color: '#00d2ff', margin: '8px 0 0' }}>{submitted}<span style={{ fontSize: 16, fontWeight: 500, color: '#86868b', marginLeft: 4 }}>명</span></p>
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#86868b', marginTop: 24, lineHeight: 1.5 }}>
              공식 윤리 가이드라인에 따라 계산 점수, 위험 등급 판정, 개인 순위, 촬영 적합성은 어떠한 형태의 외부 보고서로도 집계하거나 내보내지 않습니다.
            </p>
          </section>
        )}
      </div>
      {showExport && <ReportExportPreview onClose={() => setShowExport(false)} productionId={activeProductionId} period={period} checkins={checkins} />}
    </main>
  );
}
