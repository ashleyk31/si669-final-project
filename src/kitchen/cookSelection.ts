import type { CookEntry, InventoryItem } from './logic';
import type { Listing } from '../listings';

export type IngredientOption = {
  id: string;
  source: 'mine' | 'neighbor';
  name: string;
  emoji: string;
  quantity: string;
  detail: string;
  selected: boolean;
  entry: CookEntry;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function daysLeft(iso: string, today: Date): number {
  const [y, m, d] = iso.split('-').map(Number);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((new Date(y, m - 1, d).getTime() - start.getTime()) / DAY_MS);
}

function useByText(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function buildIngredientOptions(input: {
  items: InventoryItem[];
  pickups: Listing[];
  focusIds: string[];
  isAllowed: (text: string, allergens?: string[]) => boolean;
  today?: Date;
}): { kitchen: IngredientOption[]; pickups: IngredientOption[] } {
  const today = input.today ?? new Date();

  const kitchen = input.items
    .map((item) => ({ item, days: daysLeft(item.expiresOn, today) }))
    .filter(({ item, days }) => days >= 0 && input.isAllowed(item.name))
    .sort((a, b) => a.days - b.days)
    .map(({ item, days }): IngredientOption => {
      const selected = input.focusIds.includes(item.id);
      return {
        id: item.id,
        source: 'mine',
        name: item.name,
        emoji: item.emoji,
        quantity: item.quantity,
        detail: useByText(days),
        selected,
        entry: { name: item.name, quantity: item.quantity, source: 'mine', focus: selected },
      };
    });

  const pickups = input.pickups
    .filter((l) => daysLeft(l.expiresOn, today) >= 0 && input.isAllowed(l.name, l.allergens))
    .map((l): IngredientOption => ({
      id: l.id,
      source: 'neighbor',
      name: l.name,
      emoji: l.emoji ?? '🥘',
      quantity: l.quantity,
      detail: `Pickup · ${l.location}`,
      selected: true,
      entry: {
        name: l.name,
        quantity: l.quantity,
        source: 'neighbor',
        pickupArea: l.location,
        focus: false,
        allergens: l.allergens,
      },
    }));

  return { kitchen, pickups };
}

export function selectedEntries(options: IngredientOption[]): CookEntry[] {
  return options.filter((o) => o.selected).map((o) => o.entry);
}
