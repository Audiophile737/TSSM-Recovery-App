import React, { useCallback, useEffect, useRef, useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  getGetCompanionIntroQueryKey,
  getGetCompanionConversationQueryKey,
  useCreateCompanionConversation,
  useGetCompanionIntro,
  useGetCompanionConversation,
  useListCheckins,
  useSendCompanionMessage,
  useUpdateCompanionIntro,
} from "@workspace/api-client-react";
import {
  Redirect,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, AppTextInput } from "@/components/AppText";
import { CompanionMessageBubble, type CompanionDisplayMessage } from "@/components/companion/CompanionMessageBubble";
import {
  CompanionIntroduction,
  type CompanionIntroStage,
} from "@/components/companion/CompanionIntroduction";
import { CompanionStatusModal } from "@/components/companion/CompanionStatusModal";
import { Page } from "@/components/Page";
import { useDemoPersona } from "@/contexts/DemoPersonaContext";
import {
  useCompanionHandoff,
  type CheckinCompanionHandoff,
} from "@/contexts/CompanionHandoffContext";
import { useColors } from "@/hooks/useColors";
import { useQueryClient } from "@tanstack/react-query";

function createGreeting(displayName: string): CompanionDisplayMessage {
  return {
    id: "local-greeting",
    role: "assistant",
    text: `Welcome back, ${displayName.trim().split(/\s+/)[0]}. What would you like to talk about today?`,
    usedCategories: [],
    isGreeting: true,
  };
}

function errorMessage(error: unknown): string {
  const data = (error as { data?: { code?: string; error?: string } } | null)
    ?.data;
  if (data?.code === "companion_not_connected") {
    return "The Companion isn't connected yet. Please try again after it has been set up.";
  }
  if (data?.code === "daily_limit_reached") {
    return "You've reached today's Companion message limit. Please come back tomorrow.";
  }
  if (data?.code === "companion_unavailable") {
    return "The Companion couldn't respond just now. Please try again in a moment.";
  }
  return "We couldn't send that just now. Please try again.";
}

