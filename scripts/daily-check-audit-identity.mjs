// Release-audit reset is local-emulator-only; retain the historical fixture path.
export function localAuditCheckinIds(actorId, productionId, date) {
  return [
    `${actorId}_${date}`,
    `dc2:${encodeURIComponent(actorId)}:${encodeURIComponent(productionId)}:${date}`,
  ];
}

export function assessLocalAuditCheckinState(mode, legacyExists, scopedExists) {
  if (mode === 'LEGACY_COMPAT') return legacyExists && !scopedExists ? 'PASS' : 'FAIL';
  if (mode === 'ROLLING_COMPAT' || mode === 'SCOPED_DC2') return scopedExists && !legacyExists ? 'PASS' : 'FAIL';
  return 'FAIL';
}

export function assessLocalAuditCheckinRecords(mode, legacy, scoped, actorId, productionId, date) {
  if (!['LEGACY_COMPAT', 'ROLLING_COMPAT', 'SCOPED_DC2'].includes(mode)) return 'FAIL';
  const valid = (record) => record?.userId === actorId && typeof record?.productionId === 'string' &&
    Boolean(record.productionId) && record?.date === date && record?.metrics?.date === date;
  if ((legacy && !valid(legacy)) || (scoped && (!valid(scoped) || scoped.productionId !== productionId))) return 'FAIL';
  // The legacy slot may belong to another production; that is valid mixed storage
  // only when an exact scoped record exists for the requested production.
  if (legacy?.productionId === productionId && scoped) return 'FAIL';
  if (mode === 'LEGACY_COMPAT') return legacy?.productionId === productionId && !scoped ? 'PASS' : 'FAIL';
  if (legacy?.productionId === productionId) return 'PASS';
  return scoped ? 'PASS' : 'FAIL';
}
