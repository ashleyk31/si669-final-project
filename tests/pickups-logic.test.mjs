import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dropCompleted,
  MEETUP_POINTS,
  MEETUP_NOTE,
  CONFIRMED_TIME,
  INCOMING_TIMES,
  hashId,
  neighborFor,
  requesterFor,
  sendRequests,
  confirmOutgoing,
  completeOutgoing,
  cancelOutgoing,
  addIncoming,
  confirmIncoming,
  declineIncoming,
  completeIncoming,
  visiblePickups,
  parseStoredPickups,
  pointName,
} from '../src/pickups/logic.ts';

const empty = { outgoing: [], incoming: [] };
const today = new Date(2026, 11, 6, 15, 0, 0);
const mk = (id, expiresOn = '2026-12-20') => ({
  id,
  name: `Item ${id}`,
  quantity: '1',
  category: 'Produce',
  expiresOn,
  location: 'Ann Arbor',
  notes: '',
  createdAt: 1,
});

test('constants', () => {
  assert.equal(MEETUP_POINTS.length, 3);
  assert.equal(MEETUP_NOTE, 'Public, staffed, well lit');
  assert.equal(CONFIRMED_TIME, 'Tomorrow, 5:30 PM');
  assert.equal(INCOMING_TIMES.length, 3);
  assert.equal(pointName('maple'), 'Maple Library');
  assert.equal(pointName('union'), 'Campus Union');
});

test('neighborFor / requesterFor are deterministic and from lists', () => {
  assert.equal(neighborFor('abc'), neighborFor('abc'));
  assert.ok(['Maya', 'Jordan', 'Priya', 'Sam', 'Lena'].includes(neighborFor('xyz')));
  assert.equal(requesterFor('abc'), requesterFor('abc'));
  assert.ok(['Alex', 'Noah', 'Grace', 'Omar'].includes(requesterFor('xyz')));
  assert.equal(typeof hashId('a'), 'number');
  assert.equal(hashId('a'), hashId('a'));
});

test('sendRequests adds and replaces requested rows immutably', () => {
  const s1 = sendRequests(empty, ['a', 'b'], 'maple', 100);
  assert.equal(empty.outgoing.length, 0);
  assert.equal(s1.outgoing.length, 2);
  assert.equal(s1.outgoing[0].status, 'requested');
  assert.equal(s1.outgoing[0].neighbor, neighborFor('a'));
  assert.equal(s1.outgoing[0].requestedAt, 100);
  const s2 = sendRequests(s1, ['a'], 'union', 200);
  assert.equal(s2.outgoing.length, 2);
  const a = s2.outgoing.find((o) => o.listingId === 'a');
  assert.equal(a.pointId, 'union');
  assert.equal(a.requestedAt, 200);
});

test('confirmOutgoing only from requested', () => {
  const s1 = sendRequests(empty, ['a'], 'maple', 1);
  const s2 = confirmOutgoing(s1, 'a');
  assert.equal(s2.outgoing[0].status, 'confirmed');
  assert.equal(s2.outgoing[0].time, CONFIRMED_TIME);
  assert.equal(s1.outgoing[0].status, 'requested');
  assert.deepEqual(confirmOutgoing(s2, 'a'), s2);
  assert.deepEqual(confirmOutgoing(s1, 'zzz'), s1);
});

test('completeOutgoing only from confirmed; twice is unchanged', () => {
  const s1 = sendRequests(empty, ['a'], 'maple', 1);
  const r0 = completeOutgoing(s1, 'a');
  assert.equal(r0.changed, false);
  const s2 = confirmOutgoing(s1, 'a');
  const r1 = completeOutgoing(s2, 'a');
  assert.equal(r1.changed, true);
  assert.equal(r1.state.outgoing[0].status, 'completed');
  const r2 = completeOutgoing(r1.state, 'a');
  assert.equal(r2.changed, false);
});

test('cancelOutgoing removes unless completed', () => {
  const s1 = confirmOutgoing(sendRequests(empty, ['a', 'b'], 'maple', 1), 'a');
  const done = completeOutgoing(s1, 'a').state;
  assert.equal(cancelOutgoing(done, 'a').outgoing.length, 2);
  const c = cancelOutgoing(done, 'b');
  assert.equal(c.outgoing.length, 1);
  assert.equal(c.outgoing[0].listingId, 'a');
});

