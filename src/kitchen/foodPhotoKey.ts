import type { FoodType } from './shelfLife';

export const PHOTO_KEYS = [
  'apples', 'bananas', 'berries', 'bread', 'broccoli', 'canned', 'carrots', 'cheese', 'eggs', 'flour', 'frozen', 'ground-meat',
  'lettuce', 'milk', 'onions', 'pasta', 'produce', 'raw-meat', 'rice', 'soup', 'spinach', 'stew', 'tomatoes', 'yogurt',
] as const;
export type PhotoKey = typeof PHOTO_KEYS[number];

// First match wins, so more specific words come before broader ones.
const BY_NAME: [RegExp, PhotoKey][] = [
  [/yogh?urt/, 'yogurt'],
  [/cheese|cheddar|mozzarella|parmesan|feta/, 'cheese'],
  [/frozen|ice cream/, 'frozen'],
  [/soup|broth|chowder/, 'soup'],
  [/stew|chili|curry|casserole|leftover/, 'stew'],
  [/tomato/, 'tomatoes'],
  [/\bbeans?\b|chickpea|lentil|\bcan(ned)?\b|\btin\b/, 'canned'],
  [/tortilla|\bwraps?\b/, 'bread'],
  [/flour/, 'flour'],
  [/pasta|spaghetti|penne|macaroni|noodle|linguine/, 'pasta'],
  [/\brice\b/, 'rice'],
  [/bread|loaf|bagel|tortilla|bun|roll|baguette|toast/, 'bread'],
  [/\beggs?\b/, 'eggs'],
  [/milk|cream/, 'milk'],
  [/ground|mince|burger/, 'ground-meat'],
  [/chicken|beef|pork|steak|turkey|lamb|bacon|sausage|\bham\b|fish|salmon|tuna|shrimp|thigh/, 'raw-meat'],
  [/apple/, 'apples'],
  [/banana/, 'bananas'],
  [/berr/, 'berries'],
  [/broccoli|cauliflower/, 'broccoli'],
  [/carrot/, 'carrots'],
  [/onion|garlic|shallot/, 'onions'],
  [/spinach|kale|arugula|chard/, 'spinach'],
  [/lettuce|salad|greens|cabbage/, 'lettuce'],
];

const BY_TYPE: Record<FoodType, PhotoKey> = {
  Dairy: 'milk', Eggs: 'eggs', Produce: 'produce', Bread: 'bread', 'Meat & fish': 'raw-meat',
  Leftovers: 'stew', Canned: 'canned', 'Canned (acidic)': 'tomatoes', 'Dry goods': 'pasta', 'Frozen meals': 'frozen',
};

/** Picks a stock photo for a food: by words in its name first, then by its food type. */
export function photoKeyFor(name: string, foodType?: string): PhotoKey | null {
  const lower = name.toLowerCase();
  for (const [pattern, key] of BY_NAME) if (pattern.test(lower)) return key;
  return foodType && foodType in BY_TYPE ? BY_TYPE[foodType as FoodType] : null;
}
