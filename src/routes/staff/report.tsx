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
    setLoading(true);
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
    <main className="report-screen chiu-screen with-top-nav command-canvas" data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="chiu-page">
        <header className="actor-home-header">
          <div><span>TEAM CHIU · LEGACY QUESTIONNAIRE v1</span><h1>{activeProductionId || '제출 현황 보고서'}</h1></div>
          <button type="button" onClick={() => setShowExport(true)}><FileText size={16} /> 안전 내보내기</button>
        </header>
        <div className="premium-segmented-control" role="group" aria-label="보고 기간">
          <button type="button" aria-pressed={period === 'daily'} onClick={() => setPeriod('daily')}><FileText size={15} /> 오늘</button>
          <button type="button" aria-pressed={period === 'weekly'} onClick={() => setPeriod('weekly')}><CalendarDays size={15} /> 주간</button>
        </div>
        {loading ? <div className="skeleton" style={{ height: 180, marginTop: 20 }} /> : error ? <p role="alert">{error}</p> : (
          <section className="premium-glass-card" style={{ padding: 24, marginTop: 20 }}>
            <h2>제출 집계</h2>
            <dl><div><dt>대상 계정 수</dt><dd>{checkins.length}</dd></div><div><dt>제출 수</dt><dd>{submitted}</dd></div></dl>
            <p>계산 점수, 위험 등급, 개인 순위, 촬영 적합성은 보고하거나 내보내지 않습니다.</p>
          </section>
        )}
      </div>
      {showExport && <ReportExportPreview onClose={() => setShowExport(false)} productionId={activeProductionId} period={period} checkins={checkins} />}
    </main>
  );
}
