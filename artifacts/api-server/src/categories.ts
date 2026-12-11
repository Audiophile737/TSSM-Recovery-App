import { desc, eq } from "drizzle-orm";
import {
  checkinsTable,
  companionUsageTable,
  conversationsTable,
  journalEntriesTable,
  lessonProgressTable,
  memoryNotesTable,
  practiceSessionsTable,
  usersTable,
  db,
} from "@workspace/db";

export type CategoryId = string;
export type CategoryDataExecutor = Pick<typeof db, "delete" | "update">;

export type CategoryDefinition = {
  id: CategoryId;
  name: string;
  description: string;
  defaultKeepAllowed: boolean;
  summarize: (
    userId: string,
    allowedCategoryIds?: ReadonlySet<string>,
  ) => Promise<string | null>;
  deleteData: (
    userId: string,
    executor?: CategoryDataExecutor,
  ) => Promise<void>;
};

function excerpt(value: string | null, maximumLength = 140): string | null {
  if (!value) return null;
  const cleaned = value.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.length > maximumLength
    ? `${cleaned.slice(0, maximumLength - 1)}…`
    : cleaned;
}

async function summarizeCheckins(userId: string): Promise<string | null> {
  const rows = await db
    .select({
      feeling: checkinsTable.feeling,
      reflection: checkinsTable.reflection,
    })
    .from(checkinsTable)
    .where(eq(checkinsTable.userId, userId))
    .orderBy(desc(checkinsTable.createdAt))
    .limit(7);

  if (!rows.length) return null;
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.feeling, (counts.get(row.feeling) ?? 0) + 1);
  const countText = [...counts.entries()]
    .map(([feeling, count]) => `${feeling}: ${count}`)
    .join(", ");
  const latestReflection = rows.find((row) => row.reflection)?.reflection ?? null;
  const reflectionText = excerpt(latestReflection);
  return `Recent check-ins (${rows.length}): ${countText}${reflectionText ? `. Latest reflection: ${reflectionText}` : ""}`;
}

async function summarizeJournal(userId: string): Promise<string | null> {
  const rows = await db
    .select({ text: journalEntriesTable.text })
    .from(journalEntriesTable)
    .where(eq(journalEntriesTable.userId, userId))
    .orderBy(desc(journalEntriesTable.createdAt))
    .limit(3);

  if (!rows.length) return null;
  const excerpts = rows
    .map((row) => excerpt(row.text, 110))
    .filter((value): value is string => Boolean(value));
  return excerpts.length
    ? `Recent journal entries (${rows.length}): ${excerpts.join(" | ")}`
    : `Journal entries kept: ${rows.length}`;
}

async function summarizeMemory(
  userId: string,
  allowedCategoryIds?: ReadonlySet<string>,
): Promise<string | null> {
  if (!allowedCategoryIds?.has("memory")) return null;
  const rows = await db
    .select({
      text: memoryNotesTable.text,
      sourceCategories: memoryNotesTable.sourceCategories,
    })
    .from(memoryNotesTable)
    .where(eq(memoryNotesTable.userId, userId))
    .orderBy(desc(memoryNotesTable.updatedAt))
    .limit(12);
  const allowedRows = rows.filter(
    (row) =>
      row.sourceCategories.length > 0 &&
      row.sourceCategories.every((categoryId) => allowedCategoryIds.has(categoryId)),
  );
  const notes = allowedRows
    .map((row) => excerpt(row.text, 180))
    .filter((value): value is string => Boolean(value));
  return notes.length ? `Saved memory notes: ${notes.join(" | ")}` : null;
}

async function summarizeLessons(userId: string): Promise<string | null> {
  const rows = await db
    .select({ completed: lessonProgressTable.completed })
    .from(lessonProgressTable)
    .where(eq(lessonProgressTable.userId, userId));
  if (!rows.length) return null;
  const completed = rows.filter((row) => row.completed).length;
  return `Program progress: ${completed} of ${rows.length} started lessons completed`;
}

