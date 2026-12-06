// Approximate shelf lives (quality, not safety), based on USDA FoodKeeper guidance
// as summarized by university extension guides. Keep free of runtime imports.
import type { StorageLocation } from './logic';

export const FOOD_TYPES = ['Dairy', 'Eggs', 'Produce', 'Bread', 'Meat & fish', 'Leftovers', 'Canned', 'Canned (acidic)', 'Dry goods', 'Frozen meals'] as const;
export type FoodType = typeof FOOD_TYPES[number];

export const FOOD_EMOJI: Record<FoodType, string> = {
  Dairy: '🥛', Eggs: '🥚', Produce: '🥬', Bread: '🍞', 'Meat & fish': '🍗',
  Leftovers: '🍲', Canned: '🥫', 'Canned (acidic)': '🍅', 'Dry goods': '🍝', 'Frozen meals': '🧊',
};

export const SHELF_LIFE_NOTE = 'Estimated from USDA FoodKeeper guidance. Check the package label.';

type Days = number | null;
const SHELF_LIFE: Record<FoodType, Record<StorageLocation, Days>> = {
  Dairy: { Fridge: 7, Freezer: 90, Pantry: null },
  Eggs: { Fridge: 28, Freezer: null, Pantry: null },
  Produce: { Fridge: 5, Freezer: 240, Pantry: null },
  Bread: { Fridge: null, Freezer: 90, Pantry: 5 },
  'Meat & fish': { Fridge: 2, Freezer: 120, Pantry: null },
  Leftovers: { Fridge: 4, Freezer: 90, Pantry: null },
  Canned: { Fridge: null, Freezer: null, Pantry: 730 },
  'Canned (acidic)': { Fridge: null, Freezer: null, Pantry: 365 },
  'Dry goods': { Fridge: null, Freezer: null, Pantry: 365 },
  'Frozen meals': { Fridge: null, Freezer: 90, Pantry: null },
};

// First match wins, so more specific patterns come first.
const KEYWORDS: [RegExp, FoodType][] = [
  [/canned tomato|tomato sauce|pineapple|fruit cocktail|pickle/, 'Canned (acidic)'],
  [/\bcans?\b|canned|beans|soup|tuna/, 'Canned'],
  [/milk|yogurt|cheese|cheddar|butter|cream/, 'Dairy'],
  [/egg/, 'Eggs'],
  [/bread|bagel|tortilla|\bbuns?\b/, 'Bread'],
  [/chicken|beef|pork|fish|salmon|shrimp|turkey/, 'Meat & fish'],
  [/leftover|curry|stew|lasagna/, 'Leftovers'],
  [/pasta|rice|flour|oats|cereal|lentil/, 'Dry goods'],
  [/frozen|pizza|dumpling/, 'Frozen meals'],
];

export function estimateShelfLifeDays(type: FoodType, location: StorageLocation): number | null {
  return SHELF_LIFE[type]?.[location] ?? null;
}

export function guessFoodType(name: string): FoodType {
  const text = name.toLowerCase();
  return KEYWORDS.find(([pattern]) => pattern.test(text))?.[1] ?? 'Produce';
}

export function defaultLocation(type: FoodType): StorageLocation {
  const row = SHELF_LIFE[type];
  if (row.Fridge !== null) return 'Fridge';
  if (row.Pantry !== null) return 'Pantry';
  return 'Freezer';
}

const WHEAT_DRY_GOODS = /\b(flour|pasta|spaghetti|macaroni|noodles?|couscous|crackers?|cereal)\b/i;

/**
 * Allergens a food very likely contains, used to prefill the Share sheet.
 * Returns [] when unsure: an empty prefill is "unknown", never a claim that the food is allergen-free.
 */
export function likelyAllergens(name: string, foodType: string): string[] {
  if (foodType === 'Dairy') return ['milk'];
  if (foodType === 'Eggs') return ['egg'];
  if (foodType === 'Bread') return ['wheat'];
  if (foodType === 'Dry goods' && WHEAT_DRY_GOODS.test(name)) return ['wheat'];
  return [];
}
