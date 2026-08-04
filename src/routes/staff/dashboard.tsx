import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  CalendarDays,
  ChevronDown,
  LogOut,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import type { ProductionCheckinSummary, ProductionSummary } from '../../types';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { SectionHeader } from '../../components/chiu/SceneReadyKit';

type StaffActorTone = 'ready' | 'watch' | 'focus' | 'empty';
type BurdenKey = 'fatigue' | 'mental' | 'scene' | 'pain';

function isMissingCheckin(item: ProductionCheckinSummary) {
  return item.date === 'MISSING';
}

function metricBurden(item: ProductionCheckinSummary, key: BurdenKey) {
  const value = item.metrics.burden?.[key];
  return Number.isFinite(value) ? value : 0;
}

function sleepRecovery(item: ProductionCheckinSummary) {
  const value = item.metrics.subscores?.sleepRecovery;
  return Number.isFinite(value) ? value : 0;
}

function readiness(item: ProductionCheckinSummary) {
  const value = item.metrics.readiness;
  return Number.isFinite(value) ? value : 0;
}

function isFocusCheckin(item: ProductionCheckinSummary) {
  if (isMissingCheckin(item)) return false;
  return item.metrics.actionLevel === 'Red' || item.metrics.actionLevel === 'Orange' || readiness(item) < 55;
}

function isWatchCheckin(item: ProductionCheckinSummary) {
  if (isMissingCheckin(item)) return false;
  return item.metrics.actionLevel === 'Yellow' || (readiness(item) >= 55 && readiness(item) < 75);
}

function actorName(item: ProductionCheckinSummary) {
  if (item.actorName) return item.actorName;
  if (item.actorEmail) return item.actorEmail.split('@')[0];
  return `배우 ${item.userId.slice(0, 4).toUpperCase()}`;
}

function focusArea(item: ProductionCheckinSummary) {
  if (isMissingCheckin(item)) return '오늘 체크인 없음';
  const custom = item.answers.customFocusArea?.trim();
  if (custom) return custom;
  const area = item.answers.focusArea;
  if (area && area !== 'General' && area !== 'none') return area;
  return item.healthSummary?.riskAreas?.[0] || '전신';
}

function toneForActor(item: ProductionCheckinSummary): StaffActorTone {
  if (isMissingCheckin(item)) return 'empty';
  if (isFocusCheckin(item)) return 'focus';
  if (isWatchCheckin(item)) return 'watch';
  return 'ready';
}

function StaffActorRow({ item, onOpen }: { item: ProductionCheckinSummary; onOpen: () => void }) {
  const tone = toneForActor(item);
  const name = actorName(item);

  return (
    <button type="button" className={`admin-actor-row staff-actor-row is-${tone}`} onClick={onOpen}>
      <div className="admin-actor-row__avatar">{name.slice(0, 1)}</div>
      <div>
        <strong>{name}</strong>
        <span>{focusArea(item)}</span>
      </div>
      <b>{isMissingCheckin(item) ? '미체크' : Math.round(readiness(item))}</b>
    </button>
  );
}



