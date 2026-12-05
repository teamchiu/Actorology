import { useState, type ChangeEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateProfile } from 'firebase/auth';
import { Camera, Clapperboard, Globe, HeartPulse, LogOut, Shield, User } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useI18nStore } from '../../i18n';
import { firebaseService } from '../../services/firebaseService';
import { useSettingsStore } from '../../stores/useSettingsStore';

const copy = {
  ko: {
    eyebrow: '개인 설정',
    title: '설정',
    account: '계정',
    production: '프로덕션',
    health: '건강 메모와 공유 범위',
    language: '언어',
    privacy: '개인정보 원칙',
    logout: '로그아웃',
    actor: '배우',
    staff: 'TEAM CHIU',
    trainer: 'TEAM CHIU',
    admin: '관리자',
    photoChange: '사진을 눌러 변경',
    photoSaving: '사진 저장 중...',
    photoSaved: '프로필 사진이 저장되었습니다.',
    photoTooLarge: '사진 파일은 5MB 이하로 올려 주세요.',
    photoFailed: '사진 저장에 실패했습니다. 다시 시도해 주세요.',
    productionSaved: '활성 프로덕션이 변경되었습니다.',
    productionFailed: '프로덕션 변경에 실패했습니다. 다시 시도해 주세요.',
    productionEmpty: '연결된 프로덕션이 없습니다. 관리자에게 프로덕션 배정을 요청해 주세요.',
    saving: '저장 중...',
    healthBody: '비공개 메모, 현장 참고사항, TEAM CHIU 공유 범위를 한 곳에서 관리합니다.',
    healthOpen: '건강 메모 열기',
    currentLanguage: '현재 언어',
    korean: '한국어',
    english: 'English',
    privacyBody: '배우의 Daily Check와 건강 메모는 본인과 승인된 TEAM CHIU 운영 화면에서만 사용됩니다. 다른 배우에게 공개하거나 순위 비교에 사용하지 않습니다.',
  },
  en: {
    eyebrow: 'Personal Settings',
    title: 'Settings',
    account: 'Account',
    production: 'Production',
    health: 'Health Notes and Sharing',
    language: 'Language',
    privacy: 'Privacy Principle',
    logout: 'Sign Out',
    actor: 'Actor',
    staff: 'TEAM CHIU',
    trainer: 'TEAM CHIU',
    admin: 'Admin',
    photoChange: 'Tap photo to change',
    photoSaving: 'Saving photo...',
    photoSaved: 'Profile photo saved.',
    photoTooLarge: 'Photo must be 5MB or smaller.',
    photoFailed: 'Could not save photo. Try again.',
    productionSaved: 'Active production changed.',
    productionFailed: 'Could not change production. Try again.',
    productionEmpty: 'No production is connected. Ask an admin to assign a production.',
    saving: 'Saving...',
    healthBody: 'Manage private notes, set reference, and TEAM CHIU sharing scope in one place.',
    healthOpen: 'Open Health Notes',
    currentLanguage: 'Current language',
    korean: 'Korean',
    english: 'English',
    privacyBody: 'Actor Daily Checks and health notes are used only for the actor and approved TEAM CHIU operational screens. They are not shown to other actors or used for ranking.',
  },
} as const;

function roleLabel(role: string | undefined, lang: 'ko' | 'en') {
  const c = copy[lang];
  if (role === 'admin') return c.admin;
  if (role === 'trainer') return c.trainer;
  if (role === 'staff') return c.staff;
  return c.actor;
}

