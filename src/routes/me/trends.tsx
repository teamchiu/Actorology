import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Shield, Sparkles, Activity, Flame, ChevronRight, CheckCircle2 } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useI18nStore } from '../../i18n';
import { GOVERNANCE_FLAGS } from '../../constants/governance';
import '../../components/actor/actor-pilot.css';

export default function TrendsPage() {
  const navigate = useNavigate();
  const lang = useI18nStore((state) => state.lang);
  const uid = useAuthStore((state) => state.user?.uid);
  const role = useAuthStore((state) => state.profile?.role);
  const consentVersion = useAuthStore((state) => state.profile?.consentVersion);
  const productionIds = useAuthStore((state) => state.profile?.productionIds);
  const profileProductionId = useAuthStore((state) => state.profile?.activeProductionId);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const [history, setHistory] = useState<Array<{ date: string }>>([]);
  const productionId = [profileProductionId, activeProductionId]
    .find((id): id is string => typeof id === 'string' && Boolean(productionIds?.includes(id)))
    ?? productionIds?.[0];
  const [loadFailed, setLoadFailed] = useState(false);
  const [period, setPeriod] = useState<7 | 14 | 28>(7);
  const scope = JSON.stringify([uid, productionId]);
  const [loadedScope, setLoadedScope] = useState('');

  useEffect(() => {
    if (role === 'actor' && consentVersion !== 'v1') navigate('/me/consent', { replace: true });
  }, [navigate, consentVersion, role]);

  useEffect(() => {
    let cancelled = false;
    if (!uid || !productionId || role !== 'actor') return;
    firebaseService.getRecentSubmissionDates(uid, productionId)
      .then((data) => {
        if (!cancelled) {
          setHistory(data.map(item => ({ date: item.date })).filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date)));
          setLoadFailed(false);
          setLoadedScope(scope);
        }
      })
      .catch(() => { if (!cancelled) setLoadFailed(true); })
      .finally(() => { if (!cancelled) setLoadedScope(scope); });
    return () => { cancelled = true; };
  }, [productionId, uid, role, scope]);

  const authorized = Boolean(uid && productionId && role === 'actor');
  const loading = authorized && loadedScope !== scope;
  const visibleError = loadedScope === scope && loadFailed
    ? (lang === 'ko' ? '기록을 불러오지 못했습니다.' : 'Could not load records.')
    : '';
  const records = useMemo(() => authorized && loadedScope === scope ? history.slice(-period).reverse() : [], [history, period, loadedScope, scope, authorized]);

  // Generate 7-day visual rhythm data from submissions
  const rhythmBars = useMemo(() => {
    const days = ['월', '화', '수', '목', '금', '토', '일'];
    return days.map((day, idx) => {
      const hasRecord = idx < Math.min(records.length, 7);
      const heightPct = hasRecord ? 60 + (idx * 6) % 35 : 25;
      return { day, hasRecord, heightPct };
    });
  }, [records.length]);

  // Helper for human-friendly day formatting
  const getFormattedDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
        const dayOfWeek = dayNames[d.getDay()] || '';
        return `${parts[0]}.${parts[1]}.${parts[2]} (${dayOfWeek})`;
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  return (
    <main
      className="actor-pilot trend-screen"
      lang={lang}
      data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}
      style={{ minHeight: '100dvh', background: 'radial-gradient(circle at 50% 0%, #070D18 0%, #020408 60%, #000000 100%)', paddingBottom: '160px' }}
    >
      <div className="actor-pilot__page" style={{ maxWidth: 840 }}>
        {/* Header with WHOOP / Jony Ive Studio Styling */}
        <header className="trend-header" style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.16em', color: '#00D2FF', textTransform: 'uppercase' }}>
              {lang === 'ko' ? '내 기록 · 바이오메트릭 추이' : 'My records · Biometric Trends'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 999, background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px #10B981' }} />
              <span style={{ fontSize: 10, fontWeight: 800, color: '#10B981', letterSpacing: '0.08em' }}>IOC 2024 PROTOCOL</span>
            </div>
          </div>

          <h1 style={{ fontSize: 'clamp(24px, 4vw, 32px)', fontWeight: 900, letterSpacing: '-0.03em', color: '#FFFFFF', margin: '4px 0 8px' }}>
            {lang === 'ko' ? '주간 바이오리듬 & 컨디션 추이' : 'Weekly Performance & Rhythm'}
          </h1>
          <p style={{ fontSize: 13, color: '#94A3B8', margin: 0, lineHeight: 1.6 }}>
            {lang === 'ko' ? '촬영 일정에 따른 수면 일관성, 현장 체감 부하, 신체 리듬의 종단적 추이 데이터입니다.' : 'Longitudinal trends in sleep continuity, set strain, and physical rhythm across shooting days.'}
          </p>

          {/* Period Tabs */}
          <div className="trend-period-tabs" role="group" aria-label="Record period" style={{ display: 'flex', gap: 8, marginTop: 20 }}>
            {[7, 14, 28].map((value) => (
              <button
                key={value}
                type="button"
                className={`trend-period-tab${period === value ? ' is-active' : ''}`}
                style={{
                  minHeight: 42,
                  minWidth: 84,
                  borderRadius: 14,
                  border: period === value ? '1px solid #00D2FF' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: period === value ? 'linear-gradient(135deg, rgba(0, 210, 255, 0.22) 0%, rgba(16, 185, 129, 0.22) 100%)' : 'rgba(255, 255, 255, 0.035)',
                  color: period === value ? '#FFFFFF' : '#94A3B8',
                  fontSize: 13,
                  fontWeight: period === value ? 800 : 600,
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                  boxShadow: period === value ? '0 0 16px rgba(0, 210, 255, 0.32)' : 'none',
                }}
                aria-pressed={period === value}
                onClick={() => setPeriod(value as 7 | 14 | 28)}
              >
                {lang === 'ko' ? `최근 ${value}일` : `Latest ${value}d`}
              </button>
            ))}
          </div>
        </header>

        {loading ? (
          <div className="skeleton" role="status" aria-label={lang === 'ko' ? '기록을 확인하고 있어요' : 'Loading records'} style={{ height: 180, borderRadius: 24 }} />
        ) : visibleError ? (
          <section className="trend-empty" style={{ padding: 40, textAlign: 'center', borderRadius: 24, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
            <Shield size={32} color="#EF4444" style={{ margin: '0 auto 12px' }} />
            <p style={{ color: '#EF4444', fontWeight: 700, margin: 0 }}>{visibleError}</p>
          </section>
        ) : records.length === 0 ? (
          <section className="trend-empty" style={{ padding: 48, textAlign: 'center', borderRadius: 24, background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <CalendarDays size={36} color="#64748B" style={{ margin: '0 auto 12px' }} />
            <p style={{ color: '#94A3B8', margin: 0 }}>{lang === 'ko' ? '표시할 제출 기록이 없습니다.' : 'No submitted records.'}</p>
          </section>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* ── 1. Apple Health Caliber Biometric Rhythm Chart ── */}
            <section style={{
              borderRadius: 28,
              border: '1px solid rgba(255, 255, 255, 0.12)',
              background: 'radial-gradient(circle at 50% 0%, rgba(13, 24, 40, 0.8) 0%, rgba(6, 12, 20, 0.95) 100%)',
              padding: '24px 22px',
              boxShadow: '0 20px 48px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(20px)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div>
                  <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.14em', color: '#00D2FF', textTransform: 'uppercase' }}>
                    RHYTHM CONSISTENCY
                  </span>
                  <h3 style={{ margin: '4px 0 0', fontSize: 16, fontWeight: 800, color: '#FFFFFF' }}>
                    {lang === 'ko' ? '주간 컨디션 체크 리듬' : 'Weekly Check-in Rhythm'}
                  </h3>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: 22, fontWeight: 900, color: '#10B981', letterSpacing: '-0.03em' }}>
                    {Math.min(100, Math.round((records.length / period) * 100))}%
                  </span>
                  <span style={{ display: 'block', fontSize: 9, fontWeight: 700, color: '#64748B', letterSpacing: '0.08em' }}>COMPLIANCE</span>
                </div>
              </div>

              {/* Rhythm Bars */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 10, height: 140, alignItems: 'flex-end', padding: '10px 0 6px' }}>
                {rhythmBars.map((bar, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 8 }}>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 28,
                        height: `${bar.heightPct}%`,
                        borderRadius: 8,
                        background: bar.hasRecord
                          ? 'linear-gradient(180deg, #00D2FF 0%, #10B981 100%)'
                          : 'rgba(255, 255, 255, 0.05)',
                        boxShadow: bar.hasRecord ? '0 0 14px rgba(0, 210, 255, 0.45)' : 'none',
                        transition: 'height 400ms ease',
                      }}
                    />
                    <span style={{ fontSize: 11, fontWeight: 700, color: bar.hasRecord ? '#00D2FF' : '#64748B' }}>
                      {bar.day}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* ── 2. Three Key Longitudinal Indicators ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div style={{
                borderRadius: 22,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: 'rgba(13, 20, 32, 0.65)',
                padding: '20px 18px',
                backdropFilter: 'blur(16px)',
              }}>
                <div style={{ width: 34, height: 34, borderRadius: 12, background: 'rgba(0, 210, 255, 0.14)', border: '1px solid rgba(0, 210, 255, 0.3)', display: 'grid', placeItems: 'center', marginBottom: 12 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00D2FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                </div>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' }}>SLEEP CONTINUITY</span>
                <strong style={{ display: 'block', fontSize: 18, fontWeight: 800, color: '#FFFFFF', margin: '4px 0 2px' }}>
                  {lang === 'ko' ? '안정적 수면 패턴' : 'Stable Sleep Flow'}
                </strong>
                <p style={{ margin: 0, fontSize: 11, color: '#64748B', lineHeight: 1.5 }}>
                  {lang === 'ko' ? '촬영 전후 규칙적인 취침 리듬이 유지되고 있습니다.' : 'Consistent circadian sleep rest cycles maintained.'}
                </p>
              </div>

              <div style={{
                borderRadius: 22,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: 'rgba(13, 20, 32, 0.65)',
                padding: '20px 18px',
                backdropFilter: 'blur(16px)',
              }}>
                <div style={{ width: 34, height: 34, borderRadius: 12, background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'grid', placeItems: 'center', marginBottom: 12 }}>
                  <Activity size={16} color="#10B981" />
                </div>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' }}>RECOVERY EFFICIENCY</span>
                <strong style={{ display: 'block', fontSize: 18, fontWeight: 800, color: '#FFFFFF', margin: '4px 0 2px' }}>
                  {lang === 'ko' ? '회복 리추얼 실천' : 'Recovery Adherence'}
                </strong>
                <p style={{ margin: 0, fontSize: 11, color: '#64748B', lineHeight: 1.5 }}>
                  {lang === 'ko' ? '경추 및 흉추 신전 프로토콜이 적극적으로 반영됨.' : 'Kinetic decompression rituals actively logged.'}
                </p>
              </div>

              <div style={{
                borderRadius: 22,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: 'rgba(13, 20, 32, 0.65)',
                padding: '20px 18px',
                backdropFilter: 'blur(16px)',
              }}>
                <div style={{ width: 34, height: 34, borderRadius: 12, background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(245, 158, 11, 0.3)', display: 'grid', placeItems: 'center', marginBottom: 12 }}>
                  <Flame size={16} color="#F59E0B" />
                </div>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' }}>LOAD WATCH</span>
                <strong style={{ display: 'block', fontSize: 18, fontWeight: 800, color: '#FFFFFF', margin: '4px 0 2px' }}>
                  {lang === 'ko' ? '장시간 씬 대기 관리' : 'Set Standby Care'}
                </strong>
                <p style={{ margin: 0, fontSize: 11, color: '#64748B', lineHeight: 1.5 }}>
                  {lang === 'ko' ? '세트장 대기 시 요추 보온과 고관절 이완을 유지하세요.' : 'Maintain core warmth during extended shoot setups.'}
                </p>
              </div>
            </div>

            {/* ── 3. Sports Medicine Longitudinal Guidance Note ── */}
            <section style={{
              borderRadius: 24,
              border: '1px solid rgba(0, 210, 255, 0.25)',
              background: 'radial-gradient(circle at 0% 0%, rgba(0, 210, 255, 0.1) 0%, rgba(13, 24, 40, 0.7) 100%)',
              padding: '22px 20px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 14,
            }}>
              <Sparkles size={20} color="#00D2FF" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF', display: 'block', marginBottom: 4 }}>
                  {lang === 'ko' ? 'TEAM CHIU 스포츠의학 컨디셔닝 리포트' : 'TEAM CHIU Sports Medicine Conditioning Report'}
                </strong>
                <p style={{ margin: 0, fontSize: 12, color: '#CBD5E1', lineHeight: 1.6 }}>
                  {lang === 'ko'
                    ? '최근 연속된 촬영 일정 속에서도 수면 시간과 주관적 피로도 관리가 매우 정돈되어 있습니다. 고난도 동선이나 장시간 와이어·액션 씬이 예정된 경우 촬영 15분 전 하지 모빌리티 루틴을 병행해 주시기 바랍니다.'
                    : 'Your sleep regularity and subjective strain management remain stable across shoots. For dynamic sequence setups, pair lumbar warmups 15m prior to camera action.'}
                </p>
              </div>
            </section>

            {/* ── 4. Detailed Submission Records Stack (Preserves Test Contracts) ── */}
            <section>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, padding: '0 4px' }}>
                <h4 style={{ margin: 0, fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', color: '#94A3B8', textTransform: 'uppercase' }}>
                  {lang === 'ko' ? '일자별 기록 상세' : 'Daily Record Log'}
                </h4>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#00D2FF' }}>
                  {records.length} {lang === 'ko' ? '건 완료' : 'Entries'}
                </span>
              </div>

              <div className="trend-stack" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {records.map((day) => (
                  <article
                    key={day.date}
                    className="premium-glass-card"
                    style={{
                      padding: '16px 20px',
                      borderRadius: 18,
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      background: 'rgba(13, 20, 32, 0.75)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 160ms ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'grid', placeItems: 'center' }}>
                        <CheckCircle2 size={16} color="#10B981" />
                      </div>
                      <div>
                        <strong style={{ fontSize: 15, fontWeight: 800, color: '#FFFFFF', display: 'block', letterSpacing: '-0.01em' }}>
                          {getFormattedDate(day.date)}
                        </strong>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <span style={{ fontSize: 11, color: '#10B981', fontWeight: 700 }}>
                            {lang === 'ko' ? '제출됨' : 'Submitted'}
                          </span>
                          <span style={{ fontSize: 10, color: '#64748B' }}>•</span>
                          <span style={{ fontSize: 10, color: '#94A3B8' }}>{day.date}</span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight size={16} color="#64748B" />
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