export default function StaffDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const { activeProductionId, setActiveProductionId } = useSettingsStore();

  const [productions, setProductions] = useState<ProductionSummary[]>([]);
  const [productionsLoaded, setProductionsLoaded] = useState(false);
  const [checkins, setCheckins] = useState<ProductionCheckinSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  useEffect(() => {
    let cancelled = false;

    async function loadProductions() {
      try {
        const data = await firebaseService.getStaffProductions();
        if (cancelled) return;
        setProductions(data);

        const currentIsActive = data.some((production) => production.id === activeProductionId);
        const nextProductionId = currentIsActive ? activeProductionId : data[0]?.id || '';
        if (nextProductionId && nextProductionId !== activeProductionId) {
          await firebaseService.updateActiveProduction(nextProductionId);
          if (!cancelled) setActiveProductionId(nextProductionId);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : '작품 목록을 불러오지 못했습니다.';
          setError(message);
        }
      } finally {
        if (!cancelled) setProductionsLoaded(true);
      }
    }

    loadProductions();
    return () => {
      cancelled = true;
    };
  }, [activeProductionId, setActiveProductionId]);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      if (!productionsLoaded) return;
      if (!productions.some((production) => production.id === activeProductionId)) {
        setCheckins([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const data = await firebaseService.getProductionLatestCheckins(activeProductionId);

        if (!cancelled) {
          setCheckins(data);
          setLastRefreshedAt(new Date());
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : '데이터를 불러오지 못했습니다.';
        if (!cancelled) setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [activeProductionId, productions, productionsLoaded]);

  const handleProductionChange = async (nextProductionId: string) => {
    const previousProductionId = activeProductionId;
    setError('');
    setActiveProductionId(nextProductionId);
    try {
      await firebaseService.updateActiveProduction(nextProductionId);
    } catch (err) {
      setActiveProductionId(previousProductionId);
      setError(err instanceof Error ? err.message : '작품을 변경하지 못했습니다.');
    }
  };

  const analytics = useMemo(() => {
    const valid = checkins.filter((item) => !isMissingCheckin(item));
    const topAreaCounts: Record<string, number> = {};
    const trendData = valid.slice(-7).map((item) => Math.max(8, Math.round(readiness(item))));

    let priorityCount = 0;
    let fatigueHighCount = 0;
    let recoveryLowCount = 0;
    let tensionHighCount = 0;
    const prioritySignals: ProductionCheckinSummary[] = [];

    valid.forEach((item) => {
      const fatigue = metricBurden(item, 'fatigue');
      const mental = metricBurden(item, 'mental');
      const scene = metricBurden(item, 'scene');
      const recovery = sleepRecovery(item);

      if (isFocusCheckin(item)) priorityCount += 1;
      if (fatigue >= 70) fatigueHighCount += 1;
      if (recovery > 0 && recovery <= 45) recoveryLowCount += 1;
      if (mental >= 70) tensionHighCount += 1;
      if (isFocusCheckin(item) && (fatigue >= 70 || mental >= 70 || scene >= 80 || recovery <= 45)) {
        prioritySignals.push(item);
      }

      const area = focusArea(item);
      if (area && area !== '전신' && area !== '오늘 체크인 없음') {
        topAreaCounts[area] = (topAreaCounts[area] || 0) + 1;
      }
    });

    const topAreas = Object.entries(topAreaCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return {
      total: checkins.length,
      valid: valid.length,
      priorityCount,
      fatigueHighCount,
      recoveryLowCount,
      tensionHighCount,
      prioritySignals: prioritySignals.slice(0, 4),
      topAreas,
      trendData,
    };
  }, [checkins]);

  const priorityActors = useMemo(() => {
    const missing = checkins.filter(isMissingCheckin);
    const focus = checkins.filter(isFocusCheckin).sort((a, b) => readiness(a) - readiness(b));
    const watch = checkins
      .filter((item) => !isFocusCheckin(item) && isWatchCheckin(item))
      .sort((a, b) => readiness(a) - readiness(b));

    return [...missing, ...focus, ...watch].slice(0, 8);
  }, [checkins]);

  const healthHistoryActors = useMemo(() => checkins
    .filter((item) => item.healthSummary?.baselineComplete || (item.healthSummary?.healthEventCount ?? 0) > 0)
    .sort((a, b) => (b.healthSummary?.lastHealthEventAt ?? '').localeCompare(a.healthSummary?.lastHealthEventAt ?? ''))
    .slice(0, 6), [checkins]);

  const resetSuggestions = useMemo(() => {
    if (analytics.valid === 0) return [];
    const suggestions: string[] = [];
    if (analytics.tensionHighCount > 0) suggestions.push('호흡 리셋');
    if (analytics.fatigueHighCount > 0) suggestions.push('짧은 회복');
    if (analytics.recoveryLowCount > 0) suggestions.push('수면 전환');
    if (analytics.topAreas.some(([area]) => /허리|골반|등|Back|Pelvis/i.test(area))) {
      suggestions.push('몸통 안정화');
    }
    return suggestions;
  }, [analytics]);

  return (
    <main className="chiu-screen with-top-nav">
      <div className="chiu-page">
        <SectionHeader
          eyebrow="TEAM CHIU 현장 모니터"
          title="오늘 현장 모니터"
          action={
            <button type="button" className="chiu-icon-btn" onClick={handleLogout} aria-label="로그아웃">
              <LogOut size={17} />
            </button>
          }
        />

        {error && (
          <div className="chiu-card pad" style={{ marginBottom: 14, color: 'var(--chiu-focus)', borderColor: 'rgba(239,57,53,0.28)' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="skeleton" style={{ height: 44, borderRadius: 8 }} />
            <div className="skeleton" style={{ height: 300, borderRadius: 8 }} />
          </div>
        ) : (
          <div className="staff-bento-layout">
            <div className="bento-left">
              <section className="staff-panel glass-card staff-scene-panel">
                <div className="staff-panel-header">
                  <h2>작품 선택</h2>
                  <Target size={15} color="var(--chiu-muted)" />
                </div>
                <div className="scene-selector-wrap">
                  <select
                    className="scene-selector"
                    value={productions.some((production) => production.id === activeProductionId) ? activeProductionId : ''}
                    onChange={(event) => void handleProductionChange(event.target.value)}
                    disabled={productions.length === 0}
                    aria-label="현재 운영 작품"
                  >
                    {productions.length === 0 && <option value="">활성 작품 없음</option>}
                    {productions.map((production) => (
                      <option key={production.id} value={production.id}>
                        {production.title || production.id}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </div>
                <div style={{ marginTop: 8, fontSize: 13, color: 'var(--t-sub)' }}>
                  체크 완료: <strong style={{ color: 'var(--t-ink)' }}>{analytics.valid}</strong> / {analytics.total}명
                </div>
                <div style={{ marginTop: 5, fontSize: 11, color: 'var(--t-muted)' }}>
                  {lastRefreshedAt
                    ? `최근 갱신 ${lastRefreshedAt.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}`
                    : '작품을 선택하면 운영 기록을 불러옵니다.'}
                </div>
              </section>

              <section className="staff-panel glass-card staff-alert-panel">
                <div className="staff-panel-header">
                  <h2>우선 확인 신호</h2>
                  <ShieldAlert size={15} color="var(--chiu-muted)" />
                </div>
                {analytics.prioritySignals.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {analytics.prioritySignals.map((item) => {
                      const fatigue = metricBurden(item, 'fatigue');
                      const mental = metricBurden(item, 'mental');
                      const recovery = sleepRecovery(item);
                      return (
                        <div key={item.id} className="breakdown-card" style={{ padding: 14 }}>
                          <div className="breakdown-card-top" style={{ marginBottom: 12 }}>
                            <strong>{actorName(item)}</strong>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {fatigue >= 70 && <span className="visual-tag warn">⚠️ 피로 {fatigue}</span>}
                            {mental >= 70 && <span className="visual-tag high">🧠 긴장 {mental}</span>}
                            {recovery <= 45 && recovery > 0 && <span className="visual-tag warn">💤 회복저하</span>}
                            {(item.metrics.burden?.scene || 0) >= 80 && <span className="visual-tag high">🎬 씬부담</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="staff-footnote">현재 우선 확인 신호가 없습니다.</p>
                )}
              </section>
            </div>

            <div className="bento-right">
              <section className="staff-panel glass-card staff-summary-panel">
                <div className="staff-panel-header">
                  <h2>내부 신호 요약</h2>
                  <Activity size={15} color="var(--chiu-muted)" />
                </div>
                <div className="panel-metric-grid">
                  <div className="chiu-metric-card compact">
                    <div className="chiu-metric-card__label">🚨 우선 확인</div>
                    <strong className="chiu-metric-card__value" style={{ color: analytics.priorityCount ? 'var(--sig-red)' : 'inherit' }}>{analytics.priorityCount}명</strong>
                  </div>
                  <div className="chiu-metric-card compact">
                    <div className="chiu-metric-card__label">⚠️ 피로 상승</div>
                    <strong className="chiu-metric-card__value" style={{ color: analytics.fatigueHighCount ? 'var(--sig-amber)' : 'inherit' }}>{analytics.fatigueHighCount}명</strong>
                  </div>
                  <div className="chiu-metric-card compact">
                    <div className="chiu-metric-card__label">💤 회복 저하</div>
                    <strong className="chiu-metric-card__value" style={{ color: analytics.recoveryLowCount ? 'var(--sig-amber)' : 'inherit' }}>{analytics.recoveryLowCount}명</strong>
                  </div>
                  <div className="chiu-metric-card compact">
                    <div className="chiu-metric-card__label">🧠 긴장 상승</div>
                    <strong className="chiu-metric-card__value" style={{ color: analytics.tensionHighCount ? 'var(--sig-red)' : 'inherit' }}>{analytics.tensionHighCount}명</strong>
                  </div>
                </div>
              </section>

              <section className="staff-panel glass-card staff-trend-panel">
                <div className="staff-panel-header">
                  <h2>오늘 준비도 분포</h2>
                  <TrendingUp size={15} color="var(--chiu-muted)" />
                </div>
                {analytics.trendData.length ? (
                  <div className="fatigue-trend-chart" style={{ marginTop: 'auto' }} role="img" aria-label={`오늘 준비도 ${analytics.trendData.map((value) => Math.round(value)).join(', ')}`}>
                    {analytics.trendData.map((value, index) => (
                      <div
                        key={`${value}-${index}`}
                        className="fatigue-trend-bar"
                        aria-hidden="true"
                        style={{
                          height: `${Math.max(12, 120 * (value / 100))}px`,
                          background: value < 55 ? 'var(--sig-red)' : value < 75 ? 'var(--sig-amber)' : 'var(--sig-green)',
                        }}
                        data-val={value.toFixed(0)}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="staff-footnote">오늘 표시할 기록이 없습니다.</p>
                )}
              </section>

              <section className="staff-panel glass-card staff-actors-panel bento-full-row">
                <div className="staff-panel-header">
                  <h2>우선 확인 배우</h2>
                  <Users size={15} color="var(--chiu-muted)" />
                </div>
                <div className="admin-actor-list">
                  {priorityActors.map((item) => (
                    <StaffActorRow
                      key={item.userId}
                      item={item}
                      onOpen={() => navigate(`/staff/actor/${encodeURIComponent(item.userId)}`)}
                    />
                  ))}
                  {!priorityActors.length && <p className="staff-footnote">현재 우선 확인 대상이 없습니다.</p>}
                </div>
              </section>

              <section className="staff-panel glass-card staff-health-history-panel bento-full-row">
                <div className="staff-panel-header">
                  <h2>최근 건강 히스토리</h2>
                  <CalendarDays size={15} color="var(--chiu-muted)" />
                </div>
                {healthHistoryActors.length ? (
                  <div className="staff-dashboard-health-list">
                    {healthHistoryActors.map((item) => (
                      <button type="button" key={item.userId} onClick={() => navigate(`/staff/actor/${encodeURIComponent(item.userId)}`)}>
                        <span className="admin-actor-row__avatar">{actorName(item).slice(0, 1)}</span>
                        <span>
                          <strong>{actorName(item)}</strong>
                          <small>{item.healthSummary?.lastHealthEventAt ? `최근 기록 ${item.healthSummary.lastHealthEventAt}` : '초기 건강 상태 기록 완료'}</small>
                        </span>
                        <b>{item.healthSummary?.healthEventCount ?? 0}건</b>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="staff-footnote">공유된 건강 히스토리가 아직 없습니다.</p>
                )}
              </section>

              <section className="staff-panel glass-card staff-areas-panel">
                <div className="staff-panel-header">
                  <h2>반복 불편 부위</h2>
                  <Users size={15} color="var(--chiu-muted)" />
                </div>
                {analytics.topAreas.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
                    {analytics.topAreas.map(([area, count]) => {
                      const percent = Math.min(100, Math.round((count / Math.max(1, analytics.valid)) * 100));
                      return (
                        <div key={area}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                            <span>{area}</span>
                            <strong style={{ color: 'var(--t-ink)' }}>{count}명</strong>
                          </div>
                          <div className="mini-gauge-track">
                            <div className="mini-gauge-fill" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="staff-footnote">반복적으로 올라온 부위가 아직 없습니다.</p>
                )}
              </section>

              <section className="staff-panel glass-card staff-reset-panel">
                <div className="staff-panel-header">
                  <h2>회복 추천</h2>
                  <Sparkles size={15} color="var(--chiu-muted)" />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                  {analytics.valid === 0 ? (
                    <p className="staff-footnote" style={{ margin: 0 }}>
                      체크 데이터가 쌓이면 회복 추천이 표시됩니다.
                    </p>
                  ) : resetSuggestions.length === 0 ? (
                    <p className="staff-footnote" style={{ margin: 0 }}>
                      현재 추가 회복 조치가 필요하지 않습니다.
                    </p>
                  ) : (
                    resetSuggestions.map((suggestion) => {
                      let emoji = '✨';
                      if (suggestion.includes('호흡')) emoji = '🌬️';
                      else if (suggestion.includes('회복')) emoji = '🔋';
                      else if (suggestion.includes('수면')) emoji = '💤';
                      else if (suggestion.includes('몸통')) emoji = '🧘‍♂️';
                      return (
                        <span key={suggestion} className="visual-pill-btn is-informational">
                          {emoji} {suggestion}
                        </span>
                      );
                    })
                  )}
                </div>
                <p className="staff-footnote" style={{ marginTop: 'auto', paddingTop: 16 }}>
                  촬영 흐름 정리를 위한 내부 참고 신호입니다.
                </p>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
