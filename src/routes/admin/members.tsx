import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Check, UserX, UserPlus, Users, Clapperboard, Plus } from 'lucide-react';
import { firebaseService, normalizeProductionName, type ProductionSummary, type UserProfileSummary } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';

type Tab = 'pending' | 'members' | 'productions';

function roleKo(role?: string) {
  if (role === 'admin') return '관리자';
  if (role === 'staff') return '스태프';
  return '배우';
}

function statusKo(status?: string) {
  if (status === 'approved') return '승인됨';
  if (status === 'pending') return '대기';
  if (status === 'rejected') return '반려';
  return status || '상태 없음';
}

export default function AdminMembersPage() {
  const { user: currentUser } = useAuthStore();
  const [productions, setProductions] = useState<ProductionSummary[]>([]);
  const [users, setUsers] = useState<UserProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newProductionName, setNewProductionName] = useState('');
  const [selectedProductionId, setSelectedProductionId] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('pending');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [productionData, userData] = await Promise.all([
        firebaseService.getProductions(),
        firebaseService.getAllUsers(),
      ]);
      setProductions(productionData);
      setUsers(userData);
      setSelectedProductionId(s => s || productionData[0]?.id || '');
    } catch (err) {
      console.error('[AdminMembersPage] load failed:', err);
      setError('데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const pendingUsers = users.filter(u => u.status === 'pending');
  const approvedUsers = users.filter(u => u.status === 'approved');
  const activeProductions = productions.filter(p => p.status !== 'archived');
  const selectedMembers = users.filter(u => selectedProductionId && u.productionIds?.includes(selectedProductionId));
  const availableUsers = approvedUsers.filter(u => !u.productionIds?.includes(selectedProductionId));

  const approve = async (user: UserProfileSummary) => {
    const prodId = user.activeProductionId || selectedProductionId;
    if (!prodId) {
      setError('먼저 프로덕션을 선택해 주세요.');
      return;
    }
    setSaving(true);
    try {
      await firebaseService.approveUserForProduction(user.id, prodId, user.role);
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] approve failed:', err);
      setError('승인 처리에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const reject = async (user: UserProfileSummary) => {
    setSaving(true);
    try {
      await firebaseService.updateUserStatus(user.id, 'rejected');
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] reject failed:', err);
      setError('반려 처리에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const markUnavailable = async (user: UserProfileSummary) => {
    if (user.id === currentUser?.uid) {
      setError('본인 계정은 접근 불가 처리할 수 없습니다.');
      return;
    }
    const ok = window.confirm(`${user.displayName || user.email || '이 멤버'} 계정을 접근 불가 상태로 변경할까요?`);
    if (!ok) return;

    setSaving(true);
    try {
      await firebaseService.updateUserStatus(user.id, 'rejected');
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] mark unavailable failed:', err);
      setError('접근 불가 처리에 실패했습니다.');
    } finally {
      setSaving(false);
    }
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

  const addMember = async (user: UserProfileSummary) => {
    if (!selectedProductionId) return;
    setSaving(true);
    try {
      await firebaseService.approveUserForProduction(user.id, selectedProductionId, user.role);
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] add member failed:', err);
      setError('멤버 추가에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const removeMember = async (user: UserProfileSummary) => {
    if (!selectedProductionId) return;
    if (user.id === currentUser?.uid) {
      setError('본인 계정은 작품에서 제거할 수 없습니다.');
      return;
    }
    setSaving(true);
    try {
      await firebaseService.removeUserFromProduction(user.id, selectedProductionId);
      await load();
    } catch (err) {
      console.error('[AdminMembersPage] remove member failed:', err);
      setError('멤버 제거에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-muted)', display: 'grid', placeItems: 'center', fontSize: 12 }}>
        불러오는 중...
      </div>
    );
  }

  const tabItems: Array<{ id: Tab; label: string; count?: number }> = [
    { id: 'pending', label: '대기', count: pendingUsers.length },
    { id: 'members', label: '멤버' },
    { id: 'productions', label: '작품' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-primary)', padding: '84px 20px 100px' }}>
      <header style={{ marginBottom: 20 }}>
        <span className="instrument-label">멤버 관리</span>
        <h1 style={{ margin: '8px 0 0', fontSize: 27, fontWeight: 620 }}>접근 권한과 작품</h1>
      </header>

      {error && (
        <div style={{
          background: 'rgba(255,116,137,0.065)',
          border: '1px solid rgba(255,116,137,0.2)',
          borderLeft: '3px solid var(--c-reset)',
          borderRadius: 8,
          color: 'var(--c-reset)',
          padding: 12,
          marginBottom: 14,
          fontSize: 12,
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 18 }}>
        {tabItems.map(item => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`tactile-control ${active ? 'is-active' : ''}`}
              style={{ minHeight: 44, cursor: 'pointer', fontSize: 12, fontWeight: 900 }}
            >
              {item.label}{typeof item.count === 'number' && item.count > 0 ? ` ${item.count}` : ''}
            </button>
          );
        })}
      </div>

      {tab === 'pending' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {pendingUsers.length === 0 ? (
            <EmptyState icon={Users} text="승인 대기 중인 멤버가 없습니다." />
          ) : pendingUsers.map(user => {
            const reqProd = user.activeProductionId || selectedProductionId;
            return (
              <div key={user.id} className="tactile-panel" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                  <UserBlock user={user} subtitle={`${roleKo(user.role)} · ${reqProd || '프로덕션 미지정'}`} />
                  <span style={{ fontSize: 10, color: 'var(--c-moderate)', fontWeight: 900 }}>대기</span>
                </div>

                <select
                  defaultValue={reqProd}
                  onChange={e => setSelectedProductionId(e.target.value)}
                  style={selectStyle}
                >
                  {activeProductions.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  {activeProductions.length === 0 && <option value="">프로덕션 없음</option>}
                </select>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
                  <ActionButton disabled={saving} onClick={() => approve(user)} tone="peak" icon={<Check size={13} />} label="승인" />
                  <ActionButton disabled={saving} onClick={() => reject(user)} tone="reset" icon={<UserX size={13} />} label="반려" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'members' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <select value={selectedProductionId} onChange={e => setSelectedProductionId(e.target.value)} style={selectStyle}>
            {activeProductions.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>

          <SectionLabel label="현재 멤버" />
          {selectedMembers.length === 0 ? (
            <EmptyState icon={Users} text="아직 이 작품에 연결된 멤버가 없습니다." />
          ) : selectedMembers.map(user => (
            <Row key={user.id}>
              <UserBlock user={user} subtitle={`${roleKo(user.role)} · ${statusKo(user.status)}`} />
              {user.id === currentUser?.uid ? (
                <StatusBadge label="본인" />
              ) : (
                <ActionButton disabled={saving} onClick={() => removeMember(user)} tone="reset" label="제거" />
              )}
            </Row>
          ))}

          <SectionLabel label="추가 가능한 멤버" />
          {availableUsers.length === 0 ? (
            <EmptyState icon={Users} text="추가 가능한 멤버가 없습니다." />
          ) : availableUsers.slice(0, 12).map(user => (
            <Row key={user.id}>
              <UserBlock user={user} subtitle={roleKo(user.role)} />
              {user.id === currentUser?.uid ? (
                <StatusBadge label="본인" />
              ) : (
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <ActionButton disabled={saving} onClick={() => addMember(user)} tone="peak" icon={<UserPlus size={12} />} label="추가" />
                  <ActionButton disabled={saving} onClick={() => markUnavailable(user)} tone="reset" icon={<UserX size={12} />} label="불가" />
                </div>
              )}
            </Row>
          ))}
        </div>
      )}

      {tab === 'productions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="tactile-panel" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Plus size={16} color="var(--c-peak)" />
              <span style={{ fontSize: 13, fontWeight: 900 }}>새 작품</span>
            </div>
            <input
              value={newProductionName}
              onChange={e => setNewProductionName(e.target.value)}
              placeholder="작품명"
              onKeyDown={e => e.key === 'Enter' && createProduction()}
              style={inputStyle}
            />
            <button
              disabled={saving}
              onClick={createProduction}
              style={{
                width: '100%',
                minHeight: 46,
                borderRadius: 8,
                border: 'none',
                background: '#F8F7F3',
                color: '#050507',
                fontSize: 13,
                fontWeight: 900,
                cursor: saving ? 'wait' : 'pointer',
              }}
            >
              {saving ? '생성 중...' : '작품 생성'}
            </button>
          </div>

          <SectionLabel label={`활성 작품 ${activeProductions.length}`} />
          {activeProductions.map(p => {
            const memberCount = users.filter(u => u.productionIds?.includes(p.id)).length;
            return (
              <Row key={p.id}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clapperboard size={14} color="var(--c-info)" />
                    <span style={{ fontSize: 14, fontWeight: 850 }}>{p.title}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--t-muted)', marginTop: 5 }}>{memberCount}명 참여 중</div>
                </div>
                <span style={{ fontSize: 10, color: 'var(--c-info)', fontWeight: 900 }}>활성</span>
              </Row>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SectionLabel({ label }: { label: string }) {
  return <div className="instrument-label" style={{ marginTop: 4 }}>{label}</div>;
}

function EmptyState({ icon: Icon, text }: { icon: typeof Users; text: string }) {
  return (
    <div className="tactile-panel" style={{ padding: '40px 20px', color: 'var(--t-muted)', textAlign: 'center', fontSize: 13 }}>
      <Icon size={30} style={{ opacity: 0.22, marginBottom: 12 }} />
      <p style={{ margin: 0 }}>{text}</p>
    </div>
  );
}

function UserBlock({ user, subtitle }: { user: UserProfileSummary; subtitle: string }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--t-primary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {user.displayName || user.email || user.id}
      </div>
      <div style={{ fontSize: 11, color: 'var(--t-muted)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {subtitle}
      </div>
      {user.email && <div style={{ fontSize: 10, color: 'rgba(248,247,243,0.32)', marginTop: 3 }}>{user.email}</div>}
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <div className="tactile-panel" style={{ padding: '13px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      {children}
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
  const color = tone === 'peak' ? 'var(--c-peak)' : 'var(--c-reset)';
  const border = tone === 'peak' ? 'rgba(126,241,196,0.22)' : 'rgba(255,116,137,0.22)';
  const bg = tone === 'peak' ? 'rgba(126,241,196,0.055)' : 'rgba(255,116,137,0.055)';
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      style={{
        minHeight: 36,
        padding: '0 12px',
        borderRadius: 8,
        border: `1px solid ${border}`,
        background: bg,
        color,
        fontSize: 11,
        fontWeight: 900,
        cursor: disabled ? 'wait' : 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function StatusBadge({ label }: { label: string }) {
  return (
    <span
      style={{
        minHeight: 36,
        padding: '0 12px',
        borderRadius: 8,
        border: '1px solid rgba(255,255,255,0.12)',
        background: 'rgba(255,255,255,0.035)',
        color: 'var(--t-muted)',
        fontSize: 11,
        fontWeight: 900,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
}

const selectStyle: CSSProperties = {
  width: '100%',
  minHeight: 44,
  borderRadius: 8,
  border: '1px solid var(--b-mid)',
  background: 'var(--bg-card-2)',
  color: 'var(--t-primary)',
  fontSize: 13,
  fontWeight: 720,
  padding: '0 12px',
  outline: 'none',
};

const inputStyle: CSSProperties = {
  width: '100%',
  minHeight: 44,
  borderRadius: 8,
  border: '1px solid var(--b-mid)',
  background: 'rgba(255,255,255,0.035)',
  color: 'var(--t-primary)',
  fontSize: 13,
  fontWeight: 720,
  padding: '0 13px',
  boxSizing: 'border-box',
  marginBottom: 10,
  outline: 'none',
};
