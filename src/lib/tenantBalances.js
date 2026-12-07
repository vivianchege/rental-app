function safeAmount(value) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? Math.max(0, amount) : 0;
}

function recordTimestamp(record) {
  const value = record?.updatedAt || record?.createdAt || record?.dateEntered || '';
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

/** Historical bill rows count toward arrears only after their charges are entered. */
export function isUnenteredBackfillBill(record = {}) {
  return record?.isMissingHistoricalCycleEntry === true ||
    (String(record?.cycleId || '').startsWith('backfill-') && record?.chargesManuallyEntered !== true);
}

/** Keep one bill record per tenant and cycle so legacy duplicate documents cannot inflate totals. */
export function deduplicateTenantCycleRecords(records = []) {
  const unique = new Map();
  records.forEach((record, index) => {
    const key = record?.tenantId && record?.cycleId
      ? `${record.tenantId}::${record.cycleId}`
      : record?.id || `record-${index}`;
    const previous = unique.get(key);
    if (!previous || recordTimestamp(record) > recordTimestamp(previous)) unique.set(key, record);
  });
  return [...unique.values()];
}

/** Remaining rent and water on one tenant's one-month bill. */
export function getTenantCycleArrears(cycleTenant = {}) {
  const rentDue = Math.max(0, safeAmount(cycleTenant.expectedRent) - safeAmount(cycleTenant.paidRent));
  const waterDue = Math.max(0, safeAmount(cycleTenant.expectedWater) - safeAmount(cycleTenant.paidWater));
  return { rentDue, waterDue, totalDue: rentDue + waterDue };
}

/** Sum outstanding amounts from monthly bill records for the requested tenants. */
export function summarizeTenantArrears(cycleTenantRecords = [], tenantIds = []) {
  const totals = new Map([...new Set(tenantIds)].map(tenantId => [
    tenantId,
    { rent: 0, water: 0, total: 0, recordedMonths: 0 },
  ]));

  deduplicateTenantCycleRecords(cycleTenantRecords).forEach(cycleTenant => {
    if (isUnenteredBackfillBill(cycleTenant)) return;
    const tenantTotal = totals.get(cycleTenant?.tenantId);
    if (!tenantTotal) return;
    const arrears = getTenantCycleArrears(cycleTenant);
    tenantTotal.rent += arrears.rentDue;
    tenantTotal.water += arrears.waterDue;
    tenantTotal.total += arrears.totalDue;
    tenantTotal.recordedMonths += 1;
  });

  return totals;
}

/** Sum recorded bill and confirmed paid snapshots once per month for each tenant. */
export function summarizeTenantPaidTotals(cycleTenantRecords = [], tenantIds = []) {
  const totals = new Map([...new Set(tenantIds)].map(tenantId => [
    tenantId,
    { rentBilled: 0, waterBilled: 0, rentPaid: 0, waterPaid: 0 },
  ]));

  deduplicateTenantCycleRecords(cycleTenantRecords).forEach(cycleTenant => {
    const tenantTotal = totals.get(cycleTenant?.tenantId);
    if (!tenantTotal) return;
    if (!isUnenteredBackfillBill(cycleTenant)) {
      tenantTotal.rentBilled += safeAmount(cycleTenant.expectedRent);
      tenantTotal.waterBilled += safeAmount(cycleTenant.expectedWater);
    }
    tenantTotal.rentPaid += safeAmount(cycleTenant.paidRent);
    tenantTotal.waterPaid += safeAmount(cycleTenant.paidWater);
  });

  return totals;
}

export function sumActiveTenantArrears(tenantRecords = [], arrearsById = new Map()) {
  return tenantRecords.reduce((totals, tenant) => {
    if (tenant?.status === 'ARCHIVED' || tenant?.archivedAt) return totals;
    const arrears = arrearsById.get(tenant?.id);
    if (!arrears) return totals;
    return {
      rent: totals.rent + arrears.rent,
      water: totals.water + arrears.water,
      total: totals.total + arrears.total,
      recordedMonths: totals.recordedMonths + arrears.recordedMonths,
    };
  }, { rent: 0, water: 0, total: 0, recordedMonths: 0 });
}

export function sumActiveTenantWaterPaid(tenantRecords = [], paidTotalsById = new Map()) {
  return tenantRecords.reduce((total, tenant) => (
    tenant?.status === 'ARCHIVED' || tenant?.archivedAt
      ? total
      : total + Number(paidTotalsById.get(tenant?.id)?.waterPaid || 0)
  ), 0);
}
