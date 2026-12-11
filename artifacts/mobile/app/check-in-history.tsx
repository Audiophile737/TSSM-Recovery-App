import React, { useCallback, useEffect, useRef } from 'react';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  useListCheckins,
  useListPermissions,
} from '@workspace/api-client-react';
import { AppText } from '@/components/AppText';
import { Page } from '@/components/Page';
import { ScreenHeading } from '@/components/ScreenHeading';
import { useDemoPersona } from '@/contexts/DemoPersonaContext';
import { useColors } from '@/hooks/useColors';

const feelingDisplay = {
  struggling: { label: 'Struggling', icon: 'emoticon-sad-outline' },
  low: { label: 'Low', icon: 'emoticon-neutral-outline' },
  okay: { label: 'Okay', icon: 'emoticon-outline' },
  good: { label: 'Good', icon: 'emoticon-happy-outline' },
  great: { label: 'Great', icon: 'emoticon-excited-outline' },
} as const;

function formatLocalDateTime(value: string) {
  const date = new Date(value);
  return {
    date: date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    time: date.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
}

export default function CheckinHistoryScreen() {
  const colors = useColors();
  const { personaId } = useDemoPersona();
  const previousPersona = useRef(personaId);
  const checkinsQuery = useListCheckins(
    { limit: 100 },
    { query: { enabled: false } },
  );
  const permissionsQuery = useListPermissions({
    query: { enabled: false },
  });

  const refresh = useCallback(() => {
    void checkinsQuery.refetch();
    void permissionsQuery.refetch();
  }, [checkinsQuery.refetch, permissionsQuery.refetch]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    if (previousPersona.current === personaId) return;
    previousPersona.current = personaId;
    refresh();
  }, [personaId, refresh]);

  const checkins = checkinsQuery.data ?? [];
  const checkinHistoryOff =
    permissionsQuery.data?.find((permission) => permission.categoryId === 'checkins')
      ?.keepAllowed === false;
  const isLoading =
    checkinsQuery.isPending ||
    checkinsQuery.isFetching ||
    permissionsQuery.isPending ||
    permissionsQuery.isFetching;
  const hasError = checkinsQuery.isError || permissionsQuery.isError;

  return (
    <Page>
      <ScreenHeading title="Check-in history" back />

      {checkinHistoryOff && (
        <View
          style={[
            styles.notice,
            { backgroundColor: colors.companion },
          ]}
        >
          <Feather name="info" size={19} color={colors.teal} />
          <AppText style={[styles.noticeText, { color: colors.foreground }]}>
            Check-in history is off. New check-ins aren’t being saved.
          </AppText>
        </View>
      )}

      {isLoading ? (
        <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
          Loading check-in history…
        </AppText>
      ) : hasError ? (
        <View style={styles.stateBlock}>
          <AppText style={[styles.stateText, { color: colors.mutedForeground }]}>
            Couldn’t load check-in history.
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading check-in history again"
            testID="check-in-history-retry"
            onPress={refresh}
            style={styles.retryButton}
          >
            <AppText style={[styles.retryText, { color: colors.teal }]}>
              Try again
            </AppText>
          </Pressable>
        </View>
      ) : checkins.length === 0 ? (
        <View
          style={[
            styles.emptyState,
            { backgroundColor: colors.card, shadowColor: colors.foreground },
          ]}
        >
          <MaterialCommunityIcons
            name="emoticon-outline"
            size={34}
            color={colors.teal}
          />
          <AppText style={[styles.emptyTitle, { color: colors.foreground }]}>
            No saved check-ins yet
          </AppText>
        </View>
      ) : (
        <View style={styles.checkinList}>
          {checkins.map((checkin) => {
            const feeling = feelingDisplay[checkin.feeling];
            const dateTime = formatLocalDateTime(checkin.createdAt);
            return (
              <View
                key={checkin.id}
                testID={`check-in-history-${checkin.id}`}
                style={[
                  styles.checkinCard,
                  { backgroundColor: colors.card, shadowColor: colors.foreground },
                ]}
              >
                <View style={styles.checkinHeader}>
                  <View
                    style={[
                      styles.faceWrap,
                      { backgroundColor: colors.accent },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={feeling.icon}
                      size={27}
                      color={colors.teal}
                    />
                  </View>
                  <View style={styles.checkinCopy}>
                    <AppText
                      style={[styles.feelingLabel, { color: colors.foreground }]}
                    >
                      {feeling.label}
                    </AppText>
                    <AppText
                      style={[styles.timestamp, { color: colors.mutedForeground }]}
                    >
                      {dateTime.date} · {dateTime.time}
                    </AppText>
                  </View>
                </View>
                {checkin.reflection && (
                  <AppText
                    accessibilityLabel="Reflection added"
                    style={[styles.reflectionLabel, { color: colors.mutedForeground }]}
                  >
                    Reflection added
                  </AppText>
                )}
              </View>
            );
          })}
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  notice: {
    minHeight: 56,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  checkinList: {
    gap: 12,
  },
  checkinCard: {
    minHeight: 84,
    borderRadius: 20,
    padding: 16,
    gap: 9,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 1,
  },
  checkinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  faceWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkinCopy: {
    flex: 1,
    gap: 3,
  },
  feelingLabel: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 15,
    lineHeight: 21,
  },
  reflectionLabel: {
    fontSize: 15,
    lineHeight: 21,
  },
  emptyState: {
    minHeight: 150,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 1,
  },
  emptyTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  stateBlock: {
    alignItems: 'flex-start',
    gap: 8,
  },
  stateText: {
    fontSize: 17,
    lineHeight: 24,
  },
  retryButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  retryText: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
});
