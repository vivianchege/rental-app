import test from 'node:test';
import assert from 'node:assert/strict';
import { getTenantCycleArrears, summarizeTenantArrears, summarizeTenantPaidTotals, sumActiveTenantArrears, sumActiveTenantWaterPaid } from '../src/lib/tenantBalances.js';

test('calculates a monthly bill balance without allowing negative arrears', () => {
  assert.deepEqual(getTenantCycleArrears({
    expectedRent: 2700,
    paidRent: 1000,
    expectedWater: 450,
    paidWater: 500,
  }), { rentDue: 1700, waterDue: 0, totalDue: 1700 });
});

test('sums each tenant monthly bill once and keeps rent and water subtotals separate', () => {
  const arrears = summarizeTenantArrears([
    { tenantId: 'tenant-a', cycleId: '2026-01', expectedRent: 2700, paidRent: 1000, expectedWater: 400, paidWater: 0 },
    { tenantId: 'tenant-a', cycleId: '2026-02', expectedRent: 2700, paidRent: 2700, expectedWater: 500, paidWater: 200 },
    { tenantId: 'tenant-b', cycleId: '2026-02', expectedRent: 3200, paidRent: 0, expectedWater: 0, paidWater: 0 },
  ], ['tenant-a', 'tenant-c']);

  assert.deepEqual(arrears.get('tenant-a'), { rent: 1700, water: 700, total: 2400, recordedMonths: 2 });
  assert.deepEqual(arrears.get('tenant-c'), { rent: 0, water: 0, total: 0, recordedMonths: 0 });
  assert.equal(arrears.has('tenant-b'), false);
});

test('treats invalid legacy amounts as zero', () => {
  assert.deepEqual(getTenantCycleArrears({ expectedRent: 'bad', paidRent: 50 }), {
    rentDue: 0,
    waterDue: 0,
    totalDue: 0,
  });
});

test('clamps corrupt negative money fields before calculating balances', () => {
  assert.deepEqual(getTenantCycleArrears({ expectedRent: 2700, paidRent: -100, expectedWater: -500, paidWater: 0 }), {
    rentDue: 2700,
    waterDue: 0,
    totalDue: 2700,
  });
});

test('deduplicates same tenant and cycle before totaling arrears and paid water', () => {
  const records = [
    { id: 'legacy-copy', tenantId: 'tenant-a', cycleId: '2026-11', expectedRent: 2700, paidRent: 1000, expectedWater: 500, paidWater: 100, updatedAt: '2026-11-25T10:00:00Z' },
    { id: 'canonical', tenantId: 'tenant-a', cycleId: '2026-11', expectedRent: 2700, paidRent: 1500, expectedWater: 500, paidWater: 250, updatedAt: '2026-11-28T10:00:00Z' },
  ];

  assert.deepEqual(summarizeTenantArrears(records, ['tenant-a']).get('tenant-a'), {
    rent: 1200, water: 250, total: 1450, recordedMonths: 1,
  });
  assert.deepEqual(summarizeTenantPaidTotals(records, ['tenant-a']).get('tenant-a'), {
    rentBilled: 2700, waterBilled: 500, rentPaid: 1500, waterPaid: 250,
  });
});

test('does not count a past month toward arrears until its bill is manually entered', () => {
  const records = [
    { tenantId: 'tenant-a', cycleId: 'backfill-2026-10', expectedRent: 2700, paidRent: 500, expectedWater: 400, paidWater: 100 },
    { tenantId: 'tenant-a', cycleId: 'backfill-2026-11', expectedRent: 3000, paidRent: 0, expectedWater: 500, paidWater: 0, chargesManuallyEntered: true },
    { tenantId: 'tenant-a', cycleId: '2026-12', expectedRent: 2800, paidRent: 0, expectedWater: 300, paidWater: 0 },
  ];

  assert.deepEqual(summarizeTenantArrears(records, ['tenant-a']).get('tenant-a'), {
    rent: 5800, water: 800, total: 6600, recordedMonths: 2,
  });
  assert.deepEqual(summarizeTenantPaidTotals(records, ['tenant-a']).get('tenant-a'), {
    rentBilled: 5800, waterBilled: 800, rentPaid: 500, waterPaid: 100,
  });
});

test('workspace arrears and collected water totals ignore archived tenants', () => {
  const tenants = [
    { id: 'active-tenant', status: 'ACTIVE' },
    { id: 'archived-tenant', status: 'ARCHIVED' },
  ];
  const arrears = new Map([
    ['active-tenant', { rent: 100, water: 20, total: 120, recordedMonths: 2 }],
    ['archived-tenant', { rent: 900, water: 300, total: 1200, recordedMonths: 4 }],
  ]);
  const paid = new Map([
    ['active-tenant', { waterPaid: 600 }],
    ['archived-tenant', { waterPaid: 800 }],
  ]);

  assert.deepEqual(sumActiveTenantArrears(tenants, arrears), { rent: 100, water: 20, total: 120, recordedMonths: 2 });
  assert.equal(sumActiveTenantWaterPaid(tenants, paid), 600);
});
