import { Shield, Droplets, Flame, Snowflake, Activity } from 'lucide-react';

export interface ConditionScores {
  sleepScore: number;       // 0 - 100
  fatigueScore: number;     // 0 - 10 (Borg CR10: lower is better for recovery)
  sorenessScore: number;    // 0 - 10 (DOMS: lower is better)
  tensionScore: number;     // 0 - 10 (Psychological Strain)
  readinessIndex: number;   // 0 - 100 (Integrated Kinetic Readiness)
  spineChainLoad: number;   // 0 - 100
  upperChainLoad: number;   // 0 - 100
  lowerChainLoad: number;   // 0 - 100
  sleepHours: number;
  sleepMinutes: number;
}

interface VisualConditionResultProps {
  scores?: ConditionScores;
  dateStr?: string;
  isLatestCheckin?: boolean;
}

const DEFAULT_SCORES: ConditionScores = {
  sleepScore: 82,
  fatigueScore: 4,
  sorenessScore: 3,
  tensionScore: 4,
  readinessIndex: 78,
  spineChainLoad: 45,
  upperChainLoad: 30,
  lowerChainLoad: 60,
  sleepHours: 7,
  sleepMinutes: 20,
};

export function VisualConditionResult({
  scores = DEFAULT_SCORES,
  dateStr = '오늘 (TODAY)',
}: VisualConditionResultProps) {
  const {
    sleepScore,
    fatigueScore,
    sorenessScore,
    tensionScore,
    readinessIndex,
    spineChainLoad,
    upperChainLoad,
    lowerChainLoad,
    sleepHours,
    sleepMinutes,
  } = scores;

  // Visual status indicators
  const getReadinessColor = (val: number) => {
    if (val >= 80) return '#10B981'; // Green
    if (val >= 60) return '#38BDF8'; // Sky Blue
    if (val >= 40) return '#F59E0B'; // Amber
    return '#EF4444'; // Red
  };

  const getStatusEmoji = (val: number) => {
    if (val >= 80) return '⚡ 최상 (Optimal Ready)';
    if (val >= 60) return '🟢 양호 (Stable)';
    if (val >= 40) return '🟡 주의 관찰 (Moderate Fatigue)';
    return '🔴 집중 회복 필요 (Rest Priority)';
  };

  const readinessColor = getReadinessColor(readinessIndex);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '20px',
      background: 'rgba(15, 23, 42, 0.85)',
      border: '1px solid rgba(56, 189, 248, 0.25)',
      borderRadius: '16px',
      padding: '24px 20px',
      backdropFilter: 'blur(16px)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
      color: '#F8FAFC',
    }}>
      {/* Top Banner: Scientific Evidence & Privacy Seal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(51, 65, 85, 0.4)', paddingBottom: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>🧬</span>
            <span style={{
              fontSize: '11px',
              fontFamily: 'JetBrains Mono, monospace',
              letterSpacing: '0.08em',
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38BDF8',
              padding: '2px 8px',
              borderRadius: '4px',
              border: '1px solid rgba(56, 189, 248, 0.3)',
            }}>
              SPORTS SCIENCE & BIO-READINESS
            </span>
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '6px 0 0 0', color: '#F8FAFC' }}>
            신체 컨디셔닝 분석 결과 ({dateStr})
          </h2>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'rgba(16, 185, 129, 0.1)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          padding: '4px 10px',
          borderRadius: '20px',
          fontSize: '11px',
          color: '#34D399',
        }}>
          <Shield size={13} />
          <span>본인 전용 안심 열람 (0% 노출)</span>
        </div>
      </div>

      {/* SECTION 1: Integrated Visual Circular Gauge & Status */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        gap: '24px',
        alignItems: 'center',
        background: 'radial-gradient(circle at center, rgba(30, 41, 59, 0.6) 0%, rgba(9, 13, 20, 0.8) 100%)',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid rgba(51, 65, 85, 0.4)',
      }}>
        {/* SVG Circular Readiness Gauge */}
        <div style={{ position: 'relative', width: '130px', height: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
            {/* Background Track */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke="#1E293B"
              strokeWidth="9"
            />
            {/* Value Arc */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke={readinessColor}
              strokeWidth="9"
              strokeDasharray={2 * Math.PI * 40}
              strokeDashoffset={2 * Math.PI * 40 * (1 - readinessIndex / 100)}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>

          {/* Centered Value */}
          <div style={{ position: 'absolute', textAlign: 'center' }}>
            <span style={{ fontSize: '26px', fontWeight: 800, fontFamily: 'monospace', color: readinessColor }}>
              {readinessIndex}
            </span>
            <span style={{ fontSize: '11px', display: 'block', color: '#94A3B8', marginTop: '-2px' }}>
              점수/100
            </span>
          </div>
        </div>

        {/* Status Text & Sports Science Basis */}
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 600, color: readinessColor, background: 'rgba(255,255,255,0.05)', padding: '4px 10px', borderRadius: '6px' }}>
            {getStatusEmoji(readinessIndex)}
          </div>
          <p style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '8px', lineHeight: 1.5, margin: '8px 0 0 0' }}>
            💡 <strong>Hooper Index & ACSM 컨센서스:</strong> 수면 회복과 근신경계 피로 지표를 종합 분석한 오늘 현장 퍼포먼스 준비 상태입니다.
          </p>
          <div style={{ display: 'flex', gap: '14px', marginTop: '10px', fontSize: '12px', color: '#94A3B8' }}>
            <span>😴 수면: <strong style={{ color: '#F1F5F9' }}>{sleepHours}시간 {sleepMinutes}분</strong></span>
            <span>🔋 회복율: <strong style={{ color: '#38BDF8' }}>{sleepScore}%</strong></span>
          </div>
        </div>
      </div>

      {/* SECTION 2: Hooper Index 4대 생체 피로/회복 미터 바 (Graphs & Bars) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#E2E8F0', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            📊 Hooper Index 4대 생체 피로·회복 모니터링
          </h3>
          <span style={{ fontSize: '11px', color: '#64748B' }}>엘리트 스포츠 공인 지표</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          {/* 1. 수면 회복 (Sleep Quality) */}
          <div style={{ background: 'rgba(30, 41, 59, 0.45)', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(51, 65, 85, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
              <span style={{ color: '#CBD5E1' }}>😴 수면 회복도</span>
              <strong style={{ color: '#38BDF8', fontFamily: 'monospace' }}>{sleepScore}%</strong>
            </div>
            <div style={{ height: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${sleepScore}%`, background: 'linear-gradient(90deg, #0284C7, #38BDF8)', borderRadius: '4px' }} />
            </div>
            <span style={{ fontSize: '10px', color: '#64748B', marginTop: '4px', display: 'block' }}>깊은 수면 충전 상태</span>
          </div>

          {/* 2. 전신 피로 (Fatigue - Borg CR10) */}
          <div style={{ background: 'rgba(30, 41, 59, 0.45)', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(51, 65, 85, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
              <span style={{ color: '#CBD5E1' }}>⚡ 신경근 피로도</span>
              <strong style={{ color: fatigueScore > 6 ? '#EF4444' : '#F59E0B', fontFamily: 'monospace' }}>{fatigueScore}/10</strong>
            </div>
            <div style={{ height: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${fatigueScore * 10}%`, background: fatigueScore > 6 ? '#EF4444' : '#F59E0B', borderRadius: '4px' }} />
            </div>
            <span style={{ fontSize: '10px', color: '#64748B', marginTop: '4px', display: 'block' }}>Borg CR10 주관적 피로 척도</span>
          </div>

          {/* 3. 지연성 근육통 (DOMS / Muscle Soreness) */}
          <div style={{ background: 'rgba(30, 41, 59, 0.45)', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(51, 65, 85, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
              <span style={{ color: '#CBD5E1' }}>🩹 근육통 / 강직감</span>
              <strong style={{ color: sorenessScore > 6 ? '#EF4444' : '#10B981', fontFamily: 'monospace' }}>{sorenessScore}/10</strong>
            </div>
            <div style={{ height: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${sorenessScore * 10}%`, background: sorenessScore > 6 ? '#EF4444' : '#10B981', borderRadius: '4px' }} />
            </div>
            <span style={{ fontSize: '10px', color: '#64748B', marginTop: '4px', display: 'block' }}>근막 및 연부조직 긴장도</span>
          </div>

          {/* 4. 신체 긴장도 (Psychological / Physical Strain) */}
          <div style={{ background: 'rgba(30, 41, 59, 0.45)', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(51, 65, 85, 0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
              <span style={{ color: '#CBD5E1' }}>🎯 현장 부담 / 긴장</span>
              <strong style={{ color: tensionScore > 6 ? '#EF4444' : '#38BDF8', fontFamily: 'monospace' }}>{tensionScore}/10</strong>
            </div>
            <div style={{ height: '8px', background: '#0F172A', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${tensionScore * 10}%`, background: tensionScore > 6 ? '#EF4444' : '#38BDF8', borderRadius: '4px' }} />
            </div>
            <span style={{ fontSize: '10px', color: '#64748B', marginTop: '4px', display: 'block' }}>촬영 현장 액션/대사 부하</span>
          </div>
        </div>
      </div>

      {/* SECTION 3: 3-Kinetic Chain Biomechanical Load (NATA Standards) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#E2E8F0', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            🦴 NATA 3대 키네틱 체인 생체역학 부하 밸런스
          </h3>
          <span style={{ fontSize: '11px', color: '#64748B' }}>생체역학적 부하 분산율</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          {/* Spine & Core */}
          <div style={{ background: 'rgba(30, 41, 59, 0.35)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)', textAlign: 'center' }}>
            <div style={{ fontSize: '20px', marginBottom: '4px' }}>🦴</div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>척추 / 코어 체인</div>
            <div style={{ fontSize: '10px', color: '#94A3B8' }}>경추 · 흉추 · 요추</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: spineChainLoad > 60 ? '#F59E0B' : '#10B981', fontFamily: 'monospace', marginTop: '6px' }}>
              {spineChainLoad}%
            </div>
          </div>

          {/* Upper Extremity */}
          <div style={{ background: 'rgba(30, 41, 59, 0.35)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)', textAlign: 'center' }}>
            <div style={{ fontSize: '20px', marginBottom: '4px' }}>💪</div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>상지 체인</div>
            <div style={{ fontSize: '10px', color: '#94A3B8' }}>견관절 · 주관절 · 손목</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: upperChainLoad > 60 ? '#F59E0B' : '#10B981', fontFamily: 'monospace', marginTop: '6px' }}>
              {upperChainLoad}%
            </div>
          </div>

          {/* Lower Extremity */}
          <div style={{ background: 'rgba(30, 41, 59, 0.35)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)', textAlign: 'center' }}>
            <div style={{ fontSize: '20px', marginBottom: '4px' }}>🦵</div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>하지 체인</div>
            <div style={{ fontSize: '10px', color: '#94A3B8' }}>고관절 · 무릎 · 발목/발가락</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: lowerChainLoad > 60 ? '#F59E0B' : '#10B981', fontFamily: 'monospace', marginTop: '6px' }}>
              {lowerChainLoad}%
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: Elite Sports Physical Therapy & Recovery Protocols (Cards & Action Icons) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#E2E8F0', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            🏃‍♂️ 오늘의 물리치료 & 피지컬 케어 가이드 (Physical Therapy Protocols)
          </h3>
          <span style={{ fontSize: '11px', color: '#64748B' }}>선수트레이너(AT) 권장 루틴</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          {/* Hydration */}
          <div style={{ display: 'flex', gap: '10px', background: 'rgba(30, 41, 59, 0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)' }}>
            <div style={{ background: 'rgba(56, 189, 248, 0.15)', padding: '8px', borderRadius: '8px', height: 'fit-content' }}>
              <Droplets size={18} color="#38BDF8" />
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>수분 및 전해질 밸런스</div>
              <p style={{ fontSize: '11px', color: '#94A3B8', margin: '4px 0 0 0', lineHeight: 1.4 }}>
                촬영 전 500ml 미온수 섭취 및 전해질 음료 보충으로 근경련 방지
              </p>
            </div>
          </div>

          {/* Mobility & Stretching */}
          <div style={{ display: 'flex', gap: '10px', background: 'rgba(30, 41, 59, 0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)' }}>
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '8px', borderRadius: '8px', height: 'fit-content' }}>
              <Activity size={18} color="#10B981" />
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>흉추 및 고관절 모빌리티</div>
              <p style={{ fontSize: '11px', color: '#94A3B8', margin: '4px 0 0 0', lineHeight: 1.4 }}>
                폼롤러를 활용한 흉추 신전 10회 및 햄스트링 동적 스트레칭 권장
              </p>
            </div>
          </div>

          {/* Temperature Therapy */}
          <div style={{ display: 'flex', gap: '10px', background: 'rgba(30, 41, 59, 0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)' }}>
            <div style={{ background: 'rgba(245, 158, 11, 0.15)', padding: '8px', borderRadius: '8px', height: 'fit-content' }}>
              <Flame size={18} color="#F59E0B" />
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>온열 요법 (촬영 전 웜업)</div>
              <p style={{ fontSize: '11px', color: '#94A3B8', margin: '4px 0 0 0', lineHeight: 1.4 }}>
                요추 및 목 부위 핫팩 10분 적용으로 관절 유연성 및 혈류 증진
              </p>
            </div>
          </div>

          {/* Cryo / Post-Shoot Support */}
          <div style={{ display: 'flex', gap: '10px', background: 'rgba(30, 41, 59, 0.4)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.3)' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.15)', padding: '8px', borderRadius: '8px', height: 'fit-content' }}>
              <Snowflake size={18} color="#818CF8" />
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#F1F5F9' }}>촬영 후 아이싱 & 테이핑</div>
              <p style={{ fontSize: '11px', color: '#94A3B8', margin: '4px 0 0 0', lineHeight: 1.4 }}>
                하체 고강도 씬 촬영 후 무릎/발목 15분 국소 아이싱 및 AT 지원 요청
              </p>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
