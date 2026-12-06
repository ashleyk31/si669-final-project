// Pure kitchen logic. Keep this file free of runtime imports so `node --test` can load it.
import type { Listing } from '../listings';

export type StorageLocation = 'Fridge' | 'Freezer' | 'Pantry';
export const LOCATIONS: readonly StorageLocation[] = ['Fridge', 'Freezer', 'Pantry'];

export type InventoryItem = {
  id: string;
  name: string;
  emoji: string;
  quantity: string;
  location: StorageLocation;
  foodType: string;
  purchasedOn: string;
  expiresOn: string;
  barcode?: string;
  sharedListingId?: string;
};

export type Urgency = 'expired' | 'soon' | 'week' | 'later';

export type CookEntry = {
  name: string;
  quantity: string;
  source: 'mine' | 'neighbor';
  pickupArea?: string;
  focus: boolean;
  allergens?: string[];
};

const DAY_MS = 86400000;

function parseISO(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function daysUntil(iso: string, today: Date = new Date()): number {
  return Math.round((parseISO(iso).getTime() - startOfDay(today).getTime()) / DAY_MS);
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function isFuture(iso: string, today: Date = new Date()): boolean {
  return daysUntil(iso, today) > 0;
}

/** "Today", "In 5 days", "In 3 months", "In 2 years" — long shelf lives read better in months or years. */
export function expiryText(iso: string, today: Date = new Date()): string {
  const days = daysUntil(iso, today);
  if (days < 0) return 'Expired';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${durationText(days)}`;
}

/** 7 → "7 days", 90 → "3 months", 730 → "2 years". */
export function durationText(days: number): string {
  const plural = (n: number, unit: string) => `${n} ${n === 1 ? unit : `${unit}s`}`;
  if (days <= 60) return plural(days, 'day');
  if (days < 365) return plural(Math.round(days / 30), 'month');
  return plural(Math.round(days / 365), 'year');
}

export function urgencyOf(item: InventoryItem, today: Date = new Date()): Urgency {
  const days = daysUntil(item.expiresOn, today);
  if (days < 0) return 'expired';
  if (days <= 1) return 'soon';
  if (days <= 7) return 'week';
  return 'later';
}

export function freshness(item: InventoryItem, today: Date = new Date()): number {
  const total = Math.round((parseISO(item.expiresOn).getTime() - parseISO(item.purchasedOn).getTime()) / DAY_MS);
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, daysUntil(item.expiresOn, today) / total));
}

function bySoonest(a: InventoryItem, b: InventoryItem): number {
  return a.expiresOn.localeCompare(b.expiresOn);
}

export function needsYouSoon(items: InventoryItem[], today: Date = new Date()): InventoryItem[] {
  return items.filter(item => {
    const days = daysUntil(item.expiresOn, today);
    return days >= 0 && days <= 3;
  }).sort(bySoonest);
}

export function groupByUrgency(items: InventoryItem[], today: Date = new Date()): Record<Urgency, InventoryItem[]> {
  const groups: Record<Urgency, InventoryItem[]> = { expired: [], soon: [], week: [], later: [] };
  for (const item of items) groups[urgencyOf(item, today)].push(item);
  for (const key of Object.keys(groups) as Urgency[]) groups[key].sort(bySoonest);
  return groups;
}

export function buildCookList(items: InventoryItem[], listings: Listing[], focusIds: string[], today: Date = new Date()): CookEntry[] {
  const mine: CookEntry[] = items
    .filter(item => daysUntil(item.expiresOn, today) >= 0)
    .map(item => ({ name: item.name, quantity: item.quantity, source: 'mine' as const, focus: focusIds.includes(item.id) }))
    .sort((a, b) => Number(b.focus) - Number(a.focus));
  const neighbors: CookEntry[] = listings
    .filter(listing => !listing.fromInventoryId && daysUntil(listing.expiresOn, today) >= 0)
    .map(listing => ({ name: listing.name, quantity: listing.quantity, source: 'neighbor' as const, pickupArea: listing.location, focus: false, ...(listing.allergens ? { allergens: listing.allergens } : {}) }));
  return [...mine, ...neighbors];
}

export function parseStoredInventory(raw: string | null): InventoryItem[] | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const valid = parsed.filter((entry): entry is InventoryItem =>
    typeof entry === 'object' && entry !== null &&
    typeof entry.id === 'string' && typeof entry.name === 'string' &&
    typeof entry.quantity === 'string' && typeof entry.emoji === 'string' &&
    typeof entry.expiresOn === 'string' && isValidISODate(entry.expiresOn) &&
    typeof entry.purchasedOn === 'string' && isValidISODate(entry.purchasedOn) &&
    LOCATIONS.includes(entry.location));
  // Saved data from an older shape where nothing survives: fall back to the demo kitchen.
  return parsed.length > 0 && valid.length === 0 ? null : valid;
}

export type UseByEstimate = { kind: 'estimate'; date: string } | { kind: 'needsPurchaseDate' } | { kind: 'noEstimate' };

/** Use-by estimate for the Add sheet. `shelfLifeDays` is null when the food type has no value for that location. */
export function estimateUseBy(purchasedOn: string, shelfLifeDays: number | null): UseByEstimate {
  if (shelfLifeDays === null) return { kind: 'noEstimate' };
  if (!isValidISODate(purchasedOn.trim())) return { kind: 'needsPurchaseDate' };
  return { kind: 'estimate', date: addDays(purchasedOn.trim(), shelfLifeDays) };
}
