import { CalendarDays, ClipboardCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useI18nStore } from '../../i18n';
import { useAuthStore } from '../../stores/useAuthStore';
import type { DayMetrics } from '../../utils/scienceEngine';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

interface TodayDashboardProps {
  today: DayMetrics | null;
  history?: DayMetrics[];
}

const answerFields = [
  ['perceivedRecovery', '회복감', 'Perceived recovery'],
  ['fatigue', '피로', 'Fatigue'],
  ['mentalTension', '긴장', 'Mental tension'],
  ['energyLevel', '에너지', 'Energy'],
  ['focusArea', '확인 부위', 'Area to check'],
  ['sceneDemand', '촬영 부하 응답', 'Scene-demand response'],
] as const;

export default function TodayDashboard({ today, history = [] }: TodayDashboardProps) {
  const navigate = useNavigate();
  const lang = useI18nStore((state) => state.lang);
  const profile = useAuthStore((state) => state.profile);
  const start = () => navigate(profile?.consentVersion === 'v1' ? '/me/checkin' : '/me/consent');
  const submittedDates = history.filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date)).map((item) => item.date);

  return (
    <main className="actor-home-screen" lang={lang} data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="actor-home">
        <header className="actor-home-header">
          <div>
            <span>{lang === 'ko' ? '레거시 설문 기록' : 'Legacy questionnaire record'}</span>
            <h1>{lang === 'ko' ? '오늘' : 'Today'}</h1>
          </div>
          <div className="actor-date-pill"><CalendarDays size={14} />{new Date().toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US')}</div>
        </header>

        {!today ? (
          <section className="premium-glass-card" style={{ padding: 24 }}>
            <ClipboardCheck size={24} />
            <h2>{lang === 'ko' ? '오늘 제출된 기록이 없습니다' : 'No submission today'}</h2>
            <p>{lang === 'ko' ? '기존 v1 설문의 직접 응답만 기록합니다.' : 'Only direct responses to the legacy v1 questionnaire are recorded.'}</p>
            <button type="button" className="whoop-primary-btn" onClick={start}>{lang === 'ko' ? '데일리 체크 시작' : 'Start Daily Check'}</button>
          </section>
        ) : (
          <section className="premium-glass-card" style={{ padding: 24 }} aria-labelledby="legacy-record-title">
            <span style={{ color: 'var(--t-muted)', fontSize: 12, fontWeight: 800 }}>LEGACY QUESTIONNAIRE · v1</span>
            <h2 id="legacy-record-title">{lang === 'ko' ? '오늘 제출한 직접 응답' : "Today's direct responses"}</h2>
            <p>{lang === 'ko'
              ? '복합 점수, 위험 등급, 촬영 적합성 판단은 표시하지 않습니다.'
              : 'Composite scores, risk grades, and filming-suitability decisions are not displayed.'}</p>
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
              {answerFields.map(([key, ko, en]) => (
                <div key={key} className="premium-glass-card" style={{ padding: 16 }}>
                  <dt style={{ color: 'var(--t-muted)', fontSize: 12 }}>{lang === 'ko' ? ko : en}</dt>
                  <dd style={{ margin: '6px 0 0', fontWeight: 800 }}>{String(today.answers[key] ?? '-')}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section className="premium-glass-card" style={{ padding: 20, marginTop: 16 }}>
          <h2>{lang === 'ko' ? '최근 제출 기록' : 'Recent submissions'}</h2>
          <p>{lang === 'ko' ? `${submittedDates.length}건의 레거시 기록` : `${submittedDates.length} legacy records`}</p>
          <button type="button" className="actor-secondary-action" onClick={() => navigate('/me/trends')}>
            {lang === 'ko' ? '기록 목록 보기' : 'View record list'}
          </button>
        </section>
      </div>
    </main>
  );
}
