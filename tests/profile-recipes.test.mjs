import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAllergens, mentionsAllergen, listingPassesAllergyFilter } from '../src/profile/logic.ts';
import { matchesIngredient } from '../src/recipes/match.ts';
import { parseRecipes } from '../src/recipes/parse.ts';

test('allergy filter hides matching and unknown listings, but keeps disclosed alternatives', () => {
  const profile = { name: '', preferences: '', allergens: parseAllergens(' Milk, sesame, milk '), hideAllergens: true };
  assert.deepEqual(profile.allergens, ['milk', 'sesame']);
  const base = { name: 'Oat drink', notes: '' };
  assert.equal(listingPassesAllergyFilter({ ...base, allergens: ['milk'] }, profile), false);
  assert.equal(listingPassesAllergyFilter(base, profile), false);
  assert.equal(listingPassesAllergyFilter({ ...base, notes: 'Contains sesame', allergens: [] }, profile), false);
  assert.equal(listingPassesAllergyFilter({ ...base, allergens: [] }, profile), true);
  assert.equal(listingPassesAllergyFilter(base, { ...profile, hideAllergens: false }), true);
  assert.equal(mentionsAllergen('Eggplant', ['egg']), false);
  assert.equal(mentionsAllergen('Cheddar', ['milk']), true);
});

test('recipe response accepts structured JSON and rejects incomplete items', () => {
  const valid = { title: 'Tomato toast', description: 'Quick lunch', usedIngredients: ['bread'], missingIngredients: ['tomato'], steps: ['Toast bread', 'Add tomato'] };
  assert.deepEqual(parseRecipes(`\`\`\`json\n${JSON.stringify({ recipes: [valid] })}\n\`\`\``), [valid]);
  assert.throws(() => parseRecipes('{"recipes":[{"title":"Incomplete"}]}'), /usable recipes/);
});

test('missing ingredient can match a nearby listing by singular or plural name', () => {
  assert.equal(matchesIngredient({ name: 'Fresh garden tomatoes' }, 'tomato'), true);
  assert.equal(matchesIngredient({ name: 'Extra bread flour' }, 'flour'), true);
  assert.equal(matchesIngredient({ name: 'Spinach' }, 'milk'), false);
});
