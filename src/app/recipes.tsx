import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useCookList } from '../kitchen/cookList';
import { daysUntil } from '../kitchen/logic';
import type { CookEntry } from '../kitchen/logic';
import { useListings } from '../listings';
import { mentionsAllergen, useProfile } from '../profile';
import { listingPassesAllergyFilter } from '../profile/logic';
import { generateRecipes, RecipeIdea } from '../recipes/ai';
import { matchesIngredient } from '../recipes/match';
import { colors, fonts } from '../theme';
import { ActionButton, Eyebrow, Page } from '../ui';

export default function Recipes() {
  const { entries } = useCookList();
  const { profile, ready: profileReady } = useProfile();
  const { listings, pickedIds, togglePick, pickBusy } = useListings();
  const [recipes, setRecipes] = useState<RecipeIdea[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missingSearch, setMissingSearch] = useState('');
  useEffect(() => { setRecipes([]); setError(''); }, [entries, profile]);
  const usable = profileReady ? entries.filter(entry => !profile.hideAllergens || profile.allergens.length === 0 || (entry.source === 'mine'
    ? !mentionsAllergen(entry.name, profile.allergens)
    : Boolean(entry.allergens) && !mentionsAllergen([entry.name, ...(entry.allergens ?? [])].join(' '), profile.allergens))) : [];
  const mine = usable.filter(entry => entry.source === 'mine');
  const neighbors = usable.filter(entry => entry.source === 'neighbor');
  const matchingListings = profileReady && missingSearch.trim() ? listings.filter(item => daysUntil(item.expiresOn) >= 0 && listingPassesAllergyFilter(item, profile) && matchesIngredient(item, missingSearch.trim())) : [];

  async function createRecipes() {
    setBusy(true);
    setError('');
    try { setRecipes(await generateRecipes(usable, profile)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Recipes could not be generated. Try again.'); }
    finally { setBusy(false); }
  }

  return <Page backTo="/inventory">
    <View style={styles.heading}>
      <Eyebrow>RECIPE IDEAS</Eyebrow>
      <Text style={styles.title}>Let's cook what we have</Text>
    </View>
    <View style={styles.note}>
      <Ionicons name="sparkles" size={20} color={colors.green} />
      <Text style={styles.noteText}>Use what you have and see which ingredients you can find nearby. Generating sends your food list, preferences, and allergens to OpenRouter.</Text>
    </View>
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

    {usable.length === 0 ? <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{profileReady ? 'Nothing to cook with yet.' : 'Loading your profile…'}</Text>
      <ActionButton label="Go to my kitchen" icon="arrow-forward" onPress={() => router.dismissTo('/inventory')} />
    </View> : <>
      <View style={styles.generate}><ActionButton label={busy ? 'Making recipes…' : recipes.length ? 'Generate new recipes' : 'Generate AI recipes'} icon="sparkles" disabled={busy} onPress={createRecipes} /></View>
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
      <Section title="From my kitchen" entries={mine} />
      <Section title="From neighbors" entries={neighbors} />
    </>}
  </Page>;
}

function Section({ title, entries }: { title: string; entries: CookEntry[] }) {
  if (entries.length === 0) return null;
  return <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {entries.map((entry, index) => <View key={`${entry.name}-${index}`} style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{entry.name}</Text>
        <Text style={styles.meta}>{entry.quantity}{entry.pickupArea ? ` · Pick up in ${entry.pickupArea}` : ''}</Text>
      </View>
      {entry.focus ? <View style={styles.tag}><Text style={styles.tagText}>Use first</Text></View> : null}
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  heading: { marginTop: 18, marginBottom: 16 },
  title: { color: colors.green, fontSize: 36, lineHeight: 40, letterSpacing: -0.6, fontFamily: fonts.black, marginTop: 8 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.greenSoft, borderRadius: 16, padding: 14 },
  noteText: { flex: 1, color: colors.green, fontSize: 15, fontFamily: fonts.bold, lineHeight: 21 },
  section: { marginTop: 24, gap: 10 },
  sectionTitle: { color: colors.ink, fontSize: 22, fontFamily: fonts.black, letterSpacing: -0.2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.paper, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14 },
  name: { color: colors.ink, fontSize: 18, fontFamily: fonts.extrabold },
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
