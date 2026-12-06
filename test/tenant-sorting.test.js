import test from 'node:test';
import assert from 'node:assert/strict';
import { sortRecordsByHouseNumber } from '../src/lib/tenantSorting.js';

test('sorts tenants by numeric house number and keeps tenant names as a stable tie-breaker', () => {
  const houses = [
    { id: 'house-10', name: 'House 10' },
    { id: 'house-2', name: 'house 2' },
    { id: 'house-1', name: 'House 1' },
  ];
  const bills = [
    { houseId: 'house-10', tenantName: 'Zed' },
    { houseId: 'house-2', tenantName: 'Mary' },
    { houseId: 'house-1', tenantName: 'Tenant B' },
    { houseId: 'house-1', tenantName: 'Tenant A' },
  ];

  assert.deepEqual(
    sortRecordsByHouseNumber(bills, houses, 'tenantName').map(bill => bill.tenantName),
    ['Tenant A', 'Tenant B', 'Mary', 'Zed'],
  );
});
