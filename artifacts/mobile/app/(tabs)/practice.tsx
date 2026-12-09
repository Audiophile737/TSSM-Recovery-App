import React from 'react';
import { useRouter } from 'expo-router';
import { FeatureRow } from '@/components/FeatureRow';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';

const practices = [
  { id: 'safety-signal-reset', title: 'Safety Signal Reset' },
  { id: 'slow-breathing', title: 'Slow breathing' },
  { id: 'somatic-tracking-guide', title: 'Somatic tracking guide' },
];

export default function PracticeScreen() {
  const router = useRouter();

  return (
    <Page>
      <ScreenHeading title="Practice" />
      {practices.map((practice) => (
        <FeatureRow
          key={practice.id}
          title={practice.title}
          accessibilityLabel={`Open ${practice.title}`}
          testID={`practice-${practice.id}`}
          onPress={() =>
            router.push({
              pathname: '/practice/[id]',
              params: { id: practice.id },
            })
          }
          icon="wind"
        />
      ))}
    </Page>
  );
}
