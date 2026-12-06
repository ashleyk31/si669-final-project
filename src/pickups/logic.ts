import type { Listing } from '../listings';

export type MeetupPointId = 'maple' | 'riverside' | 'union';

export const MEETUP_POINTS: readonly { id: MeetupPointId; name: string; spot: string }[] = [
  { id: 'maple', name: 'Maple Library', spot: 'Front entrance' },
  { id: 'riverside', name: 'Riverside Market', spot: 'Info desk' },
  { id: 'union', name: 'Campus Union', spot: 'Main lobby' },
];

export const MEETUP_NOTE = 'Public, staffed, well lit';
export const CONFIRMED_TIME = 'Tomorrow, 5:30 PM';
export const INCOMING_TIMES = ['Today, 6:00 PM', 'Tomorrow, 12:30 PM', 'Tomorrow, 5:30 PM'] as const;

export type Outgoing = {
  listingId: string;
  status: 'requested' | 'confirmed' | 'completed';
  pointId: MeetupPointId;
  neighbor: string;
  time?: string;
  requestedAt: number;
};

export type Incoming = {
  id: string;
  listingId: string;
  listingName: string;
  neighbor: string;
  pointId: MeetupPointId;
  status: 'pending' | 'confirmed' | 'declined' | 'completed';
  time?: string;
};

export type PickupsState = { outgoing: Outgoing[]; incoming: Incoming[] };

const NEIGHBORS = ['Maya', 'Jordan', 'Priya', 'Sam', 'Lena'];
const REQUESTERS = ['Alex', 'Noah', 'Grace', 'Omar'];

export function hashId(id: string): number {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i) * (i + 1);
  return sum;
}

export function neighborFor(listingId: string): string {
  return NEIGHBORS[hashId(listingId) % NEIGHBORS.length];
}

export function requesterFor(listingId: string): string {
  return REQUESTERS[hashId(listingId) % REQUESTERS.length];
}

export function pointName(id: MeetupPointId): string {
  return MEETUP_POINTS.find((p) => p.id === id)?.name ?? id;
}

export function sendRequests(
  state: PickupsState,
  listingIds: string[],
  pointId: MeetupPointId,
  now: number,
): PickupsState {
  const added: Outgoing[] = listingIds.map((listingId) => ({
    listingId,
    status: 'requested',
    pointId,
    neighbor: neighborFor(listingId),
    requestedAt: now,
  }));
  const kept = state.outgoing.filter((o) => !listingIds.includes(o.listingId));
  return { ...state, outgoing: [...kept, ...added] };
}

export function confirmOutgoing(state: PickupsState, listingId: string): PickupsState {
  return {
    ...state,
    outgoing: state.outgoing.map((o) =>
      o.listingId === listingId && o.status === 'requested'
        ? { ...o, status: 'confirmed', time: CONFIRMED_TIME }
        : o,
    ),
  };
}

export function completeOutgoing(
  state: PickupsState,
  listingId: string,
): { state: PickupsState; changed: boolean } {
  let changed = false;
  const outgoing = state.outgoing.map((o) => {
    if (o.listingId === listingId && o.status === 'confirmed') {
      changed = true;
      return { ...o, status: 'completed' as const };
    }
    return o;
  });
  return { state: changed ? { ...state, outgoing } : state, changed };
}

export function cancelOutgoing(state: PickupsState, listingId: string): PickupsState {
  return {
    ...state,
    outgoing: state.outgoing.filter((o) => !(o.listingId === listingId && o.status !== 'completed')),
  };
}

export function addIncoming(
  state: PickupsState,
  listing: Listing,
  pointId: MeetupPointId,
  id: string,
): PickupsState {
  if (state.incoming.some((i) => i.listingId === listing.id)) return state;
  const row: Incoming = {
    id,
    listingId: listing.id,
    listingName: listing.name,
    neighbor: requesterFor(listing.id),
    pointId,
    status: 'pending',
  };
  return { ...state, incoming: [...state.incoming, row] };
}

export function confirmIncoming(state: PickupsState, id: string, time: string): PickupsState {
  return {
    ...state,
    incoming: state.incoming.map((i) =>
      i.id === id && i.status === 'pending' ? { ...i, status: 'confirmed', time } : i,
    ),
  };
}

