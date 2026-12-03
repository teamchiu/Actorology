// Diagnostic-only preload. No source, policy, timeout or retry changes.
const { AsyncLocalStorage } = require('node:async_hooks');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const context = new AsyncLocalStorage();
const sink = process.env.DC_DIAGNOSTIC_TRACE;
const root = process.env.DC_DIAGNOSTIC_ROOT;
const emit = (event, values = {}) => {
  if (sink) fs.appendFileSync(sink, JSON.stringify({ time: new Date().toISOString(), pid: process.pid,
    request: context.getStore()?.request ?? null, event, ...values }) + '\n');
};
const errorInfo = error => ({ name: error?.constructor?.name, code: error?.code,
  message: String(error?.message ?? '').replace(/Bearer\s+\S+/g, '[REDACTED]'),
  stack: String(error?.stack ?? '').split('\n').slice(0, 10).join('\n') });
if (sink && root) {
  const http = require('node:http');
  const originalEmit = http.Server.prototype.emit;
  http.Server.prototype.emit = function(event, ...args) {
    if (event !== 'request' || !args[0]?.url?.includes('/me/daily-check')) return originalEmit.call(this, event, ...args);
    const [req, res] = args;
    const request = String(req.headers['x-diagnostic-request'] ?? 'original-unlabelled');
    return context.run({ request }, () => {
      emit('http_received');
      res.on('finish', () => emit('http_finished', { status: res.statusCode }));
      res.on('close', () => emit('http_closed', { status: res.statusCode, finished: res.writableFinished }));
      return originalEmit.call(this, event, ...args);
    });
  };
  const requireFunctions = createRequire(path.join(root, 'functions/package.json'));
  const { Firestore } = requireFunctions('@google-cloud/firestore');
  const originalTransaction = Firestore.prototype.runTransaction;
  let sequence = 0;
  Firestore.prototype.runTransaction = function(callback, ...options) {
    const transaction = `${process.pid}:${++sequence}`;
    let attempt = 0;
    emit('transaction_start', { transaction });
    const result = originalTransaction.call(this, async tx => {
      attempt++;
      emit('attempt_start', { transaction, attempt });
      const get = tx.get.bind(tx);
      tx.get = (...args) => {
        emit('transaction_read', { transaction, attempt, collection: args[0]?.path?.split('/')[0] ?? 'query' });
        return get(...args);
      };
      try { return await callback(tx); }
      catch (error) { emit('attempt_error', { transaction, attempt, ...errorInfo(error) }); throw error; }
    }, ...options);
    return result.then(value => {
      emit('transaction_complete', { transaction, attempts: attempt }); return value;
    }, error => { emit('transaction_error', { transaction, attempts: attempt, ...errorInfo(error) }); throw error; });
  };
  const express = requireFunctions('express');
  const use = express.application.use;
  express.application.use = function(...args) {
    return use.apply(this, args.map(fn => typeof fn === 'function' && fn.length === 4
      ? function diagnosticError(err, req, res, next) {
        emit('application_error', errorInfo(err)); return fn(err, req, res, next);
      } : fn));
  };
  emit('preload_ready');
  const Module = require('node:module');
  const originalLoad = Module._load;
  Module._load = function(request, parent, isMain) {
    const exports = originalLoad.call(this, request, parent, isMain);
    if (String(request).includes('canonicalWriteCoordinator') && exports.coordinateEmulatorCanonicalWrite && !exports.__diagnosticWrapped) {
      const coordinate = exports.coordinateEmulatorCanonicalWrite;
      exports.coordinateEmulatorCanonicalWrite = async function(...args) {
        emit('candidate_start');
        try { const value = await coordinate.apply(this, args); emit('candidate_complete'); return value; }
        catch(error) { emit('candidate_error', errorInfo(error)); throw error; }
      };
      exports.__diagnosticWrapped = true;
    }
    return exports;
  };
}
