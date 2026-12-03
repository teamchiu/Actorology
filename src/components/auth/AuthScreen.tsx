import { useState, type FormEvent, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { ChiuPerformanceTheme } from '../ui/ChiuPerformanceTheme';
import { useAuthStore } from '../../stores/useAuthStore';
import { useI18nStore } from '../../i18n';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../firebase/config';

function getFriendlyErrorMessage(error: unknown, lang: 'ko' | 'en'): string {
  const e = error as { code?: string; message?: string };
  const code = e?.code || e?.message || '';
  const ko = {
    emailExists: '이미 가입된 이메일입니다. 로그인으로 접속해 주세요.',
    weakPassword: '비밀번호는 최소 6자 이상이어야 합니다.',
    invalidEmail: '올바른 이메일 형식이 아닙니다.',
    userNotFound: '등록된 계정이 없습니다. 먼저 접근 요청을 진행해 주세요.',
    server: '계정 확인 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
    invalidLogin: '이메일 또는 비밀번호가 맞지 않습니다.',
    many: '로그인 시도가 많아 잠시 제한되었습니다. 조금 뒤 다시 시도해 주세요.',
    fallback: '인증에 실패했습니다. 다시 시도해 주세요.',
  };
  const en = {
    emailExists: 'This email is already registered. Please sign in.',
    weakPassword: 'Password must be at least 6 characters.',
    invalidEmail: 'Enter a valid email address.',
    userNotFound: 'No account is registered. Please request access first.',
    server: 'Could not reach the account check server. Try again shortly.',
    invalidLogin: 'Email or password is incorrect.',
    many: 'Too many attempts. Please try again later.',
    fallback: 'Authentication failed. Please try again.',
  };
  const c = lang === 'ko' ? ko : en;
  if (code.includes('auth/email-already-in-use')) return c.emailExists;
  if (code.includes('auth/weak-password')) return c.weakPassword;
  if (code.includes('auth/invalid-email')) return c.invalidEmail;
  if (code.includes('auth/user-not-found')) return c.userNotFound;
  if (code.includes('auth/email-check-unavailable')) return c.server;
  if (code.includes('auth/invalid-login')) return c.invalidLogin;
  if (code.includes('auth/wrong-password') || code.includes('auth/invalid-credential')) return c.invalidLogin;
  if (code.includes('auth/too-many-requests')) return c.many;
  return e?.message || c.fallback;
}

function AuthField({
  label,
  icon,
  type,
  placeholder,
  value,
  onChange,
  name,
  autoComplete,
  inputMode,
}: {
  label: string;
  icon: ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  name: string;
  autoComplete: string;
  inputMode?: 'text' | 'email' | 'numeric';
}) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <div>
        {icon}
        <input
          type={type}
          name={name}
          autoComplete={autoComplete}
          inputMode={inputMode}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
        />
      </div>
    </label>
  );
}

function ModeButton({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`auth-mode-btn ${active ? 'is-active' : ''}`}>
      {children}
    </button>
  );
}

