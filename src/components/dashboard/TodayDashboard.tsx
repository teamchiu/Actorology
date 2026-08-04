import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Battery, CalendarDays, ClipboardCheck, LineChart } from 'lucide-react';
import type { DayMetrics } from '../../utils/scienceEngine';
import { isValidDailyCheckMetric } from '../../utils/scienceEngine';
import { useI18nStore } from '../../i18n';
import { useAuthStore } from '../../stores/useAuthStore';
import GrowthLoopCard from './GrowthLoopCard';

interface TodayDashboardProps {
  today: DayMetrics | null;
  history?: DayMetrics[];
}

type Lang = 'ko' | 'en';

const copy = {
  ko: {
    title: '오늘',
    eyebrow: '개인 현장 준비도',
    statusLabel: '오늘 상태',
    checkTitle: '오늘 체크',
    checkBody: '오늘의 컨디션을 기록하면 현장 지원을 더 정확히 맞출 수 있습니다.',
    checkCta: '데일리 체크 시작',
    readyTitle: '안정적으로 시작',
    watchTitle: '조절해서 시작',
    focusTitle: '회복을 먼저',
    supportCue: '추천 리셋과 현장 지원을 확인하세요.',
    readyBody: '회복감과 에너지가 안정적입니다. 현재 리듬을 유지하세요.',
    watchBody: '피로, 긴장 또는 촬영 부하 중 확인할 신호가 있습니다.',
    focusBody: '회복 여유가 낮습니다. 강한 장면 전 컨디션 확인을 권장합니다.',
    contributors: '영향 요인',
    confirmArea: '확인 필요 부위',
    confirmAreaBody: '직접 입력한 부위입니다. 현장에서 별도로 확인해 주세요.',
    baselineBody: '유효 기록 7개부터 평소 대비 변화가 표시됩니다.',
    privateNote: '이 기록은 TEAM CHIU 현장 지원을 위한 참고 신호이며, 의료 판단이나 촬영 여부 결정에 쓰이지 않습니다.',
    trend: '변화 보기',
    locked: '오늘 기록 완료',
    recovery: '회복',
    fatigue: '피로',
    tension: '긴장',
    energy: '에너지',
    scene: '부하',
    about30: '약 30초',
    preview: ['회복감', '피로', '긴장', '에너지', '부위', '촬영 부하'],
  },
  en: {
    title: 'Today',
    eyebrow: 'Personal set readiness',
    statusLabel: 'Today Status',
    checkTitle: 'Daily Check',
    checkBody: "Record today's condition so field support can be better aligned.",
    checkCta: 'Start Daily Check',
    readyTitle: 'Steady Start',
    watchTitle: 'Managed Start',
    focusTitle: 'Recovery First',
    supportCue: 'Check the recommended reset and field support.',
    readyBody: 'Recovery and energy look steady. Maintain the current rhythm.',
    watchBody: 'Fatigue, tension, or filming load needs attention.',
    focusBody: 'Recovery reserve is low. Check before demanding scenes.',
    contributors: 'Contributors',
    confirmArea: 'Area to Confirm',
    confirmAreaBody: 'This was typed manually because it was not listed. Confirm it separately on set.',
    baselineBody: 'Personal changes appear after 7 valid records.',
    privateNote: 'This record supports TEAM CHIU field care. It is not a medical assessment or work decision.',
    trend: 'View Trends',
    locked: 'Today Locked',
    recovery: 'Recovery',
    fatigue: 'Fatigue',
    tension: 'Tension',
    energy: 'Energy',
    scene: 'Load',
    about30: 'About 30 sec',
    preview: ['Recovery', 'Fatigue', 'Tension', 'Energy', 'Focus Area', 'Filming Load'],
  },
} as const;

function todayLabel(lang: Lang) {
  return new Date().toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', {
    month: 'short',
    day: 'numeric',
    weekday: 'long',
  });
}


