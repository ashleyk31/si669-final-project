import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Field, formStyles } from '../kitchen/formParts';
import { addDays, isValidISODate } from '../kitchen/logic';
import { buildReviewRows, ParsedReceipt, pickPurchaseDate, ReviewRow, SAMPLE_RECEIPT } from '../kitchen/receipt';
import { readReceipt } from '../kitchen/receiptAi';
import { defaultLocation, estimateShelfLifeDays, FOOD_EMOJI, guessFoodType } from '../kitchen/shelfLife';
import { useInventory } from '../kitchen/store';
import { colors, fonts } from '../theme';
import { ActionButton, Page } from '../ui';

type Stage = 'start' | 'reading' | 'review';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5, base64: true };

export default function Receipt() {
  const { addItem, setReceiptNotice } = useInventory();
  const [stage, setStage] = useState<Stage>('start');
  const [message, setMessage] = useState('');
  const [store, setStore] = useState('');
  const [purchasedOn, setPurchasedOn] = useState('');
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const addedRef = useRef(0);
  const pickingRef = useRef(false);

  function showReview(parsed: ParsedReceipt, storeName: string) {
    setRows(buildReviewRows(parsed.items, { guessFoodType, defaultLocation, emojiFor: type => FOOD_EMOJI[type] }));
    setPurchasedOn(pickPurchaseDate(parsed.purchasedOn, new Date()));
    setStore(storeName);
    setMessage('');
    setStage('review');
  }

  async function handlePicked(result: ImagePicker.ImagePickerResult) {
    if (result.canceled) return;
    const asset = result.assets[0];
    if (!asset?.base64) {
      setMessage('That photo could not be read. Try another one.');
      return;
    }
    setMessage('');
    setStage('reading');
    try {
      const parsed = await readReceipt(`data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`);
      addedRef.current = 0;
      showReview(parsed, '');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The receipt could not be read. Try again.');
      setStage('start');
    }
  }

  async function pickPhoto(open: () => Promise<ImagePicker.ImagePickerResult | null>) {
    if (pickingRef.current) return;
    pickingRef.current = true;
    try {
      const result = await open();
      if (result) await handlePicked(result);
    } catch {
      setMessage('The camera or photo library could not be opened. Try the sample receipt.');
    } finally {
      pickingRef.current = false;
    }
  }

  function takePhoto() {
    return pickPhoto(async () => {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setMessage('Camera access is off. Choose a photo instead.');
        return null;
      }
      return ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    });
  }

  function choosePhoto() {
    return pickPhoto(() => ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  }

  function loadSample() {
    addedRef.current = 0;
    showReview({ purchasedOn: null, items: SAMPLE_RECEIPT.items }, SAMPLE_RECEIPT.store);
  }

  function startOver() {
    addedRef.current = 0;
    setRows([]);
    setMessage('');
    setStage('start');
  }

  function updateRow(key: string, patch: Partial<ReviewRow>) {
    setRows(current => current.map(row => row.key === key ? { ...row, ...patch } : row));
  }

  const dateValid = isValidISODate(purchasedOn);
  const useBy = (row: ReviewRow) => addDays(purchasedOn, estimateShelfLifeDays(row.foodType, row.location) ?? 7);
  const chosen = rows.filter(row => row.selected && row.name.trim());
  const count = chosen.length;

  async function addSelected() {
    if (busyRef.current || count === 0 || !dateValid) return;
    busyRef.current = true;
    setBusy(true);
    setMessage('');
    for (const row of chosen) {
      const saved = await addItem({
        name: row.name.trim(), emoji: row.emoji, quantity: row.quantity, location: row.location,
        foodType: row.foodType, purchasedOn, expiresOn: useBy(row),
      });
      if (saved === false) {
        setMessage('Some items could not be saved. Try again.');
        busyRef.current = false;
        setBusy(false);
        return;
      }
      // Saved rows are unticked so a retry only saves the rest.
      addedRef.current += 1;
      updateRow(row.key, { selected: false });
    }
    const added = addedRef.current;
    setReceiptNotice(`${added} item${added === 1 ? '' : 's'} added from your receipt.`);
    if (router.canGoBack()) router.back();
    else router.replace('/inventory');
  }

  return <Page backTo="/inventory">
    {stage === 'start' ? <>
      <Text style={styles.title}>Scan a receipt</Text>
      <View style={styles.stack}>
        <ActionButton label="Take photo" icon="camera-outline" onPress={takePhoto} />
        <ActionButton label="Choose from photos" icon="images-outline" onPress={choosePhoto} />
        <ActionButton label="Use sample receipt" secondary onPress={loadSample} />
        {message ? <Text accessibilityRole="alert" style={formStyles.error}>{message}</Text> : null}
        <Text style={styles.note}>Your receipt photo is sent to OpenRouter to read the items. PantryShare does not save it.</Text>
      </View>
    </> : null}

    {stage === 'reading' ? <View style={styles.reading}>
      <ActivityIndicator size="large" color={colors.green} />
      <Text style={styles.readingText}>Reading your receipt…</Text>
    </View> : null}

    {stage === 'review' ? <>
      <Text style={styles.title}>Review items</Text>
      <View style={styles.stack}>
        {store ? <Text style={styles.store}>{store}</Text> : null}
        <Field label="Purchase date" value={purchasedOn} onChangeText={setPurchasedOn} placeholder="YYYY-MM-DD" dateLike
          helper={dateValid ? undefined : 'Use the format YYYY-MM-DD.'} />
        {rows.map(row => <View key={row.key} style={[styles.row, !row.selected && styles.rowOff]}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel={`Include ${row.name}`} accessibilityState={{ checked: row.selected }}
            onPress={() => updateRow(row.key, { selected: !row.selected })} style={styles.checkHit}>
            <View style={[styles.box, row.selected && styles.boxOn]}>
              {row.selected ? <Ionicons name="checkmark" size={20} color={colors.paper} /> : null}
            </View>
          </Pressable>
          <Text style={styles.emoji}>{row.emoji}</Text>
          <View style={styles.rowText}>
            <TextInput accessibilityLabel="Item name" style={styles.nameInput} value={row.name} onChangeText={name => updateRow(row.key, { name })} />
            <Text style={styles.meta}>{`${row.quantity} · ${row.foodType} · ${row.location}${dateValid ? ` · use by ${useBy(row)}` : ''}`}</Text>
          </View>
        </View>)}
        {message ? <Text accessibilityRole="alert" style={formStyles.error}>{message}</Text> : null}
        <ActionButton label={`Add ${count} item${count === 1 ? '' : 's'}`} icon="add" onPress={addSelected} disabled={count === 0 || busy || !dateValid} />
        <ActionButton label="Start over" secondary onPress={startOver} />
      </View>
    </> : null}
  </Page>;
}

const styles = StyleSheet.create({
  title: { fontSize: 36, fontFamily: fonts.black, color: colors.green, letterSpacing: -0.6, marginTop: 8, marginBottom: 18 },
  stack: { gap: 14 },
  note: { color: colors.muted, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  reading: { alignItems: 'center', gap: 16, paddingVertical: 80 },
  readingText: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 20 },
  store: { color: colors.muted, fontFamily: fonts.bold, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingRight: 12, paddingVertical: 6 },
  rowOff: { opacity: 0.55 },
  checkHit: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingLeft: 6 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: colors.green, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green },
  emoji: { fontFamily: fonts.regular, fontSize: 28 },
  rowText: { flex: 1 },
  nameInput: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.ink, minHeight: 44, paddingVertical: 4 },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, marginBottom: 4 },
});
