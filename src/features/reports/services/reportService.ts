import type { ContributionWithMember, Db, MemberRow } from '@/core/database/types';
import { APP_NAME } from '@/core/constants';
import type { Period } from '@/core/utils/dates';
import { formatDateFr, formatDateTimeFr, validatePeriod } from '@/core/utils/dates';
import { escapeHtml, formatMoney, fullName } from '@/core/utils/format';
import { listContributions } from '@/features/contributions/services/contributionService';
import { getMembersWithoutContribution } from '@/features/dashboard/services/statsService';

export interface ReportContributor {
  memberId: string;
  name: string;
  total: number;
  count: number;
  contributions: ContributionWithMember[];
}

export interface ReportData {
  title: string;
  period: Period;
  periodLabel: string;
  generatedAt: string;
  contributors: ReportContributor[];
  contributions: ContributionWithMember[];
  total: number;
  contributorsCount: number;
  contributionsCount: number;
  withoutContribution: MemberRow[];
}

export async function buildReport(db: Db, period: Period, periodLabel?: string): Promise<ReportData> {
  const p = validatePeriod(period.start, period.end);
  const contributions = await listContributions(db, { period: p });
  const chrono = [...contributions].sort((a, b) =>
    a.payment_date === b.payment_date ? a.created_at.localeCompare(b.created_at) : a.payment_date.localeCompare(b.payment_date),
  );
  const byMember = new Map<string, ReportContributor>();
  for (const c of chrono) {
    let entry = byMember.get(c.member_id);
    if (!entry) {
      entry = { memberId: c.member_id, name: fullName(c), total: 0, count: 0, contributions: [] };
      byMember.set(c.member_id, entry);
    }
    entry.total += c.amount;
    entry.count += 1;
    entry.contributions.push(c);
  }
  const contributors = [...byMember.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return {
    title: 'Rapport des cotisations',
    period: p,
    periodLabel: periodLabel ?? `Du ${formatDateFr(p.start)} au ${formatDateFr(p.end)}`,
    generatedAt: new Date().toISOString(),
    contributors,
    contributions: chrono,
    total: chrono.reduce((s, c) => s + c.amount, 0),
    contributorsCount: contributors.length,
    contributionsCount: chrono.length,
    withoutContribution: await getMembersWithoutContribution(db, p),
  };
}

export function renderReportHtml(r: ReportData): string {
  const rows = r.contributions
    .map(
      (c) => `<tr><td>${formatDateFr(c.payment_date)}</td><td>${escapeHtml(fullName(c))}</td>
      <td class="ref">${escapeHtml(c.reference)}</td><td class="num">${escapeHtml(formatMoney(c.amount))}</td></tr>`,
    )
    .join('');
  const summaryRows = r.contributors
    .map(
      (c) => `<tr><td>${escapeHtml(c.name)}</td><td class="num">${c.count}</td><td class="num">${escapeHtml(formatMoney(c.total))}</td></tr>`,
    )
    .join('');
  const missing = r.withoutContribution.length
    ? `<ul>${r.withoutContribution.map((m) => `<li>${escapeHtml(fullName(m))}</li>`).join('')}</ul>`
    : '<p class="muted">Tous les membres actifs ont versé pendant cette période.</p>';

  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8" />
<style>
  body { font-family: Helvetica, Arial, sans-serif; color: #172B3A; margin: 28px; font-size: 12px; }
  header { background: #102B3F; color: #fff; padding: 18px 22px; border-radius: 10px; }
  header h1 { margin: 0; font-size: 22px; } header p { margin: 4px 0 0; opacity: .85; }
  h2 { color: #126B58; font-size: 15px; margin: 24px 0 8px; border-bottom: 2px solid #126B58; padding-bottom: 4px; }
  .cards { display: flex; gap: 10px; margin-top: 16px; }
  .card { flex: 1; background: #E3F1EC; border-radius: 8px; padding: 10px 12px; }
  .card b { display: block; font-size: 16px; color: #126B58; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #126B58; color: #fff; text-align: left; padding: 7px 8px; font-size: 11px; }
  td { padding: 6px 8px; border-bottom: 1px solid #E4E9ED; }
  tr:nth-child(even) td { background: #F5F7F8; }
  .num { text-align: right; white-space: nowrap; } .ref { font-family: monospace; font-size: 10px; }
  .muted { color: #718096; } tfoot td { font-weight: 700; border-top: 2px solid #126B58; }
  footer { margin-top: 28px; color: #718096; font-size: 10px; text-align: center; }
</style></head><body>
<header><h1>${APP_NAME}</h1><p>${escapeHtml(r.title)} — ${escapeHtml(r.periodLabel)}</p>
<p>Généré le ${escapeHtml(formatDateTimeFr(r.generatedAt))}</p></header>
<div class="cards">
  <div class="card">Total collecté<b>${escapeHtml(formatMoney(r.total))}</b></div>
  <div class="card">Contributeurs<b>${r.contributorsCount}</b></div>
  <div class="card">Versements<b>${r.contributionsCount}</b></div>
</div>
<h2>Synthèse par contributeur</h2>
${
  r.contributors.length
    ? `<table><thead><tr><th>Membre</th><th class="num">Versements</th><th class="num">Total</th></tr></thead><tbody>${summaryRows}</tbody>
<tfoot><tr><td>Total</td><td class="num">${r.contributionsCount}</td><td class="num">${escapeHtml(formatMoney(r.total))}</td></tr></tfoot></table>`
    : '<p class="muted">Aucun versement pendant cette période.</p>'
}
<h2>Détail des versements</h2>
${
  r.contributions.length
    ? `<table><thead><tr><th>Date</th><th>Membre</th><th>Référence</th><th class="num">Montant</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="muted">Aucun versement.</p>'
}
<h2>Membres sans versement (${r.withoutContribution.length})</h2>
${missing}
<footer>${APP_NAME} — document généré localement, les versements annulés sont exclus.</footer>
</body></html>`;
}
