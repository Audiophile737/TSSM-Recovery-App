import { and, eq, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  DeleteAllDataHeader,
  DeleteAllDataResponse,
  DeleteCategoryDataHeader,
  DeleteCategoryDataParams,
  DeleteCategoryDataResponse,
} from "@workspace/api-zod";
import {
  accessTable,
  db,
  memoryNotesTable,
  permissionEventsTable,
  permissionsTable,
  usersTable,
} from "@workspace/db";
import { categoryRegistry, getCategory, isCategoryId } from "../categories";
import { getDemoUserId } from "../middlewares/demo-user";

const router: IRouter = Router();

router.delete("/data/:category", async (req, res): Promise<void> => {
  DeleteCategoryDataHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const params = DeleteCategoryDataParams.safeParse(req.params);
  if (!params.success || !isCategoryId(params.data?.category ?? "")) {
    res.status(400).json({ error: "Unknown information category." });
    return;
  }
  const category = getCategory(params.data.category);
  if (!category) {
    res.status(400).json({ error: "Unknown information category." });
    return;
  }
  const userId = getDemoUserId(req);
  await db.transaction(async (tx) => {
    await category.deleteData(userId, tx);
    await tx
      .delete(memoryNotesTable)
      .where(
        and(
          eq(memoryNotesTable.userId, userId),
          sql`${memoryNotesTable.sourceCategories} @> ARRAY[${category.id}]::text[]`,
        ),
      );
  });
  req.log.info(
    { event: "category_data_deleted", userId, categoryId: category.id },
    "Category information deleted",
  );
  res.json(DeleteCategoryDataResponse.parse({ deleted: true }));
});

router.delete("/data", async (req, res): Promise<void> => {
  DeleteAllDataHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const userId = getDemoUserId(req);
  await db.transaction(async (tx) => {
    for (const category of categoryRegistry) {
      await category.deleteData(userId, tx);
    }
    await tx.delete(memoryNotesTable).where(eq(memoryNotesTable.userId, userId));
    await tx
      .delete(permissionEventsTable)
      .where(eq(permissionEventsTable.userId, userId));
    await tx.delete(permissionsTable).where(eq(permissionsTable.userId, userId));
    await tx.insert(permissionsTable).values(
      categoryRegistry.map((category) => ({
        userId,
        categoryId: category.id,
        keepAllowed: false,
        companionAllowed: false,
      })),
    );
    await tx
      .update(accessTable)
      .set({ hasProgram: false, hasCompanion: false, trialEndsAt: null })
      .where(eq(accessTable.userId, userId));
    await tx
      .update(usersTable)
      .set({ energyToday: null })
      .where(eq(usersTable.id, userId));
  });
  req.log.info(
    { event: "all_user_data_deleted", userId },
    "All user information deleted",
  );
  res.json(DeleteAllDataResponse.parse({ deleted: true }));
});

export default router;
