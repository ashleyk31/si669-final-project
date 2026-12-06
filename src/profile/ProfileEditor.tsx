import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { MultiChips } from '../kitchen/formParts';
import { useProfile } from '../profile';
import { ALLERGEN_OPTIONS, joinOptions, PREFERENCE_OPTIONS, splitOptions, toggleOption } from './options';
import { colors, fonts } from '../theme';
import { ActionButton } from '../ui';

export function ProfileEditor({ onSaved, onSkip, buttonLabel = 'Save profile' }: { onSaved?: () => void; onSkip?: () => void; buttonLabel?: string }) {
  const { profile, ready, saveProfile } = useProfile();
  const [name, setName] = useState('');
  const [preferences, setPreferences] = useState<string[]>([]);
  const [otherPreferences, setOtherPreferences] = useState('');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [otherAllergens, setOtherAllergens] = useState('');
  const [hideAllergens, setHideAllergens] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!ready) return;
    setName(profile.name);
    const savedPreferences = splitOptions(profile.preferences.split(','), PREFERENCE_OPTIONS.map(option => option.value));
    setPreferences(savedPreferences.selected);
    setOtherPreferences(savedPreferences.other);
    const savedAllergens = splitOptions(profile.allergens, ALLERGEN_OPTIONS.map(option => option.value));
    setAllergens(savedAllergens.selected);
    setOtherAllergens(savedAllergens.other);
    setHideAllergens(profile.hideAllergens);
  }, [ready]);

  async function save() {
    setBusy(true);
    const saved = await saveProfile({ name: name.trim(), preferences: joinOptions(preferences, otherPreferences).join(', '), allergens: joinOptions(allergens, otherAllergens).map(value => value.toLowerCase()), hideAllergens });
    setBusy(false);
    if (saved) {
      setMessage('Profile saved.');
      onSaved?.();
    } else setMessage('Could not save your profile on this device. Try again.');
  }

  return <View style={styles.form}>
    <Text style={styles.label}>Your name <Text style={styles.optional}>optional</Text></Text>
    <TextInput accessibilityLabel="Your name" value={name} onChangeText={setName} placeholder="e.g. Alex" style={styles.input} />
    <Text style={styles.label}>Food preferences <Text style={styles.optional}>optional</Text></Text>
    <MultiChips options={PREFERENCE_OPTIONS} selected={preferences} onToggle={value => setPreferences(current => toggleOption(current, value))} />
    <TextInput accessibilityLabel="Other food preferences" value={otherPreferences} onChangeText={setOtherPreferences} placeholder="Anything else? e.g. no mushrooms" placeholderTextColor="#8A958C" style={styles.input} />
    <Text style={[styles.label, styles.sectionGap]}>Allergens <Text style={styles.optional}>pick all that apply</Text></Text>
    <MultiChips options={ALLERGEN_OPTIONS} selected={allergens} onToggle={value => setAllergens(current => toggleOption(current, value))} />
    <TextInput accessibilityLabel="Other allergens" value={otherAllergens} onChangeText={setOtherAllergens} placeholder="Other allergens, separated by commas" placeholderTextColor="#8A958C" style={styles.input} />
    <View style={styles.switchRow}>
      <View style={styles.switchCopy}><Text style={styles.label}>Hide foods mentioning my allergens</Text><Text style={styles.help}>Applies to Nearby food and recipe ingredients.</Text></View>
      <Switch accessibilityLabel="Hide foods mentioning my allergens" value={hideAllergens} onValueChange={setHideAllergens} trackColor={{ true: colors.green }} />
    </View>
    <Text style={styles.warning}>Allergen information is supplied by neighbors and may be incomplete. Confirm ingredients and cross-contact before eating.</Text>
    {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
    <ActionButton label={busy ? 'Saving…' : buttonLabel} onPress={save} disabled={busy || !ready} />
    {onSkip ? <ActionButton label="Skip for now" secondary onPress={onSkip} /> : null}
  </View>;
}

const styles = StyleSheet.create({
  form: { gap: 12, marginTop: 22, marginBottom: 30 },
  label: { color: colors.ink, fontFamily: fonts.extrabold, fontSize: 15 },
  sectionGap: { marginTop: 10 },
  optional: { color: colors.muted, fontFamily: fonts.regular, fontSize: 12 },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.paper, color: colors.ink, fontFamily: fonts.regular, fontSize: 16, paddingHorizontal: 14 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  switchCopy: { flex: 1, gap: 4 },
  help: { color: colors.muted, fontFamily: fonts.regular, fontSize: 13 },
  warning: { color: colors.muted, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginBottom: 7 },
  message: { color: colors.green, fontFamily: fonts.bold, fontSize: 14 },
});
