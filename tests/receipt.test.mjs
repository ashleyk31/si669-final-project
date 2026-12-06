import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseReceiptReply,
  pickPurchaseDate,
  buildReviewRows,
  buildReceiptRequestBody,
  SAMPLE_RECEIPT,
} from '../src/kitchen/receipt.ts';

test('parseReceiptReply reads fenced JSON', () => {
  const text = '```json\n{"purchasedOn":"2026-12-05","items":[{"name":"Bananas","quantity":"6"}]}\n```';
  assert.deepEqual(parseReceiptReply(text), {
    purchasedOn: '2026-12-05',
    items: [{ name: 'Bananas', quantity: '6' }],
  });
});

test('parseReceiptReply ignores prose and defaults quantity', () => {
  const r = parseReceiptReply('Here you go: {"purchasedOn":null,"items":[{"name":"Milk"}]} Enjoy');
  assert.deepEqual(r, { purchasedOn: null, items: [{ name: 'Milk', quantity: '1' }] });
});

test('parseReceiptReply dedupes names case-insensitively', () => {
  const r = parseReceiptReply('{"items":[{"name":"bananas","quantity":"3"},{"name":"Bananas","quantity":"6"}]}');
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].name, 'bananas');
});

test('parseReceiptReply truncates long names', () => {
  const r = parseReceiptReply(JSON.stringify({ items: [{ name: 'x'.repeat(60) }] }));
  assert.equal(r.items[0].name.length, 40);
});

test('parseReceiptReply returns null when nothing valid', () => {
  assert.equal(parseReceiptReply('sorry'), null);
  assert.equal(parseReceiptReply('{"items":[]}'), null);
  assert.equal(parseReceiptReply('{"items":[{"name":""}]}'), null);
});

test('pickPurchaseDate validates the candidate', () => {
  const today = new Date(2026, 11, 6);
  assert.equal(pickPurchaseDate('2026-12-05', today), '2026-12-05');
  assert.equal(pickPurchaseDate('2026-12-06', today), '2026-12-06');
  assert.equal(pickPurchaseDate('2026-12-09', today), '2026-12-06');
  assert.equal(pickPurchaseDate('2025-01-01', today), '2026-12-06');
  assert.equal(pickPurchaseDate('2026-10-07', today), '2026-10-07'); // exactly 60 days back
  assert.equal(pickPurchaseDate('2026-10-06', today), '2026-12-06'); // 61 days back
  assert.equal(pickPurchaseDate('2026-02-30', today), '2026-12-06');
  assert.equal(pickPurchaseDate('12/05/2026', today), '2026-12-06');
  assert.equal(pickPurchaseDate(null, today), '2026-12-06');
});

test('buildReviewRows maps lines through helpers', () => {
  const helpers = {
    guessFoodType: () => 'Dairy',
    defaultLocation: () => 'Fridge',
    emojiFor: () => '🥛',
  };
  const rows = buildReviewRows([{ name: 'Greek yogurt', quantity: '1 tub' }], helpers);
  assert.equal(rows.length, 1);
  const { key, ...rest } = rows[0];
  assert.equal(typeof key, 'string');
  assert.deepEqual(rest, {
    selected: true,
    name: 'Greek yogurt',
    quantity: '1 tub',
    foodType: 'Dairy',
    location: 'Fridge',
    emoji: '🥛',
  });
});

test('SAMPLE_RECEIPT has six items', () => {
  assert.equal(SAMPLE_RECEIPT.items.length, 6);
  assert.equal(SAMPLE_RECEIPT.store, 'Maple Street Grocer (sample)');
});

test('buildReceiptRequestBody embeds the image', () => {
  const body = buildReceiptRequestBody('data:image/jpeg;base64,AAA', 'm');
  assert.equal(body.model, 'm');
  assert.equal(body.temperature, 0);
  assert.equal(body.max_tokens, 800);
  const last = body.messages[body.messages.length - 1];
  assert.ok(last.content.some((p) => p.type === 'image_url' && p.image_url.url === 'data:image/jpeg;base64,AAA'));
});
