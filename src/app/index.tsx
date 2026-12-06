// Placeholder entry route: the app opens straight on My Kitchen.
// A teammate is building onboarding; replace this file with that screen.
import { Redirect } from 'expo-router';

export default function Index() {
  return <Redirect href="/inventory" />;
}
