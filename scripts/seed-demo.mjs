#!/usr/bin/env node
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';

const args = new Set(process.argv.slice(2));
const useProd = args.has('--prod');
const useEmulator = args.has('--emulator') || !useProd;
const dryRun = args.has('--dry-run');
const projectId = useProd ? process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID || 'team-chiu-os' : 'team-chiu-os';
const productionId = 'DEMO_FILM_01';
const password = process.env.ACTOROLOGY_DEMO_PASSWORD || '';

if (useProd && !dryRun && process.env.ALLOW_DEMO_PROD_SEED !== 'I_UNDERSTAND_THIS_WRITES_DEMO_DATA') {
  throw new Error('Production demo seeding is blocked. Set ALLOW_DEMO_PROD_SEED=I_UNDERSTAND_THIS_WRITES_DEMO_DATA to continue intentionally.');
}

if (useEmulator) {
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
  process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';
}

const users = [
  {
    key: 'admin',
    email: 'demo.admin@actorology.local',
    displayName: 'TEAM CHIU 운영',
    role: 'admin',
    status: 'approved',
  },
  {
    key: 'staff',
    email: 'demo.staff@actorology.local',
    displayName: '현장 컨디션 매니저',
    role: 'staff',
    status: 'approved',
  },
  {
    key: 'ready',
    email: 'demo.actor.ready@actorology.local',
    displayName: '정서윤',
    role: 'actor',
    status: 'approved',
    pattern: 'ready',
  },
  {
    key: 'recover',
    email: 'demo.actor.recover@actorology.local',
    displayName: '한도윤',
    role: 'actor',
    status: 'approved',
    pattern: 'recover',
  },
  {
    key: 'load',
    email: 'demo.actor.load@actorology.local',
    displayName: '민재하',
    role: 'actor',
    status: 'approved',
    pattern: 'load',
  },
  {
    key: 'missing',
    email: 'demo.actor.missing@actorology.local',
    displayName: '이유나',
    role: 'actor',
    status: 'approved',
    pattern: 'missing',
  },
];

const patterns = {
  ready: {
    shareDetailedPain: true,
    rows: [
      [5, 1, 1, 5, '전신', 2],
      [4, 2, 1, 4, '어깨', 2],
      [5, 1, 2, 5, '전신', 3],
      [4, 2, 2, 4, '목', 2],
      [5, 1, 1, 5, '전신', 2],
      [4, 2, 1, 4, '어깨', 3],
      [5, 1, 1, 5, '전신', 2],
      [4, 2, 2, 4, '목', 2],
    ],
  },
  recover: {
    shareDetailedPain: true,
    rows: [
      [2, 4, 4, 2, '허리', 3],
      [2, 5, 4, 2, '허리', 4],
      [1, 5, 5, 1, '골반', 4],
      [2, 4, 4, 2, '허리', 3],
      [2, 4, 5, 2, '허리', 4],
      [1, 5, 4, 1, '골반', 4],
      [2, 4, 4, 2, '허리', 3],
      [2, 5, 4, 2, '허리', 4],
    ],
  },
  load: {
    shareDetailedPain: true,
    rows: [
      [3, 3, 3, 3, '무릎', 5],
      [3, 4, 3, 3, '발목', 5],
      [3, 3, 4, 3, '무릎', 5],
      [2, 4, 4, 2, '무릎', 5],
      [3, 4, 3, 3, '발목', 4],
      [3, 3, 4, 3, '무릎', 5],
      [2, 4, 4, 2, '무릎', 5],
      [3, 4, 3, 3, '발목', 5],
    ],
  },
};

function log(message) {
  console.log(`[seed-demo] ${message}`);
}

