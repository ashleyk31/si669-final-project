import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { defaultLocation, FOOD_EMOJI, guessFoodType } from '../kitchen/shelfLife';
import { toISODate } from '../kitchen/logic';
import { useInventory } from '../kitchen/store';
import { useListings } from '../listings';
import {
  addIncoming,
  cancelOutgoing,
  completeIncoming as completeIncomingLogic,
  completeOutgoing as completeOutgoingLogic,
  CONFIRMED_TIME,
  confirmIncoming as confirmIncomingLogic,
  confirmOutgoing,
  declineIncoming as declineIncomingLogic,
  dropCompleted,
  hashId,
  MEETUP_POINTS,
  MeetupPointId,
  parseStoredPickups,
  PickupsState,
  pointName,
  requesterFor,
  sendRequests,
} from './logic';

const STORAGE_KEY = 'pantryshare.pickups.v1';
const CONFIRM_DELAY_MS = 4000;
const INCOMING_DELAY_MS = 6000;

type Banner = { text: string };

type PickupsContextValue = {
  state: PickupsState;
  ready: boolean;
  banner: Banner | null;
  dismissBanner: () => void;
  sendRequest: (listingIds: string[], pointId: MeetupPointId) => Promise<boolean>;
  cancel: (listingId: string) => Promise<boolean>;
  completeOutgoing: (listingId: string) => Promise<boolean>;
  confirmIncoming: (id: string, time: string) => Promise<boolean>;
  declineIncoming: (id: string) => Promise<boolean>;
  completeIncoming: (id: string) => Promise<boolean>;
};

const PickupsContext = createContext<PickupsContextValue | null>(null);

const EMPTY: PickupsState = { outgoing: [], incoming: [] };

