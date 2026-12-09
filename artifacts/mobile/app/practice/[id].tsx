import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useColors } from '@/hooks/useColors';

const titles: Record<string, string> = {
  'safety-signal-reset': 'Safety Signal Reset',
  'slow-breathing': 'Slow breathing',
  'somatic-tracking-guide': 'Somatic tracking guide',
};

export default function PracticePlaceholderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();

  return (
    <Page>
      <ScreenHeading title={titles[id] ?? 'Practice'} back />
      <AppText style={{ color: colors.mutedForeground, fontSize: 18, lineHeight: 28 }}>
        Practice content coming in a later step
      </AppText>
    </Page>
  );
}
