import { useEffect, useState, type ReactNode } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  LineChart as LineChartIcon,
  ShieldAlert,
  Target,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { analyzeReadinessHistory, type ActionLevel, type DayMetrics, type ReadinessStatus } from '../../utils/scienceEngine';

function StatCard({ label, value, tone = '#fff', detail }: { label: string; value: string | number; tone?: string; detail?: string }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--b-subtle)',
      borderRadius: 18,
      padding: '18px 16px',
      position: 'relative',
      overflow: 'hidden',
      minHeight: 104,
    }}>
      <div style={{
        position: 'absolute',
        top: -14,
        right: -14,
        width: 50,
        height: 50,
        borderRadius: '50%',
        background: tone,
        opacity: 0.07,
        filter: 'blur(14px)',
        pointerEvents: 'none',
      }} />
      <div style={{ fontFamily: "'Outfit', monospace", fontSize: 9, fontWeight: 800, color: 'var(--t-muted)', letterSpacing: 0 }}>{label}</div>
      <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 26, fontWeight: 900, color: tone, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      {detail && <div style={{ marginTop: 5, color: 'var(--t-muted)', fontSize: 10.5, lineHeight: 1.4 }}>{detail}</div>}
    </div>
  );
}

function PanelTitle({ icon: Icon, title, tone }: { icon: LucideIcon; title: string; tone: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
      <Icon size={16} color={tone} />
      <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.08em', margin: 0 }}>{title}</h2>
    </div>
  );
}

function SummaryLine({ index, children }: { index: number; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <span style={{
        minWidth: 22,
        height: 22,
        borderRadius: 7,
        display: 'grid',
        placeItems: 'center',
        background: index === 0 ? 'rgba(156,207,255,0.1)' : 'rgba(255,255,255,0.04)',
        color: index === 0 ? 'var(--c-info)' : 'var(--t-secondary)',
        fontSize: 10,
        fontWeight: 900,
      }}>
        {index + 1}
      </span>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--t-secondary)' }}>{children}</p>
    </div>
  );
}

function countAreas(history: DayMetrics[]) {
  const counts = history.reduce<Record<string, number>>((acc, day) => {
    const area = day.answers?.focusArea;
    if (!area || area === 'General') return acc;
    area.split(',').map(item => item.trim()).filter(Boolean).forEach((part) => {
      acc[part] = (acc[part] ?? 0) + 1;
    });
    return acc;
  }, {});
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
}

function levelKo(level?: ActionLevel | ReadinessStatus) {
  if (level === 'Red' || level === 'Focus') return '우선 확인';
  if (level === 'Orange' || level === 'Watch') return '주의';
  if (level === 'Yellow') return '관리';
  if (level === 'Green' || level === 'OK') return '정상';
  return '기록 없음';
}

function buildPersonalActions(history: DayMetrics[]) {
  const recent = history.slice(-7);
  const latest = history[history.length - 1];
  const actions: string[] = [];
  const highPainDays = recent.filter(day => (day.burden?.pain ?? 0) >= 55).length;
  const lowSleepDays = recent.filter(day => (day.subscores?.sleepRecovery ?? day.labels.sleep) < 60).length;
  const highMentalDays = recent.filter(day => (day.burden?.mental ?? 0) >= 55).length;
  const historyLinked = recent.filter(day => (day.answers?.historyRelatedPain ?? 1) >= 4).length;

  if (highPainDays >= 2) actions.push('최근 7일 중 통증 신호가 2회 이상 반복됐습니다. 반복 부위를 건강 프로필 또는 스태프와 함께 확인하세요.');
  if (lowSleepDays >= 2) actions.push('수면/회복 점수가 반복적으로 낮습니다. 다음 촬영 전 수면 시간과 대기 중 회복 루틴을 우선 확보하세요.');
  if (highMentalDays >= 2) actions.push('정서/집중 부담이 반복됩니다. 고난도 장면 전 호흡, 대기 공간, 리허설 부담을 조정하세요.');
  if (historyLinked >= 1) actions.push('기존 부상 또는 관리 부위와 연결된 불편감이 있습니다. 케어 플랜 확인이 필요합니다.');
  if (latest?.actionLevel === 'Orange' || latest?.actionLevel === 'Red') actions.push('오늘은 반복 동작이나 고부하 장면 전 스태프 확인을 권장합니다.');

  return actions.length ? actions.slice(0, 3) : ['현재 큰 반복 위험 신호는 없습니다. 체크인을 유지하면 개인 기준선과 예측 정확도가 더 좋아집니다.'];
}

