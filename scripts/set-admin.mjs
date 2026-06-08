/**
 * set-admin.mjs
 * Firebase Admin SDK를 사용하여 teamchiu8055@gmail.com 계정을
 * Firestore에서 admin으로 직접 설정합니다 (Security Rules 우회).
 *
 * 실행: node scripts/set-admin.mjs
 */

import * as admin from 'firebase-admin';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const PROJECT_ID = 'team-chiu-os';
const TARGET_EMAIL = 'teamchiu8055@gmail.com';
const DISPLAY_NAME = '강민균';
const PRODUCTION_ID = 'DEFAULT_PROD';

// 서비스 계정 키 파일 탐색
const keyPaths = [
  resolve('./serviceAccountKey.json'),
  resolve('./service-account.json'),
  resolve('./scripts/serviceAccountKey.json'),
  resolve(`${process.env.APPDATA || ''}/gcloud/application_default_credentials.json`),
];

const keyPath = keyPaths.find(p => existsSync(p));

if (!admin.apps.length) {
  if (keyPath && (keyPath.endsWith('serviceAccountKey.json') || keyPath.endsWith('service-account.json'))) {
    const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: PROJECT_ID,
    });
    console.log(`✅ 서비스 계정 키 사용: ${keyPath}`);
  } else {
    // Firebase CLI 로그인 후 Application Default Credentials 사용
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: PROJECT_ID,
    });
    console.log('✅ Application Default Credentials 사용');
  }
}

const authClient = admin.auth();
const db = admin.firestore();

async function setAdmin() {
  console.log(`\n🔧 ${TARGET_EMAIL} → admin 설정 시작\n`);

  // 1. Firebase Auth에서 사용자 찾기
  let uid;
  try {
    const user = await authClient.getUserByEmail(TARGET_EMAIL);
    uid = user.uid;
    console.log(`✅ Auth 계정 발견: UID = ${uid}`);
    console.log(`   이름: ${user.displayName || '(없음)'}, 이메일: ${user.email}`);

    // displayName 업데이트
    if (user.displayName !== DISPLAY_NAME) {
      await authClient.updateUser(uid, { displayName: DISPLAY_NAME, emailVerified: true });
      console.log(`✅ 이름을 "${DISPLAY_NAME}"으로 업데이트 완료`);
    }
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      console.error(`❌ ${TARGET_EMAIL} 계정이 Firebase Auth에 없습니다.`);
      console.error('   먼저 앱에서 회원가입을 완료해 주세요.');
      process.exit(1);
    }
    throw err;
  }

  // 2. Custom Claims 설정
  await authClient.setCustomUserClaims(uid, { role: 'admin' });
  console.log('✅ Custom Claims (role: admin) 설정 완료');

  // 3. Firestore users/{uid} 직접 설정 (Admin SDK는 rules 우회)
  const userRef = db.collection('users').doc(uid);
  const existing = await userRef.get();

  const adminProfile = {
    displayName: DISPLAY_NAME,
    email: TARGET_EMAIL,
    role: 'admin',
    status: 'approved',
    activeProductionId: PRODUCTION_ID,
    productionIds: [PRODUCTION_ID],
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  await userRef.set(adminProfile, { merge: true });
  console.log('✅ Firestore users 문서 admin으로 설정 완료');

  if (existing.exists) {
    console.log(`   (기존 문서 덮어쓰기: role was "${existing.data()?.role}")`);
  } else {
    console.log('   (새 문서 생성)');
  }

  // 4. productions/DEFAULT_PROD 확인/생성
  const prodRef = db.collection('productions').doc(PRODUCTION_ID);
  const prodSnap = await prodRef.get();
  if (!prodSnap.exists) {
    await prodRef.set({
      title: 'DEFAULT_PROD',
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ productions/DEFAULT_PROD 문서 생성 완료');
  } else {
    console.log('ℹ️  productions/DEFAULT_PROD 이미 존재');
  }

  console.log(`
╔══════════════════════════════════════════════════╗
║          ✅ 총 관리자 설정 완료!                  ║
╠══════════════════════════════════════════════════╣
║  이름    : ${DISPLAY_NAME.padEnd(36)} ║
║  이메일  : ${TARGET_EMAIL.padEnd(36)} ║
║  UID     : ${uid.substring(0, 28).padEnd(36)} ║
║  역할    : admin (총 관리자)                     ║
║  상태    : approved                              ║
╚══════════════════════════════════════════════════╝

이제 앱에서 로그아웃 후 다시 로그인하면
총 관리자 대시보드(/admin)가 정상 작동합니다.
`);
}

setAdmin().catch(err => {
  console.error('\n❌ 오류:', err.message || err);
  if (err.message?.includes('Could not load the default credentials')) {
    console.error('\n💡 해결 방법:');
    console.error('   npx firebase login 으로 로그인 후 다시 실행하거나');
    console.error('   Firebase Console에서 서비스 계정 키를 발급받아');
    console.error('   serviceAccountKey.json 으로 프로젝트 루트에 저장하세요.');
    console.error('\n   Firebase Console → 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성');
  }
  process.exit(1);
});
