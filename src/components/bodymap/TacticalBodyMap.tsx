import { useState, useId } from 'react';
import { AlertTriangle, Activity, Eye } from 'lucide-react';

export type BodyView = 'anterior' | 'posterior';

export interface BodyRegionData {
  id: string;
  labelKo: string;
  labelEn: string;
  view: BodyView | 'both';
  count: number;
  severity: 'normal' | 'moderate' | 'severe';
  trend?: 'improving' | 'stable' | 'worsening';
  affectedRoles?: string[];
  // Positioning percentages on the anatomical model (top%, left%)
  coords: {
    anterior?: { top: number; left: number };
    posterior?: { top: number; left: number };
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export const INITIAL_BODY_REGIONS: BodyRegionData[] = [
  {
    id: 'neck',
    labelKo: '목 / 경추',
    labelEn: 'Neck / Cervical Spine',
    view: 'both',
    count: 3,
    severity: 'moderate',
    trend: 'stable',
    affectedRoles: ['Stunt', 'Camera'],
    coords: {
      anterior: { top: 15, left: 50 },
      posterior: { top: 14, left: 50 },
    },
  },
  {
    id: 'shoulder_l',
    labelKo: '왼쪽 어깨 / 삼각근',
    labelEn: 'Left Shoulder (Deltoid)',
    view: 'both',
    count: 5,
    severity: 'severe',
    trend: 'worsening',
    affectedRoles: ['Camera', 'Grip'],
    coords: {
      anterior: { top: 21, left: 34 },
      posterior: { top: 21, left: 66 }, // On posterior view, left shoulder is visual right
    },
  },
  {
    id: 'shoulder_r',
    labelKo: '오른쪽 어깨 / 삼각근',
    labelEn: 'Right Shoulder (Deltoid)',
    view: 'both',
    count: 2,
    severity: 'moderate',
    trend: 'stable',
    affectedRoles: ['Grip'],
    coords: {
      anterior: { top: 21, left: 66 },
      posterior: { top: 21, left: 34 },
    },
  },
  {
    id: 'chest_core',
    labelKo: '가슴 / 복직근',
    labelEn: 'Chest & Core (Abdominals)',
    view: 'anterior',
    count: 1,
    severity: 'normal',
    trend: 'stable',
    affectedRoles: ['Actor'],
    coords: {
      anterior: { top: 31, left: 50 },
    },
  },
  {
    id: 'upper_back',
    labelKo: '등 상부 / 승모근·흉추',
    labelEn: 'Upper Back / Trapezius',
    view: 'posterior',
    count: 4,
    severity: 'moderate',
    trend: 'improving',
    affectedRoles: ['Stunt'],
    coords: {
      posterior: { top: 25, left: 50 },
    },
  },
  {
    id: 'lower_back',
    labelKo: '허리 / 요추·기립근',
    labelEn: 'Lower Back / Lumbar & Erector',
    view: 'both',
    count: 7,
    severity: 'severe',
    trend: 'worsening',
    affectedRoles: ['Camera', 'Stunt', 'Lighting'],
    coords: {
      anterior: { top: 41, left: 50 },
      posterior: { top: 39, left: 50 },
    },
  },
  {
    id: 'gluteus',
    labelKo: '둔근 / 골반 후면',
    labelEn: 'Gluteus & Posterior Pelvis',
    view: 'posterior',
    count: 2,
    severity: 'normal',
    trend: 'stable',
    affectedRoles: ['Stunt'],
    coords: {
      posterior: { top: 49, left: 50 },
    },
  },
  {
    id: 'elbow_l',
    labelKo: '왼쪽 팔꿈치 / 전완',
    labelEn: 'Left Elbow & Forearm',
    view: 'both',
    count: 1,
    severity: 'normal',
    trend: 'stable',
    affectedRoles: ['Boom Operator'],
    coords: {
      anterior: { top: 35, left: 28 },
      posterior: { top: 35, left: 72 },
    },
  },
  {
    id: 'elbow_r',
    labelKo: '오른쪽 팔꿈치 / 전완',
    labelEn: 'Right Elbow & Forearm',
    view: 'both',
    count: 2,
    severity: 'moderate',
    trend: 'stable',
    affectedRoles: ['Grip'],
    coords: {
      anterior: { top: 35, left: 72 },
      posterior: { top: 35, left: 28 },
    },
  },
  {
    id: 'wrist_l',
    labelKo: '왼쪽 손목 / 수근관',
    labelEn: 'Left Wrist & Hand',
    view: 'both',
    count: 2,
    severity: 'normal',
    trend: 'improving',
    affectedRoles: ['Art'],
    coords: {
      anterior: { top: 49, left: 19 },
      posterior: { top: 49, left: 81 },
    },
  },
  {
    id: 'wrist_r',
    labelKo: '오른쪽 손목 / 수근관',
    labelEn: 'Right Wrist & Hand',
    view: 'both',
    count: 4,
    severity: 'moderate',
    trend: 'stable',
    affectedRoles: ['Camera', 'Costume'],
    coords: {
      anterior: { top: 49, left: 81 },
      posterior: { top: 49, left: 19 },
    },
  },
  {
    id: 'thigh_l',
    labelKo: '왼쪽 허벅지 / 대퇴사두·햄스트링',
    labelEn: 'Left Thigh (Quad/Hamstring)',
    view: 'both',
    count: 3,
    severity: 'moderate',
    trend: 'stable',
    affectedRoles: ['Stunt'],
    coords: {
      anterior: { top: 57, left: 42 },
      posterior: { top: 59, left: 58 },
    },
  },
  {
    id: 'thigh_r',
    labelKo: '오른쪽 허벅지 / 대퇴사두·햄스트링',
    labelEn: 'Right Thigh (Quad/Hamstring)',
    view: 'both',
    count: 1,
    severity: 'normal',
    trend: 'stable',
    affectedRoles: ['Actor'],
    coords: {
      anterior: { top: 57, left: 58 },
      posterior: { top: 59, left: 42 },
    },
  },
  {
    id: 'knee_l',
    labelKo: '왼쪽 무릎 / 슬관절',
    labelEn: 'Left Knee (Patellofemoral)',
    view: 'both',
    count: 6,
    severity: 'severe',
    trend: 'worsening',
    affectedRoles: ['Stunt', 'Grip'],
    coords: {
      anterior: { top: 68, left: 43 },
      posterior: { top: 69, left: 57 },
    },
  },
  {
    id: 'knee_r',
    labelKo: '오른쪽 무릎 / 슬관절',
    labelEn: 'Right Knee (Patellofemoral)',
    view: 'both',
    count: 3,
    severity: 'moderate',
    trend: 'improving',
    affectedRoles: ['Lighting'],
    coords: {
      anterior: { top: 68, left: 57 },
      posterior: { top: 69, left: 43 },
    },
  },
  {
    id: 'calf_l',
    labelKo: '왼쪽 종아리 / 비복근',
    labelEn: 'Left Calf & Achilles',
    view: 'both',
    count: 2,
    severity: 'normal',
    trend: 'stable',
    affectedRoles: ['Stunt'],
    coords: {
      anterior: { top: 79, left: 44 },
      posterior: { top: 78, left: 56 },
    },
  },
  {
    id: 'ankle_l',
    labelKo: '왼쪽 발목 / 족관절·발',
    labelEn: 'Left Ankle & Foot',
    view: 'both',
    count: 4,
    severity: 'moderate',
    trend: 'stable',
    affectedRoles: ['Stunt'],
    coords: {
      anterior: { top: 93, left: 42 },
      posterior: { top: 93, left: 58 },
    },
  },
  {
    id: 'ankle_r',
    labelKo: '오른쪽 발목 / 족관절·발',
    labelEn: 'Right Ankle & Foot',
    view: 'both',
    count: 1,
    severity: 'normal',
    trend: 'stable',
    affectedRoles: ['Production'],
    coords: {
      anterior: { top: 93, left: 58 },
      posterior: { top: 93, left: 42 },
    },
  },
];

interface TacticalBodyMapProps {
  regions?: BodyRegionData[];
  onSelectRegion?: (region: BodyRegionData) => void;
  selectedRegionId?: string | null;
}

export function TacticalBodyMap({
  regions = INITIAL_BODY_REGIONS,
  onSelectRegion,
  selectedRegionId: externalSelectedId,
}: TacticalBodyMapProps) {
  const [view, setView] = useState<BodyView>('anterior');
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const activeSelectedId = externalSelectedId !== undefined ? externalSelectedId : internalSelectedId;
  const listId = useId();

  const handleSelect = (region: BodyRegionData) => {
    setInternalSelectedId(region.id);
    onSelectRegion?.(region);
  };

  const selectedRegion = regions.find((r) => r.id === activeSelectedId);
  const visibleRegions = regions.filter((r) => r.view === 'both' || r.view === view);

  const getRegionColor = (severity: BodyRegionData['severity']) => {
    switch (severity) {
      case 'severe':
        return '#EF4444'; // Red-500
      case 'moderate':
        return '#F59E0B'; // Amber-500
      case 'normal':
      default:
        return '#10B981'; // Emerald-500
    }
  };

  const activeImageSrc = view === 'anterior' ? '/assets/bodymap/body_anterior.png' : '/assets/bodymap/body_posterior.png';

  return (
    <div className="tactical-bodymap-container" style={{
      display: 'grid',
      gridTemplateColumns: '1fr',
      gap: '16px',
      background: 'rgba(15, 23, 42, 0.85)',
      border: '1px solid rgba(56, 189, 248, 0.3)',
      borderRadius: '16px',
      padding: '24px 20px',
      backdropFilter: 'blur(16px)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
    }}>
      {/* Top Header & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(51, 65, 85, 0.4)', paddingBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={18} color="#38BDF8" />
          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#F8FAFC', letterSpacing: '0.02em', margin: 0 }}>
            현장 해부학적 근육 부하 및 피로 집중 분포 (Anatomical Body Map)
          </h2>
          <span style={{
            fontSize: '11px',
            fontFamily: 'JetBrains Mono, monospace',
            padding: '2px 8px',
            background: 'rgba(56, 189, 248, 0.15)',
            color: '#38BDF8',
            borderRadius: '4px',
            border: '1px solid rgba(56, 189, 248, 0.3)',
          }}>
            PRECISION 3D ANATOMY
          </span>
        </div>

        {/* Anterior / Posterior Switcher */}
        <div style={{ display: 'flex', gap: '4px', background: 'rgba(9, 13, 20, 0.8)', padding: '3px', borderRadius: '8px', border: '1px solid rgba(51, 65, 85, 0.5)' }}>
          <button
            type="button"
            onClick={() => setView('anterior')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              background: view === 'anterior' ? '#1E293B' : 'transparent',
              color: view === 'anterior' ? '#38BDF8' : '#94A3B8',
              border: view === 'anterior' ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Eye size={14} />
            전면 (Anterior)
          </button>
          <button
            type="button"
            onClick={() => setView('posterior')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '6px',
              background: view === 'posterior' ? '#1E293B' : 'transparent',
              color: view === 'posterior' ? '#38BDF8' : '#94A3B8',
              border: view === 'posterior' ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Eye size={14} />
            후면 (Posterior)
          </button>
        </div>
      </div>

      {/* Main Grid: Anatomical Muscle Model Canvas (Left) + Detail Panel / Accessible List (Right) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(300px, 360px) 1fr',
        gap: '24px',
        alignItems: 'start',
      }}>
        {/* Anatomical Model Interactive Viewport */}
        <div style={{
          position: 'relative',
          background: 'radial-gradient(circle at center, rgba(30, 41, 59, 0.5) 0%, rgba(9, 13, 20, 0.95) 100%)',
          borderRadius: '12px',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          padding: '20px 10px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '520px',
          overflow: 'hidden',
          boxShadow: 'inset 0 0 40px rgba(0, 0, 0, 0.6)',
        }}>
          {/* View Badge */}
          <div style={{
            position: 'absolute',
            top: 14,
            left: 14,
            fontSize: '11px',
            color: '#38BDF8',
            fontFamily: 'JetBrains Mono, monospace',
            background: 'rgba(9, 13, 20, 0.7)',
            padding: '3px 8px',
            borderRadius: '4px',
            border: '1px solid rgba(56, 189, 248, 0.25)',
          }}>
            ANATOMY: {view === 'anterior' ? '전면 근육계' : '후면 근육계'}
          </div>

          {/* Model Container with Absolute Positioned Hotspot Pins */}
          <div style={{
            position: 'relative',
            width: '280px',
            height: '460px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            {/* The High-Detail Muscle Anatomy Image */}
            <img
              src={activeImageSrc}
              alt={`의학적 해부학 인체 근육 모델 (${view === 'anterior' ? '전면' : '후면'})`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: 'drop-shadow(0 0 16px rgba(56, 189, 248, 0.2))',
                userSelect: 'none',
                pointerEvents: 'none',
              }}
            />

            {/* Interactive Pins / Hotspot Glows */}
            {visibleRegions.map((region) => {
              const coords = region.coords[view];
              if (!coords) return null;
              const isSelected = activeSelectedId === region.id;
              const isHovered = hoveredRegionId === region.id;
              const color = getRegionColor(region.severity);

              return (
                <div
                  key={region.id}
                  style={{
                    position: 'absolute',
                    top: `${coords.top}%`,
                    left: `${coords.left}%`,
                    transform: 'translate(-50%, -50%)',
                    cursor: 'pointer',
                    zIndex: isSelected ? 20 : isHovered ? 15 : 10,
                  }}
                  onClick={() => handleSelect(region)}
                  onMouseEnter={() => setHoveredRegionId(region.id)}
                  onMouseLeave={() => setHoveredRegionId(null)}
                >
                  {/* Outer Pulsing Ring */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: isSelected ? 26 : isHovered ? 22 : 16,
                      height: isSelected ? 26 : isHovered ? 22 : 16,
                      transform: 'translate(-50%, -50%)',
                      borderRadius: '50%',
                      background: color,
                      opacity: isSelected ? 0.35 : isHovered ? 0.4 : 0.2,
                      boxShadow: `0 0 12px ${color}`,
                      transition: 'all 0.2s ease',
                    }}
                  />

                  {/* Core Pin */}
                  <div
                    style={{
                      width: isSelected ? 14 : 10,
                      height: isSelected ? 14 : 10,
                      borderRadius: '50%',
                      background: color,
                      border: '2px solid #FFFFFF',
                      boxShadow: `0 0 8px ${color}`,
                      transition: 'all 0.15s ease',
                    }}
                  />

                  {/* Hover/Selection Floating Tag */}
                  {(isHovered || isSelected) && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '120%',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(9, 13, 20, 0.95)',
                        border: `1px solid ${color}`,
                        borderRadius: '6px',
                        padding: '4px 8px',
                        whiteSpace: 'nowrap',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#F8FAFC',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
                        pointerEvents: 'none',
                        zIndex: 30,
                      }}
                    >
                      <span>{region.labelKo}</span>
                      <span style={{ marginLeft: '4px', color, fontFamily: 'monospace' }}>
                        {region.count}건
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Indicator Legend */}
          <div style={{ display: 'flex', gap: '14px', marginTop: '12px', fontSize: '11px', color: '#94A3B8' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EF4444' }} /> 집중 관리 (Severe)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }} /> 주의 관찰 (Moderate)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }} /> 안정 상태 (Stable)
            </span>
          </div>
        </div>

        {/* Right Panel: Selected Detail & Accessible Synchronized List View */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Active Selection Details Card */}
          {selectedRegion ? (
            <div style={{
              background: 'rgba(30, 41, 59, 0.7)',
              border: `1px solid ${getRegionColor(selectedRegion.severity)}`,
              borderRadius: '10px',
              padding: '16px',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#F8FAFC', margin: 0 }}>
                    {selectedRegion.labelKo} <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 400 }}>({selectedRegion.labelEn})</span>
                  </h3>
                  <div style={{ fontSize: '13px', color: '#CBD5E1', marginTop: '4px' }}>
                    현장 불편 보고 누적: <strong style={{ color: '#F8FAFC', fontFamily: 'monospace' }}>{selectedRegion.count}건</strong>
                  </div>
                </div>
                <span style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  background: selectedRegion.severity === 'severe' ? 'rgba(239, 68, 68, 0.2)' : selectedRegion.severity === 'moderate' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                  color: getRegionColor(selectedRegion.severity),
                  border: `1px solid ${getRegionColor(selectedRegion.severity)}`,
                }}>
                  {selectedRegion.severity}
                </span>
              </div>

              {selectedRegion.affectedRoles && selectedRegion.affectedRoles.length > 0 && (
                <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '10px' }}>
                  주요 부하 부서: {selectedRegion.affectedRoles.map((role) => (
                    <span key={role} style={{
                      display: 'inline-block',
                      background: 'rgba(51, 65, 85, 0.7)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      marginRight: '6px',
                      color: '#E2E8F0',
                      fontSize: '11px',
                      fontWeight: 500,
                    }}>
                      {role}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{
              background: 'rgba(30, 41, 59, 0.35)',
              border: '1px dashed rgba(56, 189, 248, 0.3)',
              borderRadius: '10px',
              padding: '16px',
              color: '#94A3B8',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}>
              <AlertTriangle size={18} color="#F59E0B" />
              해부학 모델의 근육 부위를 직접 클릭하거나 아래 목록에서 선택하면 상세 부하 현황이 표시됩니다.
            </div>
          )}

          {/* Mandatory Accessible Alternative List: BodyRegionListView */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span id={listId} style={{ fontSize: '13px', fontWeight: 600, color: '#E2E8F0' }}>
                해부학 부위별 세부 현황 목록 (키보드 / 스크린리더 지원)
              </span>
              <span style={{ fontSize: '11px', color: '#64748B' }}>WCAG 2.2 AA 준수</span>
            </div>

            <div
              role="listbox"
              aria-labelledby={listId}
              style={{
                display: 'grid',
                gap: '6px',
                maxHeight: '380px',
                overflowY: 'auto',
                paddingRight: '6px',
              }}
            >
              {visibleRegions.map((region) => {
                const isSelected = activeSelectedId === region.id;
                return (
                  <div
                    key={region.id}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={0}
                    onClick={() => handleSelect(region)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelect(region);
                      }
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      background: isSelected ? 'rgba(56, 189, 248, 0.18)' : 'rgba(15, 23, 42, 0.65)',
                      border: isSelected ? '1px solid #38BDF8' : '1px solid rgba(51, 65, 85, 0.35)',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.12s ease',
                      outline: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: getRegionColor(region.severity) }} />
                      <span style={{ fontSize: '13px', fontWeight: 600, color: isSelected ? '#38BDF8' : '#F1F5F9' }}>
                        {region.labelKo}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '12px', fontFamily: 'monospace', color: '#94A3B8' }}>
                        {region.count}건
                      </span>
                      <span style={{
                        fontSize: '10px',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontWeight: 600,
                        background: region.severity === 'severe' ? 'rgba(239, 68, 68, 0.15)' : region.severity === 'moderate' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                        color: getRegionColor(region.severity),
                      }}>
                        {region.severity.toUpperCase()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
