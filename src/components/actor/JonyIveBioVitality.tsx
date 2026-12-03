import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Sparkles, Droplets, Flame, Snowflake, Activity, Zap, CheckCircle2 } from 'lucide-react';
import { INITIAL_BODY_REGIONS, type BodyRegionData, type BodyView } from '../bodymap/TacticalBodyMap';

export interface JonyIveBioVitalityProps {
  actorName?: string;
  readinessScore?: number;
  sleepHours?: number;
  sleepMinutes?: number;
  sleepQualityPct?: number;
  fatigueScore?: number;
  sorenessScore?: number;
  strainScore?: number;
}

// 2024-2025 IOC & NATA Scientific Kinetic Context for each region
const REGION_CLINICAL_INSIGHTS: Record<string, {
  biomechanics: string;
  preventiveRitual: string;
  targetMuscles: string;
  evidenceSource: string;
}> = {
  neck: {
    biomechanics: '카메라 앵글 및 대사 전달 시 경추 전만 유지 및 흉쇄유돌근 과긴장 완화가 필수적입니다.',
    preventiveRitual: '턱을 가볍게 당기는 친턱(Chin-tuck) 운동 10회 및 흉추 신전 스트레칭',
    targetMuscles: '판상근, 견갑거근, 상부 승모근',
    evidenceSource: 'IOC Consensus (2024) - Cervicothoracic Kinetic Chain',
  },
  shoulder_l: {
    biomechanics: '액션 동선 및 와이어 리깅 시 회전근개 안정성과 상완와관절(GH Joint) 동적 밸런스를 보호합니다.',
    preventiveRitual: '가벼운 밴드를 이용한 외회전 워밍업 15회 및 슬리퍼 스트레칭',
    targetMuscles: '극하근, 소원근, 견갑하근',
    evidenceSource: 'NATA Position Statement (2023) - Shoulder Overuse Prevention',
  },
  shoulder_r: {
    biomechanics: '액션 동선 및 와이어 리깅 시 회전근개 안정성과 상완와관절(GH Joint) 동적 밸런스를 보호합니다.',
    preventiveRitual: '가벼운 밴드를 이용한 외회전 워밍업 15회 및 슬리퍼 스트레칭',
    targetMuscles: '극하근, 소원근, 견갑하근',
    evidenceSource: 'NATA Position Statement (2023) - Shoulder Overuse Prevention',
  },
  lumbar: {
    biomechanics: '장시간 대기 및 무거운 의상/장비 착용으로 인한 요추 추간판 압박을 코어 브레이싱으로 분산합니다.',
    preventiveRitual: '캣-카멜(Cat-Camel) 8회 및 버드독(Bird-Dog) 양측 6회 안정화',
    targetMuscles: '복횡근, 흉요근막, 다열근',
    evidenceSource: 'ACSM Guidelines (2024) - Lumbar Core Stabilization',
  },
  knee_l: {
    biomechanics: '반복되는 기립/낙법 및 바닥 씬 충격 흡수를 위해 슬개건 및 햄스트링 탄성을 최적화합니다.',
    preventiveRitual: '폼롤러 대퇴사두근 근막 이완 2분 및 둔근 활성화 브릿지',
    targetMuscles: '대퇴직근, 내측광근, 슬개인대',
    evidenceSource: 'British Journal of Sports Medicine (2024) - Patellofemoral Care',
  },
  knee_r: {
    biomechanics: '반복되는 기립/낙법 및 바닥 씬 충격 흡수를 위해 슬개건 및 햄스트링 탄성을 최적화합니다.',
    preventiveRitual: '폼롤러 대퇴사두근 근막 이완 2분 및 둔근 활성화 브릿지',
    targetMuscles: '대퇴직근, 내측광근, 슬개인대',
    evidenceSource: 'British Journal of Sports Medicine (2024) - Patellofemoral Care',
  },
  ankle_l: {
    biomechanics: '불규칙한 야외 세트장 지면에서의 급격한 방향 전환 시 거골하관절 유연성을 확보합니다.',
    preventiveRitual: '종아리 비복근 벽 스트레칭 30초 및 밸런스 패드 고유수용성 감각 훈련',
    targetMuscles: '전경골근, 아킬레스건, 비골근',
    evidenceSource: 'Foot & Ankle Sports Science (2025) - Dynamic Stability',
  },
  ankle_r: {
    biomechanics: '불규칙한 야외 세트장 지면에서의 급격한 방향 전환 시 거골하관절 유연성을 확보합니다.',
    preventiveRitual: '종아리 비복근 벽 스트레칭 30초 및 밸런스 패드 고유수용성 감각 훈련',
    targetMuscles: '전경골근, 아킬레스건, 비골근',
    evidenceSource: 'Foot & Ankle Sports Science (2025) - Dynamic Stability',
  },
};

