import React, { useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListCheckinsQueryKey,
  getGetCompanionConversationQueryKey,
  getListMemoryNotesQueryKey,
  getListPermissionsQueryKey,
  useDeleteAllData,
  useDeleteCategoryData,
  useListPermissions,
  useUpdatePermission,
  type Permission,
} from "@workspace/api-client-react";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { AppText } from "@/components/AppText";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Page } from "@/components/Page";
import { ScreenHeading } from "@/components/ScreenHeading";
import { useColors } from "@/hooks/useColors";
import { useRouter } from "expo-router";

export default function PrivacyScreen() {
  const colors = useColors();
  const router = useRouter();
  const queryClient = useQueryClient();
  const permissionsQuery = useListPermissions();
  const updatePermission = useUpdatePermission();
  const deleteCategory = useDeleteCategoryData();
  const deleteAll = useDeleteAllData();
  const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [confirmEnableAll, setConfirmEnableAll] = useState(false);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const permissions = permissionsQuery.data ?? [];
  const sharingCount = permissions.filter(
    (permission) => permission.companionAllowed,
  ).length;
  const sharingStatus =
    permissions.length === 0
      ? "Custom settings"
      : sharingCount === permissions.length
        ? "All sharing on"
        : sharingCount === 0
          ? "All sharing off"
          : "Custom settings";

  const savePermission = (
    categoryId: string,
    data: { keepAllowed?: boolean; companionAllowed?: boolean },
  ) => {
    setActionError(null);
    updatePermission.mutate(
      { category: categoryId, data },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({
            queryKey: getListPermissionsQueryKey(),
          });
          void queryClient.invalidateQueries({
            queryKey: getGetCompanionConversationQueryKey(),
          });
        },
        onError: () => setActionError("Couldn't update that choice. Please try again."),
      },
    );
  };

  const confirmCategoryDelete = () => {
    if (!deleteTarget) return;
    const categoryId = deleteTarget.categoryId;
    deleteCategory.mutate(
      { category: categoryId },
      {
        onSuccess: () => {
          setDeleteTarget(null);
          setActionError(null);
          void queryClient.invalidateQueries({
            queryKey: getListMemoryNotesQueryKey(),
          });
          void queryClient.invalidateQueries({
            queryKey: getListCheckinsQueryKey(),
          });
        },
        onError: () => {
          setDeleteTarget(null);
          setActionError("Couldn't delete that information. Please try again.");
        },
      },
    );
  };

  const confirmAllDelete = () => {
    deleteAll.mutate(undefined, {
      onSuccess: () => {
        setConfirmDeleteAll(false);
        setActionError(null);
        queryClient.clear();
        void permissionsQuery.refetch();
      },
      onError: () => {
        setConfirmDeleteAll(false);
        setActionError("Couldn't delete the information. Please try again.");
      },
    });
  };

  const setAllPermissions = async (enabled: boolean) => {
    if (!permissions.length || bulkUpdating) return;
    setBulkUpdating(true);
    setActionError(null);
    try {
      for (const permission of permissions) {
        await updatePermission.mutateAsync({
          category: permission.categoryId,
          data: {
            keepAllowed: enabled,
            companionAllowed: enabled,
          },
        });
      }
      await queryClient.invalidateQueries({
        queryKey: getListPermissionsQueryKey(),
      });
      await queryClient.invalidateQueries({
        queryKey: getGetCompanionConversationQueryKey(),
      });
    } catch {
      setActionError(
        "Couldn't update every category. Please review your settings and try again.",
      );
      await permissionsQuery.refetch();
    } finally {
      setBulkUpdating(false);
    }
  };

  return (
    <Page>
      <ScreenHeading title="Privacy & Companion access" back />
      <View
        style={[
          styles.introCard,
          { backgroundColor: colors.companion, borderColor: colors.border },
        ]}
      >
        <AppText style={[styles.introTitle, { color: colors.foreground }]}>
          The more your Recovery Companion understands you, the more personalized
          your experience can become.
        </AppText>
        <AppText style={[styles.introCopy, { color: colors.foreground }]}>
          Much like a human health coach, your Companion can offer more relevant
          support when it knows about your experiences, symptoms, lifestyle and
          goals.
        </AppText>
        <AppText style={[styles.introCopy, { color: colors.foreground }]}>
          You're always in control. You decide what is kept and what your
          Companion can use, and you can change this at any time.
        </AppText>
      </View>

      <View
        style={[
          styles.sharingCard,
          { backgroundColor: colors.card, shadowColor: colors.foreground },
        ]}
      >
        <AppText
          accessibilityLiveRegion="polite"
          style={[styles.sharingStatus, { color: colors.foreground }]}
        >
          {sharingStatus}
        </AppText>
        <View style={styles.bulkButtons}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enable all sharing"
            testID="enable-all-sharing"
            disabled={bulkUpdating || permissions.length === 0}
            onPress={() => setConfirmEnableAll(true)}
            style={({ pressed }) => [
              styles.bulkButton,
              styles.enableAllButton,
              {
                backgroundColor: colors.teal,
                opacity:
                  bulkUpdating || permissions.length === 0
                    ? 0.55
                    : pressed
                      ? 0.78
                      : 1,
              },
            ]}
          >
            <AppText
              style={[styles.bulkButtonText, { color: colors.primaryForeground }]}
            >
              Enable all
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Disable all sharing without deleting stored information"
            testID="disable-all-sharing"
            disabled={bulkUpdating || permissions.length === 0}
            onPress={() => void setAllPermissions(false)}
            style={({ pressed }) => [
              styles.bulkButton,
              styles.disableAllButton,
              {
                borderColor: colors.border,
                opacity:
                  bulkUpdating || permissions.length === 0
                    ? 0.55
                    : pressed
                      ? 0.7
                      : 1,
              },
            ]}
          >
            <AppText
              style={[styles.bulkButtonText, { color: colors.foreground }]}
            >
              Disable all
            </AppText>
          </Pressable>
        </View>
        <AppText style={[styles.sharingNote, { color: colors.mutedForeground }]}>
          Turning sharing off does not delete stored information.
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="What the Companion remembers"
        testID="open-companion-memories"
        onPress={() => router.push("/memory")}
        style={({ pressed }) => [
          styles.memoryLink,
          {
            backgroundColor: colors.companion,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <View style={styles.memoryLinkCopy}>
          <AppText style={[styles.memoryLinkTitle, { color: colors.foreground }]}>
            What the Companion remembers
          </AppText>
          <AppText style={[styles.memoryLinkDetail, { color: colors.mutedForeground }]}>
            Review, edit, or remove saved notes
          </AppText>
        </View>
        <Feather name="chevron-right" size={22} color={colors.teal} />
      </Pressable>

      {permissionsQuery.isLoading ? (
        <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
          Loading your privacy choices…
        </AppText>
      ) : permissionsQuery.isError ? (
        <View style={styles.errorState}>
          <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
            Couldn't load your privacy choices.
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading privacy choices again"
            onPress={() => void permissionsQuery.refetch()}
            style={styles.retryButton}
          >
            <AppText style={[styles.retryText, { color: colors.teal }]}>
              Try again
            </AppText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.categoryList}>
          {permissions.map((permission) => (
            <View
              key={permission.categoryId}
              style={[
                styles.categoryCard,
                { backgroundColor: colors.card, shadowColor: colors.foreground },
              ]}
            >
              <AppText
                style={[styles.categoryTitle, { color: colors.foreground }]}
              >
                {permission.name}
              </AppText>
              <AppText
                style={[styles.categoryDescription, { color: colors.mutedForeground }]}
              >
                {permission.description}
              </AppText>
              <View style={styles.switchRow}>
                <AppText style={[styles.switchLabel, { color: colors.foreground }]}>
                  Keep this information
                </AppText>
                <Switch
                  accessibilityLabel={`Keep ${permission.name} information`}
                  accessibilityHint="When off, new information in this category is not saved."
                  testID={`keep-${permission.categoryId}`}
                  value={permission.keepAllowed}
                  disabled={updatePermission.isPending || bulkUpdating}
                  onValueChange={(value) =>
                    savePermission(permission.categoryId, { keepAllowed: value })
                  }
                  trackColor={{ false: colors.border, true: colors.teal }}
                  thumbColor={colors.card}
                  ios_backgroundColor={colors.border}
                />
              </View>
              <View style={styles.switchRow}>
                <AppText style={[styles.switchLabel, { color: colors.foreground }]}>
                  Companion can use this
                </AppText>
                <Switch
                  accessibilityLabel={`Allow Companion to use ${permission.name}`}
                  accessibilityHint={
                    permission.keepAllowed
                      ? "Choose whether the Recovery Companion can use this information."
                      : "Turn on information retention first."
                  }
                  testID={`companion-${permission.categoryId}`}
                  value={permission.companionAllowed}
                  disabled={
                    !permission.keepAllowed ||
                    updatePermission.isPending ||
                    bulkUpdating
                  }
                  onValueChange={(value) =>
                    savePermission(permission.categoryId, {
                      companionAllowed: value,
                    })
                  }
                  trackColor={{ false: colors.border, true: colors.teal }}
                  thumbColor={colors.card}
                  ios_backgroundColor={colors.border}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${permission.name} information`}
                testID={`delete-category-${permission.categoryId}`}
                onPress={() => setDeleteTarget(permission)}
                style={({ pressed }) => [
                  styles.deleteLink,
                  { opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <AppText style={[styles.deleteText, { color: colors.mutedForeground }]}>
                  Delete this information
                </AppText>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {actionError && (
        <AppText style={[styles.errorText, { color: colors.destructive }]}>
          {actionError}
        </AppText>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete all my information"
        testID="delete-all-data"
        onPress={() => setConfirmDeleteAll(true)}
        style={({ pressed }) => [
          styles.deleteAll,
          {
            borderColor: colors.border,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <AppText style={[styles.deleteAllText, { color: colors.destructive }]}>
          Delete all my information
        </AppText>
      </Pressable>

      <ConfirmDialog
        visible={confirmEnableAll}
        title="Enable all sharing?"
        message="Turn on keeping and Companion access for every category? You can change any of them afterwards."
        confirmLabel="Enable all"
        onCancel={() => setConfirmEnableAll(false)}
        onConfirm={() => {
          setConfirmEnableAll(false);
          void setAllPermissions(true);
        }}
      />
      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? "this"} information?`}
        message="This permanently deletes saved information in this category and memories derived from it."
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmCategoryDelete}
      />
      <ConfirmDialog
        visible={confirmDeleteAll}
        title="Delete all my information?"
        message="This deletes saved information and resets all category permissions to off. The fictional demo persona remains available."
        confirmLabel="Delete all"
        onCancel={() => setConfirmDeleteAll(false)}
        onConfirm={confirmAllDelete}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  introCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 17,
    gap: 10,
  },
  introTitle: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "700",
  },
  introCopy: {
    fontSize: 16,
    lineHeight: 23,
  },
  sharingCard: {
    minHeight: 150,
    borderRadius: 20,
    padding: 17,
    gap: 10,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 9,
    elevation: 1,
  },
  sharingStatus: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
  },
  bulkButtons: {
    flexDirection: "row",
    gap: 10,
  },
  bulkButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  enableAllButton: {},
  disableAllButton: {
    borderWidth: 1,
  },
  bulkButtonText: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "600",
    textAlign: "center",
  },
  sharingNote: {
    fontSize: 15,
    lineHeight: 21,
  },
  memoryLink: {
    minHeight: 78,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  memoryLinkCopy: {
    flex: 1,
    gap: 4,
  },
  memoryLinkTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
  },
  memoryLinkDetail: {
    fontSize: 16,
    lineHeight: 21,
  },
  categoryList: {
    gap: 14,
  },
  categoryCard: {
    minHeight: 200,
    borderRadius: 21,
    padding: 18,
    gap: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 1,
  },
  categoryTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "700",
  },
  categoryDescription: {
    fontSize: 16,
    lineHeight: 22,
  },
  switchRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  switchLabel: {
    flex: 1,
    fontSize: 17,
    lineHeight: 23,
  },
  deleteLink: {
    minHeight: 48,
    alignSelf: "flex-start",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  deleteText: {
    fontSize: 15,
    lineHeight: 20,
    textDecorationLine: "underline",
  },
  deleteAll: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  deleteAllText: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
    textAlign: "center",
  },
  errorState: {
    gap: 8,
  },
  stateText: {
    fontSize: 17,
    lineHeight: 24,
  },
  retryButton: {
    minHeight: 48,
    alignSelf: "flex-start",
    justifyContent: "center",
  },
  retryText: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 16,
    lineHeight: 22,
  },
});
