import type Anthropic from "@anthropic-ai/sdk";

export type PlainHistoryMessage = {
  role: "user" | "assistant";
  text: string;
};

export type CompanionContext = {
  usedCategories: string[];
  text: string;
};

export type CheckinTurnContext = {
  feeling: "struggling" | "low" | "okay" | "good" | "great";
  prompt: string;
};

export type StoredTurnRow = {
  role: "user" | "assistant";
  text: string;
  usedCategories: string[];
};

export const EMPTY_REPLY =
  "I'm here with you. I wasn't able to form a helpful reply just now. Please try again, or reach out to someone you trust.";
export const REFUSAL_REPLY =
  "I'm sorry, but I can't help with that request. I can stay with you and help you think about a safer next step.";

type CreateParams = Parameters<
  Anthropic["beta"]["messages"]["create"]
>[0];
type CreateResponse = Awaited<
  ReturnType<Anthropic["beta"]["messages"]["create"]>
>;

export type CompanionClient = Pick<Anthropic, "beta">;
export type CompanionRuntimeConfig = {
  model: string;
  effort: "low" | "medium" | "high";
};
export type CompanionSystemBlocks = NonNullable<
  Parameters<Anthropic["beta"]["messages"]["create"]>[0]["system"]
>;

export function buildNewUserContextBlock(
  context: CompanionContext,
  firstName: string,
  checkin?: CheckinTurnContext,
): string {
  const allowedContext = context.text.trim()
    ? context.text.trim()
    : "Nothing has been shared; rely on this conversation only.";
  const sections = [
    "What this person has allowed you to use (current, from the app):",
    allowedContext,
    `Demo persona: ${firstName}.`,
  ];
  if (checkin) {
    const feeling =
      checkin.feeling.charAt(0).toUpperCase() + checkin.feeling.slice(1);
    sections.push(
      `The person just checked in feeling ${feeling} and was asked: '${checkin.prompt}'. Their reply follows. Respond warmly and specifically to what they actually shared, in a few short sentences. Reflect back what you heard. Unless they seem depleted or their words call for a direct answer, ask one gentle, open question that helps you understand their experience better. Don't give generic advice, lists, or more than one question.`,
    );
  }
  return sections.join("\n");
}

export function buildCompanionMessages(
  history: readonly PlainHistoryMessage[],
  context: CompanionContext,
  firstName: string,
  userText: string,
  checkin?: CheckinTurnContext,
): NonNullable<CreateParams["messages"]> {
  const previousMessages = history.map(({ role, text }) => ({
    role,
    content: text,
  }));
  return [
    ...previousMessages,
    {
      role: "user",
      content: [
        {
          type: "text",
          text: buildNewUserContextBlock(context, firstName, checkin),
        },
        { type: "text", text: userText },
      ],
    },
  ];
}

export function createStoredTurnRows(
  userText: string,
  assistantText: string,
  usedCategoryIds: readonly string[],
): StoredTurnRow[] {
  return [
    { role: "user", text: userText, usedCategories: [] },
    {
      role: "assistant",
      text: assistantText,
      usedCategories: [...usedCategoryIds],
    },
  ];
}

export function buildCompanionReplyLogMetadata(input: {
  userId: string;
  conversationId: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  usedCategories: readonly string[];
}) {
  return {
    event: "companion_reply",
    userId: input.userId,
    conversationId: input.conversationId,
    inputTokens: input.inputTokens,
    outputTokens: input.outputTokens,
    costUsd: input.costUsd,
    usedCategories: [...input.usedCategories],
  };
}

export function isCrisisMessage(text: string): boolean {
  const selfHarm =
    /\b(suicid(?:e|al)|self[- ]?harm|kill(?:ing)? myself|hurt myself|cut myself|end my life|want(?:ing)? to die|don't want to live|do not want to live|overdos(?:e|ed)|took too many (?:pills|tablets|medications))\b/i;
  const chestEmergency =
    /\b(chest (?:pain|pressure)|can't breathe|cannot breathe|difficulty breathing|trouble breathing|shortness of breath)\b/i;
  return selfHarm.test(text) || chestEmergency.test(text);
}

export type CompanionModelResult = {
  reply: string;
  refused: boolean;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
};

export async function requestCompanionReply(
  client: CompanionClient,
  config: CompanionRuntimeConfig,
  system: CompanionSystemBlocks,
  history: readonly PlainHistoryMessage[],
  context: CompanionContext,
  firstName: string,
  userText: string,
  checkin?: CheckinTurnContext,
): Promise<CompanionModelResult> {
  const response: CreateResponse = await client.beta.messages.create({
    model: config.model,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: config.effort },
    system,
    messages: buildCompanionMessages(
      history,
      context,
      firstName,
      userText,
      checkin,
    ),
  });

  const refused = response.stop_reason === "refusal";
  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();

  return {
    reply: refused ? REFUSAL_REPLY : text || EMPTY_REPLY,
    refused,
    model: response.model || config.model,
    inputTokens: response.usage.input_tokens ?? 0,
    outputTokens: response.usage.output_tokens ?? 0,
    cacheCreationInputTokens: response.usage.cache_creation_input_tokens ?? 0,
    cacheReadInputTokens: response.usage.cache_read_input_tokens ?? 0,
  };
}
