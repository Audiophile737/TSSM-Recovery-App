import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Page } from '@/components/Page';
import { useColors } from '@/hooks/useColors';

const feelings = [
  { label: 'Struggling', icon: 'emoticon-sad-outline' as const },
  { label: 'Low', icon: 'emoticon-neutral-outline' as const },
  { label: 'Okay', icon: 'emoticon-outline' as const },
  { label: 'Good', icon: 'emoticon-happy-outline' as const },
  { label: 'Great', icon: 'emoticon-excited-outline' as const },
];

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const [selectedFeeling, setSelectedFeeling] = useState<string | null>(null);

  return (
    <Page crisisSupport>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text style={[styles.brand, { color: colors.teal }]}>
            THE SAFETY SIGNAL METHOD
          </Text>
          <Text style={[styles.welcome, { color: colors.foreground }]}>
            Welcome back, Alex
          </Text>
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
        <Text style={[styles.cardTitle, { color: colors.foreground }]}>
          How are you feeling today?
        </Text>
        <View style={styles.feelings}>
          {feelings.map((feeling) => {
            const isSelected = selectedFeeling === feeling.label;
            return (
              <Pressable
                key={feeling.label}
                accessibilityRole="button"
                accessibilityLabel={`Feeling ${feeling.label}`}
                accessibilityState={{ selected: isSelected }}
                testID={`feeling-${feeling.label.toLowerCase()}`}
                onPress={() => setSelectedFeeling(feeling.label)}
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
                <Text
                  style={[
                    styles.feelingLabel,
                    { color: colors.foreground },
                    isSelected ? styles.selectedLabel : undefined,
                  ]}
                >
                  {feeling.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.optional, { color: colors.mutedForeground }]}>
          Optional — skip anytime
        </Text>
      </View>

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
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>
            TSSM Recovery Companion
          </Text>
          <Text style={[styles.cardDetail, { color: colors.foreground }]}>
            Personalized AI support whenever you need it
          </Text>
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
          <Text style={[styles.eyebrow, { color: colors.teal }]}>
            CONTINUE YOUR PROGRAM
          </Text>
          <Feather name="arrow-up-right" size={20} color={colors.teal} />
        </View>
        <Text style={[styles.programTitle, { color: colors.foreground }]}>
          Why your nervous system creates real symptoms
        </Text>
        <Text style={[styles.cardDetail, { color: colors.mutedForeground }]}>
          Lesson 1 of 3 · Go at your own pace
        </Text>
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
          <Text style={[styles.resetTitle, { color: colors.primaryForeground }]}>
            Safety Signal Reset
          </Text>
          <Text
            style={[styles.resetDetail, { color: colors.primaryForeground }]}
          >
            Support in difficult moments
          </Text>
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
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    textAlign: 'center',
  },
  selectedLabel: {
    fontWeight: '700',
  },
  optional: {
    fontSize: 15,
    lineHeight: 20,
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
