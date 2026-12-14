import assert from "node:assert/strict";
import test from "node:test";
import { saveReflectionWhenAllowed } from "../src/lib/checkin-reflection-policy.ts";

test("check-in reflection is not saved when retention is off", async () => {
  let saveCalls = 0;
  const result = await saveReflectionWhenAllowed(false, async () => {
    saveCalls += 1;
  });

  assert.deepEqual(result, { saved: false, value: null });
  assert.equal(saveCalls, 0);
});

test("check-in reflection is saved when retention is allowed", async () => {
  const result = await saveReflectionWhenAllowed(true, async () => "saved");

  assert.deepEqual(result, { saved: true, value: "saved" });
});
