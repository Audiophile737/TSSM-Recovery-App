import React, { useEffect, useRef, useState } from "react";
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { AppText } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";

export type CompanionIntroStage = "welcome" | "tour" | "closing";

type Props = {
  stage: CompanionIntroStage;
  displayName: string;
  saved: boolean;
  onShowMeAround: () => void;
  onJumpRightIn: () => void;
  onSkip: () => void;
  onDone: () => void;
  onOpenPrivacy: () => void;
};

const tourCards = [
  {
    title: "What we can do together",
    text: "I can help you learn The Safety Signal Method, explore practices, and offer personal support as you talk naturally about what you're experiencing. Share only what feels right.",
  },
  {
    title: "An AI guide, not a clinician",
    text: "I'm an AI guide, not a human or clinician. I don't diagnose or replace medical care. If you're in crisis, call or text 988 in the US or visit findahelpline.com outside the US; for a medical emergency, call your local emergency number.",
  },
  {
    title: "Your privacy choices",
    text: (saved: boolean) =>
      saved
        ? "Your conversation is saved because that setting is on. You can change what is kept or shared any time in Privacy & Companion access."
        : "“Not saved” means this conversation is held only in the current app session. What is kept or shared depends on your Privacy & Companion access settings.",
  },
  {
    title: "What I used",
    text: "Under a reply, “What I used” shows which permitted information helped inform it. If none was shared, it says “Just our conversation.”",
  },
];

