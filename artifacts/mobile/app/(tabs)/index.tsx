import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { AppText, AppTextInput } from '@/components/AppText';
import { Page } from '@/components/Page';
import { useColors } from '@/hooks/useColors';
import {
  useCreateCheckin,
  useCreateCompanionConversation,
  useUpdateCheckinReflection,
} from '@workspace/api-client-react';
import {
  CheckinFeeling,
  CheckinPrompt,
  pickCheckinPrompt,
} from '@/data/checkinPrompts';
import { useDemoPersona } from '@/contexts/DemoPersonaContext';
import { useCompanionHandoff } from '@/contexts/CompanionHandoffContext';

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
  const { publish } = useCompanionHandoff();
  const createCheckin = useCreateCheckin();
  const createConversation = useCreateCompanionConversation();
  const updateReflection = useUpdateCheckinReflection();
  const lastPromptIds = useRef<Partial<Record<CheckinFeeling, string>>>({});
  const [selectedFeeling, setSelectedFeeling] = useState<CheckinFeeling | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<CheckinPrompt | null>(null);
  const [reflection, setReflection] = useState('');
  const [showReflectionCard, setShowReflectionCard] = useState(false);
  const [checkinId, setCheckinId] = useState<number | null>(null);
  const [checkinSaveState, setCheckinSaveState] = useState<
    'pending' | 'saved' | 'not-saved' | 'error' | null
  >(null);
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [continuing, setContinuing] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true),
    );
    const hideEvent = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false),
    );
    return () => {
      showEvent.remove();
      hideEvent.remove();
    };
  }, []);

  useEffect(() => {
    setSelectedFeeling(null);
    setSelectedPrompt(null);
    setReflection('');
    setShowReflectionCard(false);
    setCheckinId(null);
    setCheckinSaveState(null);
    setReflectionError(null);
    lastPromptIds.current = {};
  }, [personaId]);

  useFocusEffect(
    useCallback(
      () => () => {
        setSelectedFeeling(null);
        setSelectedPrompt(null);
        setReflection('');
        setShowReflectionCard(false);
        setCheckinId(null);
        setCheckinSaveState(null);
        setReflectionError(null);
        setContinuing(false);
      },
      [],
    ),
  );

  const saveFeeling = (feeling: CheckinFeeling) => {
    const prompt = pickCheckinPrompt(feeling, lastPromptIds.current[feeling]);
    lastPromptIds.current[feeling] = prompt.id;
    setSelectedFeeling(feeling);
    setSelectedPrompt(prompt);
    setShowReflectionCard(true);
    setCheckinId(null);
    setCheckinSaveState('pending');
    setReflectionError(null);
    createCheckin.mutate(
      { data: { feeling } },
      {
        onSuccess: (result) => {
          setCheckinSaveState(result.saved ? 'saved' : 'not-saved');
          setCheckinId(result.checkin?.id ?? null);
        },
        onError: () => setCheckinSaveState('error'),
      },
    );
  };

  const skipReflection = () => {
    Keyboard.dismiss();
    setShowReflectionCard(false);
    setReflection('');
    setReflectionError(null);
  };

  const continueToCompanion = async () => {
    if (
      !selectedFeeling ||
      !selectedPrompt ||
      !showReflectionCard ||
      createCheckin.isPending ||
      continuing
    ) {
      return;
    }
    const message = reflection.trim();
    setContinuing(true);
    setReflectionError(null);
    try {
      if (message && checkinSaveState === 'saved' && checkinId !== null) {
        try {
          const result = await updateReflection.mutateAsync({
            id: checkinId,
            data: { reflection: message, promptId: selectedPrompt.id },
          });
          if (!result.saved) setCheckinSaveState('not-saved');
        } catch {
          setReflectionError(
            "This reflection couldn't be saved, but it will still be shared with your Companion.",
          );
        }
      }

      const conversation = await createConversation.mutateAsync({
        data: { openingPrompt: selectedPrompt.text },
      });
      publish({
        personaId,
        conversationId: conversation.conversationId,
        kept: conversation.kept,
        feeling: selectedFeeling,
        prompt: selectedPrompt,
        reflection: message,
      });
      Keyboard.dismiss();
      router.navigate('/companion');
    } catch {
      setReflectionError(
        "We couldn't open the Companion just now. Your reflection is still here; please try again.",
      );
      setContinuing(false);
    }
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

      {showReflectionCard && selectedFeeling && selectedPrompt && (
        <View
          style={[
            styles.reflectionCard,
            { backgroundColor: colors.card, shadowColor: colors.foreground },
          ]}
        >
          <View style={styles.reflectionHeading}>
            <Feather name="message-circle" size={21} color={colors.teal} />
            <AppText style={[styles.reflectionTitle, { color: colors.foreground }]}>
              Recovery Companion
            </AppText>
          </View>
          <AppText style={[styles.reflectionPrompt, { color: colors.foreground }]}>
            {selectedPrompt.text}
          </AppText>
          <AppTextInput
            accessibilityLabel="Optional check-in reflection"
            accessibilityHint="Your reflection can be shared with the Recovery Companion when you continue."
            testID="checkin-reflection-input"
            value={reflection}
            onChangeText={setReflection}
            multiline
            scrollEnabled
            maxLength={2000}
            placeholder={
              "Share whatever comes to mind…\n\nTaking a moment to reflect on how you're feeling can be a helpful form of journaling. With your permission, these reflections also help me better understand and support you over time."
            }
            placeholderTextColor={colors.mutedForeground}
            textAlignVertical="top"
            style={[
              styles.reflectionInput,
              keyboardVisible ? styles.reflectionInputKeyboard : undefined,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.foreground,
              },
            ]}
          />
          {checkinSaveState === 'not-saved' && (
            <View style={styles.privacyNotice}>
              <AppText style={[styles.privacyNote, { color: colors.mutedForeground }]}>
                Not saved — check-in history is off
              </AppText>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Open Privacy and Companion access"
                onPress={() => router.push('/privacy')}
                style={styles.privacyLink}
              >
                <AppText style={[styles.privacyLinkText, { color: colors.teal }]}>
                  Privacy &amp; Companion access
                </AppText>
              </Pressable>
            </View>
          )}
          {checkinSaveState === 'error' && (
            <AppText
              accessibilityRole="alert"
              style={[styles.privacyNote, { color: colors.mutedForeground }]}
            >
              Couldn't record that check-in. You can still continue.
            </AppText>
          )}
          {reflectionError && (
            <AppText
              accessibilityRole="alert"
              style={[styles.privacyNote, { color: colors.mutedForeground }]}
            >
              {reflectionError}
            </AppText>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Continue reflection with the Recovery Companion"
            testID="continue-checkin-reflection"
            disabled={
              createCheckin.isPending ||
              checkinSaveState === 'pending' ||
              continuing ||
              !selectedPrompt
            }
            onPress={() => void continueToCompanion()}
            style={({ pressed }) => [
              styles.continueButton,
              {
                backgroundColor: colors.teal,
                opacity:
                  createCheckin.isPending ||
                  checkinSaveState === 'pending' ||
                  continuing
                    ? 0.58
                    : pressed
                      ? 0.78
                      : 1,
              },
            ]}
          >
            <AppText style={[styles.continueText, { color: colors.primaryForeground }]}>
              {continuing ? 'Opening Companion…' : 'Continue reflection'}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip reflection. Optional — you can always skip this."
            testID="skip-checkin-reflection"
            onPress={skipReflection}
            style={({ pressed }) => [
              styles.skipButton,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <AppText style={[styles.skipText, { color: colors.mutedForeground }]}>
              Optional — you can always skip this.
            </AppText>
          </Pressable>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="TSSM Recovery Companion. Personalized AI support whenever you need it. Open Companion."
        testID="home-companion-card"
        onPress={() => router.navigate('/companion')}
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
  reflectionCard: {
    padding: 18,
    borderRadius: 22,
    gap: 13,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  reflectionHeading: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  reflectionTitle: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  reflectionPrompt: {
    fontSize: 17,
    lineHeight: 24,
  },
  reflectionInput: {
    minHeight: 150,
    maxHeight: 240,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 17,
    lineHeight: 24,
  },
  reflectionInputKeyboard: {
    minHeight: 108,
    maxHeight: 144,
  },
  privacyNotice: {
    gap: 2,
  },
  privacyNote: {
    fontSize: 14,
    lineHeight: 19,
  },
  privacyLink: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  privacyLinkText: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  continueButton: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  continueText: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    textAlign: 'center',
  },
  skipButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipText: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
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
