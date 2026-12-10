import { eq } from "drizzle-orm";
import {
  accessTable,
  checkinsTable,
  journalEntriesTable,
  memoryNotesTable,
  permissionsTable,
  usersTable,
  db,
} from "@workspace/db";
import { categoryRegistry } from "../categories";

type DemoUser = {
  id: string;
  displayName: string;
  energyToday: "low" | "medium" | "good" | null;
  companionCategories: string[];
  memoryAllowed?: boolean;
};

const demoUsers: DemoUser[] = [
  {
    id: "alex",
    displayName: "Alex",
    energyToday: "low",
    companionCategories: ["checkins", "journal", "memory", "preferences_goals"],
    memoryAllowed: true,
  },
  {
    id: "sam",
    displayName: "Sam",
    energyToday: "medium",
    companionCategories: ["checkins"],
  },
  {
    id: "jordan",
    displayName: "Jordan",
    energyToday: null,
    companionCategories: [],
  },
];

const alexCheckinSeed = [
  ["low", "I needed a slower start this morning."],
  ["okay", "A quiet cup of tea helped me settle."],
  ["struggling", "Today felt harder, so I rested when I could."],
  ["low", "I kept plans small and took breaks."],
  ["good", "A calm evening felt comforting."],
  ["okay", "I noticed a little more ease after resting."],
  ["low", "My energy was limited, and I gave myself room."],
  ["good", "A familiar practice helped me feel steadier."],
  ["okay", "I moved through today at a gentle pace."],
  ["low", "I am taking things one moment at a time."],
] as const;

const samCheckinSeed = [
  ["okay", "A mixed day, with a few comfortable moments."],
  ["low", "I kept the afternoon gentle."],
  ["good", "It felt good to enjoy a quiet moment."],
] as const;

async function seedUser(user: DemoUser): Promise<void> {
  await db
    .insert(usersTable)
    .values({
      id: user.id,
      displayName: user.displayName,
      energyToday: user.energyToday,
    })
    .onConflictDoNothing();

  const permissions = categoryRegistry.map((category) => ({
    userId: user.id,
    categoryId: category.id,
    keepAllowed:
      user.id === "jordan"
        ? false
        : category.id === "memory" && user.memoryAllowed
          ? true
          : category.defaultKeepAllowed,
    companionAllowed: user.companionCategories.includes(category.id),
  }));
  await db.insert(permissionsTable).values(permissions).onConflictDoNothing();

  await db
    .insert(accessTable)
    .values({ userId: user.id, hasProgram: false, hasCompanion: false })
    .onConflictDoNothing();
}

async function seedCheckins(
  userId: string,
  rows: ReadonlyArray<readonly [string, string]>,
): Promise<boolean> {
  if (rows.length === 0) return false;
  const existing = await db
    .select({ id: checkinsTable.id })
    .from(checkinsTable)
    .where(eq(checkinsTable.userId, userId))
    .limit(1);
  if (existing.length) return false;

  const now = Date.now();
  await db.insert(checkinsTable).values(
    rows.map(([feeling, reflection], index) => ({
      userId,
      feeling: feeling as "struggling" | "low" | "okay" | "good" | "great",
      reflection,
      createdAt: new Date(now - (rows.length - index - 1) * 24 * 60 * 60 * 1000),
    })),
  );
  return true;
}

async function seedAlexJournals(): Promise<boolean> {
  const existing = await db
    .select({ id: journalEntriesTable.id })
    .from(journalEntriesTable)
    .where(eq(journalEntriesTable.userId, "alex"))
    .limit(1);
  if (existing.length) return false;
  await db.insert(journalEntriesTable).values([
    { userId: "alex", text: "I felt more at ease after giving myself extra time to rest." },
    { userId: "alex", text: "A quiet evening and a short practice made the day feel gentler." },
    { userId: "alex", text: "I can take things one step at a time without needing to push." },
  ]);
  return true;
}

async function seedAlexMemory(): Promise<boolean> {
  const existing = await db
    .select({ id: memoryNotesTable.id })
    .from(memoryNotesTable)
    .where(eq(memoryNotesTable.userId, "alex"))
    .limit(1);
  if (existing.length) return false;
  await db.insert(memoryNotesTable).values([
    {
      userId: "alex",
      text: "Prefers short practices in the evening",
      sourceCategories: ["preferences_goals"],
    },
    {
      userId: "alex",
      text: "Finds slow breathing helpful when anxious",
      sourceCategories: ["checkins", "practices"],
    },
  ]);
  return true;
}

export async function seedDemoData(): Promise<{
  users: number;
  checkins: number;
  journals: number;
  memories: number;
}> {
  for (const user of demoUsers) await seedUser(user);
  const alexCheckinsCreated = await seedCheckins("alex", alexCheckinSeed);
  const samCheckinsCreated = await seedCheckins("sam", samCheckinSeed);
  const journalsCreated = await seedAlexJournals();
  const memoriesCreated = await seedAlexMemory();

  return {
    users: demoUsers.length,
    checkins:
      (alexCheckinsCreated ? alexCheckinSeed.length : 0) +
      (samCheckinsCreated ? samCheckinSeed.length : 0),
    journals: journalsCreated ? 3 : 0,
    memories: memoriesCreated ? 2 : 0,
  };
}

