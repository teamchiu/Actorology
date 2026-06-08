import { create } from 'zustand';
import { useSettingsStore } from './stores/useSettingsStore';

type Language = 'ko' | 'en';

const dictionary = {
  ko: {
    // Today Screen
    today_label: '오늘',
    readiness_title: '장면 투입 준비도',
    status_ok: '최상의 컨디션 (OK)',
    status_watch: '주의 요망 (Watch)',
    status_focus: '집중 리셋 (Focus)',
    coaching_prefix: '오늘의 조언: ',
    insight_title: "Today's CHIU Insight",
    metric_sleep: '수면 회복',
    metric_load: '신체 부하',
    metric_readiness: '장면 준비도',
    checkin_cta_start: '현장 도착 체크 시작하기',
    checkin_cta_done: '오늘의 가이드 보기',
    
    // Check-in Questions
    q_sleep_duration: '어젯밤 실제 수면 시간은 어느 정도였나요?',
    q_sleep: '현장 도착 기준, 수면 회복감은 어떤가요?',
    q_sleep_continuity: '잠을 자는 동안 얼마나 자주 깨셨나요?',
    q_wake_readiness: '지금 몸이 바로 촬영장에 들어갈 수 있는 상태인가요?',
    q_energy: '지금 현장에서 느끼는 에너지 수준은?',
    q_recovery: '오늘 몸이 회복되어 있다고 느끼나요?',
    q_fatigue: '지금 전반적인 피로도는?',
    q_soreness: '지금 근육통/뻐근함은 어느 정도인가요?',
    q_joint_stiffness: '관절이나 허리/목의 뻣뻣함은 어떤가요?',
    q_mental: '현장 도착 후 정신적 긴장감은?',
    q_mood: '감정 상태는 얼마나 안정적인가요?',
    q_focus_clarity: '지금 대사, 동선, 큐를 처리할 집중 선명도는?',
    q_hydration_fuel: '수분 섭취와 식사/에너지 보충은 충분했나요?',
    q_illness: '감기, 몸살, 두통, 열감 같은 컨디션 이상 신호가 있나요?',
    q_area: '오늘 현장에서 특히 신경 쓰이는 부위',
    q_discomfort: '그 부위 또는 전신 불편함의 강도는?',
    q_scene_demand: '오늘 예정된 촬영/동작의 부담은?',
    q_demanding: '오늘 가장 부담되는 장면/동작',
    
    btn_next: '다음',
    btn_complete: '완료',
    
    // Status Levels
    lvl_1: '최악/매우 낮음',
    lvl_2: '부족함',
    lvl_3: '보통',
    lvl_4: '좋음',
    lvl_5: '최상/매우 높음',

    lvl_sleep_5: '최상 (매우 깊은 수면)',
    lvl_sleep_4: '좋음 (쾌적한 수면)',
    lvl_sleep_3: '보통 (자주 깸/선잠)',
    lvl_sleep_2: '부족함 (잠들기 어려움)',
    lvl_sleep_1: '최악 (거의 못 잠)',

    lvl_sleep_duration_5: '8시간 이상 (충분히 잤음)',
    lvl_sleep_duration_4: '7-8시간 (대체로 충분)',
    lvl_sleep_duration_3: '6-7시간 (보통)',
    lvl_sleep_duration_2: '4-6시간 (부족)',
    lvl_sleep_duration_1: '4시간 미만 (매우 부족)',

    lvl_sleep_continuity_5: '거의 깨지 않음',
    lvl_sleep_continuity_4: '1회 정도 깸',
    lvl_sleep_continuity_3: '2-3회 깸',
    lvl_sleep_continuity_2: '자주 깸',
    lvl_sleep_continuity_1: '거의 깊게 자지 못함',

    lvl_wake_5: '바로 움직일 수 있을 만큼 가뿐함',
    lvl_wake_4: '조금 지나면 괜찮아짐',
    lvl_wake_3: '보통',
    lvl_wake_2: '몸이 무겁고 느림',
    lvl_wake_1: '촬영 전 회복 시간이 필요함',
    
    lvl_energy_5: '최상 (활기차고 가뿐함)',
    lvl_energy_4: '좋음 (가벼운 몸 상태)',
    lvl_energy_3: '보통 (일상적인 상태)',
    lvl_energy_2: '낮음 (기운이 없고 처짐)',
    lvl_energy_1: '최악 (완전 무기력함)',

    lvl_recovery_5: '완전히 회복된 느낌',
    lvl_recovery_4: '대체로 회복됨',
    lvl_recovery_3: '보통',
    lvl_recovery_2: '덜 회복됨',
    lvl_recovery_1: '회복이 거의 안 됨',
    
    lvl_fatigue_5: '매우 심함 (피로 누적/탈진)',
    lvl_fatigue_4: '높음 (상당히 피곤함)',
    lvl_fatigue_3: '보통 (약간의 피로감)',
    lvl_fatigue_2: '낮음 (비교적 개운함)',
    lvl_fatigue_1: '최상 (피로 없음/개운함)',

    lvl_soreness_5: '매우 심함 (거동이 불편함)',
    lvl_soreness_4: '높음 (근육 뭉침/통증 심함)',
    lvl_soreness_3: '보통 (움직일 때 약간 뻐근함)',
    lvl_soreness_2: '거의 없음 (약간의 자극만 있음)',
    lvl_soreness_1: '최상 (근육통/통증 전혀 없음)',

    lvl_joint_5: '매우 뻣뻣함 (가동 범위 제한)',
    lvl_joint_4: '높음 (워밍업 필요)',
    lvl_joint_3: '보통 (움직이면 풀릴 듯함)',
    lvl_joint_2: '낮음 (약간만 있음)',
    lvl_joint_1: '없음 (부드럽게 움직임)',

    lvl_mental_5: '매우 심함 (극도의 불안/스트레스)',
    lvl_mental_4: '높음 (예민하고 긴장됨)',
    lvl_mental_3: '보통 (적당한 긴장 유지)',
    lvl_mental_2: '낮음 (비교적 차분함)',
    lvl_mental_1: '최상 (매우 편안하고 안정됨)',

    lvl_mood_5: '매우 안정적이고 여유 있음',
    lvl_mood_4: '대체로 안정적',
    lvl_mood_3: '보통',
    lvl_mood_2: '예민하거나 흔들림',
    lvl_mood_1: '감정 조절이 어려움',

    lvl_focus_5: '매우 선명함 (큐/동선 처리 좋음)',
    lvl_focus_4: '대체로 선명함',
    lvl_focus_3: '보통',
    lvl_focus_2: '흐릿함 (실수 가능성 있음)',
    lvl_focus_1: '집중 유지가 어려움',

    lvl_hydration_5: '충분함 (식사/수분 모두 좋음)',
    lvl_hydration_4: '대체로 충분',
    lvl_hydration_3: '보통',
    lvl_hydration_2: '부족함',
    lvl_hydration_1: '매우 부족함',

    lvl_discomfort_5: '매우 심함 (촬영/동작 수행 불가)',
    lvl_discomfort_4: '심함 (동작 시 상당한 제한/통증)',
    lvl_discomfort_3: '보통 (거슬리나 수행은 가능)',
    lvl_discomfort_2: '경미함 (가끔 의식되는 수준)',
    lvl_discomfort_1: '없음 (정상 상태/불편함 없음)',

    lvl_scene_demand_5: '매우 높음 (액션/와이어/긴 감정 신)',
    lvl_scene_demand_4: '높음 (반복 동작 또는 긴 촬영)',
    lvl_scene_demand_3: '보통',
    lvl_scene_demand_2: '낮음',
    lvl_scene_demand_1: '매우 낮음',

    lvl_illness_5: '강함 (열감/몸살/두통 등 뚜렷함)',
    lvl_illness_4: '있음 (컨디션 저하가 느껴짐)',
    lvl_illness_3: '애매함 (약간 이상함)',
    lvl_illness_2: '거의 없음',
    lvl_illness_1: '없음',

    // Body Parts
    'checkin.body.neck': '목',
    'checkin.body.shoulders': '어깨',
    'checkin.body.elbows': '팔꿈치',
    'checkin.body.wrists': '손목',
    'checkin.body.abdomen': '복부',
    'checkin.body.pelvis': '골반',
    'checkin.body.joints': '무릎/관절',
    'checkin.body.ankles': '발목',
    'checkin.body.back_up': '등',
    'checkin.body.back_low': '허리',
  },
  en: {
    // Today Screen
    today_label: 'TODAY',
    readiness_title: 'SCENE READINESS',
    status_ok: 'OPTIMAL (OK)',
    status_watch: 'CAUTION (Watch)',
    status_focus: 'RESTORE (Focus)',
    coaching_prefix: 'ADVICE: ',
    insight_title: "Today's CHIU Insight",
    metric_sleep: 'Sleep Recovery',
    metric_load: 'Body Load',
    metric_readiness: 'Readiness',
    checkin_cta_start: 'Start Call-Time Check',
    checkin_cta_done: 'View Today\'s Guidance',
    
    // Check-in Questions
    q_sleep_duration: 'How much actual sleep did you get last night?',
    q_sleep: 'At call time, how recovered does your sleep feel?',
    q_sleep_continuity: 'How continuous was your sleep?',
    q_wake_readiness: 'Can your body enter set work right now?',
    q_energy: 'Current on-set energy level?',
    q_recovery: 'How recovered does your body feel today?',
    q_fatigue: 'Current overall fatigue?',
    q_soreness: 'Current soreness or body stiffness?',
    q_joint_stiffness: 'Joint, back, or neck stiffness?',
    q_mental: 'Mental tension after arriving on set?',
    q_mood: 'How stable is your emotional state?',
    q_focus_clarity: 'Right now, how clear is your focus for lines, cues, and blocking?',
    q_hydration_fuel: 'Hydration and fueling status?',
    q_illness: 'Any illness-like signals such as headache, feverishness, or body aches?',
    q_area: 'Area that needs attention on set today?',
    q_discomfort: 'Discomfort intensity in that area or overall?',
    q_scene_demand: 'Demand of today\'s scheduled scene/move?',
    q_demanding: 'Most demanding scene/move today?',
    
    btn_next: 'NEXT',
    btn_complete: 'COMPLETE',
    
    // Status Levels
    lvl_1: 'Poor/Very Low',
    lvl_2: 'Fair',
    lvl_3: 'Good',
    lvl_4: 'Very Good',
    lvl_5: 'Elite/Optimal',

    lvl_sleep_5: 'Elite (Very deep sleep)',
    lvl_sleep_4: 'Good (Comfortable sleep)',
    lvl_sleep_3: 'Fair (Tossed & turned)',
    lvl_sleep_2: 'Poor (Hard to fall asleep)',
    lvl_sleep_1: 'Worst (Barely slept)',

    lvl_sleep_duration_5: '8+ hours',
    lvl_sleep_duration_4: '7-8 hours',
    lvl_sleep_duration_3: '6-7 hours',
    lvl_sleep_duration_2: '4-6 hours',
    lvl_sleep_duration_1: 'Under 4 hours',

    lvl_sleep_continuity_5: 'Almost no awakenings',
    lvl_sleep_continuity_4: 'Woke once',
    lvl_sleep_continuity_3: 'Woke 2-3 times',
    lvl_sleep_continuity_2: 'Frequent awakenings',
    lvl_sleep_continuity_1: 'Barely slept deeply',

    lvl_wake_5: 'Ready to move immediately',
    lvl_wake_4: 'Good after a short ramp-up',
    lvl_wake_3: 'Average',
    lvl_wake_2: 'Heavy and slow',
    lvl_wake_1: 'Need recovery before shooting',
    
    lvl_energy_5: 'Elite (Fully energized)',
    lvl_energy_4: 'Good (Light & active)',
    lvl_energy_3: 'Fair (Normal energy)',
    lvl_energy_2: 'Low (Tired & heavy)',
    lvl_energy_1: 'Worst (Completely drained)',

    lvl_recovery_5: 'Fully recovered',
    lvl_recovery_4: 'Mostly recovered',
    lvl_recovery_3: 'Average',
    lvl_recovery_2: 'Under-recovered',
    lvl_recovery_1: 'Barely recovered',
    
    lvl_fatigue_5: 'Very Severe (Exhausted)',
    lvl_fatigue_4: 'High Fatigue',
    lvl_fatigue_3: 'Moderate Fatigue',
    lvl_fatigue_2: 'Low Fatigue',
    lvl_fatigue_1: 'Elite (No fatigue)',

    lvl_soreness_5: 'Very Severe (Pain/Stiff)',
    lvl_soreness_4: 'High Soreness',
    lvl_soreness_3: 'Moderate Soreness',
    lvl_soreness_2: 'Mild Soreness',
    lvl_soreness_1: 'Elite (No soreness)',

    lvl_joint_5: 'Very stiff (range limited)',
    lvl_joint_4: 'High stiffness',
    lvl_joint_3: 'Moderate stiffness',
    lvl_joint_2: 'Mild stiffness',
    lvl_joint_1: 'No stiffness',

    lvl_mental_5: 'Very Severe (High stress)',
    lvl_mental_4: 'High Tension',
    lvl_mental_3: 'Moderate Tension',
    lvl_mental_2: 'Low Tension',
    lvl_mental_1: 'Elite (Fully relaxed)',

    lvl_mood_5: 'Very stable and calm',
    lvl_mood_4: 'Mostly stable',
    lvl_mood_3: 'Average',
    lvl_mood_2: 'Reactive or unsettled',
    lvl_mood_1: 'Hard to regulate',

    lvl_focus_5: 'Very clear',
    lvl_focus_4: 'Mostly clear',
    lvl_focus_3: 'Average',
    lvl_focus_2: 'Foggy',
    lvl_focus_1: 'Hard to sustain focus',

    lvl_hydration_5: 'Well hydrated and fueled',
    lvl_hydration_4: 'Mostly sufficient',
    lvl_hydration_3: 'Average',
    lvl_hydration_2: 'Low',
    lvl_hydration_1: 'Very low',

    lvl_discomfort_5: 'Very Severe (Unable to move)',
    lvl_discomfort_4: 'Severe Pain/Limit',
    lvl_discomfort_3: 'Moderate/Noticeable',
    lvl_discomfort_2: 'Mild/Occasional',
    lvl_discomfort_1: 'None (Perfect / Normal)',

    lvl_scene_demand_5: 'Very high',
    lvl_scene_demand_4: 'High',
    lvl_scene_demand_3: 'Moderate',
    lvl_scene_demand_2: 'Low',
    lvl_scene_demand_1: 'Very low',

    lvl_illness_5: 'Strong symptoms',
    lvl_illness_4: 'Noticeable symptoms',
    lvl_illness_3: 'Slightly off',
    lvl_illness_2: 'Almost none',
    lvl_illness_1: 'None',

    // Body Parts
    'checkin.body.neck': 'Neck',
    'checkin.body.shoulders': 'Shoulders',
    'checkin.body.elbows': 'Elbows',
    'checkin.body.wrists': 'Wrists',
    'checkin.body.abdomen': 'Abdomen',
    'checkin.body.pelvis': 'Pelvis',
    'checkin.body.joints': 'Knees/Joints',
    'checkin.body.ankles': 'Ankles',
    'checkin.body.back_up': 'Upper Back',
    'checkin.body.back_low': 'Lower Back',
  }
};

interface I18nState {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
}

export const useI18nStore = create<I18nState>((set, get) => {
  // Sync changes from useSettingsStore to keep in sync
  useSettingsStore.subscribe((settingsState) => {
    if (settingsState.lang !== get().lang) {
      set({ lang: settingsState.lang as Language });
    }
  });

  return {
    lang: (useSettingsStore.getState()?.lang || 'ko') as Language,
    setLang: (lang) => {
      if (useSettingsStore.getState()?.lang !== lang) {
        useSettingsStore.getState().setLang(lang);
      }
      set({ lang });
    },
    t: (key) => (dictionary[get().lang] as Record<string, string>)[key] || key,
  };
});

export const useT = () => useI18nStore((state) => state.t);
