import { useState, type FormEvent, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ChevronRight, Lock, Mail, ShieldCheck, User, UserCircle, Users } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';

function TeamChiuScriptLogo({ compact = false }: { compact?: boolean }) {
  const logoWidth = compact ? 700 : 789;
  const logoTop = compact ? -166 : -184;

  return (
    <div
      role="img"
      aria-label="Team Chiu"
      style={{
        position: 'relative',
        width: '100%',
        height: compact ? 150 : 168,
        overflow: 'hidden',
        margin: '0 auto',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <style>
        {`
          @keyframes teamChiuImageReveal {
            0% {
              clip-path: inset(0 100% 0 0);
              opacity: 0;
              transform: translateX(-50%) translateY(8px) scale(0.985);
            }
            100% {
              clip-path: inset(0 0 0 0);
              opacity: 1;
              transform: translateX(-50%) translateY(0) scale(1);
            }
          }

          @keyframes teamChiuBreathReveal {
            0% {
              opacity: 0;
              transform: translateX(-50%) scaleX(0.42);
            }
            100% {
              opacity: 0.46;
              transform: translateX(-50%) scaleX(1);
            }
          }

          @keyframes teamChiuBreathPulse {
            0%, 100% {
              opacity: 0.3;
              filter: blur(0);
            }
            48% {
              opacity: 0.78;
              filter: blur(0.2px);
            }
          }

          @keyframes teamChiuBreathSweep {
            0% {
              transform: translateX(-145%);
              opacity: 0;
            }
            28% {
              opacity: 0.42;
            }
            68% {
              opacity: 0.5;
            }
            100% {
              transform: translateX(145%);
              opacity: 0;
            }
          }

          .team-chiu-wordmark-image {
            animation: teamChiuImageReveal 1.9s cubic-bezier(0.16, 1, 0.3, 1) 0.08s both;
          }

          .team-chiu-breath-line {
            animation:
              teamChiuBreathReveal 1.55s cubic-bezier(0.18, 0.92, 0.16, 1) 0.85s both,
              teamChiuBreathPulse 4.8s ease-in-out 2.4s infinite;
          }

          .team-chiu-breath-line::after {
            content: "";
            position: absolute;
            inset: -1px auto -1px 0;
            width: 42%;
            border-radius: 999px;
            background: linear-gradient(90deg, rgba(255,255,255,0), rgba(244,241,232,0.62), rgba(126,241,196,0.46), rgba(255,255,255,0));
            animation: teamChiuBreathSweep 5.6s cubic-bezier(0.2, 0.9, 0.2, 1) 2.3s infinite;
          }

          @media (prefers-reduced-motion: reduce) {
            .team-chiu-wordmark-image,
            .team-chiu-breath-line,
            .team-chiu-breath-line::after {
              opacity: 1;
              transform: translateX(-50%);
              animation: none;
            }
          }
        `}
      </style>
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '50%',
          bottom: compact ? 9 : 10,
          width: compact ? 300 : 336,
          height: 1,
          transform: 'translateX(-50%)',
          borderRadius: 999,
          background: 'linear-gradient(90deg, rgba(201,182,138,0), rgba(201,182,138,0.34) 18%, rgba(126,241,196,0.52) 50%, rgba(244,241,232,0.32) 82%, rgba(244,241,232,0))',
          boxShadow: '0 0 16px rgba(126,241,196,0.12), 0 0 26px rgba(201,182,138,0.08)',
          overflow: 'hidden',
          transformOrigin: 'center',
          pointerEvents: 'none',
        }}
        className="team-chiu-breath-line"
      />
      <img
        src="/assets/branding/logo-cursive-ivory.png"
        alt=""
        aria-hidden="true"
        className="team-chiu-wordmark-image"
        style={{
          position: 'absolute',
          left: '50%',
          top: logoTop,
          width: logoWidth,
          maxWidth: 'none',
          height: 'auto',
          transform: 'translateX(-50%)',
          filter: 'drop-shadow(0 18px 30px rgba(201,182,138,0.1)) drop-shadow(0 0 18px rgba(126,241,196,0.04))',
          userSelect: 'none',
          pointerEvents: 'none',
          willChange: 'clip-path, transform, opacity, filter',
        }}
      />
    </div>
  );
}

