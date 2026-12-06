import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AddFoodSheet } from '../../kitchen/AddFoodSheet';
import { useCookList } from '../../kitchen/cookList';
import { cardSpacerStyle, ItemCard, urgencyColor } from '../../kitchen/ItemCard';
import { ShareSheet } from '../../kitchen/ShareSheet';
import { buildCookList, daysUntil, expiryText, groupByUrgency, InventoryItem, LOCATIONS, needsYouSoon, StorageLocation, Urgency } from '../../kitchen/logic';
import { AddDraft, useInventory } from '../../kitchen/store';
import { useListings } from '../../listings';
import { mentionsAllergen, useProfile } from '../../profile';
import { listingPassesAllergyFilter } from '../../profile/logic';
import { colors, fonts } from '../../theme';
import { ActionButton, Page } from '../../ui';

type Filter = 'All' | StorageLocation;
type SheetState = { kind: 'add'; draft?: AddDraft } | { kind: 'share'; item: InventoryItem } | null;

const GROUPS: { key: Urgency; title: string }[] = [
  { key: 'soon', title: 'Use today or tomorrow' },
  { key: 'week', title: 'This week' },
  { key: 'later', title: 'Later' },
  { key: 'expired', title: 'Past use-by date' },
];

export default function Inventory() {
  const { items, error, removeItem, draft, setDraft, receiptNotice, setReceiptNotice } = useInventory();
  const { listings } = useListings();
  const { profile, ready: profileReady } = useProfile();
  const { setEntries } = useCookList();
  const [filter, setFilter] = useState<Filter>('All');
  const [sheet, setSheet] = useState<SheetState>(null);
  const [notice, setNotice] = useState('');
  const [highlightId, setHighlightId] = useState<string | null>(null);

  // A barcode scan leaves a draft behind; open the Add sheet with it when we come back.
  useFocusEffect(useCallback(() => {
    if (draft) {
      setSheet({ kind: 'add', draft });
      setDraft(null);
    }
  }, [draft, setDraft]));

  // A receipt import leaves a notice behind; show it once.
  useFocusEffect(useCallback(() => {
    if (receiptNotice) {
      setNotice(receiptNotice);
      setReceiptNotice(null);
    }
  }, [receiptNotice, setReceiptNotice]));

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!highlightId) return;
    const timer = setTimeout(() => setHighlightId(null), 2000);
    return () => clearTimeout(timer);
  }, [highlightId]);

  const soon = needsYouSoon(items);
  const visible = items.filter(item => filter === 'All' || item.location === filter);
  const groups = groupByUrgency(visible);

  const hasMyAllergen = (item: InventoryItem) => profileReady && profile.hideAllergens && mentionsAllergen(item.name, profile.allergens);
  const soonSafe = soon.filter(item => !hasMyAllergen(item));

  function cook(focusIds: string[]) {
    if (!profileReady) { setNotice('Loading your food preferences. Try again in a moment.'); return; }
    const safeItems = items.filter(item => !hasMyAllergen(item));
    const safeListings = listings.filter(listing => listingPassesAllergyFilter(listing, profile));
    setEntries(buildCookList(safeItems, safeListings, focusIds));
    router.push('/recipes');
  }

  return <Page tab>
    <View style={styles.actionRow}>
      <ToolButton icon="add" label="Add food" primary onPress={() => setSheet({ kind: 'add' })} />
      <ToolButton icon="barcode-outline" label="Scan barcode" onPress={() => router.push('/scan')} />
      <ToolButton icon="receipt-outline" label="Scan receipt" onPress={() => router.push('/receipt')} />
    </View>
    {notice ? <View accessibilityRole="alert" style={styles.note}><Ionicons name="information-circle-outline" size={20} color={colors.green} /><Text style={styles.noteText}>{notice}</Text></View> : null}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

    {soon.length > 0 ? <View style={styles.soonCard}>
      <View style={styles.soonHeader}>
        <Ionicons name="alarm-outline" size={24} color={colors.green} />
        <Text style={styles.soonTitle}>{soon.length} {soon.length === 1 ? 'item needs' : 'items need'} you soon</Text>
      </View>
      <View style={styles.soonChips}>
        {soon.slice(0, 3).map(item => <View key={item.id} style={styles.soonChip}>
          <Text style={styles.soonChipEmoji}>{item.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.soonChipName}>{item.name}</Text>
            {hasMyAllergen(item) ? <Text style={styles.soonChipAllergen}>Your allergen · share it instead</Text> : null}
          </View>
          <Text style={[styles.soonChipWhen, { color: urgencyColor(daysUntil(item.expiresOn)) }]}>{expiryText(item.expiresOn)}</Text>
        </View>)}
      </View>
      <Pressable accessibilityRole="button" onPress={() => cook(soonSafe.map(item => item.id))} style={({ pressed }) => [styles.soonButton, pressed && { opacity: 0.85 }]}>
        <Ionicons name="sparkles" size={18} color="#fff" />
        <Text style={styles.soonButtonText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Cook these + neighbors' food</Text>
      </Pressable>
    </View> : null}

    <View style={styles.filters}>
      {(['All', ...LOCATIONS] as Filter[]).map(option => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: filter === option }} onPress={() => setFilter(option)} style={[styles.filter, filter === option && styles.filterSelected]}>
        <Text style={[styles.filterText, filter === option && styles.filterTextSelected]}>{option}</Text>
      </Pressable>)}
    </View>

    {visible.length === 0 ? <View style={styles.empty}>
      <Text style={styles.emptyEmoji}>🧺</Text>
      <Text style={styles.emptyTitle}>{filter === 'All' ? 'Your kitchen is empty.' : `Nothing in your ${filter.toLowerCase()} yet.`}</Text>
      <ActionButton label="Add food" icon="add" onPress={() => setSheet({ kind: 'add' })} />
    </View> : null}

    {GROUPS.map(({ key, title }) => groups[key].length === 0 ? null : <View key={key} style={styles.group}>
      <Text style={[styles.groupTitle, key === 'expired' && { color: colors.danger }]}>{title}</Text>
      <View style={styles.groupItems}>
        {pairs(groups[key]).map(pair => <View key={pair[0].id} style={styles.gridRow}>
          {pair.map(item => <ItemCard key={item.id} item={item} highlighted={item.id === highlightId}
            onShare={() => { if (!item.sharedListingId && daysUntil(item.expiresOn) >= 0) setSheet({ kind: 'share', item }); }}
            onCook={() => cook([item.id])}
            onRemove={() => removeItem(item.id)} />)}
          {pair.length === 1 ? <View style={cardSpacerStyle} /> : null}
        </View>)}
      </View>
    </View>)}

    <Pressable accessibilityRole="button" onPress={() => router.replace('/welcome')}
      style={styles.aboutLink}>
      <Text style={styles.filterText}>About PantryShare</Text>
    </Pressable>

    <AddFoodSheet visible={sheet?.kind === 'add'} draft={sheet?.kind === 'add' ? sheet.draft : undefined}
      onClose={() => setSheet(null)}
      onAdded={(id, name, expiresOn) => { setSheet(null); setFilter('All'); setHighlightId(id); setNotice(`${name} added — use by ${expiresOn}.`); }} />
    <ShareSheet item={sheet?.kind === 'share' ? sheet.item : null} onClose={() => setSheet(null)} />
  </Page>;
}

