// Pick-list options for the profile form. Pure: no runtime imports, so `node --test` can load it.

export type Option = { value: string; label: string };

/** The nine major US food allergens. Values match the alias table in ./logic so filtering keeps working. */
export const ALLERGEN_OPTIONS: readonly Option[] = [
  { value: 'milk', label: 'Milk' },
  { value: 'egg', label: 'Egg' },
  { value: 'peanuts', label: 'Peanuts' },
  { value: 'tree nuts', label: 'Tree nuts' },
  { value: 'wheat', label: 'Wheat' },
  { value: 'soy', label: 'Soy' },
  { value: 'fish', label: 'Fish' },
  { value: 'shellfish', label: 'Shellfish' },
  { value: 'sesame', label: 'Sesame' },
];

export const PREFERENCE_OPTIONS: readonly Option[] = [
  'Vegetarian', 'Vegan', 'Pescatarian', 'Halal', 'Kosher', 'Gluten-free', 'Dairy-free', 'Low-carb', 'Quick meals', 'Spicy', 'Kid-friendly',
].map(value => ({ value, label: value }));

export function toggleOption(selected: string[], value: string): string[] {
  return selected.includes(value) ? selected.filter(entry => entry !== value) : [...selected, value];
}

/** Splits saved values into known options (in their canonical spelling) and leftover free text. */
export function splitOptions(values: string[], known: readonly string[]): { selected: string[]; other: string } {
  const selected: string[] = [];
  const other: string[] = [];
  for (const raw of values) {
    const value = raw.trim();
    if (!value) continue;
    const match = known.find(option => option.toLowerCase() === value.toLowerCase());
    if (match) { if (!selected.includes(match)) selected.push(match); }
    else other.push(value);
  }
  return { selected, other: other.join(', ') };
}

/** Selected options followed by comma-separated free text, without blanks or case-insensitive duplicates. */
export function joinOptions(selected: string[], other: string): string[] {
  const result: string[] = [];
  for (const value of [...selected, ...other.split(',')].map(entry => entry.trim()).filter(Boolean)) {
    if (!result.some(entry => entry.toLowerCase() === value.toLowerCase())) result.push(value);
  }
  return result;
}
