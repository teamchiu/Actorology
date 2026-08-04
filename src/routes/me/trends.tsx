import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Shield } from 'lucide-react';
import { firebaseService } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useI18nStore } from '../../i18n';
import type { DayMetrics } from '../../utils/scienceEngine';
import { GOVERNANCE_FLAGS } from '../../constants/governance';

export default function TrendsPage() {
  const navigate = useNavigate();
  const lang = useI18nStore((state) => state.lang);
  const { user, profile } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const [history, setHistory] = useState<DayMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState<7 | 14 | 28>(28);

  useEffect(() => {
    if (profile?.role === 'actor' && profile.consentVersion !== 'v1') navigate('/me/consent', { replace: true });
  }, [navigate, profile?.consentVersion, profile?.role]);

  useEffect(() => {
    let cancelled = false;
    if (!user) { setLoading(false); return; }
    setLoading(true);
    firebaseService.getRecentCheckins(user.uid, activeProductionId, 90)
      .then((data) => { if (!cancelled) setHistory(data.filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date))); })
      .catch(() => { if (!cancelled) setError(lang === 'ko' ? '기록을 불러오지 못했습니다.' : 'Could not load records.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeProductionId, lang, user]);

  const records = useMemo(() => history.slice(-period).reverse(), [history, period]);

  return (
    <main className="trend-screen" lang={lang} data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <header className="trend-header">
        <span>{lang === 'ko' ? '레거시 설문' : 'Legacy questionnaire'}</span>
        <h1>{lang === 'ko' ? '직접 응답 기록' : 'Direct response records'}</h1>
        <p>{lang === 'ko' ? '계산된 추세나 예측 없이 날짜별 원응답만 표시합니다.' : 'Direct responses are listed by date without calculated trends or predictions.'}</p>
        <div className="trend-period-tabs" role="group" aria-label="Record period">
          {[7, 14, 28].map((value) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value as 7 | 14 | 28)}>{value}D</button>)}
        </div>
      </header>
      {loading ? <div className="skeleton" style={{ height: 180 }} /> : error ? (
        <section className="trend-empty"><Shield size={32} /><p>{error}</p></section>
      ) : records.length === 0 ? (
        <section className="trend-empty"><CalendarDays size={32} /><p>{lang === 'ko' ? '표시할 제출 기록이 없습니다.' : 'No submitted records.'}</p></section>
      ) : (
        <div className="trend-stack">
          {records.map((day) => <article key={day.date} className="premium-glass-card" style={{ padding: 18 }}>
            <strong>{day.date}</strong>
            <p>v1 · {lang === 'ko' ? '직접 응답' : 'direct responses'}</p>
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div><dt>{lang === 'ko' ? '피로' : 'Fatigue'}</dt><dd>{day.answers.fatigue}</dd></div>
              <div><dt>{lang === 'ko' ? '긴장' : 'Tension'}</dt><dd>{day.answers.mentalTension}</dd></div>
              <div><dt>{lang === 'ko' ? '에너지' : 'Energy'}</dt><dd>{day.answers.energyLevel}</dd></div>
              <div><dt>{lang === 'ko' ? '회복감' : 'Perceived recovery'}</dt><dd>{day.answers.perceivedRecovery}</dd></div>
              <div><dt>{lang === 'ko' ? '확인 부위' : 'Area'}</dt><dd>{day.answers.focusArea}</dd></div>
              <div><dt>{lang === 'ko' ? '촬영 부하 응답' : 'Scene demand'}</dt><dd>{day.answers.sceneDemand}</dd></div>
            </dl>
          </article>)}
        </div>
      )}
    </main>
  );
}
