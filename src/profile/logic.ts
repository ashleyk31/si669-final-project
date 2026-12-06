export type Profile = { name: string; preferences: string; allergens: string[]; hideAllergens: boolean };

const FOOD_ALIASES: Record<string, string[]> = {
  milk: ['dairy', 'cheese', 'cheddar', 'yogurt', 'butter', 'cream', 'whey'],
  dairy: ['milk', 'cheese', 'cheddar', 'yogurt', 'butter', 'cream', 'whey'],
  wheat: ['bread', 'sourdough', 'flour', 'pasta', 'noodles'],
  egg: ['eggs', 'mayonnaise', 'mayo'],
  eggs: ['egg', 'mayonnaise', 'mayo'],
  soy: ['tofu', 'edamame', 'soy sauce'],
  sesame: ['tahini'],
  fish: ['tuna', 'salmon'],
  shellfish: ['shrimp', 'prawn', 'crab'],
  'tree nuts': ['almond', 'walnut', 'cashew', 'pecan'],
  peanuts: ['peanut', 'groundnut'],
};

export function parseAllergens(text: string): string[] {
  return [...new Set(text.split(',').map(value => value.trim().toLowerCase()).filter(Boolean))];
}

export function mentionsAllergen(text: string, allergens: string[]): boolean {
  const normalized = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  return allergens.some(allergen => [allergen, ...(FOOD_ALIASES[allergen.toLowerCase()] ?? [])]
    .some(term => normalized.includes(` ${term.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `)));
}
import type { Listing } from '../listings';


export function listingPassesAllergyFilter(listing: Listing, profile: Profile): boolean {
  if (!profile.hideAllergens || profile.allergens.length === 0) return true;
  // Older listings without allergen details are treated as unknown.
  if (!listing.allergens) return false;
  return !mentionsAllergen([listing.name, listing.notes, ...listing.allergens].join(' '), profile.allergens);
}
