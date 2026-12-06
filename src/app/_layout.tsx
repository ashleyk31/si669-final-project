import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CookListProvider } from '../kitchen/cookList';
import { InventoryProvider } from '../kitchen/store';
import { ListingsProvider } from '../listings';
import { PickupBanner } from '../pickups/Banner';
import { PickupsProvider } from '../pickups/store';
import { ProfileProvider } from '../profile';
import { colors } from '../theme';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, Inter_900Black });
  // Wait for Inter so text doesn't flash in the system font; if loading fails, carry on with the fallback.
  if (!fontsLoaded && !fontError) return null;

  return <ProfileProvider><ListingsProvider>
    <InventoryProvider>
      <CookListProvider>
        <StatusBar style="dark" />
        <PickupsProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
          <PickupBanner />
        </PickupsProvider>
      </CookListProvider>
    </InventoryProvider>
  </ListingsProvider></ProfileProvider>;
}
