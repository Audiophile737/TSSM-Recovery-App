import assert from "node:assert/strict";
import test from "node:test";
import { buildContextFromPermissions } from "../src/lib/companion-context-policy.ts";

const notes = [
  { text: "Prefers short practices", sourceCategories: ["preferences_goals"] },
  {
    text: "Slow breathing helps when anxious",
    sourceCategories: ["checkins", "practices"],
  },
];

function testCategories(calls) {
  return [
    {
      id: "checkins",
      name: "Check-ins",
      summarize: async () => {
        calls.push("checkins");
        return "Recent check-ins: low 2";
      },
    },
    {
      id: "practices",
      name: "Practices",
      summarize: async () => {
        calls.push("practices");
        return "Practice sessions: 1";
      },
    },
    {
      id: "memory",
      name: "Memory",
      summarize: async (_userId, allowed) => {
        calls.push("memory");
        const eligible = notes.filter(
          (note) =>
            note.sourceCategories.length > 0 &&
            note.sourceCategories.every((source) => allowed.has(source)),
        );
        return eligible.length
          ? eligible.map((note) => note.text).join("; ")
          : null;
      },
    },
  ];
}

test("withdrawing check-in permission removes its summary and derived memory", async () => {
  const calls = [];
  const result = await buildContextFromPermissions(
    "alex",
    [
      { categoryId: "checkins", keepAllowed: true, companionAllowed: true },
      { categoryId: "practices", keepAllowed: true, companionAllowed: true },
      { categoryId: "memory", keepAllowed: true, companionAllowed: true },
    ],
    testCategories(calls),
  );
  assert.deepEqual(result.usedCategories, ["checkins", "practices", "memory"]);
  assert.match(result.text, /Slow breathing helps when anxious/);

  calls.length = 0;
  const withdrawn = await buildContextFromPermissions(
    "alex",
    [
      { categoryId: "checkins", keepAllowed: true, companionAllowed: false },
      { categoryId: "practices", keepAllowed: true, companionAllowed: true },
      { categoryId: "memory", keepAllowed: true, companionAllowed: true },
    ],
    testCategories(calls),
  );
  assert.deepEqual(withdrawn.usedCategories, ["practices"]);
  assert.doesNotMatch(withdrawn.text, /Recent check-ins|Slow breathing helps/);
  assert.deepEqual(calls, ["practices", "memory"]);
});

test("Jordan with no enabled categories produces no context or provider reads", async () => {
  const calls = [];
  const result = await buildContextFromPermissions(
    "jordan",
    [
      { categoryId: "checkins", keepAllowed: false, companionAllowed: false },
      { categoryId: "practices", keepAllowed: false, companionAllowed: false },
      { categoryId: "memory", keepAllowed: false, companionAllowed: false },
    ],
    testCategories(calls),
  );
  assert.deepEqual(result, { usedCategories: [], text: "" });
  assert.deepEqual(calls, []);
});
