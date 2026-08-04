import { useMemo } from 'react';
import { Copy, Printer, X } from 'lucide-react';
import type { ProductionCheckinSummary } from '../../types';

interface ReportExportPreviewProps {
  onClose: () => void;
  productionId: string;
  period: 'daily' | 'weekly';
  checkins: ProductionCheckinSummary[];
}

const ko = {
  close: '\ub2eb\uae30',
  copy: '\uc694\uc57d \ubcf5\uc0ac',
  print: 'PDF \uc778\uc1c4',
  copied: '\uc694\uc57d\uc744 \ubcf5\uc0ac\ud588\uc2b5\ub2c8\ub2e4.',
  date: '\ub0a0\uc9dc',
  report: '\ub9ac\ud3ec\ud2b8',
  daily: '\uc624\ub298 \ube0c\ub9ac\ud504',
  weekly: '\uc8fc\uac04 \ub9ac\ud3ec\ud2b8',
  title: 'TEAM CHIU \ud604\uc7a5 \ub9ac\ud3ec\ud2b8',
  summary: '\ud575\uc2ec \uc694\uc57d',
  readiness: '\ud604\uc7a5 \uc900\ube44\ub3c4',
  checkin: '\uccb4\ud06c\uc778 \ud604\ud669',
  risk: '\uc704\ud5d8 \uc2e0\ud638',
  pain: '\ubd88\ud3b8 \ubd80\uc704 \ubcf4\uace0',
  fatigue: '\ud53c\ub85c \uc0c1\uc2b9 \uc2e0\ud638',
  tension: '\uae34\uc7a5 \uc0c1\uc2b9 \uc2e0\ud638',
  recovery: '\ud68c\ubcf5 \uc800\ud558 \uc2e0\ud638',
  response: '\uba85 \uc751\ub2f5',
  onlyTeam: '\uc2b9\uc778\ub41c TEAM CHIU \uc6b4\uc601\uc9c4 \uc804\uc6a9\uc785\ub2c8\ub2e4.',
  noteTitle: '\uc6b4\uc601 \uba54\ubaa8',
  note1: '\uc774 \ub9ac\ud3ec\ud2b8\ub294 \ud604\uc7a5 \uc6b4\uc601\uc744 \uc704\ud55c \uc694\uc57d \uc815\ubcf4\uc785\ub2c8\ub2e4. \uc678\ubd80 \uacf5\uc720\uc6a9 \uc790\ub8cc\uc5d0\ub294 \ubc30\uc6b0 \uac1c\uc778 \uc774\ub984, ID, \uc138\ubd80 \ucf54\uba58\ud2b8\ub97c \ud3ec\ud568\ud558\uc9c0 \uc54a\uc2b5\ub2c8\ub2e4.',
  note2: '\ubc30\uc6b0\ubcc4 \uc138\ubd80 \ud655\uc778\uc740 \uc2b9\uc778\ub41c TEAM CHIU \ub0b4\ubd80 \ud654\uba74\uc5d0\uc11c\ub9cc \uc9c4\ud589\ud574 \uc8fc\uc138\uc694.',
  note3: '\ubc30\uc6b0\uc758 \ucee8\ub514\uc158 \uae30\ub85d\uc740 \ud3c9\uac00\ub098 \uc21c\uc704 \ube44\uad50\uac00 \uc544\ub2c8\ub77c \ucd2c\uc601 \uc911 \ud544\uc694\ud55c \ubc30\ub824\ub97c \ud655\uc778\ud558\uae30 \uc704\ud55c \uc2e0\ud638\ub85c\ub9cc \uc0ac\uc6a9\ud569\ub2c8\ub2e4.',
  footer: '\uc0dd\uc131 · TEAM CHIU OS · \uc2b9\uc778 \uc5c6\uc774 \ubc30\ud3ec\ud558\uc9c0 \ub9c8\uc138\uc694.',
};

