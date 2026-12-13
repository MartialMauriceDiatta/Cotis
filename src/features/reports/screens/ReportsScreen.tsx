import { FileText, Printer, Share2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Screen, SectionTitle } from '@/core/components';
import { defaultPeriodValue, PeriodFilter, resolvePeriod, type PeriodValue } from '@/core/components/PeriodFilter';
import { getDb } from '@/core/database/expoDb';
import { colors, spacing, typography } from '@/core/theme';
import { monthLabel } from '@/core/utils/dates';
import { errorMessage } from '@/core/utils/errors';
import { formatMoney } from '@/core/utils/format';
import { useToast } from '@/store/toastStore';
import { generateReportPdf, printReport, sharePdf } from '../services/reportPdf';
import { buildReport, type ReportData } from '../services/reportService';

type Action = 'share' | 'print';

export default function ReportsScreen() {
  const toast = useToast((s) => s.show);
  const [filter, setFilter] = useState<PeriodValue>(defaultPeriodValue('month'));
  const [busy, setBusy] = useState<Action | null>(null);
  const [preview, setPreview] = useState<ReportData | null>(null);

  const run = async (action: Action) => {
    const resolved = resolvePeriod(filter);
    if (resolved.error) return toast('error', resolved.error);
    setBusy(action);
    try {
      const db = await getDb();
      let period = resolved.period;
      let label: string | undefined;
      if (filter.mode === 'month') label = monthLabel(filter.month);
      if (!period) {
        // Rapport général : de la première à la dernière date de versement
        const r = await db.first<{ a: string | null; b: string | null }>("SELECT MIN(payment_date) AS a, MAX(payment_date) AS b FROM contributions WHERE status='valid'");
        const t = new Date().toISOString().slice(0, 10);
        period = { start: r?.a ?? t, end: r?.b ?? t };
        label = 'Rapport général';
      }
      const report = await buildReport(db, period, label);
      setPreview(report);
      if (action === 'share') {
        await sharePdf(await generateReportPdf(report));
      } else {
        await printReport(report);
      }
    } catch (e) {
      toast('error', errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen title="Rapports" subtitle="Exportez vos cotisations en PDF">
      <PeriodFilter value={filter} onChange={setFilter} modes={['month', 'range', 'all']} />
      <Text style={typography.caption}>
        Le rapport contient le détail des versements, la synthèse financière et la liste des membres sans versement. Les versements annulés sont exclus.
      </Text>
      <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
        <Button label="Générer et partager le PDF" icon={<Share2 color={colors.white} size={20} />} onPress={() => void run('share')} loading={busy === 'share'} disabled={busy !== null} />
        <Button label="Imprimer" variant="secondary" icon={<Printer color={colors.primary} size={20} />} onPress={() => void run('print')} loading={busy === 'print'} disabled={busy !== null} />
      </View>

      {preview ? (
        <>
          <SectionTitle>Dernier rapport généré</SectionTitle>
          <Card>
            <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
              <FileText color={colors.primary} size={28} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{preview.periodLabel}</Text>
                <Text style={typography.caption}>
                  {formatMoney(preview.total)} · {preview.contributorsCount} contributeur(s) · {preview.contributionsCount} versement(s)
                </Text>
                <Text style={typography.caption}>{preview.withoutContribution.length} membre(s) sans versement</Text>
              </View>
            </View>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
