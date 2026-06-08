import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Clapperboard, RefreshCw, Users } from 'lucide-react';
import { firebaseService, type ProductionSummary, type UserProfileSummary } from '../../services/firebaseService';
import type { DayMetrics } from '../../utils/scienceEngine';

interface ActorStatus {
  user: UserProfileSummary;
  today: DayMetrics | null;
  loading: boolean;
}

type FilterKey = 'all' | 'OK' | 'Watch' | 'Focus' | 'none';

const statusLabel: Record<string, string> = {
  OK: '안정',
  Watch: '관찰',
  Focus: '확인',
};

const actionLabel: Record<string, string> = {
  Green: '일반 관리',
  Yellow: '주의 관찰',
  Orange: '부하 조절',
  Red: '즉시 확인',
};

function statusColor(status?: string) {
  if (status === 'OK') return 'var(--c-peak)';
  if (status === 'Watch') return 'var(--c-moderate)';
  if (status === 'Focus') return 'var(--c-reset)';
  return 'rgba(255,255,255,0.32)';
}

function actionColor(level?: string) {
  if (level === 'Green') return 'var(--c-peak)';
  if (level === 'Yellow') return 'var(--c-moderate)';
  if (level === 'Orange') return '#ff8c00';
  if (level === 'Red') return 'var(--c-reset)';
  return 'rgba(255,255,255,0.32)';
}

function todayDateStr() {
  return new Date().toISOString().split('T')[0];
}

