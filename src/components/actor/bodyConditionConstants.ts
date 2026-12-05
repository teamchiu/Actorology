export interface RegionDefinition {
  id: string;
  labelKo: string;
  labelShort: string;
  category: 'upper' | 'core' | 'lower';
  view: 'anterior' | 'posterior' | 'both';
  coords: {
    anterior?: { cx: number; cy: number; r: number };
    posterior?: { cx: number; cy: number; r: number };
  };
}

export const REGIONS: RegionDefinition[] = [
  { id: 'neck', labelKo: '목 / 경추', labelShort: '목', category: 'upper', view: 'both', coords: { anterior: { cx: 100, cy: 48, r: 12 }, posterior: { cx: 100, cy: 48, r: 12 } } },
  { id: 'shoulder_l', labelKo: '왼쪽 어깨', labelShort: '왼쪽 어깨', category: 'upper', view: 'both', coords: { anterior: { cx: 62, cy: 74, r: 14 }, posterior: { cx: 138, cy: 74, r: 14 } } },
  { id: 'shoulder_r', labelKo: '오른쪽 어깨', labelShort: '오른쪽 어깨', category: 'upper', view: 'both', coords: { anterior: { cx: 138, cy: 74, r: 14 }, posterior: { cx: 62, cy: 74, r: 14 } } },
  { id: 'upper_back', labelKo: '등 상부 / 흉추', labelShort: '등 상부', category: 'core', view: 'posterior', coords: { posterior: { cx: 100, cy: 96, r: 16 } } },
  { id: 'chest_core', labelKo: '가슴 / 복부', labelShort: '가슴·복부', category: 'core', view: 'anterior', coords: { anterior: { cx: 100, cy: 108, r: 16 } } },
  { id: 'lower_back', labelKo: '허리 / 요추', labelShort: '허리·요추', category: 'core', view: 'both', coords: { anterior: { cx: 100, cy: 146, r: 14 }, posterior: { cx: 100, cy: 144, r: 16 } } },
  { id: 'arm_wrist_l', labelKo: '왼쪽 팔·손목', labelShort: '왼팔·손목', category: 'upper', view: 'both', coords: { anterior: { cx: 42, cy: 156, r: 13 }, posterior: { cx: 158, cy: 156, r: 13 } } },
  { id: 'arm_wrist_r', labelKo: '오른쪽 팔·손목', labelShort: '오른팔·손목', category: 'upper', view: 'both', coords: { anterior: { cx: 158, cy: 156, r: 13 }, posterior: { cx: 42, cy: 156, r: 13 } } },
  { id: 'hip_pelvis', labelKo: '골반 / 고관절', labelShort: '골반·고관절', category: 'lower', view: 'both', coords: { anterior: { cx: 100, cy: 182, r: 16 }, posterior: { cx: 100, cy: 184, r: 16 } } },
  { id: 'leg_knee_l', labelKo: '왼쪽 무릎·허벅지', labelShort: '왼쪽 무릎', category: 'lower', view: 'both', coords: { anterior: { cx: 78, cy: 242, r: 15 }, posterior: { cx: 122, cy: 242, r: 15 } } },
  { id: 'leg_knee_r', labelKo: '오른쪽 무릎·허벅지', labelShort: '오른쪽 무릎', category: 'lower', view: 'both', coords: { anterior: { cx: 122, cy: 242, r: 15 }, posterior: { cx: 78, cy: 242, r: 15 } } },
  { id: 'ankle_foot_l', labelKo: '왼쪽 발목·발', labelShort: '왼쪽 발목', category: 'lower', view: 'both', coords: { anterior: { cx: 78, cy: 308, r: 13 }, posterior: { cx: 122, cy: 308, r: 13 } } },
  { id: 'ankle_foot_r', labelKo: '오른쪽 발목·발', labelShort: '오른쪽 발목', category: 'lower', view: 'both', coords: { anterior: { cx: 122, cy: 308, r: 13 }, posterior: { cx: 78, cy: 308, r: 13 } } },
];

export const SYMPTOM_TAGS = [
  { id: 'stiffness', label: '근육 뭉침·뻐근함', icon: '⚡' },
  { id: 'sharp_nerve', label: '찌릿함·날카로운 통증', icon: '🎯' },
  { id: 'joint_rom', label: '관절 뻑뻑함·가동범위 제한', icon: '🔄' },
  { id: 'bruise_friction', label: '타박·멍·쓸림', icon: '🩹' },
  { id: 'heaviness_ache', label: '무거움·둔통', icon: '💤' },
];

export const IMPACT_TAGS = [
  { id: 'action_jump', label: '달리기·도약 부담', icon: '🏃' },
  { id: 'bending_twisting', label: '숙이기·비틀기 부담', icon: '🧘' },
  { id: 'gear_costume_pressure', label: '의상·와이어·장비 압박', icon: '🦺' },
  { id: 'prolonged_standing', label: '장시간 기립·대기 부담', icon: '⏱️' },
  { id: 'normal_daily', label: '일상 움직임은 무리 없음', icon: '✨' },
];