function getFriendlyErrorMessage(error: any): string {
  const code = error?.code || error?.message || '';
  if (code.includes('auth/email-already-in-use')) return '이미 가입된 이메일입니다. 로그인으로 접속해주세요.';
  if (code.includes('auth/weak-password')) return '비밀번호는 최소 6자리 이상이어야 합니다.';
  if (code.includes('auth/invalid-email')) return '올바른 이메일 형식이 아닙니다.';
  if (code.includes('auth/user-not-found')) return '등록된 계정이 없습니다. 먼저 신규가입을 진행해주세요.';
  if (code.includes('auth/email-check-unavailable')) return '계정 확인 서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.';
  if (code.includes('auth/invalid-login')) return '이메일 또는 비밀번호가 맞지 않습니다.';
  if (code.includes('auth/wrong-password') || code.includes('auth/invalid-credential')) return '비밀번호가 맞지 않습니다. 다시 확인해주세요.';
  if (code.includes('auth/too-many-requests')) return '로그인 시도가 많아 잠시 제한되었습니다. 조금 뒤 다시 시도해주세요.';
  return error?.message || '인증에 실패했습니다. 다시 시도해주세요.';
}

function AuthField({
  label,
  icon,
  type,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  icon: ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span className="instrument-label">{label}</span>
      <span style={{ position: 'relative', display: 'block' }}>
        <span style={{
          position: 'absolute',
          left: 16,
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--t-muted)',
          display: 'flex',
          pointerEvents: 'none',
        }}>
          {icon}
        </span>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          style={{
            width: '100%',
            height: 56,
            borderRadius: 12,
            border: '1px solid var(--b-subtle)',
            background: 'rgba(255,255,255,0.025)',
            color: 'var(--t-primary)',
            padding: '0 16px 0 46px',
            fontSize: 15,
            fontWeight: 700,
            outline: 'none',
          }}
        />
      </span>
    </label>
  );
}

