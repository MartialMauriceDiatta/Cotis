import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pencil, Phone, Plus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Loading, Screen, SectionTitle } from '@/core/components';
import { defaultPeriodValue, PeriodFilter, resolvePeriod, type PeriodValue } from '@/core/components/PeriodFilter';
import { getDb } from '@/core/database/expoDb';
import { colors, spacing, typography } from '@/core/theme';
import { currentMonth, formatDateFr, monthLabel } from '@/core/utils/dates';
import { errorMessage } from '@/core/utils/errors';
import { formatMoney, fullName, initials } from '@/core/utils/format';
import { ContributionRow } from '@/features/contributions/components/ContributionRow';
import { listContributions } from '@/features/contributions/services/contributionService';
import { getMemberTotals } from '@/features/dashboard/services/statsService';
import { useQuery } from '@/hooks/useQuery';
import { useToast } from '@/store/toastStore';
import { getMember, setMemberStatus } from '../services/memberService';

export default function MemberProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast((s) => s.show);
  const [filter, setFilter] = useState<PeriodValue>(defaultPeriodValue('all'));
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const resolved = resolvePeriod(filter);

  const { data, loading, error, reload } = useQuery(
    async (db) => {
      const member = await getMember(db, id);
      if (!member) return null;
      const month = filter.mode === 'month' ? filter.month : currentMonth();
      const totals = await getMemberTotals(db, id, month);
      const history = resolved.error ? [] : await listContributions(db, { memberId: id, period: resolved.period, includeCancelled: true });
      return { member, totals, history, month };
    },
    [id, filter],
  );

  const toggleStatus = async () => {
    if (!data?.member) return;
    setBusy(true);
    try {
      const next = data.member.status === 'active' ? 'inactive' : 'active';
      await setMemberStatus(await getDb(), id, next);
      toast('success', next === 'active' ? 'Membre réactivé.' : 'Membre désactivé. Son historique est conservé.');
      setConfirm(false);
      await reload();
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <Screen title="Membre" back><Loading /></Screen>;
  if (error) return <Screen title="Membre" back><ErrorState message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen title="Membre" back><EmptyState title="Membre introuvable" message="Cette fiche n’existe plus." /></Screen>;

  const { member, totals, history } = data;
  const active = member.status === 'active';

  return (
    <Screen
      title="Fiche membre"
      back
      right={
        <Pressable onPress={() => router.push({ pathname: '/members/form', params: { id } })} hitSlop={10} accessibilityLabel="Modifier">
          <Pencil color={colors.navy} size={22} />
        </Pressable>
      }
    >
      <Card style={{ alignItems: 'center' }}>
        <Avatar text={initials(member)} size={72} muted={!active} />
        <Text style={[typography.title, { marginTop: spacing.md }]}>{fullName(member)}</Text>
        <View style={{ marginTop: 6 }}>
          <Badge label={active ? 'Actif' : 'Inactif'} tone={active ? 'success' : 'muted'} />
        </View>
        {member.phone ? (
          <View style={styles.inline}>
            <Phone color={colors.textSecondary} size={14} />
            <Text style={typography.caption}>{member.phone}</Text>
          </View>
        ) : null}
        <Text style={[typography.caption, { marginTop: 6 }]}>Inscrit le {formatDateFr(member.registered_at)}</Text>
        {member.note ? <Text style={[typography.body, { marginTop: spacing.md, textAlign: 'center' }]}>{member.note}</Text> : null}
      </Card>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Text style={typography.caption}>Total depuis l’inscription</Text>
          <Text style={styles.statValue}>{formatMoney(totals.totalAll)}</Text>
        </Card>
        <Card style={styles.stat}>
          <Text style={typography.caption}>{monthLabel(data.month)}</Text>
          <Text style={styles.statValue}>{formatMoney(totals.totalMonth)}</Text>
        </Card>
      </View>
      <Card style={{ marginTop: spacing.md }}>
        <Text style={typography.caption}>Nombre de versements validés</Text>
        <Text style={styles.statValue}>{totals.count}</Text>
      </Card>

      {active ? (
        <Button
          label="Enregistrer un versement"
          icon={<Plus color={colors.white} size={20} />}
          onPress={() => router.push({ pathname: '/contributions/new', params: { memberId: id } })}
          style={{ marginTop: spacing.lg }}
        />
      ) : null}

      <SectionTitle>Historique détaillé</SectionTitle>
      <PeriodFilter value={filter} onChange={setFilter} />
      {resolved.error ? null : history.length === 0 ? (
        <EmptyState title="Aucun versement" message="Aucun versement sur la période sélectionnée." />
      ) : (
        history.map((c) => <ContributionRow key={c.id} c={{ ...c }} hideName onPress={() => router.push(`/contributions/${c.id}`)} />)
      )}

      <Button
        label={active ? 'Désactiver ce membre' : 'Réactiver ce membre'}
        variant={active ? 'danger' : 'secondary'}
        onPress={() => (active ? setConfirm(true) : void toggleStatus())}
        style={{ marginTop: spacing.xl }}
      />
      <ConfirmDialog
        visible={confirm}
        title="Désactiver ce membre ?"
        message="Il ne pourra plus recevoir de versement, mais tout son historique reste conservé."
        confirmLabel="Désactiver"
        danger
        loading={busy}
        onConfirm={() => void toggleStatus()}
        onCancel={() => setConfirm(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  stat: { flex: 1 },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.navy, marginTop: 4 },
});
