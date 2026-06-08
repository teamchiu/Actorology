import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  Target,
} from 'lucide-react';
import { apiClient } from '../../api/apiClient';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { ACTION_LEVELS } from '../../product/actorologySystem';

type Level = 'Green' | 'Yellow' | 'Orange' | 'Red';

interface ReportActor {
  id: string;
  code: string;
  date: string;
  readiness: number;
  sceneRisk: number;
  actionLevel: Level;
  focusArea: string;
  pain: number;
  mental: number;
  illness: number;
  fatigue: number;
  careStatus: string;
  riskAreas: string[];
  riskFlags: Array<{ id: string; severity: string; title: string }>;
}

const toneForLevel = (level: Level) => {
  if (level === 'Red') return 'var(--c-reset)';
  if (level === 'Orange') return '#FF8C00';
  if (level === 'Yellow') return 'var(--c-moderate)';
  return 'var(--c-peak)';
};

const levelLabel: Record<Level, string> = {
  Green: '정상',
  Yellow: '관리',
  Orange: '주의',
  Red: '우선확인',
};

const safeNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeLevel = (value: unknown, readiness: number): Level => {
  if (value === 'Green' || value === 'Yellow' || value === 'Orange' || value === 'Red') return value;
  if (readiness < 55) return 'Red';
  if (readiness < 75) return 'Orange';
  if (readiness < 85) return 'Yellow';
  return 'Green';
};