function ActionButton({
  label,
  onPress,
  primary = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        {
          backgroundColor: primary ? colors.teal : colors.card,
          borderColor: primary ? colors.teal : colors.border,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <AppText
        style={[
          styles.actionText,
          { color: primary ? colors.primaryForeground : colors.foreground },
        ]}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function CompanionIntroduction({
  stage,
  displayName,
  saved,
  onShowMeAround,
  onJumpRightIn,
  onSkip,
  onDone,
  onOpenPrivacy,
}: Props) {
  const colors = useColors();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [pageWidth, setPageWidth] = useState(0);
  const [step, setStep] = useState(0);
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;
  const welcomeText = `Welcome to your Recovery Companion, ${firstName}! I'm here to help you learn and practice The Safety Signal Method, answer your questions, and offer personalized support whenever you need it. Would you like me to show you how we can work together?`;

  useEffect(() => {
    if (stage === "tour") {
      setStep(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [stage]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== pageWidth) setPageWidth(nextWidth);
  };

  const goToStep = (nextStep: number) => {
    const bounded = Math.max(0, Math.min(tourCards.length - 1, nextStep));
    setStep(bounded);
    scrollRef.current?.scrollTo({ x: pageWidth * bounded, animated: true });
  };

  return (
    <View
      accessibilityLabel="Recovery Companion introduction"
      style={[
        styles.card,
        { backgroundColor: colors.companion, borderColor: colors.border },
      ]}
    >
      {stage === "welcome" ? (
        <>
          <ScrollView
            style={styles.welcomeTextArea}
            contentContainerStyle={styles.welcomeTextContent}
            showsVerticalScrollIndicator
          >
            <AppText style={[styles.title, { color: colors.foreground }]}>
              {welcomeText}
            </AppText>
          </ScrollView>
          <View style={styles.actions}>
            <ActionButton
              label="Show me around"
              primary
              onPress={onShowMeAround}
            />
            <ActionButton
              label="I'll jump right in"
              onPress={onJumpRightIn}
            />
          </View>
        </>
      ) : stage === "tour" ? (
        <>
          <View style={styles.tourHeader}>
            <AppText style={[styles.title, { color: colors.foreground }]}>
              A quick introduction
            </AppText>
            <AppText style={[styles.stepCount, { color: colors.mutedForeground }]}>
              {step + 1} of {tourCards.length}
            </AppText>
          </View>
          <View onLayout={handleLayout} style={styles.pagerViewport}>
            {pageWidth > 0 && (
              <ScrollView
                ref={scrollRef}
                horizontal
                pagingEnabled
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                accessibilityLabel="Introduction cards"
                onMomentumScrollEnd={(event) => {
                  const next = Math.round(
                    event.nativeEvent.contentOffset.x / pageWidth,
                  );
                  setStep(Math.max(0, Math.min(tourCards.length - 1, next)));
                }}
              >
                {tourCards.map((card, index) => (
                  <View
                    key={card.title}
                    accessibilityLabel={`Introduction card ${index + 1} of ${tourCards.length}: ${card.title}`}
                    style={[styles.tourPage, { width: pageWidth }]}
                  >
                    <View
                      style={[
                        styles.iconBadge,
                        { backgroundColor: colors.card },
                      ]}
                    >
                      <Feather
                        name={
                          index === 0
                            ? "compass"
                            : index === 1
                              ? "heart"
                              : index === 2
                                ? "shield"
                                : "info"
                        }
                        size={20}
                        color={colors.teal}
                      />
                    </View>
                    <AppText style={[styles.tourTitle, { color: colors.foreground }]}>
                      {card.title}
                    </AppText>
                    <ScrollView
                      style={styles.tourBodyScroll}
                      contentContainerStyle={styles.tourBodyContent}
                      nestedScrollEnabled
                      showsVerticalScrollIndicator
                    >
                      <AppText style={[styles.body, { color: colors.foreground }]}>
                        {typeof card.text === "function"
                          ? card.text(saved)
                          : card.text}
                      </AppText>
                      {index === 2 && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Open Privacy and Companion access settings"
                          onPress={onOpenPrivacy}
                          style={({ pressed }) => [
                            styles.inlineLink,
                            { opacity: pressed ? 0.7 : 1 },
                          ]}
                        >
                          <AppText
                            style={[
                              styles.inlineLinkText,
                              { color: colors.teal },
                            ]}
                          >
                            Privacy &amp; Companion access
                          </AppText>
                          <Feather
                            name="arrow-up-right"
                            size={15}
                            color={colors.teal}
                          />
                        </Pressable>
                      )}
                    </ScrollView>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
          <View style={styles.tourFooter}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Skip the introduction"
              onPress={onSkip}
              style={styles.textAction}
            >
              <AppText style={[styles.textActionLabel, { color: colors.mutedForeground }]}>
                Skip
              </AppText>
            </Pressable>
            <View style={styles.actions}>
              {step > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous introduction card"
                  onPress={() => goToStep(step - 1)}
                  style={[styles.smallAction, { borderColor: colors.border }]}
                >
                  <AppText style={[styles.smallActionLabel, { color: colors.foreground }]}>
                    Back
                  </AppText>
                </Pressable>
              )}
              <ActionButton
                label={step === tourCards.length - 1 ? "Done" : "Next"}
                primary
                onPress={() =>
                  step === tourCards.length - 1
                    ? onDone()
                    : goToStep(step + 1)
                }
              />
            </View>
          </View>
        </>
      ) : (
        <>
          <AppText style={[styles.title, { color: colors.foreground }]}>
            You're all set. Whenever you're ready, type your first message below.
          </AppText>
          <ActionButton label="Start chatting" primary onPress={onDone} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 14,
  },
  welcomeTextArea: {
    flex: 1,
  },
  welcomeTextContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "flex-end",
  },
  actionButton: {
    minHeight: 48,
    minWidth: 112,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
    textAlign: "center",
  },
  tourHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stepCount: {
    fontSize: 14,
    lineHeight: 20,
  },
  pagerViewport: {
    flex: 1,
    width: "100%",
    minHeight: 120,
  },
  tourPage: {
    flex: 1,
    minHeight: 120,
    paddingRight: 4,
    gap: 10,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  tourTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
  },
  tourBodyScroll: {
    flex: 1,
    minHeight: 0,
  },
  tourBodyContent: {
    flexGrow: 1,
    gap: 8,
  },
  inlineLink: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
  },
  inlineLinkText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  tourFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  textAction: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  textActionLabel: {
    fontSize: 15,
    lineHeight: 20,
    textDecorationLine: "underline",
  },
  smallAction: {
    minHeight: 48,
    minWidth: 64,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  smallActionLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
});
