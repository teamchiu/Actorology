import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Users } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import { useStaffProductions, useSubmissionStatus } from '../../features/records/useScopedRecords';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

export default function StaffDashboard() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const setActiveProductionId = useSettingsStore((state) => state.setActiveProductionId);
  const catalog = useStaffProductions();
  const productions = catalog.state === 'success' ? catalog.data : undefined;
  const selected = productions?.find(item => item.id === activeProductionId) ?? productions?.[0];
  const status = useSubmissionStatus(selected?.id ?? '', 1);
  const report = status.state === 'success' ? status.data : undefined;
  const actors = report?.actors ?? [];
  const submittedCount = actors.filter(actor => actor.submittedDates.length > 0).length;
  const [error, setError] = useState('');

  useEffect(() => {
    if (selected && selected.id !== activeProductionId) setActiveProductionId(selected.id);
  }, [selected, activeProductionId, setActiveProductionId]);

  const changeProduction = async (productionId: string) => {
    if (!productionId || productionId === activeProductionId) return;
    const previous = activeProductionId;
    setError('');
    setActiveProductionId(productionId);
    try { await firebaseService.updateActiveProduction(productionId); }
    catch {
      if (useSettingsStore.getState().activeProductionId === productionId) setActiveProductionId(previous);
      setError('작품을 변경하지 못했습니다.');
    }
  };

  return (
    <main className="chiu-screen with-top-nav" data-legacy-ranking-disabled={!GOVERNANCE_FLAGS.useLegacyActorRanking}>
      <div className="chiu-page">
        <header className="actor-home-header">
          <div><h1>제출 현황</h1>{report && <time dateTime={report.operationalDate}>{report.operationalDate} KST</time>}</div>
          <button type="button" className="chiu-icon-btn" aria-label="로그아웃" onClick={() => void logout().then(() => navigate('/'))}><LogOut size={16} /></button>
        </header>
        <section className="premium-glass-card" style={{ padding: 20 }}>
          <label htmlFor="production-select">작품</label>
          <select id="production-select" value={selected?.id ?? ''} onChange={(event) => void changeProduction(event.target.value)}>
            {productions?.map((item) => <option key={item.id} value={item.id}>{item.title || item.id}</option>)}
          </select>
          {report && <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
            <span><Users size={15} /> 전체 {actors.length}</span>
            <span><CalendarDays size={15} /> 제출 {submittedCount}</span>
          </div>}
          <p>점수, 위험 등급, 우선순위 또는 촬영 적합성 판단은 표시하지 않습니다.</p>
        </section>
        {(error || catalog.state === 'error' || status.state === 'error') && <p role="alert">{error || '제출 현황을 불러오지 못했습니다.'}</p>}
        {catalog.state === 'loading' || status.state === 'loading' ? <div className="skeleton" style={{ height: 180, marginTop: 16 }} /> : (
          <section style={{ display: 'grid', gap: 10, marginTop: 16 }} aria-label="배우별 제출 현황">
            {actors.map((item) => (
              <button key={item.actorId} type="button" className="premium-glass-card" style={{ padding: 16, textAlign: 'left' }} onClick={() => navigate(`/staff/actor/${encodeURIComponent(item.actorId)}`)}>
                <strong>{item.label}</strong>
                <span style={{ display: 'block', marginTop: 6 }}>{item.submittedDates.length ? '제출' : '미제출'}</span>
              </button>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
