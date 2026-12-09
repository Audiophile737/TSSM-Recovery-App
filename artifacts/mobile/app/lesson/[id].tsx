import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useColors } from '@/hooks/useColors';

const titles: Record<string, string> = {
  'why-neuro': 'Why your nervous system creates real symptoms',
  acceptance: 'Acceptance and making peace',
  'somatic-tracking': 'Somatic tracking',
};

export default function LessonPlaceholderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();

  return (
    <Page>
      <ScreenHeading title={titles[id] ?? 'Lesson'} back />
      <AppText style={{ color: colors.mutedForeground, fontSize: 18, lineHeight: 28 }}>
        Lesson content coming in a later step
      </AppText>
    </Page>
  );
}
