import React from 'react';
import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText, AppTextInput } from '@/components/AppText';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useColors } from '@/hooks/useColors';

export default function CompanionScreen() {
  const colors = useColors();

  return (
    <Page crisisSupport scroll={false}>
      <View style={styles.screen}>
        <ScreenHeading title="Companion" />
        <View style={styles.messageArea}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.companion },
            ]}
          >
            <Feather name="message-circle" size={28} color={colors.teal} />
          </View>
          <AppText style={[styles.message, { color: colors.foreground }]}>
            Your TSSM Recovery Companion is an AI guide, not a human or
            clinician. Coming in the next step.
          </AppText>
        </View>
        <AppTextInput
          accessibilityLabel="Message box, unavailable in this step"
          testID="companion-message-disabled"
          editable={false}
          placeholder="Messaging will be available in a later step"
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.input,
            {
              color: colors.mutedForeground,
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 18,
  },
  messageArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 22,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    maxWidth: 330,
    fontSize: 18,
    lineHeight: 28,
    textAlign: 'center',
  },
  input: {
    minHeight: 58,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 16,
            fontSize: 17,
    marginBottom: 5,
  },
});
