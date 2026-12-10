import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateCheckinBody,
  CreateCheckinHeader,
  CreateCheckinResponse,
  ListCheckinsHeader,
  ListCheckinsQueryParams,
  ListCheckinsResponse,
} from "@workspace/api-zod";
import { checkinsTable, db, permissionsTable } from "@workspace/db";
import { getDemoUserId } from "../middlewares/demo-user";
import { ensurePermissionRows } from "../lib/permissions";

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

export default router;
