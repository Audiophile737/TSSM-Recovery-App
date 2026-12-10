import React, { useEffect, useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import {
  getListMemoryNotesQueryKey,
  useDeleteMemoryNote,
  useListMemoryNotes,
  useListPermissions,
  useUpdateMemoryNote,
  type MemoryNote,
} from "@workspace/api-client-react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText, AppTextInput } from "@/components/AppText";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Page } from "@/components/Page";
import { ScreenHeading } from "@/components/ScreenHeading";
import { useColors } from "@/hooks/useColors";
import { useDemoPersona } from "@/contexts/DemoPersonaContext";

export default function MemoryScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const { personaId } = useDemoPersona();
  const memoryQuery = useListMemoryNotes();
  const permissionsQuery = useListPermissions();
  const updateMemory = useUpdateMemoryNote();
  const deleteMemory = useDeleteMemoryNote();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftText, setDraftText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MemoryNote | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const notes = memoryQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];

  useEffect(() => {
    setEditingId(null);
    setDraftText("");
    setDeleteTarget(null);
    setActionError(null);
  }, [personaId]);

  const saveNote = (id: number) => {
    setActionError(null);
    updateMemory.mutate(
      { id, data: { text: draftText.trim() } },
      {
        onSuccess: () => {
          setEditingId(null);
          setDraftText("");
          void queryClient.invalidateQueries({
            queryKey: getListMemoryNotesQueryKey(),
          });
        },
        onError: () => setActionError("Couldn't update that memory. Please try again."),
      },
    );
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    deleteMemory.mutate(
      { id },
      {
        onSuccess: () => {
          setDeleteTarget(null);
          setActionError(null);
          void queryClient.invalidateQueries({
            queryKey: getListMemoryNotesQueryKey(),
          });
        },
        onError: () => {
          setDeleteTarget(null);
          setActionError("Couldn't delete that memory. Please try again.");
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <Page>
        <ScreenHeading title="What the Companion remembers" back />
      <AppText style={[styles.intro, { color: colors.mutedForeground }]}>
        These notes are only available to your Recovery Companion when you allow
        memory and every source category.
      </AppText>

      {memoryQuery.isLoading ? (
        <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
          Loading saved notes…
        </AppText>
      ) : memoryQuery.isError ? (
        <View style={styles.stateBlock}>
          <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
            Couldn't load saved notes.
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading memory notes again"
            onPress={() => void memoryQuery.refetch()}
            style={styles.actionButton}
          >
            <AppText style={[styles.actionText, { color: colors.teal }]}>
              Try again
            </AppText>
          </Pressable>
        </View>
      ) : notes.length === 0 ? (
        <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
          No saved notes yet.
        </AppText>
      ) : (
        <View style={styles.noteList}>
          {notes.map((note) => {
            const editing = editingId === note.id;
            const sourceNames = note.sourceCategories.map(
              (categoryId) =>
                permissions.find((item) => item.categoryId === categoryId)?.name ??
                categoryId,
            );
            return (
              <View
                key={note.id}
                style={[
                  styles.noteCard,
                  { backgroundColor: colors.card, shadowColor: colors.foreground },
                ]}
              >
                {editing ? (
                  <AppTextInput
                    accessibilityLabel="Edit memory note"
                    testID={`memory-edit-${note.id}`}
                    multiline
                    maxLength={1000}
                    value={draftText}
                    onChangeText={setDraftText}
                    textAlignVertical="top"
                    style={[
                      styles.input,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.foreground,
                      },
                    ]}
                  />
                ) : (
                  <AppText style={[styles.noteText, { color: colors.foreground }]}>
                    {note.text}
                  </AppText>
                )}
                <AppText style={[styles.sources, { color: colors.mutedForeground }]}>
                  From: {sourceNames.join(", ") || "Unspecified category"}
                </AppText>
                <View style={styles.actions}>
                  {editing ? (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Save memory note"
                        testID={`memory-save-${note.id}`}
                        disabled={!draftText.trim() || updateMemory.isPending}
                        onPress={() => saveNote(note.id)}
                        style={({ pressed }) => [
                          styles.actionButton,
                          { opacity: pressed || updateMemory.isPending ? 0.65 : 1 },
                        ]}
                      >
                        <Feather name="check" size={18} color={colors.teal} />
                        <AppText style={[styles.actionText, { color: colors.teal }]}>
                          Save
                        </AppText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Cancel editing memory note"
                        onPress={() => {
                          setEditingId(null);
                          setDraftText("");
                        }}
                        style={styles.actionButton}
                      >
                        <AppText
                          style={[
                            styles.actionText,
                            { color: colors.mutedForeground },
                          ]}
                        >
                          Cancel
                        </AppText>
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Edit memory note"
                      testID={`memory-edit-button-${note.id}`}
                      onPress={() => {
                        setEditingId(note.id);
                        setDraftText(note.text);
                      }}
                      style={styles.actionButton}
                    >
                      <Feather name="edit-2" size={17} color={colors.teal} />
                      <AppText style={[styles.actionText, { color: colors.teal }]}>
                        Edit
                      </AppText>
                    </Pressable>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete memory note"
                    testID={`memory-delete-${note.id}`}
                    onPress={() => setDeleteTarget(note)}
                    style={styles.actionButton}
                  >
                    <Feather name="trash-2" size={17} color={colors.mutedForeground} />
                    <AppText
                      style={[
                        styles.actionText,
                        { color: colors.mutedForeground },
                      ]}
                    >
                      Delete
                    </AppText>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {actionError && (
        <AppText style={[styles.errorText, { color: colors.destructive }]}>
          {actionError}
        </AppText>
      )}

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete this memory?"
        message="This saved note will be permanently removed."
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
      </Page>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  intro: {
    fontSize: 17,
    lineHeight: 25,
  },
  noteList: {
    gap: 14,
  },
  noteCard: {
    borderRadius: 21,
    padding: 18,
    gap: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 1,
  },
  noteText: {
    fontSize: 18,
    lineHeight: 26,
  },
  sources: {
    fontSize: 15,
    lineHeight: 21,
  },
  input: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    lineHeight: 23,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  actionButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    gap: 6,
  },
  actionText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
  },
  stateBlock: {
    gap: 8,
  },
  stateText: {
    fontSize: 17,
    lineHeight: 24,
  },
  errorText: {
    fontSize: 16,
    lineHeight: 22,
  },
});