const copy = {
  ko: {
    eyebrow: 'TEAM CHIU',
    title: '오늘의 컨디션을 조용히 기록합니다',
    body: '30초 체크인으로 배우 본인의 상태를 정리하고, 승인된 TEAM CHIU 운영진만 필요한 현장 신호를 확인합니다.',
    start: '본인 확인',
    login: '로그인',
    signup: '접근 요청',
    actor: '배우',
    staff: 'TEAM CHIU',
    accountType: '가입 유형',
    actorDescription: '데일리 체크와 개인 기록을 사용합니다.',
    staffDescription: '현장 모니터와 리포트 접근을 요청합니다.',
    name: '이름',
    namePh: '이름 입력',
    production: '프로덕션',
    productionPh: '프로덕션명 입력',
    email: '이메일',
    emailPh: '이메일 입력',
    password: '비밀번호',
    passwordPh: '비밀번호 입력',
    loginSubmit: '본인 확인',
    signupSubmit: '접근 요청',
    loading: '확인 중',
    footer: '배우의 기록은 본인과 승인된 TEAM CHIU 운영 화면에서만 사용됩니다.',
    landingKicker: '촬영 전 컨디션 체크',
    signupNote: '가입 유형을 선택해 접근을 요청해 주세요. 모든 계정은 담당자 확인 후 활성화됩니다.',
    landingLead: '촬영장 앞에서 필요한 건 점수가 아니라, 오늘을 안전하게 시작할 수 있는 조용한 신호입니다.',
    trusted: '승인된 현장만 접근',
    private: '개인 기록 보호',
    fast: '30초 체크인',
    signalTitle: '오늘 현장 브리프',
    signalBody: '미체크 1명 · 우선 확인 2명',
    actorSignal: '배우 화면',
    actorSignalBody: '상태 정리와 추천 리셋만 표시',
    staffSignal: 'TEAM CHIU 화면',
    staffSignalBody: '이름, 미체크, 우선 확인 배우를 운영용으로 확인',
  },
  en: {
    eyebrow: 'TEAM CHIU',
    title: 'A quiet condition check before the set day starts',
    body: 'Actors log a 30-second self-check, and only approved TEAM CHIU operators see the field signals needed for support.',
    start: 'Sign In',
    login: 'Sign In',
    signup: 'Request Access',
    actor: 'Actor',
    staff: 'TEAM CHIU',
    accountType: 'Account type',
    actorDescription: 'Use daily checks and your personal records.',
    staffDescription: 'Request access to field monitoring and reports.',
    name: 'Name',
    namePh: 'Enter your name',
    production: 'Production',
    productionPh: 'Enter production name',
    email: 'Email',
    emailPh: 'Enter email',
    password: 'Password',
    passwordPh: 'Enter password',
    loginSubmit: 'Sign In',
    signupSubmit: 'Request Access',
    loading: 'Checking',
    footer: 'Actor records are used only for the actor and approved TEAM CHIU operational screens.',
    landingKicker: 'PRIVATE SET READINESS OS',
    signupNote: 'Choose an account type to request access. Every account is activated after review.',
    landingLead: 'Before call time, the right signal is not a score. It is a calm way to start the day with care.',
    trusted: 'Approved access only',
    private: 'Private actor records',
    fast: '30-second check-in',
    signalTitle: 'Today’s Set Brief',
    signalBody: '1 missing · 2 priority checks',
    actorSignal: 'Actor View',
    actorSignalBody: 'Self-record, status language, and recommended resets only',
    staffSignal: 'TEAM CHIU View',
    staffSignalBody: 'Names, missing check-ins, and priority actors for operations',
  },
} as const;

function Landing({ onStart, lang }: { onStart: () => void; lang: 'ko' | 'en' }) {
  const c = copy[lang];
  return (
    <motion.main
      key="landing"
      className="auth-screen auth-landing"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(10px)', scale: 0.95 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.header
        className="auth-brand auth-landing-brand"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <strong>ACTOROLOGY</strong>
          <span style={{ letterSpacing: '0.2em', opacity: 0.6 }}>{c.eyebrow}</span>
        </div>
      </motion.header>

      <section className="auth-landing-hero">
        <motion.div
          className="auth-character-stage"
          aria-hidden="true"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.18, duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="auth-character-glow" />
          <motion.img
            src="/trainer-character.webp"
            alt="TEAM CHIU Athletic Trainer"
            className="auth-character-img"
            width="720"
            height="1280"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <span className="auth-character-reflection" />
          <span className="auth-character-pulse" />
          <div className="auth-character-status">
            <span><i /> {lang === 'ko' ? '준비됨' : 'READY'}</span>
            <strong>{c.fast}</strong>
          </div>
        </motion.div>

        <div className="auth-landing-content">
          <motion.div
            className="auth-character-copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="auth-hero-kicker">{c.landingKicker}</span>
            <h1>{c.title}</h1>
            <p>
              {lang === 'ko' ? (
                <>
                  30초 체크인으로 배우 본인의 상태를 정리하고,
                  <span className="auth-copy-second-line">승인된 TEAM CHIU 운영진만 필요한 현장 신호를 확인합니다.</span>
                </>
              ) : c.body}
            </p>
          </motion.div>

          <motion.div
            className="auth-landing-actions"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.46, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="auth-record-notice">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>{c.footer}</span>
            </div>
            <Button variant="primary" className="auth-primary-btn chiu-performance-action" label={c.start}
              endContent={<ChevronRight size={18} aria-hidden="true" />} onClick={onStart} />
            <div className="auth-privacy-line">
              <ShieldCheck size={13} />
              <span>{c.private} · {c.trusted}</span>
            </div>
          </motion.div>
        </div>
      </section>
    </motion.main>
  );
}

