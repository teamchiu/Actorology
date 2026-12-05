import { useState } from 'react';
import { Activity, Check, RotateCcw, Sparkles } from 'lucide-react';
import type { BodyConditionData } from '../../types';

import { REGIONS, SYMPTOM_TAGS, IMPACT_TAGS, type RegionDefinition } from './bodyConditionConstants';

export type { RegionDefinition };

export interface InteractiveBodyConditionMapperProps {
  value?: BodyConditionData;
  onChange: (value: BodyConditionData) => void;
  title?: string;
  helperText?: string;
  compact?: boolean;
  lang?: 'ko' | 'en';
}

const englishLabels: Record<string, string> = {
  neck: 'Neck and upper traps', shoulder_l: 'Left shoulder', shoulder_r: 'Right shoulder',
  upper_back: 'Upper back and shoulder blades', chest_core: 'Chest and abdomen', lower_back: 'Lower back and hips',
  arm_wrist_l: 'Left arm and wrist', arm_wrist_r: 'Right arm and wrist', hip_pelvis: 'Hips and pelvis',
  leg_knee_l: 'Left thigh and knee', leg_knee_r: 'Right thigh and knee',
  ankle_foot_l: 'Left ankle and foot', ankle_foot_r: 'Right ankle and foot',
  stiffness: 'Muscle stiffness or tightness', sharp_nerve: 'Tingling or sharp pain', joint_rom: 'Joint stiffness or limited movement',
  bruise_friction: 'Bruising, chafing, or pressure', heaviness_ache: 'Heaviness or dull ache',
  action_jump: 'Difficulty running or jumping', bending_twisting: 'Difficulty bending or twisting',
  gear_costume_pressure: 'Pressure from costume or equipment', prolonged_standing: 'Difficulty standing for long periods',
  normal_daily: 'No impact beyond normal activity',
};

