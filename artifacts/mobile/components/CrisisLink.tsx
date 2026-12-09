import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';

export function CrisisLink() {
  const router = useRouter();
  const colors = useColors();

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Need urgent help? Open crisis support information"
        testID="crisis-support-link"
        onPress={() => router.push('/crisis')}
        style={({ pressed }) => [
          styles.link,
          { opacity: pressed ? 0.68 : 1 },
        ]}
      >
        <Text style={[styles.text, { color: colors.primary }]}>
          Need urgent help?
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 22,
    paddingBottom: 4,
  },
  link: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
