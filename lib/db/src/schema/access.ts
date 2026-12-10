import { createInsertSchema } from "drizzle-zod";
import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const accessTable = pgTable("access", {
  userId: text("user_id")
    .primaryKey()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  hasProgram: boolean("has_program").notNull().default(false),
  hasCompanion: boolean("has_companion").notNull().default(false),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
});

export const insertAccessSchema = createInsertSchema(accessTable);
export type InsertAccess = z.infer<typeof insertAccessSchema>;
export type Access = typeof accessTable.$inferSelect;