export function PickupsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PickupsState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const listingsApi = useListings();
  const inventory = useInventory();

  // Latest values for timer callbacks and async actions.
  const stateRef = useRef<PickupsState>(EMPTY);
  const apiRef = useRef({ listingsApi, inventory });
  apiRef.current = { listingsApi, inventory };
  const mountTime = useRef(Date.now());
  const outgoingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const incomingTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const unmounted = useRef(false);

  function commit(next: PickupsState) {
    stateRef.current = next;
    setState(next);
  }

  async function persist(): Promise<boolean> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      return true;
    } catch {
      return false;
    }
  }

  /** Applies a transition to the latest state, then saves the latest state. */
  function apply(fn: (s: PickupsState) => PickupsState): Promise<boolean> {
    commit(fn(stateRef.current));
    return persist();
  }

  function scheduleConfirm(listingId: string, delay: number) {
    const existing = outgoingTimers.current.get(listingId);
    if (existing) clearTimeout(existing);
    const timer = setTimeout(() => {
      outgoingTimers.current.delete(listingId);
      if (unmounted.current) return;
      const row = stateRef.current.outgoing.find((o) => o.listingId === listingId);
      if (!row || row.status !== 'requested') return;
      void apply((s) => confirmOutgoing(s, listingId));
      setBanner({ text: `${row.neighbor} confirmed: ${CONFIRMED_TIME} at ${pointName(row.pointId)}` });
    }, delay);
    outgoingTimers.current.set(listingId, timer);
  }

  function scheduleIncoming(listingId: string) {
    if (incomingTimers.current.has(listingId)) return;
    const timer = setTimeout(() => {
      if (unmounted.current) return;
      const listing = apiRef.current.listingsApi.listings.find((l) => l.id === listingId);
      if (!listing) return;
      const point = MEETUP_POINTS[hashId(listingId) % MEETUP_POINTS.length];
      const id = `in-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const next = addIncoming(stateRef.current, listing, point.id, id);
      if (next === stateRef.current) return;
      commit(next);
      void persist();
      setBanner({ text: `${requesterFor(listingId)} wants your ${listing.name} — meet at ${point.name}` });
    }, INCOMING_DELAY_MS);
    incomingTimers.current.set(listingId, timer);
  }

  // Load saved pickups, then re-arm timers for requests still waiting.
  useEffect(() => {
    unmounted.current = false;
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        const stored = dropCompleted(parseStoredPickups(raw));
        commit(stored);
        const now = Date.now();
        for (const row of stored.outgoing) {
          if (row.status === 'requested') {
            scheduleConfirm(row.listingId, Math.max(0, CONFIRM_DELAY_MS - (now - row.requestedAt)));
          }
        }
      })
      .catch(() => {})
      .finally(() => { if (mounted) setReady(true); });
    const outTimers = outgoingTimers.current;
    const inTimers = incomingTimers.current;
    return () => {
      mounted = false;
      unmounted.current = true;
      outTimers.forEach((t) => clearTimeout(t));
      inTimers.forEach((t) => clearTimeout(t));
      outTimers.clear();
      inTimers.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simulate neighbors asking for listings posted during this session.
  useEffect(() => {
    if (!ready) return;
    for (const listing of listingsApi.listings) {
      if (listing.sample || listing.createdAt < mountTime.current) continue;
      if (stateRef.current.incoming.some((i) => i.listingId === listing.id)) continue;
      scheduleIncoming(listing.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, listingsApi.listings]);

  // Unpicking from Nearby/Recipes bypasses cancel(); clean up stale requests here.
  useEffect(() => {
    if (!ready || !listingsApi.ready) return;
    const stale = stateRef.current.outgoing.filter(
      (o) => (o.status === 'requested' || o.status === 'confirmed') && !listingsApi.pickedIds.includes(o.listingId),
    );
    if (stale.length === 0) return;
    for (const row of stale) {
      const timer = outgoingTimers.current.get(row.listingId);
      if (timer) {
        clearTimeout(timer);
        outgoingTimers.current.delete(row.listingId);
      }
    }
    void apply((s) => stale.reduce((acc, row) => cancelOutgoing(acc, row.listingId), s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, listingsApi.ready, listingsApi.pickedIds, state.outgoing]);

  async function sendRequest(listingIds: string[], pointId: MeetupPointId) {
    if (listingIds.length === 0) return false;
    const ok = await apply((s) => sendRequests(s, listingIds, pointId, Date.now()));
    for (const id of listingIds) scheduleConfirm(id, CONFIRM_DELAY_MS);
    return ok;
  }

  async function cancel(listingId: string) {
    const timer = outgoingTimers.current.get(listingId);
    if (timer) {
      clearTimeout(timer);
      outgoingTimers.current.delete(listingId);
    }
    const saved = await apply((s) => cancelOutgoing(s, listingId));
    const { listingsApi: l } = apiRef.current;
    const unpicked = l.pickedIds.includes(listingId) ? await l.togglePick(listingId) : true;
    return saved && unpicked;
  }

  async function completeOutgoing(listingId: string) {
    const { state: next, changed } = completeOutgoingLogic(stateRef.current, listingId);
    if (!changed) return false;
    const { listingsApi: l, inventory: inv } = apiRef.current;
    const listing = l.listings.find((x) => x.id === listingId);
    commit(next);
    const saved = await persist();
    if (!listing) {
      await apply(dropCompleted);
      return saved;
    }
    const type = guessFoodType(listing.name);
    const added = await inv.addItem({
      name: listing.name,
      emoji: listing.emoji ?? FOOD_EMOJI[type],
      quantity: listing.quantity,
      foodType: type,
      location: defaultLocation(type),
      purchasedOn: toISODate(new Date()),
      expiresOn: listing.expiresOn,
    });
    const unpicked = l.pickedIds.includes(listingId) ? await l.togglePick(listingId) : true;
    if (added !== false && unpicked) await apply(dropCompleted);
    return saved && added !== false && unpicked;
  }

  function confirmIncoming(id: string, time: string) {
    return apply((s) => confirmIncomingLogic(s, id, time));
  }

  function declineIncoming(id: string) {
    return apply((s) => declineIncomingLogic(s, id));
  }

  async function completeIncoming(id: string) {
    const { state: next, changed } = completeIncomingLogic(stateRef.current, id);
    if (!changed) return false;
    const row = next.incoming.find((i) => i.id === id);
    const given = row
      ? apiRef.current.listingsApi.listings.find((l) => l.id === row.listingId)?.fromInventoryId
      : undefined;
    commit(next);
    const saved = await persist();
    if (given) await apiRef.current.inventory.removeItem(given);
    const removed = row ? await apiRef.current.listingsApi.removeListing(row.listingId) : true;
    return saved && removed;
  }

  const value: PickupsContextValue = {
    state,
    ready,
    banner,
    dismissBanner: () => setBanner(null),
    sendRequest,
    cancel,
    completeOutgoing,
    confirmIncoming,
    declineIncoming,
    completeIncoming,
  };

  return <PickupsContext.Provider value={value}>{children}</PickupsContext.Provider>;
}

export function usePickups() {
  const value = useContext(PickupsContext);
  if (!value) throw new Error('usePickups must be used inside PickupsProvider');
  return value;
}
