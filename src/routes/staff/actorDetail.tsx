import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useSubmissionStatus } from '../../features/records/useScopedRecords';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

export default function StaffActorDetailPage() {
  const { actorId } = useParams();
  const navigate = useNavigate();
  const productionId = useSettingsStore(state => state.activeProductionId);
  const result = useSubmissionStatus(productionId, 7);
  const report = result.state === 'success' ? result.data : undefined;
  const actor = report?.actors.find(entry => entry.actorId === actorId);
  return (
    <main className="chiu-screen with-top-nav" data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="chiu-page" style={{ maxWidth: 780, margin: '0 auto', padding: '24px 20px 100px' }}>
        <header className="actor-home-header">
          <h1>{actor?.label ?? '배우 체크인 상세'}</h1>
          <button type="button" className="chiu-icon-btn" aria-label="뒤로" onClick={() => navigate(-1)}><ArrowLeft size={18} /></button>
        </header>
        {result.state === 'loading' && <div className="skeleton" style={{ height: 220 }} />}
        {(result.state === 'error' || result.state === 'idle' || report && !actor) &&
          <p role="alert">배우의 제출 기록을 불러오지 못했습니다.</p>}
        {report && actor && <section className="premium-glass-card" style={{ padding: 20 }}>
          <h2><CalendarDays size={16} /> {report.operationalDate} KST</h2>
          <p>{actor.submittedDates.includes(report.operationalDate) ? '오늘 제출됨' : '오늘 미제출'}</p>
          <h3>최근 7일 제출 기록</h3>
          {actor.submittedDates.length ? <ul>{actor.submittedDates.map(date => <li key={date}><time dateTime={date}>{date}</time></li>)}</ul>
            : <p>기간 내 제출 기록이 없습니다.</p>}
        </section>}
      </div>
    </main>
  );
}
