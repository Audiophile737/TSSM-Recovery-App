import React from 'react';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { FeatureRow } from '@/components/FeatureRow';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useColors } from '@/hooks/useColors';

const lessons = [
  { id: 'why-neuro', title: 'Why your nervous system creates real symptoms' },
  { id: 'acceptance', title: 'Acceptance and making peace' },
  { id: 'somatic-tracking', title: 'Somatic tracking' },
];

export default function LearnScreen() {
  const router = useRouter();
  const colors = useColors();

  return (
    <Page>
      <ScreenHeading title="Learn" />
      <AppText style={{ color: colors.mutedForeground, fontSize: 17, lineHeight: 24 }}>
        Explore the program at a pace that works for you.
      </AppText>
      {lessons.map((lesson, index) => (
        <FeatureRow
          key={lesson.id}
          title={lesson.title}
          detail={`Lesson ${index + 1}`}
          accessibilityLabel={`Open lesson ${index + 1}: ${lesson.title}`}
          testID={`lesson-${lesson.id}`}
          onPress={() =>
            router.push({
              pathname: '/lesson/[id]',
              params: { id: lesson.id },
            })
          }
          icon="book-open"
        />
      ))}
    </Page>
  );
}
