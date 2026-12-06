import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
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

export function ItemRow({ item, onShare, onCook, onRemove, highlighted }: Props) {
  const daysLeft = daysUntil(item.expiresOn);
  const expired = daysLeft < 0;
  const color = urgencyColor(daysLeft);
  const label = expiryText(item.expiresOn);
  const fill = freshness(item);

  return <View style={[styles.row, highlighted && styles.highlighted]}>
    <View style={styles.top}>
      <View style={styles.emojiBox}><Text style={styles.emoji}>{item.emoji}</Text></View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>{item.quantity} · {item.location}</Text>
      </View>
      <View style={[styles.badge, { borderColor: color }]}>
        <Text style={[styles.badgeText, { color }]}>{label}</Text>
      </View>
    </View>
    <View style={styles.track} accessibilityLabel={`Freshness ${Math.round(fill * 100)} percent`}>
      <View style={[styles.fill, { width: `${Math.max(fill * 100, expired ? 0 : 4)}%`, backgroundColor: color }]} />
    </View>
    {item.sharedListingId ? <View style={styles.sharedBadge}><Ionicons name="people" size={15} color={colors.green} /><Text style={styles.sharedText}>On the community table</Text></View> : null}
    <View style={styles.actions}>
      {expired ? <RowButton icon="trash-outline" label="Remove" onPress={onRemove} accessibilityLabel={`Remove ${item.name}`} />
        : <>
          {item.sharedListingId
            ? <RowButton icon="eye-outline" label="View on table" onPress={() => router.push('/leftovers')} accessibilityLabel={`View ${item.name} on the community table`} />
            : <RowButton icon="share-social-outline" label="Share" onPress={onShare} accessibilityLabel={`Share ${item.name} with neighbors`} />}
          <RowButton icon="restaurant-outline" label="Cook" primary onPress={onCook} accessibilityLabel={`Cook with ${item.name}`} />
        </>}
    </View>
  </View>;
}

function RowButton({ icon, label, onPress, primary, accessibilityLabel }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; primary?: boolean; accessibilityLabel: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [styles.button, primary ? styles.buttonPrimary : styles.buttonSecondary, pressed && { opacity: 0.8 }]}>
    <Ionicons name={icon} size={18} color={primary ? '#fff' : colors.green} />
    <Text style={[styles.buttonText, primary && { color: '#fff' }]}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { backgroundColor: colors.paper, borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12 },
  highlighted: { borderColor: colors.green, borderWidth: 2, backgroundColor: '#F2F8EF' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emojiBox: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontFamily: fonts.regular, fontSize: 30 },
  info: { flex: 1 },
  name: { color: colors.ink, fontSize: 20, fontFamily: fonts.black, letterSpacing: -0.4 },
  meta: { color: colors.muted, fontSize: 14, marginTop: 3, fontFamily: fonts.semibold },
  badge: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: '#fff' },
  badgeText: { fontSize: 13, fontFamily: fonts.black },
  track: { height: 8, borderRadius: 4, backgroundColor: '#EDEFE7', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  sharedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.greenSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  sharedText: { color: colors.green, fontFamily: fonts.extrabold, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, minHeight: 46, borderRadius: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  buttonPrimary: { backgroundColor: colors.green },
  buttonSecondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.green },
  buttonText: { color: colors.green, fontFamily: fonts.extrabold, fontSize: 15 },
});