function MiniRing({ score, color, size = 52 }: { score: number; color: string; size?: number }) {
  const stroke = 4;
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', display: 'block', flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        initial={{ strokeDasharray: `0 ${circ}` }}
        animate={{ strokeDasharray: `${dash} ${circ - dash}` }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

function SubPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <div style={{ fontSize: 14, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums' }}>{Math.round(value)}</div>
      <div className="instrument-label" style={{ fontSize: 7.5 }}>{label}</div>
    </div>
  );
}

function ActorCard({ item, expanded, onToggle }: {
  item: ActorStatus;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { user, today, loading } = item;
  const status = today?.status;
  const readiness = today?.readiness ?? null;
  const color = statusColor(status);

  return (
    <motion.div
      layout
      className="tactile-panel"
      style={{
        padding: 0,
        overflow: 'hidden',
        borderColor: status === 'Focus' ? 'rgba(255,51,102,0.24)' : status === 'Watch' ? 'rgba(245,166,35,0.2)' : 'var(--b-subtle)',
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        style={{
          width: '100%',
          border: 0,
          background: 'transparent',
          color: 'inherit',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '14px 16px',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        {loading ? (
          <div className="skeleton" style={{ width: 52, height: 52, borderRadius: '50%', flexShrink: 0 }} />
        ) : readiness !== null ? (
          <div style={{ position: 'relative', width: 52, height: 52, flexShrink: 0 }}>
            <MiniRing score={readiness} color={color} />
            <div style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
              fontWeight: 900,
              color,
              fontVariantNumeric: 'tabular-nums',
            }}>
              {Math.round(readiness)}
            </div>
          </div>
        ) : (
          <div style={{
            width: 52,
            height: 52,
            borderRadius: '50%',
            border: '1px dashed rgba(255,255,255,0.16)',
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--t-muted)',
            fontSize: 10,
            fontWeight: 900,
          }}>
            --
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ fontSize: 14, fontWeight: 900, color: 'var(--t-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.displayName || user.email || user.id}
            </div>
            <ChevronRight
              size={14}
              color="var(--t-muted)"
              style={{ transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="instrument-label" style={{ color }}>
              {status ? statusLabel[status] ?? status : '미기록'}
            </span>
            {today?.actionLevel && (
              <span className="instrument-label" style={{ color: actionColor(today.actionLevel) }}>
                {actionLabel[today.actionLevel] ?? today.actionLevel}
              </span>
            )}
            {today?.riskFlags && today.riskFlags.length > 0 && (
              <span className="instrument-label" style={{ color: 'var(--c-reset)' }}>
                위험 신호 {today.riskFlags.length}
              </span>
            )}
          </div>
        </div>
      </button>

      {expanded && today && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          style={{ overflow: 'hidden' }}
        >
          <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--b-subtle)', paddingTop: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginBottom: 14 }}>
              <SubPill label="수면" value={today.subscores?.sleepRecovery ?? today.labels.sleep} color="#8fc7ff" />
              <SubPill label="몸" value={today.subscores?.bodyReadiness ?? 100 - today.labels.load} color="var(--c-moderate)" />
              <SubPill label="마음" value={today.subscores?.mentalReadiness ?? today.readiness} color="#c9b5ff" />
              <SubPill label="부하" value={today.sceneStrain} color={actionColor(today.actionLevel)} />
            </div>

            {today.riskFlags && today.riskFlags.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {today.riskFlags.map(flag => (
                  <div key={flag.id} style={{
                    background: flag.severity === 'high' ? 'rgba(255,51,102,0.07)' : 'rgba(245,166,35,0.07)',
                    border: `1px solid ${flag.severity === 'high' ? 'rgba(255,51,102,0.2)' : 'rgba(245,166,35,0.2)'}`,
                    borderRadius: 10,
                    padding: '8px 12px',
                  }}>
                    <div style={{ fontSize: 10, fontWeight: 900, color: flag.severity === 'high' ? 'var(--c-reset)' : 'var(--c-moderate)', marginBottom: 3 }}>
                      {flag.titleKo}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--t-secondary)', lineHeight: 1.5 }}>
                      {flag.detailKo}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {today.coachingMessage && (
              <div style={{ marginTop: 10, padding: '10px 12px', background: 'rgba(255,255,255,0.025)', borderRadius: 10, fontSize: 11, color: 'var(--t-secondary)', lineHeight: 1.55 }}>
                {typeof today.coachingMessage === 'string' ? today.coachingMessage : today.coachingMessage.ko}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

function SummaryBar({ actors }: { actors: ActorStatus[] }) {
  const checked = actors.filter(a => a.today !== null);
  const stable = checked.filter(a => a.today?.status === 'OK').length;
  const watch = checked.filter(a => a.today?.status === 'Watch').length;
  const focus = checked.filter(a => a.today?.status === 'Focus').length;
  const avgReadiness = checked.length
    ? Math.round(checked.reduce((s, a) => s + (a.today?.readiness ?? 0), 0) / checked.length)
    : null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 20 }}>
      {[
        { label: '평균 컨디션', value: avgReadiness ?? '--', color: 'var(--c-peak)' },
        { label: '안정', value: stable, color: 'var(--c-peak)' },
        { label: '관찰', value: watch, color: 'var(--c-moderate)' },
        { label: '확인', value: focus, color: 'var(--c-reset)' },
      ].map(({ label, value, color }) => (
        <div key={label} className="tactile-panel" style={{ borderRadius: 14, padding: '12px 10px', textAlign: 'center' }}>
          <div className="instrument-label">{label}</div>
          <div style={{ fontSize: 22, fontWeight: 900, color, marginTop: 5, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [productions, setProductions] = useState<ProductionSummary[]>([]);
  const [actors, setActors] = useState<ActorStatus[]>([]);
  const [selectedProdId, setSelectedProdId] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [filter, setFilter] = useState<FilterKey>('all');

  const loadProductions = useCallback(async () => {
    const data = await firebaseService.getProductions();
    setProductions(data);
    return data;
  }, []);

  const loadActors = useCallback(async (prodId: string) => {
    if (!prodId) return;
    const allUsers = await firebaseService.getAllUsers();
    const members = allUsers.filter(u =>
      u.role === 'actor' &&
      u.status === 'approved' &&
      u.productionIds?.includes(prodId)
    );

    setActors(members.map(u => ({ user: u, today: null, loading: true })));

    const today = todayDateStr();
    const withData: ActorStatus[] = await Promise.all(
      members.map(async (user) => {
        try {
          const checkins = await firebaseService.getRecentCheckins(user.id, prodId, 1);
          const todayCheckin = checkins.find(c => c.date === today) ?? null;
          return { user, today: todayCheckin, loading: false };
        } catch {
          return { user, today: null, loading: false };
        }
      })
    );

    setActors(withData);
    setLastRefresh(new Date());
  }, []);

  const init = useCallback(async () => {
    setLoading(true);
    try {
      const prods = await loadProductions();
      const firstId = prods.find(p => p.status !== 'archived')?.id ?? '';
      setSelectedProdId(firstId);
      if (firstId) await loadActors(firstId);
    } finally {
      setLoading(false);
    }
  }, [loadProductions, loadActors]);

  useEffect(() => { init(); }, [init]);

  useEffect(() => {
    if (selectedProdId) loadActors(selectedProdId);
  }, [selectedProdId, loadActors]);

  const activeProductions = productions.filter(p => p.status !== 'archived');

  const filteredActors = useMemo(() => actors.filter(a => {
    if (filter === 'all') return true;
    if (filter === 'none') return a.today === null;
    return a.today?.status === filter;
  }), [actors, filter]);

  const filterOptions: { key: FilterKey; label: string; color: string }[] = [
    { key: 'all', label: '전체', color: 'var(--t-primary)' },
    { key: 'OK', label: '안정', color: 'var(--c-peak)' },
    { key: 'Watch', label: '관찰', color: 'var(--c-moderate)' },
    { key: 'Focus', label: '확인', color: 'var(--c-reset)' },
    { key: 'none', label: '미기록', color: 'var(--t-muted)' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-primary)', padding: '84px 18px 110px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
        <div>
          <span className="instrument-label" style={{ color: 'var(--c-peak)' }}>
            실시간 모니터
          </span>
          <h1 style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 900 }}>배우 컨디션</h1>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--t-muted)' }}>
            {lastRefresh.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 기준
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.94 }}
          onClick={() => loadActors(selectedProdId)}
          className="tactile-control"
          style={{
            padding: '10px 13px',
            color: 'var(--c-peak)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <RefreshCw size={12} /> 새로고침
        </motion.button>
      </header>

      {activeProductions.length > 1 && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, marginBottom: 16 }}>
          {activeProductions.map(p => (
            <motion.button
              key={p.id}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedProdId(p.id)}
              className="tactile-control"
              style={{
                padding: '8px 14px',
                flexShrink: 0,
                background: selectedProdId === p.id ? 'rgba(0,242,96,0.1)' : undefined,
                color: selectedProdId === p.id ? 'var(--c-peak)' : 'var(--t-muted)',
                cursor: 'pointer',
              }}
            >
              <Clapperboard size={10} style={{ display: 'inline', marginRight: 5 }} />
              {p.title}
            </motion.button>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
          {[1, 2, 3].map(i => (
            <div key={i} className="skeleton" style={{ height: 86, borderRadius: 20 }} />
          ))}
        </div>
      ) : (
        <>
          <SummaryBar actors={actors} />

          <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
            {filterOptions.map(({ key, label, color }) => {
              const active = filter === key;
              return (
                <motion.button
                  key={key}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setFilter(key)}
                  className="tactile-control"
                  style={{
                    padding: '7px 12px',
                    background: active ? `${color}18` : undefined,
                    color: active ? color : 'var(--t-muted)',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </motion.button>
              );
            })}
          </div>

          {!selectedProdId && (
            <div className="tactile-panel" style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--t-muted)' }}>
              <Clapperboard size={34} style={{ opacity: 0.2, marginBottom: 12 }} />
              <p style={{ fontSize: 13, lineHeight: 1.55 }}>등록된 작품이 없습니다. 멤버 화면에서 작품을 먼저 생성해주세요.</p>
            </div>
          )}

          {selectedProdId && filteredActors.length === 0 && (
            <div className="tactile-panel" style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--t-muted)' }}>
              <Users size={32} style={{ opacity: 0.2, marginBottom: 12 }} />
              <p style={{ fontSize: 13, lineHeight: 1.55 }}>
                {filter === 'all' || filter === 'none'
                  ? '이 작품에 배정된 배우 기록이 없습니다.'
                  : `${filterOptions.find(item => item.key === filter)?.label ?? ''} 상태의 배우가 없습니다.`}
              </p>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredActors.map(item => (
              <ActorCard
                key={item.user.id}
                item={item}
                expanded={expandedId === item.user.id}
                onToggle={() => setExpandedId(prev => prev === item.user.id ? null : item.user.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
