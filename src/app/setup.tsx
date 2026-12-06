import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { finishWelcome } from '../onboarding/firstVisit';
import { ProfileEditor } from '../profile/ProfileEditor';
import { colors, fonts } from '../theme';
import { Page } from '../ui';

export default function Setup() {
  async function finish() {
    await finishWelcome();
    router.replace('/leftovers');
  }
  return <Page backTo="/welcome">
    <Text accessibilityRole="header" style={styles.title}>Make PantryShare yours</Text>
    <Text style={styles.subtitle}>Tell us what you like and what foods you need to avoid. You can change this later in Profile.</Text>
    <ProfileEditor buttonLabel="Start browsing" onSaved={finish} onSkip={finish} />
  </Page>;
}

const styles = StyleSheet.create({
  title: { color: colors.green, fontFamily: fonts.black, fontSize: 32, marginTop: 18 },
  subtitle: { color: colors.muted, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, marginTop: 10 },
});
