import { createInsertSchema } from "drizzle-zod";
import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const permissionEventsTable = pgTable("permission_events", {
  id: serial("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  categoryId: text("category_id").notNull(),
  field: text("field").notNull(),
  oldValue: text("old").notNull(),
  newValue: text("new").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPermissionEventSchema = createInsertSchema(permissionEventsTable).omit({
  id: true,
  at: true,
});
export type InsertPermissionEvent = z.infer<typeof insertPermissionEventSchema>;
export type PermissionEvent = typeof permissionEventsTable.$inferSelect;
