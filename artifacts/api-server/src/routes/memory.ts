import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  DeleteMemoryNoteParams,
  DeleteMemoryNoteHeader,
  ListMemoryNotesHeader,
  ListMemoryNotesResponse,
  UpdateMemoryNoteBody,
  UpdateMemoryNoteHeader,
  UpdateMemoryNoteParams,
  UpdateMemoryNoteResponse,
} from "@workspace/api-zod";
import { db, memoryNotesTable } from "@workspace/db";
import { getDemoUserId } from "../middlewares/demo-user";

const router: IRouter = Router();

router.get("/memory", async (req, res): Promise<void> => {
  ListMemoryNotesHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const rows = await db
    .select()
    .from(memoryNotesTable)
    .where(eq(memoryNotesTable.userId, getDemoUserId(req)))
    .orderBy(desc(memoryNotesTable.updatedAt));
  res.json(
    ListMemoryNotesResponse.parse(
      rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
    ),
  );
});

router.patch("/memory/:id", async (req, res): Promise<void> => {
  UpdateMemoryNoteHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const params = UpdateMemoryNoteParams.safeParse(req.params);
  const body = UpdateMemoryNoteBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid memory note update." });
    return;
  }
  const [row] = await db
    .update(memoryNotesTable)
    .set({ text: body.data.text, updatedAt: new Date() })
    .where(
      and(
        eq(memoryNotesTable.id, params.data.id),
        eq(memoryNotesTable.userId, getDemoUserId(req)),
      ),
    )
    .returning();
  if (!row) {
    res.status(404).json({ error: "Memory note not found." });
    return;
  }
  res.json(
    UpdateMemoryNoteResponse.parse({
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }),
  );
});

router.delete("/memory/:id", async (req, res): Promise<void> => {
  DeleteMemoryNoteHeader.parse({ "X-Demo-User": req.get("X-Demo-User") });
  const params = DeleteMemoryNoteParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid memory note." });
    return;
  }
  const [deleted] = await db
    .delete(memoryNotesTable)
    .where(
      and(
        eq(memoryNotesTable.id, params.data.id),
        eq(memoryNotesTable.userId, getDemoUserId(req)),
      ),
    )
    .returning({ id: memoryNotesTable.id });
  if (!deleted) {
    res.status(404).json({ error: "Memory note not found." });
    return;
  }
  req.log.info(
    { event: "memory_note_deleted", userId: getDemoUserId(req), memoryNoteId: deleted.id },
    "Memory note deleted",
  );
  res.sendStatus(204);
});

export default router;