test('addIncoming creates pending row and avoids duplicates', () => {
  const l = mk('a');
  const s1 = addIncoming(empty, l, 'riverside', 'in1');
  assert.equal(s1.incoming.length, 1);
  assert.deepEqual(s1.incoming[0], {
    id: 'in1',
    listingId: 'a',
    listingName: 'Item a',
    neighbor: requesterFor('a'),
    pointId: 'riverside',
    status: 'pending',
  });
  const s2 = addIncoming(s1, l, 'maple', 'in2');
  assert.equal(s2.incoming.length, 1);
});

test('incoming status guards', () => {
  const s1 = addIncoming(empty, mk('a'), 'maple', 'in1');
  const s2 = confirmIncoming(s1, 'in1', INCOMING_TIMES[0]);
  assert.equal(s2.incoming[0].status, 'confirmed');
  assert.equal(s2.incoming[0].time, INCOMING_TIMES[0]);
  assert.deepEqual(confirmIncoming(s2, 'in1', INCOMING_TIMES[1]), s2);
  assert.equal(completeIncoming(s1, 'in1').changed, false);
  const c = completeIncoming(s2, 'in1');
  assert.equal(c.changed, true);
  assert.equal(c.state.incoming[0].status, 'completed');
  assert.equal(completeIncoming(c.state, 'in1').changed, false);
  const d = declineIncoming(s1, 'in1');
  assert.equal(d.incoming[0].status, 'declined');
  assert.deepEqual(declineIncoming(s2, 'in1'), s2);
  assert.deepEqual(declineIncoming(c.state, 'in1'), c.state);
});

test('visiblePickups drops missing/expired and splits by status', () => {
  const listings = [mk('a'), mk('b'), mk('c'), mk('old', '2026-12-05'), mk('t', '2026-12-06')];
  let s = sendRequests(empty, ['a', 'b', 'gone', 'old'], 'maple', 1);
  s = confirmOutgoing(s, 'b');
  const v = visiblePickups(listings, ['a', 'b', 'c', 'gone', 'old', 't'], s, today);
  assert.deepEqual(v.requested.map((r) => r.listing.id), ['a']);
  assert.deepEqual(v.confirmed.map((r) => r.listing.id), ['b']);
  assert.equal(v.confirmed[0].pickup.status, 'confirmed');
  assert.deepEqual(v.cart.map((l) => l.id), ['c', 't']);
});

test('dropCompleted removes only completed outgoing rows', () => {
  let s = sendRequests(empty, ['a', 'b'], 'maple', 1);
  s = completeOutgoing(confirmOutgoing(s, 'a'), 'a').state;
  assert.equal(s.outgoing.length, 2);
  assert.deepEqual(dropCompleted(s).outgoing.map((o) => o.listingId), ['b']);
  const d = dropCompleted(s);
  assert.equal(dropCompleted(d), d);
});

test('visiblePickups treats a completed row as absent so a listing can be re-picked', () => {
  const s0 = confirmOutgoing(sendRequests(empty, ['a'], 'maple', 1), 'a');
  const s = completeOutgoing(s0, 'a').state;
  const v = visiblePickups([mk('a')], ['a'], s, today);
  assert.deepEqual(v.cart.map((l) => l.id), ['a']);
  assert.equal(v.requested.length, 0);
  assert.equal(v.confirmed.length, 0);
});

test('parseStoredPickups handles null, garbage, and mixed rows', () => {
  assert.deepEqual(parseStoredPickups(null), empty);
  assert.deepEqual(parseStoredPickups('oops'), empty);
  assert.deepEqual(parseStoredPickups('[1]'), empty);
  const good = { listingId: 'a', status: 'requested', pointId: 'maple', neighbor: 'Maya', requestedAt: 5 };
  const goodIn = { id: 'i', listingId: 'a', listingName: 'A', neighbor: 'Alex', pointId: 'union', status: 'pending' };
  const raw = JSON.stringify({
    outgoing: [good, { listingId: 'b', status: 'weird', pointId: 'maple', neighbor: 'x', requestedAt: 1 }, null, { listingId: 3 }],
    incoming: [goodIn, { id: 'j', status: 'pending' }, 'x'],
  });
  const p = parseStoredPickups(raw);
  assert.deepEqual(p.outgoing, [good]);
  assert.deepEqual(p.incoming, [goodIn]);
});