function Section({ icon: Icon, title, children }: { icon: typeof User; title: string; children: ReactNode }) {
  return (
    <section className="settings-module premium-glass-card">
      <div className="settings-module-head">
        <Icon size={16} />
        <h2>{title}</h2>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const logout = useAuthStore((state) => state.logout);
  const activeProductionId = useSettingsStore((state) => state.activeProductionId);
  const setActiveProductionId = useSettingsStore((state) => state.setActiveProductionId);
  const { lang, setLang } = useI18nStore();
  const c = copy[lang];
  const [savingProductionId, setSavingProductionId] = useState('');
  const [message, setMessage] = useState('');
  const [messageTone, setMessageTone] = useState<'ok' | 'error'>('ok');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : []);
  const currentProductionId = activeProductionId || profile?.activeProductionId || '';

  const showMessage = (text: string, tone: 'ok' | 'error' = 'ok') => {
    setMessage(text);
    setMessageTone(tone);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleProductionChange = async (productionId: string) => {
    if (!productionId || productionId === currentProductionId || savingProductionId) return;
    setMessage('');
    setActiveProductionId(productionId);
    setSavingProductionId(productionId);
    try {
      if (user) await firebaseService.updateActiveProduction(productionId);
      showMessage(c.productionSaved);
    } catch {
      console.error('[SettingsPage] Failed to update active production.');
      setActiveProductionId(currentProductionId);
      showMessage(c.productionFailed, 'error');
    } finally {
      setSavingProductionId('');
    }
  };

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !user || !profile || uploadingPhoto) return;

    setMessage('');
    setUploadingPhoto(true);
    try {
      const photoURL = await firebaseService.uploadUserPhoto(user.uid, file);
      await firebaseService.syncUserProfile(user.uid, { photoURL });
      try {
        await updateProfile(user, { photoURL });
      } catch {
        console.warn('[SettingsPage] Auth profile photo sync skipped.');
      }
      useAuthStore.setState({ profile: { ...profile, photoURL } });
      showMessage(c.photoSaved);
    } catch (err: unknown) {
      const e = err as { message?: string };
      console.error('[SettingsPage] Photo upload failed.');
      showMessage(e?.message === 'IMAGE_TOO_LARGE' ? c.photoTooLarge : c.photoFailed, 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <main className="chiu-screen settings-screen settings-profile-screen" lang={lang}>
      <header className="settings-profile-header">
        <span>{c.eyebrow.toUpperCase()}</span>
        <h1>{c.title}</h1>
      </header>

      {message && (
        <div role={messageTone === 'error' ? 'alert' : 'status'} aria-live="polite" style={{
          padding: '12px 16px',
          borderRadius: 8,
          marginBottom: 24,
          fontSize: 13,
          fontWeight: 700,
          background: messageTone === 'error' ? 'rgba(255, 59, 92, 0.1)' : 'rgba(0, 214, 143, 0.1)',
          color: messageTone === 'error' ? 'var(--sig-red)' : 'var(--sig-green)',
          border: `1px solid ${messageTone === 'error' ? 'rgba(255, 59, 92, 0.2)' : 'rgba(0, 214, 143, 0.2)'}`,
          textAlign: 'center'
        }}>
          {message}
        </div>
      )}

      <div className="settings-profile-shell">
        <div className="settings-profile-account">
          <label className="settings-avatar-glow" title={c.photoChange} style={{ display: 'block', cursor: 'pointer' }}>
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={`${profile.displayName || '사용자'} 프로필`} className="settings-avatar-img" />
            ) : (
              <div className="settings-avatar-img" style={{ background: 'var(--s-void)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={36} color="var(--t-muted)" />
              </div>
            )}
            <div className="settings-avatar-camera">
              <Camera size={14} color="#fff" />
            </div>
            <input className="sr-only" aria-label={c.photoChange} type="file" accept="image/*" disabled={uploadingPhoto} onChange={handlePhotoUpload} />
          </label>
          <div style={{ marginTop: 24 }}>
            <h2 style={{ fontSize: 20, fontWeight: 900, margin: 0, color: 'var(--t-primary)' }}>{profile?.displayName || 'Actorology User'}</h2>
            <div className="settings-account-meta">
              <span style={{ fontSize: 13, color: 'var(--t-secondary)' }}>{roleLabel(profile?.role, lang)}</span>
              {profile?.email && <span className="settings-account-email" style={{ fontSize: 11, color: 'var(--t-muted)' }}>• {profile.email}</span>}
            </div>
            <div className="settings-photo-note">{uploadingPhoto ? c.photoSaving : c.photoChange}</div>
          </div>
        </div>

        <Section icon={Clapperboard} title={c.production}>
          {productionIds.length > 0 ? productionIds.map((productionId) => {
            const selected = productionId === currentProductionId;
            const saving = productionId === savingProductionId;
            return (
              <button
                key={productionId}
                type="button"
                disabled={!!savingProductionId}
                aria-pressed={selected}
                aria-busy={saving}
                onClick={() => handleProductionChange(productionId)}
                className="settings-module-row"
                style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
              >
                <span className="settings-module-label">{productionId}</span>
                <span className="settings-module-value" style={{ color: selected ? 'var(--sig-green)' : 'var(--t-muted)', fontWeight: selected ? 800 : 500 }}>
                  {saving ? c.saving : selected ? 'ON' : ''}
                </span>
              </button>
            );
          }) : (
            <div className="settings-module-row static">
              <span className="settings-module-label" style={{ color: 'var(--t-muted)' }}>{c.productionEmpty}</span>
            </div>
          )}
        </Section>

        <Section icon={HeartPulse} title={c.health}>
          <button
            type="button"
            className="settings-module-row"
            onClick={() => navigate('/me/health')}
            style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
          >
            <div>
              <div className="settings-module-label" style={{ marginBottom: 4 }}>{c.healthOpen}</div>
              <div className="settings-module-value" style={{ fontSize: 12 }}>{c.healthBody}</div>
            </div>
            <HeartPulse size={18} className="settings-row-icon" />
          </button>
        </Section>

        <Section icon={Globe} title={c.language}>
          <button
            type="button"
            className="settings-module-row"
            onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
            style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
          >
            <span className="settings-module-label">{c.currentLanguage}</span>
            <span className="settings-module-value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {lang === 'ko' ? c.korean : c.english}
              <b style={{ background: 'var(--s-raised)', padding: '2px 6px', borderRadius: 4, fontSize: 10 }}>{lang === 'ko' ? 'KO' : 'EN'}</b>
            </span>
          </button>
        </Section>

        <Section icon={Shield} title={c.privacy}>
          <div className="settings-module-row static">
            <p style={{ margin: 0, fontSize: 13, color: 'var(--t-muted)', lineHeight: 1.5 }}>{c.privacyBody}</p>
          </div>
        </Section>

        <div className="settings-logout-wrap">
          <button type="button" onClick={handleLogout} className="settings-logout-btn">
            <LogOut size={18} />
            {c.logout}
          </button>
        </div>
      </div>
    </main>
  );
}
