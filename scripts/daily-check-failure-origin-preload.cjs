// Diagnostic-only preload. Loaded only with ACTOROLOGY_LOCAL_STRESS_DIAGNOSTIC=1.
// No production source, response mapping, timeout, retry or rate policy changes.
if (process.env.ACTOROLOGY_LOCAL_STRESS_DIAGNOSTIC === '1' &&
    process.env.GCLOUD_PROJECT === 'demo-actorology-step2f' &&
    process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:18080' &&
    process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:19099') {
  const fs = require('node:fs');
  const path = require('node:path');
  const http = require('node:http');
  const Module = require('node:module');
  const { AsyncLocalStorage } = require('node:async_hooks');
  const { createRequire } = require('node:module');
  const ctx = new AsyncLocalStorage();
  const sink = process.env.DC_ORIGIN_TRACE;
  const root = process.env.DC_ORIGIN_ROOT;
  const start = process.hrtime.bigint();
  const safe = value => String(value ?? '').replace(/Bearer\s+\S+/g, '[REDACTED]').replace(/idToken[^\s]*/gi, '[REDACTED]').slice(0, 350);
  const errorInfo = error => ({ errorName: safe(error?.name || error?.constructor?.name), errorCode: safe(error?.code),
    grpcCode: safe(error?.details?.code || error?.status), safeMessage: safe(error?.message),
    causeName: safe(error?.cause?.name), causeCode: safe(error?.cause?.code),
    stack: String(error?.stack || '').split('\n').slice(0, 7).map(safe) });
  const emit = (stage, fields = {}) => {
    if (!sink) return;
    const line = { at: new Date().toISOString(), monotonicMs: Number(process.hrtime.bigint()-start)/1e6,
      pid: process.pid, diagnosticRequestId: ctx.getStore()?.id || null, stage, ...fields };
    fs.appendFileSync(sink, JSON.stringify(line) + '\n');
  };
  globalThis.__DC_ORIGIN_DIAG = emit;
  const originalEmit = http.Server.prototype.emit;
  http.Server.prototype.emit = function(event, ...args) {
    if (event !== 'request' || !String(args[0]?.url).includes('/me/daily-check')) return originalEmit.call(this,event,...args);
    const [req,res] = args;
    const id = safe(req.headers['x-diagnostic-request'] || 'UNLABELLED');
    return ctx.run({ id }, () => {
      emit('REQUEST_RECEIVED');
      req.on('aborted', () => emit('REQUEST_ABORTED'));
      const end = res.end;
      res.end = function(...endArgs) { emit('RESPONSE_START', { status: res.statusCode }); return end.apply(this,endArgs); };
      res.on('finish', () => emit('RESPONSE_FINISHED', { status: res.statusCode }));
      res.on('close', () => emit('SOCKET_CLOSED', { status: res.statusCode, finished: res.writableFinished }));
      return originalEmit.call(this,event,...args);
    });
  };
  const requireFunctions = createRequire(path.join(root, 'functions/package.json'));
  const firestore = requireFunctions('@google-cloud/firestore');
  const originalGet = firestore.DocumentReference.prototype.get;
  firestore.DocumentReference.prototype.get = async function(...args) {
    const p = this.path || '';
    const stage = p.includes('/consents/') ? 'CONSENT' : p.startsWith('checkins/') ? 'EXISTING_RECORD_LOOKUP' : 'DOCUMENT_READ';
    if (stage !== 'DOCUMENT_READ') emit(`${stage}_START`, { collection: p.split('/')[0] });
    try { const value = await originalGet.apply(this,args); if(stage !== 'DOCUMENT_READ')emit(`${stage}_DONE`, { exists:value.exists }); return value; }
    catch(error) { if(stage !== 'DOCUMENT_READ')emit(`${stage}_ERROR`,errorInfo(error)); throw error; }
  };
  const originalTx = firestore.Firestore.prototype.runTransaction;
  let transactionSeq=0;
  firestore.Firestore.prototype.runTransaction = function(callback,...options) {
    const stack = String(new Error().stack || '');
    const kind = stack.includes('rateLimit') ? 'RATE_LIMIT' : stack.includes('routes\\me') || stack.includes('routes/me') ? 'AUTHORITATIVE_TRANSACTION' : 'OTHER_TRANSACTION';
    const transaction = `${process.pid}:${++transactionSeq}`;
    let attempt=0;
    emit(`${kind}_START`, { transaction });
    return originalTx.call(this, async tx => {
      attempt++; emit(`${kind}_ATTEMPT`, { transaction, transactionAttemptNumber:attempt });
      try { return await callback(tx); }
      catch(error) { emit(`${kind}_CALLBACK_ERROR`, { transaction,transactionAttemptNumber:attempt,...errorInfo(error) }); throw error; }
    },...options).then(value => {emit(`${kind}_COMMIT`,{transaction,transactionAttemptNumber:attempt});return value;},
      error => {emit(`${kind}_ERROR`,{transaction,transactionAttemptNumber:attempt,...errorInfo(error)});throw error;});
  };
  const originalLoad=Module._load;
  Module._load=function(request,parent,isMain) {
    const exports=originalLoad.call(this,request,parent,isMain);
    if (request === 'firebase-admin' && typeof exports.auth === 'function' && !exports.__originAuthWrapped) {
      const originalAuth=exports.auth;
      exports.auth=function(...args) {
        const instance=originalAuth.apply(this,args);
        if(!instance.__originVerifyWrapped) {
          const verify=instance.verifyIdToken;
          instance.verifyIdToken=async function(...verifyArgs) {
            emit('AUTH_START');
            try {const value=await verify.apply(this,verifyArgs);emit('AUTH_DONE');return value;}
            catch(error){emit('AUTH_ERROR',errorInfo(error));throw error;}
          };
          instance.__originVerifyWrapped=true;
        }
        return instance;
      };
      exports.__originAuthWrapped=true;
    }
    if (String(request).includes('dailyCheckStorageMode') && exports.decideDailyCheckStorage && !exports.__originDecisionWrapped) {
      const original=exports.decideDailyCheckStorage;
      exports.decideDailyCheckStorage=function(...args){const value=original.apply(this,args);
        if(value?.kind==='existing')emit('AUTHORITATIVE_TRANSACTION_EXISTING_REUSE');
        return value;};
      exports.__originDecisionWrapped=true;
    }
    if (String(request).includes('rateLimit') && exports.assertRateLimit && !exports.__originWrapped) {
      const original=exports.assertRateLimit;
      exports.assertRateLimit=async function(...args) {
        emit('RATE_LIMIT_START', { scope:safe(args[0]) });
        try { const value=await original.apply(this,args);emit('RATE_LIMIT_ACCEPTED');return value; }
        catch(error) { emit(error?.message==='TOO_MANY_REQUESTS'?'RATE_LIMIT_REJECTED':'RATE_LIMIT_ERROR',errorInfo(error));throw error; }
      };
      exports.__originWrapped=true;
    }
    if (String(request).includes('helpers') && exports.loadRequesterProfile && !exports.__originProfileWrapped) {
      const original=exports.loadRequesterProfile;
      exports.loadRequesterProfile=async function(...args) {
        emit('APPROVAL_START');emit('MEMBERSHIP_START');
        try { const value=await original.apply(this,args);emit('APPROVAL_DONE',{approved:value?.status==='approved'});emit('MEMBERSHIP_DONE');return value; }
        catch(error) {emit('APPROVAL_ERROR',errorInfo(error));throw error;}
      };
      exports.__originProfileWrapped=true;
    }
    if (String(request).includes('canonicalWriteCoordinator') && exports.coordinateEmulatorCanonicalWrite && !exports.__originCanonicalWrapped) {
      const original=exports.coordinateEmulatorCanonicalWrite;
      exports.coordinateEmulatorCanonicalWrite=async function(...args){emit('CANONICAL_START');try{const v=await original.apply(this,args);emit('CANONICAL_DONE');return v;}
        catch(error){emit('CANONICAL_ERROR',errorInfo(error));throw error;}};
      exports.__originCanonicalWrapped=true;
    }
    return exports;
  };
  const express=requireFunctions('express');
  const originalUse=express.application.use;
  express.application.use=function(...args){return originalUse.apply(this,args.map(fn=>typeof fn==='function'&&fn.length===4
    ? function originErrorHandler(err,req,res,next){emit('ERROR_HANDLER_CAPTURE',errorInfo(err));return fn(err,req,res,next);}
    : fn));};
  process.on('uncaughtExceptionMonitor', error => emit('UNCAUGHT_EXCEPTION_MONITOR',errorInfo(error)));
  emit('PRELOAD_READY');
}
