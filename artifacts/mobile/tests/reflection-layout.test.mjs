import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  REFLECTION_CAPTION,
  REFLECTION_CONTINUE_LABEL,
} from "../utils/reflection-layout.ts";

const screen = await readFile(
  new URL("../app/checkin/reflect.tsx", import.meta.url),
  "utf8",
);

function inputSource() {
  const start = screen.indexOf("<AppTextInput");
  const end = screen.indexOf("/>", start);
  assert.notEqual(start, -1, "reflection input exists");
  assert.notEqual(end, -1, "reflection input is self-closing");
  return screen.slice(start, end);
}

test("reflection copy remains exact", () => {
  assert.equal(REFLECTION_CONTINUE_LABEL, "Continue with Companion");
  assert.equal(
    REFLECTION_CAPTION,
    "Optional. With your permission, reflections help your Companion better support you over time.",
  );
});

test("input sizing is static flex with internal scrolling", () => {
  const input = inputSource();
  assert.match(input, /onChangeText={setReflection}/);
  assert.match(input, /multiline/);
  assert.match(input, /scrollEnabled={true}/);
  assert.match(input, /textAlignVertical="top"/);
  assert.doesNotMatch(input, /onContentSizeChange|onFocus|height:/);
  assert.match(screen, /input:\s*\{[^}]*flex:\s*1[^}]*minHeight:\s*110/s);
});

test("no measured-height or scroll feedback loop remains", () => {
  for (const staleLayoutFeature of [
    "ScrollView",
    "onLayout",
    "bodyHeight",
    "actionsHeight",
    "measuredInputContentHeight",
    "calculateReflectionInputLayout",
    "estimateReflectionContentHeight",
    "scrollToEnd",
    "LayoutAnimation",
  ]) {
    assert.equal(
      screen.includes(staleLayoutFeature),
      false,
      `${staleLayoutFeature} is removed`,
    );
  }
  assert.match(screen, /onChangeText={setReflection}/);
  assert.match(screen, /setKeyboardVisible\(true\)/);
});

test("the caption, errors, and actions follow the flex input in normal flow", () => {
  const inputIndex = screen.indexOf("<AppTextInput");
  const captionIndex = screen.indexOf("REFLECTION_CAPTION", inputIndex);
  const errorIndex = screen.indexOf("{error &&", captionIndex);
  const actionsIndex = screen.indexOf('<View style={styles.actions}>', errorIndex);

  assert.ok(inputIndex < captionIndex);
  assert.ok(captionIndex < errorIndex);
  assert.ok(errorIndex < actionsIndex);
  assert.match(screen, /behavior="padding"/);
  assert.match(screen, /paddingBottom:\s*8/);
  assert.doesNotMatch(screen, /keyboardVisible\s*\?/);
});
