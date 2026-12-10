import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const feelingEnum = pgEnum("feeling", ["struggling", "low", "okay", "good", "great"]);

export const checkinsTable = pgTable("checkins", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  feeling: feelingEnum("feeling").notNull(),
  energy: integer("energy"),
  sleep: integer("sleep"),
  stress: integer("stress"),
  reflection: text("reflection"),
  promptId: text("prompt_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check(
    "checkins_optional_scores_between_1_and_5",
    sql`(${table.energy} IS NULL OR ${table.energy} BETWEEN 1 AND 5)
      AND (${table.sleep} IS NULL OR ${table.sleep} BETWEEN 1 AND 5)
      AND (${table.stress} IS NULL OR ${table.stress} BETWEEN 1 AND 5)`,
  ),
]);

export const insertCheckinSchema = createInsertSchema(checkinsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertCheckin = z.infer<typeof insertCheckinSchema>;
export type Checkin = typeof checkinsTable.$inferSelect;
