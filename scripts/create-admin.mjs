/**
 * create-admin.mjs
 * teamchiu8055@gmail.com 계정을 Firebase Auth에 생성하고
 * Firestore users/{uid} 에 admin 프로필을 설정합니다.
 *
 * 사용법:
 *   node scripts/create-admin.mjs <비밀번호>
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const ADMIN_EMAIL = 'teamchiu8055@gmail.com';
const ADMIN_DISPLAY_NAME = '대표 관리자';
const ADMIN_PRODUCTION_ID = 'DEFAULT_PROD';

// 서비스 계정 키 파일 경로 찾기 (여러 위치 시도)
const possibleKeyPaths = [
  resolve('./serviceAccountKey.json'),
  resolve('./service-account.json'),
  resolve('./scripts/serviceAccountKey.json'),
];

const password = process.argv[2];
if (!password) {
  console.error('❌ 비밀번호를 인수로 입력해 주세요.');
  console.error('   예시: node scripts/create-admin.mjs MyPassword123!');
  process.exit(1);
}

// 서비스 계정 키로 초기화하거나 ADC 사용
const keyPath = possibleKeyPaths.find(p => existsSync(p));
if (!getApps().length) {
  if (keyPath) {
    const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
    initializeApp({
      credential: cert(serviceAccount),
      projectId: 'team-chiu-os',
    });
    console.log(`✅ 서비스 계정 키 사용: ${keyPath}`);
  } else {
    // Application Default Credentials 사용 (firebase login 또는 gcloud auth)
    const { applicationDefault } = await import('firebase-admin/app');
    initializeApp({
      credential: applicationDefault(),
      projectId: 'team-chiu-os',
    });
    console.log('✅ Application Default Credentials 사용');
  }
}

const adminAuth = getAuth();
const db = getFirestore();

async function run() {
  console.log(`\n🔧 Admin 계정 설정 시작: ${ADMIN_EMAIL}\n`);

  let uid;

  // 1. Firebase Auth에서 기존 사용자 확인
  try {
    const existing = await adminAuth.getUserByEmail(ADMIN_EMAIL);
    uid = existing.uid;
    console.log(`ℹ️  기존 Auth 계정 발견 (UID: ${uid})`);

    // 비밀번호 업데이트
    await adminAuth.updateUser(uid, {
      password,
      displayName: ADMIN_DISPLAY_NAME,
      emailVerified: true,
    });
    console.log('✅ 비밀번호 및 표시 이름 업데이트 완료');
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      // 2. 없으면 새로 생성
      const newUser = await adminAuth.createUser({
        email: ADMIN_EMAIL,
        password,
        displayName: ADMIN_DISPLAY_NAME,
        emailVerified: true,
      });
      uid = newUser.uid;
      console.log(`✅ Firebase Auth 계정 생성 완료 (UID: ${uid})`);
    } else {
      throw err;
    }
  }

  // 3. Custom Claims 설정 (Firebase Auth 레벨에서도 admin 마킹)
  await adminAuth.setCustomUserClaims(uid, { role: 'admin' });
  console.log('✅ Custom Claims (role: admin) 설정 완료');

  // 4. Firestore users/{uid} 문서 설정
  const userRef = db.collection('users').doc(uid);
  await userRef.set({
    displayName: ADMIN_DISPLAY_NAME,
    email: ADMIN_EMAIL,
    role: 'admin',
    status: 'approved',
    activeProductionId: ADMIN_PRODUCTION_ID,
    productionIds: [ADMIN_PRODUCTION_ID],
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  console.log('✅ Firestore users 문서 admin으로 설정 완료');

  // 5. productions/DEFAULT_PROD 문서 확인/생성
  const prodRef = db.collection('productions').doc(ADMIN_PRODUCTION_ID);
  const prodSnap = await prodRef.get();
  if (!prodSnap.exists) {
    await prodRef.set({
      title: 'DEFAULT_PROD',
      status: 'active',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    console.log('✅ productions/DEFAULT_PROD 문서 생성 완료');
  } else {
    console.log('ℹ️  productions/DEFAULT_PROD 문서 이미 존재');
  }

  console.log(`
╔══════════════════════════════════════════════════╗
║          ✅ Admin 설정 완료                       ║
╠══════════════════════════════════════════════════╣
║  이메일  : ${ADMIN_EMAIL.padEnd(36)} ║
║  UID     : ${uid.substring(0, 28).padEnd(36)} ║
║  역할    : admin                                 ║
║  상태    : approved                              ║
╚══════════════════════════════════════════════════╝

이제 앱에서 위 이메일과 비밀번호로 로그인하면
총 관리자 대시보드(/admin)에 접근할 수 있습니다.
`);
}

run().catch(err => {
  console.error('\n❌ 오류 발생:', err.message);
  if (err.message?.includes('credential')) {
    console.error('\n💡 해결 방법:');
    console.error('   1. serviceAccountKey.json 파일을 프로젝트 루트에 놓거나');
    console.error('   2. "npx firebase login" 후 다시 실행하거나');
    console.error('   3. Firebase Console > 프로젝트 설정 > 서비스 계정 > 새 비공개 키 생성');
  }
  process.exit(1);
});