/** Splits a list into rows of two for the card grid. */
function pairs<T>(list: T[]): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < list.length; index += 2) rows.push(list.slice(index, index + 2));
  return rows;
}

function ToolButton({ icon, label, onPress, primary }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; primary?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.tool, primary && styles.toolPrimary, pressed && { opacity: 0.85 }]}>
    <Ionicons name={icon} size={22} color={primary ? '#fff' : colors.green} />
    <Text style={[styles.toolText, primary && { color: '#fff' }]}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  aboutLink: { minHeight: 44, marginTop: 18, justifyContent: 'center', alignItems: 'center' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tool: { flex: 1, minHeight: 72, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 6 },
  toolPrimary: { backgroundColor: colors.green, borderColor: colors.green },
  toolText: { color: colors.green, fontFamily: fonts.extrabold, fontSize: 14, textAlign: 'center' },
  note: { marginTop: 12, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.greenSoft, borderRadius: 14, padding: 12 },
  noteText: { flex: 1, color: colors.green, fontFamily: fonts.bold, fontSize: 14 },
  error: { fontFamily: fonts.regular, color: colors.danger, marginTop: 12, fontSize: 14 },
  soonCard: { marginTop: 20, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 18, gap: 12 },
  soonHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  soonTitle: { color: colors.ink, fontSize: 22, fontFamily: fonts.black, letterSpacing: -0.2, flex: 1 },
  soonChips: { gap: 8 },
  soonChip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.background, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  soonChipEmoji: { fontFamily: fonts.regular, fontSize: 22 },
  soonChipName: { color: colors.ink, fontSize: 18, fontFamily: fonts.extrabold },
  soonChipAllergen: { color: colors.muted, fontSize: 13, fontFamily: fonts.semibold, marginTop: 2 },
  soonChipWhen: { fontSize: 15, fontFamily: fonts.black },
  soonButton: { backgroundColor: colors.green, borderRadius: 16, minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 14 },
  soonButtonText: { color: '#fff', fontSize: 16, fontFamily: fonts.extrabold, textAlign: 'center', flexShrink: 1 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 22 },
  filter: { borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10 },
  filterSelected: { backgroundColor: colors.green, borderColor: colors.green },
  filterText: { color: colors.green, fontSize: 15, fontFamily: fonts.extrabold },
  filterTextSelected: { color: '#fff' },
  group: { marginTop: 24 },
  groupTitle: { color: colors.ink, fontSize: 22, fontFamily: fonts.black, letterSpacing: -0.2, marginBottom: 12 },
  groupItems: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  empty: { marginTop: 24, backgroundColor: '#fff', borderRadius: 22, alignItems: 'center', padding: 24, gap: 10 },
  emptyEmoji: { fontFamily: fonts.regular, fontSize: 40 },
  emptyTitle: { color: colors.green, fontSize: 19, fontFamily: fonts.extrabold, marginBottom: 6 },
});
