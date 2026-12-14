import React from 'react';
import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { useColors } from '@/hooks/useColors';

const tabs = [
  { name: 'index', title: 'Home', icon: 'home' as const },
  { name: 'learn', title: 'Learn', icon: 'book-open' as const },
  { name: 'companion', title: 'Companion', icon: 'message-circle' as const },
  { name: 'practice', title: 'Practice', icon: 'wind' as const },
];

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === 'web';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarAllowFontScaling: true,
        tabBarStyle: {
          height: isWeb ? 84 : 62 + insets.bottom,
          paddingTop: 7,
          paddingBottom: isWeb ? 0 : insets.bottom,
          backgroundColor: colors.card,
          borderTopWidth: isWeb ? 1 : StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
          elevation: 0,
        },
        tabBarBackground: () => (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.card },
            ]}
          />
        ),
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarAccessibilityLabel: `${tab.title} tab`,
            tabBarHideOnKeyboard:
              tab.name === 'companion' || tab.name === 'index',
            tabBarLabel: ({ color }) => (
              <AppText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{
                  color:
                    typeof color === 'string'
                      ? color
                      : colors.mutedForeground,
                  fontSize: 12,
                  fontWeight: '600',
                  textAlign: 'center',
                }}
              >
                {tab.title}
              </AppText>
            ),
            tabBarIcon: ({ color, size }) => (
              <Feather
                name={tab.icon}
                size={size ?? 22}
                color={
                  typeof color === 'string' ? color : colors.mutedForeground
                }
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
