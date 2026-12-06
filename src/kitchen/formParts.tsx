import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '../theme';

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  helper?: string;
  optional?: boolean;
  multiline?: boolean;
  dateLike?: boolean;
};

export function Field({ label, value, onChangeText, placeholder, helper, optional, multiline, dateLike }: FieldProps) {
  return <View>
    <Text style={styles.label}>{label} {optional ? <Text style={styles.optional}>optional</Text> : null}</Text>
    <TextInput accessibilityLabel={label} style={[styles.input, multiline && styles.multiline]} value={value} onChangeText={onChangeText}
      placeholder={placeholder} placeholderTextColor="#8A958C" multiline={multiline}
      keyboardType={dateLike ? 'numbers-and-punctuation' : 'default'} autoCapitalize={dateLike ? 'none' : 'sentences'} />
    {helper ? <Text style={styles.helper}>{helper}</Text> : null}
  </View>;
}

export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return <View>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.chips}>
      {options.map(option => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: value === option }} onPress={() => onChange(option)} style={[styles.chip, value === option && styles.chipSelected]}>
        <Text style={[styles.chipText, value === option && styles.chipTextSelected]}>{option}</Text>
      </Pressable>)}
    </View>
  </View>;
}

/** Multi-select chips without a label; a checkmark shows each picked option. */
export function MultiChips({ options, selected, onToggle, accessibilityHint }: { options: readonly { value: string; label: string }[]; selected: string[]; onToggle: (value: string) => void; accessibilityHint?: string }) {
  return <View style={styles.chips}>
    {options.map(({ value, label }) => {
      const on = selected.includes(value);
      return <Pressable key={value} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityHint={accessibilityHint} onPress={() => onToggle(value)} style={[styles.chip, styles.multiChip, on && styles.chipSelected]}>
        {on ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
        <Text style={[styles.chipText, on && styles.chipTextSelected]}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

export const formStyles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 15, lineHeight: 21, fontFamily: fonts.semibold },
  banner: { backgroundColor: colors.orangeSoft, borderRadius: 14, padding: 14, color: '#7A4A20', fontSize: 15, fontFamily: fonts.bold, lineHeight: 21 },
});

const styles = StyleSheet.create({
  label: { color: colors.ink, fontSize: 16, fontFamily: fonts.extrabold, marginBottom: 9 },
  optional: { color: colors.muted, fontFamily: fonts.medium, fontSize: 13 },
  input: { fontFamily: fonts.regular, borderWidth: 1, borderColor: colors.border, borderRadius: 13, paddingHorizontal: 15, paddingVertical: 13, fontSize: 17, color: colors.ink, backgroundColor: '#FCFDF9', minHeight: 50 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  helper: { fontFamily: fonts.regular, color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 6 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff' },
  multiChip: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 },
  chipSelected: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { color: colors.green, fontFamily: fonts.bold, fontSize: 14 },
  chipTextSelected: { color: '#fff' },
});
