import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, daysUntil, isValidISODate, isFuture, urgencyOf, freshness,
  needsYouSoon, groupByUrgency, buildCookList, parseStoredInventory, expiryText, durationText, estimateUseBy,
} from '../src/kitchen/logic.ts';

const today = new Date(2026, 11, 2);

function item(overrides = {}) {
  return {
    id: 'i1', name: 'Spinach', emoji: '🥬', quantity: '1 bag', location: 'Fridge', foodType: 'Produce',
    purchasedOn: '2026-11-28', expiresOn: '2026-12-03', ...overrides,
  };
}

function listing(overrides = {}) {
  return {
    id: 'l1', name: 'Tomatoes', quantity: '2 lbs', category: 'Groceries', expiresOn: '2026-12-05',
    location: 'Kerrytown', notes: '', createdAt: 1, ...overrides,
  };
}

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
});

test('daysUntil counts calendar days from today', () => {
  assert.equal(daysUntil('2026-12-03', today), 1);
  assert.equal(daysUntil('2026-12-01', today), -1);
});

test('isValidISODate rejects impossible and badly formatted dates', () => {
  assert.equal(isValidISODate('2026-02-30'), false);
  assert.equal(isValidISODate('12/02/2026'), false);
  assert.equal(isValidISODate('2026-12-02'), true);
});

test('isFuture is true only after today', () => {
  assert.equal(isFuture('2026-12-03', today), true);
  assert.equal(isFuture('2026-12-02', today), false);
});

test('urgencyOf buckets by days left', () => {
  assert.equal(urgencyOf(item({ expiresOn: '2026-12-01' }), today), 'expired');
  assert.equal(urgencyOf(item({ expiresOn: '2026-12-03' }), today), 'soon');
  assert.equal(urgencyOf(item({ expiresOn: '2026-12-09' }), today), 'week');
  assert.equal(urgencyOf(item({ expiresOn: '2026-12-10' }), today), 'later');
});

test('freshness is days left over total shelf life, clamped', () => {
  assert.equal(freshness(item({ purchasedOn: '2026-11-25', expiresOn: '2026-12-09' }), today), 0.5);
  assert.equal(freshness(item({ purchasedOn: '2026-11-20', expiresOn: '2026-12-01' }), today), 0);
  assert.equal(freshness(item({ purchasedOn: '2026-12-02', expiresOn: '2026-12-02' }), today), 0);
});

test('needsYouSoon keeps items 0-3 days out, soonest first', () => {
  const result = needsYouSoon([
    item({ id: 'a', expiresOn: '2026-12-05' }),
    item({ id: 'b', expiresOn: '2026-12-02' }),
    item({ id: 'c', expiresOn: '2026-12-06' }),
    item({ id: 'd', expiresOn: '2026-12-01' }),
  ], today);
  assert.deepEqual(result.map(i => i.id), ['b', 'a']);
});

test('groupByUrgency sorts each group soonest first', () => {
  const groups = groupByUrgency([
    item({ id: 'a', expiresOn: '2026-12-08' }),
    item({ id: 'b', expiresOn: '2026-12-04' }),
    item({ id: 'c', expiresOn: '2026-12-02' }),
  ], today);
  assert.deepEqual(groups.week.map(i => i.id), ['b', 'a']);
  assert.deepEqual(groups.soon.map(i => i.id), ['c']);
  assert.deepEqual(groups.later, []);
});

test('buildCookList excludes my own shared listings', () => {
  const entries = buildCookList(
    [item({ id: 'mine-1', name: 'Spinach' }), item({ id: 'mine-2', name: 'Old milk', expiresOn: '2026-11-30' }), item({ id: 'mine-3', name: 'Eggs', quantity: '6' , expiresOn: '2026-12-20' })],
    [listing(), listing({ id: 'b', name: 'My spinach', fromInventoryId: 'mine-1' }), listing({ id: 'c', name: 'Stale bread', expiresOn: '2026-11-30' })],
    ['mine-1'],
    today,
  );
  assert.deepEqual(entries, [
    { name: 'Spinach', quantity: '1 bag', source: 'mine', focus: true },
    { name: 'Eggs', quantity: '6', source: 'mine', focus: false },
    { name: 'Tomatoes', quantity: '2 lbs', source: 'neighbor', pickupArea: 'Kerrytown', focus: false },
  ]);
});

test('parseStoredInventory rejects bad data', () => {
  assert.equal(parseStoredInventory(null), null);
  assert.equal(parseStoredInventory('not json'), null);
  assert.equal(parseStoredInventory('{}'), null);
  const parsed = parseStoredInventory(JSON.stringify([item(), { id: 1 }, item({ id: 'g', location: 'Garage' })]));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, 'i1');
});

test('expiryText reads naturally for short and long times', () => {
  assert.equal(expiryText('2026-12-01', today), 'Expired');
  assert.equal(expiryText('2026-12-02', today), 'Today');
  assert.equal(expiryText('2026-12-03', today), 'Tomorrow');
  assert.equal(expiryText('2026-12-14', today), 'In 12 days');
  assert.equal(expiryText('2027-03-02', today), 'In 3 months');
  assert.equal(expiryText('2028-11-01', today), 'In 2 years');
});

test('durationText turns a shelf life into words', () => {
  assert.equal(durationText(1), '1 day');
  assert.equal(durationText(7), '7 days');
  assert.equal(durationText(90), '3 months');
  assert.equal(durationText(365), '1 year');
  assert.equal(durationText(730), '2 years');
});

test('parseStoredInventory drops items with bad dates or missing fields', () => {
  const parsed = parseStoredInventory(JSON.stringify([
    item(),
    item({ id: 'bad-date', expiresOn: '12/05/2026' }),
    item({ id: 'empty-date', purchasedOn: '' }),
    item({ id: 'no-qty', quantity: undefined }),
    item({ id: 'no-emoji', emoji: 5 }),
  ]));
  assert.deepEqual(parsed.map(i => i.id), ['i1']);
});

test('parseStoredInventory falls back (null) when nothing in a non-empty list is valid', () => {
  assert.equal(parseStoredInventory(JSON.stringify([{ id: 'x', title: 'old shape' }])), null);
  assert.deepEqual(parseStoredInventory('[]'), []);
});

test('estimateUseBy distinguishes estimate, bad purchase date and no estimate', () => {
  assert.deepEqual(estimateUseBy('2026-12-02', 7), { kind: 'estimate', date: '2026-12-09' });
  assert.deepEqual(estimateUseBy('2026-12-0', 7), { kind: 'needsPurchaseDate' });
  assert.deepEqual(estimateUseBy('2026-12-02', null), { kind: 'noEstimate' });
});
