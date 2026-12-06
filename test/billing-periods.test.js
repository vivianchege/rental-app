import test from 'node:test';
import assert from 'node:assert/strict';
import { getCycleWaterPeriod } from '../src/lib/billingPeriods.js';

test('maps a December billing cycle to November water service', () => {
  assert.deepEqual(getCycleWaterPeriod({ year: 2026, monthIndex: 11, month: 'December 2026' }), {
    year: 2026, monthIndex: 10, label: 'November 2026',
  });
});

test('maps January water service to December of the previous year', () => {
  assert.deepEqual(getCycleWaterPeriod({ year: 2027, monthIndex: 0, month: 'January 2027' }), {
    year: 2026, monthIndex: 11, label: 'December 2026',
  });
});

test('can infer the billing cycle month from a legacy month label', () => {
  assert.equal(getCycleWaterPeriod({ month: 'March 2026' }).label, 'February 2026');
});

test('does not guess a water period when the cycle month is invalid', () => {
  assert.equal(getCycleWaterPeriod({ month: 'Summer 2026' }), null);
});

test('handles a missing cycle while the app is initializing', () => {
  assert.equal(getCycleWaterPeriod(null), null);
});
