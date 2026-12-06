import test from 'node:test';
import assert from 'node:assert/strict';
import { getTenantCycleArrears, summarizeTenantArrears } from '../src/lib/tenantBalances.js';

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
