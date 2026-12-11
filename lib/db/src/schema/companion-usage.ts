import { createInsertSchema } from "drizzle-zod";
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const companionUsageTable = pgTable("companion_usage", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  // Conversation IDs are strings because non-retained conversations exist only
  // in the current device session and are never written to conversations.
  conversationId: text("conversation_id").notNull(),
  model: text("model").notNull(),
  effort: text("effort").notNull(),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  cacheCreationInputTokens: integer("cache_creation_input_tokens")
    .notNull()
    .default(0),
  cacheReadInputTokens: integer("cache_read_input_tokens").notNull().default(0),
  estimatedCostUsd: doublePrecision("estimated_cost_usd").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertCompanionUsageSchema = createInsertSchema(
  companionUsageTable,
).omit({
  id: true,
  createdAt: true,
});
export type InsertCompanionUsage = z.infer<typeof insertCompanionUsageSchema>;
export type CompanionUsage = typeof companionUsageTable.$inferSelect;