function localDate(offsetDays = 0) {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  kst.setUTCDate(kst.getUTCDate() + offsetDays);
  return kst.toISOString().slice(0, 10);
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function asScore(value) {
  return clamp((value - 1) * 25);
}

function inverseScore(value) {
  return clamp((5 - value) * 25);
}

function weightedScore(items) {
  const total = items.reduce((sum, [, weight]) => sum + weight, 0);
  return clamp(items.reduce((sum, [value, weight]) => sum + value * weight, 0) / total);
}

function sceneLabel(scene) {
  if (scene >= 5) return '액션 장면';
  if (scene >= 4) return '감정 고강도 장면';
  return '일반 촬영';
}

function answersFor(pattern, index) {
  const row = patterns[pattern].rows[index % patterns[pattern].rows.length];
  const [recovery, fatigue, tension, energy, focusArea, scene] = row;
  const isSpecificArea = focusArea !== '전신';
  const isRepeatedCareArea = ['허리', '골반', '무릎', '발목'].includes(focusArea);

  return {
    sleepDuration: 3,
    sleepQuality: recovery,
    sleepContinuity: recovery,
    wakeReadiness: energy,
    energyLevel: energy,
    perceivedRecovery: recovery,
    fatigue,
    muscleSoreness: fatigue,
    jointStiffness: fatigue >= 4 ? 4 : isSpecificArea ? 3 : 2,
    discomfortIntensity: fatigue >= 4 ? 3 : isSpecificArea ? 2 : 1,
    mentalTension: tension,
    moodStability: Math.max(1, Math.min(5, 6 - tension)),
    focusClarity: Math.round((energy + Math.max(1, Math.min(5, 6 - tension))) / 2),
    mentalFatigue: tension,
    hydrationStatus: 3,
    fuelingStatus: 3,
    hydrationFuel: 3,
    sceneDemand: scene,
    sceneComplexity: scene,
    illnessSignals: 1,
    painNovelty: 1,
    movementLimit: fatigue >= 4 || scene >= 5 ? 2 : 1,
    historyRelatedPain: isRepeatedCareArea ? 2 : 1,
    focusArea,
    demandingScene: sceneLabel(scene),
    painType: fatigue >= 4 || isSpecificArea ? 'tightness' : 'none',
  };
}

function buildMetrics(answers, date) {
  const sleepRecovery = weightedScore([
    [asScore(answers.perceivedRecovery), 0.7],
    [asScore(answers.energyLevel), 0.3],
  ]);
  const bodyReadiness = weightedScore([
    [asScore(answers.perceivedRecovery), 0.36],
    [asScore(answers.energyLevel), 0.28],
    [inverseScore(answers.fatigue), 0.36],
  ]);
  const mentalReadiness = weightedScore([
    [inverseScore(answers.mentalTension), 0.62],
    [asScore(answers.energyLevel), 0.38],
  ]);
  const strainReserve = weightedScore([
    [inverseScore(answers.fatigue), 0.42],
    [inverseScore(answers.mentalTension), 0.28],
    [asScore(answers.perceivedRecovery), 0.3],
  ]);
  const sceneTolerance = weightedScore([
    [bodyReadiness, 0.44],
    [mentalReadiness, 0.28],
    [strainReserve, 0.18],
    [inverseScore(answers.sceneDemand), 0.1],
  ]);
  const readiness = Math.round(weightedScore([
    [sleepRecovery, 0.24],
    [bodyReadiness, 0.32],
    [mentalReadiness, 0.22],
    [strainReserve, 0.22],
  ]));
  const fatigueBurden = asScore(answers.fatigue);
  const painBurden = asScore(answers.discomfortIntensity);
  const mentalBurden = asScore(answers.mentalTension);
  const sceneBurden = asScore(answers.sceneDemand);
  const sceneRisk = Math.round(clamp(sceneBurden * 0.36 + fatigueBurden * 0.24 + mentalBurden * 0.18 + (100 - readiness) * 0.22));
  const sceneStrain = Number((21 * Math.pow(sceneRisk / 100, 1.35)).toFixed(1));
  const actionLevel = sceneRisk >= 84 ? 'Red' : sceneRisk >= 66 ? 'Orange' : sceneRisk >= 44 ? 'Yellow' : 'Green';
  const status = readiness < 55 ? 'Focus' : readiness < 75 ? 'Watch' : 'OK';
  const riskFlags = [];
  if (answers.fatigue >= 4) riskFlags.push({ id: 'fatigue', severity: answers.fatigue >= 5 ? 'high' : 'medium', titleKo: '피로 부담', titleEn: 'Fatigue load' });
  if (answers.mentalTension >= 4) riskFlags.push({ id: 'tension', severity: 'medium', titleKo: '긴장 부담', titleEn: 'Tension load' });
  if (answers.sceneDemand >= 5) riskFlags.push({ id: 'scene-load', severity: 'medium', titleKo: '촬영 부담', titleEn: 'Scene demand' });

  return {
    date,
    readiness,
    sceneRisk,
    sceneStrain,
    confidence: 100,
    actionLevel,
    status,
    color: status === 'Focus' ? 'rgba(255, 94, 94, 0.4)' : status === 'Watch' ? 'rgba(255, 179, 64, 0.4)' : 'rgba(0, 255, 157, 0.4)',
    labels: {
      sleep: Math.round(sleepRecovery),
      load: Math.round(100 - bodyReadiness),
      scene: Math.round(sceneTolerance),
    },
    subscores: {
      sleepRecovery: Math.round(sleepRecovery),
      bodyReadiness: Math.round(bodyReadiness),
      mentalReadiness: Math.round(mentalReadiness),
      strainReserve: Math.round(strainReserve),
      sceneTolerance: Math.round(sceneTolerance),
    },
    burden: {
      fatigue: Math.round(fatigueBurden),
      pain: Math.round(painBurden),
      mental: Math.round(mentalBurden),
      illness: 0,
      scene: Math.round(sceneBurden),
    },
    reportMetrics: [],
    riskFlags,
    drivers_top3: ['피로', '긴장', '촬영 부담'],
    context_sentence: status === 'Focus'
      ? '회복감과 에너지가 낮아 우선 확인이 필요합니다.'
      : status === 'Watch'
        ? '최근 기준보다 부담이 높아 회복 확인이 필요합니다.'
        : '오늘 입력값은 개인 기준 안에서 관리 가능합니다.',
    inferredFields: [],
    protocol: {
      mode: 'triage',
      directFields: ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'focusArea', 'sceneDemand'],
      inferredFields: [],
      adaptiveBranches: [],
      evidenceModel: 'subjective-readiness-v7',
      researchUse: {
        suitableForImmediateTriage: true,
        suitableForTrendDisplay: true,
        minimumDailyProfileComplete: true,
      },
    },
    coachingMessage: {
      ko: 'Daily Check 응답만 기반으로 내부 운영 신호를 계산했습니다.',
      en: 'Internal operational signals were computed server-side from Daily Check answers only.',
    },
    insight: {
      ko: '배우 화면에는 자기 기록과 개인 기준선 변화만 표시합니다.',
      en: 'Actor screens show self-records and personal baseline changes only.',
    },
    answers,
  };
}

