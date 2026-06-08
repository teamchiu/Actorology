export const PRODUCT_POSITIONING = {
  name: 'Actorology',
  category: 'Production Health Intelligence',
  promise:
    'Actors spend one minute a day logging health signals; Actorology turns those signals into long-term body history and care priorities.',
  notA: [
    'medical diagnosis tool',
    'generic wellness tracker',
    'shoot / no-shoot gate',
  ],
} as const;

export const USER_ROLES = {
  actor: {
    primaryGoal: 'Log today quickly and receive a calm care priority.',
    screens: ['Today', 'My Day Fast Check', 'Trends', 'Settings'],
  },
  staff: {
    primaryGoal: 'Find who needs attention first and record care actions.',
    screens: ['Monitor', 'Actor Health Profile', 'Care Plan', 'Production Summary'],
  },
  admin: {
    primaryGoal: 'Govern access, roles, productions, and operational integrity.',
    screens: ['Admin Dashboard', 'Members', 'Production Settings'],
  },
} as const;

export const PRODUCT_MODULES = [
  {
    id: 'fast-check',
    name: 'My Day Fast Check',
    purpose: 'Capture the minimum daily signal in under 60 seconds on normal days.',
    rule: 'Ask less by default; ask deeper only when risk appears.',
  },
  {
    id: 'today',
    name: 'Today',
    purpose: 'Translate the daily signal into a personal care priority.',
    rule: 'Show the next useful action before detailed analytics.',
  },
  {
    id: 'monitor',
    name: 'Monitor',
    purpose: 'Help staff prioritize actors who need attention before high-load work.',
    rule: 'Priority first, averages second.',
  },
  {
    id: 'health-profile',
    name: 'Actor Health Profile',
    purpose: 'Connect daily signals with injury history, treatment, rehab, and care plans.',
    rule: 'This is the longitudinal memory of the actor body.',
  },
  {
    id: 'production-report',
    name: 'Production Report',
    purpose: 'Summarize health operations across a project.',
    rule: 'Turn daily care into production-level accountability.',
  },
] as const;

export const ACTION_LEVELS = {
  Green: {
    label: 'Normal Proceed',
    labelKo: '정상 진행',
    meaning: 'Current signals are compatible with expected production load.',
    meaningKo: '현재 신호가 예정된 촬영 부담과 대체로 맞습니다.',
    staffAction: 'Proceed and preserve recovery basics.',
    staffActionKo: '기본 워밍업, 수분, 회복 루틴을 유지하세요.',
  },
  Yellow: {
    label: 'Warm-up / Recovery',
    labelKo: '가벼운 관리',
    meaning: 'Mild risk signal or lower reserve is present.',
    meaningKo: '가벼운 위험 신호나 낮아진 여력이 관찰됩니다.',
    staffAction: 'Secure warm-up, hydration, and recovery windows.',
    staffActionKo: '워밍업, 수분 섭취, 대기 중 짧은 회복 시간을 확보하세요.',
  },
  Orange: {
    label: 'Review Load',
    labelKo: '부담 검토',
    meaning: 'Meaningful mismatch between health signal and production load.',
    meaningKo: '몸 상태 신호와 예정된 촬영 부담 사이에 의미 있는 불일치가 있습니다.',
    staffAction: 'Review repetitions, movement alternatives, and trainer confirmation.',
    staffActionKo: '반복 동작, 장면 강도, 대체 동선, 트레이너 확인 여부를 검토하세요.',
  },
  Red: {
    label: 'Staff Clearance',
    labelKo: '우선 확인',
    meaning: 'High risk signal requires staff or trainer review before high-load work.',
    meaningKo: '고부하 작업 전에 스태프 또는 트레이너의 우선 확인이 필요합니다.',
    staffAction: 'Discuss load reduction, substitution, or professional review.',
    staffActionKo: '강도 조정, 대체 동작, 전문가 확인을 먼저 논의하세요.',
  },
} as const;

export const UI_PRINCIPLES = [
  'Quiet professional instrument, not a dashboard toy.',
  'Actor screens should feel private, calm, and protective.',
  'Staff screens should put priority and next action before analytics.',
  'Use color as status language, not decoration.',
  'Use motion for state transition and confirmation, not visual noise.',
  'Never use medical diagnosis language unless entered by a qualified professional as a record.',
] as const;

export const PRODUCT_METRICS = [
  'daily_checkin_completion_rate',
  'median_checkin_duration',
  'checkins_under_60_seconds_rate',
  'orange_red_signals_reviewed',
  'active_care_plan_count',
  'recurring_body_area_detection_rate',
  'staff_response_time_to_high_risk_signal',
  'treatment_log_completion_rate',
  'production_health_report_completion_rate',
] as const;
