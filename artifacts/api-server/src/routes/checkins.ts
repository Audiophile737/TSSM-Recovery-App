import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateCheckinBody,
  CreateCheckinHeader,
  CreateCheckinResponse,
  ListCheckinsHeader,
  ListCheckinsQueryParams,
  ListCheckinsResponse,
  UpdateCheckinReflectionBody,
  UpdateCheckinReflectionHeader,
  UpdateCheckinReflectionParams,
  UpdateCheckinReflectionResponse,
} from "@workspace/api-zod";
import { checkinsTable, db, permissionsTable } from "@workspace/db";
import { getDemoUserId } from "../middlewares/demo-user";
import { ensurePermissionRows } from "../lib/permissions";
import { saveReflectionWhenAllowed } from "../lib/checkin-reflection-policy";

const router: IRouter = Router();

router.post("/checkins", async (req, res): Promise<void> => {
  CreateCheckinHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const body = CreateCheckinBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid check-in." });
    return;
  }

  const userId = getDemoUserId(req);
  await ensurePermissionRows(userId);
  const [permission] = await db
    .select({ keepAllowed: permissionsTable.keepAllowed })
    .from(permissionsTable)
    .where(
      and(
        eq(permissionsTable.userId, userId),
        eq(permissionsTable.categoryId, "checkins"),
      ),
    )
    .limit(1);
  if (!permission?.keepAllowed) {
    res.status(201).json(CreateCheckinResponse.parse({ saved: false, checkin: null }));
    return;
  }

  const [saved] = await db
    .insert(checkinsTable)
    .values({
      userId,
      feeling: body.data.feeling,
      energy: body.data.energy,
      sleep: body.data.sleep,
      stress: body.data.stress,
      reflection: body.data.reflection,
      promptId: body.data.promptId,
    })
    .returning();
  res.status(201).json(
    CreateCheckinResponse.parse({
      saved: true,
      checkin: {
        ...saved,
        createdAt: saved.createdAt.toISOString(),
      },
    }),
  );
});

router.get("/checkins", async (req, res): Promise<void> => {
  ListCheckinsHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const query = ListCheckinsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid check-in request." });
    return;
  }
  const userId = getDemoUserId(req);
  const rows = await db
    .select()
    .from(checkinsTable)
    .where(eq(checkinsTable.userId, userId))
    .orderBy(desc(checkinsTable.createdAt))
    .limit(query.data.limit ?? 20);
  const response = rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
  res.json(ListCheckinsResponse.parse(response));
});

router.patch("/checkins/:id/reflection", async (req, res): Promise<void> => {
  UpdateCheckinReflectionHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const params = UpdateCheckinReflectionParams.safeParse(req.params);
  const body = UpdateCheckinReflectionBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid reflection." });
    return;
  }

  const userId = getDemoUserId(req);
  await ensurePermissionRows(userId);
  const result = await db.transaction(async (tx) => {
    const [permission] = await tx
      .select({ keepAllowed: permissionsTable.keepAllowed })
      .from(permissionsTable)
      .where(
        and(
          eq(permissionsTable.userId, userId),
          eq(permissionsTable.categoryId, "checkins"),
        ),
      )
      .for("update")
      .limit(1);

    return saveReflectionWhenAllowed(
      permission?.keepAllowed === true,
      async () => {
        const [updated] = await tx
          .update(checkinsTable)
          .set({
            reflection: body.data.reflection,
            promptId: body.data.promptId,
          })
          .where(
            and(
              eq(checkinsTable.id, params.data.id),
              eq(checkinsTable.userId, userId),
            ),
          )
          .returning({ id: checkinsTable.id });
        return updated ?? null;
      },
    );
  });

  res.json(
    UpdateCheckinReflectionResponse.parse({
      saved: result.saved && result.value !== null,
    }),
  );
});

export default router;