async function upsertAuthUser(auth, user) {
  try {
    const existing = await auth.getUserByEmail(user.email);
    await auth.updateUser(existing.uid, {
      displayName: user.displayName,
      password,
      disabled: false,
    });
    return existing.uid;
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    const created = await auth.createUser({
      email: user.email,
      password,
      displayName: user.displayName,
      emailVerified: true,
      disabled: false,
    });
    return created.uid;
  }
}

async function main() {
  log(`${dryRun ? 'Dry run' : 'Seeding'} ${useEmulator ? 'local emulator' : 'production project'} (${projectId})`);
  if (useProd && !args.has('--yes')) {
    throw new Error('Production seed requires --prod --yes. Demo seeding is intentionally emulator-first.');
  }

  if (dryRun) {
    users.forEach((user) => log(`${user.role}: synthetic account configured`));
    log(`Production: ${productionId}`);
    return;
  }

  if (!password) {
    throw new Error('ACTOROLOGY_DEMO_PASSWORD is required. The password is never printed.');
  }

  const app = initializeApp({ projectId });
  const auth = getAuth(app);
  const db = getFirestore(app);
  const now = FieldValue.serverTimestamp();
  const uidByKey = new Map();

  for (const user of users) {
    const uid = await upsertAuthUser(auth, user);
    uidByKey.set(user.key, uid);
    await auth.setCustomUserClaims(uid, { role: user.role });
    await db.doc(`users/${uid}`).set({
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      status: user.status,
      activeProductionId: productionId,
      productionIds: [productionId],
      photoURL: '',
      privacySettings: {
        shareDetailedPain: user.role !== 'actor' || Boolean(patterns[user.pattern]?.shareDetailedPain),
        shareCoachingMessage: user.role !== 'actor' || user.key !== 'missing',
      },
      updatedAt: now,
      createdAt: now,
    }, { merge: true });
  }

  await db.doc(`productions/${productionId}`).set({
    title: 'ACTOROLOGY Demo Film',
    status: 'active',
    createdAt: now,
    updatedAt: now,
    demo: true,
  }, { merge: true });

  for (const user of users.filter((item) => item.role === 'actor' && item.pattern !== 'missing')) {
    const uid = uidByKey.get(user.key);
    for (let i = 0; i < 8; i += 1) {
      const date = localDate(i - 7);
      const answers = answersFor(user.pattern, i);
      const metrics = buildMetrics(answers, date);
      const createdAt = Timestamp.fromDate(new Date(`${date}T02:00:00.000Z`));
      await db.doc(`checkins/${uid}_${date}`).set({
        userId: uid,
        date,
        answers,
        metrics,
        productionId,
        computedBy: 'seed-demo',
        createdAt,
        updatedAt: now,
      }, { merge: true });
    }
  }

  const readyUid = uidByKey.get('ready');
  const recoverUid = uidByKey.get('recover');
  const loadUid = uidByKey.get('load');

  await db.doc(`actor_health_records/${readyUid}`).set({
    actorId: readyUid,
    productionIds: [productionId],
    sharingConsent: {
      healthDataConsent: true,
      shareWorkSummaryWithStaff: true,
      agreedAt: now,
    },
    baseline: {
      recurringPainAreas: ['목', '어깨'],
      workLimitations: '특이 제한 없음. 긴 대기 후 목과 어깨 긴장만 확인',
    },
    injuryHistory: [],
    carePlans: [
      { status: 'monitoring', focusAreas: ['목', '어깨'], reset: '목 회전 범위 확인 + 어깨 후면 활성화 60초' },
    ],
    treatmentLog: [],
    rehabProgress: [],
    healthEvents: [],
    updatedAt: now,
  }, { merge: true });

  await db.doc(`actor_health_records/${recoverUid}`).set({
    actorId: recoverUid,
    productionIds: [productionId],
    sharingConsent: {
      healthDataConsent: true,
      shareWorkSummaryWithStaff: true,
      agreedAt: now,
    },
    baseline: {
      recurringPainAreas: ['허리', '골반'],
      workLimitations: '장시간 대기 후 첫 동작에서 허리와 골반 부담 확인',
    },
    injuryHistory: [
      { area: '허리', status: 'watch', date: localDate(-21), note: '반복 부담 이력' },
    ],
    carePlans: [
      { status: 'active', focusAreas: ['허리', '골반'], reset: '호흡 60초 + 골반 가동성 90초' },
    ],
    treatmentLog: [],
    rehabProgress: [],
    healthEvents: [],
    updatedAt: now,
  }, { merge: true });

  await db.doc(`actor_health_records/${loadUid}`).set({
    actorId: loadUid,
    productionIds: [productionId],
    sharingConsent: {
      healthDataConsent: true,
      shareWorkSummaryWithStaff: true,
      agreedAt: now,
    },
    baseline: {
      recurringPainAreas: ['무릎', '발목'],
      workLimitations: '반복 점프와 착지 장면 사이 회복 간격 필요',
    },
    injuryHistory: [
      { area: '무릎', status: 'watch', date: localDate(-35), note: '액션 장면 후 부담 증가' },
    ],
    carePlans: [
      { status: 'active', focusAreas: ['무릎', '발목'], reset: '하체 순환 2분 + 착지 동선 리허설 조정' },
    ],
    treatmentLog: [],
    rehabProgress: [],
    healthEvents: [],
    updatedAt: now,
  }, { merge: true });

  log('Demo accounts');
  users.forEach((user) => log(`${user.role.padEnd(5)} synthetic account ready`));
  log(`Production seeded: ${productionId}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