export function ReportExportPreview({ onClose, productionId, period, checkins }: ReportExportPreviewProps) {
  const valid = checkins.filter((item) => item.date !== 'MISSING');

  const stats = useMemo(() => {
    let fatigueSpikes = 0;
    let tensionSpikes = 0;
    let recoveryDrops = 0;
    let avgReadiness = 0;
    let painReports = 0;

    valid.forEach((item) => {
      avgReadiness += item.metrics.readiness;
      if (item.answers.fatigue >= 4) fatigueSpikes += 1;
      if (item.answers.mentalTension >= 4) tensionSpikes += 1;
      if (item.metrics.subscores.sleepRecovery <= 40 || item.answers.perceivedRecovery <= 2) recoveryDrops += 1;
      if (item.metrics.burden.pain > 0 || (item.answers.painType && item.answers.painType !== 'none')) painReports += 1;
    });

    if (valid.length > 0) avgReadiness = Math.round(avgReadiness / valid.length);

    return {
      participation: checkins.length ? Math.round((valid.length / checkins.length) * 100) : 0,
      avgReadiness,
      fatigueSpikes,
      tensionSpikes,
      recoveryDrops,
      painReports,
    };
  }, [valid, checkins.length]);

  const reportName = period === 'daily' ? ko.daily : ko.weekly;

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    const textToCopy = `[TEAM CHIU OS: ${productionId}]
${ko.date}: ${new Date().toLocaleDateString()}
${ko.report}: ${reportName}

* ${ko.readiness}: ${stats.avgReadiness}
* ${ko.checkin}: ${stats.participation}% (${valid.length}${ko.response})
* ${ko.fatigue}: ${stats.fatigueSpikes}
* ${ko.tension}: ${stats.tensionSpikes}
* ${ko.recovery}: ${stats.recoveryDrops}
* ${ko.pain}: ${stats.painReports}

${ko.onlyTeam}`;

    navigator.clipboard.writeText(textToCopy).then(() => {
      alert(ko.copied);
    }).catch((err) => {
      console.error('Failed to copy', err);
    });
  };

  return (
    <div className="report-export-overlay" role="dialog" aria-modal="true" aria-label={ko.title}>
      <div className="report-export-actionbar report-no-print">
        <button type="button" onClick={onClose}>
          <X size={16} /> {ko.close}
        </button>
        <button type="button" onClick={handleCopy}>
          <Copy size={16} /> {ko.copy}
        </button>
        <button type="button" onClick={handlePrint} className="primary">
          <Printer size={16} /> {ko.print}
        </button>
      </div>

      <div className="report-export-container">
        <div className="report-export-canvas">
          <header className="report-export-header">
            <div>
              <span>CONFIDENTIAL</span>
              <h1>{ko.title}</h1>
              <p>{reportName}</p>
            </div>
            <div>
              <strong>{productionId}</strong>
              <small>{ko.date}: {new Date().toLocaleDateString()}</small>
            </div>
          </header>

          <section className="report-export-section">
            <h2>{ko.summary}</h2>
            <div className="report-export-metrics">
              <article>
                <span>{ko.readiness}</span>
                <strong>{stats.avgReadiness}</strong>
              </article>
              <article>
                <span>{ko.checkin}</span>
                <strong>{stats.participation}%</strong>
              </article>
              <article>
                <span>{ko.risk}</span>
                <strong>{stats.fatigueSpikes + stats.tensionSpikes + stats.recoveryDrops}</strong>
              </article>
              <article>
                <span>{ko.pain}</span>
                <strong>{stats.painReports}</strong>
              </article>
            </div>
          </section>

          <section className="report-export-section">
            <h2>{ko.noteTitle}</h2>
            <div className="report-export-note">
              <p>{ko.note1}</p>
              <p>{ko.note2}</p>
              <p><em>{ko.note3}</em></p>
            </div>
          </section>

          <footer className="report-export-footer">
            {new Date().toLocaleString()} {ko.footer}
          </footer>
        </div>
      </div>
    </div>
  );
}