function newLocalId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CompanionChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string }>();
  const routeOrigin = Array.isArray(params.from) ? params.from[0] : params.from;
  const queryClient = useQueryClient();
  const { personaId, displayName } = useDemoPersona();
  const { take: takeHandoff } = useCompanionHandoff();
  const listRef = useRef<FlatList<CompanionDisplayMessage>>(null);
  const inputRef = useRef<React.ComponentRef<typeof AppTextInput>>(null);
  const previousPersona = useRef(personaId);
  const introSuppressedRef = useRef(false);
  const handoffTargetRef = useRef<string | null>(null);
  const handoffProcessedRef = useRef(false);
  const activeCheckinPromptRef = useRef<string | null>(null);
  const lastAutoScrolledConversation = useRef<string | null>(null);
  const nearEndRef = useRef(true);
  const pendingScrollRef = useRef<
    { type: "end" } | { type: "message"; id: string } | null
  >(null);
  const [introMode, setIntroMode] = useState<
    "loading" | "hidden" | CompanionIntroStage
  >("loading");
  const [skipInitialGreeting, setSkipInitialGreeting] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [activeConversationKept, setActiveConversationKept] = useState<
    boolean | null
  >(null);
  const [pendingHandoff, setPendingHandoff] =
    useState<CheckinCompanionHandoff | null>(null);
  const [localMessages, setLocalMessages] = useState<CompanionDisplayMessage[]>(
    [],
  );
  const [input, setInput] = useState("");
  const [inputHeight, setInputHeight] = useState(54);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [expandedUsed, setExpandedUsed] = useState<Record<string, boolean>>({});
  const [sendError, setSendError] = useState<string | null>(null);
  const [introError, setIntroError] = useState<string | null>(null);
  const [statusVisible, setStatusVisible] = useState(false);
  const [showNewReply, setShowNewReply] = useState(false);
  const [latestReplyId, setLatestReplyId] = useState<string | null>(null);
  const [activeCheckinFeeling, setActiveCheckinFeeling] =
    useState<CheckinCompanionHandoff["feeling"] | null>(null);

  const conversationQuery = useGetCompanionConversation({
    query: { enabled: false },
  });
  const introQuery = useGetCompanionIntro({
    query: { enabled: false },
  });
  const checkinsQuery = useListCheckins(
    { limit: 1 },
    { query: { enabled: false } },
  );
  const createConversation = useCreateCompanionConversation();
  const updateIntro = useUpdateCompanionIntro();
  const sendMessage = useSendCompanionMessage();
  const retentionEnabled =
    activeConversationKept ?? (conversationQuery.data?.kept === true);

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

  const refreshConversation = useCallback(() => {
    void conversationQuery.refetch();
    void introQuery.refetch();
    void checkinsQuery.refetch();
  }, [conversationQuery.refetch, introQuery.refetch, checkinsQuery.refetch]);

  useFocusEffect(
    useCallback(() => {
      const handoff = takeHandoff(personaId);
      if (handoff) {
        introSuppressedRef.current = true;
        handoffTargetRef.current = handoff.conversationId;
        handoffProcessedRef.current = false;
        setPendingHandoff(handoff);
        setIntroMode("hidden");
        setSkipInitialGreeting(true);
      } else {
        introSuppressedRef.current = false;
        handoffTargetRef.current = null;
      }
      refreshConversation();
      return () => {
        introSuppressedRef.current = false;
        handoffTargetRef.current = null;
        handoffProcessedRef.current = false;
        setPendingHandoff(null);
        setIntroMode("loading");
      };
    }, [personaId, refreshConversation, takeHandoff]),
  );

  useEffect(() => {
    if (previousPersona.current === personaId) return;
    previousPersona.current = personaId;
    introSuppressedRef.current = false;
    handoffTargetRef.current = null;
    handoffProcessedRef.current = false;
    activeCheckinPromptRef.current = null;
    setActiveConversationId(null);
    setActiveConversationKept(null);
    setPendingHandoff(null);
    setLocalMessages([]);
    setInput("");
    setInputHeight(54);
    setExpandedUsed({});
    setSendError(null);
    setIntroError(null);
    setStatusVisible(false);
    setShowNewReply(false);
    setLatestReplyId(null);
    setActiveCheckinFeeling(null);
    setSkipInitialGreeting(false);
    setIntroMode("loading");
    nearEndRef.current = true;
    pendingScrollRef.current = null;
  }, [personaId]);

  useEffect(() => {
    const seenAt = introQuery.data?.seenAt;
    if (seenAt === undefined) return;
    if (introMode === "loading") {
      setIntroMode(seenAt === null ? "welcome" : "hidden");
      return;
    }
    if (
      seenAt === null &&
      introMode === "hidden" &&
      !introSuppressedRef.current
    ) {
      setSkipInitialGreeting(false);
      setIntroMode("welcome");
    }
  }, [introMode, introQuery.data?.seenAt]);

  useEffect(() => {
    const id = conversationQuery.data?.conversationId ?? null;
    if (handoffTargetRef.current && id !== handoffTargetRef.current) return;
    setActiveConversationId((current) => (current === id ? current : id));
    if (conversationQuery.data) {
      setActiveConversationKept(conversationQuery.data.kept);
    }
  }, [conversationQuery.data?.conversationId, conversationQuery.data?.kept]);

  useEffect(() => {
    const id = conversationQuery.data?.conversationId;
    if (
      !id ||
      id === lastAutoScrolledConversation.current ||
      !conversationQuery.data?.messages.length
    ) {
      return;
    }
    lastAutoScrolledConversation.current = id;
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: false });
      nearEndRef.current = true;
    });
  }, [
    conversationQuery.data?.conversationId,
    conversationQuery.data?.messages.length,
  ]);

  const conversationData = conversationQuery.data;
  const savedMessages =
    conversationData?.kept === true &&
    conversationData.conversationId &&
    conversationData.conversationId === activeConversationId
      ? (conversationData.messages.map((message, index) => ({
          id: `saved-${conversationData.conversationId}-${index}`,
          role: message.role,
          text: message.text,
          usedCategories: message.usedCategories,
          isCheckinPrompt:
            index === 0 &&
            message.role === "assistant" &&
            message.text === activeCheckinPromptRef.current,
        })) as CompanionDisplayMessage[])
      : [];

  const displayLocalMessages = localMessages.filter(
    (message) =>
      !(
        message.isCheckinPrompt &&
        savedMessages.some(
          (saved) => saved.role === "assistant" && saved.text === message.text,
        )
      ),
  );
  const hasMessages =
    savedMessages.length > 0 || displayLocalMessages.length > 0;
  const showReturningGreeting =
    !hasMessages &&
    introMode === "hidden" &&
    !skipInitialGreeting &&
    introQuery.data?.seenAt != null;
  const visibleMessages = hasMessages
    ? [...savedMessages, ...displayLocalMessages]
    : showReturningGreeting
      ? [createGreeting(displayName)]
      : [];
  const latestReplyIndex = latestReplyId
    ? visibleMessages.findIndex((message) => message.id === latestReplyId)
    : -1;

  const ready =
    !conversationQuery.isPending &&
    !checkinsQuery.isPending &&
    !conversationQuery.isError &&
    !introQuery.isPending &&
    !introQuery.isError;

  useEffect(() => {
    const handoff = pendingHandoff;
    if (
      !handoff ||
      !ready ||
      handoffProcessedRef.current ||
      (handoff.kept &&
        conversationQuery.data?.conversationId !== handoff.conversationId)
    ) {
      return;
    }

    handoffProcessedRef.current = true;
    setPendingHandoff(null);
    setActiveConversationId(handoff.conversationId);
    setActiveConversationKept(handoff.kept);
    activeCheckinPromptRef.current = handoff.prompt.text;
    setSkipInitialGreeting(true);
    setIntroMode("hidden");
    setSendError(null);
    setExpandedUsed({});
    setLatestReplyId(null);
    setShowNewReply(false);
    setActiveCheckinFeeling(handoff.feeling);
    nearEndRef.current = true;

    const promptMessage: CompanionDisplayMessage = {
      id: newLocalId(),
      role: "assistant",
      text: handoff.prompt.text,
      usedCategories: [],
      isCheckinPrompt: true,
    };
    const openingIsSaved =
      handoff.kept &&
      conversationQuery.data?.messages.some(
        (message) =>
          message.role === "assistant" &&
          message.text === handoff.prompt.text,
      );
    const openingMessages = openingIsSaved ? [] : [promptMessage];

    if (!handoff.reflection) {
      setLocalMessages(openingMessages);
      setInput("");
      pendingScrollRef.current = { type: "end" };
      requestAnimationFrame(() => {
        requestAnimationFrame(() => inputRef.current?.focus());
      });
      return;
    }

    const userMessage: CompanionDisplayMessage = {
      id: newLocalId(),
      role: "user",
      text: handoff.reflection,
    };
    setLocalMessages([...openingMessages, userMessage]);
    setInput("");
    pendingScrollRef.current = { type: "end" };

    void (async () => {
      try {
        const response = await sendMessage.mutateAsync({
          data: {
            conversationId: handoff.conversationId,
            text: handoff.reflection,
            checkin: {
              feeling: handoff.feeling,
              prompt: handoff.prompt.text,
            },
            ...(!handoff.kept
              ? {
                  history: [
                    { role: "assistant" as const, text: handoff.prompt.text },
                  ],
                }
              : {}),
          },
        });
        setActiveConversationId(response.conversationId);
        const replyMessage: CompanionDisplayMessage = {
          id: newLocalId(),
          role: "assistant",
          text: response.reply,
          usedCategories: response.usedCategories,
          crisis: response.crisis,
        };
        setLocalMessages((current) => [...current, replyMessage]);
        setLatestReplyId(replyMessage.id);
        if (nearEndRef.current) {
          pendingScrollRef.current = { type: "message", id: replyMessage.id };
          setShowNewReply(false);
        } else {
          setShowNewReply(true);
        }

        if (handoff.kept) {
          await queryClient.invalidateQueries({
            queryKey: getGetCompanionConversationQueryKey(),
          });
          const refreshed = await conversationQuery.refetch();
          setLocalMessages([]);
          pendingScrollRef.current = null;
          const data = refreshed.data;
          if (data?.conversationId) {
            let savedReplyIndex = -1;
            data.messages.forEach((message, index) => {
              if (message.role === "assistant") savedReplyIndex = index;
            });
            if (savedReplyIndex >= 0) {
              const savedReplyId = `saved-${data.conversationId}-${savedReplyIndex}`;
              setLatestReplyId(savedReplyId);
              if (nearEndRef.current) {
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    listRef.current?.scrollToIndex({
                      index: savedReplyIndex,
                      viewPosition: 0,
                      animated: true,
                    });
                    nearEndRef.current = true;
                  });
                });
              } else {
                setShowNewReply(true);
              }
            }
          }
        }
      } catch (error) {
        setLocalMessages(openingMessages);
        setInput(handoff.reflection);
        setSendError(errorMessage(error));
        pendingScrollRef.current = null;
      }
    })();
  }, [
    pendingHandoff,
    ready,
    conversationQuery.data,
    conversationQuery.refetch,
    queryClient,
    sendMessage.mutateAsync,
  ]);

  const markIntroSeen = async (
    nextStage: CompanionIntroStage | "hidden",
  ) => {
    if (updateIntro.isPending) return;
    setIntroError(null);
    try {
      const updated = await updateIntro.mutateAsync({ data: { seen: true } });
      queryClient.setQueryData(getGetCompanionIntroQueryKey(), updated);
      setSkipInitialGreeting(true);
      setIntroMode(nextStage);
    } catch {
      setIntroError("Couldn't save your introduction choice. Please try again.");
      setIntroMode("welcome");
    }
  };

  const openPrivacy = () => {
    setStatusVisible(false);
    router.push("/privacy");
  };

  const replayIntroduction = () => {
    setStatusVisible(false);
    setSkipInitialGreeting(false);
    setIntroError(null);
    setIntroMode("welcome");
  };

  const startNewConversation = async () => {
    if (
      createConversation.isPending ||
      sendMessage.isPending ||
      introMode !== "hidden"
    ) return;
    setSendError(null);
    try {
      const created = await createConversation.mutateAsync({ data: {} });
      setActiveConversationId(created.conversationId);
      setActiveConversationKept(created.kept);
      activeCheckinPromptRef.current = null;
      setActiveCheckinFeeling(null);
      setLocalMessages([createGreeting(displayName)]);
      setExpandedUsed({});
      setLatestReplyId(null);
      setShowNewReply(false);
      if (created.kept) {
        await queryClient.invalidateQueries({
          queryKey: getGetCompanionConversationQueryKey(),
        });
        await conversationQuery.refetch();
      }
    } catch {
      setSendError("We couldn't start a new conversation. Please try again.");
    }
  };

  const handleSend = async () => {
    const messageText = input.trim();
    if (
      !messageText ||
      sendMessage.isPending ||
      !ready ||
      introMode !== "hidden"
    ) return;

    const priorHistory = visibleMessages
      .filter((message) => !message.isGreeting)
      .map(({ role, text }) => ({ role, text }))
      .slice(-60);
    const userMessage: CompanionDisplayMessage = {
      id: newLocalId(),
      role: "user",
      text: messageText,
    };
    const beforeSendMessages = localMessages;
    setLocalMessages((current) => [...current, userMessage]);
    setInput("");
    setInputHeight(54);
    setSendError(null);
    setSkipInitialGreeting(true);
    pendingScrollRef.current = { type: "end" };
    setShowNewReply(false);

    try {
      const response = await sendMessage.mutateAsync({
        data: {
          conversationId: activeConversationId ?? undefined,
          text: messageText,
          ...(retentionEnabled ? {} : { history: priorHistory }),
        },
      });
      setActiveConversationId(response.conversationId);
      const assistantMessage: CompanionDisplayMessage = {
        id: newLocalId(),
        role: "assistant",
        text: response.reply,
        usedCategories: response.usedCategories,
        crisis: response.crisis,
      };
      setLocalMessages((current) => [...current, assistantMessage]);
      setLatestReplyId(assistantMessage.id);
      if (nearEndRef.current) {
        pendingScrollRef.current = {
          type: "message",
          id: assistantMessage.id,
        };
        setShowNewReply(false);
      } else {
        setShowNewReply(true);
      }

      if (retentionEnabled) {
        await queryClient.invalidateQueries({
          queryKey: getGetCompanionConversationQueryKey(),
        });
        const refreshed = await conversationQuery.refetch();
        setLocalMessages([]);
        pendingScrollRef.current = null;
        const data = refreshed.data;
        if (data?.conversationId) {
          let savedReplyIndex = -1;
          data.messages.forEach((message, index) => {
            if (message.role === "assistant") savedReplyIndex = index;
          });
          if (savedReplyIndex >= 0) {
            const savedReplyId = `saved-${data.conversationId}-${savedReplyIndex}`;
            setLatestReplyId(savedReplyId);
            if (nearEndRef.current) {
              setShowNewReply(false);
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  listRef.current?.scrollToIndex({
                    index: savedReplyIndex,
                    viewPosition: 0,
                    animated: true,
                  });
                  nearEndRef.current = true;
                });
              });
            } else {
              setShowNewReply(true);
            }
          }
        }
      }
    } catch (error) {
      setLocalMessages(beforeSendMessages);
      setInput(messageText);
      setInputHeight(54);
      setSendError(errorMessage(error));
      pendingScrollRef.current = null;
    }
  };

  const handleContentSizeChange = useCallback(() => {
    const pending = pendingScrollRef.current;
    if (!pending) return;
    pendingScrollRef.current = null;
    requestAnimationFrame(() => {
      if (pending.type === "end") {
        listRef.current?.scrollToEnd({ animated: true });
        nearEndRef.current = true;
        return;
      }
      const index = visibleMessages.findIndex(
        (message) => message.id === pending.id,
      );
      if (index >= 0) {
        listRef.current?.scrollToIndex({
          index,
          viewPosition: 0,
          animated: true,
        });
      }
    });
  }, [visibleMessages]);

  const jumpToLatestReply = () => {
    if (latestReplyIndex < 0) return;
    setShowNewReply(false);
    listRef.current?.scrollToIndex({
      index: latestReplyIndex,
      viewPosition: 0,
      animated: true,
    });
  };

  const introVisible =
    introMode === "welcome" || introMode === "tour" || introMode === "closing";
  const savedStatus = conversationQuery.data?.kept === true;
  const statusText =
    conversationQuery.data?.kept === undefined
      ? "AI guide · Checking saving"
      : savedStatus
        ? "AI guide · Saved"
        : "AI guide · Not saved";
  const toggleUsed = (id: string) => {
    setExpandedUsed((current) => ({ ...current, [id]: !current[id] }));
  };

  const handleBack = () => {
    if (routeOrigin === "tab" || !router.canGoBack()) {
      router.replace("/");
      return;
    }
    router.back();
  };

  return (
    <Page crisisSupport scroll={false}>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={0}
        style={styles.screen}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            testID="companion-back"
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.card, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <Feather name="arrow-left" size={20} color={colors.primary} />
          </Pressable>
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.heading, { color: colors.foreground }]}
          >
            Recovery Companion
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="New conversation"
            testID="new-companion-conversation"
            disabled={
              createConversation.isPending ||
              sendMessage.isPending ||
              introMode !== "hidden"
            }
            onPress={() => void startNewConversation()}
            style={({ pressed }) => [
              styles.newConversationButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity:
                  createConversation.isPending ||
                  sendMessage.isPending ||
                  introMode !== "hidden"
                    ? 0.55
                    : pressed
                      ? 0.75
                      : 1,
              },
            ]}
          >
            <Feather name="plus" size={21} color={colors.teal} />
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${statusText}. Open Companion details.`}
          disabled={conversationQuery.data?.kept === undefined}
          onPress={() => setStatusVisible(true)}
          style={({ pressed }) => [
            styles.statusButton,
            {
              opacity:
                conversationQuery.data?.kept === undefined
                  ? 0.55
                  : pressed
                    ? 0.7
                    : 1,
            },
          ]}
        >
          <Feather name="info" size={14} color={colors.mutedForeground} />
          <AppText style={[styles.statusText, { color: colors.mutedForeground }]}>
            {statusText}
          </AppText>
        </Pressable>

        {activeCheckinFeeling && (
          <View
            accessibilityLabel={`Today's check-in: ${activeCheckinFeeling}`}
            style={[
              styles.checkinChip,
              { backgroundColor: colors.companion, borderColor: colors.border },
            ]}
          >
            <Feather name="heart" size={13} color={colors.teal} />
            <AppText style={[styles.checkinChipText, { color: colors.foreground }]}>
              Today's check-in:{" "}
              {activeCheckinFeeling.charAt(0).toUpperCase() +
                activeCheckinFeeling.slice(1)}
            </AppText>
          </View>
        )}

        {conversationQuery.isError ||
        checkinsQuery.isError ||
        introQuery.isError ? (
          <View
            style={[
              styles.errorNotice,
              { backgroundColor: colors.companion, borderColor: colors.border },
            ]}
          >
            <AppText style={[styles.errorText, { color: colors.foreground }]}>
              Couldn't load your conversation. You can try again.
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reload Companion conversation"
              onPress={refreshConversation}
              style={styles.retryButton}
            >
              <AppText style={[styles.retryText, { color: colors.teal }]}>
                Try again
              </AppText>
            </Pressable>
          </View>
        ) : null}

        {sendError && (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorNotice,
              { backgroundColor: colors.companion, borderColor: colors.border },
            ]}
          >
            <AppText style={[styles.errorText, { color: colors.foreground }]}>
              {sendError}
            </AppText>
          </View>
        )}
        {introError && (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorNotice,
              { backgroundColor: colors.companion, borderColor: colors.border },
            ]}
          >
            <AppText style={[styles.errorText, { color: colors.foreground }]}>
              {introError}
            </AppText>
          </View>
        )}

        {introVisible ? (
          <View style={styles.introArea}>
            <CompanionIntroduction
              stage={introMode as CompanionIntroStage}
              displayName={displayName}
              saved={savedStatus}
              onShowMeAround={() => void markIntroSeen("tour")}
              onJumpRightIn={() => void markIntroSeen("hidden")}
              onSkip={() => setIntroMode("closing")}
              onDone={() =>
                setIntroMode((current) =>
                  current === "tour" ? "closing" : "hidden",
                )
              }
              onOpenPrivacy={openPrivacy}
            />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            style={styles.messageList}
            contentContainerStyle={styles.messageListContent}
            data={visibleMessages}
            keyExtractor={(message) => message.id}
            renderItem={({ item }) => (
              <CompanionMessageBubble
                message={item}
                expanded={Boolean(expandedUsed[item.id])}
                onToggleUsed={toggleUsed}
              />
            )}
            ListEmptyComponent={
              !ready ? (
                <AppText style={[styles.loadingText, { color: colors.mutedForeground }]}>
                  Getting your Companion ready…
                </AppText>
              ) : undefined
            }
            ListFooterComponent={
              sendMessage.isPending ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={[
                    styles.thinking,
                    { backgroundColor: colors.companion },
                  ]}
                >
                  <Feather name="message-circle" size={17} color={colors.teal} />
                  <AppText style={[styles.thinkingText, { color: colors.foreground }]}>
                    Your Companion is thinking…
                  </AppText>
                </View>
              ) : undefined
            }
            onContentSizeChange={handleContentSizeChange}
            onScroll={(event) => {
              const { contentOffset, contentSize, layoutMeasurement } =
                event.nativeEvent;
              nearEndRef.current =
                contentSize.height -
                  (contentOffset.y + layoutMeasurement.height) <
                72;
              if (nearEndRef.current) setShowNewReply(false);
            }}
            scrollEventThrottle={16}
            onScrollToIndexFailed={({ index, averageItemLength }) => {
              listRef.current?.scrollToOffset({
                offset: Math.max(0, averageItemLength * index),
                animated: false,
              });
              requestAnimationFrame(() => {
                listRef.current?.scrollToIndex({
                  index,
                  viewPosition: 0,
                  animated: true,
                });
              });
            }}
            onTouchEnd={Keyboard.dismiss}
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            accessibilityLabel="Companion conversation"
          />
        )}

        {!introVisible && showNewReply && latestReplyIndex >= 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to the beginning of the newest reply"
            testID="jump-to-new-companion-reply"
            onPress={jumpToLatestReply}
            style={({ pressed }) => [
              styles.newReplyButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.76 : 1,
              },
            ]}
          >
            <Feather name="arrow-down" size={16} color={colors.teal} />
            <AppText style={[styles.newReplyText, { color: colors.teal }]}>
              ↓ New reply
            </AppText>
          </Pressable>
        )}

        <View
          style={[
            styles.composer,
            {
              borderTopColor: colors.border,
              paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 8),
            },
          ]}
        >
          <AppTextInput
            ref={inputRef}
            accessibilityLabel="Write a message to your Recovery Companion"
            testID="companion-message-input"
            value={input}
            onChangeText={(value) => {
              setInput(value);
              if (!value.trim()) {
                setInputHeight(54);
              } else {
                setInputHeight(
                  Math.max(54, Math.min(150, value.split("\n").length * 23 + 24)),
                );
              }
            }}
            onContentSizeChange={(event) => {
              const contentHeight = event.nativeEvent.contentSize?.height;
              if (input.trim() && typeof contentHeight === "number") {
                setInputHeight(
                  Math.max(54, Math.min(150, contentHeight + 26)),
                );
              }
            }}
            editable={ready && introMode === "hidden" && !sendMessage.isPending}
            multiline
            scrollEnabled
            maxLength={5000}
            placeholder="Share whatever is on your mind…"
            placeholderTextColor={colors.mutedForeground}
            textAlignVertical="top"
            returnKeyType="default"
            style={[
              styles.input,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.foreground,
                height: inputHeight,
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            testID="send-companion-message"
            disabled={
              !input.trim() ||
              !ready ||
              introMode !== "hidden" ||
              sendMessage.isPending
            }
            onPress={() => void handleSend()}
            style={({ pressed }) => [
              styles.sendButton,
              {
                backgroundColor: colors.teal,
                opacity:
                  !input.trim() || !ready || sendMessage.isPending
                    || introMode !== "hidden"
                    ? 0.55
                    : pressed
                      ? 0.75
                      : 1,
              },
            ]}
          >
            <Feather
              name="arrow-up"
              size={21}
              color={colors.primaryForeground}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <CompanionStatusModal
        visible={statusVisible}
        saved={savedStatus}
        onClose={() => setStatusVisible(false)}
        onOpenPrivacy={openPrivacy}
        onReplayIntroduction={replayIntroduction}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 4,
  },
  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  heading: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    letterSpacing: -0.25,
  },
  newConversationButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  statusButton: {
    minHeight: 44,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 3,
    marginTop: -4,
  },
  statusText: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
  },
  checkinChip: {
    minHeight: 32,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  checkinChipText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  introArea: {
    flex: 1,
    minHeight: 0,
    width: "100%",
    paddingVertical: 4,
  },
  messageList: {
    flex: 1,
    width: "100%",
  },
  messageListContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  newReplyButton: {
    minHeight: 42,
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  newReplyText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  thinking: {
    minHeight: 42,
    alignSelf: "flex-start",
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 8,
  },
  thinkingText: {
    fontSize: 16,
    lineHeight: 21,
  },
  loadingText: {
    padding: 16,
    fontSize: 16,
    lineHeight: 22,
  },
  errorNotice: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 9,
    gap: 4,
  },
  errorText: {
    fontSize: 16,
    lineHeight: 22,
  },
  retryButton: {
    minHeight: 44,
    alignSelf: "flex-start",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  retryText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 54,
    maxHeight: 150,
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 16,
    lineHeight: 22,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default function CompanionTabRedirect() {
  return (
    <Redirect
      href={{ pathname: "/companion/chat", params: { from: "tab" } }}
    />
  );
}
