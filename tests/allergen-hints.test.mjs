import test from 'node:test';
import assert from 'node:assert/strict';
import { likelyAllergens } from '../src/kitchen/shelfLife.ts';

test('likelyAllergens suggests the obvious allergen for a food type', () => {
  assert.deepEqual(likelyAllergens('Milk', 'Dairy'), ['milk']);
  assert.deepEqual(likelyAllergens('Eggs', 'Eggs'), ['egg']);
  assert.deepEqual(likelyAllergens('Sourdough bread', 'Bread'), ['wheat']);
});

test('likelyAllergens only flags dry goods that are made from wheat', () => {
  assert.deepEqual(likelyAllergens('Spaghetti pasta', 'Dry goods'), ['wheat']);
  assert.deepEqual(likelyAllergens('All-purpose flour', 'Dry goods'), ['wheat']);
  assert.deepEqual(likelyAllergens('Brown rice', 'Dry goods'), []);
});

test('likelyAllergens never claims a food is allergen-free', () => {
  assert.deepEqual(likelyAllergens('Spinach', 'Produce'), []);
  assert.deepEqual(likelyAllergens('Chili', 'Leftovers'), []);
  assert.deepEqual(likelyAllergens('Mystery', 'Not a type'), []);
});
