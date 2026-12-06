import { buildReceiptRequestBody, parseReceiptReply } from './receipt';
import type { ParsedReceipt } from './receipt';

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = process.env.EXPO_PUBLIC_OPENROUTER_VISION_MODEL || 'google/gemma-4-31b-it:free';
const TIMEOUT_MS = 45000;

const NETWORK_ERROR = 'Could not reach OpenRouter. Check your connection or try the sample receipt.';
const NO_ITEMS_ERROR = 'No food items found on that receipt. Try a clearer photo or the sample receipt.';

export async function readReceipt(imageDataUri: string): Promise<ParsedReceipt> {
  const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY?.trim();
  if (!apiKey) throw new Error('Receipt reading needs an OpenRouter key in .env. Try the sample receipt instead.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(API_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(buildReceiptRequestBody(imageDataUri, MODEL)),
        signal: controller.signal,
      });
    } catch { throw new Error(NETWORK_ERROR); }
    if (!response.ok) {
      if (response.status === 401) throw new Error('OpenRouter rejected the API key in .env.');
      if (response.status === 429) throw new Error('OpenRouter is busy right now. Try again shortly or use the sample receipt.');
      throw new Error(`OpenRouter returned an error (${response.status}). Try again or use the sample receipt.`);
    }
    let body: unknown;
    try { body = await response.json(); }
    catch { throw new Error(NETWORK_ERROR); }
    const content: unknown = (body as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
    const text = typeof content === 'string'
      ? content
      : Array.isArray(content) ? content.filter(part => part?.type === 'text').map(part => part.text).join(' ') : '';
    const parsed = text ? parseReceiptReply(text) : null;
    if (!parsed) throw new Error(NO_ITEMS_ERROR);
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}
