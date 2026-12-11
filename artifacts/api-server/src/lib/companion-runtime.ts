import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";
import path from "node:path";

export type CompanionEffort = "low" | "medium" | "high";

export const MODEL_PRICES_PER_MILLION: Record<
  string,
  { input: number; output: number; cacheWrite: number; cacheRead: number }
> = {
  "claude-opus-5-5": {
    input: 4,
    output: 20,
    cacheWrite: 5,
    cacheRead: 0.2,
  },
  "claude-sonnet-5-5": {
    input: 2,
    output: 10,
    cacheWrite: 2.5,
    cacheRead: 0.1,
  },
};

function requiredKnowledgeFile(name: string): string {
  return readFileSync(path.resolve(process.cwd(), "knowledge", name), "utf8");
}

export const companionInstructions = requiredKnowledgeFile(
  "companion-instructions.md",
).trimEnd();
export const companionBookText = requiredKnowledgeFile("tssm-book.txt").trim();

const configuredModel = process.env.COMPANION_MODEL?.trim() || "claude-opus-5-5";
if (!MODEL_PRICES_PER_MILLION[configuredModel]) {
  throw new Error("COMPANION_MODEL must have a configured Companion price.");
}

const configuredEffort = process.env.COMPANION_EFFORT?.trim() || "low";
if (!["low", "medium", "high"].includes(configuredEffort)) {
  throw new Error("COMPANION_EFFORT must be low, medium, or high.");
}

const configuredLimit = process.env.COMPANION_DAILY_LIMIT?.trim() || "50";
const dailyLimit = Number(configuredLimit);
if (!Number.isInteger(dailyLimit) || dailyLimit < 1) {
  throw new Error("COMPANION_DAILY_LIMIT must be a positive integer.");
}

export const companionConfig = {
  model: configuredModel,
  effort: configuredEffort as CompanionEffort,
  dailyLimit,
};

type CreateParams = Parameters<Anthropic["beta"]["messages"]["create"]>[0];

export const companionSystemBlocks: NonNullable<CreateParams["system"]> = [
  { type: "text", text: companionInstructions },
  {
    type: "text",
    text: `# The Safety Signal Method — full text of the book\n\n${companionBookText}`,
    cache_control: { type: "ephemeral" },
  },
];

const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

// Keep the SDK client on the server only. No logging or client response exposes
// this value; a missing secret leaves the rest of the app fully usable.
export const anthropicClient = apiKey ? new Anthropic({ apiKey }) : null;
