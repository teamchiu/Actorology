import { Copy, Printer, X } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

interface ReportExportPreviewProps {
  onClose: () => void;
  productionId: string;
  period: 'daily' | 'weekly';
  checkins: ProductionCheckinSummary[];
}

export interface SafeReportExport {
  projectLabel: string;
  reportingPeriod: 'daily' | 'weekly';
  submissionCount: number;
  responseCompletionCount: number;
  generatedAt: string;
}

const requiredAnswerKeys = ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'focusArea', 'sceneDemand'] as const;

export function buildSafeReportExport(
  projectLabel: string,
  reportingPeriod: 'daily' | 'weekly',
  checkins: ProductionCheckinSummary[],
  generatedAt = new Date().toISOString(),
): SafeReportExport {
  const submitted = checkins.filter((item) => item.date !== 'MISSING');
  return {
    projectLabel,
    reportingPeriod,
    submissionCount: submitted.length,
    responseCompletionCount: submitted.filter((item) => requiredAnswerKeys.every((key) => {
      const value = item.answers[key];
      return value !== undefined && value !== null && value !== '';
    })).length,
    generatedAt,
  };
}

export function ReportExportPreview({ onClose, productionId, period, checkins }: ReportExportPreviewProps) {
  const safeExport = buildSafeReportExport(productionId, period, checkins);
  const copy = () => void navigator.clipboard.writeText(JSON.stringify(safeExport, null, 2));

  return (
    <div className="report-export-overlay" role="dialog" aria-modal="true" aria-label="안전한 제출 현황 내보내기" data-legacy-export-disabled={!GOVERNANCE_FLAGS.includeLegacyMetricsInExport}>
      <div className="report-export-actionbar report-no-print">
        <button type="button" onClick={onClose}><X size={16} /> 닫기</button>
        <button type="button" onClick={copy}><Copy size={16} /> 복사</button>
        <button type="button" onClick={() => window.print()} className="primary"><Printer size={16} /> 인쇄</button>
      </div>
      <div className="report-export-container">
        <div className="report-export-canvas">
          <header className="report-export-header"><div><span>INTERNAL</span><h1>TEAM CHIU 제출 현황</h1><p>Legacy questionnaire v1</p></div></header>
          <section className="report-export-section">
            <h2>허용된 집계 필드</h2>
            <dl>
              <div><dt>작품</dt><dd>{safeExport.projectLabel}</dd></div>
              <div><dt>보고 기간</dt><dd>{safeExport.reportingPeriod}</dd></div>
              <div><dt>제출 수</dt><dd>{safeExport.submissionCount}</dd></div>
              <div><dt>필수 응답 완료 수</dt><dd>{safeExport.responseCompletionCount}</dd></div>
              <div><dt>생성 시각</dt><dd>{safeExport.generatedAt}</dd></div>
            </dl>
          </section>
          <footer>개인 식별자, 직접 응답, 계산 점수, 등급은 포함하지 않습니다.</footer>
        </div>
      </div>
    </div>
  );
}
