/**
 * set-admin-rest.mjs
 * Firebase REST API를 통해 teamchiu8055@gmail.com (UID: KtI3m8uhDnTJ4qkJ8GivA2snnPP2)를
 * Firestore에서 admin으로 직접 설정합니다.
 *
 * firebase-admin 패키지 사용 (이미 package.json에 포함됨)
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const PROJECT_ID = 'team-chiu-os';
const TARGET_UID = 'KtI3m8uhDnTJ4qkJ8GivA2snnPP2';
const TARGET_EMAIL = 'teamchiu8055@gmail.com';
const DISPLAY_NAME = '강민균';
const PRODUCTION_ID = 'DEFAULT_PROD';

// 서비스 계정 키 탐색
const keyPaths = [
  resolve('./serviceAccountKey.json'),
  resolve('./service-account.json'),
  resolve('./scripts/serviceAccountKey.json'),
];
const keyPath = keyPaths.find(p => existsSync(p));

if (!getApps().length) {
  if (keyPath) {
    const svc = JSON.parse(readFileSync(keyPath, 'utf8'));
    initializeApp({ credential: cert(svc), projectId: PROJECT_ID });
    console.log(`✅ 서비스 계정 키 사용: ${keyPath}`);
  } else {
    const { applicationDefault } = await import('firebase-admin/app');
    initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
    console.log('✅ Application Default Credentials (firebase login) 사용');
  }
}

const db = getFirestore();
const authAdmin = getAuth();

async function run() {
  console.log(`\n🔧 총 관리자 설정 시작`);
  console.log(`   대상: ${TARGET_EMAIL} (UID: ${TARGET_UID})\n`);

  // 1. Custom Claims 설정
  await authAdmin.setCustomUserClaims(TARGET_UID, { role: 'admin' });
  console.log('✅ Custom Claims (role: admin) 설정');

  // 2. displayName 업데이트
  await authAdmin.updateUser(TARGET_UID, {
    displayName: DISPLAY_NAME,
    emailVerified: true,
  });
  console.log(`✅ 이름 "${DISPLAY_NAME}", 이메일 인증 완료 처리`);

  // 3. Firestore users/{uid} 문서 설정 (Admin SDK는 rules 무시)
  const userRef = db.collection('users').doc(TARGET_UID);
  await userRef.set({
    displayName: DISPLAY_NAME,
    email: TARGET_EMAIL,
    role: 'admin',
    status: 'approved',
    activeProductionId: PRODUCTION_ID,
    productionIds: [PRODUCTION_ID],
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  console.log('✅ Firestore users 문서 admin으로 업데이트');

  // 4. productions/DEFAULT_PROD 확인/생성
  const prodRef = db.collection('productions').doc(PRODUCTION_ID);
  const prodSnap = await prodRef.get();
  if (!prodSnap.exists) {
    await prodRef.set({
      title: 'DEFAULT_PROD',
      status: 'active',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    console.log('✅ productions/DEFAULT_PROD 생성');
  } else {
    console.log('ℹ️  productions/DEFAULT_PROD 이미 존재');
  }

  // 5. 결과 확인
  const snap = await userRef.get();
  const data = snap.data();
  console.log('\n📄 최종 Firestore 문서:');
  console.log(JSON.stringify(data, null, 2));

  console.log(`
╔══════════════════════════════════════════════════╗
║        ✅ 총 관리자 설정 완료!                    ║
╠══════════════════════════════════════════════════╣
║  이름    : 강민균                                ║
║  이메일  : teamchiu8055@gmail.com               ║
║  역할    : admin (총 관리자)                     ║
║  상태    : approved                              ║
╚══════════════════════════════════════════════════╝

앱에서 로그아웃 후 다시 로그인하면
관리자 대시보드가 정상 작동합니다.
`);
}

run().catch(err => {
  console.error('\n❌ 오류:', err.message);
  if (err.message?.includes('credential') || err.message?.includes('Could not load')) {
    console.error('\n💡 서비스 계정 키가 필요합니다:');
    console.error('   1. https://console.firebase.google.com 접속');
    console.error('   2. team-chiu-os 프로젝트 → 프로젝트 설정 → 서비스 계정');
    console.error('   3. "새 비공개 키 생성" 클릭 → 다운로드');
    console.error('   4. 파일명을 serviceAccountKey.json으로 바꾸고');
    console.error('      c:\\Users\\강민균\\Desktop\\Actorology\\ 에 저장');
    console.error('   5. node scripts/set-admin-rest.mjs 다시 실행');
  }
  process.exit(1);
});
