import React from 'react';
import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useColors } from '@/hooks/useColors';

const settings = [
  { title: 'Privacy & Companion access', icon: 'shield' as const },
  { title: 'Text size', icon: 'type' as const },
  { title: 'Energy today (low / medium / good)', icon: 'battery' as const },
  { title: 'About', icon: 'info' as const },
  {
    title: 'Appearance: Light (Dark and Match device coming later)',
    icon: 'sun' as const,
  },
];

export default function ProfileScreen() {
  const colors = useColors();

  return (
    <Page>
      <ScreenHeading title="Profile & Settings" back />
      <AppText style={[styles.description, { color: colors.mutedForeground }]}>
        Settings will be available in a later step.
      </AppText>
      <View style={styles.list}>
        {settings.map((setting) => (
          <View
            key={setting.title}
            accessible
            accessibilityLabel={`${setting.title}, placeholder`}
            style={[
              styles.row,
              {
                backgroundColor: colors.card,
                shadowColor: colors.foreground,
              },
            ]}
          >
            <Feather name={setting.icon} size={21} color={colors.teal} />
            <AppText style={[styles.rowText, { color: colors.foreground }]}>
              {setting.title}
            </AppText>
            <Feather
              name="chevron-right"
              size={20}
              color={colors.mutedForeground}
            />
          </View>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  description: {
    fontSize: 17,
    lineHeight: 24,
  },
  list: {
    gap: 12,
  },
  row: {
    minHeight: 70,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 1,
  },
  rowText: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '500',
  },
});
