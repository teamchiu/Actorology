// Temporary disposable emulator build only. Never changes repository runtime sources.
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
export async function instrument(source) {
  const route=path.join(source,'lib/routes/me.js'),middleware=path.join(source,'lib/middleware.js');
  let me=await readFile(route,'utf8');
  for(const [anchor,operation] of [['const consentSnap =','CONSENT_READ'],['const [scopedBeforeRateLimit, legacyBeforeRateLimit] =','EXACT_EXISTING_LOOKUP'],['const transactionResult =','AUTHORITATIVE_TRANSACTION'],['if (!await runCanonicalAfterLegacySuccess())','CANONICAL_AFTER_AUTHORITY']]) {
    if(!me.includes(anchor))throw Error('DIAGNOSTIC_ANCHOR_MISSING:'+operation);
    me=me.replaceAll(anchor,`res.locals.convergenceOperation = '${operation}';\n    ${anchor}`);
  }
  await writeFile(route,me);
  let text=await readFile(middleware,'utf8');
  const anchor='if (status >= 500) {';
  if(!text.includes(anchor))throw Error('DIAGNOSTIC_HANDLER_ANCHOR_MISSING');
  text=text.replace('"use strict";', '"use strict";\nlet __firstConvergence500Captured = false;');
  text=text.replace(anchor,`${anchor}
      if (!__firstConvergence500Captured && process.env.FUNCTIONS_EMULATOR === 'true' && process.env.GCLOUD_PROJECT === 'demo-actorology-step2f' && req.path === '/me/daily-check') {
        __firstConvergence500Captured = true;
        const scalar = value => typeof value === 'number' || (typeof value === 'string' && /^[A-Za-z0-9_. -]{1,80}$/.test(value)) ? value : null;
        const safeMessage = /Transaction lock timeout/i.test(err.message || '') ? 'Transaction lock timeout' : /already.?exists/i.test(err.message || '') ? 'ALREADY_EXISTS' : /ABORTED/i.test(err.message || '') ? 'ABORTED (details redacted)' : /DEADLINE_EXCEEDED/i.test(err.message || '') ? 'DEADLINE_EXCEEDED (details redacted)' : '[DETAILS_REDACTED]';
        const frames = typeof err.stack === 'string' ? err.stack.split('\\n').filter(line => /^\\s*at /.test(line)).slice(0,10).map(line => line.replace(/https?:\\/\\/\\S+/g,'[URL_REDACTED]')) : [];
        console.error(JSON.stringify({ event: 'LOCAL_FIRST_CONVERGENCE_500', requestId: res.locals.requestId || 'unknown', name: scalar(err.name), code: scalar(err.code), grpcCode: scalar(err.code), safeMessage, cause: { name: scalar(err.cause?.name), code: scalar(err.cause?.code) }, stackFrames: frames, lastOperation: res.locals.convergenceOperation || 'UNKNOWN' }));
      }`);
  await writeFile(middleware,text);
}