function ModeButton({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tactile-control"
      style={{
        flex: 1,
        height: 48,
        background: active ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.015)',
        color: active ? 'var(--t-primary)' : 'var(--t-muted)',
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}

function Landing({ onStart }: { onStart: () => void }) {
  return (
    <motion.main
      key="landing"
      initial={{ opacity: 0, y: 18, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -12, filter: 'blur(10px)' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{
        minHeight: '100vh',
        maxWidth: 460,
        margin: '0 auto',
        padding: '30px 24px',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', flexShrink: 0 }}>
        <div>
          <div style={{
            fontSize: 14,
            fontWeight: 900,
            color: '#F4F1E8',
            textShadow: '0 0 18px rgba(244,241,232,0.08)',
          }}>
            ACTOROLOGY
          </div>
          <div
            className="instrument-label"
            style={{
              marginTop: 4,
              color: '#C9B68A',
              textShadow: '0 0 16px rgba(201,182,138,0.12)',
            }}
          >
            TEAM CHIU
          </div>
        </div>
      </header>

      <section style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        padding: '18px 0 24px',
        minHeight: 0,
      }}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{ textAlign: 'center' }}
        >
          <div className="instrument-label" style={{ color: 'var(--c-peak)' }}>
            배우 건강 관리 시스템
          </div>
        </motion.div>

        <div style={{
          position: 'relative',
          width: '100%',
          minHeight: 560,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '-2px -24px 8px',
          overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute',
            left: '50%',
            top: '52%',
            width: 'min(72vw, 330px)',
            height: 'min(72vw, 330px)',
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.022) 44%, rgba(255,255,255,0) 72%)',
            pointerEvents: 'none',
          }} />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'relative',
              width: 'min(88vw, 386px)',
              height: 'min(128vw, 570px)',
              maxHeight: 570,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              filter: 'drop-shadow(0 32px 56px rgba(0,0,0,0.58))',
              WebkitMaskImage: 'radial-gradient(ellipse at center, #000 58%, rgba(0,0,0,0.92) 72%, rgba(0,0,0,0.2) 93%, transparent 100%)',
              maskImage: 'radial-gradient(ellipse at center, #000 58%, rgba(0,0,0,0.92) 72%, rgba(0,0,0,0.2) 93%, transparent 100%)',
            }}
          >
            <img
              src="/trainer-character.gif"
              alt="Team Chiu athletic trainer character"
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                objectFit: 'contain',
                transform: 'translateY(-58px)',
                userSelect: 'none',
                pointerEvents: 'none',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                right: '7%',
                bottom: '5%',
                width: 70,
                height: 70,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(5,5,7,0.98) 0%, rgba(5,5,7,0.96) 42%, rgba(5,5,7,0.74) 68%, rgba(5,5,7,0) 100%)',
                filter: 'blur(0.2px)',
                pointerEvents: 'none',
              }}
            />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.34, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          style={{ textAlign: 'center' }}
        >
          <p style={{
            margin: '0 auto',
            maxWidth: 340,
            color: 'var(--t-secondary)',
            fontSize: 13.5,
            lineHeight: 1.58,
          }}>
            배우의 컨디션과 부상 이력을 조용히 관리합니다.
          </p>
        </motion.div>
      </section>

      <footer style={{ flexShrink: 0 }}>
        <button
          type="button"
          onClick={onStart}
          style={{
            width: '100%',
            height: 56,
            border: 0,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #F4F1E8 0%, #C9B68A 54%, #7EF1C4 140%)',
            color: '#050507',
            boxShadow: '0 18px 44px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.36)',
            fontSize: 14,
            fontWeight: 900,
            cursor: 'pointer',
          }}
        >
          접속하기
        </button>
      </footer>
    </motion.main>
  );
}

