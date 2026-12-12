import { createInsertSchema } from "drizzle-zod";
import { pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const energyTodayEnum = pgEnum("energy_today", ["low", "medium", "good"]);

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  // This optional value belongs to the preferences_goals category.
  energyToday: energyTodayEnum("energy_today"),
  companionIntroSeenAt: timestamp("companion_intro_seen_at", {
    withTimezone: true,
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  createdAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
