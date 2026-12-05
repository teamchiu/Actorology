import { Copy, Printer, X } from 'lucide-react';
import type { ProtocolSubmissionStatus } from '../../../shared/protocol/contracts';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

interface ReportExportPreviewProps {
  onClose: () => void;
  status: ProtocolSubmissionStatus;
}

export function ReportExportPreview({ onClose, status }: ReportExportPreviewProps) {
  const safeExport = {
    projectLabel: status.productionId,
    operationalDate: status.operationalDate,
    start: status.start,
    end: status.end,
    submissionCount: status.actors.reduce((count, actor) => count + actor.submittedDates.length, 0),
  };
  const copy = () => void navigator.clipboard.writeText(JSON.stringify(safeExport, null, 2));

  return (
    <div className="report-export-overlay" role="dialog" aria-modal="true" aria-label="제출 현황 내보내기" data-legacy-export-disabled={!GOVERNANCE_FLAGS.includeLegacyMetricsInExport}>
      <div className="report-export-actionbar report-no-print">
        <button type="button" onClick={onClose}><X size={16} /> 닫기</button>
        <button type="button" onClick={copy}><Copy size={16} /> 복사</button>
        <button type="button" onClick={() => window.print()} className="primary"><Printer size={16} /> 인쇄</button>
      </div>
      <div className="report-export-container">
        <div className="report-export-canvas">
          <header className="report-export-header"><div><h1>TEAM CHIU 제출 현황</h1></div></header>
          <section className="report-export-section">
            <dl>
              <div><dt>작품</dt><dd>{safeExport.projectLabel}</dd></div>
              <div><dt>운영일</dt><dd>{safeExport.operationalDate} KST</dd></div>
              <div><dt>보고 기간</dt><dd>{safeExport.start} ~ {safeExport.end}</dd></div>
              <div><dt>제출 건수</dt><dd>{safeExport.submissionCount}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
