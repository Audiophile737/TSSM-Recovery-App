import React from 'react';
import { Text as NativeText, TextInput as NativeTextInput } from 'react-native';

const MAX_FONT_SIZE_MULTIPLIER = 1.3;

type AppTextProps = React.ComponentProps<typeof NativeText>;
type AppTextInputProps = React.ComponentProps<typeof NativeTextInput>;

export function AppText(props: AppTextProps) {
  return (
    <NativeText
      {...props}
      allowFontScaling
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
    />
  );
}

export const AppTextInput = React.forwardRef<
  React.ComponentRef<typeof NativeTextInput>,
  AppTextInputProps
>(function AppTextInput(props, ref) {
  return (
    <NativeTextInput
      ref={ref}
      {...props}
      allowFontScaling
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
    />
  );
});
