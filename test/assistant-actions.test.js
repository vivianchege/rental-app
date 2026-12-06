import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAssistantActions } from '../src/lib/assistantActions.js';

const tenants = [
  { id: 'tenant-4', name: 'Grace Njeri', houseId: 'house-4' },
  { id: 'tenant-14', name: 'Daniel Kamau', houseId: 'house-14' },
];
const houses = [
  { id: 'house-4', name: 'House 4' },
  { id: 'house-14', name: 'House 14' },
];

test('creates an internal bill-history action for a named tenant', () => {
  assert.deepEqual(resolveAssistantActions('What does Grace Njeri owe?', 'Grace Njeri has rent and water balances.', tenants, houses), [
    { type: 'tenant-bills', tenantId: 'tenant-4', label: 'Open Grace Njeri’s bill history · House 4' },
  ]);
});

test('matches house 4 without accidentally matching house 14', () => {
  const actions = resolveAssistantActions('Explain arrears for house 4.', 'The tenant has an outstanding rent balance.', tenants, houses);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].tenantId, 'tenant-4');
});

test('adds a safe local route for septic and garbage topics', () => {
  const actions = resolveAssistantActions('How much was the septic bill and garbage collection?', 'I found one logged entry for each.', [], []);
  assert.deepEqual(actions.map(action => action.type), ['septic', 'garbage']);
});

test('does not generate links from unknown tenant or unit text', () => {
  assert.deepEqual(resolveAssistantActions('What does an unknown tenant owe?', 'No record found.', tenants, houses), []);
});