async function summarizePractices(userId: string): Promise<string | null> {
  const rows = await db
    .select({ practiceId: practiceSessionsTable.practiceId })
    .from(practiceSessionsTable)
    .where(eq(practiceSessionsTable.userId, userId))
    .orderBy(desc(practiceSessionsTable.createdAt))
    .limit(10);
  return rows.length ? `Practice sessions recorded: ${rows.length}` : null;
}

async function summarizePreferences(userId: string): Promise<string | null> {
  const [user] = await db
    .select({ energyToday: usersTable.energyToday })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  return user?.energyToday ? `Energy today: ${user.energyToday}` : null;
}

const noSummary = async (): Promise<string | null> => null;
const noData = async (
  _userId: string,
  _executor?: CategoryDataExecutor,
): Promise<void> => {};

export const categoryRegistry: readonly CategoryDefinition[] = [
  {
    id: "checkins",
    name: "Check-ins",
    description: "Feelings and reflections you choose to record.",
    defaultKeepAllowed: true,
    summarize: summarizeCheckins,
    deleteData: async (userId, executor = db) => {
      await executor.delete(checkinsTable).where(eq(checkinsTable.userId, userId));
    },
  },
  {
    id: "journal",
    name: "Journal",
    description: "Personal journal entries you choose to keep.",
    defaultKeepAllowed: true,
    summarize: summarizeJournal,
    deleteData: async (userId, executor = db) => {
      await executor.delete(journalEntriesTable).where(eq(journalEntriesTable.userId, userId));
    },
  },
  {
    id: "conversations",
    name: "Conversations",
    description: "Messages exchanged with your Recovery Companion.",
    defaultKeepAllowed: false,
    summarize: noSummary,
    deleteData: async (userId, executor = db) => {
      await executor.delete(conversationsTable).where(eq(conversationsTable.userId, userId));
      await executor
        .delete(companionUsageTable)
        .where(eq(companionUsageTable.userId, userId));
    },
  },
  {
    id: "memory",
    name: "Companion memory",
    description: "Notes your Recovery Companion may remember from permitted information.",
    defaultKeepAllowed: false,
    summarize: summarizeMemory,
    deleteData: async (userId, executor = db) => {
      await executor.delete(memoryNotesTable).where(eq(memoryNotesTable.userId, userId));
    },
  },
  {
    id: "lessons",
    name: "Lessons",
    description: "Lessons you have started or completed.",
    defaultKeepAllowed: true,
    summarize: summarizeLessons,
    deleteData: async (userId, executor = db) => {
      await executor.delete(lessonProgressTable).where(eq(lessonProgressTable.userId, userId));
    },
  },
  {
    id: "practices",
    name: "Practices",
    description: "Practice sessions you choose to record.",
    defaultKeepAllowed: true,
    summarize: summarizePractices,
    deleteData: async (userId, executor = db) => {
      await executor.delete(practiceSessionsTable).where(eq(practiceSessionsTable.userId, userId));
    },
  },
  {
    id: "preferences_goals",
    name: "Preferences & goals",
    description: "Your preferences and goals for support.",
    defaultKeepAllowed: true,
    summarize: summarizePreferences,
    deleteData: async (userId, executor = db) => {
      await executor
        .update(usersTable)
        .set({ energyToday: null })
        .where(eq(usersTable.id, userId));
    },
  },
  {
    id: "wellbeing_trends",
    name: "Wellbeing trends",
    description: "Patterns over time from information you allow us to keep.",
    defaultKeepAllowed: false,
    summarize: noSummary,
    deleteData: noData,
  },
];

export function isCategoryId(value: string): value is CategoryId {
  return categoryRegistry.some((category) => category.id === value);
}

export function getCategory(value: string): CategoryDefinition | undefined {
  return categoryRegistry.find((category) => category.id === value);
}
