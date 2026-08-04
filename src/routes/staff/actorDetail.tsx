import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Shield } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { ProductionCheckinSummary } from '../../types';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

export default function StaffActorDetailPage() {
  const { actorId = '' } = useParams();
  const navigate = useNavigate();
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const [record, setRecord] = useState<ProductionCheckinSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const decodedActorId = decodeURIComponent(actorId);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    firebaseService.getProductionLatestCheckins(activeProductionId)
      .then((items) => { if (!cancelled) setRecord(items.find((item) => item.userId === decodedActorId) || null); })
      .catch(() => { if (!cancelled) setError('배우의 제출 기록을 불러오지 못했습니다.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeProductionId, decodedActorId]);

  return (
    <main className="chiu-screen with-top-nav" data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="chiu-page">
        <header className="actor-home-header">
          <div><span>LEGACY QUESTIONNAIRE · v1</span><h1>{record?.actorName || '배우 제출 기록'}</h1></div>
          <button type="button" className="chiu-icon-btn" aria-label="뒤로" onClick={() => navigate(-1)}><ArrowLeft size={16} /></button>
        </header>
        {loading ? <div className="skeleton" style={{ height: 180 }} /> : error ? <p role="alert">{error}</p> : !record || record.date === 'MISSING' ? (
          <section className="premium-glass-card" style={{ padding: 24 }}><CalendarDays size={24} /><h2>제출 기록 없음</h2></section>
        ) : (
          <section className="premium-glass-card" style={{ padding: 24 }}>
            <h2>{record.date} 직접 응답</h2>
            <p><Shield size={14} /> 계산 점수와 운영 판단은 격리되어 있습니다.</p>
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <div><dt>회복감</dt><dd>{record.answers.perceivedRecovery}</dd></div>
              <div><dt>피로</dt><dd>{record.answers.fatigue}</dd></div>
              <div><dt>긴장</dt><dd>{record.answers.mentalTension}</dd></div>
              <div><dt>에너지</dt><dd>{record.answers.energyLevel}</dd></div>
              <div><dt>확인 부위</dt><dd>{record.answers.customFocusArea || record.answers.focusArea}</dd></div>
              <div><dt>촬영 부하 응답</dt><dd>{record.answers.sceneDemand}</dd></div>
            </dl>
          </section>
        )}
      </div>
    </main>
  );
}
