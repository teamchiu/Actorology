import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Users } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import type { ProductionCheckinSummary, ProductionSummary } from '../../types';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

function actorLabel(item: ProductionCheckinSummary) {
  return item.actorName?.trim() || `Actor ${item.userId.slice(0, 4).toUpperCase()}`;
}

export default function StaffDashboard() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const setActiveProductionId = useSettingsStore((state) => state.setActiveProductionId);
  const [productions, setProductions] = useState<ProductionSummary[]>([]);
  const [checkins, setCheckins] = useState<ProductionCheckinSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    firebaseService.getStaffProductions().then(async (items) => {
      if (cancelled) return;
      setProductions(items);
      if (!items.some((item) => item.id === activeProductionId) && items[0]) {
        await firebaseService.updateActiveProduction(items[0].id);
        if (!cancelled) setActiveProductionId(items[0].id);
      }
    }).catch(() => { if (!cancelled) setError('작품 목록을 불러오지 못했습니다.'); });
    return () => { cancelled = true; };
  }, [activeProductionId, setActiveProductionId]);

  useEffect(() => {
    let cancelled = false;
    if (!activeProductionId) { setLoading(false); return; }
    setLoading(true);
    setError('');
    firebaseService.getProductionLatestCheckins(activeProductionId)
      .then((items) => { if (!cancelled) setCheckins(items); })
      .catch(() => { if (!cancelled) setError('제출 현황을 불러오지 못했습니다.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeProductionId]);

  const submittedCount = useMemo(() => checkins.filter((item) => item.date !== 'MISSING').length, [checkins]);

  const changeProduction = async (productionId: string) => {
    if (!productionId || productionId === activeProductionId) return;
    const previous = activeProductionId;
    setActiveProductionId(productionId);
    try { await firebaseService.updateActiveProduction(productionId); }
    catch { setActiveProductionId(previous); setError('작품을 변경하지 못했습니다.'); }
  };

  return (
    <main className="chiu-screen with-top-nav" data-legacy-ranking-disabled={!GOVERNANCE_FLAGS.useLegacyActorRanking}>
      <div className="chiu-page">
        <header className="actor-home-header">
          <div><span>LEGACY QUESTIONNAIRE · v1</span><h1>제출 현황</h1></div>
          <button type="button" className="chiu-icon-btn" aria-label="로그아웃" onClick={() => void logout().then(() => navigate('/'))}><LogOut size={16} /></button>
        </header>
        <section className="premium-glass-card" style={{ padding: 20 }}>
          <label htmlFor="production-select">작품</label>
          <select id="production-select" value={activeProductionId} onChange={(event) => void changeProduction(event.target.value)}>
            {productions.map((item) => <option key={item.id} value={item.id}>{item.title || item.id}</option>)}
          </select>
          <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
            <span><Users size={15} /> 전체 {checkins.length}</span>
            <span><CalendarDays size={15} /> 제출 {submittedCount}</span>
          </div>
          <p>점수, 위험 등급, 우선순위 또는 촬영 적합성 판단은 표시하지 않습니다.</p>
        </section>
        {error && <p role="alert">{error}</p>}
        {loading ? <div className="skeleton" style={{ height: 180, marginTop: 16 }} /> : (
          <section style={{ display: 'grid', gap: 10, marginTop: 16 }} aria-label="배우별 제출 현황">
            {checkins.map((item) => (
              <button key={item.userId} type="button" className="premium-glass-card" style={{ padding: 16, textAlign: 'left' }} onClick={() => navigate(`/staff/actor/${encodeURIComponent(item.userId)}`)}>
                <strong>{actorLabel(item)}</strong>
                <span style={{ display: 'block', marginTop: 6 }}>{item.dateUnavailable ? '제출일 확인 불가' : item.date === 'MISSING' ? '미제출' : `제출 · ${item.date}`}</span>
                {item.date !== 'MISSING' && <small>v1 · 피로 {item.answers.fatigue} · 긴장 {item.answers.mentalTension} · 에너지 {item.answers.energyLevel}</small>}
              </button>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
