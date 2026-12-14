import { randomUUID } from "node:crypto";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  sql,
} from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateCompanionConversationHeader,
  CreateCompanionConversationBody,
  CreateCompanionConversationResponse,
  GetCompanionConversationHeader,
  GetCompanionConversationResponse,
  GetCompanionUsageSummaryHeader,
  GetCompanionUsageSummaryResponse,
  PreviewCompanionContextHeader,
  PreviewCompanionContextResponse,
  SendCompanionMessageBody,
  SendCompanionMessageHeader,
  SendCompanionMessageResponse,
} from "@workspace/api-zod";
import {
  companionUsageTable,
  conversationsTable,
  db,
  messagesTable,
  permissionsTable,
  usersTable,
} from "@workspace/db";
import { getCategory } from "../categories";
import { buildCompanionContext } from "../lib/companion-context";
import {
  anthropicClient,
  companionConfig,
  companionSystemBlocks,
  MODEL_PRICES_PER_MILLION,
} from "../lib/companion-runtime";
import {
  buildCompanionReplyLogMetadata,
  createStoredTurnRows,
  isCrisisMessage,
  requestCompanionReply,
  type PlainHistoryMessage,
} from "../lib/companion-service";
import { ensurePermissionRows } from "../lib/permissions";
import { getDemoUserId } from "../middlewares/demo-user";

const router: IRouter = Router();

function parseDemoHeader(
  req: { get: (name: string) => string | undefined },
  schema: { parse: (value: unknown) => unknown },
): void {
  schema.parse({ "X-Demo-User": req.get("X-Demo-User") });
}

async function conversationRetentionAllowed(userId: string): Promise<boolean> {
  await ensurePermissionRows(userId);
  const [permission] = await db
    .select({ keepAllowed: permissionsTable.keepAllowed })
    .from(permissionsTable)
    .where(
      and(
        eq(permissionsTable.userId, userId),
        eq(permissionsTable.categoryId, "conversations"),
      ),
    )
    .limit(1);
  return permission?.keepAllowed === true;
}

async function firstNameForPersona(userId: string): Promise<string> {
  const [user] = await db
    .select({ displayName: usersTable.displayName })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  return user?.displayName.trim().split(/\s+/)[0] || userId;
}

async function existingConversationId(
  userId: string,
  candidate: string,
): Promise<number | null> {
  if (!/^\d+$/.test(candidate)) return null;
  const id = Number(candidate);
  if (!Number.isSafeInteger(id)) return null;
  const [conversation] = await db
    .select({ id: conversationsTable.id })
    .from(conversationsTable)
    .where(
      and(
        eq(conversationsTable.id, id),
        eq(conversationsTable.userId, userId),
      ),
    )
    .limit(1);
  return conversation?.id ?? null;
}

async function loadStoredHistory(
  conversationId: number,
): Promise<PlainHistoryMessage[]> {
  const rows = await db
    .select({
      role: messagesTable.role,
      text: messagesTable.text,
    })
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(desc(messagesTable.createdAt), desc(messagesTable.id))
    .limit(60);
  return rows
    .reverse()
    .flatMap((row) =>
      row.role === "user" || row.role === "assistant"
        ? [{ role: row.role, text: row.text }]
        : [],
    );
}

