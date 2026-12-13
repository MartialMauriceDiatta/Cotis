import { useRouter } from 'expo-router';
import { Hash, Plus, TrendingUp, UserCheck, Users } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart, Button, Card, EmptyState, ErrorState, Loading, MonthSwitcher, Screen, SectionTitle } from '@/core/components';
import { colors, radius, shadow, spacing } from '@/core/theme';
import { currentMonth, monthLabel, shortMonthLabel } from '@/core/utils/dates';
import { formatMoney } from '@/core/utils/format';
import { ContributionRow } from '@/features/contributions/components/ContributionRow';
import { useQuery } from '@/hooks/useQuery';
import { StatTile } from '../components/StatTile';
import { getDashboardStats } from '../services/statsService';

export default function DashboardScreen() {
  const router = useRouter();
  const [month, setMonth] = useState(currentMonth());
  const { data, loading, error, reload } = useQuery((db) => getDashboardStats(db, month), [month]);

  return (
    <Screen title="Tableau de bord" subtitle="Vue d’ensemble des cotisations">
      <MonthSwitcher month={month} onChange={setMonth} />
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data ? (
        <>
          <View style={styles.hero}>
            <Text style={styles.heroLabel}>Total collecté · {monthLabel(month)}</Text>
            <Text style={styles.heroAmount}>{formatMoney(data.totalCollected)}</Text>
            <Button
              label="Nouveau versement"
              icon={<Plus color={colors.primary} size={20} />}
              onPress={() => router.push('/contributions/new')}
              style={{ backgroundColor: colors.white, marginTop: spacing.lg }}
              variant="ghost"
            />
          </View>

          <View style={styles.row}>
            <StatTile icon={<Users color={colors.primary} size={18} />} label="Membres actifs" value={String(data.activeMembers)} />
            <StatTile icon={<UserCheck color={colors.primary} size={18} />} label="Ont versé" value={String(data.contributorsCount)} />
          </View>
          <View style={styles.row}>
            <StatTile icon={<Hash color={colors.primary} size={18} />} label="Versements" value={String(data.contributionsCount)} />
            <StatTile icon={<TrendingUp color={colors.primary} size={18} />} label="Moyenne / contributeur" value={formatMoney(data.averagePerContributor)} />
          </View>

          <SectionTitle>Évolution sur 6 mois</SectionTitle>
          <Card>
            <BarChart data={data.evolution.map((p) => ({ label: shortMonthLabel(p.month), value: p.total }))} />
          </Card>

          <SectionTitle>Derniers versements</SectionTitle>
          {data.recent.length === 0 ? (
            <EmptyState
              title="Aucun versement"
              message="Enregistrez le premier versement d’un membre pour voir apparaître vos statistiques."
            />
          ) : (
            data.recent.map((c) => <ContributionRow key={c.id} c={c} onPress={() => router.push(`/contributions/${c.id}`)} />)
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.navy, borderRadius: radius.lg, padding: spacing.xl, marginTop: spacing.lg, marginBottom: spacing.lg, ...shadow },
  heroLabel: { color: '#B8C7D3', fontSize: 13 },
  heroAmount: { color: colors.white, fontSize: 32, fontWeight: '800', marginTop: 6 },
  row: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
});
