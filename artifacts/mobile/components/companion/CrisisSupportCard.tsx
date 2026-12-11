import React from "react";
import { Feather } from "@expo/vector-icons";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";

async function openLink(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    // Some devices do not have a phone or messaging app available.
  }
}

export function CrisisSupportCard() {
  const colors = useColors();

  return (
    <View
      accessibilityRole="summary"
      style={[
        styles.card,
        { backgroundColor: colors.companion, borderColor: colors.border },
      ]}
    >
      <View style={styles.heading}>
        <Feather name="heart" size={20} color={colors.teal} />
        <AppText style={[styles.title, { color: colors.foreground }]}>
          Support is available now
        </AppText>
      </View>
      <AppText style={[styles.copy, { color: colors.foreground }]}>
        If you're in crisis or thinking about harming yourself, you deserve
        support right now. In the US, call or text 988. Outside the US, visit
        findahelpline.com. For a medical emergency, call your local emergency
        number.
      </AppText>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Call 988 Suicide and Crisis Lifeline"
          onPress={() => void openLink("tel:988")}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: colors.teal, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Feather name="phone" size={17} color={colors.primaryForeground} />
          <AppText style={[styles.actionText, { color: colors.primaryForeground }]}>
            Call 988
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Text 988 Suicide and Crisis Lifeline"
          onPress={() => void openLink("sms:988")}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: colors.teal, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Feather name="message-circle" size={17} color={colors.primaryForeground} />
          <AppText style={[styles.actionText, { color: colors.primaryForeground }]}>
            Text 988
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Visit findahelpline.com for support outside the United States"
          onPress={() => void openLink("https://findahelpline.com")}
          style={({ pressed }) => [
            styles.siteAction,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <AppText style={[styles.siteText, { color: colors.primary }]}>
            Outside the US
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 15,
    gap: 10,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "700",
  },
  copy: {
    fontSize: 16,
    lineHeight: 22,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  action: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  actionText: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
  },
  siteAction: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  siteText: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});