function EmptyState({ onStart, history }: { onStart: () => void; history: DayMetrics[] }) {
  const lang = useI18nStore((state) => state.lang);
  const c = copy[lang];

  return (
    <main className="actor-home-screen" lang={lang}>
      <div className="actor-home">
        <section className="actor-empty-state premium-glass-card" style={{ padding: '32px 24px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -100, left: -100, width: 250, height: 250, background: 'radial-gradient(circle, rgba(101,214,166,0.15) 0%, transparent 70%)', filter: 'blur(40px)', zIndex: 0, pointerEvents: 'none' }} />
          <div className="actor-empty-state__top">
            <span>{todayLabel(lang)}</span>
            <h1>{c.checkTitle}</h1>
            <p style={{ color: 'var(--t-sub)', lineHeight: 1.6 }}>{c.checkBody}</p>
          </div>
          <button
            type="button"
            className="actor-empty-cta"
            style={{ position: 'relative', zIndex: 1, width: '100%', padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '16px', fontWeight: 700, borderRadius: '16px', marginTop: '32px' }}
            onClick={onStart}
          >
            <ClipboardCheck size={18} />
            <span>{c.checkCta}</span>
            <b>{c.about30}</b>
          </button>
          <div
            className="actor-empty-preview"
            aria-label={lang === 'ko' ? '체크 항목' : 'Check-in items'}
          >
            {c.preview.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        </section>
        <GrowthLoopCard today={null} history={history} />
      </div>
    </main>
  );
}

function RecordedDial({
  label,
  value,
  max = 5,
  tone = 'ready',
}: {
  label: string;
  value: number | string;
  max?: number;
  tone?: 'ready' | 'watch' | 'focus' | 'cyan';
}) {
  const numValue = typeof value === 'number' ? value : parseFloat(String(value));
  const isNumeric = !isNaN(numValue);
  const progress = isNumeric ? Math.min(Math.max(numValue / max, 0), 1) : 0;
  const strokeWidth = 4;
  const size = 52;
  const center = size / 2;
  const radius = center - strokeWidth - 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - progress * circumference;

  const toneMap = {
    ready: { main: 'var(--sig-green, #72dfb2)', glow: 'rgba(114,223,178,0.25)' },
    watch: { main: 'var(--sig-amber, #e7b66b)', glow: 'rgba(231,182,107,0.25)' },
    focus: { main: 'var(--sig-red, #ee7d87)', glow: 'rgba(238,125,135,0.25)' },
    cyan: { main: 'var(--sig-cyan, #79b9d8)', glow: 'rgba(121,185,216,0.25)' },
  };

  const colors = toneMap[tone] || toneMap.ready;

  return (
    <div className="recorded-dial-card">
      {isNumeric ? (
        <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
          <div
            style={{
              position: 'absolute',
              inset: '-10%',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${colors.glow}, transparent 70%)`,
              pointerEvents: 'none',
            }}
          />
          <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'relative', zIndex: 1 }}>
            <circle cx={center} cy={center} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={strokeWidth} />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={colors.main}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{
                filter: `drop-shadow(0 0 6px ${colors.glow})`,
                transition: 'stroke-dashoffset 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
              fontWeight: 800,
              fontSize: 15,
              color: 'var(--t-ink, #f5f6f2)',
            }}
          >
            {numValue}
          </div>
        </div>
      ) : (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            color: colors.main,
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          {value ? String(value).slice(0, 3) : '-'}
        </div>
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', color: 'var(--t-muted, #858a85)', fontSize: 11, fontWeight: 650, letterSpacing: '0.02em', marginBottom: 2 }}>
          {label}
        </span>
        <strong style={{ color: 'var(--t-ink, #f5f6f2)', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
          {isNumeric ? `${value} / ${max}` : String(value || '-')}
        </strong>
      </div>
    </div>
  );
}

export default function TodayDashboard({ today, history = [] }: TodayDashboardProps) {
  const navigate = useNavigate();
  const lang = useI18nStore((state) => state.lang);
  const profile = useAuthStore((state) => state.profile);
  const c = copy[lang];
  const validCount = useMemo(() => history.filter(isValidDailyCheckMetric).length, [history]);

  const handleStartCheckin = () => {
    if (profile?.consentVersion !== 'v1') navigate('/me/consent');
    else navigate('/me/checkin');
  };

  if (!today) return <EmptyState onStart={handleStartCheckin} history={history} />;

  const answers = today.answers;
  const customFocusArea = answers.customFocusArea?.trim();

  return (
    <main className="actor-home-screen" lang={lang}>
      <div className="actor-home">
        {/* ── Header ── */}
        <header className="actor-home-header">
          <div>
            <span>{c.eyebrow}</span>
            <h1>{c.title}</h1>
          </div>
          <div className="actor-date-pill">
            <CalendarDays size={14} />
            {todayLabel(lang)}
          </div>
        </header>

        <section className="premium-glass-card" style={{ padding: 24 }} aria-labelledby="actor-record-summary-title">
          <span style={{ color: 'var(--t-muted)', fontSize: 12, fontWeight: 800 }}>
            {lang === 'ko' ? '기존 질문지 기록' : 'QUESTIONNAIRE V1'}
          </span>
          <h2 id="actor-record-summary-title" style={{ margin: '6px 0 8px', fontSize: 22 }}>
            {lang === 'ko' ? '오늘 제출한 기록' : "Today's submitted record"}
          </h2>
          <p style={{ color: 'var(--t-secondary)', lineHeight: 1.6, margin: '0 0 18px' }}>
            {lang === 'ko'
              ? '자동 종합점수나 촬영 가능성 판정 없이, 직접 선택한 응답만 보여드립니다.'
              : 'Only your direct answers are shown. No composite score or work-readiness decision is provided.'}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            <RecordedDial label={c.recovery} value={answers.perceivedRecovery} tone="ready" />
            <RecordedDial label={c.fatigue} value={answers.fatigue} tone="watch" />
            <RecordedDial label={c.tension} value={answers.mentalTension} tone="cyan" />
            <RecordedDial label={c.energy} value={answers.energyLevel} tone="ready" />
            <RecordedDial label={c.scene} value={answers.sceneDemand} tone="focus" />
            <RecordedDial label={lang === 'ko' ? '확인 부위' : 'Area to check'} value={answers.focusArea || '-'} tone="cyan" />
          </div>
        </section>

        <GrowthLoopCard today={today} history={history} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
            {customFocusArea && (
              <section
                className="premium-glass-card"
                style={{ padding: '20px', border: '1px solid rgba(255,59,92,0.3)', background: 'rgba(255,59,92,0.05)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <ClipboardCheck size={18} color="var(--sig-red)" />
                  <h2 style={{ fontSize: 16, fontWeight: 900, color: 'var(--sig-red)', margin: 0 }}>{c.confirmArea}</h2>
                </div>
                <strong style={{ fontSize: 18, color: 'var(--t-primary)', display: 'block', marginBottom: 8 }}>{customFocusArea}</strong>
                <p style={{ fontSize: 13, color: 'var(--t-muted)', lineHeight: 1.5, margin: 0 }}>{c.confirmAreaBody}</p>
              </section>
            )}
        </div>

        {/* ── Baseline Notice ── */}
        {validCount < 7 && (
          <section className="premium-glass-card" style={{ marginTop: 16, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--c-watch)', background: 'rgba(245,166,35,0.05)' }}>
            <LineChart size={18} color="var(--c-watch)" />
            <p style={{ margin: 0, fontSize: 13, color: 'var(--t-primary)', fontWeight: 700 }}>{c.baselineBody} ({validCount}/7)</p>
          </section>
        )}

        {/* ── Footer ── */}
        <section style={{ marginTop: 24, textAlign: 'center' }}>
          <p style={{ fontSize: 11, color: 'var(--t-secondary)', marginBottom: 16, lineHeight: 1.5, padding: '0 20px' }}>{c.privateNote}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
            <button type="button" className="actor-secondary-action" onClick={() => navigate('/me/trends')} style={{ background: 'var(--s-raised)', border: '1px solid rgba(255,255,255,0.05)', padding: '12px 24px', borderRadius: 24, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--t-primary)', fontSize: 14, fontWeight: 800 }}>
              <Battery size={16} />
              {c.trend}
            </button>
            <div style={{ background: 'var(--sig-green)', padding: '12px 24px', borderRadius: 24, display: 'flex', alignItems: 'center', gap: 8, color: '#000', fontSize: 14, fontWeight: 900 }}>
              <ClipboardCheck size={16} />
              {c.locked}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
