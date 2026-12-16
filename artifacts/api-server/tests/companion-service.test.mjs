import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCompanionReplyLogMetadata,
  buildCompanionMessages,
  createStoredTurnRows,
  requestCompanionReply,
} from "../src/lib/companion-service.ts";
import { buildContextFromPermissions } from "../src/lib/companion-context-policy.ts";
import { SendCompanionMessageBody } from "../../../lib/api-zod/src/generated/api.ts";

const config = { model: "claude-opus-5-5", effort: "low" };
const system = [
  { type: "text", text: "Static instructions" },
  {
    type: "text",
    text: "# The Safety Signal Method — full text of the book\n\n",
    cache_control: { type: "ephemeral" },
  },
];

function createMockClient() {
  const calls = [];
  const client = {
    beta: {
      messages: {
        async create(params) {
          calls.push(params);
          return {
            stop_reason: "end_turn",
            model: "claude-opus-5-5",
            content: [{ type: "text", text: "A calm reply." }],
            usage: {
              input_tokens: 12,
              output_tokens: 7,
              cache_creation_input_tokens: 3,
              cache_read_input_tokens: 4,
            },
          };
        },
      },
    },
  };
  return { client, calls };
}

function contextBlockFromRequest(request) {
  const message = request.messages.at(-1);
  assert.equal(message.role, "user");
  assert.ok(Array.isArray(message.content));
  return message.content[0].text;
}

test("Jordan's request contains no stored personal context", async () => {
  const { client, calls } = createMockClient();
  await requestCompanionReply(
    client,
    config,
    system,
    [],
    { usedCategories: [], text: "" },
    "Jordan",
    "Hello",
  );

  const contextBlock = contextBlockFromRequest(calls[0]);
  assert.match(contextBlock, /Nothing has been shared/);
  assert.match(contextBlock, /Demo persona: Jordan/);
  assert.doesNotMatch(contextBlock, /ME\/CFS|check-in|reflection|journal|energy today/i);
});

test("withdrawing check-in access removes that context from the next request", async () => {
  const { client, calls } = createMockClient();
  const categories = [
    {
      id: "checkins",
      name: "Check-ins",
      summarize: async () => "Recent check-ins: low and struggling",
    },
  ];
  const withAccess = await buildContextFromPermissions(
    "alex",
    [{ categoryId: "checkins", keepAllowed: true, companionAllowed: true }],
    categories,
  );
  await requestCompanionReply(
    client,
    config,
    system,
    [],
    withAccess,
    "Alex",
    "First",
  );
  assert.match(contextBlockFromRequest(calls[0]), /Recent check-ins/);

  const afterWithdrawal = await buildContextFromPermissions(
    "alex",
    [{ categoryId: "checkins", keepAllowed: true, companionAllowed: false }],
    categories,
  );
  await requestCompanionReply(
    client,
    config,
    system,
    [],
    afterWithdrawal,
    "Alex",
    "Second",
  );
  assert.doesNotMatch(contextBlockFromRequest(calls[1]), /Recent check-ins/);
  assert.match(contextBlockFromRequest(calls[1]), /Nothing has been shared/);
});

test("the context block is sent to the model but never included in stored messages", () => {
  const context = {
    usedCategories: ["checkins"],
    text: "Recent check-ins: private summary",
  };
  const requestMessages = buildCompanionMessages(
    [],
    context,
    "Alex",
    "Only my words are stored",
    { feeling: "good", prompt: "What has felt helpful today?" },
  );
  const contextBlock = requestMessages.at(-1).content[0].text;
  const storedRows = createStoredTurnRows(
    "Only my words are stored",
    "A reply",
    context.usedCategories,
  );

  assert.match(contextBlock, /private summary/);
  assert.equal(storedRows[0].text, "Only my words are stored");
  assert.doesNotMatch(
    JSON.stringify(storedRows),
    /private summary|What this person has allowed you to use/,
  );
  assert.doesNotMatch(
    JSON.stringify(storedRows),
    /What has felt helpful today\?|The person just checked in feeling/,
  );
});

test("a check-in reflection turn includes its feeling and prompt in current context", async () => {
  const { client, calls } = createMockClient();
  await requestCompanionReply(
    client,
    config,
    system,
    [{ role: "assistant", text: "The check-in prompt" }],
    { usedCategories: [], text: "" },
    "Alex",
    "My reflection",
    {
      feeling: "good",
      prompt: "What has felt helpful today?",
    },
  );

  const contextBlock = contextBlockFromRequest(calls[0]);
  assert.match(
    contextBlock,
    /The person just checked in feeling Good and was asked: 'What has felt helpful today\?'\. Their reply follows\. Respond warmly and specifically to what they actually shared, in a few short sentences\. Reflect back what you heard\. Unless they seem depleted or their words call for a direct answer, ask one gentle, open question that helps you understand their experience better\. Don't give generic advice, lists, or more than one question\./,
  );
  assert.equal(calls[0].messages.at(-1).content[1].text, "My reflection");
  assert.equal(calls[0].messages[0].content, "The check-in prompt");
  assert.deepEqual(calls[0].system, system);
  assert.doesNotMatch(calls[0].system.map((block) => block.text).join("\n"), /Their reply follows/);
});

test("the current mobile reflection request passes server-side body validation", () => {
  const parsed = SendCompanionMessageBody.safeParse({
    conversationId: "ephemeral-demo-conversation",
    text: "A short fictional reflection.",
    checkin: {
      feeling: "low",
      prompt: "A short fictional follow-up prompt?",
    },
  });
  assert.equal(parsed.success, true);
});

test("reply log metadata contains no conversation or reflection text", () => {
  const metadata = buildCompanionReplyLogMetadata({
    userId: "jordan",
    conversationId: "ephemeral-demo-conversation",
    inputTokens: 14,
    outputTokens: 8,
    costUsd: 0.001,
    usedCategories: [],
  });
  assert.deepEqual(Object.keys(metadata).sort(), [
    "conversationId",
    "costUsd",
    "event",
    "inputTokens",
    "outputTokens",
    "usedCategories",
    "userId",
  ]);
});

test("the Anthropic request uses the required beta fallback and no unsupported sampling settings", async () => {
  const { client, calls } = createMockClient();
  await requestCompanionReply(
    client,
    config,
    system,
    [{ role: "assistant", text: "Earlier reply" }],
    { usedCategories: [], text: "" },
    "Sam",
    "New message",
  );

  const request = calls[0];
  assert.equal(request.max_tokens, 4000);
  assert.deepEqual(request.betas, ["server-side-fallback-2026-07-01"]);
  assert.equal(request.fallbacks, "default");
  assert.ok(request.output_config.effort);
  for (const forbidden of ["thinking", "temperature", "top_p", "top_k"]) {
    assert.equal(Object.hasOwn(request, forbidden), false);
  }
  assert.equal(request.messages[0].content, "Earlier reply");
});
