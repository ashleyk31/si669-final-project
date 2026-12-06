import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(outline: IconName, filled: IconName) {
  return ({ focused, color }: { focused: boolean; color: ColorValue }) => <Ionicons name={focused ? filled : outline} size={24} color={color} />;
}

export default function TabsLayout() {
  // The default 49 px bar clips Inter's taller line box, so size the bar ourselves and add the home-indicator inset.
  const insets = useSafeAreaInsets();
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.green,
    tabBarInactiveTintColor: colors.muted,
    tabBarLabelPosition: 'below-icon',
    tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.border, height: 66 + insets.bottom, paddingTop: 4, paddingBottom: 4 + insets.bottom },
    tabBarItemStyle: { gap: 2 },
    tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 },
  }}>
    <Tabs.Screen name="leftovers" options={{ title: 'Nearby', tabBarIcon: tabIcon('storefront-outline', 'storefront') }} />
    <Tabs.Screen name="inventory" options={{ title: 'My Kitchen', tabBarIcon: tabIcon('basket-outline', 'basket') }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline', 'person') }} />
  </Tabs>;
}
