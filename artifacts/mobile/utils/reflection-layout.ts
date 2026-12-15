export const REFLECTION_CONTINUE_LABEL = "Continue with Companion";
export const REFLECTION_CAPTION =
  "Optional. With your permission, reflections help your Companion better support you over time.";

export const REFLECTION_INPUT_MIN_HEIGHT = 112;
export const REFLECTION_INPUT_MAX_HEIGHT = 320;
export const REFLECTION_INPUT_CONTENT_PADDING = 24;
export const REFLECTION_INPUT_ACTION_GAP = 16;

export function estimateReflectionContentHeight(
  text: string,
  contentWidth: number,
  fontScale = 1,
): number {
  if (!text) return 0;
  const scale = Math.min(Math.max(fontScale, 1), 1.3);
  const fontSize = 17 * scale;
  const lineHeight = Math.max(24, 24 * scale);
  const charactersPerLine = Math.max(
    12,
    Math.floor(contentWidth / (fontSize * 0.54)),
  );

  const lines = text.split("\n").reduce((total, paragraph) => {
    if (!paragraph.trim()) return total + 1;
    let lineCount = 1;
    let currentLength = 0;
    for (const word of paragraph.trim().split(/\s+/)) {
      if (word.length > charactersPerLine) {
        const wordLines = Math.ceil(word.length / charactersPerLine);
        lineCount += wordLines - 1;
        currentLength = word.length % charactersPerLine;
        continue;
      }
      const nextLength = currentLength ? currentLength + 1 + word.length : word.length;
      if (nextLength > charactersPerLine) {
        lineCount += 1;
        currentLength = word.length;
      } else {
        currentLength = nextLength;
      }
    }
    return total + lineCount;
  }, 0);

  return lines * lineHeight;
}

export type ReflectionInputLayout = {
  height: number;
  maxHeight: number;
  scrollEnabled: boolean;
};

export function calculateReflectionInputLayout({
  bodyHeight,
  actionsHeight,
  contentHeight,
}: {
  bodyHeight: number;
  actionsHeight: number;
  contentHeight: number;
}): ReflectionInputLayout {
  if (bodyHeight <= 0) {
    return {
      height: REFLECTION_INPUT_MIN_HEIGHT,
      maxHeight: REFLECTION_INPUT_MIN_HEIGHT,
      scrollEnabled: false,
    };
  }

  const availableHeight = Math.max(
    0,
    bodyHeight - actionsHeight - REFLECTION_INPUT_ACTION_GAP,
  );
  const maxHeight = Math.min(REFLECTION_INPUT_MAX_HEIGHT, availableHeight);
  const minHeight = Math.min(REFLECTION_INPUT_MIN_HEIGHT, maxHeight);
  const desiredHeight = Math.max(
    minHeight,
    contentHeight + REFLECTION_INPUT_CONTENT_PADDING,
  );
  const height = Math.min(desiredHeight, maxHeight);

  return {
    height,
    maxHeight,
    scrollEnabled:
      contentHeight + REFLECTION_INPUT_CONTENT_PADDING > height,
  };
}