function trustFromSampleSize(size: number) {
  if (size >= 21) return { label: '높음', tone: 'var(--c-peak)', detail: '21개 이상 기록' };
  if (size >= 10) return { label: '축적중', tone: 'var(--c-info)', detail: '10개 이상 기록' };
  return { label: '초기', tone: 'var(--c-moderate)', detail: '기준선 형성중' };
}

export default function TrendsPage() {
  const { user } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const [history, setHistory] = useState<DayMetrics[]>([]);

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      const data = await firebaseService.getRecentCheckins(user.uid, activeProductionId, 28);
      setHistory(data);
    }
    loadData();
  }, [user, activeProductionId]);

  const analytics = history.length ? analyzeReadinessHistory(history) : null;
  const latest = history[history.length - 1] ?? null;
  const topAreas = countAreas(history);
  const personalActions = buildPersonalActions(history);
  const trust = trustFromSampleSize(history.length);
  const baselineDelta = analytics?.readinessDeviation.delta;
  const chartData = history.map((day) => ({
    date: day.date.slice(5),
    readiness: Math.round(day.readiness),
    sleep: Math.round(day.subscores?.sleepRecovery ?? day.labels.sleep),
    body: Math.round(day.subscores?.bodyReadiness ?? 100 - day.labels.load),
    mental: Math.round(day.subscores?.mentalReadiness ?? day.readiness),
    fatigue: Math.round(day.burden?.fatigue ?? 0),
    pain: Math.round(day.burden?.pain ?? 0),
  }));

  return (
    <div style={{ padding: '72px 20px 120px', background: 'var(--bg-core)', minHeight: '100vh', color: '#fff' }}>
      <header style={{ marginBottom: 22 }}>
        <span style={{ fontFamily: "'Outfit', monospace", fontSize: 9, fontWeight: 900, color: 'var(--c-purple)', letterSpacing: '0.08em' }}>개인 건강 리포트</span>
        <h1 style={{ fontFamily: "'Outfit', sans-serif", fontSize: 28, fontWeight: 700, marginTop: 8, marginBottom: 0 }}>몸의 기록</h1>
        <p style={{ margin: '9px 0 0', color: 'var(--t-muted)', fontSize: 12.5, lineHeight: 1.55 }}>
          매일의 컨디션, 통증 부위, 회복 신호가 쌓일수록 나만의 기준선과 관리 우선순위가 더 정확해집니다.
        </p>
      </header>

      {history.length > 0 && analytics ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <section className="panel-elite">
            <PanelTitle icon={ClipboardList} title="핵심 요약" tone="var(--c-info)" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                `최근 ${history.length}개 기록을 기준으로 개인 기준선을 ${history.length >= 10 ? '분석 중' : '형성 중'}입니다.`,
                latest ? `가장 최근 상태는 ${levelKo(latest.actionLevel ?? latest.status)}이며, 컨디션 신호는 ${Math.round(latest.readiness)}점입니다.` : '최근 체크인 기록이 아직 없습니다.',
                topAreas.length ? `반복적으로 기록된 부위는 ${topAreas[0][0]}입니다.` : '아직 반복 부위 패턴은 충분히 쌓이지 않았습니다.',
              ].map((line, index) => (
                <SummaryLine key={line} index={index}>{line}</SummaryLine>
              ))}
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <StatCard label="자료 신뢰도" value={trust.label} tone={trust.tone} detail={trust.detail} />
            <StatCard label="7일 컨디션" value={analytics.movingAverages.readiness7 ?? '--'} tone="var(--c-peak)" />
            <StatCard
              label="기준선 대비"
              value={baselineDelta === null || baselineDelta === undefined ? '--' : `${baselineDelta >= 0 ? '+' : ''}${baselineDelta}`}
              tone={baselineDelta !== null && baselineDelta !== undefined && baselineDelta < 0 ? 'var(--c-reset)' : 'var(--c-peak)'}
            />
            <StatCard label="주의 일수" value={analytics.acuteRisk.watchOrFocusDays7} tone="var(--c-moderate)" detail="최근 7일" />
            <StatCard label="통증 일수" value={analytics.acuteRisk.highPainDays7} tone="var(--c-reset)" detail="최근 7일" />
          </div>

          <section className="panel-elite">
            <PanelTitle icon={ShieldAlert} title="다음 관리 포인트" tone="var(--c-reset)" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {personalActions.map((action, index) => (
                <div key={action} style={{
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                  border: '1px solid var(--b-subtle)',
                  borderRadius: 12,
                  padding: 13,
                  background: 'rgba(255,255,255,0.02)',
                }}>
                  {index === 0 ? <ShieldAlert size={15} color="var(--c-reset)" /> : <CheckCircle2 size={15} color="var(--c-info)" />}
                  <span style={{ color: 'var(--t-secondary)', fontSize: 12.5, lineHeight: 1.55 }}>{action}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-elite">
            <PanelTitle icon={Target} title="반복 주의 부위" tone="var(--c-purple)" />
            {topAreas.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                {topAreas.map(([area, count]) => (
                  <div key={area}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                      <span style={{ color: 'var(--t-primary)', fontSize: 12.5, fontWeight: 800 }}>{area}</span>
                      <span style={{ color: 'var(--c-purple)', fontSize: 12, fontWeight: 900 }}>{count}</span>
                    </div>
                    <div className="metric-bar-track">
                      <div className="metric-bar-fill" style={{ width: `${Math.min(100, count * 25)}%`, background: 'var(--c-purple)' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: 'var(--t-muted)', fontSize: 12.5, lineHeight: 1.55 }}>
                통증 부위 기록이 누적되면 반복 부위와 관리 우선순위가 여기에 표시됩니다.
              </p>
            )}
          </section>

          <section className="panel-elite">
            <PanelTitle icon={LineChartIcon} title="컨디션 / 수면 / 정서" tone="var(--c-info)" />
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: -24 }}>
                  <XAxis dataKey="date" tick={{ fill: 'var(--t-muted)', fontSize: 9, fontFamily: "'Outfit', monospace" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'var(--t-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card-2)', border: '1px solid var(--b-strong)', borderRadius: 12, color: '#fff', fontSize: 11, fontFamily: "'Outfit', sans-serif" }} />
                  <Area type="monotone" dataKey="readiness" name="컨디션" stroke="var(--c-peak)" fill="rgba(0,242,96,0.1)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="sleep" name="수면/회복" stroke="var(--c-info)" fill="rgba(56,189,248,0.07)" strokeWidth={2} />
                  <Area type="monotone" dataKey="mental" name="정서/집중" stroke="var(--c-purple)" fill="rgba(167,139,250,0.07)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel-elite">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
              {analytics.trend.direction === 'declining'
                ? <TrendingDown size={16} color="var(--c-reset)" />
                : <TrendingUp size={16} color="var(--c-peak)" />}
              <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.08em', margin: 0 }}>피로 / 통증 부담</h2>
            </div>
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: -24 }}>
                  <XAxis dataKey="date" tick={{ fill: 'var(--t-muted)', fontSize: 9, fontFamily: "'Outfit', monospace" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'var(--t-muted)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card-2)', border: '1px solid var(--b-strong)', borderRadius: 12, color: '#fff', fontSize: 11 }} />
                  <Bar dataKey="fatigue" name="피로" fill="var(--c-moderate)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="pain" name="통증" fill="var(--c-reset)" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.slice().reverse().map((day) => {
              const statusColor = day.status === 'OK' ? 'var(--c-peak)' : day.status === 'Watch' ? 'var(--c-moderate)' : 'var(--c-reset)';
              return (
                <div key={day.date} style={{
                  background: 'var(--bg-card)',
                  padding: '16px 18px',
                  borderRadius: 16,
                  border: '1px solid var(--b-subtle)',
                  borderLeft: `3px solid ${statusColor}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 700 }}>{day.date}</div>
                    <div style={{ fontFamily: "'Outfit', monospace", fontSize: 9.5, color: 'var(--t-muted)', marginTop: 3, letterSpacing: 0 }}>
                      {levelKo(day.status)} · 신호 {day.riskFlags?.length ?? 0}개
                    </div>
                  </div>
                  <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 22, fontWeight: 900, color: statusColor, fontVariantNumeric: 'tabular-nums' }}>
                    {Math.round(day.readiness)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--t-muted)' }}>
          <Calendar size={40} style={{ marginBottom: 16, opacity: 0.18 }} />
          <p style={{ fontSize: 13, fontWeight: 500 }}>체크인 기록이 쌓이면 28일 개인 리포트가 표시됩니다.</p>
        </div>
      )}
    </div>
  );
}
