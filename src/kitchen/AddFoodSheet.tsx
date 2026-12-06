import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import { ActionButton } from '../ui';
import { Chips, Field, formStyles } from './formParts';
import { durationText, estimateUseBy, isFuture, isValidISODate, LOCATIONS, StorageLocation, toISODate } from './logic';
import { defaultLocation, estimateShelfLifeDays, FOOD_EMOJI, FOOD_TYPES, FoodType, guessFoodType, SHELF_LIFE_NOTE } from './shelfLife';
import { Sheet } from './Sheet';
import { AddDraft, useInventory } from './store';

type Props = { visible: boolean; draft?: AddDraft; onClose: () => void; onAdded: (id: string, name: string, expiresOn: string) => void };

function asFoodType(value: string | undefined): FoodType | undefined {
  return FOOD_TYPES.find(type => type === value);
}

export function AddFoodSheet({ visible, draft, onClose, onAdded }: Props) {
  const { addItem } = useInventory();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [foodType, setFoodType] = useState<FoodType>('Produce');
  const [location, setLocation] = useState<StorageLocation>('Fridge');
  // Once the user picks a type or location themselves, stop guessing for them.
  const [typeChosen, setTypeChosen] = useState(false);
  const [locationChosen, setLocationChosen] = useState(false);
  const [purchasedOn, setPurchasedOn] = useState(toISODate(new Date()));
  const [editingExpiry, setEditingExpiry] = useState(false);
  const [expiryInput, setExpiryInput] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const draftType = asFoodType(draft?.foodType);
    const type = draftType ?? (draft?.name ? guessFoodType(draft.name) : 'Produce');
    setName(draft?.name ?? '');
    setQuantity(draft?.quantity ?? '');
    setFoodType(type);
    setLocation(draft?.location ?? defaultLocation(type));
    setTypeChosen(Boolean(draftType));
    setLocationChosen(Boolean(draft?.location));
    setPurchasedOn(toISODate(new Date()));
    setEditingExpiry(false);
    setExpiryInput('');
    setMessage('');
    setBusy(false);
  }, [visible, draft]);

  const shelfLife = estimateShelfLifeDays(foodType, location);
  const useBy = estimateUseBy(purchasedOn, shelfLife);
  const estimate = useBy.kind === 'estimate' ? useBy.date : null;
  // Switch to typing the date when there is no estimate; once the user has typed one, keep it.
  const typingExpiry = editingExpiry || useBy.kind === 'noEstimate';

  function changeName(value: string) {
    setName(value);
    if (typeChosen) return;
    const guess = guessFoodType(value);
    setFoodType(guess);
    if (!locationChosen) setLocation(defaultLocation(guess));
  }

  function chooseType(type: FoodType) {
    setTypeChosen(true);
    setFoodType(type);
    if (!locationChosen) setLocation(defaultLocation(type));
  }

  function chooseLocation(value: StorageLocation) {
    setLocationChosen(true);
    setLocation(value);
  }

  async function submit() {
    if (!name.trim() || !quantity.trim()) return setMessage('Add a name and an amount.');
    if (!isValidISODate(purchasedOn.trim())) return setMessage('Enter the purchase date as YYYY-MM-DD.');
    if (isFuture(purchasedOn.trim())) return setMessage("The purchase date can't be in the future.");
    const expiresOn = typingExpiry ? expiryInput.trim() : estimate!;
    if (!isValidISODate(expiresOn)) return setMessage('Enter a real use-by date as YYYY-MM-DD.');
    setBusy(true);
    setMessage('');
    const id = await addItem({
      name: name.trim(), emoji: FOOD_EMOJI[foodType], quantity: quantity.trim(), location, foodType,
      purchasedOn: purchasedOn.trim(), expiresOn, ...(draft?.barcode ? { barcode: draft.barcode } : {}),
    });
    setBusy(false);
    if (id) onAdded(id, name.trim(), expiresOn);
    else setMessage('This food could not be saved on this device. Please try again.');
  }

  return <Sheet visible={visible} title="Add food" onClose={onClose}>
    {draft?.notFound ? <Text style={formStyles.banner}>We couldn't find this product. Add it by hand.</Text> : null}
    {draft?.barcode ? <Text style={styles.barcode}>Barcode {draft.barcode}</Text> : null}
    <Field label="What is it?" value={name} onChangeText={changeName} placeholder="e.g. Greek yogurt" />
    <Field label="How much?" value={quantity} onChangeText={setQuantity} placeholder="e.g. 1 tub" />
    <Chips label="Where is it?" options={LOCATIONS} value={location} onChange={chooseLocation} />
    <Chips label="Food type" options={FOOD_TYPES} value={foodType} onChange={chooseType} />
    <Field label="Bought on" value={purchasedOn} onChangeText={setPurchasedOn} placeholder="YYYY-MM-DD" dateLike />

    <View style={styles.expiryCard}>
      {typingExpiry ? <>
        {useBy.kind === 'noEstimate' ? <Text style={styles.expiryNote}>No estimate for {foodType.toLowerCase()} in the {location.toLowerCase()}. Enter the use-by date.</Text> : null}
        <Field label="Use by" value={expiryInput} onChangeText={value => { setExpiryInput(value); setEditingExpiry(true); }} placeholder="YYYY-MM-DD" dateLike />
      </> : useBy.kind === 'needsPurchaseDate' ? <Text style={styles.expiryNote}>Enter the purchase date as YYYY-MM-DD to see an estimate.</Text> : <View style={styles.estimateRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.estimateLabel}>Estimated: use by {estimate}</Text>
          <Text style={styles.estimateSub}>About {durationText(shelfLife!)} in the {location.toLowerCase()}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit use-by date" onPress={() => { setEditingExpiry(true); setExpiryInput(estimate ?? ''); }} style={styles.edit}>
          <Text style={styles.editText}>Edit</Text>
        </Pressable>
      </View>}
      <Text style={styles.source}>{SHELF_LIFE_NOTE}</Text>
    </View>

    {message ? <Text accessibilityRole="alert" style={formStyles.error}>{message}</Text> : null}
    <ActionButton label={busy ? 'Adding…' : 'Add to my kitchen'} icon="add" disabled={busy} onPress={submit} />
  </Sheet>;
}

const styles = StyleSheet.create({
  barcode: { color: colors.muted, fontSize: 14, fontFamily: fonts.bold },
  expiryCard: { backgroundColor: colors.paper, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 },
  estimateRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  estimateLabel: { color: colors.green, fontSize: 18, fontFamily: fonts.black },
  estimateSub: { fontFamily: fonts.regular, color: colors.muted, fontSize: 14, marginTop: 3 },
  expiryNote: { color: '#7A4A20', fontSize: 15, fontFamily: fonts.bold, lineHeight: 21 },
  edit: { borderWidth: 1, borderColor: colors.green, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  editText: { color: colors.green, fontFamily: fonts.extrabold, fontSize: 15 },
  source: { fontFamily: fonts.regular, color: colors.muted, fontSize: 12, lineHeight: 17 },
});
