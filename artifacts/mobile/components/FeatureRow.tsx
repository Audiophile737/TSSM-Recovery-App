import React from 'react';
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { useColors } from '@/hooks/useColors';

type FeatureRowProps = {
  title: string;
  detail?: string;
  onPress: () => void;
  accessibilityLabel: string;
  testID: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  background?: string;
};

export function FeatureRow({
  title,
  detail,
  onPress,
  accessibilityLabel,
  testID,
  icon = 'chevron-right',
  background,
}: FeatureRowProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: background ?? colors.card,
          shadowColor: colors.foreground,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={styles.copy}>
        <AppText style={[styles.title, { color: colors.foreground }]}>
          {title}
        </AppText>
        {detail ? (
          <AppText style={[styles.detail, { color: colors.mutedForeground }]}>
            {detail}
          </AppText>
        ) : null}
      </View>
      <Feather name={icon} size={21} color={colors.teal} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 80,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  copy: {
    flex: 1,
    gap: 5,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
  },
  detail: {
    fontSize: 17,
    lineHeight: 22,
  },
});
