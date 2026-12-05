import { test, expect, type Page } from '@playwright/test';
import { initializeApp, deleteApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
// Frozen ACTOR_FLOW uses Morning. Actual demo authorization, explicit mock errors.
if(process.env.VITEST) {
  (globalThis as unknown as {test:{skip:(name:string,fn:()=>void)=>void}}).test.skip('Actor Pilot browser journeys require dedicated Playwright harness',()=>{});
} else {
let uid='synthetic-actor-ux', productionId='synthetic-production-ux';
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
let app:App;
test.beforeEach(async()=>{
  if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:19099')throw Error('LOCAL_DEMO_ONLY');
  uid='synthetic-actor-ux-'+crypto.randomUUID();productionId='synthetic-production-ux-'+crypto.randomUUID();
  app=initializeApp({projectId:'demo-actorology-step2f'},crypto.randomUUID());
  await getAuth(app).createUser({uid,email:uid+'@actorology.invalid',password:'Synthetic-Actor-Only!'});
  const db=getFirestore(app);
  await db.doc('users/'+uid).set({role:'actor',status:'approved',productionIds:[productionId],activeProductionId:productionId,consentVersion:'v1'});
  await db.doc('users/'+uid+'/consents/v1').set({userId:uid,consentType:'daily_check_privacy',consentVersion:'v1',accepted:true,acceptedAt:new Date().toISOString()});
  await db.doc('productions/'+productionId).set({title:'Synthetic Actor UX',status:'active'});
});
test.afterEach(async()=>{
  const db=getFirestore(app),batch=db.batch();for(const doc of(await db.collection('checkins').where('userId','==',uid).get()).docs)batch.delete(doc.ref);
  batch.delete(db.doc('users/'+uid+'/consents/v1'));batch.delete(db.doc('users/'+uid));batch.delete(db.doc('productions/'+productionId));await batch.commit();await getAuth(app).deleteUser(uid);await deleteApp(app);
});
async function boot(page:Page,completed=false){
  if(completed)await getFirestore(app).doc('checkins/'+uid+'_'+day()).set({userId:uid,productionId,date:day(),questionnaireVersion:'ASDC_MORNING_V1',answers:{},metrics:{date:day(),questionnaireVersion:'ASDC_MORNING_V1'}});
  await page.goto('/');await page.getByRole('button',{name:'본인 확인',exact:true}).click();
  await page.locator('input[type=email]').fill(uid+'@actorology.invalid');await page.locator('input[type=password]').fill('Synthetic-Actor-Only!');await page.getByRole('button',{name:'본인 확인',exact:true}).click();
  await expect(page.getByRole('heading',{name:'오늘',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:completed?'오늘 체크 완료':'오늘 체크',exact:true})).toBeVisible();
}
async function fill(page:Page){
  await page.getByRole('button',{name:'오늘 체크 시작',exact:true}).click();
  await page.getByRole('button',{name:'8시간',exact:true}).click();await page.getByRole('button',{name:'4',exact:true}).click();await page.getByRole('button',{name:'다음',exact:true}).click();
  for(let i=0;i<4;i++)await page.locator('fieldset').nth(i).getByRole('button',{name:'3',exact:true}).click();await page.getByRole('button',{name:'다음',exact:true}).click();
  await page.getByRole('button',{name:'예',exact:true}).click();await page.getByRole('textbox').fill('SYNTHETIC_PRIVATE_AREA');await page.getByRole('button',{name:'다음',exact:true}).click();
  if(await page.getByRole('checkbox').count())await page.getByRole('checkbox').check();
}
test('A/B: real connected Morning submit, completion, Home and recent private History',async({page})=>{
  await boot(page);await page.screenshot({path:test.info().outputPath('home.png')});await fill(page);await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();
  await expect(page.getByRole('heading',{name:'오늘 체크 완료',exact:true})).toBeVisible();await page.screenshot({path:test.info().outputPath('completed.png')});
  await page.getByRole('button',{name:'오늘 화면으로 이동'}).click();await expect(page.getByRole('heading',{name:'오늘 체크 완료',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'오늘 체크 시작'})).toHaveCount(0);
  await expect(page.getByText('SYNTHETIC_PRIVATE_AREA')).toHaveCount(0);await page.getByText('최근 기록 보기',{exact:true}).click();await expect(page.locator('.actor-pilot__history time')).toHaveText(day());await page.screenshot({path:test.info().outputPath('history.png')});
});
for(const failure of [
  {status:429,code:'RATE_LIMITED',text:'잠시 후 다시 시도'},
  {status:422,code:'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT',text:'완료로 처리하지 않았고'},
  {status:409,code:'DAILY_CHECK_ALREADY_EXISTS',text:'완료로 처리하지 않았고'},
  {status:503,code:'CLIENT_UPGRADE_REQUIRED',text:'업데이트한 뒤'},
])test('SYNTHETIC_MOCK error '+failure.status+': answers retained, no false completion',async({page})=>{
  await boot(page);let requests=0;await page.route('**/api/me/daily-check',r=>{requests++;return r.fulfill({status:failure.status,json:{error_code:failure.code}});});await fill(page);await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();
  await expect(page.getByRole('alert')).toContainText(failure.text);expect(requests).toBe(1);await expect(page.getByRole('heading',{name:'오늘 체크 완료',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'오늘 체크 완료하기'})).toBeEnabled();
});
test('I: identity mismatch never confirms or caches completion',async({page})=>{
  await boot(page);await page.route('**/api/me/daily-check',r=>r.fulfill({json:{success:true,userId:uid,productionId:'synthetic-other',date:day(),metrics:{date:day()},questionnaireVersion:'ASDC_MORNING_V1'}}));await fill(page);await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();
  await expect(page.getByRole('alert')).toContainText('완료로 처리하지 않았고');expect(await page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('actorlogy:checkin-session:')))).toEqual([]);
});
test('H: 500 preserves encrypted Morning partial, not submitted',async({page})=>{
  await boot(page);await page.route('**/api/me/daily-check',r=>r.fulfill({status:500,json:{error_code:'SYNTHETIC_SERVER_ERROR'}}));await fill(page);await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();await expect(page.getByRole('alert')).toBeVisible();await expect(page.getByRole('heading',{name:'오늘 체크 완료',exact:true})).toHaveCount(0);
  const safety=await page.evaluate(async()=>{
    const req=indexedDB.open('actorology-morning-partials');const db=await new Promise<IDBDatabase>(resolve=>{req.onsuccess=()=>resolve(req.result);});const read=db.transaction('drafts').objectStore('drafts').getAll();const rows=await new Promise<Record<string,unknown>[]>(resolve=>{read.onsuccess=()=>resolve(read.result);});db.close();return{count:rows.length,encrypted:rows[0]?.ciphertext instanceof ArrayBuffer,rawKeys:Object.keys(rows[0]??{}).filter(k=>/answers|payload|support_request_note/i.test(k)),localPlaintext:Object.values(localStorage).some(v=>v.includes('SYNTHETIC_PRIVATE_AREA')),sessionPlaintext:Object.values(sessionStorage).some(v=>v.includes('SYNTHETIC_PRIVATE_AREA'))};
  });expect(safety).toEqual({count:1,encrypted:true,rawKeys:[],localPlaintext:false,sessionPlaintext:false});
});
test('D: offline completion remains encrypted and pending after reload',async({page,context})=>{
  await boot(page);await fill(page);await context.setOffline(true);await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();await expect(page.getByRole('heading',{name:'기기에 안전하게 저장했습니다',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'오늘 화면으로 이동'}).click();
  await page.route('**/api/me/daily-check',r=>r.abort());await context.setOffline(false);await page.reload();await expect(page.getByRole('heading',{name:'기기에 안전하게 저장됨',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'오늘 체크 완료',exact:true})).toHaveCount(0);
});
for(const viewport of [{width:360,height:800},{width:390,height:844},{width:393,height:852},{width:430,height:932}])test('L: mobile Home and completion '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);await boot(page,true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);const target=await page.getByRole('link',{name:/Actorlogy/}).boundingBox();expect(target!.height).toBeGreaterThanOrEqual(44);await page.screenshot({path:test.info().outputPath('completed-'+viewport.width+'.png')});
});
test.skip('C: partial reload has dedicated cold-offline real-browser coverage',()=>{});
test.skip('J: staff support delivery remains a separate release blocker',()=>{});
test.skip('K: canonical NO has dedicated Morning real-browser coverage',()=>{});
test.skip('canonical screenshots use versioned final-five evidence',()=>{});
}
