import test from 'node:test';
import assert from 'node:assert/strict';
import { ALLERGEN_OPTIONS, PREFERENCE_OPTIONS, joinOptions, splitOptions, toggleOption } from '../src/profile/options.ts';

test('allergen options are the major allergens, stored in lowercase', () => {
  assert.deepEqual(ALLERGEN_OPTIONS.map(option => option.value), ['milk', 'egg', 'peanuts', 'tree nuts', 'wheat', 'soy', 'fish', 'shellfish', 'sesame']);
});

test('toggleOption adds and removes a value', () => {
  assert.deepEqual(toggleOption(['milk'], 'egg'), ['milk', 'egg']);
  assert.deepEqual(toggleOption(['milk', 'egg'], 'milk'), ['egg']);
});

test('splitOptions separates known options from free text, case-insensitively', () => {
  const values = PREFERENCE_OPTIONS.map(option => option.value);
  assert.deepEqual(splitOptions(['Vegetarian', 'no mushrooms', 'quick meals'], values), { selected: ['Vegetarian', 'Quick meals'], other: 'no mushrooms' });
  assert.deepEqual(splitOptions(['MILK', 'kiwi', 'mango'], ALLERGEN_OPTIONS.map(option => option.value)), { selected: ['milk'], other: 'kiwi, mango' });
});

test('joinOptions keeps selected options first and drops blanks and duplicates', () => {
  assert.deepEqual(joinOptions(['milk', 'egg'], ' kiwi, , Milk '), ['milk', 'egg', 'kiwi']);
  assert.deepEqual(joinOptions([], ''), []);
});
