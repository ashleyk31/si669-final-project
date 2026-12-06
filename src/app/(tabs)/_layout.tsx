import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import type { ColorValue } from 'react-native';
import { colors, fonts } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;

function tabIcon(outline: IconName, filled: IconName) {
  return ({ focused, color }: { focused: boolean; color: ColorValue }) => <Ionicons name={focused ? filled : outline} size={24} color={color} />;
}

export default function TabsLayout() {
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.green,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.border },
    tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 12 },
  }}>
    <Tabs.Screen name="leftovers" options={{ title: 'Nearby', tabBarIcon: tabIcon('storefront-outline', 'storefront') }} />
    <Tabs.Screen name="inventory" options={{ title: 'My Kitchen', tabBarIcon: tabIcon('basket-outline', 'basket') }} />
    <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person-outline', 'person') }} />
  </Tabs>;
}
