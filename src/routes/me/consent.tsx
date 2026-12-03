import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Info, Users, Activity } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { firebaseService } from '../../services/firebaseService';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useT, useI18nStore } from '../../i18n';

import { CONSENT_VERSION, NOTICE_VERSION, PRIVACY_VERSION } from '../../constants/consent';

export default function ConsentScreen() {
  const navigate = useNavigate();
  const t = useT();
  const lang = useI18nStore((state) => state.lang);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleAgree() {
    if (!agreed || !user || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const acceptedAt = new Date().toISOString();
      const projectId = activeProductionId || profile?.activeProductionId || null;
      await firebaseService.saveConsentRecord(user.uid, {
        id: CONSENT_VERSION,
        userId: user.uid,
        projectId,
        consentType: 'daily_check_privacy',
        consentVersion: CONSENT_VERSION,
        noticeVersion: NOTICE_VERSION,
        privacyVersion: PRIVACY_VERSION,
        accepted: true,
        acceptedAt,
        locale: lang,
        dataScope: 'daily_check_metrics',
        sharingScope: 'team_chiu_identified_operational_production_aggregate_anonymous',
        appVersion: '1.0.0',
      });
      useAuthStore.setState({
        profile: {
          ...(profile || { id: user.uid, role: 'actor', status: 'pending' }),
          consentVersion: CONSENT_VERSION,
          consentAcceptedAt: acceptedAt,
          noticeVersion: NOTICE_VERSION,
          privacyVersion: PRIVACY_VERSION,
        },
      });
      navigate('/me/checkin', { replace: true });
    } catch {
      console.error('Consent save failed.');
      setError(lang === 'ko'
        ? '동의 저장에 실패했습니다. 계정 승인 상태 또는 Firestore 권한 설정을 확인해 주세요.'
        : 'Failed to save consent. Please check account approval or Firestore permissions.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleDecline() {
    alert(t('consent.decline_alert'));
    navigate('/me/today', { replace: true });
  }

  return (
    <main className="chiu-screen whoop-screen consent-screen" lang={lang}>
      <div className="chiu-page whoop-page consent-page">
        <h1 className="consent-title">
          {t('consent.title')}
        </h1>

        <div className="consent-stack">
          
          {/* Card 1: Intro */}
          <section className="actor-glass-panel consent-card">
            <div className="consent-card-head">
              <Info size={20} />
              <h2>
                {t('consent.intro_title')}
              </h2>
            </div>
            <p className="consent-card-copy">
              {t('consent.intro_desc')}
            </p>
          </section>

          {/* Card 2: Data Collection */}
          <section className="actor-glass-panel consent-card">
            <div className="consent-card-head">
              <Activity size={20} />
              <h2>
                {t('consent.data_title')}
              </h2>
            </div>
            <p className="consent-card-copy">
              {t('consent.data_desc')}
            </p>
            <p className="consent-card-note">
              * {t('consent.no_medical')}
            </p>
          </section>

          {/* Card 3: Sharing Scope */}
          <section className="actor-glass-panel consent-card">
            <div className="consent-card-head">
              <Users size={20} />
              <h2>
                {t('consent.sharing_title')}
              </h2>
            </div>
            <ul className="consent-list">
              <li>
                <span>•</span>
                <span>{t('consent.sharing_actor')}</span>
              </li>
              <li>
                <span>•</span>
                <span>{t('consent.sharing_staff')}</span>
              </li>
              <li>
                <span>•</span>
                <span>{t('consent.sharing_production')}</span>
              </li>
            </ul>
          </section>
        </div>

        {error && (
          <div className="auth-error consent-error">
            {error}
          </div>
        )}

      </div>

      {/* Bottom Sticky Action Area */}
      <div className="consent-action-dock">
        <label className="consent-check-row">
          <input 
            type="checkbox" 
            checked={agreed} 
            onChange={(e) => setAgreed(e.target.checked)} 
            className="consent-checkbox"
          />
          <span>
            {t('consent.agree_checkbox')}
          </span>
        </label>
        
        <div className="consent-action-buttons">
          <button 
            type="button" 
            className="whoop-primary-btn" 
            onClick={handleAgree} 
            disabled={!agreed || submitting}
            style={{ opacity: agreed ? 1 : 0.5 }}
          >
            <ShieldCheck size={16} />
            {submitting ? '...' : t('consent.btn_agree')}
          </button>
          
          <button 
            type="button" 
            onClick={handleDecline}
            className="consent-decline-btn"
          >
            {t('consent.btn_decline')}
          </button>
        </div>
      </div>
    </main>
  );
}
