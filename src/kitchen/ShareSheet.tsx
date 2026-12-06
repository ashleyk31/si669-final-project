import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useListings } from '../listings';
import { parseAllergens } from '../profile';
import { colors, fonts } from '../theme';
import { ActionButton } from '../ui';
import { Field, formStyles } from './formParts';
import { InventoryItem } from './logic';
import { Sheet } from './Sheet';
import { likelyAllergens } from './shelfLife';
import { useInventory } from './store';

type Step = 'form' | 'confirm' | 'done';

/** Maps a kitchen food type to one of the community table's categories. */
function listingCategory(foodType: string) {
  if (foodType === 'Leftovers') return 'Home-cooked';
  if (foodType === 'Bread' || foodType === 'Dry goods') return 'Baking';
  return 'Groceries';
}

export function ShareSheet({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const { addListing, error: storageError } = useListings();
  const { markShared } = useInventory();
  const [step, setStep] = useState<Step>('form');
  const [amount, setAmount] = useState('');
  const [pickupArea, setPickupArea] = useState('');
  const [notes, setNotes] = useState('');
  const [allergens, setAllergens] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!item) return;
    setStep('form');
    setAmount(item.quantity);
    setPickupArea('');
    setNotes('');
    setAllergens(likelyAllergens(item.name, item.foodType).join(', '));
    setMessage('');
    setBusy(false);
  }, [item]);

  if (!item) return null;

  function review() {
    if (!amount.trim()) return setMessage('Say how much you are sharing.');
    if (!pickupArea.trim()) return setMessage('Add a pickup area so neighbors know where to go.');
    setMessage('');
    setStep('confirm');
  }

  async function share() {
    if (!item || busy) return;
    setBusy(true);
    const listingId = await addListing({
      name: item.name, quantity: amount.trim(), category: listingCategory(item.foodType), expiresOn: item.expiresOn,
      location: pickupArea.trim(), notes: notes.trim(), fromInventoryId: item.id, emoji: item.emoji,
      allergens: allergens.trim().toLowerCase() === 'none' ? [] : allergens.trim() ? parseAllergens(allergens) : undefined,
    });
    if (!listingId) {
      setBusy(false);
      setMessage(storageError || 'This listing could not be saved on this device. Please try again.');
      setStep('form');
      return;
    }
    await markShared(item.id, listingId);
    setBusy(false);
    setStep('done');
  }

  const title = step === 'done' ? 'Shared!' : `Share ${item.name}`;

  return <Sheet visible title={title} onClose={onClose}>
    {step === 'form' ? <>
      <View style={styles.summary}>
        <Text style={styles.summaryEmoji}>{item.emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryName}>{item.name}</Text>
          <Text style={styles.summaryMeta}>Use by {item.expiresOn}</Text>
        </View>
      </View>
      <Field label="How much are you sharing?" value={amount} onChangeText={setAmount} placeholder="e.g. Half a bag" />
      <Field label="Pickup area" value={pickupArea} onChangeText={setPickupArea} placeholder="e.g. Kerrytown, Ann Arbor" helper="A neighborhood is enough. Share an exact address privately." />
      <Field label="Anything neighbors should know?" value={notes} onChangeText={setNotes} placeholder="Allergens, storage, pickup times..." multiline optional />
      <Field label="Known allergens" value={allergens} onChangeText={setAllergens} placeholder="e.g. wheat, milk — or none" helper={likelyAllergens(item.name, item.foodType).length > 0 ? 'Suggested from the food type. Please check it. Separate allergens with commas.' : 'Separate allergens with commas. Leave blank if you do not know.'} optional />
      {message ? <Text accessibilityRole="alert" style={formStyles.error}>{message}</Text> : null}
      <ActionButton label="Share with neighbors" icon="share-social-outline" onPress={review} />
    </> : null}

    {step === 'confirm' ? <View style={styles.confirm}>
      <View style={styles.confirmIcon}><Ionicons name="people-outline" size={34} color={colors.green} /></View>
      <Text style={styles.confirmTitle}>Share {item.name} with your neighbors?</Text>
      <Text style={styles.confirmBody}>Anyone nearby will be able to see it and ask to pick it up.</Text>
      <Text style={styles.confirmDetail}>{amount.trim()} · Pick up in {pickupArea.trim()}</Text>
      <View style={styles.confirmButtons}>
        <View style={{ flex: 1 }}><ActionButton label="Cancel" secondary disabled={busy} onPress={() => setStep('form')} /></View>
        <View style={{ flex: 1 }}><ActionButton label={busy ? 'Sharing…' : 'Yes, share it'} disabled={busy} onPress={share} /></View>
      </View>
    </View> : null}

    {step === 'done' ? <View style={styles.confirm}>
      <Ionicons name="checkmark-circle" size={56} color={colors.green} />
      <Text style={styles.confirmTitle}>Posted! Neighbors can see it now.</Text>
      <ActionButton label="View on table" icon="arrow-forward" onPress={() => { onClose(); router.push('/leftovers'); }} />
      <ActionButton label="Done" secondary onPress={onClose} />
    </View> : null}
  </Sheet>;
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.paper, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: colors.border },
  summaryEmoji: { fontFamily: fonts.regular, fontSize: 34 },
  summaryName: { color: colors.ink, fontSize: 20, fontFamily: fonts.black },
  summaryMeta: { color: colors.muted, fontSize: 14, marginTop: 3, fontFamily: fonts.semibold },
  confirm: { alignItems: 'stretch', gap: 14, paddingTop: 6 },
  confirmIcon: { alignSelf: 'center', width: 70, height: 70, borderRadius: 35, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  confirmTitle: { color: colors.green, fontSize: 24, fontFamily: fonts.black, textAlign: 'center', letterSpacing: -0.2 },
  confirmBody: { fontFamily: fonts.regular, color: colors.muted, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  confirmDetail: { color: colors.ink, fontSize: 16, fontFamily: fonts.extrabold, textAlign: 'center' },
  confirmButtons: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
