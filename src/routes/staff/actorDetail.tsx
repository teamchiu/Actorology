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
    firebaseService.getProductionLatestCheckins(activeProductionId)
      .then((items) => { if (!cancelled) setRecord(items.find((item) => item.userId === decodedActorId) || null); })
      .catch(() => { if (!cancelled) setError('배우의 제출 기록을 불러오지 못했습니다.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeProductionId, decodedActorId]);

  return (
    <main className="chiu-screen with-top-nav" data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics} style={{ minHeight: '100vh', background: '#0a0d14' }}>
      <div className="chiu-page" style={{ maxWidth: 780, margin: '0 auto', padding: '24px 20px 100px' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <div>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#00d2ff', textTransform: 'uppercase' }}>
              LEGACY QUESTIONNAIRE · v1 · ATHLETE CARE
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#f5f5f7', marginTop: 4, letterSpacing: '-0.02em' }}>
              {record?.actorName || '배우 체크인 상세'}
            </h1>
          </div>
          <button
            type="button"
            className="chiu-icon-btn"
            aria-label="뒤로"
            onClick={() => navigate(-1)}
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f5f5f7',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={18} />
          </button>
        </header>

        {loading ? (
          <div className="skeleton" style={{ height: 220, borderRadius: 24, background: 'rgba(255,255,255,0.03)' }} />
        ) : error ? (
          <div style={{ padding: 20, borderRadius: 20, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5' }} role="alert">
            {error}
          </div>
        ) : record?.dateUnavailable ? (
          <p role="status">자가 보고의 제출일을 확인할 수 없습니다.</p>
        ) : !record || record.date === 'MISSING' ? (
          <section
            style={{
              padding: 40,
              borderRadius: 24,
              background: 'linear-gradient(180deg, rgba(26, 31, 40, 0.8) 0%, rgba(13, 16, 23, 0.9) 100%)',
              border: '0.5px solid rgba(255, 255, 255, 0.1)',
              textAlign: 'center',
              color: '#86868b',
            }}
          >
            <CalendarDays size={32} style={{ margin: '0 auto 12px', opacity: 0.6 }} />
            <h2 style={{ fontSize: 17, fontWeight: 600, color: '#f5f5f7' }}>당일 제출 기록 없음</h2>
            <p style={{ fontSize: 13, marginTop: 6 }}>아직 오늘의 컨디션 체크인이 등록되지 않았습니다.</p>
          </section>
        ) : (
          <section
            style={{
              padding: 28,
              borderRadius: 26,
              background: 'linear-gradient(180deg, rgba(26, 31, 40, 0.8) 0%, rgba(13, 16, 23, 0.9) 100%)',
              border: '0.5px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
              backdropFilter: 'blur(24px)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <span style={{ fontSize: 12, color: '#86868b', fontWeight: 500 }}>직접 체크인 일자</span>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#f5f5f7', marginTop: 2 }}>{record.date} 자가 보고</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 999, background: 'rgba(0, 210, 255, 0.1)', border: '1px solid rgba(0, 210, 255, 0.2)', color: '#00d2ff', fontSize: 11, fontWeight: 600 }}>
                <Shield size={12} />
                <span>데이터 보호 활성</span>
              </div>
            </div>

            <p style={{ fontSize: 12, color: '#86868b', marginBottom: 24, lineHeight: 1.5 }}>
              엘리트 퍼포먼스 보호 규정에 따라 자가 응답 원문만을 보존하며, 검증되지 않은 단일 점수나 촬영 적합성 판정은 격리되어 제공되지 않습니다.
            </p>

            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
              {[
                { label: '주관적 회복감', val: `${record.answers.perceivedRecovery ?? '-'} / 10` },
                { label: '신경근 피로도', val: `${record.answers.fatigue ?? '-'} / 10` },
                { label: '심리적 긴장도', val: `${record.answers.mentalTension ?? '-'} / 10` },
                { label: '신체 에너지 레벨', val: `${record.answers.energyLevel ?? '-'} / 10` },
                { label: '집중 케어 필요 부위', val: record.answers.customFocusArea || record.answers.focusArea || '특이사항 없음' },
                { label: '예정된 신체적 부하', val: record.answers.sceneDemand ? `${record.answers.sceneDemand} / 10` : '미기재' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '16px 18px',
                    borderRadius: 18,
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                  }}
                >
                  <dt style={{ fontSize: 11, color: '#86868b', fontWeight: 600, letterSpacing: '0.02em', marginBottom: 6 }}>{item.label}</dt>
                  <dd style={{ fontSize: 17, color: '#f5f5f7', fontWeight: 700, margin: 0 }}>{item.val}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </main>
  );
}
