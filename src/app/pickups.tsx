import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useListings } from '../listings';
import { Sheet } from '../kitchen/Sheet';
import { formStyles } from '../kitchen/formParts';
import { SlideToConfirm } from '../pickups/SlideToConfirm';
import { INCOMING_TIMES, MEETUP_NOTE, MEETUP_POINTS, MeetupPointId, pointName, visiblePickups } from '../pickups/logic';
import { usePickups } from '../pickups/store';
import { colors, fonts } from '../theme';
import { ActionButton, Page } from '../ui';

type Finishing = { kind: 'out'; listingId: string; name: string } | { kind: 'in'; id: string };

const ERROR_TEXT = 'Something went wrong. Please try again.';

function spotFor(id: MeetupPointId) {
  return MEETUP_POINTS.find((p) => p.id === id)?.spot ?? '';
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export default function Pickups() {
  const pickups = usePickups();
  const { state } = pickups;
  const { listings, pickedIds, togglePick } = useListings();
  const [point, setPoint] = useState<MeetupPointId | null>(null);
  const [times, setTimes] = useState<Record<string, string>>({});
  const [finishing, setFinishing] = useState<Finishing | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const { cart, requested, confirmed } = visiblePickups(listings, pickedIds, state);
  const incoming = state.incoming.filter((i) => i.status === 'pending' || i.status === 'confirmed');
  const pendingIn = incoming.filter((i) => i.status === 'pending');
  const confirmedIn = incoming.filter((i) => i.status === 'confirmed');
  const empty = cart.length + requested.length + confirmed.length + incoming.length === 0;

  async function run(action: () => Promise<boolean>, success?: string) {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const ok = await action();
      if (ok) {
        if (success) setNotice(success);
      } else {
        setError(ERROR_TEXT);
      }
      return ok;
    } catch {
      setError(ERROR_TEXT);
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function sendRequest() {
    if (!point) return;
    const ids = cart.map((l) => l.id);
    const ok = await run(() => pickups.sendRequest(ids, point));
    if (ok) setPoint(null);
  }

  async function finish() {
    const target = finishing;
    if (!target || busyRef.current) return;
    setFinishing(null);
    if (target.kind === 'out') {
      await run(() => pickups.completeOutgoing(target.listingId), `${target.name} is in your kitchen.`);
    } else {
      await run(() => pickups.completeIncoming(target.id), 'Handed over. Thanks for sharing!');
    }
  }

  const foodRow = (emoji: string | undefined, name: string) => (
    <View style={styles.foodLine}>
      <Text style={styles.emoji}>{emoji ?? '🍽️'}</Text>
      <Text style={styles.foodName}>{name}</Text>
    </View>
  );

  return (
    <Page backTo="/leftovers">
      <Text style={styles.title}>My pickups</Text>
      <Text style={styles.demo}>Demo: neighbors are simulated on this phone.</Text>

      {notice ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[formStyles.banner, styles.gap]}>{notice}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={[formStyles.error, styles.gap]}>{error}</Text> : null}

      {empty ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No pickups yet.</Text>
          <ActionButton label="Browse Nearby food" onPress={() => router.dismissTo('/leftovers')} />
        </View>
      ) : null}

      {cart.length > 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>In your cart</Text>
          {cart.map((l) => (
            <View key={l.id} style={styles.card}>
              <View style={styles.cardTop}>
                {foodRow(l.emoji, l.name)}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${l.name}`}
                  disabled={busy}
                  hitSlop={4}
                  style={styles.remove}
                  onPress={() => void run(() => togglePick(l.id))}
                >
                  <Text style={styles.removeText}>✕ remove</Text>
                </Pressable>
              </View>
            </View>
          ))}
          <Text style={styles.sub}>Choose a meetup point</Text>
          {MEETUP_POINTS.map((p) => {
            const selected = point === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`${p.name}, ${p.spot}. ${MEETUP_NOTE}`}
                accessibilityState={{ selected }}
                onPress={() => setPoint(p.id)}
                style={[styles.point, selected && styles.chipSelected]}
              >
                <Text style={[styles.pointName, selected && styles.chipTextSelected]}>{p.name}</Text>
                <Text style={[styles.pointSpot, selected && styles.chipTextSelected]}>{p.spot}</Text>
                <Text style={[styles.pointNote, selected && styles.chipTextSelected]}>{MEETUP_NOTE}</Text>
              </Pressable>
            );
          })}
          <ActionButton label="Send request" disabled={!point || cart.length === 0 || busy} onPress={() => void sendRequest()} />
        </View>
      ) : null}

      {requested.length > 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Waiting for confirmation</Text>
          {requested.map(({ listing, pickup }) => (
            <View key={listing.id} style={styles.card}>
              {foodRow(listing.emoji, listing.name)}
              <View style={styles.waiting}>
                <ActivityIndicator size="small" color={colors.green} />
                <Text style={styles.meta}>Waiting for {pickup.neighbor}…</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Cancel ${listing.name}`} disabled={busy} style={styles.link} onPress={() => void run(() => pickups.cancel(listing.id))}>
                <Text style={styles.linkText}>Cancel</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {confirmed.length > 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Confirmed</Text>
          {confirmed.map(({ listing, pickup }) => (
            <View key={listing.id} style={styles.card}>
              {foodRow(listing.emoji, listing.name)}
              <Text style={styles.meta}>{`${pickup.time ? `${pickup.time} · ` : ''}${pointName(pickup.pointId)}, ${spotFor(pickup.pointId)}`}</Text>
              <SlideToConfirm
                label="Slide when you've met"
                disabled={busy}
                onComplete={() => setFinishing({ kind: 'out', listingId: listing.id, name: listing.name })}
              />
              <Pressable accessibilityRole="button" accessibilityLabel={`Cancel ${listing.name}`} disabled={busy} style={styles.link} onPress={() => void run(() => pickups.cancel(listing.id))}>
                <Text style={styles.linkText}>Cancel</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      {incoming.length > 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Requests for your food</Text>
          {pendingIn.map((i) => {
            const time = times[i.id];
            return (
              <View key={i.id} style={styles.card}>
                <Text style={styles.foodName}>{`${i.neighbor} wants ${i.listingName} · ${pointName(i.pointId)}`}</Text>
                <Text style={styles.meta}>Pick a time</Text>
                <View style={styles.chips}>
                  {INCOMING_TIMES.map((t) => (
                    <Chip key={t} label={t} selected={time === t} onPress={() => setTimes((cur) => ({ ...cur, [i.id]: t }))} />
                  ))}
                </View>
                <ActionButton label="Confirm" disabled={!time || busy} onPress={() => void run(() => pickups.confirmIncoming(i.id, time))} />
                <ActionButton label="Decline" secondary disabled={busy} onPress={() => void run(() => pickups.declineIncoming(i.id))} />
              </View>
            );
          })}
          {confirmedIn.map((i) => (
            <View key={i.id} style={styles.card}>
              <Text style={styles.foodName}>{`${i.neighbor} · ${i.listingName}`}</Text>
              <Text style={styles.meta}>{`${i.time ? `${i.time} · ` : ''}${pointName(i.pointId)}, ${spotFor(i.pointId)}`}</Text>
              <SlideToConfirm label="Slide when you've handed it over" disabled={busy} onComplete={() => setFinishing({ kind: 'in', id: i.id })} />
            </View>
          ))}
        </View>
      ) : null}

      <Sheet visible={finishing !== null} title="Finish this pickup?" onClose={() => setFinishing(null)}>
        <Text style={styles.sheetText}>Only confirm once you have met and the food has changed hands.</Text>
        <View style={styles.sheetButtons}>
          <ActionButton label="Not yet" secondary onPress={() => setFinishing(null)} />
          <ActionButton label="Yes, done" disabled={busy} onPress={() => void finish()} />
        </View>
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 36, fontFamily: fonts.black, color: colors.green, letterSpacing: -0.6, marginTop: 8 },
  demo: { color: colors.muted, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 14 },
  gap: { marginBottom: 14 },
  section: { gap: 12, marginBottom: 24 },
  heading: { color: colors.green, fontFamily: fonts.black, fontSize: 22, marginTop: 4 },
  sub: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 16 },
  card: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 14, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  foodLine: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  emoji: { fontFamily: fonts.regular, fontSize: 28 },
  foodName: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 17, flexShrink: 1 },
  meta: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  remove: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  removeText: { color: colors.danger, fontFamily: fonts.bold, fontSize: 14 },
  link: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingRight: 12 },
  linkText: { color: colors.danger, fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
  point: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 14, minHeight: 44, gap: 2 },
  pointName: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 16 },
  pointSpot: { color: colors.green, fontFamily: fonts.medium, fontSize: 14 },
  pointNote: { color: colors.muted, fontFamily: fonts.regular, fontSize: 13 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  chipSelected: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { color: colors.green, fontFamily: fonts.bold, fontSize: 14 },
  chipTextSelected: { color: '#fff' },
  emptyBox: { gap: 16, alignItems: 'stretch', paddingVertical: 24 },
  emptyText: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 20, textAlign: 'center' },
  sheetText: { color: colors.ink, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  sheetButtons: { gap: 12 },
});
