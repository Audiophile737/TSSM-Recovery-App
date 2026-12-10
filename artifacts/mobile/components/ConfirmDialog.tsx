import React from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/AppText";
import { useColors } from "@/hooks/useColors";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const colors = useColors();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.foreground, opacity: 0.32 },
          ]}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            { backgroundColor: colors.card, shadowColor: colors.foreground },
          ]}
        >
          <AppText style={[styles.title, { color: colors.foreground }]}>
            {title}
          </AppText>
          <AppText style={[styles.message, { color: colors.mutedForeground }]}>
            {message}
          </AppText>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              testID="confirm-dialog-cancel"
              onPress={onCancel}
              style={({ pressed }) => [
                styles.action,
                { backgroundColor: colors.muted, opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <AppText style={[styles.actionText, { color: colors.foreground }]}>
                Cancel
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              testID="confirm-dialog-confirm"
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.action,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <AppText style={[styles.actionText, { color: colors.primaryForeground }]}>
                {confirmLabel}
              </AppText>
            </Pressable>
          </View>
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
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    borderRadius: 22,
    padding: 22,
    gap: 14,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  title: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "700",
  },
  message: {
    fontSize: 17,
    lineHeight: 24,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 4,
  },
  action: {
    minHeight: 50,
    minWidth: 92,
    paddingHorizontal: 16,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
});
