import { createInsertSchema } from "drizzle-zod";
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const permissionsTable = pgTable(
  "permissions",
  {
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    categoryId: text("category_id").notNull(),
    keepAllowed: boolean("keep_allowed").notNull().default(false),
    companionAllowed: boolean("companion_allowed").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.categoryId] }),
    check(
      "permissions_companion_requires_keep",
      sql`NOT ${table.companionAllowed} OR ${table.keepAllowed}`,
    ),
  ],
);

export const insertPermissionSchema = createInsertSchema(permissionsTable);
export type InsertPermission = z.infer<typeof insertPermissionSchema>;
export type Permission = typeof permissionsTable.$inferSelect;
