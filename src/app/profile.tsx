import { StyleSheet, Text } from 'react-native';
import { ProfileEditor } from '../profile/ProfileEditor';
import { colors, fonts } from '../theme';
import { Page } from '../ui';

export default function Profile() {
  return <Page backTo="/leftovers">
    <Text accessibilityRole="header" style={styles.title}>Your profile</Text>
    <Text style={styles.subtitle}>Food preferences and allergens are saved on this device.</Text>
    <ProfileEditor />
  </Page>;
}

const styles = StyleSheet.create({
  title: { color: colors.green, fontFamily: fonts.black, fontSize: 32, marginTop: 18 },
  subtitle: { color: colors.muted, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, marginTop: 10 },
});
