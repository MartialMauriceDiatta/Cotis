import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Loading, Screen } from '@/core/components';
import { getDb } from '@/core/database/expoDb';
import { colors, spacing, typography } from '@/core/theme';
import { formatDateFr, formatDateTimeFr } from '@/core/utils/dates';
import { errorMessage } from '@/core/utils/errors';
import { formatMoney, fullName } from '@/core/utils/format';
import { useQuery } from '@/hooks/useQuery';
import { useToast } from '@/store/toastStore';
import { cancelContribution, getCancellation, getContribution } from '../services/contributionService';

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={typography.caption}>{label}</Text>
      <Text style={typography.body}>{value}</Text>
    </View>
  );
}

export default function ContributionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast((s) => s.show);
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useQuery(async (db) => {
    const c = await getContribution(db, id);
    return c ? { c, cancellation: c.status === 'cancelled' ? await getCancellation(db, id) : null } : null;
  }, [id]);

  const cancel = async (reason: string) => {
    setBusy(true);
    try {
      await cancelContribution(await getDb(), id, reason);
      toast('success', 'Versement annulé. La trace est conservée.');
      setDialog(false);
      await reload();
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <Screen title="Versement" back><Loading /></Screen>;
  if (error) return <Screen title="Versement" back><ErrorState message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen title="Versement" back><EmptyState title="Versement introuvable" message="Ce versement n’existe pas." /></Screen>;
  const { c, cancellation } = data;
  const cancelled = c.status === 'cancelled';

  return (
    <Screen title="Détail du versement" back>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg }}>
          <Text style={{ fontSize: 26, fontWeight: '800', color: cancelled ? colors.textSecondary : colors.primary, textDecorationLine: cancelled ? 'line-through' : 'none' }}>
            {formatMoney(c.amount)}
          </Text>
          <Badge label={cancelled ? 'Annulé' : 'Validé'} tone={cancelled ? 'danger' : 'success'} />
        </View>
        <Line label="Membre" value={fullName(c)} />
        <Line label="Date du versement" value={formatDateFr(c.payment_date)} />
        <Line label="Référence" value={c.reference} />
        <Line label="Enregistré le" value={formatDateTimeFr(c.created_at)} />
        {c.note ? <Line label="Observation" value={c.note} /> : null}
        {cancelled && cancellation ? (
          <View style={{ backgroundColor: colors.dangerSoft, borderRadius: 12, padding: spacing.md }}>
            <Text style={{ color: colors.danger, fontWeight: '700' }}>Annulé le {formatDateTimeFr(cancellation.cancelledAt)}</Text>
            <Text style={typography.body}>Motif : {cancellation.reason}</Text>
          </View>
        ) : null}
      </Card>
      {!cancelled ? <Button label="Annuler ce versement" variant="danger" onPress={() => setDialog(true)} style={{ marginTop: spacing.xl }} /> : null}
      <ConfirmDialog
        visible={dialog}
        title="Annuler ce versement ?"
        message="Le versement ne sera pas supprimé : il sera exclu des statistiques et la trace restera consultable."
        reasonLabel="Motif de l’annulation (obligatoire)"
        confirmLabel="Annuler le versement"
        danger
        loading={busy}
        onConfirm={(r) => void cancel(r)}
        onCancel={() => setDialog(false)}
      />
    </Screen>
  );
}
