import { db, permissionsTable } from "@workspace/db";
import { categoryRegistry } from "../categories";

export async function ensurePermissionRows(userId: string): Promise<void> {
  await db
    .insert(permissionsTable)
    .values(
      categoryRegistry.map((category) => ({
        userId,
        categoryId: category.id,
        keepAllowed: category.defaultKeepAllowed,
        companionAllowed: false,
      })),
    )
    .onConflictDoNothing();
}
