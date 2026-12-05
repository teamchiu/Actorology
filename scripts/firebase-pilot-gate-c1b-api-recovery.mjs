import { createRequire } from 'node:module'
const project='actorlogy-pilot-kr-01',number='157749312265'
const apis=['firebaseappcheck.googleapis.com','recaptchaenterprise.googleapis.com']
const i=process.argv.indexOf('--project');if(i<0||process.argv[i+1]!==project)throw new Error('EXACT_PROJECT_REQUIRED')
const require=createRequire(import.meta.url),auth=require('firebase-tools/lib/auth'),{Client}=require('firebase-tools/lib/apiv2')
const account=auth.getProjectDefaultAccount(process.cwd());if(!account)throw new Error('NO_ACCOUNT');auth.setActiveAccount({},account)
const client=new Client({urlPrefix:'https://serviceusage.googleapis.com',apiVersion:'v1',auth:true})
const headers={'x-goog-user-project':project}
async function state(api){return (await client.get(`/projects/${number}/services/${api}`,{headers})).body.state}
async function disable(api){
  let op=(await client.post(`/projects/${number}/services/${api}:disable`,{disableDependentServices:false},{headers})).body
  const deadline=Date.now()+120000
  while(!op.done){if(Date.now()>deadline)throw new Error('RECOVERY_TIMEOUT');await new Promise(r=>setTimeout(r,2000));op=(await client.get(`/${op.name}`,{headers})).body}
  if(op.error)throw new Error('RECOVERY_OPERATION_ERROR')
  if(await state(api)!=='DISABLED')throw new Error('RECOVERY_READBACK_FAILED')
  console.log(`${api} DISABLED`)
}
for(const api of apis)await disable(api)
console.log('C1B failure recovery PASS; key creation was not reached')
