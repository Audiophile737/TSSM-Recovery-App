import React, { useEffect, useMemo, useRef, useState } from "react";
import { Feather } from "@expo/vector-icons";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useCreateCompanionConversation,
  useUpdateCheckinReflection,
} from "@workspace/api-client-react";
import { AppText, AppTextInput } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";
import { useDemoPersona } from "@/contexts/DemoPersonaContext";
import { useCompanionHandoff } from "@/contexts/CompanionHandoffContext";
import {
  checkinPrompts,
  type CheckinFeeling,
  type CheckinPrompt,
} from "@/data/checkinPrompts";
import {
  calculateReflectionInputLayout,
  estimateReflectionContentHeight,
  REFLECTION_CAPTION,
  REFLECTION_CONTINUE_LABEL,
} from "@/utils/reflection-layout";

type SaveState = "saved" | "not-saved" | "error";

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isCheckinFeeling(value: string | undefined): value is CheckinFeeling {
  return (
    value === "struggling" ||
    value === "low" ||
    value === "okay" ||
    value === "good" ||
    value === "great"
  );
}

function titleForFeeling(feeling: CheckinFeeling): string {
  return feeling.charAt(0).toUpperCase() + feeling.slice(1);
}

export default function CheckinReflectionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { personaId } = useDemoPersona();
  const { publish } = useCompanionHandoff();
  const params = useLocalSearchParams<{
    feeling?: string | string[];
    promptId?: string | string[];
    checkinId?: string | string[];
    checkinState?: string | string[];
  }>();
  const feelingParam = firstValue(params.feeling);
  const promptId = firstValue(params.promptId);
  const checkinIdText = firstValue(params.checkinId);
  const checkinStateParam = firstValue(params.checkinState);
  const feeling = isCheckinFeeling(feelingParam) ? feelingParam : null;
  const prompt: CheckinPrompt | null = useMemo(() => {
    if (!feeling) return null;
    return (
      checkinPrompts[feeling].find((candidate) => candidate.id === promptId) ??
      checkinPrompts[feeling][0] ??
      null
    );
  }, [feeling, promptId]);
  const [reflection, setReflection] = useState("");
  const [checkinSaveState, setCheckinSaveState] = useState<SaveState>(
    checkinStateParam === "saved"
      ? "saved"
      : checkinStateParam === "error"
        ? "error"
        : "not-saved",
  );
  const [error, setError] = useState<string | null>(null);
  const [continuing, setContinuing] = useState(false);
  const [createdConversation, setCreatedConversation] = useState<{
    conversationId: string;
    kept: boolean;
  } | null>(null);
  const updateReflection = useUpdateCheckinReflection();
  const createConversation = useCreateCompanionConversation();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [bodyHeight, setBodyHeight] = useState(0);
  const [actionsHeight, setActionsHeight] = useState(0);
  const [measuredInputContentHeight, setMeasuredInputContentHeight] = useState(0);
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const inputContentHeight =
    Platform.OS === "web"
      ? estimateReflectionContentHeight(
          reflection,
          Math.max(120, windowWidth - 66),
          fontScale,
        )
      : measuredInputContentHeight;
  const inputLayout = useMemo(
    () =>
      calculateReflectionInputLayout({
        bodyHeight,
        actionsHeight,
        contentHeight: inputContentHeight,
      }),
    [actionsHeight, bodyHeight, inputContentHeight],
  );

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const parsedCheckinId = Number(checkinIdText);
  const checkinId =
    Number.isSafeInteger(parsedCheckinId) && parsedCheckinId > 0
      ? parsedCheckinId
      : null;
  const webInsets =
    Platform.OS === "web"
      ? {
          paddingTop: Math.max(67, insets.top),
          paddingBottom: 34,
        }
      : undefined;

  const returnHome = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const continueToCompanion = async () => {
    if (!feeling || !prompt || continuing) return;
    setContinuing(true);
    setError(null);
    const message = reflection.trim();
    let nextSaveState = checkinSaveState;

    if (message && checkinSaveState === "saved" && checkinId !== null) {
      try {
        const result = await updateReflection.mutateAsync({
          id: checkinId,
          data: { reflection: message, promptId: prompt.id },
        });
        nextSaveState = result.saved ? "saved" : "not-saved";
        setCheckinSaveState(nextSaveState);
      } catch {
        setError(
          "This reflection couldn't be saved yet. Your words are still here; please try again.",
        );
        setContinuing(false);
        return;
      }
    }

    try {
      const conversation =
        createdConversation ??
        (await createConversation.mutateAsync({
          data: { openingPrompt: prompt.text },
        }));
      setCreatedConversation(conversation);
      publish({
        personaId,
        conversationId: conversation.conversationId,
        kept: conversation.kept,
        feeling,
        prompt,
        reflection: message,
      });
      router.replace({
        pathname: "/companion/chat",
        params: { from: "reflection" },
      });
    } catch {
      setError(
        "We couldn't open the Companion just now. Your reflection is still here; please try again.",
      );
      setContinuing(false);
    }
  };

  if (!feeling || !prompt) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={[
          styles.root,
          { backgroundColor: colors.background },
          webInsets,
        ]}
      >
        <View style={styles.invalidState}>
          <AppText style={[styles.invalidText, { color: colors.foreground }]}>
            This check-in couldn't be opened.
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Return to Home"
            onPress={() => router.replace("/")}
            style={[styles.primaryButton, { backgroundColor: colors.teal }]}
          >
            <AppText style={[styles.primaryButtonText, { color: colors.primaryForeground }]}>
              Return to Home
            </AppText>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        styles.root,
        { backgroundColor: colors.background },
        webInsets,
      ]}
    >
      <View style={styles.page}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close reflection and return Home"
            testID="close-checkin-reflection"
            onPress={returnHome}
            style={({ pressed }) => [
              styles.closeButton,
              { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Feather name="x" size={21} color={colors.foreground} />
          </Pressable>
          <AppText
            style={[styles.checkinLabel, { color: colors.mutedForeground }]}
          >
            Today's check-in: {titleForFeeling(feeling)}
          </AppText>
          {keyboardVisible && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Done editing reflection and dismiss keyboard"
              testID="dismiss-reflection-keyboard"
              onPress={Keyboard.dismiss}
              style={styles.doneButton}
            >
              <AppText style={[styles.doneButtonText, { color: colors.teal }]}>
                Done
              </AppText>
            </Pressable>
          )}
        </View>

        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={0}
          style={styles.keyboardArea}
        >
          <View
            style={styles.keyboardBody}
            onLayout={(event) => setBodyHeight(event.nativeEvent.layout.height)}
          >
            <ScrollView
              ref={scrollRef}
              style={styles.scrollView}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              showsVerticalScrollIndicator={false}
            >
              <Pressable
                accessible={false}
                onPress={Keyboard.dismiss}
                style={styles.promptTapArea}
              >
                <AppText style={[styles.prompt, { color: colors.foreground }]}>
                  {prompt.text}
                </AppText>
              </Pressable>
              <AppTextInput
                accessibilityLabel="Optional check-in reflection"
                accessibilityHint="Your words will be shared with the Recovery Companion if you continue."
                testID="checkin-reflection-input"
                value={reflection}
                onChangeText={setReflection}
                onContentSizeChange={(event) => {
                  if (Platform.OS !== "web") {
                    setMeasuredInputContentHeight(
                      event.nativeEvent.contentSize.height,
                    );
                  }
                }}
                onFocus={() => {
                  requestAnimationFrame(() => {
                    scrollRef.current?.scrollToEnd({ animated: true });
                  });
                }}
                multiline
                scrollEnabled={inputLayout.scrollEnabled}
                maxLength={2000}
                placeholder="Share whatever you'd like…"
                placeholderTextColor={colors.mutedForeground}
                textAlignVertical="top"
                style={[
                  styles.input,
                  {
                    height: inputLayout.height,
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.foreground,
                  },
                ]}
              />
              {checkinSaveState === "not-saved" && (
                <View style={styles.notice}>
                  <AppText
                    style={[styles.noticeText, { color: colors.mutedForeground }]}
                  >
                    Not saved — check-in history is off
                  </AppText>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Open Privacy and Companion access"
                    onPress={() => router.push("/privacy")}
                    style={styles.privacyLink}
                  >
                    <AppText style={[styles.privacyLinkText, { color: colors.teal }]}>
                      Privacy &amp; Companion access
                    </AppText>
                  </Pressable>
                </View>
              )}
              {checkinSaveState !== "not-saved" && (
                <AppText
                  style={[styles.caption, { color: colors.mutedForeground }]}
                >
                  {REFLECTION_CAPTION}
                </AppText>
              )}
              {checkinSaveState === "error" && (
                <AppText
                  accessibilityRole="alert"
                  style={[styles.noticeText, { color: colors.mutedForeground }]}
                >
                  Couldn't record this check-in. You can still continue.
                </AppText>
              )}
              {error && (
                <AppText
                  accessibilityRole="alert"
                  style={[styles.errorText, { color: colors.destructive }]}
                >
                  {error}
                </AppText>
              )}
              <Pressable
                accessible={false}
                onPress={Keyboard.dismiss}
                style={styles.dismissibleSpace}
              />
            </ScrollView>

            <View
              onLayout={(event) =>
                setActionsHeight(event.nativeEvent.layout.height)
              }
              style={[
                styles.actions,
                {
                  paddingBottom: keyboardVisible
                    ? 8
                    : Math.max(insets.bottom, 8),
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={REFLECTION_CONTINUE_LABEL}
                testID="continue-checkin-reflection"
                disabled={continuing}
                onPress={() => void continueToCompanion()}
                style={({ pressed }) => [
                  styles.primaryButton,
                  {
                    backgroundColor: colors.teal,
                    opacity: continuing ? 0.58 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <AppText
                  style={[
                    styles.primaryButtonText,
                    { color: colors.primaryForeground },
                  ]}
                >
                  {continuing ? "Opening Companion…" : REFLECTION_CONTINUE_LABEL}
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Not now. Return to Home."
                testID="skip-checkin-reflection"
                onPress={returnHome}
                style={({ pressed }) => [
                  styles.notNowButton,
                  { opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <AppText style={[styles.notNowText, { color: colors.mutedForeground }]}>
                  Not now
                </AppText>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  page: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 2,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  checkinLabel: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500",
    flex: 1,
    minWidth: 0,
  },
  doneButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  doneButtonText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  keyboardArea: {
    flex: 1,
    minHeight: 0,
  },
  keyboardBody: {
    flex: 1,
    minHeight: 0,
  },
  scrollView: {
    flex: 1,
    minHeight: 0,
  },
  content: {
    flexGrow: 1,
    gap: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  promptTapArea: {
    alignSelf: "stretch",
  },
  prompt: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    lineHeight: 24,
  },
  dismissibleSpace: {
    flexGrow: 1,
    minHeight: 12,
  },
  caption: {
    fontSize: 14,
    lineHeight: 20,
  },
  notice: {
    gap: 2,
  },
  noticeText: {
    fontSize: 14,
    lineHeight: 20,
  },
  privacyLink: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  privacyLinkText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  errorText: {
    fontSize: 15,
    lineHeight: 21,
  },
  actions: {
    gap: 4,
    paddingTop: 6,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  primaryButtonText: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "700",
    textAlign: "center",
  },
  notNowButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  notNowText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500",
  },
  invalidState: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 18,
  },
  invalidText: {
    fontSize: 18,
    lineHeight: 26,
    textAlign: "center",
  },
});