function avg(values: number[]) {
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function countBy<T extends string>(values: T[]) {
  return values.reduce<Record<string, number>>((acc, value) => {
    if (!value) return acc;
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});
}

function SectionTitle({ icon: Icon, title, tone = 'var(--t-secondary)' }: { icon: typeof Activity; title: string; tone?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
      <Icon size={15} color={tone} />
      <h2 style={{
        margin: 0,
        fontFamily: "'Outfit', monospace",
        fontSize: 11,
        fontWeight: 900,
        color: 'var(--t-primary)',
        letterSpacing: '0.14em',
      }}>
        {title}
      </h2>
    </div>
  );
}

function MetricCard({ label, value, tone, detail }: { label: string; value: string | number; tone: string; detail?: string }) {
  return (
    <div style={{
      minHeight: 92,
      borderRadius: 12,
      border: '1px solid var(--b-subtle)',
      background: 'rgba(255,255,255,0.025)',
      padding: '15px 14px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute',
        top: -20,
        right: -20,
        width: 70,
        height: 70,
        borderRadius: '50%',
        background: tone,
        opacity: 0.07,
        filter: 'blur(18px)',
      }} />
      <div style={{ fontSize: 26, fontWeight: 900, color: tone, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div style={{
        marginTop: 8,
        fontFamily: "'Outfit', monospace",
        fontSize: 9,
        fontWeight: 900,
        color: 'var(--t-muted)',
        letterSpacing: '0.12em',
      }}>
        {label}
      </div>
      {detail && <div style={{ marginTop: 5, color: 'var(--t-secondary)', fontSize: 10.5, lineHeight: 1.4 }}>{detail}</div>}
    </div>
  );
}

export default function StaffReportPage() {
  const { activeProductionId } = useSettingsStore();
  const [actors, setActors] = useState<ReportActor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadReport() {
      setLoading(true);
      setError('');
      try {
        const response = await apiClient(`/api/staff/production/${activeProductionId}/checkins`);
        if (cancelled) return;
        const mapped: ReportActor[] = response.map((item: any) => {
          const metrics = item.metrics ?? {};
          const burden = metrics.burden ?? {};
          const answers = item.answers ?? {};
          const health = item.health_summary ?? {};
          const readiness = safeNumber(metrics.readiness, item.scores?.recovery ?? 0);
          return {
            id: item.actor_id ?? item.actor_code,
            code: item.actor_code ?? `ACT_${String(item.actor_id ?? '').slice(0, 6).toUpperCase()}`,
            date: item.last_checkin ? item.last_checkin.slice(0, 10) : 'MISSING',
            readiness,
            sceneRisk: safeNumber(metrics.scene_risk, Math.max(0, 100 - readiness)),
            actionLevel: normalizeLevel(metrics.action_level, readiness),
            focusArea: answers.focus_area || health.risk_areas?.[0] || 'General',
            pain: safeNumber(burden.pain, 0),
            mental: safeNumber(burden.mental, 0),
            illness: safeNumber(burden.illness, 0),
            fatigue: safeNumber(burden.fatigue, item.scores?.strain ?? 0),
            careStatus: health.care_status || 'baseline',
            riskAreas: Array.isArray(health.risk_areas) ? health.risk_areas : [],
            riskFlags: Array.isArray(metrics.risk_flags) ? metrics.risk_flags : [],
          };
        });
        setActors(mapped);
      } catch (err: any) {
        setError(err?.message || '프로덕션 리포트를 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadReport();
    return () => { cancelled = true; };
  }, [activeProductionId]);

  const report = useMemo(() => {
    const reviewed = actors.filter(actor => actor.date !== 'MISSING');
    const highRisk = actors.filter(actor => actor.actionLevel === 'Red');
    const watch = actors.filter(actor => actor.actionLevel === 'Orange' || actor.actionLevel === 'Yellow');
    const activeCare = actors.filter(actor => actor.careStatus !== 'baseline');
    const bodyAreaCounts = countBy(actors.flatMap(actor => [
      actor.focusArea !== 'General' ? actor.focusArea : '',
      ...actor.riskAreas,
    ].filter(Boolean)));
    const topAreas = Object.entries(bodyAreaCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const priority = [...actors]
      .filter(actor => actor.actionLevel !== 'Green' || actor.careStatus !== 'baseline' || actor.riskFlags.length > 0)
      .sort((a, b) => {
        const levelWeight = { Red: 4, Orange: 3, Yellow: 2, Green: 1 };
        return (levelWeight[b.actionLevel] - levelWeight[a.actionLevel]) || b.sceneRisk - a.sceneRisk;
      })
      .slice(0, 8);
    const compliance = actors.length ? Math.round((reviewed.length / actors.length) * 100) : 0;
    const confidence = Math.min(100, Math.round(compliance * 0.65 + (reviewed.length >= 7 ? 25 : reviewed.length * 3)));

    return {
      reviewed,
      highRisk,
      watch,
      activeCare,
      topAreas,
      priority,
      compliance,
      confidence,
      avgCondition: avg(reviewed.map(actor => actor.readiness)),
      painCount: actors.filter(actor => actor.pain >= 55).length,
      mindCount: actors.filter(actor => actor.mental >= 55).length,
      illnessCount: actors.filter(actor => actor.illness >= 55).length,
    };
  }, [actors]);

  const summaryLines = actors.length === 0
    ? ['아직 프로덕션 건강 데이터가 수집되지 않았습니다.', '신뢰 가능한 리포트를 만들려면 먼저 일일 체크인이 필요합니다.', '반복 기록과 관리 액션이 쌓일수록 리포트의 판단력이 올라갑니다.']
    : [
      `우선 확인이 필요한 배우는 ${report.highRisk.length}명, 관찰 필요 배우는 ${report.watch.length}명입니다.`,
      `현재 프로덕션 평균 컨디션은 ${report.avgCondition || '--'}점이며, 체크인 커버리지는 ${report.compliance}%입니다.`,
      report.topAreas.length
        ? `가장 반복되는 주의 부위는 ${report.topAreas[0][0]}이며, ${report.topAreas[0][1]}건의 신호가 기록되었습니다.`
        : '아직 반복적으로 나타나는 신체 부위 패턴은 확인되지 않았습니다.',
    ];

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: '#fff', padding: '86px 20px 100px' }}>
        <div className="skeleton" style={{ height: 100, borderRadius: 12, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 220, borderRadius: 12, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 320, borderRadius: 12 }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: '#fff', padding: '86px 18px 110px' }}>
      <header style={{ marginBottom: 18 }}>
        <div style={{
          fontFamily: "'Outfit', monospace",
          fontSize: 9,
          fontWeight: 900,
          color: 'var(--c-info)',
          letterSpacing: '0.18em',
          marginBottom: 8,
        }}>
          프로덕션 건강 리포트
        </div>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: 'var(--t-primary)' }}>{activeProductionId}</h1>
        <p style={{ margin: '9px 0 0', color: 'var(--t-muted)', fontSize: 12.5, lineHeight: 1.55 }}>
          위험 신호, 반복되는 신체 부위, 다음 스태프 액션을 한눈에 보는 관리 중심 리포트입니다.
        </p>
      </header>

      <div style={{
        border: '1px solid var(--b-subtle)',
        background: 'rgba(255,255,255,0.025)',
        borderRadius: 10,
        padding: '10px 12px',
        marginBottom: 16,
        color: 'var(--t-muted)',
        fontSize: 11,
        lineHeight: 1.45,
      }}>
        최신 체크인 기준입니다. 7일/전체 추세 리포트는 히스토리 집계 API 연결 후 제공하는 것이 정확합니다.
      </div>

      {error && (
        <div style={{
          border: '1px solid rgba(255,107,131,0.24)',
          borderLeft: '3px solid var(--c-reset)',
          background: 'rgba(255,107,131,0.06)',
          borderRadius: 12,
          padding: 14,
          color: '#FF9AAA',
          fontSize: 12,
          marginBottom: 16,
          lineHeight: 1.5,
        }}>
          {error}
        </div>
      )}

      <section className="panel-elite" style={{ marginBottom: 14 }}>
        <SectionTitle icon={ClipboardList} title="핵심 요약" tone="var(--c-info)" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {summaryLines.map((line, index) => (
            <div key={line} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <span style={{
                minWidth: 22,
                height: 22,
                borderRadius: 7,
                background: index === 0 ? 'rgba(255,107,131,0.1)' : 'rgba(255,255,255,0.04)',
                color: index === 0 ? 'var(--c-reset)' : 'var(--t-secondary)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 10,
                fontWeight: 900,
              }}>
                {index + 1}
              </span>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--t-secondary)' }}>{line}</p>
            </div>
          ))}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        <MetricCard label="자료 신뢰도" value={`${report.confidence}%`} tone="var(--c-info)" detail={`체크인 ${report.compliance}%`} />
        <MetricCard label="평균 컨디션" value={report.avgCondition || '--'} tone="var(--c-peak)" />
        <MetricCard label="우선 확인" value={report.highRisk.length} tone="var(--c-reset)" />
        <MetricCard label="관리중" value={report.activeCare.length} tone="var(--c-purple)" />
      </div>

      <section className="panel-elite" style={{ marginBottom: 14 }}>
        <SectionTitle icon={ShieldAlert} title="다음 스태프 액션" tone="var(--c-reset)" />
        {report.priority.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {report.priority.slice(0, 5).map((actor) => {
              const tone = toneForLevel(actor.actionLevel);
              const action = ACTION_LEVELS[actor.actionLevel].staffActionKo;
              return (
                <motion.div
                  key={actor.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    border: `1px solid ${tone}24`,
                    borderLeft: `3px solid ${tone}`,
                    background: `${tone}0d`,
                    borderRadius: 12,
                    padding: '14px 14px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 900 }}>{actor.code}</div>
                      <div style={{ marginTop: 4, color: 'var(--t-muted)', fontSize: 10.5 }}>
                        {actor.focusArea !== 'General' ? actor.focusArea : '부위 미지정'} · 위험 {actor.sceneRisk} · 통증 {actor.pain}
                      </div>
                    </div>
                    <div style={{ color: tone, fontFamily: "'Outfit', monospace", fontSize: 10, fontWeight: 900 }}>{levelLabel[actor.actionLevel]}</div>
                  </div>
                  <div style={{ color: 'var(--t-secondary)', fontSize: 12, lineHeight: 1.5 }}>{action}</div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--t-secondary)', fontSize: 13 }}>
            <CheckCircle2 size={16} color="var(--c-peak)" />
            현재 리포트 기준으로 즉시 필요한 스태프 액션은 없습니다.
          </div>
        )}
      </section>

      <section className="panel-elite" style={{ marginBottom: 14 }}>
        <SectionTitle icon={Target} title="반복 주의 부위" tone="var(--c-purple)" />
        {report.topAreas.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {report.topAreas.map(([area, count]) => (
              <div key={area}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--t-primary)' }}>{area}</span>
                  <span style={{ fontSize: 12, color: 'var(--c-purple)', fontWeight: 900 }}>{count}</span>
                </div>
                <div className="metric-bar-track">
                  <div className="metric-bar-fill" style={{ width: `${Math.min(100, count * 22)}%`, background: 'var(--c-purple)' }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, color: 'var(--t-muted)', fontSize: 12, lineHeight: 1.55 }}>
            통증, 관리 계획, 건강 프로필 기록이 쌓이면 반복되는 신체 부위 패턴이 표시됩니다.
          </p>
        )}
      </section>

      <section className="panel-elite">
        <SectionTitle icon={BarChart3} title="부담 신호" tone="var(--c-moderate)" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <MetricCard label="통증" value={report.painCount} tone="var(--c-reset)" />
          <MetricCard label="마음" value={report.mindCount} tone="var(--c-purple)" />
          <MetricCard label="이상신호" value={report.illnessCount} tone="var(--c-moderate)" />
        </div>
      </section>
    </div>
  );
}
