import { expect, test, type Page } from '@playwright/test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

async function capture(page: Page, state: string) {
  for (const width of [360,390,393,430]) {
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const button of await page.locator('.actor-pilot__primary, .actor-pilot__secondary').all()) {
      const box=await button.boundingBox(); if(box) { expect(box.height).toBeGreaterThanOrEqual(44); expect(box.width).toBeGreaterThanOrEqual(44); }
    }
    await page.screenshot({path:test.info().outputPath(`${state}-v1-${width}.png`),fullPage:true});
  }
}
async function queueEvidence(page: Page) {
  return page.evaluate(async()=>{
    const req=indexedDB.open('actorology-secure-queue');const db=await new Promise<IDBDatabase>(resolve=>{req.onsuccess=()=>resolve(req.result);});
    const read=db.transaction('queue').objectStore('queue').getAll();const rows=await new Promise<Array<{id:string;date:string;iv:ArrayBuffer;ciphertext:ArrayBuffer}>>(resolve=>{read.onsuccess=()=>resolve(read.result);});db.close();
    return rows.map(row=>({id:row.id,date:row.date,iv:Array.from(new Uint8Array(row.iv)),ciphertext:Array.from(new Uint8Array(row.ciphertext))}));
  });
}
if(process.env.VITEST) {
  (globalThis as unknown as {test:{skip:(name:string,fn:()=>void)=>void}}).test.skip('Final-five real browser evidence needs local demo emulators',()=>{});
} else {
test('synthetic day rollover: encrypted pending preserved, zero autoPOST, explicit review and private bounded History', async ({browser})=>{
  if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:19099')throw Error('LOCAL_DEMO_ONLY');
  const run=Date.now().toString(), uid='synthetic-final-five-'+run, productionId='synthetic-final-five-production-'+run;
  const app=initializeApp({projectId:'demo-actorology-step2f'},run),db=getFirestore(app),auth=getAuth(app);
  const context=await browser.newContext({viewport:{width:390,height:844},locale:'ko-KR',reducedMotion:'reduce'});
  const page=await context.newPage(); const statuses:number[]=[];
  page.on('response',r=>{if(r.url().endsWith('/me/daily-check')&&r.request().method()==='POST')statuses.push(r.status());});
  try {
    await auth.createUser({uid,email:`${uid}@actorology.invalid`,password:'Synthetic-Five-Only!'});
    await db.doc(`users/${uid}`).set({role:'actor',status:'approved',productionIds:[productionId],activeProductionId:productionId,consentVersion:'v1'});
    await db.doc(`users/${uid}/consents/v1`).set({userId:uid,consentType:'daily_check_privacy',consentVersion:'v1',accepted:true,acceptedAt:new Date().toISOString()});
    await db.doc(`productions/${productionId}`).set({title:'Synthetic Production',status:'active'});
    await page.goto('/'); await page.getByRole('button',{name:'본인 확인',exact:true}).click();
    await page.locator('input[type=email]').fill(`${uid}@actorology.invalid`);await page.locator('input[type=password]').fill('Synthetic-Five-Only!');
    await page.getByRole('button',{name:'본인 확인',exact:true}).click();
    await expect(page.getByRole('button',{name:'오늘 체크 시작',exact:true})).toBeVisible();await capture(page,'home');
    await page.getByRole('button',{name:'오늘 체크 시작',exact:true}).click();
    await page.getByRole('button',{name:'8시간',exact:true}).click();await page.getByRole('button',{name:'4',exact:true}).click();await capture(page,'morning');
    await page.getByRole('button',{name:'다음',exact:true}).click();
    for(let i=0;i<4;i++)await page.locator('fieldset').nth(i).getByRole('button',{name:'3',exact:true}).click();
    await page.getByRole('button',{name:'다음',exact:true}).click();await page.getByRole('button',{name:'아니요',exact:true}).click();await page.getByRole('button',{name:'다음',exact:true}).click();
    await context.setOffline(true);
    if(await page.getByRole('checkbox').count())await page.getByRole('checkbox').check();await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();
    await expect(page.getByRole('heading',{name:'기기에 안전하게 저장했습니다',exact:true})).toBeVisible();await capture(page,'pending');
    // Seed a synthetic historical D1 envelope through native IDB/WebCrypto.
    // No runtime hooks, key replacement, server clock or production changes.
    await page.evaluate(async(actor)=>{
      const open=async(name:string)=>{const req=indexedDB.open(name);return new Promise<IDBDatabase>(resolve=>{req.onsuccess=()=>resolve(req.result);});};
      const result=<T,>(req:IDBRequest<T>)=>new Promise<T>(resolve=>{req.onsuccess=()=>resolve(req.result);});
      const queue=await open('actorology-secure-queue');const key=(await result(queue.transaction('keys').objectStore('keys').get(actor))).key as CryptoKey;
      const reseal=async(row:{iv:ArrayBuffer;ciphertext:ArrayBuffer},update:(payload:Record<string,unknown>)=>void)=>{
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(row.iv)},key,row.ciphertext);const payload=JSON.parse(new TextDecoder().decode(plain));update(payload);
        const iv=crypto.getRandomValues(new Uint8Array(12));const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(payload)));return{...row,iv:iv.buffer,ciphertext};
      };
      const rows=await result(queue.transaction('queue').objectStore('queue').getAll());
      for(const row of rows){const seeded=await reseal(row,p=>{p.date='1999-01-01';p.serverSubmissionDay='1999-01-01';});const tx=queue.transaction('queue','readwrite'),store=tx.objectStore('queue');store.delete(row.id);store.put({...seeded,id:actor+':'+row.productionId+':1999-01-01',date:'1999-01-01'});await new Promise<void>(resolve=>{tx.oncomplete=()=>resolve();});}queue.close();
      const drafts=await open('actorology-morning-partials');const stored=await result(drafts.transaction('drafts').objectStore('drafts').getAll());
      for(const row of stored){const seeded=await reseal(row,p=>{p.localUxDate='1999-01-01';p.serverSubmissionDay='1999-01-01';});const tx=drafts.transaction('drafts','readwrite');tx.objectStore('drafts').put(seeded);await new Promise<void>(resolve=>{tx.oncomplete=()=>resolve();});}drafts.close();
    },uid);
    const before=await queueEvidence(page);
    await context.setOffline(false);await page.getByRole('button',{name:'오늘 화면으로 이동'}).click();
    await expect(page.getByRole('button',{name:'답변 확인하기'})).toBeVisible();
    expect(statuses).toHaveLength(0);expect((await db.collection('checkins').where('userId','==',uid).get()).size).toBe(0);
    const after=await queueEvidence(page);expect(after).toEqual(before);await capture(page,'date-review');
    await page.reload(); // Restore the seeded encrypted D1 partial, not old in-memory D2.
    await expect(page.getByRole('button',{name:'답변 확인하기'})).toBeVisible();
    await page.getByRole('button',{name:'답변 확인하기'}).click();
    await expect(page.getByText('날짜가 바뀌어 입력 내용을 한 번 확인해주세요.',{exact:true})).toBeVisible();
    await page.getByRole('checkbox').check();await page.getByRole('button',{name:'오늘 체크 완료하기'}).click();
    await expect(page.getByRole('heading',{name:'오늘 체크 완료',exact:true})).toBeVisible();expect(statuses).toEqual([200]);await capture(page,'completion');
    expect((await db.collection('checkins').where('userId','==',uid).get()).size).toBe(1);
    expect(await queueEvidence(page)).toHaveLength(0);
    const raw={fatigue:987,mentalTension:986,energyLevel:985,perceivedRecovery:984,focusArea:'SYNTHETIC_PRIVATE_HISTORY',sceneDemand:983};
    await db.doc(`checkins/synthetic-history-own-${run}`).set({userId:uid,productionId,date:'1999-02-01',answers:raw,metrics:{date:'1999-02-01',readiness:982,answers:raw},support_request_note:'SYNTHETIC_PRIVATE_NOTE'});
    await db.doc(`checkins/synthetic-history-other-prod-${run}`).set({userId:uid,productionId:'other-production',date:'1999-02-02',answers:raw});
    await db.doc(`checkins/synthetic-history-other-actor-${run}`).set({userId:'other-actor',productionId,date:'1999-02-03',answers:raw});
    await page.goto('/me/trends');await expect(page.getByRole('heading',{name:'제출 기록'})).toBeVisible();await expect(page.getByText('1999-02-01',{exact:true})).toBeVisible();
    await expect(page.locator('dt,dd')).toHaveCount(0);await expect(page.getByText('1999-02-02',{exact:true})).toHaveCount(0);await expect(page.getByText('1999-02-03',{exact:true})).toHaveCount(0);
    expect(await page.locator('main').innerHTML()).not.toMatch(/SYNTHETIC_PRIVATE|987|986|985|984|983|982|support_request_note|readiness/);
    expect(await page.locator('.trend-stack article').count()).toBeLessThanOrEqual(28);await capture(page,'history');
  } finally {
    await context.close();const batch=db.batch();for(const d of(await db.collection('checkins').where('userId','==',uid).get()).docs)batch.delete(d.ref);
    batch.delete(db.doc(`checkins/synthetic-history-other-actor-${run}`));batch.delete(db.doc(`users/${uid}/consents/v1`));batch.delete(db.doc(`users/${uid}`));batch.delete(db.doc(`productions/${productionId}`));await batch.commit();await auth.deleteUser(uid).catch(()=>undefined);await deleteApp(app);
  }
});
test('installed app shell, never authenticated: cold offline startup gives setup guidance and no Morning access',async({browser})=>{
  const directory=await mkdtemp(path.join(tmpdir(),'actorology-empty-five-'));
  const launch=()=>browser.browserType().launchPersistentContext(directory,{channel:'msedge',headless:true,baseURL:'http://127.0.0.1:5173',locale:'ko-KR',reducedMotion:'reduce'});
  let context=await launch();
  try {
    const install=await context.newPage();await install.goto('/');await install.evaluate(async()=>{await navigator.serviceWorker.ready;});await context.close();
    context=await launch();await context.setOffline(true);const page=await context.newPage();const requests:string[]=[];page.on('request',r=>requests.push(r.url()));await page.goto('/me/checkin');
    await expect(page.getByRole('status')).toHaveText('처음 사용하려면 인터넷 연결이 필요해요.');await expect(page.getByRole('progressbar')).toHaveCount(0);await expect(page.getByText('시스템 연결 중...')).toHaveCount(0);
    expect(requests.filter(url=>/identitytoolkit|securetoken|\/api\//.test(url))).toHaveLength(0);await capture(page,'empty-offline');
  } finally {await context.close();}
});
}
