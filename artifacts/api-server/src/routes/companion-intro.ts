import { eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  GetCompanionIntroHeader,
  GetCompanionIntroResponse,
  UpdateCompanionIntroBody,
  UpdateCompanionIntroHeader,
  UpdateCompanionIntroResponse,
} from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";
import { getDemoUserId } from "../middlewares/demo-user";

const router: IRouter = Router();

router.get("/me/companion-intro", async (req, res): Promise<void> => {
  GetCompanionIntroHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const [user] = await db
    .select({ seenAt: usersTable.companionIntroSeenAt })
    .from(usersTable)
    .where(eq(usersTable.id, getDemoUserId(req)))
    .limit(1);

  res.json(
    GetCompanionIntroResponse.parse({
      seenAt: user?.seenAt?.toISOString() ?? null,
    }),
  );
});

router.patch("/me/companion-intro", async (req, res): Promise<void> => {
  UpdateCompanionIntroHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const body = UpdateCompanionIntroBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid Companion introduction update." });
    return;
  }
  if (!body.data.seen && process.env.NODE_ENV === "production") {
    res.status(404).json({ error: "Not found." });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set({
      companionIntroSeenAt: body.data.seen ? new Date() : null,
    })
    .where(eq(usersTable.id, getDemoUserId(req)))
    .returning({ seenAt: usersTable.companionIntroSeenAt });

  res.json(
    UpdateCompanionIntroResponse.parse({
      seenAt: user?.seenAt?.toISOString() ?? null,
    }),
  );
});

export default router;
