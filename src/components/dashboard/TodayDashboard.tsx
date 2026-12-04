import { useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { AlertCircle, ArrowUpRight, CalendarDays, ClipboardCheck, Clock3, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18nStore } from '../../i18n';
import { useAuthStore } from '../../stores/useAuthStore';
import type { DayMetrics } from '../../utils/scienceEngine';
import { GOVERNANCE_FLAGS } from '../../constants/governance';
import { ChiuPerformanceTheme } from '../ui/ChiuPerformanceTheme';

export interface TodayDashboardProps {
  today: Pick<DayMetrics, 'date'> | DayMetrics | null;
  history?: Array<Pick<DayMetrics, 'date'>> | DayMetrics[];
  loading?: boolean;
  pending?: boolean;
  failed?: boolean;
  canStartWithoutStatus?: boolean;
  hasDraft?: boolean;
  onRefresh?: () => void;
  syncing?: boolean;
  retryRequired?: boolean;
  dateReviewRequired?: boolean;
}

const mobilityGuides = [
  { id: 'neck', name: { ko: '목', en: 'Neck' }, minutes: 3, x: 50, y: 17,
    text: { ko: '턱을 뒤로 가볍게 당기는 동작 10회와 흉추 신전 스트레칭.', en: 'Ten gentle chin tucks followed by a thoracic extension stretch.' } },
  { id: 'shoulder', name: { ko: '어깨', en: 'Shoulders' }, minutes: 5, x: 67, y: 23,
    text: { ko: '가벼운 밴드 외회전 15회와 가슴 열기 스트레칭.', en: 'Fifteen light band external rotations followed by a chest-opening stretch.' } },
  { id: 'back', name: { ko: '허리', en: 'Lower back' }, minutes: 4, x: 50, y: 42,
    text: { ko: '캣·카멜 8회와 버드독 양쪽 각각 6회.', en: 'Eight cat–camel movements and six bird dogs on each side.' } },
  { id: 'hips', name: { ko: '골반·둔근', en: 'Hips' }, minutes: 4, x: 59, y: 51,
    text: { ko: '반무릎 자세에서 장요근 스트레칭 40초와 둔근 브릿지 12회.', en: 'A 40-second half-kneeling hip flexor stretch and 12 glute bridges.' } },
  { id: 'thigh', name: { ko: '대퇴부', en: 'Thighs' }, minutes: 4, x: 42, y: 64,
    text: { ko: '대퇴부 폼롤링과 서서 하는 대퇴사두근 스트레칭.', en: 'Thigh foam rolling followed by a standing quadriceps stretch.' } },
] as const;

export default function TodayDashboard({
  today, history, loading = false, pending = false, failed = false, hasDraft = false,
  canStartWithoutStatus = false,
  onRefresh,
}: TodayDashboardProps) {
  const navigate = useNavigate();
  const lang = useI18nStore((state) => state.lang);
  const consentVersion = useAuthStore((state) => state.profile?.consentVersion);
  const productionLabel = useAuthStore((state) => state.offlineContext?.productionLabel);
  const [showHistory, setShowHistory] = useState(false);
  const [guideIndex, setGuideIndex] = useState(0);
  const guideTitle = useRef<HTMLHeadingElement>(null);
  const ko = lang === 'ko';
  const start = () => navigate(consentVersion === 'v1' ? '/me/checkin' : '/me/consent');
  const dates = Array.from(new Set((history ?? []).map((item) => item.date).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))));
  const guide = mobilityGuides[guideIndex];
  const minutes = (amount: number) => ko ? `${amount}분` : `${amount} min`;
  const actionLabel = hasDraft ? (ko ? '이어하기' : 'Continue') : (ko ? '오늘 체크 시작' : 'Start today’s check');

  return (
    <ChiuPerformanceTheme>
    <main className="actor-home-screen actor-vitality-root chiu-performance-today" lang={lang}
      data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="actor-vitality-phone">
        <header className="actor-vitality-header">
          <div className="actor-vitality-brand">
            <span className="actor-vitality-subbrand">ACTOR VITALITY · TEAM CHIU</span>
            <h1 className="actor-vitality-title">{ko ? '오늘' : 'Today'}</h1>
          </div>
          {productionLabel && <span className="actor-vitality-status-pill">{productionLabel}</span>}
        </header>

        <section className="actor-vitality-arc-hero" aria-label={ko ? '아침 체크 상태' : 'Morning check status'}>
          <div className="chiu-check-heading">
            <span><CalendarDays size={15} aria-hidden="true" />{ko ? '아침 체크인' : 'Morning check-in'}</span>
            <p>{ko ? '자가 보고 기록 · 약 30초' : 'Self-reported · about 30 seconds'}</p>
          </div>

          <div className="actor-vitality-action-area">
            {loading ? (
              <div className="actor-vitality-state-card">
                <h2>{ko ? '오늘 기록을 확인하고 있어요' : 'Checking today’s record'}</h2>
                <div className="actor-pilot__skeleton" aria-hidden="true" />
                <p role="status">{ko ? '잠시만 기다려 주세요.' : 'Please wait a moment.'}</p>
              </div>
            ) : pending ? (
              <div className="actor-vitality-state-card is-pending">
                <Clock3 size={22} aria-hidden="true" />
                <h2>{ko ? '기기에 안전하게 저장됨' : 'Saved securely on this device'}</h2>
                <p>{ko ? '다시 연결되면 제출 여부를 확인해요.' : 'We’ll verify submission when you reconnect.'}</p>
              </div>
            ) : failed ? (
              <div className="actor-vitality-state-card is-error">
                <AlertCircle size={22} aria-hidden="true" />
                <h2>{ko ? '기록을 불러오지 못했어요' : 'Could not load record'}</h2>
                <p>{ko ? '연결 상태를 확인하고 다시 시도해 주세요.' : 'Check your connection and try again.'}</p>
                {canStartWithoutStatus && <Button variant="primary" className="chiu-performance-action"
                  label={actionLabel} icon={<ClipboardCheck size={17} aria-hidden="true" />} onClick={start} />}
                {onRefresh && <Button variant="secondary" className="chiu-performance-secondary"
                  label={ko ? '다시 확인' : 'Retry'} icon={<RefreshCw size={16} aria-hidden="true" />} onClick={onRefresh} />}
              </div>
            ) : today ? (
              <div className="actor-vitality-state-card is-completed">
                <h2>{ko ? '오늘 체크 완료' : 'Today’s check is complete'}</h2>
                <h3>{ko ? '오늘 제출한 직접 응답' : 'Today’s direct responses'}</h3>
                <p className="actor-vitality-disclaimer">{ko
                  ? '복합 점수, 위험 등급, 촬영 적합성 판단은 표시하지 않습니다.'
                  : 'Composite scores, risk grades, and filming-suitability decisions are not displayed.'}</p>
              </div>
            ) : (
              <Button variant="primary" className="chiu-performance-action" label={actionLabel}
                icon={<ClipboardCheck size={17} aria-hidden="true" />} onClick={start} />
            )}
          </div>
          <Link to="/me/trends" className="whoop-streak-banner">
            <div><strong>{history === undefined ? (ko ? '최근 제출 기록' : 'Recent submissions')
              : ko ? `최근 기록 ${dates.length}건` : `${dates.length} recent submissions`}</strong><br />
              <small>{ko ? '변화 및 주간 기록 보기' : 'View trends and weekly records'}</small></div>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </section>

        <section className="actor-vitality-recovery-focus" aria-labelledby="actor-mobility-title">
          <div className="actor-vitality-section-header">
            <h3 id="actor-mobility-title" ref={guideTitle} tabIndex={-1}>{ko ? '부위별 움직임 가이드' : 'Mobility guide'}</h3>
          </div>
          <div className="actor-vitality-body-frame">
            <div className="actor-vitality-grid-bg" />
            <div className="actor-vitality-body-img-wrap">
              <img src="/assets/bodymap/body_anterior.png" alt="" width="683" height="1024" className="actor-vitality-body-img" />
            </div>
            {mobilityGuides.map((region, index) => (
              <div key={region.id} className="actor-vitality-node-group" style={{ top: `${region.y}%`, left: `${region.x}%` }}>
                <button type="button" className={`actor-vitality-dot-btn${index === guideIndex ? ' is-active' : ''}`}
                  aria-label={region.name[lang]} aria-pressed={index === guideIndex} onClick={() => setGuideIndex(index)}>
                  <span className="actor-vitality-dot-core" />
                </button>
              </div>
            ))}
          </div>
          <div className="actor-vitality-hint" aria-live="polite">
            <strong>{guide.name[lang]} · {minutes(guide.minutes)}</strong>
            <p>{guide.text[lang]}</p>
          </div>
        </section>

        <section className="actor-vitality-rituals-section">
          <div className="actor-vitality-section-header"><h3>{ko ? '자주 쓰는 가이드' : 'Common guides'}</h3></div>
          <div className="actor-vitality-rituals-scroll">
            {[0, 1, 3].map((index) => (
              <button className="actor-vitality-ritual-card" key={mobilityGuides[index].id} type="button"
                onClick={() => { setGuideIndex(index); guideTitle.current?.focus(); }}>
                <strong className="actor-vitality-ritual-title">{mobilityGuides[index].name[lang]}</strong>
                <span className="actor-vitality-ritual-meta">{minutes(mobilityGuides[index].minutes)}</span>
              </button>
            ))}
          </div>
        </section>

        <footer className="actor-vitality-footer">
          {history === undefined ? <Link className="actor-vitality-secondary-btn" to="/me/trends">
            <CalendarDays size={16} aria-hidden="true" />
            {ko ? '최근 기록 보기' : 'View recent records'}
          </Link> : <>
          <button className="actor-vitality-secondary-btn" type="button" aria-expanded={showHistory}
            aria-controls="actor-recent-records" onClick={() => setShowHistory(!showHistory)}>
            <CalendarDays size={16} aria-hidden="true" />
            {ko ? '최근 기록 보기' : 'View recent records'}
            <Badge label={dates.length} />
          </button>
          <div id="actor-recent-records" className="actor-vitality-history-drawer" hidden={!showHistory}>
            {dates.length ? <ul className="actor-vitality-history-list">{dates.map((date) => (
              <li className="actor-vitality-history-item" key={date}>
                <time className="actor-vitality-date-text" dateTime={date}>{date}</time>
                <span className="actor-vitality-submitted-badge">{ko ? '제출됨' : 'Submitted'}</span>
              </li>
            ))}</ul> : <p className="actor-vitality-empty-p">{ko ? '아직 제출 기록이 없어요.' : 'No submitted records yet.'}</p>}
          </div></>}
        </footer>
      </div>
    </main>
    </ChiuPerformanceTheme>
  );
}
