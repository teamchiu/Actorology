import { useCallback, useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, Users, Clapperboard, UserCog } from 'lucide-react';
import { firebaseService, type AdminControlCenter } from '../../services/firebaseService';
import { ChiuPerformanceTheme } from '../../components/ui/ChiuPerformanceTheme';
import { useI18nStore } from '../../i18n';

const actionLabels: Record<string, readonly [string, string]> = {
  'user.status.approved': ['사용자 승인', 'User approved'],
  'user.status.rejected': ['사용자 접근 거절', 'User access denied'],
  'user.production.add': ['프로덕션 멤버 추가', 'Production member added'],
  'user.production.remove': ['프로덕션 멤버 제거', 'Production member removed'],
  'production.create': ['프로덕션 생성', 'Production created'],
};

export default function AdminControlCenterPage() {
  const [data, setData] = useState<AdminControlCenter | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const lang = useI18nStore((state) => state.lang);
  const tr = (ko: string, en: string) => lang === 'ko' ? ko : en;

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setData(await firebaseService.getAdminControlCenter());
    } catch {
      console.error('[AdminControlCenter] load failed.');
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ChiuPerformanceTheme>
    <main className="admin-screen chiu-screen with-top-nav chiu-performance-admin" lang={lang}>
      <div className="chiu-admin-content">
        <header className="chiu-admin-heading">
          <div>
            <h1>{tr('관리 센터', 'Overview')}</h1>
            <p>{tr('작품 운영, 접근 승인, 관리자 작업을 확인합니다.', 'Review production operations, access approvals, and administrator activity.')}</p>
          </div>
          <Button variant="secondary" className="chiu-performance-secondary" label={tr('새로고침', 'Refresh')}
            isDisabled={loading} aria-busy={loading} icon={<RefreshCw size={16} aria-hidden="true" />}
            onClick={() => void load()} />
        </header>

        {failed && <div className="admin-error" role="status" style={{ marginBottom: 16 }}>
          {tr('관리 센터 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not load the overview. Please try again shortly.')}
        </div>}

        {loading && !data ? (
          <div className="premium-glass-card" style={{ padding: 40, textAlign: 'center', color: 'var(--t-muted)' }}>
            {tr('보안 상태를 확인하는 중입니다.', 'Checking security status.')}
          </div>
        ) : data ? (
          <>
            <section className="chiu-admin-summary" aria-label={tr('운영 현황', 'Operations summary')}>
              <SummaryCard icon={<AlertTriangle size={20} />} label={tr('승인 대기', 'Pending approval')} value={data.summary.pendingUsers} tone="warning" />
              <SummaryCard icon={<Users size={20} />} label={tr('승인 사용자', 'Approved users')} value={data.summary.approvedUsers} />
              <SummaryCard icon={<UserCog size={20} />} label={tr('관리자', 'Administrators')} value={data.summary.administrators} />
              <SummaryCard icon={<Clapperboard size={20} />} label={tr('운영 프로덕션', 'Active productions')} value={data.summary.activeProductions} />
            </section>

            <section className="chiu-admin-section">
              <div style={sectionHeadingStyle}>
                <div>
                  <h2 style={headingStyle}>{tr('관리자 보안 통제', 'Administrative controls')}</h2>
                </div>
                <ShieldCheck size={24} color="var(--sig-green)" />
              </div>

              <div className="chiu-admin-controls">
                <SecurityItem
                  ok={data.security.serverEnforcedAdminWrites}
                  title={tr('서버 권한 검증', 'Server authorization')}
                  description={tr('멤버와 프로덕션 변경은 관리 API에서 역할을 다시 확인합니다.', 'The admin API verifies permissions before membership and production changes.')}
                />
                <SecurityItem
                  ok={data.security.immutableAuditLog}
                  title={tr('변경 불가 감사 기록', 'Immutable audit log')}
                  description={tr('관리자도 Firestore에서 감사 기록을 수정하거나 삭제할 수 없습니다.', 'Administrators cannot edit or delete Firestore audit entries.')}
                />
                <SecurityItem
                  ok={data.security.recentAuthentication}
                  title={tr('최근 본인 확인', 'Recent authentication')}
                  description={data.security.recentAuthentication
                    ? tr('최근 10분 이내에 인증된 관리자 세션입니다.', 'This admin session was authenticated within the last 10 minutes.')
                    : tr('멤버 제거 등 고위험 작업 전 다시 로그인해야 합니다.', 'Sign in again before sensitive actions such as removing a member.')}
                />
                <SecurityItem
                  ok={false}
                  title={tr('관리자 MFA', 'Administrator MFA')}
                  description={tr('Firebase Authentication에서 별도 사용 설정과 관리자 등록이 필요합니다.', 'Requires enablement in Firebase Authentication and administrator enrollment.')}
                  pending
                />
              </div>
            </section>

            <section className="chiu-admin-section">
              <div style={sectionHeadingStyle}>
                <div>
                  <h2 style={headingStyle}>{tr('최근 관리자 작업', 'Recent administrator activity')}</h2>
                </div>
                <span style={{ color: 'var(--t-muted)', fontSize: 12 }}>{tr(`최근 ${data.auditLogs.length}건`, `${data.auditLogs.length} recent`)}</span>
              </div>

              {data.auditLogs.length === 0 ? (
                <div style={{ padding: '30px 0', textAlign: 'center', color: 'var(--t-muted)', fontSize: 13 }}>
                  {tr('아직 기록된 관리자 작업이 없습니다.', 'No administrator activity has been recorded.')}
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {data.auditLogs.map((log) => (
                    <article key={log.id} style={auditRowStyle}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 850, color: 'var(--t-primary)' }}>
                          {actionLabels[log.action]?.[lang === 'ko' ? 0 : 1] ?? log.action}
                        </div>
                        <div style={{ marginTop: 5, fontSize: 11, color: 'var(--t-muted)', overflowWrap: 'anywhere' }}>
                          {tr('대상', 'Target')} {log.targetType}:{log.targetId} · {tr('작업자', 'User')} {log.actorUid}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <time style={{ fontSize: 11, color: 'var(--t-secondary)' }}>
                          {formatDate(log.createdAt, lang)}
                        </time>
                        <div style={{ marginTop: 5, fontSize: 10, color: 'var(--t-muted)' }}>
                          {tr('요청', 'Request')} {log.requestId || '-'}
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
    </ChiuPerformanceTheme>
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
  const color = tone === 'warning' && value > 0 ? 'var(--chiu-watch)' : 'var(--chiu-readiness)';
  return (
    <div className="chiu-admin-metric">
      <span>{label}</span>
      <strong style={{ color }}>{value}</strong>
      <span aria-hidden="true" className="chiu-admin-metric-icon">{icon}</span>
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

function formatDate(value: string | null, lang: 'ko' | 'en') {
  if (!value) return lang === 'ko' ? '처리 중' : 'Pending';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(lang === 'ko' ? 'ko-KR' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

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