export default function InteractiveBodyConditionMapper({
  value = { regions: [], symptoms: [], impacts: [] },
  onChange,
  title = '내 몸 상태 구체적으로 그리기',
  helperText = '어느 부위가 어떻게 불편한지 짚어두면, 상태 변화를 추적하고 현장 케어를 정확히 준비할 수 있어요.',
  compact = false,
  lang = 'ko',
}: InteractiveBodyConditionMapperProps) {
  const t = (ko: string, en: string) => lang === 'ko' ? ko : en;
  const itemLabel = (id: string, ko: string) => t(ko, englishLabels[id] ?? id);
  const [activeView, setActiveView] = useState<'anterior' | 'posterior'>('anterior');

  const selectedRegions = value.regions ?? [];
  const selectedSymptoms = value.symptoms ?? [];
  const selectedImpacts = value.impacts ?? [];

  const toggleRegion = (id: string) => {
    const next = selectedRegions.includes(id)
      ? selectedRegions.filter(item => item !== id)
      : [...selectedRegions, id];
    onChange({ ...value, regions: next });
  };

  const toggleSymptom = (id: string) => {
    const next = selectedSymptoms.includes(id)
      ? selectedSymptoms.filter(item => item !== id)
      : [...selectedSymptoms, id];
    onChange({ ...value, symptoms: next });
  };

  const toggleImpact = (id: string) => {
    const next = selectedImpacts.includes(id)
      ? selectedImpacts.filter(item => item !== id)
      : [...selectedImpacts, id];
    onChange({ ...value, impacts: next });
  };

  const clearAll = () => {
    onChange({ regions: [], symptoms: [], impacts: [] });
  };

  const visibleRegions = REGIONS.filter(r => r.view === 'both' || r.view === activeView);
  const selectedRegionLabels = REGIONS.filter(r => selectedRegions.includes(r.id)).map(r => itemLabel(r.id, r.labelKo));
  const selectedSymptomLabels = SYMPTOM_TAGS.filter(s => selectedSymptoms.includes(s.id)).map(s => itemLabel(s.id, s.label));
  const selectedImpactLabels = IMPACT_TAGS.filter(i => selectedImpacts.includes(i.id)).map(i => itemLabel(i.id, i.label));

  const hasAnySelection = selectedRegions.length > 0 || selectedSymptoms.length > 0 || selectedImpacts.length > 0;

  return (
    <div className={`ios-body-mapper ${compact ? 'is-compact' : ''}`}>
      {/* Title & Description */}
      <div className="ios-body-mapper__header">
        <div className="ios-body-mapper__title-row">
          <Activity size={18} className="ios-body-mapper__icon" />
          <h3 className="ios-body-mapper__title">{title}</h3>
        </div>
        {helperText && <p className="ios-body-mapper__desc">{helperText}</p>}
      </div>

      {/* View Switcher: Anterior (Front) vs Posterior (Back) */}
      <div className="ios-body-mapper__view-toggle ios-segmented-bar">
        <button
          type="button"
          aria-pressed={activeView === 'anterior'}
          onClick={() => setActiveView('anterior')}
          className="ios-segmented-item"
        >
          {t('앞면 (전면)', 'Front')}
        </button>
        <button
          type="button"
          aria-pressed={activeView === 'posterior'}
          onClick={() => setActiveView('posterior')}
          className="ios-segmented-item"
        >
          {t('뒷면 (후면)', 'Back')}
        </button>
      </div>

      {/* Anatomical Silhouette Visual + Hotspots */}
      <div className="ios-body-mapper__viewport-wrap">
        <div className="ios-body-mapper__silhouette-card">
          <svg
            viewBox="0 0 200 350"
            className="ios-body-mapper__svg"
            role="img"
            aria-label={activeView === 'anterior' ? t('인체 앞면 부위 선택', 'Front body map') : t('인체 뒷면 부위 선택', 'Back body map')}
          >
            <defs>
              <radialGradient id="bodyGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0A84FF" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#0A84FF" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="silhouetteGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0.16)" />
                <stop offset="100%" stopColor="rgba(255, 255, 255, 0.08)" />
              </linearGradient>
            </defs>

            {/* Anatomical Ambient Background Glow */}
            <circle cx="100" cy="175" r="95" fill="url(#bodyGlow)" />

            {/* Stylized Vector Human Silhouette Path */}
            <g className="ios-body-mapper__body-outline" fill="url(#silhouetteGrad)" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="1.2">
              {/* Head */}
              <ellipse cx="100" cy="24" rx="15" ry="19" />
              {/* Neck */}
              <path d="M94 40 L94 54 L106 54 L106 40 Z" />
              {/* Torso & Shoulders */}
              <path d="M94 54 C80 56 66 64 54 72 C50 75 48 80 50 86 L56 130 C58 138 64 142 70 142 L72 176 C72 186 78 194 88 196 L88 200 L112 200 L112 196 C122 194 128 186 128 176 L130 142 C136 142 142 138 144 130 L150 86 C152 80 150 75 146 72 C134 64 120 56 106 54 Z" />
              {/* Left Arm */}
              <path d="M50 86 L36 140 C34 148 36 156 42 168 L44 180 L40 184 L34 172 C30 158 28 144 32 130 L44 80 Z" />
              {/* Right Arm */}
              <path d="M150 86 L164 140 C166 148 164 156 158 168 L156 180 L160 184 L166 172 C170 158 172 144 168 130 L156 80 Z" />
              {/* Left Leg */}
              <path d="M88 200 L84 250 C83 258 82 266 81 278 L80 320 C80 326 77 330 73 332 L68 333 L68 338 L84 338 C90 336 92 330 92 322 L94 278 C95 266 96 258 97 250 L98 200 Z" />
              {/* Right Leg */}
              <path d="M102 200 L103 250 C104 258 105 266 106 278 L108 322 C108 330 110 336 116 338 L132 338 L132 333 L127 332 C123 330 120 326 120 320 L119 278 C118 266 117 258 116 250 L112 200 Z" />
            </g>

            {/* Interactive Region Hotspot Circles */}
            {visibleRegions.map(region => {
              const coords = activeView === 'anterior' ? region.coords.anterior : region.coords.posterior;
              if (!coords) return null;
              const isSelected = selectedRegions.includes(region.id);

              return (
                <g
                  key={region.id}
                  className={`ios-hotspot-group ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => toggleRegion(region.id)}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${itemLabel(region.id, region.labelKo)} ${isSelected ? t('선택 해제', 'selected') : t('선택', 'unselected')}`}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleRegion(region.id);
                    }
                  }}
                >
                  {/* Outer Pulsing Wave for Selected Target */}
                  {isSelected && (
                    <circle
                      cx={coords.cx}
                      cy={coords.cy}
                      r={coords.r + 7}
                      className="ios-hotspot-ripple"
                    />
                  )}
                  {/* Hotspot Target Area */}
                  <circle cx={coords.cx} cy={coords.cy} r={coords.r} vectorEffect="non-scaling-stroke"
                    className="ios-hotspot-target" aria-hidden="true" />
                  <circle
                    cx={coords.cx}
                    cy={coords.cy}
                    r={coords.r}
                    className="ios-hotspot-circle"
                  />
                  {/* Center Dot Indicator */}
                  <circle
                    cx={coords.cx}
                    cy={coords.cy}
                    r={isSelected ? 4.5 : 3}
                    className="ios-hotspot-dot"
                  />
                  {/* Hotspot Abbreviation Tag */}
                  <text
                    x={coords.cx}
                    y={coords.cy + coords.r + 11}
                    className="ios-hotspot-text"
                    textAnchor="middle"
                  >
                    {itemLabel(region.id, region.labelShort)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Tactical Quick-Select Pill Grid */}
        <div className="ios-body-mapper__chips-panel">
          <div className="ios-body-mapper__section-subtitle">
            <span>{t('부위 터치 선택', 'Choose areas')}</span>
            <span className="ios-body-mapper__count-badge">{selectedRegions.length}{t('개 선택', ' selected')}</span>
          </div>
          <div className="ios-body-mapper__region-chips">
            {REGIONS.map(region => {
              const isSelected = selectedRegions.includes(region.id);
              return (
                <button
                  key={region.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleRegion(region.id)}
                  className={`ios-region-chip ${isSelected ? 'is-active' : ''}`}
                >
                  <span className="ios-region-chip__dot" />
                  <span className="ios-region-chip__label">{itemLabel(region.id, region.labelKo)}</span>
                  {isSelected && <Check size={12} className="ios-region-chip__check" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sensation / Quality Tags Section */}
      <div className="ios-body-mapper__tags-section">
        <div className="ios-body-mapper__section-subtitle">
          <span>{t('어떤 느낌이 드나요? (통증·불편 양상)', 'What does the discomfort feel like?')}</span>
          {selectedSymptoms.length > 0 && (
            <span className="ios-body-mapper__count-badge">{selectedSymptoms.length}{t('개', ' selected')}</span>
          )}
        </div>
        <div className="ios-body-mapper__tag-grid">
          {SYMPTOM_TAGS.map(tag => {
            const isSelected = selectedSymptoms.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleSymptom(tag.id)}
                className={`ios-symptom-tag ${isSelected ? 'is-selected' : ''}`}
              >
                <span className="ios-symptom-tag__icon">{tag.icon}</span>
                <span className="ios-symptom-tag__label">{itemLabel(tag.id, tag.label)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Functional & Movement Impact Section */}
      <div className="ios-body-mapper__tags-section">
        <div className="ios-body-mapper__section-subtitle">
          <span>{t('오늘 움직임이나 촬영에 미치는 영향', 'Impact on movement or filming')}</span>
          {selectedImpacts.length > 0 && (
            <span className="ios-body-mapper__count-badge">{selectedImpacts.length}{t('개', ' selected')}</span>
          )}
        </div>
        <div className="ios-body-mapper__tag-grid">
          {IMPACT_TAGS.map(tag => {
            const isSelected = selectedImpacts.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleImpact(tag.id)}
                className={`ios-impact-tag ${isSelected ? 'is-selected' : ''}`}
              >
                <span className="ios-impact-tag__icon">{tag.icon}</span>
                <span className="ios-impact-tag__label">{itemLabel(tag.id, tag.label)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Condition Summary Capsule */}
      {hasAnySelection && (
        <div className="ios-body-mapper__summary-card">
          <div className="ios-body-mapper__summary-header">
            <div className="ios-body-mapper__summary-title">
              <Sparkles size={14} className="ios-body-mapper__sparkle-icon" />
              <span>{t('기록된 자가 신체 상태 요약', 'Body self-check summary')}</span>
            </div>
            <button
              type="button"
              onClick={clearAll}
              className="ios-body-mapper__reset-btn"
              aria-label={t('신체 선택 전체 초기화', 'Clear all body selections')}
            >
              <RotateCcw size={12} />
              <span>{t('초기화', 'Clear')}</span>
            </button>
          </div>

          <div className="ios-body-mapper__summary-rows">
            {selectedRegionLabels.length > 0 && (
              <div className="ios-body-mapper__summary-row">
                <span className="ios-body-mapper__row-tag">{t('부위', 'Areas')}</span>
                <span className="ios-body-mapper__row-val">{selectedRegionLabels.join(' · ')}</span>
              </div>
            )}
            {selectedSymptomLabels.length > 0 && (
              <div className="ios-body-mapper__summary-row">
                <span className="ios-body-mapper__row-tag">{t('양상', 'Symptoms')}</span>
                <span className="ios-body-mapper__row-val">{selectedSymptomLabels.join(' · ')}</span>
              </div>
            )}
            {selectedImpactLabels.length > 0 && (
              <div className="ios-body-mapper__summary-row">
                <span className="ios-body-mapper__row-tag">{t('동작 영향', 'Activity impact')}</span>
                <span className="ios-body-mapper__row-val">{selectedImpactLabels.join(' · ')}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
