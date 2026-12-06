import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useCookList } from '../kitchen/cookList';
import { daysUntil } from '../kitchen/logic';
import { buildIngredientOptions, IngredientOption, selectedEntries } from '../kitchen/cookSelection';
import { useInventory } from '../kitchen/store';
import { useListings } from '../listings';
import { mentionsAllergen, useProfile } from '../profile';
import { listingPassesAllergyFilter } from '../profile/logic';
import { generateRecipes, RecipeIdea } from '../recipes/ai';
import { matchesIngredient } from '../recipes/match';
import { colors, fonts } from '../theme';
import { ActionButton, Eyebrow, Page } from '../ui';

export default function Recipes() {
  const { focusIds } = useCookList();
  const { items } = useInventory();
  const { profile, ready: profileReady } = useProfile();
  const { listings, pickedIds, togglePick, pickBusy } = useListings();
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [recipes, setRecipes] = useState<RecipeIdea[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missingSearch, setMissingSearch] = useState('');
  const filterOn = profile.hideAllergens && profile.allergens.length > 0;
  const options = useMemo(() => {
    if (!profileReady) return { kitchen: [], pickups: [] };
    const picked = listings.filter(listing => pickedIds.includes(listing.id) && (!filterOn || listingPassesAllergyFilter(listing, profile)));
    return buildIngredientOptions({
      items,
      pickups: picked,
      focusIds,
      isAllowed: text => !filterOn || !mentionsAllergen(text, profile.allergens),
    });
  }, [items, listings, pickedIds, focusIds, profile, profileReady, filterOn]);
  // A new set of options starts from their defaults and clears old recipes.
  useEffect(() => { setTicks({}); setRecipes([]); setError(''); }, [options]);
  const isTicked = (option: IngredientOption) => ticks[option.id] ?? option.selected;
  const kitchen = options.kitchen.map(option => ({ ...option, selected: isTicked(option) }));
  const pickups = options.pickups.map(option => ({ ...option, selected: isTicked(option) }));
  const chosen = selectedEntries([...kitchen, ...pickups]);
  const count = chosen.length;
  const matchingListings = profileReady && missingSearch.trim() ? listings.filter(item => daysUntil(item.expiresOn) >= 0 && listingPassesAllergyFilter(item, profile) && matchesIngredient(item, missingSearch.trim())) : [];

  function toggle(option: IngredientOption) {
    setTicks(current => ({ ...current, [option.id]: !isTicked(option) }));
    setRecipes([]);
    setError('');
  }

  async function createRecipes() {
    setBusy(true);
    setError('');
    try { setRecipes(await generateRecipes(chosen, profile)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Recipes could not be generated. Try again.'); }
    finally { setBusy(false); }
  }

  return <Page backTo="/inventory">
    <View style={styles.heading}>
      <Eyebrow>RECIPE IDEAS</Eyebrow>
      <Text style={styles.title}>Cook with what you have</Text>
    </View>
    <View style={styles.note}>
      <Ionicons name="sparkles" size={20} color={colors.green} />
      <Text style={styles.noteText}>Use what you have and see which ingredients you can find nearby. Generating sends your food list, preferences, and allergens to OpenRouter.</Text>
    </View>
    <Section title="From my kitchen" options={kitchen} emptyText="Nothing in your kitchen yet." onToggle={toggle} />
    <Section title="From my pickups" options={pickups} emptyText="No pickups yet. Add food from Nearby." onToggle={toggle} />
    <View style={styles.generate}><ActionButton label={busy ? 'Making recipes…' : `Generate recipes (${count})`} icon="sparkles" disabled={busy || count === 0} onPress={createRecipes} /></View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {recipes.map((recipe, index) => <View key={`${recipe.title}-${index}`} style={styles.recipeCard}>
      <Text accessibilityRole="header" style={styles.recipeTitle}>{recipe.title}</Text>
      <Text style={styles.meta}>{recipe.description}</Text>
      <Text style={styles.sectionTitle}>How to make it</Text>
      {recipe.steps.map((step, stepIndex) => <Text key={stepIndex} style={styles.step}>{stepIndex + 1}. {step}</Text>)}
      {recipe.missingIngredients.length > 0 ? <View style={styles.missing}>
        <Text style={styles.sectionTitle}>Missing ingredients</Text>
        {recipe.missingIngredients.map((ingredient, missingIndex) => {
          const listing = listings.find(item => daysUntil(item.expiresOn) >= 0 && listingPassesAllergyFilter(item, profile) && matchesIngredient(item, ingredient));
          const reserved = listing ? pickedIds.includes(listing.id) : false;
          return <View key={`${ingredient}-${missingIndex}`} style={styles.missingRow}>
            <Text style={styles.missingName}>{ingredient}</Text>
            {listing ? <>
              <Text style={styles.meta}>Nearby: {listing.name} · {listing.location}</Text>
              <ActionButton label={reserved ? 'Cancel reservation' : 'Reserve for pickup'} secondary={reserved} disabled={pickBusy} onPress={() => togglePick(listing.id)} />
            </> : <Text style={styles.meta}>No matching nearby listing yet.</Text>}
          </View>;
        })}
        <Text style={styles.reservationNote}>Reservations are saved on this device only. Confirm availability and pickup with the neighbor.</Text>
      </View> : null}
    </View>)}
    {recipes.length > 0 ? <Text style={styles.reservationNote}>AI recipes can be inaccurate. Check all ingredients and allergens before cooking.</Text> : null}
    <View style={styles.searchCard}>
      <Text style={styles.sectionTitle}>Need an ingredient?</Text>
      <TextInput accessibilityLabel="Search for a missing ingredient" value={missingSearch} onChangeText={setMissingSearch} placeholder="e.g. tomatoes" style={styles.searchInput} />
      {missingSearch.trim() && matchingListings.length === 0 ? <Text style={styles.meta}>No matching nearby listing yet.</Text> : null}
      {matchingListings.map(listing => <View key={listing.id} style={styles.missingRow}>
        <Text style={styles.missingName}>{listing.name}</Text>
        <Text style={styles.meta}>{listing.quantity} · {listing.location}</Text>
        <ActionButton label={pickedIds.includes(listing.id) ? 'Cancel reservation' : 'Reserve for pickup'} secondary={pickedIds.includes(listing.id)} disabled={pickBusy} onPress={() => togglePick(listing.id)} />
      </View>)}
      <Text style={styles.reservationNote}>Reservations are saved on this device only. Confirm availability and pickup with the neighbor.</Text>
    </View>
  </Page>;
}

function Section({ title, options, emptyText, onToggle }: { title: string; options: IngredientOption[]; emptyText: string; onToggle: (option: IngredientOption) => void }) {
  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
    {options.length === 0 ? <Text style={styles.meta}>{emptyText}</Text> : options.map(option => <Pressable key={option.id} accessibilityRole="checkbox" accessibilityLabel={option.name} accessibilityState={{ checked: option.selected }}
      onPress={() => onToggle(option)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
      <View style={[styles.box, option.selected && styles.boxOn]}>
        {option.selected ? <Ionicons name="checkmark" size={20} color={colors.paper} /> : null}
      </View>
      <Text style={styles.emoji}>{option.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{option.name}</Text>
        <Text style={styles.meta}>{option.quantity} · {option.detail}</Text>
      </View>
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  heading: { marginTop: 18, marginBottom: 16 },
  title: { color: colors.green, fontSize: 36, lineHeight: 40, letterSpacing: -0.6, fontFamily: fonts.black, marginTop: 8 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.greenSoft, borderRadius: 16, padding: 14 },
  noteText: { flex: 1, color: colors.green, fontSize: 15, fontFamily: fonts.bold, lineHeight: 21 },
  section: { marginTop: 24, gap: 10 },
  sectionTitle: { color: colors.ink, fontSize: 22, fontFamily: fonts.black, letterSpacing: -0.2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, backgroundColor: colors.paper, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 12 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: colors.green, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green },
  emoji: { fontFamily: fonts.regular, fontSize: 26 },
  name: { color: colors.ink, fontSize: 17, fontFamily: fonts.extrabold },
  meta: { fontFamily: fonts.regular, color: colors.muted, fontSize: 14, marginTop: 3 },
  tag: { backgroundColor: colors.orangeSoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  tagText: { color: '#925A2C', fontFamily: fonts.black, fontSize: 13 },
  empty: { marginTop: 24, backgroundColor: '#fff', borderRadius: 22, alignItems: 'center', padding: 24, gap: 12 },
  emptyTitle: { color: colors.green, fontSize: 19, fontFamily: fonts.extrabold },
  generate: { marginTop: 20 },
  error: { color: colors.danger, fontFamily: fonts.bold, fontSize: 14, marginTop: 12 },
  recipeCard: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 18, gap: 10, marginTop: 18 },
  recipeTitle: { color: colors.green, fontFamily: fonts.black, fontSize: 24 },
  step: { color: colors.ink, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  missing: { gap: 10, marginTop: 8 },
  missingRow: { gap: 7, borderTopWidth: 1, borderColor: colors.border, paddingTop: 10 },
  missingName: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 16 },
  reservationNote: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginTop: 6 },
  searchCard: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 18, gap: 10, marginTop: 18 },
  searchInput: { minHeight: 49, borderWidth: 1, borderColor: colors.border, borderRadius: 13, color: colors.ink, fontFamily: fonts.regular, fontSize: 16, paddingHorizontal: 14 },
});
