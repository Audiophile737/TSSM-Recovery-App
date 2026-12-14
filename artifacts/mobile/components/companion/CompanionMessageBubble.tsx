import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";
import { CrisisSupportCard } from "./CrisisSupportCard";

export type CompanionDisplayMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  usedCategories?: string[];
  crisis?: boolean;
  isGreeting?: boolean;
  isCheckinPrompt?: boolean;
};

type Props = {
  message: CompanionDisplayMessage;
  expanded: boolean;
  onToggleUsed: (id: string) => void;
};

export function CompanionMessageBubble({
  message,
  expanded,
  onToggleUsed,
}: Props) {
  const colors = useColors();
  const isUser = message.role === "user";

  return (
    <View
      style={[
        styles.row,
        { alignItems: isUser ? "flex-end" : "flex-start" },
      ]}
    >
      {!isUser && message.crisis && <CrisisSupportCard />}
      <View
        accessibilityRole="text"
        style={[
          styles.bubble,
          {
            alignSelf: isUser ? "flex-end" : "flex-start",
            backgroundColor: isUser ? colors.primary : colors.card,
            shadowColor: colors.foreground,
          },
        ]}
      >
        <AppText
          style={[
            styles.messageText,
            { color: isUser ? colors.primaryForeground : colors.foreground },
          ]}
        >
          {message.text}
        </AppText>
      </View>
      {!isUser && !message.isCheckinPrompt && (
        <View style={styles.usedBlock}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              expanded ? "Hide what the Companion used" : "Show what the Companion used"
            }
            accessibilityState={{ expanded }}
            onPress={() => onToggleUsed(message.id)}
            style={({ pressed }) => [
              styles.usedLink,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <AppText style={[styles.usedLinkText, { color: colors.mutedForeground }]}>
              What I used
            </AppText>
          </Pressable>
          {expanded && (
            <AppText
              accessibilityLiveRegion="polite"
              style={[styles.usedDetail, { color: colors.mutedForeground }]}
            >
              {message.usedCategories?.length
                ? message.usedCategories.join(", ")
                : "Just our conversation"}
            </AppText>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: "100%",
    gap: 7,
    marginVertical: 7,
  },
  bubble: {
    maxWidth: "92%",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.045,
    shadowRadius: 7,
    elevation: 1,
  },
  messageText: {
    fontSize: 17,
    lineHeight: 25,
  },
  usedBlock: {
    alignSelf: "flex-start",
    paddingLeft: 4,
    gap: 2,
  },
  usedLink: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  usedLinkText: {
    fontSize: 15,
    lineHeight: 20,
    textDecorationLine: "underline",
  },
  usedDetail: {
    paddingHorizontal: 8,
    paddingBottom: 6,
    fontSize: 15,
    lineHeight: 21,
  },
});
