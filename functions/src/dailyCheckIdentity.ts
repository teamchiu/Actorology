export function dailyCheckId(userId: string, productionId: string, date: string): string {
  return `dc2:${encodeURIComponent(userId)}:${encodeURIComponent(productionId)}:${date}`;
}

export function selectDailyCheck(
  scoped: FirebaseFirestore.DocumentData | undefined,
  legacy: FirebaseFirestore.DocumentData | undefined,
  userId: string,
  productionId: string,
  date: string,
): FirebaseFirestore.DocumentData | undefined {
  const record = scoped ?? (legacy?.productionId === productionId ? legacy : undefined);
  if (record && (record.userId !== userId || record.productionId !== productionId ||
    record.date !== date || !record.metrics || record.metrics.date !== date)) {
    throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
  }
  return record;
}
