import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { useColors } from '@/hooks/useColors';

type ScreenHeadingProps = {
  title: string;
  back?: boolean;
};

export function ScreenHeading({ title, back = false }: ScreenHeadingProps) {
  const colors = useColors();
  const router = useRouter();

  return (
    <View style={styles.row}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          testID="screen-back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="arrow-left" size={22} color={colors.primary} />
        </Pressable>
      ) : null}
      <AppText style={[styles.title, { color: colors.foreground }]}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  title: {
    flex: 1,
    fontSize: 27,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
