import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, Clapperboard, Plus, UserX, Users } from 'lucide-react';
import { getApiErrorDetails } from '../../api/apiClient';
import { firebaseService, normalizeProductionName, type ProductionSummary, type UserProfileSummary } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';

type Tab = 'pending' | 'members' | 'productions';
type ConfirmationAction = { kind: 'remove' | 'block'; target: UserProfileSummary };

function RoleBadge({ role }: { role?: string }) {
  let label = '배우';
  let className = 'actor';
  if (role === 'admin') { label = '관리자'; className = 'admin'; }
  else if (role === 'staff') { label = 'TEAM CHIU'; className = 'staff'; }
  else if (role === 'trainer') { label = 'TEAM CHIU'; className = 'trainer'; }
  return <span className={`premium-pill ${className}`}>{label}</span>;
}

export default function AdminMembersPage() {
  const { user: currentUser, profile } = useAuthStore();
  const [productions, setProductions] = useState<ProductionSummary[]>([]);
  const [users, setUsers] = useState<UserProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newProductionName, setNewProductionName] = useState('');
  const [selectedProductionId, setSelectedProductionId] = useState('');
  const [pendingProductionSelections, setPendingProductionSelections] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('pending');
  const [confirmation, setConfirmation] = useState<ConfirmationAction | null>(null);

  const isAdmin = profile?.role === 'admin';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const roster = await firebaseService.getStaffRoster();
      setProductions(roster.productions);
      setUsers(roster.users);
      setSelectedProductionId((current) => current || roster.productions[0]?.id || '');
    } catch (err) {
      console.error('[AdminMembersPage] load failed:', err);
      setError('데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pendingUsers = users.filter((user) => user.status === 'pending');
  const approvedUsers = users.filter((user) => user.status === 'approved');
  const activeProductions = productions.filter((production) => production.status !== 'archived');
  const selectedMembers = users.filter((user) => selectedProductionId && user.productionIds?.includes(selectedProductionId));
  const availableUsers = approvedUsers.filter((user) => !user.productionIds?.includes(selectedProductionId));

  const approve = async (target: UserProfileSummary, requestedProductionId?: string) => {
    const prodId = requestedProductionId || selectedProductionId;
    if (!prodId) {
      setError('먼저 프로덕션을 선택해 주세요.');
      return;
    }
    setSaving(true);
    try {
      await firebaseService.approveUserForProduction(target.id, prodId);
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] approve failed:', err);
      setError('승인 처리에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const reject = async (target: UserProfileSummary) => {
    setSaving(true);
    try {
      await firebaseService.updateUserStatus(target.id, 'rejected');
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] reject failed:', err);
      const details = getApiErrorDetails(err);
      setError(details?.code === 'REAUTH_REQUIRED'
        ? '보안을 위해 다시 로그인한 뒤 계정 접근 차단을 진행해 주세요.'
        : '접근 불가 처리에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const markUnavailable = async (target: UserProfileSummary) => {
    if (target.id === currentUser?.uid) {
      setError('본인 계정은 접근 불가 처리할 수 없습니다.');
      return;
    }
    await reject(target);
  };

  const createProduction = async () => {
    const name = normalizeProductionName(newProductionName);
    if (!name) {
      setError('프로덕션 이름을 입력해 주세요.');
      return;
    }
    setSaving(true);
    try {
      await firebaseService.createProduction(name, name);
      setNewProductionName('');
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] create production failed:', err);
      setError('프로덕션 생성에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const addMember = async (target: UserProfileSummary) => {
    if (!selectedProductionId) return;
    setSaving(true);
    try {
      await firebaseService.addUserToProduction(target.id, selectedProductionId);
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] add member failed:', err);
      setError('멤버 추가에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const removeMember = async (target: UserProfileSummary) => {
    if (!selectedProductionId) return;
    if (target.id === currentUser?.uid) {
      setError('본인 계정은 프로덕션에서 제거할 수 없습니다.');
      return;
    }
    setSaving(true);
    try {
      await firebaseService.removeUserFromProduction(target.id, selectedProductionId);
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] remove member failed:', err);
      const details = getApiErrorDetails(err);
      setError(details?.code === 'REAUTH_REQUIRED'
        ? '보안을 위해 다시 로그인한 뒤 멤버 제거를 진행해 주세요.'
        : '멤버 제거에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const confirmMemberAction = async () => {
    if (!confirmation) return;
    if (confirmation.kind === 'remove') await removeMember(confirmation.target);
    else await markUnavailable(confirmation.target);
    setConfirmation(null);
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-muted)', display: 'grid', placeItems: 'center', fontSize: 12 }}>
        불러오는 중...
      </div>
    );
  }

  const tabItems: Array<{ id: Tab; label: string; count?: number }> = [
    { id: 'pending', label: '승인 대기', count: pendingUsers.length },
    { id: 'members', label: '멤버' },
  ];
  if (isAdmin) tabItems.push({ id: 'productions', label: '프로덕션' });

  return (
    <main className="admin-screen chiu-screen with-top-nav command-canvas">
      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-8" style={{ paddingBottom: 100 }}>
        <header style={{ marginBottom: 24, textAlign: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--c-purple)', letterSpacing: '0.1em' }}>TEAM CHIU ROSTER</span>
          <h1 style={{ margin: '8px 0 0', fontSize: 28, fontWeight: 800 }}>멤버 권한 설정</h1>
        </header>

      {error && <div className="admin-error" style={{ marginBottom: 14 }}>{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 32 }}>
        <div className="premium-segmented-control">
          {tabItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`premium-segment-btn ${tab === item.id ? 'active' : ''}`}
            >
              {item.label}
              {typeof item.count === 'number' && item.count > 0 && (
                <span style={{ background: 'var(--sig-red)', color: '#fff', borderRadius: 10, padding: '2px 6px', fontSize: 10 }}>{item.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {tab === 'pending' && (
        <div className="roster-grid">
          {pendingUsers.length === 0 ? (
            <EmptyState icon={Users} text="승인 대기 중인 멤버가 없습니다." />
          ) : pendingUsers.map((target) => {
            const requestedProduction = activeProductions.some((production) => production.id === target.activeProductionId)
              ? target.activeProductionId || ''
              : selectedProductionId || activeProductions[0]?.id || '';
            const approvalProductionId = pendingProductionSelections[target.id] || requestedProduction;
            return (
              <div key={target.id} className="premium-glass-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                  <UserBlock user={target} statusClass="pending" />
                  <RoleBadge role={target.requestedRole || target.role} />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--t-muted)', marginBottom: 6, fontWeight: 700 }}>요청 프로덕션</label>
                  <select
                    value={approvalProductionId}
                    onChange={(event) => setPendingProductionSelections((current) => ({
                      ...current,
                      [target.id]: event.target.value,
                    }))}
                    style={selectStyle}
                  >
                    {activeProductions.map((production) => <option key={production.id} value={production.id}>{production.title}</option>)}
                    {activeProductions.length === 0 && <option value="">프로덕션 없음</option>}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <ActionButton disabled={saving} onClick={() => approve(target, approvalProductionId)} tone="peak" icon={<Check size={14} />} label="승인" />
                  <ActionButton disabled={saving} onClick={() => reject(target)} tone="reset" icon={<UserX size={14} />} label="거절" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'members' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="premium-glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 14, fontWeight: 800 }}>프로덕션:</span>
            <select value={selectedProductionId} onChange={(event) => setSelectedProductionId(event.target.value)} style={{ ...selectStyle, flex: 1, minHeight: 38, marginBottom: 0 }}>
              {activeProductions.map((production) => <option key={production.id} value={production.id}>{production.title}</option>)}
            </select>
          </div>

          <div>
            <SectionLabel label="현재 멤버" />
            {selectedMembers.length === 0 ? (
              <EmptyState icon={Users} text="아직 이 프로덕션에 연결된 멤버가 없습니다." />
            ) : (
              <div className="roster-grid">
                {selectedMembers.map((target) => (
                  <div key={target.id} className="roster-card">
                    <UserBlock user={target} statusClass="active" />
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                      <RoleBadge role={target.role} />
                      {target.id === currentUser?.uid ? (
                        <span style={{ fontSize: 11, color: 'var(--t-muted)' }}>본인</span>
                      ) : isAdmin ? (
                        <ActionButton disabled={saving} onClick={() => setConfirmation({ kind: 'remove', target })} tone="reset" icon={<UserX size={14} />} label="제거" />
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <SectionLabel label="추가 가능한 멤버" />
            {availableUsers.length === 0 ? (
              <EmptyState icon={Users} text="추가 가능한 멤버가 없습니다." />
            ) : (
              <div className="roster-grid">
                {availableUsers.slice(0, 12).map((target) => (
                  <div key={target.id} className="roster-card">
                    <UserBlock user={target} statusClass="active" />
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                      <RoleBadge role={target.role} />
                      {target.id === currentUser?.uid ? (
                        <span style={{ fontSize: 11, color: 'var(--t-muted)' }}>본인</span>
                      ) : (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <ActionButton disabled={saving} onClick={() => addMember(target)} tone="peak" icon={<Plus size={14} />} label="추가" />
                          {isAdmin && <ActionButton disabled={saving} onClick={() => setConfirmation({ kind: 'block', target })} tone="reset" icon={<UserX size={14} />} label="차단" />}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'productions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="premium-glass-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Plus size={18} color="var(--c-peak)" />
              <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>새 프로덕션 만들기</h2>
            </div>
            <input
              value={newProductionName}
              onChange={(event) => setNewProductionName(event.target.value)}
              placeholder="프로덕션 이름 입력"
              onKeyDown={(event) => event.key === 'Enter' && createProduction()}
              style={inputStyle}
            />
            <button
              disabled={saving}
              onClick={createProduction}
              style={{
                width: '100%',
                minHeight: 46,
                borderRadius: 24,
                border: 'none',
                background: 'var(--c-peak)',
                color: 'var(--bg-void)',
                fontSize: 14,
                fontWeight: 800,
                cursor: saving ? 'wait' : 'pointer',
              }}
            >
              {saving ? '생성 중...' : '프로덕션 생성'}
            </button>
          </div>

          <div>
            <SectionLabel label={`활성 프로덕션 (${activeProductions.length})`} />
            <div className="roster-grid">
              {activeProductions.map((production) => {
                const memberCount = users.filter((target) => target.productionIds?.includes(production.id)).length;
                return (
                  <div key={production.id} className="roster-card">
                    <div className="status-ring active">
                      <Clapperboard size={20} color="var(--sig-green)" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 800 }}>{production.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--t-muted)', marginTop: 4 }}>참여 인원 {memberCount}명</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      </div>
      <AnimatePresence>
        {confirmation && (
          <MemberConfirmationDialog
            key={`${confirmation.kind}-${confirmation.target.id}`}
            action={confirmation}
            productionTitle={activeProductions.find((production) => production.id === selectedProductionId)?.title}
            saving={saving}
            onCancel={() => setConfirmation(null)}
            onConfirm={confirmMemberAction}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function SectionLabel({ label }: { label: string }) {
  return <h3 style={{ fontSize: 13, fontWeight: 900, color: 'var(--t-muted)', marginBottom: 12, letterSpacing: '0.05em' }}>{label}</h3>;
}

function EmptyState({ icon: Icon, text }: { icon: typeof Users; text: string }) {
  return (
    <div className="premium-glass-card" style={{ padding: '40px 20px', textAlign: 'center', gridColumn: '1 / -1' }}>
      <Icon size={36} style={{ color: 'var(--t-muted)', opacity: 0.3, marginBottom: 16, margin: '0 auto' }} />
      <p style={{ margin: 0, color: 'var(--t-secondary)', fontSize: 14 }}>{text}</p>
    </div>
  );
}

function UserBlock({ user, statusClass }: { user: UserProfileSummary; statusClass?: string }) {
  const initials = (user.displayName || user.email || '?').substring(0, 1).toUpperCase();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }}>
      <div className={`status-ring ${statusClass || ''}`}>
        {user.photoURL ? (
          <img src={user.photoURL} alt={initials} />
        ) : (
          <span className="status-ring-initials">{initials}</span>
        )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--t-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {user.displayName || user.email || user.id}
        </div>
        {user.email && (
          <div style={{ fontSize: 11, color: 'var(--t-muted)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user.email}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  disabled,
  onClick,
  tone,
  icon,
  label,
}: {
  disabled?: boolean;
  onClick: () => void;
  tone: 'peak' | 'reset';
  icon?: ReactNode;
  label: string;
}) {
  const isPeak = tone === 'peak';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`member-action-button is-${isPeak ? 'peak' : 'reset'}`}
    >
      {icon}
      {label}
    </button>
  );
}

function MemberConfirmationDialog({
  action,
  productionTitle,
  saving,
  onCancel,
  onConfirm,
}: {
  action: ConfirmationAction;
  productionTitle?: string;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const memberName = action.target.displayName || action.target.email || '이 멤버';
  const isRemove = action.kind === 'remove';
  const title = isRemove ? '프로덕션에서 멤버를 제거할까요?' : '계정 접근을 차단할까요?';
  const description = isRemove
    ? `${memberName}님은 ${productionTitle || '현재 프로덕션'}의 운영 화면과 기록에 더 이상 접근할 수 없습니다.`
    : `${memberName}님의 Actorology 로그인이 차단됩니다. 다시 사용하려면 관리자가 재승인해야 합니다.`;

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <motion.div
      className="member-confirmation-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.16 : 0.2, ease: [0.23, 1, 0.32, 1] }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !saving) onCancel();
        if (event.key === 'Tab') {
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
          );
          if (controls.length < 2) return;
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onCancel();
      }}
    >
      <motion.section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="member-confirmation-title"
        aria-describedby="member-confirmation-description"
        className="member-confirmation-dialog"
        initial={{ opacity: 0, transform: shouldReduceMotion ? 'none' : 'translateY(10px) scale(0.985)' }}
        animate={{ opacity: 1, transform: 'translateY(0) scale(1)' }}
        exit={{ opacity: 0, transform: shouldReduceMotion ? 'none' : 'translateY(6px) scale(0.99)' }}
        transition={{ duration: shouldReduceMotion ? 0.16 : 0.2, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="member-confirmation-dialog__icon" aria-hidden="true">
          <AlertTriangle size={20} />
        </div>
        <div>
          <h2 id="member-confirmation-title">{title}</h2>
          <p id="member-confirmation-description">{description}</p>
        </div>
        <div className="member-confirmation-dialog__actions">
          <button ref={cancelRef} type="button" className="member-dialog-cancel" disabled={saving} onClick={onCancel}>
            취소
          </button>
          <button type="button" className="member-dialog-confirm" disabled={saving} onClick={onConfirm}>
            {saving ? '처리 중…' : isRemove ? '멤버 제거' : '접근 차단'}
          </button>
        </div>
      </motion.section>
    </motion.div>
  );
}

const selectStyle: CSSProperties = {
  width: '100%',
  minHeight: 44,
  borderRadius: 12,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.03)',
  color: 'var(--t-primary)',
  fontSize: 13,
  fontWeight: 700,
  padding: '0 14px',
  outline: 'none',
  marginBottom: 16,
};

const inputStyle: CSSProperties = {
  ...selectStyle,
};
