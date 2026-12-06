import { Ionicons } from '@expo/vector-icons';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { createScanGate, isPlausibleBarcode, lookupBarcode } from '../kitchen/barcode';
import { formStyles } from '../kitchen/formParts';
import { defaultLocation, guessFoodType, FOOD_TYPES, FoodType } from '../kitchen/shelfLife';
import { useInventory } from '../kitchen/store';
import { colors, fonts } from '../theme';
import { ActionButton, Eyebrow, Page } from '../ui';

export default function Scan() {
  const [permission, requestPermission] = useCameraPermissions();
  const { setDraft } = useInventory();
  const [typed, setTyped] = useState('');
  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  // Only the first scan counts; this screen closes right after the lookup, so the gate never reopens.
  const gate = useRef(createScanGate()).current;

  async function lookUp(code: string) {
    if (!gate.tryEnter()) return;
    setMessage('');
    setStatus(`Looking up ${code}…`);
    const product = await lookupBarcode(code);
    if (product) {
      const type: FoodType = FOOD_TYPES.find(t => t === product.foodType) ?? guessFoodType(product.name);
      setDraft({ name: product.name, quantity: product.quantity, foodType: type, location: defaultLocation(type), barcode: product.barcode });
    } else {
      setDraft({ barcode: code.trim(), notFound: true });
    }
    if (router.canGoBack()) router.back();
    else router.replace('/inventory');
  }

  function onScanned(result: BarcodeScanningResult) {
    if (result.data) lookUp(result.data);
  }

  function submitTyped() {
    const code = typed.trim();
    if (!isPlausibleBarcode(code)) return setMessage('Barcodes are 8, 12 or 13 digits.');
    lookUp(code);
  }

  return <Page>
    <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/inventory')} style={styles.back}>
      <Ionicons name="arrow-back" size={18} color={colors.green} /><Text style={styles.backText}>Back</Text>
    </Pressable>
    <Eyebrow>ADD FOOD</Eyebrow>
    <Text style={styles.title}>Scan a barcode</Text>

    <View style={styles.frame}>
      {permission?.granted
        ? <CameraView style={StyleSheet.absoluteFill} facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={status ? undefined : onScanned} />
        : <View style={styles.permission}>
            <Ionicons name="camera-outline" size={40} color={colors.green} />
            {permission && !permission.canAskAgain
              ? <Text style={styles.permissionText}>Camera access is off. You can type the barcode instead.</Text>
              : <ActionButton label="Allow camera" icon="camera-outline" onPress={requestPermission} />}
          </View>}
      {status ? <View style={styles.status}><Text style={styles.statusText}>{status}</Text></View> : null}
    </View>
    <Text style={styles.hint}>Point at the barcode on a can or package.</Text>

    <View style={styles.manual}>
      <Text style={styles.label}>Enter barcode number</Text>
      <View style={styles.manualRow}>
        <TextInput accessibilityLabel="Barcode number" value={typed} onChangeText={setTyped} placeholder="8–13 digits" placeholderTextColor="#8A958C"
          keyboardType="number-pad" style={styles.input} onSubmitEditing={submitTyped} />
        <Pressable accessibilityRole="button" onPress={submitTyped} disabled={Boolean(status)} style={styles.lookUp}><Text style={styles.lookUpText}>Look up</Text></Pressable>
      </View>
      {message ? <Text accessibilityRole="alert" style={formStyles.error}>{message}</Text> : null}
    </View>
  </Page>;
}

const styles = StyleSheet.create({
  back: { marginTop: 6, marginBottom: 22, flexDirection: 'row', alignItems: 'center', gap: 7 },
  backText: { color: colors.green, fontFamily: fonts.bold, fontSize: 15 },
  title: { fontSize: 36, fontFamily: fonts.black, color: colors.green, letterSpacing: -1.6, marginTop: 8, marginBottom: 18 },
  frame: { height: 300, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.greenSoft, borderWidth: 3, borderColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  permission: { alignItems: 'center', gap: 14, padding: 20 },
  permissionText: { color: colors.green, fontSize: 16, fontFamily: fonts.bold, textAlign: 'center', lineHeight: 22 },
  status: { position: 'absolute', bottom: 16, left: 16, right: 16, backgroundColor: 'rgba(23, 62, 43, 0.9)', borderRadius: 14, padding: 12 },
  statusText: { color: '#fff', fontSize: 16, fontFamily: fonts.extrabold, textAlign: 'center' },
  hint: { fontFamily: fonts.regular, color: colors.muted, fontSize: 15, textAlign: 'center', marginTop: 10 },
  manual: { marginTop: 26, backgroundColor: colors.paper, borderRadius: 20, padding: 18, gap: 10 },
  label: { color: colors.ink, fontSize: 16, fontFamily: fonts.extrabold },
  manualRow: { flexDirection: 'row', gap: 10 },
  input: { fontFamily: fonts.regular, flex: 1, minWidth: 0, width: '100%', borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 15, paddingVertical: 12, fontSize: 18, color: colors.ink, backgroundColor: '#FCFDF9' },
  lookUp: { backgroundColor: colors.green, borderRadius: 13, paddingHorizontal: 18, flexShrink: 0, justifyContent: 'center' },
  lookUpText: { color: '#fff', fontFamily: fonts.extrabold, fontSize: 16 },
});
