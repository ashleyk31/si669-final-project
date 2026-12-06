import type { Listing } from '../listings';

function words(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(word => word.length > 2 && !['fresh', 'extra', 'small', 'large'].includes(word)).map(word =>
    word.endsWith('ies') ? `${word.slice(0, -3)}y` : word.endsWith('oes') ? word.slice(0, -2) : word.endsWith('s') ? word.slice(0, -1) : word);
}

export function matchesIngredient(listing: Listing, ingredient: string): boolean {
  const needed = words(ingredient);
  const offered = words(listing.name);
  return needed.length > 0 && needed.every(word => offered.includes(word));
}
