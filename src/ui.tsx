import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts } from './theme';

type BackDestination = '/welcome' | '/leftovers' | '/inventory';

export function BackButton({ fallback }: { fallback: BackDestination }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel="Go back"
    accessibilityHint="Returns to the previous page"
    onPress={() => router.canGoBack() ? router.back() : router.replace(fallback)}
    style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
  >
    <Ionicons name="arrow-back" size={24} color={colors.green} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
  </Pressable>;
}

export function Page({ children, backTo, scroll = true, tab = false }: { children: React.ReactNode; backTo?: BackDestination; scroll?: boolean; tab?: boolean }) {
  const compact = useWindowDimensions().width < 380;
  const body = <View style={styles.inner}>{children}</View>;
  return <SafeAreaView style={styles.safe} edges={tab ? ['top'] : ['top', 'bottom']}>
    <View style={styles.header}>
      <Text accessibilityRole="header" accessibilityLabel="PantryShare" style={styles.brand}>{compact ? '✳' : '✳  pantryshare'}</Text>
    </View>
    {backTo ? <View style={styles.backRow}><BackButton fallback={backTo} /></View> : null}
    {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>{body}</ScrollView> : body}
  </SafeAreaView>;
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function ActionButton({ label, onPress, icon, secondary = false, disabled = false }: { label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, secondary ? styles.secondary : styles.primary, pressed && { opacity: 0.82 }, disabled && { opacity: 0.5 }]}>
    <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{label}</Text>
    {icon ? <Ionicons name={icon} size={18} color={secondary ? colors.green : '#fff'} /> : null}
  </Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  backRow: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 6 },
  backButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border },
  backButtonPressed: { backgroundColor: colors.greenSoft },
  header: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: colors.green, fontFamily: fonts.black, fontSize: 23, letterSpacing: -0.4 },
  scroll: { paddingBottom: 38 },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 22 },
  eyebrow: { color: '#947144', fontSize: 11, fontFamily: fonts.extrabold, letterSpacing: 2.2, textTransform: 'uppercase' },
  button: { borderRadius: 17, minHeight: 56, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 13 },
  primary: { backgroundColor: colors.green },
  secondary: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.green },
  buttonText: { color: '#fff', fontSize: 16, fontFamily: fonts.extrabold },
  secondaryText: { color: colors.green },
});
