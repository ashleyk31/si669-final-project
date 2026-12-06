import test from 'node:test';
import assert from 'node:assert/strict';
import { PHOTO_KEYS, photoKeyFor } from '../src/kitchen/foodPhotoKey.ts';
import { FOOD_TYPES } from '../src/kitchen/shelfLife.ts';

test('photoKeyFor matches common food names', () => {
  assert.equal(photoKeyFor('Greek yogurt', 'Dairy'), 'yogurt');
  assert.equal(photoKeyFor('Bananas', 'Produce'), 'bananas');
  assert.equal(photoKeyFor('Chicken thighs', 'Meat & fish'), 'raw-meat');
  assert.equal(photoKeyFor('Ground beef', 'Meat & fish'), 'ground-meat');
  assert.equal(photoKeyFor('Flour tortillas', 'Bread'), 'bread');
  assert.equal(photoKeyFor('Baby carrots', 'Produce'), 'carrots');
  assert.equal(photoKeyFor('Penne pasta', 'Dry goods'), 'pasta');
  assert.equal(photoKeyFor('Black beans', 'Canned'), 'canned');
  assert.equal(photoKeyFor('Crushed tomatoes', 'Canned (acidic)'), 'tomatoes');
  assert.equal(photoKeyFor('Homemade veggie soup', 'Leftovers'), 'soup');
  assert.equal(photoKeyFor('Fresh spinach', 'Produce'), 'spinach');
  assert.equal(photoKeyFor('Extra bread flour', 'Dry goods'), 'flour');
});

test('photoKeyFor falls back to the food type, then to null', () => {
  assert.equal(photoKeyFor('Kombucha', 'Dairy'), 'milk');
  assert.equal(photoKeyFor('Mystery', 'Frozen meals'), 'frozen');
  assert.equal(photoKeyFor('Mystery'), null);
  assert.equal(photoKeyFor('Mystery', 'Not a type'), null);
});

test('every food type has a photo and every key is known', () => {
  for (const type of FOOD_TYPES) assert.ok(PHOTO_KEYS.includes(photoKeyFor('zzz', type)), type);
});
