import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, Users, Clapperboard, UserCog } from 'lucide-react';
import { firebaseService, type AdminControlCenter } from '../../services/firebaseService';

const actionLabels: Record<string, string> = {
  'user.status.approved': '사용자 승인',
  'user.status.rejected': '사용자 접근 거절',
  'user.production.add': '프로덕션 멤버 추가',
  'user.production.remove': '프로덕션 멤버 제거',
  'production.create': '프로덕션 생성',
};

export default function AdminControlCenterPage() {
  const [data, setData] = useState<AdminControlCenter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await firebaseService.getAdminControlCenter());
    } catch (loadError) {
      console.error('[AdminControlCenter] load failed:', loadError);
      setError('관리 센터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="admin-screen chiu-screen with-top-nav command-canvas">
      <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8" style={{ paddingBottom: 110 }}>
        <header style={{ marginBottom: 28, textAlign: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--sig-green)', letterSpacing: '0.12em' }}>
            ADMIN GOVERNANCE
          </span>
          <h1 style={{ margin: '8px 0 8px', fontSize: 30, fontWeight: 900 }}>관리 센터</h1>
          <p style={{ margin: 0, color: 'var(--t-secondary)', fontSize: 14 }}>
            계정·프로덕션·보안 작업의 상태와 변경 이력을 확인합니다.
          </p>
        </header>

        {error && <div className="admin-error" style={{ marginBottom: 16 }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            style={secondaryButtonStyle}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            새로고침
          </button>
        </div>

        {loading && !data ? (
          <div className="premium-glass-card" style={{ padding: 40, textAlign: 'center', color: 'var(--t-muted)' }}>
            보안 상태를 확인하는 중입니다.
          </div>
        ) : data ? (
          <>
            <section style={summaryGridStyle} aria-label="운영 현황">
              <SummaryCard icon={<AlertTriangle size={20} />} label="승인 대기" value={data.summary.pendingUsers} tone="warning" />
              <SummaryCard icon={<Users size={20} />} label="승인 사용자" value={data.summary.approvedUsers} />
              <SummaryCard icon={<UserCog size={20} />} label="관리자" value={data.summary.administrators} />
              <SummaryCard icon={<Clapperboard size={20} />} label="운영 프로덕션" value={data.summary.activeProductions} />
            </section>

            <section className="premium-glass-card" style={{ padding: 22, marginTop: 18 }}>
              <div style={sectionHeadingStyle}>
                <div>
                  <span style={eyebrowStyle}>SECURITY CONTROLS</span>
                  <h2 style={headingStyle}>관리자 보안 통제</h2>
                </div>
                <ShieldCheck size={24} color="var(--sig-green)" />
              </div>

              <div style={securityGridStyle}>
                <SecurityItem
                  ok={data.security.serverEnforcedAdminWrites}
                  title="서버 권한 검증"
                  description="멤버와 프로덕션 변경은 관리 API에서 역할을 다시 확인합니다."
                />
                <SecurityItem
                  ok={data.security.immutableAuditLog}
                  title="변경 불가 감사 기록"
                  description="관리자도 Firestore에서 감사 기록을 수정하거나 삭제할 수 없습니다."
                />
                <SecurityItem
                  ok={data.security.recentAuthentication}
                  title="최근 본인 확인"
                  description={data.security.recentAuthentication
                    ? '최근 10분 이내에 인증된 관리자 세션입니다.'
                    : '멤버 제거 등 고위험 작업 전 다시 로그인해야 합니다.'}
                />
                <SecurityItem
                  ok={false}
                  title="관리자 MFA"
                  description="Firebase Authentication에서 별도 사용 설정과 관리자 등록이 필요합니다."
                  pending
                />
              </div>
            </section>

            <section className="premium-glass-card" style={{ padding: 22, marginTop: 18 }}>
              <div style={sectionHeadingStyle}>
                <div>
                  <span style={eyebrowStyle}>IMMUTABLE AUDIT TRAIL</span>
                  <h2 style={headingStyle}>최근 관리자 작업</h2>
                </div>
                <span style={{ color: 'var(--t-muted)', fontSize: 12 }}>최근 {data.auditLogs.length}건</span>
              </div>

              {data.auditLogs.length === 0 ? (
                <div style={{ padding: '30px 0', textAlign: 'center', color: 'var(--t-muted)', fontSize: 13 }}>
                  아직 기록된 관리자 작업이 없습니다.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {data.auditLogs.map((log) => (
                    <article key={log.id} style={auditRowStyle}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 850, color: 'var(--t-primary)' }}>
                          {actionLabels[log.action] || log.action}
                        </div>
                        <div style={{ marginTop: 5, fontSize: 11, color: 'var(--t-muted)', overflowWrap: 'anywhere' }}>
                          대상 {log.targetType}:{log.targetId} · 작업자 {log.actorUid}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <time style={{ fontSize: 11, color: 'var(--t-secondary)' }}>
                          {formatDate(log.createdAt)}
                        </time>
                        <div style={{ marginTop: 5, fontSize: 10, color: 'var(--t-muted)' }}>
                          요청 {log.requestId || '-'}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone?: 'warning';
}) {
  const color = tone === 'warning' && value > 0 ? 'var(--sig-yellow)' : 'var(--sig-green)';
  return (
    <div className="premium-glass-card" style={{ padding: 20 }}>
      <div style={{ color, marginBottom: 16 }}>{icon}</div>
      <strong style={{ display: 'block', fontSize: 30, lineHeight: 1, color: 'var(--t-primary)' }}>{value}</strong>
      <span style={{ display: 'block', marginTop: 8, fontSize: 12, color: 'var(--t-muted)', fontWeight: 750 }}>{label}</span>
    </div>
  );
}

function SecurityItem({
  ok,
  title,
  description,
  pending = false,
}: {
  ok: boolean;
  title: string;
  description: string;
  pending?: boolean;
}) {
  const color = ok ? 'var(--sig-green)' : pending ? 'var(--sig-yellow)' : 'var(--sig-red)';
  return (
    <div style={securityItemStyle}>
      {ok ? <CheckCircle2 size={20} color={color} /> : <AlertTriangle size={20} color={color} />}
      <div>
        <div style={{ fontSize: 13, fontWeight: 850, color: 'var(--t-primary)' }}>{title}</div>
        <p style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.55, color: 'var(--t-secondary)' }}>{description}</p>
      </div>
    </div>
  );
}

function formatDate(value: string | null) {
  if (!value) return '처리 중';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('ko-KR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

const summaryGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
  gap: 12,
};

const securityGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
  gap: 10,
};

const securityItemStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '24px 1fr',
  gap: 10,
  padding: 16,
  borderRadius: 14,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.025)',
};

const sectionHeadingStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  marginBottom: 18,
};

const eyebrowStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: 5,
  fontSize: 10,
  fontWeight: 900,
  letterSpacing: '0.11em',
  color: 'var(--sig-green)',
};

const headingStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 18,
  fontWeight: 900,
};

const auditRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  padding: '14px 16px',
  borderRadius: 13,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.02)',
};

const secondaryButtonStyle: React.CSSProperties = {
  minHeight: 38,
  padding: '0 14px',
  borderRadius: 20,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.04)',
  color: 'var(--t-primary)',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 7,
  fontSize: 12,
  fontWeight: 800,
  cursor: 'pointer',
};
