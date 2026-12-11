import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Feather } from "@expo/vector-icons";
import {
  getGetCompanionConversationQueryKey,
  useCreateCompanionConversation,
  useGetCompanionConversation,
  useListCheckins,
  useSendCompanionMessage,
} from "@workspace/api-client-react";
import { useFocusEffect } from "expo-router";
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText, AppTextInput } from "@/components/AppText";
import { CompanionMessageBubble, type CompanionDisplayMessage } from "@/components/companion/CompanionMessageBubble";
import { Page } from "@/components/Page";
import { ScreenHeading } from "@/components/ScreenHeading";
import { useDemoPersona } from "@/contexts/DemoPersonaContext";
import { useColors } from "@/hooks/useColors";
import { useQueryClient } from "@tanstack/react-query";

const NEW_PERSONA_GREETING =
  "Hi! I'm your TSSM Recovery Companion, an AI-powered guide. I'm here to help you explore The Safety Signal Method, better understand your experiences, and support your recovery journey through a calm, personalized approach. What brings you here today?";

function createGreeting(
  displayName: string,
  isReturning: boolean,
): CompanionDisplayMessage {
  return {
    id: "local-greeting",
    role: "assistant",
    text: isReturning
      ? `Welcome back, ${displayName.split(/\s+/)[0]}. What would you like to talk about today?`
      : NEW_PERSONA_GREETING,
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

export default function CompanionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { personaId, displayName } = useDemoPersona();
  const listRef = useRef<FlatList<CompanionDisplayMessage>>(null);
  const previousPersona = useRef(personaId);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  );
  const [localMessages, setLocalMessages] = useState<CompanionDisplayMessage[]>(
    [],
  );
  const [input, setInput] = useState("");
  const [expandedUsed, setExpandedUsed] = useState<Record<string, boolean>>({});
  const [sendError, setSendError] = useState<string | null>(null);

  const conversationQuery = useGetCompanionConversation({
    query: { enabled: false },
  });
  const checkinsQuery = useListCheckins(
    { limit: 1 },
    { query: { enabled: false } },
  );
  const createConversation = useCreateCompanionConversation();
  const sendMessage = useSendCompanionMessage();
  const retentionEnabled = conversationQuery.data?.kept === true;

  const refreshConversation = useCallback(() => {
    void conversationQuery.refetch();
    void checkinsQuery.refetch();
  }, [conversationQuery.refetch, checkinsQuery.refetch]);

  useFocusEffect(
    useCallback(() => {
      refreshConversation();
    }, [refreshConversation]),
  );

  useEffect(() => {
    if (previousPersona.current === personaId) return;
    previousPersona.current = personaId;
    setActiveConversationId(null);
    setLocalMessages([]);
    setInput("");
    setExpandedUsed({});
    setSendError(null);
  }, [personaId]);

  useEffect(() => {
    const id = conversationQuery.data?.conversationId ?? null;
    setActiveConversationId((current) => (current === id ? current : id));
  }, [conversationQuery.data?.conversationId]);

  const savedMessages = useMemo(() => {
    const data = conversationQuery.data;
    if (
      data?.kept !== true ||
      !data.conversationId ||
      data.conversationId !== activeConversationId
    ) {
      return [];
    }
    return data.messages.map((message, index) => ({
      id: `saved-${data.conversationId}-${index}`,
      role: message.role,
      text: message.text,
      usedCategories: message.usedCategories,
    })) as CompanionDisplayMessage[];
  }, [activeConversationId, conversationQuery.data]);

  const isReturning =
    savedMessages.length > 0 || (checkinsQuery.data?.length ?? 0) > 0;
  const visibleMessages =
    savedMessages.length > 0 || localMessages.some((message) => !message.isGreeting)
      ? [...savedMessages, ...localMessages]
      : localMessages.length > 0
        ? localMessages
        : conversationQuery.isPending || checkinsQuery.isPending
          ? []
          : [createGreeting(displayName, isReturning)];

  const ready =
    !conversationQuery.isPending &&
    !checkinsQuery.isPending &&
    !conversationQuery.isError;

  const startNewConversation = async () => {
    if (createConversation.isPending || sendMessage.isPending) return;
    setSendError(null);
    try {
      const created = await createConversation.mutateAsync();
      setActiveConversationId(created.conversationId);
      setLocalMessages([createGreeting(displayName, isReturning)]);
      setExpandedUsed({});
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
    if (!messageText || sendMessage.isPending || !ready) return;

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
    setSendError(null);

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

      if (retentionEnabled) {
        await queryClient.invalidateQueries({
          queryKey: getGetCompanionConversationQueryKey(),
        });
        await conversationQuery.refetch();
        setLocalMessages([]);
      }
    } catch (error) {
      setLocalMessages(beforeSendMessages);
      setInput(messageText);
      setSendError(errorMessage(error));
    }
  };

  const toggleUsed = (id: string) => {
    setExpandedUsed((current) => ({ ...current, [id]: !current[id] }));
  };

  return (
    <Page crisisSupport scroll={false}>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={0}
        style={styles.screen}
      >
        <View style={styles.header}>
          <View style={styles.headingWrap}>
            <ScreenHeading title="Companion" />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start a new conversation"
            testID="new-companion-conversation"
            disabled={createConversation.isPending || sendMessage.isPending}
            onPress={() => void startNewConversation()}
            style={({ pressed }) => [
              styles.newConversationButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity:
                  createConversation.isPending || sendMessage.isPending
                    ? 0.55
                    : pressed
                      ? 0.75
                      : 1,
              },
            ]}
          >
            <Feather name="plus" size={17} color={colors.teal} />
            <AppText style={[styles.newConversationText, { color: colors.teal }]}>
              New conversation
            </AppText>
          </Pressable>
        </View>

        <AppText style={[styles.disclosure, { color: colors.mutedForeground }]}>
          Your Recovery Companion is an AI guide, not a human or clinician.
        </AppText>

        {conversationQuery.data?.kept === false && (
          <AppText style={[styles.retentionNote, { color: colors.mutedForeground }]}>
            This conversation isn't being saved (you can change this in Privacy
            &amp; Companion access).
          </AppText>
        )}

        {conversationQuery.isError || checkinsQuery.isError ? (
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

        <FlatList
          ref={listRef}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          data={[...visibleMessages].reverse()}
          inverted
          keyExtractor={(message) => message.id}
          renderItem={({ item }) => (
            <CompanionMessageBubble
              message={item}
              expanded={Boolean(expandedUsed[item.id])}
              onToggleUsed={toggleUsed}
            />
          )}
          ListHeaderComponent={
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
          ListEmptyComponent={
            conversationQuery.isPending || checkinsQuery.isPending ? (
              <AppText style={[styles.loadingText, { color: colors.mutedForeground }]}>
                Getting your Companion ready…
              </AppText>
            ) : undefined
          }
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          accessibilityLabel="Companion conversation"
        />

        <View
          style={[
            styles.composer,
            {
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          <AppTextInput
            accessibilityLabel="Write a message to your Recovery Companion"
            testID="companion-message-input"
            value={input}
            onChangeText={setInput}
            editable={ready && !sendMessage.isPending}
            multiline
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
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            testID="send-companion-message"
            disabled={!input.trim() || !ready || sendMessage.isPending}
            onPress={() => void handleSend()}
            style={({ pressed }) => [
              styles.sendButton,
              {
                backgroundColor: colors.teal,
                opacity:
                  !input.trim() || !ready || sendMessage.isPending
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
            <AppText style={[styles.sendText, { color: colors.primaryForeground }]}>
              Send
            </AppText>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: 10,
  },
  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headingWrap: {
    flex: 1,
    minWidth: 0,
  },
  newConversationButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  newConversationText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  disclosure: {
    fontSize: 16,
    lineHeight: 22,
  },
  retentionNote: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageList: {
    flex: 1,
    width: "100%",
  },
  messageListContent: {
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 2,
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
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 9,
  },
  input: {
    flex: 1,
    minHeight: 54,
    maxHeight: 150,
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 17,
    lineHeight: 23,
  },
  sendButton: {
    minWidth: 86,
    minHeight: 50,
    borderRadius: 16,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  sendText: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
  },
});