export function AuthScreen() {
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const lang = useI18nStore((state) => state.lang);
  const c = copy[lang];
  const initialMode = window.location.pathname === '/login' ? 'login' : 'landing';
  const [mode, setMode] = useState<'landing' | 'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [productionName, setProductionName] = useState('');
  const [requestedRole, setRequestedRole] = useState<'actor' | 'staff'>('actor');
  const [error, setError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setAuthLoading(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
      } else if (mode === 'signup') {
        await signUp(email.trim(), password, name.trim(), productionName.trim(), requestedRole);
      }
    } catch (err: unknown) {
      const e = err as Error & { code?: string };
      const friendlyMsg = getFriendlyErrorMessage(err, lang);
      setError(friendlyMsg);
      if (e.code === 'auth/email-already-in-use' || e.message?.includes('email-already-in-use')) {
        setMode('login');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError(lang === 'ko' ? '비밀번호를 재설정할 이메일을 입력해 주세요.' : 'Enter your email to reset your password.');
      return;
    }
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      setError(lang === 'ko'
        ? '등록된 계정이라면 비밀번호 재설정 메일을 보냈습니다.'
        : 'If the account is registered, a password reset email has been sent.');
    } catch (err: unknown) {
      const code = (err as { code?: string }).code || '';
      setError(code.includes('too-many-requests')
        ? getFriendlyErrorMessage(err, lang)
        : (lang === 'ko'
            ? '등록된 계정이라면 비밀번호 재설정 메일을 보냈습니다.'
            : 'If the account is registered, a password reset email has been sent.'));
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <ChiuPerformanceTheme>
    <div className="auth-root chiu-performance-auth" lang={lang}>
      <AnimatePresence mode="wait">
        {mode === 'landing' ? (
          <Landing onStart={() => setMode('login')} lang={lang} />
        ) : (
          <motion.main
            key="auth-form"
            className="auth-screen"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
          >
            <header className="auth-brand">
              <button type="button" onClick={() => setMode('landing')}>ACTOROLOGY</button>
              <span>{c.eyebrow}</span>
            </header>

            <section className="auth-form-head">
              <span>{mode === 'login' ? c.login : c.signup}</span>
              <h1>{c.title}</h1>
              <p>{c.body}</p>
            </section>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="auth-mode-row">
                <ModeButton active={mode === 'login'} onClick={() => setMode('login')}>{c.login}</ModeButton>
                <ModeButton active={mode === 'signup'} onClick={() => setMode('signup')}>{c.signup}</ModeButton>
              </div>

              {mode === 'signup' && (
                <>
                  <p className="auth-signup-note">{c.signupNote}</p>
                  <fieldset className="auth-role-field">
                    <legend>{c.accountType}</legend>
                    <div className="auth-role-row">
                      <button
                        type="button"
                        className={`auth-role-btn ${requestedRole === 'actor' ? 'is-active' : ''}`}
                        aria-pressed={requestedRole === 'actor'}
                        onClick={() => setRequestedRole('actor')}
                      >
                        <User size={15} />
                        {c.actor}
                      </button>
                      <button
                        type="button"
                        className={`auth-role-btn ${requestedRole === 'staff' ? 'is-active' : ''}`}
                        aria-pressed={requestedRole === 'staff'}
                        onClick={() => setRequestedRole('staff')}
                      >
                        <ShieldCheck size={15} />
                        {c.staff}
                      </button>
                    </div>
                    <p className="auth-role-description">
                      {requestedRole === 'actor' ? c.actorDescription : c.staffDescription}
                    </p>
                  </fieldset>
                  <AuthField label={c.name} icon={<User size={15} />} type="text" name="name" autoComplete="name" placeholder={c.namePh} value={name} onChange={setName} />
                  <AuthField label={c.production} icon={<ShieldCheck size={15} />} type="text" name="organization" autoComplete="organization" placeholder={c.productionPh} value={productionName} onChange={setProductionName} />
                </>
              )}

              <AuthField label={c.email} icon={<Mail size={15} />} type="email" name="email" autoComplete="email" inputMode="email" placeholder={c.emailPh} value={email} onChange={setEmail} />
              <AuthField label={c.password} icon={<Lock size={15} />} type="password" name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={c.passwordPh} value={password} onChange={setPassword} />

              {error && <div className="auth-error" role="status" aria-live="polite">{error}</div>}

              {mode === 'login' && (
                <button type="button" className="auth-link-btn" onClick={handlePasswordReset} disabled={authLoading}>
                  {lang === 'ko' ? '비밀번호 재설정' : 'Reset password'}
                </button>
              )}

              <Button type="submit" variant="primary" isDisabled={authLoading} aria-busy={authLoading}
                className="auth-primary-btn chiu-performance-action"
                label={authLoading ? c.loading : mode === 'login' ? c.loginSubmit : c.signupSubmit}
                endContent={authLoading ? undefined : <ChevronRight size={17} aria-hidden="true" />} />
            </form>

            <footer className="auth-footer">{c.footer}</footer>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
    </ChiuPerformanceTheme>
  );
}
