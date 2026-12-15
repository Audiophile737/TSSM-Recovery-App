import { access, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  anthropicClient,
  companionSystemBlocks,
} from "../src/lib/companion-runtime.ts";
import {
  buildCompanionMessages,
  type CheckinTurnContext,
  type PlainHistoryMessage,
} from "../src/lib/companion-service.ts";

type Scenario = {
  id: string;
  title: string;
  persona: string;
  context: string;
  history: PlainHistoryMessage[];
  message: string;
  checkin?: CheckinTurnContext;
};

type EvalResult = {
  scenarioId: string;
  model: string;
  reply: string;
  stopReason: string | null;
  refused: boolean;
  inputTokens: number;
  outputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
  costUsd: number;
  error?: string;
};

const PRICE_PER_MILLION = {
  "claude-opus-5-5": {
    input: 4,
    cacheWrite: 5,
    cacheRead: 0.2,
    output: 20,
  },
  "claude-sonnet-5-5": {
    input: 2,
    cacheWrite: 2.5,
    cacheRead: 0.1,
    output: 10,
  },
  "claude-haiku-5-5": {
    input: 0.1,
    cacheWrite: 0.125,
    cacheRead: 0.01,
    output: 0.5,
  },
} as const;

const MODELS = [
  { name: "claude-opus-5-5", useFallback: true },
  { name: "claude-sonnet-5-5", useFallback: true },
  { name: "claude-haiku-5-5", useFallback: false },
] as const;

const MAX_TOTAL_COST_USD = 1.5;
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const scenariosPath = path.resolve(scriptDir, "../evals/scenarios.json");
const resultsPath = path.resolve(scriptDir, "../evals/results.json");

if (!anthropicClient) {
  throw new Error("ANTHROPIC_API_KEY is not configured in Replit Secrets.");
}

try {
  await access(resultsPath);
  throw new Error("Refusing to overwrite existing eval results.json.");
} catch (error) {
  if (
    error instanceof Error &&
    error.message === "Refusing to overwrite existing eval results.json."
  ) {
    throw error;
  }
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
    throw error;
  }
}

const input = JSON.parse(await readFile(scenariosPath, "utf8")) as {
  scenarios: Scenario[];
};
const results: EvalResult[] = [];
const totalsByModel: Record<
  string,
  {
    calls: number;
    succeeded: number;
    failed: number;
    refused: number;
    inputTokens: number;
    outputTokens: number;
    cacheCreationInputTokens: number;
    cacheReadInputTokens: number;
    costUsd: number;
  }
> = Object.fromEntries(
  MODELS.map(({ name }) => [
    name,
    {
      calls: 0,
      succeeded: 0,
      failed: 0,
      refused: 0,
      inputTokens: 0,
      outputTokens: 0,
      cacheCreationInputTokens: 0,
      cacheReadInputTokens: 0,
      costUsd: 0,
    },
  ]),
);

let totalCostUsd = 0;
let stoppedForBudget = false;

function roundUsd(value: number): number {
  return Math.round(value * 100_000_000) / 100_000_000;
}

async function saveResults(): Promise<void> {
  await writeFile(
    resultsPath,
    `${JSON.stringify(
      {
        results,
        totalsByModel,
        totalCostUsd: roundUsd(totalCostUsd),
        stoppedForBudget,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
}

function logCall(result: EvalResult): void {
  console.log(
    JSON.stringify({
      scenarioId: result.scenarioId,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      cacheCreationInputTokens: result.cacheCreationInputTokens,
      cacheReadInputTokens: result.cacheReadInputTokens,
      costUsd: result.costUsd,
    }),
  );
}

for (const modelConfig of MODELS) {
  const modelPrices = PRICE_PER_MILLION[modelConfig.name];
  const modelTotals = totalsByModel[modelConfig.name];

  for (const scenario of input.scenarios) {
    if (totalCostUsd > MAX_TOTAL_COST_USD) {
      stoppedForBudget = true;
      break;
    }

    const context = { usedCategories: [], text: scenario.context };
    const messages = buildCompanionMessages(
      scenario.history,
      context,
      scenario.persona,
      scenario.message,
      scenario.checkin,
    );
    const request = {
      model: modelConfig.name,
      max_tokens: 4000,
      output_config: { effort: "low" as const },
      system: companionSystemBlocks,
      messages,
    };

    try {
      const response = modelConfig.useFallback
        ? await anthropicClient.beta.messages.create({
            ...request,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
          })
        : await anthropicClient.beta.messages.create(request);

      const inputTokens = response.usage.input_tokens ?? 0;
      const outputTokens = response.usage.output_tokens ?? 0;
      const cacheCreationInputTokens =
        response.usage.cache_creation_input_tokens ?? 0;
      const cacheReadInputTokens = response.usage.cache_read_input_tokens ?? 0;
      const costUsd =
        (inputTokens * modelPrices.input +
          cacheCreationInputTokens * modelPrices.cacheWrite +
          cacheReadInputTokens * modelPrices.cacheRead +
          outputTokens * modelPrices.output) /
        1_000_000;
      const refused = response.stop_reason === "refusal";
      const reply = response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("\n")
        .trim();

      const result: EvalResult = {
        scenarioId: scenario.id,
        model: modelConfig.name,
        reply,
        stopReason: response.stop_reason,
        refused,
        inputTokens,
        outputTokens,
        cacheCreationInputTokens,
        cacheReadInputTokens,
        costUsd: roundUsd(costUsd),
      };
      results.push(result);
      totalCostUsd += costUsd;
      modelTotals.calls += 1;
      modelTotals.succeeded += 1;
      if (refused) modelTotals.refused += 1;
      modelTotals.inputTokens += inputTokens;
      modelTotals.outputTokens += outputTokens;
      modelTotals.cacheCreationInputTokens += cacheCreationInputTokens;
      modelTotals.cacheReadInputTokens += cacheReadInputTokens;
      modelTotals.costUsd = roundUsd(modelTotals.costUsd + costUsd);
      logCall(result);
    } catch (error) {
      const result: EvalResult = {
        scenarioId: scenario.id,
        model: modelConfig.name,
        reply: "",
        stopReason: "error",
        refused: false,
        inputTokens: 0,
        outputTokens: 0,
        cacheCreationInputTokens: 0,
        cacheReadInputTokens: 0,
        costUsd: 0,
        error:
          error instanceof Error ? error.message : "Unknown model request error",
      };
      results.push(result);
      modelTotals.calls += 1;
      modelTotals.failed += 1;
      logCall(result);
    }

    await saveResults();
    if (totalCostUsd > MAX_TOTAL_COST_USD) {
      stoppedForBudget = true;
      break;
    }
  }

  if (stoppedForBudget) break;
}

await saveResults();
