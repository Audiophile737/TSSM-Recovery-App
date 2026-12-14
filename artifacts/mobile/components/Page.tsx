import React, { ReactNode } from 'react';
import {
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { CrisisLink } from '@/components/CrisisLink';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';

type PageProps = {
  children: ReactNode;
  crisisSupport?: boolean;
  scroll?: boolean;
  keyboardAware?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export function Page({
  children,
  crisisSupport = false,
  scroll = true,
  keyboardAware = false,
  contentContainerStyle,
}: PageProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const webInsets =
    Platform.OS === 'web'
      ? {
          paddingTop: Math.max(67, insets.top),
          paddingBottom: 34,
        }
      : undefined;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.root, { backgroundColor: colors.background }, webInsets]}
    >
      {scroll ? (
        keyboardAware ? (
          <KeyboardAwareScrollViewCompat
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              contentContainerStyle,
              { paddingBottom: crisisSupport ? 18 : 28 },
            ]}
            bottomOffset={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </KeyboardAwareScrollViewCompat>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.content,
              contentContainerStyle,
              { paddingBottom: crisisSupport ? 18 : 28 },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        )
      ) : (
        <View style={[styles.fixedContent, contentContainerStyle]}>{children}</View>
      )}
      {crisisSupport && <CrisisLink />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 18,
    gap: 18,
  },
  fixedContent: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 18,
  },
});
