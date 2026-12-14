import React from 'react';
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  getGetCompanionIntroQueryKey,
  useUpdateCompanionIntro,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { AppText } from '@/components/AppText';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useColors } from '@/hooks/useColors';
import { useDemoPersona } from '@/contexts/DemoPersonaContext';

const settings = [
  {
    title: 'Privacy & Companion access',
    icon: 'shield',
    route: '/privacy',
  },
  {
    title: 'Check-in history',
    icon: 'clock',
    route: '/check-in-history',
  },
  { title: 'Text size', icon: 'type' as const },
  { title: 'Energy today (low / medium / good)', icon: 'battery' as const },
  { title: 'About', icon: 'info' as const },
  {
    title: 'Appearance: Light (Dark and Match device coming later)',
    icon: 'sun' as const,
  },
] as const;

export default function ProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateIntro = useUpdateCompanionIntro();
  const { personaId, personas, selectPersona, selectionError } = useDemoPersona();
  const [introResetError, setIntroResetError] = React.useState<string | null>(null);

  const showCompanionIntroAgain = async () => {
    setIntroResetError(null);
    try {
      await updateIntro.mutateAsync({ data: { seen: false } });
      await queryClient.invalidateQueries({
        queryKey: getGetCompanionIntroQueryKey(),
      });
      router.push({ pathname: '/companion/chat', params: { from: 'profile' } });
    } catch {
      setIntroResetError("Couldn't reset the introduction. Please try again.");
    }
  };

  return (
    <Page>
      <ScreenHeading title="Profile & Settings" back />
      <AppText style={[styles.description, { color: colors.mutedForeground }]}>
        Choose what is kept and what your Recovery Companion can use.
      </AppText>
      <View style={styles.list}>
        {settings.map((setting) => {
          const rowStyle = [
            styles.row,
            {
              backgroundColor: colors.card,
              shadowColor: colors.foreground,
            },
          ];
          const contents = (
            <>
              <Feather name={setting.icon} size={21} color={colors.teal} />
              <AppText style={[styles.rowText, { color: colors.foreground }]}>
                {setting.title}
              </AppText>
              <Feather
                name="chevron-right"
                size={20}
                color={colors.mutedForeground}
              />
            </>
          );
          return 'route' in setting ? (
            <Pressable
              key={setting.title}
              accessibilityRole="button"
              accessibilityLabel={`Open ${setting.title}`}
              testID={
                setting.title === 'Check-in history'
                  ? 'check-in-history-link'
                  : 'privacy-settings-link'
              }
              onPress={() => router.push(setting.route)}
              style={({ pressed }) => [
                rowStyle,
                { opacity: pressed ? 0.75 : 1 },
              ]}
            >
              {contents}
            </Pressable>
          ) : (
            <View
              key={setting.title}
              accessible
              accessibilityLabel={`${setting.title}, placeholder`}
              style={rowStyle}
            >
              {contents}
            </View>
          );
        })}
      </View>
      <View style={styles.personaSection}>
        <AppText style={[styles.personaTitle, { color: colors.foreground }]}>
          Demo persona
        </AppText>
        <AppText style={[styles.description, { color: colors.mutedForeground }]}>
          Switch between fictional sample accounts.
        </AppText>
        <View style={styles.personaChoices}>
          {personas.map((persona) => {
            const selected = persona.id === personaId;
            return (
              <Pressable
                key={persona.id}
                accessibilityRole="button"
                accessibilityLabel={`Select ${persona.displayName} demo persona`}
                accessibilityState={{ selected }}
                testID={`demo-persona-${persona.id}`}
                onPress={() => void selectPersona(persona.id)}
                style={({ pressed }) => [
                  styles.personaChoice,
                  {
                    backgroundColor: selected ? colors.accent : colors.card,
                    borderColor: selected ? colors.teal : colors.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <AppText
                  style={[
                    styles.personaChoiceText,
                    { color: colors.foreground },
                  ]}
                >
                  {persona.displayName}
                </AppText>
                {selected && <Feather name="check" size={19} color={colors.teal} />}
              </Pressable>
            );
          })}
        </View>
        {selectionError && (
          <AppText style={[styles.errorText, { color: colors.destructive }]}>
            {selectionError}
          </AppText>
        )}
        {__DEV__ && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show Companion introduction again for the selected demo persona"
            testID="reset-companion-intro"
            disabled={updateIntro.isPending}
            onPress={() => void showCompanionIntroAgain()}
            style={({ pressed }) => [
              styles.replayIntroButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: updateIntro.isPending ? 0.55 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <Feather name="refresh-cw" size={18} color={colors.teal} />
            <AppText style={[styles.replayIntroText, { color: colors.foreground }]}>
              Show Companion intro again
            </AppText>
          </Pressable>
        )}
        {introResetError && (
          <AppText style={[styles.errorText, { color: colors.destructive }]}>
            {introResetError}
          </AppText>
        )}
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
  personaSection: {
    gap: 10,
  },
  personaTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  personaChoices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  personaChoice: {
    flex: 1,
    minWidth: 96,
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  personaChoiceText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  replayIntroButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  replayIntroText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 15,
    lineHeight: 21,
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
