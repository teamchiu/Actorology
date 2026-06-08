import { useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { useI18nStore } from '../../i18n';
import { firebaseService } from '../../services/firebaseService';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { Camera, HeartPulse, LogOut, Globe, Shield, User, Clapperboard } from 'lucide-react';

function roleLabel(role?: string) {
  if (role === 'admin') return '관리자';
  if (role === 'staff') return '스태프';
  return '배우';
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof User;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="tactile-panel" style={{ padding: 20, marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <Icon size={17} color="var(--t-secondary)" />
        <h2 style={{ margin: 0, fontSize: 13, fontWeight: 850, color: 'var(--t-primary)' }}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, profile, logout } = useAuthStore();
  const { activeProductionId, setActiveProductionId } = useSettingsStore();
  const { lang, setLang } = useI18nStore();
  const [savingProductionId, setSavingProductionId] = useState('');
  const [message, setMessage] = useState('');
  const [shareDetailedPain, setShareDetailedPain] = useState(
    profile?.privacySettings?.shareDetailedPain ?? true
  );
  const [shareCoachingMessage, setShareCoachingMessage] = useState(
    profile?.privacySettings?.shareCoachingMessage ?? true
  );
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : []);
  const currentProductionId = activeProductionId || profile?.activeProductionId || '';

  const handleProductionChange = async (productionId: string) => {
    if (!productionId || productionId === currentProductionId || savingProductionId) return;
    setMessage('');
    setActiveProductionId(productionId);
    setSavingProductionId(productionId);
    try {
      if (user) await firebaseService.updateActiveProduction(user.uid, productionId);
      setMessage('활성 프로덕션이 변경되었습니다.');
    } catch (err) {
      console.error('[SettingsPage] Failed to update active production:', err);
      setActiveProductionId(currentProductionId);
      setMessage('프로덕션 변경에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setSavingProductionId('');
    }
  };

  const handlePrivacyToggle = async (key: 'shareDetailedPain' | 'shareCoachingMessage') => {
    if (!user || !profile || savingPrivacy) return;
    setMessage('');
    setSavingPrivacy(true);

    const nextPain = key === 'shareDetailedPain' ? !shareDetailedPain : shareDetailedPain;
    const nextCoaching = key === 'shareCoachingMessage' ? !shareCoachingMessage : shareCoachingMessage;

    try {
      const updatedPrivacy = {
        shareDetailedPain: nextPain,
        shareCoachingMessage: nextCoaching,
      };

      await firebaseService.syncUserProfile(user.uid, {
        ...profile,
        privacySettings: updatedPrivacy,
      });

      setShareDetailedPain(nextPain);
      setShareCoachingMessage(nextCoaching);

      useAuthStore.setState({
        profile: {
          ...profile,
          privacySettings: updatedPrivacy,
        },
      });

      setMessage('개인정보 공유 설정이 저장되었습니다.');
    } catch (err) {
      console.error('[SettingsPage] Privacy update failed:', err);
      setMessage('설정 저장에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setSavingPrivacy(false);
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
      await firebaseService.syncUserProfile(user.uid, {
        ...profile,
        photoURL,
      });

      useAuthStore.setState({
        profile: {
          ...profile,
          photoURL,
        },
      });

      setMessage('프로필 사진이 저장되었습니다.');
    } catch (err: any) {
      console.error('[SettingsPage] Photo upload failed:', err);
      setMessage(err?.message === 'IMAGE_TOO_LARGE'
        ? '사진 파일은 5MB 이하로 올려주세요.'
        : '사진 저장에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <div style={{
      padding: '82px 20px 120px',
      background: 'linear-gradient(180deg, rgba(216,211,201,0.055) 0%, rgba(5,5,7,0) 260px)',
      minHeight: '100vh',
      color: 'var(--t-primary)',
    }}>
      <header style={{ marginBottom: 28 }}>
        <span className="instrument-label">개인 설정</span>
        <h1 style={{ fontSize: 30, fontWeight: 520, margin: '8px 0 0' }}>설정</h1>
      </header>

      <Section icon={User} title="계정">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <label
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              display: 'grid',
              placeItems: 'center',
              background: 'linear-gradient(180deg, rgba(248,247,243,0.11), rgba(248,247,243,0.035))',
              border: '1px solid rgba(248,247,243,0.12)',
              overflow: 'hidden',
              position: 'relative',
              cursor: uploadingPhoto ? 'wait' : 'pointer',
              flexShrink: 0,
            }}
            title="프로필 사진 변경"
          >
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <User size={21} color="var(--t-primary)" />
            )}
            <span
              style={{
                position: 'absolute',
                right: 3,
                bottom: 3,
                width: 20,
                height: 20,
                borderRadius: 7,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(5,5,7,0.78)',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            >
              <Camera size={11} color="var(--t-primary)" />
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploadingPhoto}
              onChange={handlePhotoUpload}
              style={{ display: 'none' }}
            />
          </label>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 760 }}>{profile?.displayName || 'Actorology User'}</div>
            <div style={{ fontSize: 12, color: 'var(--t-muted)', marginTop: 4 }}>{roleLabel(profile?.role)}</div>
            {profile?.email && (
              <div style={{ fontSize: 11, color: 'rgba(248,247,243,0.32)', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile.email}
              </div>
            )}
            <div style={{ fontSize: 10, color: 'var(--t-muted)', marginTop: 5 }}>
              {uploadingPhoto ? '사진 저장 중...' : '사진을 눌러 변경'}
            </div>
          </div>
        </div>
      </Section>

      <Section icon={Clapperboard} title="활성 프로덕션">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {productionIds.length > 0 ? productionIds.map((productionId) => {
            const selected = productionId === currentProductionId;
            const saving = productionId === savingProductionId;
            return (
              <button
                key={productionId}
                disabled={!!savingProductionId}
                onClick={() => handleProductionChange(productionId)}
                className={`tactile-control ${selected ? 'is-active' : ''}`}
                style={{
                  width: '100%',
                  minHeight: 46,
                  padding: '0 14px',
                  textAlign: 'left',
                  cursor: savingProductionId ? 'wait' : 'pointer',
                  opacity: savingProductionId && !saving ? 0.5 : 1,
                  fontSize: 12,
                  fontWeight: 850,
                }}
              >
                {saving ? '저장 중...' : productionId}
              </button>
            );
          }) : (
            <p style={{ margin: 0, fontSize: 12, color: 'var(--t-muted)', lineHeight: 1.55 }}>
              연결된 프로덕션이 없습니다. 관리자에게 프로덕션 배정을 요청하세요.
            </p>
          )}
          {message && (
            <div style={{
              fontSize: 11,
              color: message.includes('실패') ? 'var(--c-reset)' : 'var(--c-peak)',
              lineHeight: 1.45,
              marginTop: 4,
            }}>
              {message}
            </div>
          )}
        </div>
      </Section>

      <Section icon={HeartPulse} title="건강 프로필">
        <button
          type="button"
          onClick={() => navigate('/me/health')}
          className="tactile-control"
          style={{
            width: '100%',
            minHeight: 54,
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span>
            <span style={{ display: 'block', fontSize: 13, fontWeight: 900, color: 'var(--t-primary)' }}>
              초기 건강상태와 히스토리 관리
            </span>
            <span style={{ display: 'block', marginTop: 4, fontSize: 11, color: 'var(--t-muted)', lineHeight: 1.45 }}>
              병력, 복용약, 병원 방문 기록과 공개 범위를 설정합니다.
            </span>
          </span>
          <HeartPulse size={17} color="var(--c-peak)" />
        </button>
      </Section>

      <Section icon={Globe} title="언어">
        <button
          type="button"
          onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
          className="tactile-control"
          style={{
            width: '100%',
            minHeight: 48,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 850,
          }}
        >
          현재 언어: {lang === 'ko' ? '한국어' : 'English'}
        </button>
      </Section>

      {profile?.role === 'actor' && (
        <Section icon={Shield} title="데이터 공유 동의">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              disabled={savingPrivacy}
              onClick={() => handlePrivacyToggle('shareDetailedPain')}
              className={`tactile-control ${shareDetailedPain ? 'is-active' : ''}`}
              style={{
                width: '100%',
                minHeight: 48,
                padding: '0 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 850,
              }}
            >
              <span>상세 통증 부위 공유</span>
              <span style={{ color: shareDetailedPain ? 'var(--c-peak)' : 'var(--t-muted)', fontSize: 12, fontWeight: 900 }}>
                {shareDetailedPain ? '공유 중' : '비공개'}
              </span>
            </button>
            <button
              type="button"
              disabled={savingPrivacy}
              onClick={() => handlePrivacyToggle('shareCoachingMessage')}
              className={`tactile-control ${shareCoachingMessage ? 'is-active' : ''}`}
              style={{
                width: '100%',
                minHeight: 48,
                padding: '0 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 850,
              }}
            >
              <span>상세 코칭 피드백 공유</span>
              <span style={{ color: shareCoachingMessage ? 'var(--c-peak)' : 'var(--t-muted)', fontSize: 12, fontWeight: 900 }}>
                {shareCoachingMessage ? '공유 중' : '비공개'}
              </span>
            </button>
          </div>
        </Section>
      )}

      <Section icon={Shield} title="개인정보 방침">
        <p style={{ margin: 0, fontSize: 12, color: 'var(--t-secondary)', lineHeight: 1.65 }}>
          컨디션 데이터는 본인과 승인된 스태프만 볼 수 있습니다. 다른 배우에게 공개되지 않으며,
          부상 이력과 관리 기록은 프로덕션 건강 관리 목적에만 사용됩니다.
        </p>
      </Section>

      <button
        onClick={() => logout()}
        style={{
          width: '100%',
          minHeight: 52,
          borderRadius: 8,
          border: '1px solid rgba(255,116,137,0.18)',
          background: 'rgba(255,116,137,0.045)',
          color: 'rgba(255,116,137,0.86)',
          fontWeight: 900,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          cursor: 'pointer',
        }}
      >
        <LogOut size={17} /> 로그아웃
      </button>
    </div>
  );
}
