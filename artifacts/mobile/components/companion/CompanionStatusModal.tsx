import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { AppText } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";

type Props = {
  visible: boolean;
  saved: boolean;
  onClose: () => void;
  onOpenPrivacy: () => void;
  onReplayIntroduction: () => void;
};

export function CompanionStatusModal({
  visible,
  saved,
  onClose,
  onOpenPrivacy,
  onReplayIntroduction,
}: Props) {
  const colors = useColors();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close Companion details"
          onPress={onClose}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(10, 30, 40, 0.42)" },
          ]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <AppText style={[styles.heading, { color: colors.foreground }]}>
              Companion details
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close Companion details"
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Feather name="x" size={20} color={colors.foreground} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.infoCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <AppText style={[styles.sectionTitle, { color: colors.foreground }]}>
                About your Companion
              </AppText>
              <AppText style={[styles.body, { color: colors.foreground }]}>
                Your Recovery Companion is an AI guide, not a human or clinician.
                It doesn't diagnose or replace medical care. If you're in crisis
                or thinking about harming yourself, in the US call or text 988;
                outside the US, visit findahelpline.com. For a medical emergency,
                call your local emergency number.
              </AppText>
            </View>
            <View
              style={[
                styles.infoCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <AppText style={[styles.sectionTitle, { color: colors.foreground }]}>
                Conversation saving
              </AppText>
              <AppText style={[styles.body, { color: colors.foreground }]}>
                {saved
                  ? "This conversation is saved because conversation keeping is on. You can change what is kept or shared in Privacy & Companion access."
                  : "This conversation isn't being saved. Messages are held only in the current app session. You can change what is kept or shared in Privacy & Companion access."}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Privacy and Companion access"
              onPress={onOpenPrivacy}
              style={({ pressed }) => [
                styles.action,
                {
                  backgroundColor: colors.teal,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <AppText style={[styles.actionText, { color: colors.primaryForeground }]}>
                Privacy &amp; Companion access
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Replay the Companion introduction"
              onPress={onReplayIntroduction}
              style={({ pressed }) => [
                styles.replayAction,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <AppText style={[styles.actionText, { color: colors.foreground }]}>
                Replay the introduction
              </AppText>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 18,
  },
  sheet: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "88%",
    borderWidth: 1,
    borderRadius: 24,
    overflow: "hidden",
  },
  header: {
    minHeight: 62,
    paddingLeft: 20,
    paddingRight: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heading: {
    flex: 1,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: "700",
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 0,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 12,
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 17,
    padding: 14,
    gap: 7,
  },
  sectionTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "700",
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
  },
  action: {
    minHeight: 50,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  replayAction: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  actionText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
    textAlign: "center",
  },
});
