import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateShelfLifeDays, guessFoodType, defaultLocation } from '../src/kitchen/shelfLife.ts';

test('estimateShelfLifeDays uses the table', () => {
  assert.equal(estimateShelfLifeDays('Dairy', 'Fridge'), 7);
  assert.equal(estimateShelfLifeDays('Canned', 'Pantry'), 730);
  assert.equal(estimateShelfLifeDays('Canned (acidic)', 'Pantry'), 365);
});

test('estimate returns null for unsupported location', () => {
  assert.equal(estimateShelfLifeDays('Eggs', 'Pantry'), null);
  assert.equal(estimateShelfLifeDays('Bread', 'Fridge'), null);
});

test('guessFoodType matches keywords case-insensitively', () => {
  assert.equal(guessFoodType('Whole milk'), 'Dairy');
  assert.equal(guessFoodType('Black beans can'), 'Canned');
  assert.equal(guessFoodType('Canned tomatoes'), 'Canned (acidic)');
  assert.equal(guessFoodType('Sourdough BREAD'), 'Bread');
  assert.equal(guessFoodType('Mystery thing'), 'Produce');
});

test('defaultLocation follows the food type', () => {
  assert.equal(defaultLocation('Canned'), 'Pantry');
  assert.equal(defaultLocation('Frozen meals'), 'Freezer');
  assert.equal(defaultLocation('Dairy'), 'Fridge');
});
