import { and, eq } from "drizzle-orm";
import { Router, type IRouter, type Request } from "express";
import {
  ListCategoriesHeader,
  ListCategoriesResponse,
  ListPermissionsHeader,
  ListPermissionsResponse,
  UpdatePermissionBody,
  UpdatePermissionHeader,
  UpdatePermissionParams,
  UpdatePermissionResponse,
} from "@workspace/api-zod";
import { db, permissionEventsTable, permissionsTable } from "@workspace/db";
import { categoryRegistry, getCategory, isCategoryId } from "../categories";
import { ensurePermissionRows } from "../lib/permissions";
import { getDemoUserId } from "../middlewares/demo-user";

const router: IRouter = Router();

function parseDemoHeader(
  req: Request,
  schema: { parse(value: unknown): unknown },
) {
  const value = req.headers["x-demo-user"];
  return schema.parse({
    "X-Demo-User": Array.isArray(value) ? value[0] : value,
  });
}

router.get("/categories", async (req, res): Promise<void> => {
  parseDemoHeader(req, ListCategoriesHeader);
  const response = categoryRegistry.map(({ id, name, description }) => ({
    id,
    name,
    description,
  }));
  res.json(ListCategoriesResponse.parse(response));
});

router.get("/permissions", async (req, res): Promise<void> => {
  parseDemoHeader(req, ListPermissionsHeader);
  const userId = getDemoUserId(req);
  await ensurePermissionRows(userId);
  const rows = await db
    .select({
      categoryId: permissionsTable.categoryId,
      keepAllowed: permissionsTable.keepAllowed,
      companionAllowed: permissionsTable.companionAllowed,
    })
    .from(permissionsTable)
    .where(eq(permissionsTable.userId, userId));
  const response = rows.flatMap((row) => {
    const category = getCategory(row.categoryId);
    return category
      ? [
          {
            categoryId: row.categoryId,
            name: category.name,
            description: category.description,
            keepAllowed: row.keepAllowed,
            companionAllowed: row.companionAllowed,
          },
        ]
      : [];
  });
  res.json(ListPermissionsResponse.parse(response));
});

router.put("/permissions/:category", async (req, res): Promise<void> => {
  parseDemoHeader(req, UpdatePermissionHeader);
  const params = UpdatePermissionParams.safeParse(req.params);
  const body = UpdatePermissionBody.safeParse(req.body);
  if (!params.success || !body.success || !isCategoryId(params.data?.category ?? "")) {
    res.status(400).json({ error: "Invalid permission update." });
    return;
  }
  if (body.data.keepAllowed === undefined && body.data.companionAllowed === undefined) {
    res.status(400).json({ error: "Invalid permission update." });
    return;
  }

  const userId = getDemoUserId(req);
  const category = getCategory(params.data.category);
  if (!category) {
    res.status(400).json({ error: "Invalid permission update." });
    return;
  }

  await ensurePermissionRows(userId);
  const [current] = await db
    .select()
    .from(permissionsTable)
    .where(
      and(
        eq(permissionsTable.userId, userId),
        eq(permissionsTable.categoryId, category.id),
      ),
    )
    .limit(1);
  if (!current) {
    res.status(400).json({ error: "Invalid permission update." });
    return;
  }

  const nextKeepAllowed = body.data.keepAllowed ?? current.keepAllowed;
  const requestedCompanionAllowed =
    body.data.companionAllowed ?? current.companionAllowed;
  const nextCompanionAllowed = nextKeepAllowed
    ? requestedCompanionAllowed
    : false;
  const changes = [
    {
      field: "keep_allowed",
      oldValue: current.keepAllowed,
      newValue: nextKeepAllowed,
    },
    {
      field: "companion_allowed",
      oldValue: current.companionAllowed,
      newValue: nextCompanionAllowed,
    },
  ].filter((change) => change.oldValue !== change.newValue);

  const [updated] = await db.transaction(async (tx) => {
    const result = await tx
      .update(permissionsTable)
      .set({
        keepAllowed: nextKeepAllowed,
        companionAllowed: nextCompanionAllowed,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(permissionsTable.userId, userId),
          eq(permissionsTable.categoryId, category.id),
        ),
      )
      .returning();
    if (changes.length) {
      await tx.insert(permissionEventsTable).values(
        changes.map((change) => ({
          userId,
          categoryId: category.id,
          field: change.field,
          oldValue: String(change.oldValue),
          newValue: String(change.newValue),
        })),
      );
    }
    return result;
  });

  req.log.info(
    {
      event: "permission_updated",
      userId,
      categoryId: category.id,
      changedFields: changes.length,
    },
    "Permission updated",
  );

  res.json(
    UpdatePermissionResponse.parse({
      categoryId: category.id,
      name: category.name,
      description: category.description,
      keepAllowed: updated.keepAllowed,
      companionAllowed: updated.companionAllowed,
    }),
  );
});

export default router;
