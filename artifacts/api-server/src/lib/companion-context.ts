import { eq } from "drizzle-orm";
import { db, permissionsTable } from "@workspace/db";
import { categoryRegistry } from "../categories";
import { buildContextFromPermissions } from "./companion-context-policy";

export async function buildCompanionContext(
  userId: string,
): Promise<{ usedCategories: string[]; text: string }> {
  const permissions = await db
    .select({
      categoryId: permissionsTable.categoryId,
      keepAllowed: permissionsTable.keepAllowed,
      companionAllowed: permissionsTable.companionAllowed,
    })
    .from(permissionsTable)
    .where(eq(permissionsTable.userId, userId));

  return buildContextFromPermissions(userId, permissions, categoryRegistry);
}
