import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, EmptyState, ErrorState, Loading, Screen } from '@/core/components';
import { defaultPeriodValue, PeriodFilter, resolvePeriod, type PeriodValue } from '@/core/components/PeriodFilter';
import { colors, spacing, typography } from '@/core/theme';
import { formatMoney } from '@/core/utils/format';
import { ContributionRow } from '@/features/contributions/components/ContributionRow';
import { useQuery } from '@/hooks/useQuery';
import { getHistory } from '../services/historyService';

export default function HistoryScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<PeriodValue>(defaultPeriodValue('month'));
  const [showCancelled, setShowCancelled] = useState(false);
  const resolved = resolvePeriod(filter);
  const { data, loading, error, reload } = useQuery(
    async (db) => (resolved.error ? null : getHistory(db, { period: resolved.period, includeCancelled: showCancelled })),
    [filter, showCancelled],
  );

  return (
    <Screen title="Historique" subtitle="Tous les versements enregistrés">
      <PeriodFilter value={filter} onChange={setFilter} />
      <Pressable onPress={() => setShowCancelled((v) => !v)} style={{ marginBottom: spacing.lg }}>
        <Text style={{ color: colors.primary, fontWeight: '600' }}>{showCancelled ? 'Masquer les versements annulés' : 'Afficher les versements annulés'}</Text>
      </Pressable>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <>
          <Card style={{ marginBottom: spacing.lg, flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>
              <Text style={typography.caption}>Total validé</Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.navy }}>{formatMoney(data.total)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={typography.caption}>Versements</Text>
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.navy }}>{data.validCount}</Text>
            </View>
          </Card>
          {data.items.length === 0 ? (
            <EmptyState title="Aucun versement" message="Aucun versement ne correspond à cette période." />
          ) : (
            data.items.map((c) => <ContributionRow key={c.id} c={c} onPress={() => router.push(`/contributions/${c.id}`)} />)
          )}
        </>
      ) : null}
    </Screen>
  );
}
