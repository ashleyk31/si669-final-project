import type { CookEntry } from '../kitchen/logic';
import type { Profile } from '../profile';
import { mentionsAllergen } from '../profile/logic';
import { parseRecipes } from './parse';
import type { RecipeIdea } from './parse';
export type { RecipeIdea } from './parse';

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = process.env.EXPO_PUBLIC_OPENROUTER_MODEL || 'nvidia/nemotron-3-ultra-550b-a55b:free';

export async function generateRecipes(entries: CookEntry[], profile: Profile): Promise<RecipeIdea[]> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new Error('Add EXPO_PUBLIC_OPENROUTER_API_KEY to this app’s .env file, then restart Expo.');
  if (!entries.length) throw new Error('Add food to My Kitchen or browse nearby food first.');
  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1100,
        temperature: 0.5,
        messages: [
          { role: 'system', content: 'You are a practical home cook. Return ONLY a JSON object with a recipes array of 1 or 2 items. Each item must have title (string), description (string), usedIngredients (array of ingredient names), missingIngredients (array of ingredient names, no quantities), and steps (array of short strings). Use the supplied foods first. Mention no more than two missing ingredients per recipe. Do not suggest ingredients that appear in the user allergen list. Do not claim a meal is allergy safe.' },
          { role: 'user', content: JSON.stringify({ availableFoods: entries.map(entry => ({ name: entry.name, quantity: entry.quantity, source: entry.source })), preferences: profile.preferences, allergensToAvoid: profile.allergens }) },
        ],
      }),
    });
  } catch { throw new Error('Could not reach OpenRouter. Check your connection and try again.'); }
  if (!response.ok) {
    if (response.status === 401) throw new Error('OpenRouter rejected the API key in this app’s .env file.');
    if (response.status === 402 || response.status === 403) throw new Error('OpenRouter denied this request. Check your key limits and model access.');
    if (response.status === 429) throw new Error('OpenRouter is busy or rate limited. Try again shortly.');
    throw new Error(`OpenRouter returned an error (${response.status}). Try again.`);
  }
  let body: unknown;
  try { body = await response.json(); }
  catch { throw new Error('OpenRouter returned an unreadable response. Try again.'); }
  const content: unknown = (body as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
  const text = typeof content === 'string' ? content : Array.isArray(content) ? content.filter(part => part?.type === 'text').map(part => part.text).join(' ') : '';
  if (!text) throw new Error('OpenRouter returned an empty response. Try again.');
  const recipes = parseRecipes(text);
  if (profile.allergens.length && recipes.some(recipe => mentionsAllergen([
    recipe.title, recipe.description, ...recipe.usedIngredients, ...recipe.missingIngredients, ...recipe.steps,
  ].join(' '), profile.allergens))) {
    throw new Error('The suggested recipe mentioned one of your allergens. Generate again or review your profile.');
  }
  return recipes;
}
