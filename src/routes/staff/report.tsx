import { useState } from 'react';
import { CalendarDays, FileText } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { ReportExportPreview } from '../../components/report/ReportExportPreview';
import { GOVERNANCE_FLAGS } from '../../constants/governance';
import { useSubmissionStatus } from '../../features/records/useScopedRecords';

type ReportPeriod = 'daily' | 'weekly';

export default function StaffReportPage() {
  const productionId = useSettingsStore(state => state.activeProductionId);
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const result = useSubmissionStatus(productionId, period === 'daily' ? 1 : 7);
  const status = result.state === 'success' ? result.data : undefined;
  const [exportStatus, setExportStatus] = useState<typeof status>();
  const submitted = status?.actors.filter(actor => actor.submittedDates.length > 0).length;

  return (
    <main className="report-screen chiu-screen with-top-nav command-canvas" data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="chiu-page" style={{ maxWidth: 840, margin: '0 auto', padding: '24px 20px 100px' }}>
        <header className="actor-home-header">
          <h1>{productionId || '제출 현황 리포트'}</h1>
          <button type="button" disabled={!status} onClick={() => setExportStatus(status)}>
            <FileText size={16} /> 집계 내보내기
          </button>
        </header>
        <div role="group" aria-label="보고 기간">
          <button type="button" aria-pressed={period === 'daily'} onClick={() => setPeriod('daily')}>오늘 현황</button>
          <button type="button" aria-pressed={period === 'weekly'} onClick={() => setPeriod('weekly')}>최근 7일</button>
        </div>
        {result.state === 'loading' ? <div className="skeleton" style={{ height: 200 }} /> : !status ?
          <p role="alert">운영용 제출 현황을 불러오지 못했습니다.</p> :
          <section className="premium-glass-card" style={{ padding: 24, marginTop: 16 }}>
            <h2><CalendarDays size={16} /> 제출 현황 집계</h2>
            <p><time dateTime={status.start}>{status.start}</time> ~ <time dateTime={status.end}>{status.end}</time> KST</p>
            <dl>
              <div><dt>등록 배우</dt><dd>{status.actors.length}명</dd></div>
              <div><dt>기간 내 제출 배우</dt><dd>{submitted}명</dd></div>
            </dl>
          </section>}
      </div>
      {status && exportStatus === status && <ReportExportPreview onClose={() => setExportStatus(undefined)} status={status} />}
    </main>
  );
}
