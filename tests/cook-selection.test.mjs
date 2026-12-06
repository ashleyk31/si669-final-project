import test from 'node:test';
import assert from 'node:assert/strict';
import { buildIngredientOptions, selectedEntries } from '../src/kitchen/cookSelection.ts';

const today = new Date(2026, 11, 6);
const items = [
  { id: 'a', name: 'Spinach', quantity: '1 bag', expiresOn: '2026-12-10', emoji: '🥬' },
  { id: 'b', name: 'Milk', quantity: '1 L', expiresOn: '2026-12-07', emoji: '🥛' },
  { id: 'c', name: 'Old Bread', quantity: '1', expiresOn: '2026-12-01', emoji: '🍞' },
  { id: 'd', name: 'Eggs', quantity: '6', expiresOn: '2026-12-06', emoji: '🥚' },
];
const pickups = [
  { id: 'p1', name: 'Apples', quantity: '4', expiresOn: '2026-12-09', location: 'Kerrytown', emoji: '🍎' },
  { id: 'p2', name: 'Pasta', quantity: '1 box', expiresOn: '2026-12-12', location: 'Main St', allergens: ['wheat'] },
  { id: 'p3', name: 'Stale', quantity: '1', expiresOn: '2026-12-01', location: 'Main St' },
];
const allowAll = () => true;
const base = { items, pickups, focusIds: [], isAllowed: allowAll, today };

test('focus ids pre-tick only those kitchen items', () => {
  const r = buildIngredientOptions({ ...base, focusIds: ['a'] });
  assert.deepEqual(r.kitchen.map((o) => [o.id, o.selected]), [['d', false], ['b', false], ['a', true]]);
});

test('expired items and pickups are excluded', () => {
  const r = buildIngredientOptions(base);
  assert.ok(!r.kitchen.some((o) => o.id === 'c'));
  assert.ok(!r.pickups.some((o) => o.id === 'p3'));
});

test('isAllowed filters kitchen and pickups', () => {
  const r = buildIngredientOptions({
    ...base,
    isAllowed: (text, allergens) => text !== 'Milk' && !(allergens ?? []).includes('wheat'),
  });
  assert.ok(!r.kitchen.some((o) => o.name === 'Milk'));
  assert.deepEqual(r.pickups.map((o) => o.id), ['p1']);
});

test('pickups are pre-ticked with location detail', () => {
  const r = buildIngredientOptions(base);
  assert.ok(r.pickups.every((o) => o.selected));
  assert.equal(r.pickups[0].detail, 'Pickup · Kerrytown');
  assert.equal(r.pickups[0].emoji, '🍎');
  assert.equal(r.pickups[1].emoji, '🥘');
});

test('kitchen sorted by use-by with text', () => {
  const r = buildIngredientOptions(base);
  assert.deepEqual(r.kitchen.map((o) => o.detail), ['Today', 'Tomorrow', 'In 4 days']);
});

test('selectedEntries returns ticked, kitchen first', () => {
  const r = buildIngredientOptions({ ...base, focusIds: ['a'] });
  const entries = selectedEntries([...r.kitchen, ...r.pickups]);
  assert.deepEqual(entries.map((e) => e.name), ['Spinach', 'Apples', 'Pasta']);
  assert.equal(entries[0].focus, true);
  assert.equal(entries[0].source, 'mine');
  assert.equal(entries[1].source, 'neighbor');
  assert.equal(entries[1].pickupArea, 'Kerrytown');
  assert.equal(entries[1].focus, false);
  assert.deepEqual(entries[2].allergens, ['wheat']);
});
