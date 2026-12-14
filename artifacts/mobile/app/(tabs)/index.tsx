import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Page } from '@/components/Page';
import { useColors } from '@/hooks/useColors';
import { useCreateCheckin } from '@workspace/api-client-react';
import {
  CheckinFeeling,
  pickCheckinPrompt,
} from '@/data/checkinPrompts';
import { useDemoPersona } from '@/contexts/DemoPersonaContext';

const feelings = [
  { label: 'Struggling', value: 'struggling', icon: 'emoticon-sad-outline' as const },
  { label: 'Low', value: 'low', icon: 'emoticon-neutral-outline' as const },
  { label: 'Okay', value: 'okay', icon: 'emoticon-outline' as const },
  { label: 'Good', value: 'good', icon: 'emoticon-happy-outline' as const },
  { label: 'Great', value: 'great', icon: 'emoticon-excited-outline' as const },
];

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { displayName, personaId } = useDemoPersona();
  const createCheckin = useCreateCheckin();
  const lastPromptIds = useRef<Partial<Record<CheckinFeeling, string>>>({});
  const [selectedFeeling, setSelectedFeeling] = useState<CheckinFeeling | null>(null);
  const [checkinSaveState, setCheckinSaveState] = useState<
    'pending' | 'saved' | 'not-saved' | 'error' | null
  >(null);

  useEffect(() => {
    setSelectedFeeling(null);
    setCheckinSaveState(null);
    lastPromptIds.current = {};
  }, [personaId]);

  const saveFeeling = (feeling: CheckinFeeling) => {
    const prompt = pickCheckinPrompt(feeling, lastPromptIds.current[feeling]);
    lastPromptIds.current[feeling] = prompt.id;
    setSelectedFeeling(feeling);
    setCheckinSaveState('pending');
    createCheckin.mutate(
      { data: { feeling } },
      {
        onSuccess: (result) => {
          setCheckinSaveState(result.saved ? 'saved' : 'not-saved');
          router.push({
            pathname: '/checkin/reflect',
            params: {
              feeling,
              promptId: prompt.id,
              checkinId: result.checkin?.id
                ? String(result.checkin.id)
                : undefined,
              checkinState: result.saved ? 'saved' : 'not-saved',
            },
          });
        },
        onError: () => {
          setCheckinSaveState('error');
          router.push({
            pathname: '/checkin/reflect',
            params: { feeling, promptId: prompt.id, checkinState: 'error' },
          });
        },
      },
    );
  };

  return (
    <Page crisisSupport keyboardAware>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <AppText style={[styles.brand, { color: colors.teal }]}>
            THE SAFETY SIGNAL METHOD
          </AppText>
          <AppText style={[styles.welcome, { color: colors.foreground }]}>
            Welcome back, {displayName}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Profile and Settings"
          testID="open-profile"
          onPress={() => router.push('/profile')}
          style={({ pressed }) => [
            styles.profileButton,
            { backgroundColor: colors.card, opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <Feather name="user" size={22} color={colors.primary} />
        </Pressable>
      </View>

      <View
        style={[
          styles.checkInCard,
          { backgroundColor: colors.card, shadowColor: colors.foreground },
        ]}
      >
        <AppText style={[styles.cardTitle, { color: colors.foreground }]}>
          How are you feeling today?
        </AppText>
        <View style={styles.feelings}>
          {feelings.map((feeling) => {
            const isSelected = selectedFeeling === feeling.value;
            return (
              <Pressable
                key={feeling.label}
                accessibilityRole="button"
                accessibilityLabel={`Feeling ${feeling.label}`}
                accessibilityState={{ selected: isSelected }}
                disabled={createCheckin.isPending}
                testID={`feeling-${feeling.label.toLowerCase()}`}
                onPress={() => saveFeeling(feeling.value as CheckinFeeling)}
                style={({ pressed }) => [
                  styles.feeling,
                  {
                    backgroundColor: isSelected ? colors.accent : 'transparent',
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={feeling.icon}
                  size={30}
                  color={isSelected ? colors.primary : colors.teal}
                />
                <AppText
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.65}
                  style={[
                    styles.feelingLabel,
                    { color: colors.foreground },
                    isSelected ? styles.selectedLabel : undefined,
                  ]}
                >
                  {feeling.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <AppText style={[styles.optional, { color: colors.mutedForeground }]}>
          Optional — skip anytime
        </AppText>
      </View>

      {selectedFeeling && checkinSaveState === 'saved' && (
        <AppText
          accessibilityLiveRegion="polite"
          style={[styles.checkinFeedback, { color: colors.mutedForeground }]}
        >
          Noted, thank you
        </AppText>
      )}
      {selectedFeeling && checkinSaveState === 'not-saved' && (
        <View style={styles.homePrivacyNotice}>
          <AppText
            accessibilityLiveRegion="polite"
            style={[styles.checkinFeedback, { color: colors.mutedForeground }]}
          >
            Not saved — check-in history is off
          </AppText>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Open Privacy and Companion access"
            onPress={() => router.push('/privacy')}
            style={styles.homePrivacyLink}
          >
            <AppText style={[styles.privacyLinkText, { color: colors.teal }]}>
              Privacy &amp; Companion access
            </AppText>
          </Pressable>
        </View>
      )}
      {selectedFeeling && checkinSaveState === 'error' && (
        <AppText
          accessibilityRole="alert"
          style={[styles.checkinFeedback, { color: colors.mutedForeground }]}
        >
          Couldn't record that check-in. You can still continue.
        </AppText>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="TSSM Recovery Companion. Personalized AI support whenever you need it. Open Companion."
        testID="home-companion-card"
        onPress={() =>
          router.push({ pathname: '/companion/chat', params: { from: 'home' } })
        }
        style={({ pressed }) => [
          styles.companionCard,
          {
            backgroundColor: colors.companion,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: colors.card }]}>
          <Feather name="message-circle" size={23} color={colors.teal} />
        </View>
        <View style={styles.cardCopy}>
          <AppText style={[styles.cardTitle, { color: colors.foreground }]}>
            TSSM Recovery Companion
          </AppText>
          <AppText style={[styles.cardDetail, { color: colors.foreground }]}>
            Personalized AI support whenever you need it
          </AppText>
        </View>
        <Feather name="chevron-right" size={22} color={colors.primary} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Continue your program: Why your nervous system creates real symptoms, lesson 1 of 3"
        testID="continue-program-card"
        onPress={() =>
          router.push({
            pathname: '/lesson/[id]',
            params: { id: 'why-neuro' },
          })
        }
        style={({ pressed }) => [
          styles.programCard,
          {
            backgroundColor: colors.card,
            shadowColor: colors.foreground,
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <View style={styles.programHeader}>
          <AppText style={[styles.eyebrow, { color: colors.teal }]}>
            CONTINUE YOUR PROGRAM
          </AppText>
          <Feather name="arrow-up-right" size={20} color={colors.teal} />
        </View>
        <AppText style={[styles.programTitle, { color: colors.foreground }]}>
          Why your nervous system creates real symptoms
        </AppText>
        <AppText style={[styles.cardDetail, { color: colors.mutedForeground }]}>
          Lesson 1 of 3 · Go at your own pace
        </AppText>
        <View
          accessibilityLabel="Program progress, one of three lessons"
          accessibilityRole="progressbar"
          style={[styles.progressTrack, { backgroundColor: colors.muted }]}
        >
          <View
            style={[
              styles.progressFill,
              { backgroundColor: colors.gentleGreen },
            ]}
          />
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Safety Signal Reset. Support in difficult moments."
        testID="safety-signal-reset-card"
        onPress={() =>
          router.push({
            pathname: '/practice/[id]',
            params: { id: 'safety-signal-reset' },
          })
        }
        style={({ pressed }) => [
          styles.resetCard,
          {
            backgroundColor: colors.primary,
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <View style={styles.resetCopy}>
          <AppText style={[styles.resetTitle, { color: colors.primaryForeground }]}>
            Safety Signal Reset
          </AppText>
          <AppText
            style={[styles.resetDetail, { color: colors.primaryForeground }]}
          >
            Support in difficult moments
          </AppText>
        </View>
        <Feather name="arrow-right" size={23} color={colors.primaryForeground} />
      </Pressable>
    </Page>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greeting: {
    flex: 1,
    gap: 5,
  },
  brand: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  welcome: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkInCard: {
    padding: 18,
    borderRadius: 22,
    gap: 13,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  feelings: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 2,
  },
  feeling: {
    flex: 1,
    minHeight: 62,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  feelingLabel: {
    fontSize: 9,
    lineHeight: 14,
    fontWeight: '500',
    letterSpacing: -0.15,
    textAlign: 'center',
  },
  selectedLabel: {
    fontWeight: '700',
  },
  optional: {
    fontSize: 15,
    lineHeight: 20,
  },
  checkinFeedback: {
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 4,
  },
  homePrivacyNotice: {
    gap: 2,
  },
  homePrivacyLink: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 4,
  },
  privacyLinkText: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  companionCard: {
    minHeight: 112,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    flex: 1,
    gap: 5,
  },
  cardDetail: {
    fontSize: 17,
    lineHeight: 22,
  },
  programCard: {
    minHeight: 158,
    padding: 20,
    borderRadius: 22,
    gap: 9,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  programHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  programTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    width: '34%',
    height: '100%',
    borderRadius: 4,
  },
  resetCard: {
    minHeight: 82,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  resetCopy: {
    flex: 1,
    gap: 4,
  },
  resetTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  resetDetail: {
    fontSize: 17,
    lineHeight: 22,
  },
});
