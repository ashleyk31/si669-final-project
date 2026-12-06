import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { foodPhoto } from './foodPhotos';
import { daysUntil, expiryText, freshness, InventoryItem } from './logic';

// Two colors only: red when food needs eating today or tomorrow, the theme green otherwise.
export function urgencyColor(daysLeft: number) {
  return daysLeft <= 1 ? colors.danger : colors.green;
}

type Props = {
  item: InventoryItem;
  onShare: () => void;
  onCook: () => void;
  onRemove: () => void;
  highlighted?: boolean;
};

/** One food in a two-column grid: a picture area with the use-by badge and Cook button, then name, freshness and Share. */
/** Fills the empty half of a grid row; same padding and border as a card so both halves stay equal. */
export const cardSpacerStyle = { flex: 1, padding: 10, borderWidth: 1, borderColor: 'transparent' } as const;

export function ItemCard({ item, onShare, onCook, onRemove, highlighted }: Props) {
  const daysLeft = daysUntil(item.expiresOn);
  const expired = daysLeft < 0;
  const color = urgencyColor(daysLeft);
  const fill = freshness(item);
  const photo = foodPhoto(item.name, item.foodType);

  return <View style={[styles.card, highlighted && styles.highlighted]}>
    <View style={styles.picture}>
      {photo
        ? <Image source={photo} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors />
        : <Text style={styles.emoji}>{item.emoji}</Text>}
      <View style={[styles.badge, { backgroundColor: daysLeft <= 1 ? '#F7E6E1' : '#fff' }]}>
        <Text style={[styles.badgeText, { color }]} numberOfLines={1}>{expiryText(item.expiresOn)}</Text>
      </View>
      {item.sharedListingId ? <View style={styles.sharedDot} accessibilityLabel="On the community table"><Ionicons name="people" size={15} color={colors.green} /></View> : null}
    </View>

    <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
    <Text style={styles.meta} numberOfLines={1}>{item.quantity} · {item.location}</Text>
    <View style={styles.track} accessibilityLabel={`Freshness ${Math.round(fill * 100)} percent`}>
      <View style={[styles.fill, { width: `${Math.max(fill * 100, expired ? 0 : 4)}%`, backgroundColor: color }]} />
    </View>

    <View style={styles.actions}>
      {expired
        ? <CardButton label="Remove" onPress={onRemove} accessibilityLabel={`Remove ${item.name}`} />
        : <>
          {item.sharedListingId
            ? <CardButton label="Shared" onPress={() => router.push('/leftovers')} accessibilityLabel={`View ${item.name} on the community table`} />
            : <CardButton label="Share" onPress={onShare} accessibilityLabel={`Share ${item.name} with neighbors`} />}
          <CardButton label="Cook" primary onPress={onCook} accessibilityLabel={`Cook with ${item.name}`} />
        </>}
    </View>
  </View>;
}

function CardButton({ label, onPress, accessibilityLabel, primary }: { label: string; onPress: () => void; accessibilityLabel: string; primary?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [styles.button, primary && styles.buttonPrimary, pressed && { opacity: 0.8 }]}>
    <Text style={[styles.buttonText, primary && { color: '#fff' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { flex: 1, backgroundColor: colors.paper, borderRadius: 22, borderWidth: 1, borderColor: colors.border, padding: 10, gap: 6 },
  highlighted: { borderColor: colors.green, borderWidth: 2 },
  picture: { height: 108, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', paddingTop: 20, marginBottom: 4 },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  emoji: { fontFamily: fonts.regular, fontSize: 46 },
  badge: { position: 'absolute', top: 8, left: 8, maxWidth: '75%', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontFamily: fonts.black },
  sharedDot: { position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  name: { color: colors.ink, fontSize: 17, fontFamily: fonts.black, letterSpacing: -0.2, paddingHorizontal: 4 },
  meta: { color: colors.muted, fontSize: 13, fontFamily: fonts.semibold, paddingHorizontal: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: '#EDEFE7', overflow: 'hidden', marginHorizontal: 4, marginTop: 2 },
  fill: { height: '100%', borderRadius: 3 },
  actions: { flexDirection: 'row', gap: 6, marginTop: 'auto', paddingTop: 4 },
  button: { flex: 1, minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4 },
  buttonPrimary: { backgroundColor: colors.green, borderColor: colors.green },
  buttonText: { color: colors.green, fontFamily: fonts.extrabold, fontSize: 14 },
});
