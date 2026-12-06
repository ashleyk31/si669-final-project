import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hasSeenWelcome } from '../onboarding/firstVisit';
import { colors, fonts } from '../theme';
import { ActionButton } from '../ui';

export default function Welcome() {
  const [opening, setOpening] = useState(false);
  const pressed = useRef(false);
  const { height } = useWindowDimensions();

  async function browseFood() {
    if (pressed.current) return;
    pressed.current = true;
    setOpening(true);
    if (await hasSeenWelcome()) router.replace('/leftovers');
    else router.replace('/setup');
  }

  return <SafeAreaView style={styles.safe}>
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.intro}>
        <View style={styles.brand} accessible accessibilityLabel="PantryShare" accessibilityRole="header">
          <Ionicons name="leaf" size={28} color={colors.green} />
          <Text style={styles.name}>PantryShare</Text>
        </View>
        <Image source={require('../../assets/onboarding/portion.jpg')} accessible={false}
          resizeMode="cover" style={[styles.photo, { height: Math.min(210, height * 0.23) }]} />
        <Text style={styles.message}>Find free food nearby or share extra groceries and meals with your neighbors.</Text>
        <ActionButton label="Browse nearby food" onPress={browseFood} disabled={opening} />
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 24 },
  intro: { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 22 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  name: { flexShrink: 1, color: colors.green, fontFamily: fonts.black, fontSize: 30, letterSpacing: -0.6 },
  photo: { width: '100%', borderRadius: 18, backgroundColor: colors.orangeSoft },
  message: { fontFamily: fonts.semibold, color: colors.ink, fontSize: 23, lineHeight: 31, letterSpacing: -0.2 },
});
