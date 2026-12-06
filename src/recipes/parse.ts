export type RecipeIdea = { title: string; description: string; usedIngredients: string[]; missingIngredients: string[]; steps: string[] };

export function parseRecipes(content: string): RecipeIdea[] {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('The recipe response could not be read. Try again.');
  let parsed: unknown;
  try { parsed = JSON.parse(content.slice(start, end + 1)); }
  catch { throw new Error('The recipe response could not be read. Try again.'); }
  const raw = (parsed as { recipes?: unknown })?.recipes;
  if (!Array.isArray(raw)) throw new Error('The recipe response did not include recipes. Try again.');
  const recipes = raw.filter((item): item is RecipeIdea => item && typeof item.title === 'string' && typeof item.description === 'string' &&
    Array.isArray(item.usedIngredients) && item.usedIngredients.every((value: unknown) => typeof value === 'string') &&
    Array.isArray(item.missingIngredients) && item.missingIngredients.every((value: unknown) => typeof value === 'string') &&
    Array.isArray(item.steps) && item.steps.every((value: unknown) => typeof value === 'string'));
  if (!recipes.length) throw new Error('The recipe response did not include usable recipes. Try again.');
  return recipes.slice(0, 2);
}
