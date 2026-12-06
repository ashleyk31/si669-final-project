import { usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { usePickups } from './store';

const AUTO_DISMISS_MS = 6000;

export function PickupBanner() {
  const { banner, dismissBanner } = usePickups();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(dismissBanner, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banner]);

  if (!banner) return null;

  return (
    <View style={[styles.wrap, { top: insets.top + 8 }]} pointerEvents="box-none">
      <View style={styles.card} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Pressable
          style={styles.body}
          accessibilityRole="button"
          accessibilityLabel={`${banner.text}. Open pickups`}
          onPress={() => {
            dismissBanner();
            if (pathname !== '/pickups') router.push('/pickups');
          }}
        >
          <Text style={styles.text}>{banner.text}</Text>
        </Pressable>
        <Pressable style={styles.close} accessibilityRole="button" accessibilityLabel="Dismiss notification" hitSlop={8} onPress={dismissBanner}>
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 1000, elevation: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.green,
    borderRadius: 14,
    paddingLeft: 16,
    paddingRight: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  body: { flex: 1, paddingVertical: 14 },
  text: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 18 },
});
