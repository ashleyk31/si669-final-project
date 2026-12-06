import type { StorageLocation } from './logic';
import type { FoodType } from './shelfLife';

export type ReceiptLine = { name: string; quantity: string };
export type ParsedReceipt = { purchasedOn: string | null; items: ReceiptLine[] };

export const SAMPLE_RECEIPT: { store: string; items: ReceiptLine[] } = {
  store: 'Maple Street Grocer (sample)',
  items: [
    { name: 'Greek yogurt', quantity: '1 tub' },
    { name: 'Bananas', quantity: '6' },
    { name: 'Chicken thighs', quantity: '1 lb' },
    { name: 'Flour tortillas', quantity: '1 pack' },
    { name: 'Baby carrots', quantity: '1 bag' },
    { name: 'Penne pasta', quantity: '1 box' },
  ],
};

const MAX_NAME_LENGTH = 40;

export function parseReceiptReply(text: string): ParsedReceipt | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  let data: unknown;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const obj = data as { purchasedOn?: unknown; items?: unknown };
  if (!Array.isArray(obj.items)) return null;

  const seen = new Set<string>();
  const items: ReceiptLine[] = [];
  for (const entry of obj.items) {
    if (typeof entry !== 'object' || entry === null) continue;
    const raw = entry as { name?: unknown; quantity?: unknown };
    if (typeof raw.name !== 'string') continue;
    const name = raw.name.trim().slice(0, MAX_NAME_LENGTH).trim();
    if (!name) continue;
    const dedupeKey = name.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    const q = typeof raw.quantity === 'string' ? raw.quantity.trim() : '';
    items.push({ name, quantity: q || '1' });
  }
  if (items.length === 0) return null;
  return { purchasedOn: typeof obj.purchasedOn === 'string' ? obj.purchasedOn : null, items };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function localISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function pickPurchaseDate(candidate: string | null, today: Date): string {
  const fallback = localISO(today);
  if (!candidate || !/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return fallback;
  const [y, m, d] = candidate.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (parsed.getFullYear() !== y || parsed.getMonth() !== m - 1 || parsed.getDate() !== d) {
    return fallback;
  }
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((todayStart.getTime() - parsed.getTime()) / 86400000);
  if (days < 0 || days > 60) return fallback;
  return candidate;
}

export type ReviewRow = {
  key: string;
  selected: boolean;
  name: string;
  quantity: string;
  foodType: FoodType;
  location: StorageLocation;
  emoji: string;
};

export function buildReviewRows(
  lines: ReceiptLine[],
  helpers: {
    guessFoodType(name: string): FoodType;
    defaultLocation(t: FoodType): StorageLocation;
    emojiFor(t: FoodType): string;
  },
): ReviewRow[] {
  return lines.map((line, i) => {
    const foodType = helpers.guessFoodType(line.name);
    return {
      key: `row-${i}`,
      selected: true,
      name: line.name,
      quantity: line.quantity,
      foodType,
      location: helpers.defaultLocation(foodType),
      emoji: helpers.emojiFor(foodType),
    };
  });
}

const SYSTEM_PROMPT =
  'You read grocery receipt photos. Return ONLY JSON in this shape: ' +
  '{"purchasedOn":"YYYY-MM-DD or null","items":[{"name":"...","quantity":"..."}]}. ' +
  'Include food and drink only. Skip bags, tax, totals, discounts, and deposits. ' +
  'Expand abbreviations to plain English names like "Greek yogurt".';

export function buildReceiptRequestBody(imageDataUri: string, model: string): object {
  return {
    model,
    temperature: 0,
    max_tokens: 800,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Read this grocery receipt.' },
          { type: 'image_url', image_url: { url: imageDataUri } },
        ],
      },
    ],
  };
}