async function reserveUsageSlot(
  userId: string,
  conversationId: string,
): Promise<number | null> {
  const startOfUtcDay = new Date();
  startOfUtcDay.setUTCHours(0, 0, 0, 0);

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`,
    );
    const [usage] = await tx
      .select({ messageCount: count() })
      .from(companionUsageTable)
      .where(
        and(
          eq(companionUsageTable.userId, userId),
          gte(companionUsageTable.createdAt, startOfUtcDay),
        ),
      );
    if ((usage?.messageCount ?? 0) >= companionConfig.dailyLimit) return null;

    const [reservation] = await tx
      .insert(companionUsageTable)
      .values({
        userId,
        conversationId,
        model: companionConfig.model,
        effort: companionConfig.effort,
      })
      .returning({ id: companionUsageTable.id });
    return reservation?.id ?? null;
  });
}

function costEstimate(
  model: string,
  tokens: {
    inputTokens: number;
    outputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
  },
): number {
  const prices =
    MODEL_PRICES_PER_MILLION[model] ??
    MODEL_PRICES_PER_MILLION[companionConfig.model];
  return (
    (tokens.inputTokens * prices.input +
      tokens.outputTokens * prices.output +
      tokens.cacheCreationInputTokens * prices.cacheWrite +
      tokens.cacheReadInputTokens * prices.cacheRead) /
    1_000_000
  );
}

async function persistTurn(
  userId: string,
  candidateConversationId: string,
  userText: string,
  assistantText: string,
  usedCategoryIds: readonly string[],
): Promise<string> {
  return db.transaction(async (tx) => {
    let conversationId: number | null = null;
    if (/^\d+$/.test(candidateConversationId)) {
      const candidateId = Number(candidateConversationId);
      if (Number.isSafeInteger(candidateId)) {
        const [existing] = await tx
          .select({ id: conversationsTable.id })
          .from(conversationsTable)
          .where(
            and(
              eq(conversationsTable.id, candidateId),
              eq(conversationsTable.userId, userId),
            ),
          )
          .limit(1);
        conversationId = existing?.id ?? null;
      }
    }
    if (!conversationId) {
      const [conversation] = await tx
        .insert(conversationsTable)
        .values({ userId })
        .returning({ id: conversationsTable.id });
      if (!conversation) throw new Error("Conversation was not created.");
      conversationId = conversation.id;
    }

    const rows = createStoredTurnRows(
      userText,
      assistantText,
      usedCategoryIds,
    );
    await tx.insert(messagesTable).values(
      rows.map((row) => ({
        conversationId: conversationId!,
        role: row.role,
        text: row.text,
        usedCategories: row.usedCategories,
      })),
    );
    await tx
      .update(conversationsTable)
      .set({ updatedAt: new Date() })
      .where(eq(conversationsTable.id, conversationId));
    return String(conversationId);
  });
}

function categoryNames(categoryIds: readonly string[]): string[] {
  return categoryIds.flatMap((id) => {
    const category = getCategory(id);
    return category ? [category.name] : [];
  });
}

router.get("/companion/context-preview", async (req, res): Promise<void> => {
  if (process.env.NODE_ENV === "production") {
    res.status(404).json({ error: "Not found." });
    return;
  }
  parseDemoHeader(req, PreviewCompanionContextHeader);
  const result = await buildCompanionContext(getDemoUserId(req));
  res.json(PreviewCompanionContextResponse.parse(result));
});

router.post("/companion/conversation/new", async (req, res): Promise<void> => {
  parseDemoHeader(req, CreateCompanionConversationHeader);
  const body = CreateCompanionConversationBody.safeParse(req.body ?? {});
  if (!body.success) {
    res.status(400).json({ error: "Invalid conversation request." });
    return;
  }
  const userId = getDemoUserId(req);
  const kept = await conversationRetentionAllowed(userId);
  if (!kept) {
    res.json(
      CreateCompanionConversationResponse.parse({
        kept: false,
        conversationId: randomUUID(),
      }),
    );
    return;
  }

  const conversation = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(conversationsTable)
      .values({ userId })
      .returning({ id: conversationsTable.id });
    if (created && body.data.openingPrompt) {
      await tx.insert(messagesTable).values({
        conversationId: created.id,
        role: "assistant",
        text: body.data.openingPrompt,
        usedCategories: [],
      });
    }
    return created;
  });
  if (!conversation) {
    res.status(500).json({ error: "Something went wrong." });
    return;
  }
  req.log.info(
    { event: "companion_conversation_created", userId, conversationId: conversation.id },
    "Companion conversation created",
  );
  res.json(
    CreateCompanionConversationResponse.parse({
      kept: true,
      conversationId: String(conversation.id),
    }),
  );
});

router.get("/companion/conversation", async (req, res): Promise<void> => {
  parseDemoHeader(req, GetCompanionConversationHeader);
  const userId = getDemoUserId(req);
  const kept = await conversationRetentionAllowed(userId);
  if (!kept) {
    res.json(
      GetCompanionConversationResponse.parse({
        kept: false,
        conversationId: null,
        messages: [],
      }),
    );
    return;
  }

  const [conversation] = await db
    .select({ id: conversationsTable.id })
    .from(conversationsTable)
    .where(eq(conversationsTable.userId, userId))
    .orderBy(desc(conversationsTable.updatedAt), desc(conversationsTable.id))
    .limit(1);
  if (!conversation) {
    res.json(
      GetCompanionConversationResponse.parse({
        kept: true,
        conversationId: null,
        messages: [],
      }),
    );
    return;
  }

  const rows = await db
    .select({
      role: messagesTable.role,
      text: messagesTable.text,
      usedCategories: messagesTable.usedCategories,
      createdAt: messagesTable.createdAt,
    })
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversation.id))
    .orderBy(asc(messagesTable.createdAt), asc(messagesTable.id))
    .limit(60);
  const messages = rows.flatMap((row) => {
    if (row.role !== "user" && row.role !== "assistant") return [];
    return [
      {
        role: row.role,
        text: row.text,
        usedCategories: categoryNames(row.usedCategories),
        createdAt: row.createdAt.toISOString(),
      },
    ];
  });
  res.json(
    GetCompanionConversationResponse.parse({
      kept: true,
      conversationId: String(conversation.id),
      messages,
    }),
  );
});

router.post("/companion/message", async (req, res): Promise<void> => {
  parseDemoHeader(req, SendCompanionMessageHeader);
  const body = SendCompanionMessageBody.safeParse(req.body);
  if (!body.success || !body.data.text.trim()) {
    res.status(400).json({
      error: "Please enter a message before sending.",
      code: "invalid_message",
    });
    return;
  }
  const userId = getDemoUserId(req);

  if (!anthropicClient) {
    res.status(503).json({
      error: "The Companion isn't connected yet.",
      code: "companion_not_connected",
    });
    return;
  }

  const kept = await conversationRetentionAllowed(userId);
  let conversationId = body.data.conversationId || randomUUID();
  let persistentConversationId: number | null = null;
  if (kept && body.data.conversationId) {
    persistentConversationId = await existingConversationId(
      userId,
      body.data.conversationId,
    );
    if (persistentConversationId) {
      conversationId = String(persistentConversationId);
    } else if (/^\d+$/.test(body.data.conversationId)) {
      conversationId = randomUUID();
    }
  }

  const usageId = await reserveUsageSlot(userId, conversationId);
  if (usageId === null) {
    res.status(429).json({
      error: "You've reached today's Companion message limit. Please try again tomorrow.",
      code: "daily_limit_reached",
    });
    return;
  }

  let usageRecorded = false;
  try {
    const context = await buildCompanionContext(userId);
    const firstName = await firstNameForPersona(userId);
    const history = kept
      ? persistentConversationId
        ? await loadStoredHistory(persistentConversationId)
        : []
      : (body.data.history ?? []);
    const result = await requestCompanionReply(
      anthropicClient,
      companionConfig,
      companionSystemBlocks,
      history,
      context,
      firstName,
      body.data.text,
      body.data.checkin,
    );
    const usedCategories = categoryNames(context.usedCategories);
    const estimate = costEstimate(result.model, result);

    await db
      .update(companionUsageTable)
      .set({
        conversationId,
        model: result.model,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        cacheCreationInputTokens: result.cacheCreationInputTokens,
        cacheReadInputTokens: result.cacheReadInputTokens,
        estimatedCostUsd: estimate,
      })
      .where(eq(companionUsageTable.id, usageId));
    usageRecorded = true;

    if (result.refused) {
      req.log.info(
        { event: "companion_refusal", userId, conversationId },
        "Companion refused a request",
      );
    } else {
      req.log.info(
        buildCompanionReplyLogMetadata({
          userId,
          conversationId,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          costUsd: estimate,
          usedCategories: context.usedCategories,
        }),
        "Companion reply generated",
      );
    }

    if (kept) {
      const savedConversationId = await persistTurn(
        userId,
        conversationId,
        body.data.text,
        result.reply,
        context.usedCategories,
      );
      if (savedConversationId !== conversationId) {
        conversationId = savedConversationId;
        await db
          .update(companionUsageTable)
          .set({ conversationId })
          .where(eq(companionUsageTable.id, usageId));
      }
    }

    res.json(
      SendCompanionMessageResponse.parse({
        reply: result.reply,
        usedCategories,
        crisis: isCrisisMessage(body.data.text),
        conversationId,
      }),
    );
  } catch {
    if (!usageRecorded) {
      await db
        .delete(companionUsageTable)
        .where(eq(companionUsageTable.id, usageId));
    }
    req.log.error(
      { event: "companion_message_failed", userId, conversationId },
      "Companion message failed",
    );
    res.status(503).json({
      error: "The Companion couldn't respond just now. Please try again in a moment.",
      code: "companion_unavailable",
    });
  }
});

function rounded(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function totalsFromRow(row: {
  count: number;
  inputTokens: number;
  outputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
  estimatedCostUsd: number;
}) {
  const cost = Number(row.estimatedCostUsd ?? 0);
  const totalCount = Number(row.count ?? 0);
  return {
    count: totalCount,
    inputTokens: Number(row.inputTokens ?? 0),
    outputTokens: Number(row.outputTokens ?? 0),
    cacheCreationInputTokens: Number(row.cacheCreationInputTokens ?? 0),
    cacheReadInputTokens: Number(row.cacheReadInputTokens ?? 0),
    estimatedCostUsd: rounded(cost),
    averageCostPerReply: totalCount ? rounded(cost / totalCount) : 0,
  };
}

router.get("/companion/usage-summary", async (req, res): Promise<void> => {
  if (process.env.NODE_ENV === "production") {
    res.status(404).json({ error: "Not found." });
    return;
  }
  parseDemoHeader(req, GetCompanionUsageSummaryHeader);

  const [totals] = await db
    .select({
      count: count(companionUsageTable.id),
      inputTokens: sql<number>`coalesce(sum(${companionUsageTable.inputTokens}), 0)::int`,
      outputTokens: sql<number>`coalesce(sum(${companionUsageTable.outputTokens}), 0)::int`,
      cacheCreationInputTokens: sql<number>`coalesce(sum(${companionUsageTable.cacheCreationInputTokens}), 0)::int`,
      cacheReadInputTokens: sql<number>`coalesce(sum(${companionUsageTable.cacheReadInputTokens}), 0)::int`,
      estimatedCostUsd: sql<number>`coalesce(sum(${companionUsageTable.estimatedCostUsd}), 0)::float8`,
    })
    .from(companionUsageTable);
  const byPersona = await db
    .select({
      userId: usersTable.id,
      displayName: usersTable.displayName,
      count: count(companionUsageTable.id),
      inputTokens: sql<number>`coalesce(sum(${companionUsageTable.inputTokens}), 0)::int`,
      outputTokens: sql<number>`coalesce(sum(${companionUsageTable.outputTokens}), 0)::int`,
      cacheCreationInputTokens: sql<number>`coalesce(sum(${companionUsageTable.cacheCreationInputTokens}), 0)::int`,
      cacheReadInputTokens: sql<number>`coalesce(sum(${companionUsageTable.cacheReadInputTokens}), 0)::int`,
      estimatedCostUsd: sql<number>`coalesce(sum(${companionUsageTable.estimatedCostUsd}), 0)::float8`,
    })
    .from(usersTable)
    .leftJoin(companionUsageTable, eq(usersTable.id, companionUsageTable.userId))
    .groupBy(usersTable.id, usersTable.displayName)
    .orderBy(asc(usersTable.id));

  res.json(
    GetCompanionUsageSummaryResponse.parse({
      totals: totalsFromRow(totals),
      personas: byPersona.map((row) => ({
        userId: row.userId,
        displayName: row.displayName,
        ...totalsFromRow(row),
      })),
    }),
  );
});

export default router;