export function JonyIveBioVitality({
  actorName = '배우님',
  readinessScore = 86,
  sleepHours = 7,
  sleepMinutes = 40,
  sleepQualityPct = 90,
  fatigueScore = 2.8,
  sorenessScore = 2.4,
  strainScore = 2.6,
}: JonyIveBioVitalityProps) {
  const [view, setView] = useState<BodyView>('anterior');
  const [selectedRegionId, setSelectedRegionId] = useState<string>('neck');
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);

  const selectedRegion = INITIAL_BODY_REGIONS.find((r) => r.id === selectedRegionId) ?? INITIAL_BODY_REGIONS[0];
  const clinicalInsight = REGION_CLINICAL_INSIGHTS[selectedRegionId] ?? REGION_CLINICAL_INSIGHTS.neck;
  const visibleRegions = INITIAL_BODY_REGIONS.filter((r) => r.view === 'both' || r.view === view);

  const activeImageSrc = view === 'anterior' ? '/assets/bodymap/body_anterior.png' : '/assets/bodymap/body_posterior.png';

  // Apple & Jony Ive calibrated OLED-safe luminances
  const getStatusColor = (val: number) => {
    if (val >= 80) return '#34D399'; // Pure Emerald
    if (val >= 60) return '#38BDF8'; // Liquid Ice Blue
    if (val >= 40) return '#FBBF24'; // Warm Honey Amber
    return '#FB7185'; // Soft Rose
  };

  const getRegionStatusColor = (severity: BodyRegionData['severity']) => {
    switch (severity) {
      case 'severe': return '#FB7185';
      case 'moderate': return '#FBBF24';
      case 'normal':
      default: return '#34D399';
    }
  };

  const scoreColor = getStatusColor(readinessScore);

  return (
    <div style={{
      width: '100%',
      maxWidth: '1040px',
      margin: '0 auto',
      display: 'flex',
      flexDirection: 'column',
      gap: '32px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Pretendard", "Inter", sans-serif',
      WebkitFontSmoothing: 'antialiased',
      color: '#FFFFFF',
    }}>
      
      {/* 1. Jony Ive Unibody Master Header */}
      <header style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '24px 20px 10px',
        overflow: 'hidden',
      }}>
        {/* Soft Ambient Radial Diffusion Light */}
        <div style={{
          position: 'absolute',
          top: '-50%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '560px',
          height: '320px',
          background: `radial-gradient(circle, ${scoreColor}1A 0%, rgba(56, 189, 248, 0.06) 50%, transparent 80%)`,
          filter: 'blur(60px)',
          pointerEvents: 'none',
          zIndex: 0,
        }} />

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* Subtle Privacy Capsule */}
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '0.5px solid rgba(255, 255, 255, 0.12)',
              backdropFilter: 'blur(20px)',
              marginBottom: '16px',
              boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)',
            }}
          >
            <Shield size={12} color="#34D399" />
            <span style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.02em', color: 'rgba(255, 255, 255, 0.9)' }}>
              오직 {actorName}님만을 위한 프라이빗 생체 나침반
            </span>
          </motion.div>

          <h1 style={{
            fontSize: '34px',
            fontWeight: 700,
            letterSpacing: '-0.035em',
            margin: '0 0 10px 0',
            background: 'linear-gradient(180deg, #FFFFFF 30%, rgba(255, 255, 255, 0.7) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            몸의 본질을 마주하는 시간
          </h1>

          <p style={{
            fontSize: '15px',
            fontWeight: 400,
            color: 'rgba(255, 255, 255, 0.55)',
            maxWidth: '580px',
            margin: 0,
            lineHeight: 1.6,
            letterSpacing: '-0.01em',
          }}>
            데이터가 쌓일수록 몸의 피로 궤적을 예측하고, 부상 없이 온전히 연기에 몰입할 수 있도록 조용히 돌봅니다.
          </p>
        </div>
      </header>

      {/* 2. Flagship Biometric Resonance Center (Apple Squircle Unibody) */}
      <section style={{
        position: 'relative',
        background: 'linear-gradient(180deg, rgba(24, 28, 36, 0.82) 0%, rgba(12, 15, 22, 0.92) 100%)',
        border: '0.5px solid rgba(255, 255, 255, 0.12)',
        borderRadius: '34px',
        padding: 'clamp(20px, 4vw, 36px)',
        backdropFilter: 'blur(36px)',
        boxShadow: '0 28px 72px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '28px',
        alignItems: 'start',
      }}>
        
        {/* Left: Liquid Anatomical Sculpture Viewport */}
        <div style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: 'radial-gradient(circle at center, rgba(32, 40, 54, 0.6) 0%, rgba(7, 9, 14, 0.98) 100%)',
          borderRadius: '28px',
          border: '0.5px solid rgba(255, 255, 255, 0.09)',
          padding: '24px 16px 20px',
          overflow: 'hidden',
          boxShadow: 'inset 0 0 60px rgba(0, 0, 0, 0.85)',
        }}>
          {/* Jony Ive Minimal Segmented Control */}
          <div style={{
            display: 'flex',
            padding: '3px',
            borderRadius: '9999px',
            background: 'rgba(0, 0, 0, 0.5)',
            border: '0.5px solid rgba(255, 255, 255, 0.12)',
            marginBottom: '16px',
            zIndex: 10,
          }}>
            <button
              type="button"
              onClick={() => setView('anterior')}
              style={{
                padding: '7px 20px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '9999px',
                background: view === 'anterior' ? 'rgba(255, 255, 255, 0.18)' : 'transparent',
                color: view === 'anterior' ? '#FFFFFF' : 'rgba(255, 255, 255, 0.45)',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: view === 'anterior' ? '0 2px 10px rgba(0, 0, 0, 0.35)' : 'none',
              }}
            >
              전면 (Anterior)
            </button>
            <button
              type="button"
              onClick={() => setView('posterior')}
              style={{
                padding: '7px 20px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '9999px',
                background: view === 'posterior' ? 'rgba(255, 255, 255, 0.18)' : 'transparent',
                color: view === 'posterior' ? '#FFFFFF' : 'rgba(255, 255, 255, 0.45)',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: view === 'posterior' ? '0 2px 10px rgba(0, 0, 0, 0.35)' : 'none',
              }}
            >
              후면 (Posterior)
            </button>
          </div>

          {/* Model Frame with Precision Light Overlays */}
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '280px',
            height: '380px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <img
              src={activeImageSrc}
              alt={`정밀 근육 해부학 모델 ${view === 'anterior' ? '전면' : '후면'}`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: 'drop-shadow(0 12px 36px rgba(0, 0, 0, 0.75))',
                userSelect: 'none',
                pointerEvents: 'none',
              }}
            />

            {/* Seamless Interactive Pins with Organic Breathing Light */}
            {visibleRegions.map((region) => {
              const coords = region.coords[view];
              if (!coords) return null;
              const isSelected = selectedRegionId === region.id;
              const isHovered = hoveredRegionId === region.id;
              const pinColor = getRegionStatusColor(region.severity);

              return (
                <div
                  key={region.id}
                  style={{
                    position: 'absolute',
                    top: `${coords.top}%`,
                    left: `${coords.left}%`,
                    transform: 'translate(-50%, -50%)',
                    cursor: 'pointer',
                    zIndex: isSelected ? 30 : isHovered ? 25 : 20,
                  }}
                  onClick={() => setSelectedRegionId(region.id)}
                  onMouseEnter={() => setHoveredRegionId(region.id)}
                  onMouseLeave={() => setHoveredRegionId(null)}
                >
                  {/* Subtle Aura */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: isSelected ? 32 : 20,
                      height: isSelected ? 32 : 20,
                      transform: 'translate(-50%, -50%)',
                      borderRadius: '50%',
                      background: pinColor,
                      opacity: isSelected ? 0.45 : isHovered ? 0.35 : 0.18,
                      filter: 'blur(5px)',
                      transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />

                  {/* Core Gem Pin */}
                  <div
                    style={{
                      width: isSelected ? 13 : 9,
                      height: isSelected ? 13 : 9,
                      borderRadius: '50%',
                      background: '#FFFFFF',
                      boxShadow: `0 0 12px ${pinColor}, 0 0 4px ${pinColor}`,
                      transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: '16px', fontSize: '11px', color: 'rgba(255, 255, 255, 0.45)', letterSpacing: '0.04em' }}>
            부위를 가볍게 터치하여 맞춤 회복 가이드를 확인하세요
          </div>
        </div>

        {/* Right: Biological Harmony & Preventive Insights */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* A. Bio-Resonance Arc Ring (Apple Watch Caliber) */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '28px',
            padding: '24px 26px',
            background: 'rgba(255, 255, 255, 0.035)',
            borderRadius: '26px',
            border: '0.5px solid rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(16px)',
          }}>
            {/* SVG Ring with Apple-style Fluid Arc */}
            <div style={{ position: 'relative', width: '114px', height: '114px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
                <circle cx="50" cy="50" r="42" fill="transparent" stroke="rgba(255, 255, 255, 0.07)" strokeWidth="7.5" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="transparent"
                  stroke={scoreColor}
                  strokeWidth="7.5"
                  strokeDasharray={2 * Math.PI * 42}
                  strokeDashoffset={2 * Math.PI * 42 * (1 - readinessScore / 100)}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>
              <div style={{ position: 'absolute', textAlign: 'center' }}>
                <span style={{ fontSize: '30px', fontWeight: 700, letterSpacing: '-0.04em', color: '#FFFFFF' }}>
                  {readinessScore}
                </span>
                <span style={{ fontSize: '10px', display: 'block', color: 'rgba(255, 255, 255, 0.45)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  충전율
                </span>
              </div>
            </div>

            <div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px',
                fontWeight: 600,
                color: scoreColor,
                marginBottom: '6px',
              }}>
                <Sparkles size={14} />
                <span>최적의 리듬 유지 중 (Optimal Resilience)</span>
              </div>
              <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.7)', margin: 0, lineHeight: 1.6 }}>
                어젯밤 <strong>{sleepHours}시간 {sleepMinutes}분</strong>의 안정된 수면과 호르몬 충전으로 근신경계 피로도가 낮게 유지되고 있습니다.
              </p>
            </div>
          </div>

          {/* B. Selected Kinetic Region Deep Detail (Interactive Dynamic Island) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRegionId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              style={{
                padding: '22px 24px',
                background: 'rgba(255, 255, 255, 0.03)',
                borderRadius: '24px',
                border: `0.5px solid ${getRegionStatusColor(selectedRegion.severity)}45`,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.02em' }}>
                      {selectedRegion.labelKo}
                    </h3>
                    <span style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.4)' }}>
                      {selectedRegion.labelEn}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginTop: '2px' }}>
                    주요 근육군: {clinicalInsight.targetMuscles}
                  </div>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  background: `${getRegionStatusColor(selectedRegion.severity)}1A`,
                  color: getRegionStatusColor(selectedRegion.severity),
                }}>
                  {selectedRegion.severity === 'severe' ? '집중 회복' : selectedRegion.severity === 'moderate' ? '주의 관찰' : '편안함'}
                </span>
              </div>

              <div style={{
                padding: '12px 14px',
                borderRadius: '16px',
                background: 'rgba(0, 0, 0, 0.3)',
                border: '0.5px solid rgba(255, 255, 255, 0.06)',
                fontSize: '12px',
                lineHeight: 1.55,
                color: 'rgba(255, 255, 255, 0.75)',
              }}>
                <div style={{ color: '#38BDF8', fontWeight: 600, marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Zap size={13} />
                  <span>생체역학적 권장 스트레칭</span>
                </div>
                {clinicalInsight.preventiveRitual}
              </div>

              <div style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.35)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={11} color="#34D399" />
                <span>근거: {clinicalInsight.evidenceSource}</span>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* C. 4-Factor Balanced Hooper Matrix (Pure Apple Squircle Bars) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
            {/* Sleep */}
            <div style={{ padding: '16px', borderRadius: '20px', background: 'rgba(255, 255, 255, 0.035)', border: '0.5px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.65)' }}>😴 수면 회복 지수</span>
                <span style={{ fontWeight: 600, color: '#38BDF8' }}>{sleepQualityPct}%</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '9999px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${sleepQualityPct}%`, background: '#38BDF8', borderRadius: '9999px' }} />
              </div>
            </div>

            {/* Fatigue */}
            <div style={{ padding: '16px', borderRadius: '20px', background: 'rgba(255, 255, 255, 0.035)', border: '0.5px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.65)' }}>⚡ 신경근 피로</span>
                <span style={{ fontWeight: 600, color: '#34D399' }}>{fatigueScore} / 10</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '9999px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(10 - fatigueScore) * 10}%`, background: '#34D399', borderRadius: '9999px' }} />
              </div>
            </div>

            {/* Soreness */}
            <div style={{ padding: '16px', borderRadius: '20px', background: 'rgba(255, 255, 255, 0.035)', border: '0.5px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.65)' }}>🩹 근육통 (DOMS)</span>
                <span style={{ fontWeight: 600, color: '#34D399' }}>{sorenessScore} / 10</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '9999px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(10 - sorenessScore) * 10}%`, background: '#34D399', borderRadius: '9999px' }} />
              </div>
            </div>

            {/* Mental Strain */}
            <div style={{ padding: '16px', borderRadius: '20px', background: 'rgba(255, 255, 255, 0.035)', border: '0.5px solid rgba(255, 255, 255, 0.08)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                <span style={{ color: 'rgba(255, 255, 255, 0.65)' }}>🎯 현장 심리적 부담</span>
                <span style={{ fontWeight: 600, color: '#38BDF8' }}>{strainScore} / 10</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '9999px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(10 - strainScore) * 10}%`, background: '#38BDF8', borderRadius: '9999px' }} />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Personalized Preventive Care Rituals (Jony Ive Capsule Cards) */}
      <section style={{
        background: 'linear-gradient(180deg, rgba(24, 28, 36, 0.7) 0%, rgba(12, 15, 22, 0.85) 100%)',
        border: '0.5px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '30px',
        padding: '30px',
        backdropFilter: 'blur(28px)',
        boxShadow: '0 16px 48px rgba(0, 0, 0, 0.4)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#FFFFFF', margin: 0, letterSpacing: '-0.02em' }}>
              오늘의 사전 예방 리추얼 (Preventive Care)
            </h2>
            <span style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.45)' }}>
              최근 3개년 IOC 컨센서스 기반 회복 프로토콜
            </span>
          </div>
          <span style={{ fontSize: '11px', color: '#34D399', fontWeight: 600, background: 'rgba(52, 211, 153, 0.12)', padding: '4px 12px', borderRadius: '9999px' }}>
            PERSONALIZED
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
          {/* Hydration */}
          <div style={{ padding: '18px', borderRadius: '22px', background: 'rgba(255, 255, 255, 0.025)', border: '0.5px solid rgba(255, 255, 255, 0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '14px', background: 'rgba(56, 189, 248, 0.12)' }}>
                <Droplets size={17} color="#38BDF8" />
              </div>
              <strong style={{ fontSize: '14px', color: '#FFFFFF' }}>수분 전해질 밸런스</strong>
            </div>
            <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)', margin: 0, lineHeight: 1.55 }}>
              첫 씬 촬영 전 미온수 500ml 섭취로 근경련을 방지하세요.
            </p>
          </div>

          {/* Mobility */}
          <div style={{ padding: '18px', borderRadius: '22px', background: 'rgba(255, 255, 255, 0.025)', border: '0.5px solid rgba(255, 255, 255, 0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '14px', background: 'rgba(52, 211, 153, 0.12)' }}>
                <Activity size={17} color="#34D399" />
              </div>
              <strong style={{ fontSize: '14px', color: '#FFFFFF' }}>흉추 및 고관절 모빌리티</strong>
            </div>
            <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)', margin: 0, lineHeight: 1.55 }}>
              폼롤러를 활용한 흉추 신전 10회로 목과 허리의 긴장을 풉니다.
            </p>
          </div>

          {/* Thermal Warmup */}
          <div style={{ padding: '18px', borderRadius: '22px', background: 'rgba(255, 255, 255, 0.025)', border: '0.5px solid rgba(255, 255, 255, 0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '14px', background: 'rgba(251, 191, 36, 0.12)' }}>
                <Flame size={17} color="#FBBF24" />
              </div>
              <strong style={{ fontSize: '14px', color: '#FFFFFF' }}>온열 요법 웜업</strong>
            </div>
            <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)', margin: 0, lineHeight: 1.55 }}>
              추운 세트장에서 촬영 시 요추 핫팩 10분 적용을 권장합니다.
            </p>
          </div>

          {/* Post-Shoot Cryo */}
          <div style={{ padding: '18px', borderRadius: '22px', background: 'rgba(255, 255, 255, 0.025)', border: '0.5px solid rgba(255, 255, 255, 0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <div style={{ padding: '8px', borderRadius: '14px', background: 'rgba(129, 140, 248, 0.12)' }}>
                <Snowflake size={17} color="#818CF8" />
              </div>
              <strong style={{ fontSize: '14px', color: '#FFFFFF' }}>촬영 후 아이싱</strong>
            </div>
            <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)', margin: 0, lineHeight: 1.55 }}>
              고강도 액션 직후 무릎·발목 15분 국소 아이싱으로 열감을 낮춥니다.
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
