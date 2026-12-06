function safeAmount(value) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? amount : 0;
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

  cycleTenantRecords.forEach(cycleTenant => {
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
