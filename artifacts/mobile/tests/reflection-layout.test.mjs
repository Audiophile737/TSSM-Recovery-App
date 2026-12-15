import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateReflectionInputLayout,
  estimateReflectionContentHeight,
  REFLECTION_CAPTION,
  REFLECTION_CONTINUE_LABEL,
  REFLECTION_INPUT_ACTION_GAP,
  REFLECTION_INPUT_MIN_HEIGHT,
} from "../utils/reflection-layout.ts";

const deviceCases = [
  { name: "320×568", width: 320, height: 568, topInset: 20, keyboard: 230 },
  { name: "375×667", width: 375, height: 667, topInset: 24, keyboard: 250 },
  { name: "393×852", width: 393, height: 852, topInset: 59, keyboard: 280 },
  { name: "430×932", width: 430, height: 932, topInset: 59, keyboard: 300 },
];

test("reflection copy uses the approved label and caption", () => {
  assert.equal(REFLECTION_CONTINUE_LABEL, "Continue with Companion");
  assert.equal(
    REFLECTION_CAPTION,
    "Optional. With your permission, reflections help your Companion better support you over time.",
  );
});

test("an empty reflection starts compact while longer text grows", () => {
  const width = 254;
  const emptyHeight = estimateReflectionContentHeight("", width);
  const longHeight = estimateReflectionContentHeight(
    "A gentle first line.\nA second thought with a little more detail.",
    width,
  );

  assert.equal(emptyHeight, 0);
  assert.equal(
    calculateReflectionInputLayout({
      bodyHeight: 560,
      actionsHeight: 118,
      contentHeight: emptyHeight,
    }).height,
    REFLECTION_INPUT_MIN_HEIGHT,
  );
  assert.ok(longHeight > emptyHeight);
});

test("long reflections stay bounded above the action buttons at phone sizes", () => {
  const actionsHeight = 118;
  const promptHeight = 96;
  const headerHeight = 52;
  const longReflection = Array.from(
    { length: 5 },
    (_, paragraph) =>
      `Paragraph ${paragraph + 1}.\nI noticed a change today.\nI am writing at my own pace.`,
  ).join("\n\n");
  const simulatedLines = longReflection.split("\n").length;
  const longReflectionContentHeight = simulatedLines * 24;
  assert.ok(simulatedLines >= 15);

  for (const device of deviceCases) {
    const bodyHeight =
      device.height - device.topInset - headerHeight - device.keyboard;
    const layout = calculateReflectionInputLayout({
      bodyHeight,
      actionsHeight,
      contentHeight: longReflectionContentHeight,
    });

    assert.ok(layout.height <= layout.maxHeight, `${device.name}: bounded field`);
    assert.ok(
      layout.height + actionsHeight + REFLECTION_INPUT_ACTION_GAP <= bodyHeight,
      `${device.name}: field and buttons fit above keyboard`,
    );
    assert.equal(layout.scrollEnabled, true, `${device.name}: long text scrolls internally`);
    assert.ok(promptHeight < bodyHeight, `${device.name}: prompt remains in the scroll area`);
  }
});

test("dismissing the keyboard lets a long reflection use more field height", () => {
  const device = deviceCases[0];
  const actionsHeight = 118;
  const topInset = device.topInset;
  const headerHeight = 52;
  const contentHeight = 18 * 24;
  const visibleBodyHeight =
    device.height - topInset - headerHeight - device.keyboard;
  const fullBodyHeight = device.height - topInset - headerHeight;

  const whileTyping = calculateReflectionInputLayout({
    bodyHeight: visibleBodyHeight,
    actionsHeight,
    contentHeight,
  });
  const afterDismiss = calculateReflectionInputLayout({
    bodyHeight: fullBodyHeight,
    actionsHeight,
    contentHeight,
  });

  assert.ok(afterDismiss.height > whileTyping.height);
  assert.equal(afterDismiss.scrollEnabled, true);
});
