import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AppText } from '@/components/AppText';
import { useColors } from '@/hooks/useColors';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';

async function openSupportUrl(url: string, fallbackMessage: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Unable to open', fallbackMessage);
  }
}

export default function CrisisScreen() {
  const colors = useColors();

  return (
    <Page>
      <ScreenHeading title="Urgent support" back />
      <AppText style={[styles.intro, { color: colors.foreground }]}>
        If you are in crisis or thinking about harming yourself, in the US call
        or text 988 (Suicide &amp; Crisis Lifeline, 24/7). Outside the US, visit
        findahelpline.com. For a medical emergency, call your local emergency
        number.
      </AppText>

      <View style={styles.actions}>
        <SupportButton
          label="Call 988"
          detail="Open your phone dialer"
          icon="phone"
          onPress={() =>
            openSupportUrl('tel:988', 'Please call 988 from your phone.')
          }
        />
        <SupportButton
          label="Text 988"
          detail="Open your messaging app"
          icon="message-square"
          onPress={() =>
            openSupportUrl('sms:988', 'Please text 988 from your phone.')
          }
        />
        <SupportButton
          label="Find support outside the US"
          detail="Visit findahelpline.com"
          icon="external-link"
          onPress={() =>
            openSupportUrl(
              'https://findahelpline.com',
              'Visit findahelpline.com in your browser.',
            )
          }
        />
      </View>
    </Page>
  );
}

type SupportButtonProps = {
  label: string;
  detail: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
};

function SupportButton({ label, detail, icon, onPress }: SupportButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${detail}`}
      testID={`support-${label.toLowerCase().replaceAll(' ', '-')}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: colors.card,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <Feather name={icon} size={22} color={colors.teal} />
      <View style={styles.actionCopy}>
        <AppText style={[styles.actionTitle, { color: colors.foreground }]}>
          {label}
        </AppText>
        <AppText style={[styles.actionDetail, { color: colors.mutedForeground }]}>
          {detail}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: 18,
    lineHeight: 29,
  },
  actions: {
    gap: 12,
  },
  action: {
    minHeight: 72,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  actionCopy: {
    flex: 1,
    gap: 4,
  },
  actionTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '600',
  },
  actionDetail: {
    fontSize: 15,
    lineHeight: 20,
  },
});
