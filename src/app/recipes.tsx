// Placeholder for the AI recipe page (owned by a teammate).
// Replace this screen; read the ingredients with `useCookList()`.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useCookList } from '../kitchen/cookList';
import type { CookEntry } from '../kitchen/logic';
import { colors, fonts } from '../theme';
import { ActionButton, Eyebrow, Page } from '../ui';

export default function Recipes() {
  const { entries } = useCookList();
  const mine = entries.filter(entry => entry.source === 'mine');
  const neighbors = entries.filter(entry => entry.source === 'neighbor');

  return <Page>
    <View style={styles.heading}>
      <Eyebrow>RECIPE IDEAS</Eyebrow>
      <Text style={styles.title}>Let's cook what we have</Text>
    </View>
    <View style={styles.note}>
      <Ionicons name="sparkles" size={20} color={colors.green} />
      <Text style={styles.noteText}>AI recipe suggestions are coming from a teammate. This page shows the ingredients they will receive.</Text>
    </View>

    {entries.length === 0 ? <View style={styles.empty}>
      <Text style={styles.emptyTitle}>Nothing to cook with yet.</Text>
      <ActionButton label="Go to my kitchen" icon="arrow-forward" onPress={() => router.replace('/inventory')} />
    </View> : <>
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
  title: { color: colors.green, fontSize: 36, lineHeight: 40, letterSpacing: -1.6, fontFamily: fonts.black, marginTop: 8 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.greenSoft, borderRadius: 16, padding: 14 },
  noteText: { flex: 1, color: colors.green, fontSize: 15, fontFamily: fonts.bold, lineHeight: 21 },
  section: { marginTop: 24, gap: 10 },
  sectionTitle: { color: colors.ink, fontSize: 22, fontFamily: fonts.black, letterSpacing: -0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.paper, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14 },
  name: { color: colors.ink, fontSize: 18, fontFamily: fonts.extrabold },
  meta: { fontFamily: fonts.regular, color: colors.muted, fontSize: 14, marginTop: 3 },
  tag: { backgroundColor: colors.orangeSoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  tagText: { color: '#925A2C', fontFamily: fonts.black, fontSize: 13 },
  empty: { marginTop: 24, backgroundColor: '#fff', borderRadius: 22, alignItems: 'center', padding: 24, gap: 12 },
  emptyTitle: { color: colors.green, fontSize: 19, fontFamily: fonts.extrabold },
});