export function AuthScreen() {
  const { signIn, signUp } = useAuthStore();
  const initialMode = window.location.pathname === '/login' ? 'login' : 'landing';
  const [mode, setMode] = useState<'landing' | 'login' | 'signup'>(initialMode);
  const [role, setRole] = useState<'actor' | 'staff'>('actor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [productionName, setProductionName] = useState('');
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
        await signUp(email.trim(), password, name.trim(), role, productionName.trim());
      }
    } catch (err: any) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      background: '#050507',
      color: 'var(--t-primary)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: [
          'linear-gradient(180deg, rgba(244,241,232,0.055) 0%, rgba(5,5,7,0) 34%, rgba(0,0,0,0.86) 100%)',
          'linear-gradient(115deg, rgba(201,182,138,0.085) 0%, rgba(5,5,7,0) 38%, rgba(126,241,196,0.045) 100%)',
        ].join(', '),
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'linear-gradient(rgba(244,241,232,0.025) 1px, transparent 1px)',
        backgroundSize: '100% 76px',
        opacity: 0.38,
        pointerEvents: 'none',
      }} />

      <AnimatePresence mode="wait">
        {mode === 'landing' ? (
          <Landing onStart={() => setMode('login')} />
        ) : (
          <motion.main
            key="auth"
            initial={{ opacity: 0, y: 18, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -12, filter: 'blur(10px)' }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{
              minHeight: '100vh',
              maxWidth: 430,
              margin: '0 auto',
              padding: '26px 24px 24px',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              zIndex: 1,
              overflowY: 'auto',
            }}
          >
            <header style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setMode('landing')}
                style={{ border: 0, background: 'transparent', color: 'var(--t-muted)', fontSize: 14, fontWeight: 900, cursor: 'pointer' }}
              >
                ACTOROLOGY
              </button>
            </header>

            <section style={{
              flex: 1,
              display: 'grid',
              gridTemplateRows: 'minmax(138px, 0.58fr) auto minmax(84px, 0.42fr)',
              alignItems: 'center',
              minHeight: 0,
            }}>
              <div style={{ alignSelf: 'end', paddingBottom: 34, transform: 'translateY(-16px)' }}>
                <TeamChiuScriptLogo compact />
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, transform: 'translateY(18px)' }}>
                  <div style={{ display: 'flex', gap: 14, marginBottom: 4 }}>
                    <ModeButton active={mode === 'login'} onClick={() => setMode('login')}>로그인</ModeButton>
                    <ModeButton active={mode === 'signup'} onClick={() => setMode('signup')}>신규가입</ModeButton>
                  </div>

                  {mode === 'signup' && (
                    <>
                      <div style={{ display: 'flex', gap: 10 }}>
                        {([
                          { value: 'actor', label: '배우', icon: <UserCircle size={16} /> },
                          { value: 'staff', label: '스태프', icon: <Users size={16} /> },
                        ] as const).map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => setRole(item.value)}
                            className="tactile-control"
                            style={{
                              flex: 1,
                              height: 46,
                              display: 'flex',
                              justifyContent: 'center',
                              alignItems: 'center',
                              gap: 7,
                              background: role === item.value ? 'rgba(255,255,255,0.09)' : undefined,
                              color: role === item.value ? 'var(--t-primary)' : 'var(--t-muted)',
                              cursor: 'pointer',
                            }}
                          >
                            {item.icon}
                            {item.label}
                          </button>
                        ))}
                      </div>
                      <AuthField label="이름" icon={<User size={15} />} type="text" placeholder="이름 입력" value={name} onChange={setName} />
                      <AuthField label="작품명" icon={<ShieldCheck size={15} />} type="text" placeholder="작품명 입력" value={productionName} onChange={setProductionName} />
                    </>
                  )}

                  <AuthField label="이메일" icon={<Mail size={15} />} type="email" placeholder="이메일 입력" value={email} onChange={setEmail} />
                  <AuthField label="비밀번호" icon={<Lock size={15} />} type="password" placeholder="비밀번호 입력 (6자리 이상)" value={password} onChange={setPassword} />

                  {error && (
                    <div style={{
                      borderRadius: 12,
                      border: '1px solid rgba(255,51,102,0.22)',
                      background: 'rgba(255,51,102,0.06)',
                      color: '#ff7892',
                      padding: '12px 14px',
                      fontSize: 12,
                      lineHeight: 1.5,
                    }}>
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    style={{
                      width: '100%',
                      height: 58,
                      marginTop: 4,
                      border: 0,
                      borderRadius: 12,
                      background: 'linear-gradient(135deg, #F4F1E8 0%, #C9B68A 58%, #7EF1C4 145%)',
                      color: '#050507',
                      boxShadow: '0 18px 44px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.36)',
                      fontSize: 14,
                      fontWeight: 900,
                      cursor: authLoading ? 'default' : 'pointer',
                      opacity: authLoading ? 0.72 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 9,
                    }}
                  >
                    {authLoading ? (
                      <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }} style={{ display: 'flex' }}>
                        <Activity size={18} />
                      </motion.span>
                    ) : (
                      <>
                        {mode === 'login' ? '본인 확인' : '접근 요청'}
                        <ChevronRight size={17} />
                      </>
                    )}
                  </button>
              </form>
            </section>

            <footer style={{ color: 'var(--t-muted)', fontSize: 12, lineHeight: 1.55, textAlign: 'center', padding: '16px 0 8px', flexShrink: 0 }}>
              승인된 제작진과 본인만 건강 기록을 확인할 수 있습니다.
            </footer>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}