export function declineIncoming(state: PickupsState, id: string): PickupsState {
  return {
    ...state,
    incoming: state.incoming.map((i) =>
      i.id === id && i.status === 'pending' ? { ...i, status: 'declined' } : i,
    ),
  };
}

export function completeIncoming(
  state: PickupsState,
  id: string,
): { state: PickupsState; changed: boolean } {
  let changed = false;
  const incoming = state.incoming.map((i) => {
    if (i.id === id && i.status === 'confirmed') {
      changed = true;
      return { ...i, status: 'completed' as const };
    }
    return i;
  });
  return { state: changed ? { ...state, incoming } : state, changed };
}

/** Removes finished outgoing rows so the listing can be picked up again. */
export function dropCompleted(state: PickupsState): PickupsState {
  if (!state.outgoing.some((o) => o.status === 'completed')) return state;
  return { ...state, outgoing: state.outgoing.filter((o) => o.status !== 'completed') };
}

function isExpired(expiresOn: string, today: Date): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expiresOn);
  if (!m) return false;
  const use = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return use.getTime() < midnight.getTime();
}

export function visiblePickups(
  listings: Listing[],
  pickedIds: string[],
  state: PickupsState,
  today: Date = new Date(),
): {
  cart: Listing[];
  requested: { listing: Listing; pickup: Outgoing }[];
  confirmed: { listing: Listing; pickup: Outgoing }[];
} {
  const cart: Listing[] = [];
  const requested: { listing: Listing; pickup: Outgoing }[] = [];
  const confirmed: { listing: Listing; pickup: Outgoing }[] = [];
  for (const id of pickedIds) {
    const listing = listings.find((l) => l.id === id);
    if (!listing || isExpired(listing.expiresOn, today)) continue;
    const pickup = state.outgoing.find((o) => o.listingId === id);
    if (!pickup || pickup.status === 'completed') cart.push(listing);
    else if (pickup.status === 'requested') requested.push({ listing, pickup });
    else if (pickup.status === 'confirmed') confirmed.push({ listing, pickup });
  }
  return { cart, requested, confirmed };
}

const isPoint = (v: unknown): v is MeetupPointId =>
  MEETUP_POINTS.some((p) => p.id === v);
const isStr = (v: unknown): v is string => typeof v === 'string';

function parseOutgoing(v: unknown): Outgoing | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (
    !isStr(o.listingId) ||
    !(o.status === 'requested' || o.status === 'confirmed' || o.status === 'completed') ||
    !isPoint(o.pointId) ||
    !isStr(o.neighbor) ||
    typeof o.requestedAt !== 'number'
  ) {
    return null;
  }
  const row: Outgoing = {
    listingId: o.listingId,
    status: o.status,
    pointId: o.pointId,
    neighbor: o.neighbor,
    requestedAt: o.requestedAt,
  };
  if (isStr(o.time)) row.time = o.time;
  return row;
}

function parseIncoming(v: unknown): Incoming | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (
    !isStr(o.id) ||
    !isStr(o.listingId) ||
    !isStr(o.listingName) ||
    !isStr(o.neighbor) ||
    !isPoint(o.pointId) ||
    !(
      o.status === 'pending' ||
      o.status === 'confirmed' ||
      o.status === 'declined' ||
      o.status === 'completed'
    )
  ) {
    return null;
  }
  const row: Incoming = {
    id: o.id,
    listingId: o.listingId,
    listingName: o.listingName,
    neighbor: o.neighbor,
    pointId: o.pointId,
    status: o.status,
  };
  if (isStr(o.time)) row.time = o.time;
  return row;
}

export function parseStoredPickups(raw: string | null): PickupsState {
  const empty: PickupsState = { outgoing: [], incoming: [] };
  if (!raw) return empty;
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== 'object') return empty;
    const d = data as Record<string, unknown>;
    const out = Array.isArray(d.outgoing) ? d.outgoing : [];
    const inc = Array.isArray(d.incoming) ? d.incoming : [];
    return {
      outgoing: out.map(parseOutgoing).filter((r): r is Outgoing => r !== null),
      incoming: inc.map(parseIncoming).filter((r): r is Incoming => r !== null),
    };
  } catch {
    return empty;
  }
}
