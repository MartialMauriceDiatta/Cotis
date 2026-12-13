import { addContribution, cancelContribution } from '@/features/contributions/services/contributionService';
import { createMember } from '@/features/members/services/memberService';
import { buildReport, renderReportHtml } from '@/features/reports/services/reportService';
import { generateReportPdf } from '@/features/reports/services/reportPdf';
import { monthRange, validatePeriod } from '@/core/utils/dates';
import { createTestDb, monthOf } from './helpers';

const mockPrint = jest.fn(async (_opts: { html: string }) => ({ uri: 'file:///tmp/rapport.pdf' }));
jest.mock('expo-print', () => ({
  printToFileAsync: (o: { html: string }) => mockPrint(o),
  printAsync: jest.fn(),
}));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn() }));

describe('rapports', () => {
  it('construit les données et le HTML complet', async () => {
    const db = await createTestDb();
    const a = await createMember(db, { firstName: 'Awa', lastName: 'Diop', registeredAt: `${monthOf(-3)}-01` });
    await createMember(db, { firstName: 'Moussa', lastName: '<b>Fall</b>', registeredAt: `${monthOf(-3)}-01` });
    const c1 = await addContribution(db, { memberId: a.id, amount: 5000, paymentDate: `${monthOf(0)}-01` });
    await addContribution(db, { memberId: a.id, amount: 2000, paymentDate: `${monthOf(0)}-01` });
    const c3 = await addContribution(db, { memberId: a.id, amount: 9999, paymentDate: `${monthOf(0)}-01` });
    await cancelContribution(db, c3.id, 'Erreur');

    const report = await buildReport(db, monthRange(monthOf(0)));
    expect(report.total).toBe(7000);
    expect(report.contributorsCount).toBe(1);
    expect(report.contributionsCount).toBe(2);
    expect(report.withoutContribution).toHaveLength(1);

    const html = renderReportHtml(report);
    expect(html).toContain('CotisPro');
    expect(html).toContain(c1.reference);
    expect(html).not.toContain(c3.reference);
    expect(html).toContain('&lt;b&gt;Fall&lt;/b&gt;');
    expect(html).toContain('Membres sans versement');
    expect(html).toContain('FCFA');
  });

  it('génère le PDF via expo-print', async () => {
    const db = await createTestDb();
    const report = await buildReport(db, monthRange(monthOf(0)));
    expect(await generateReportPdf(report)).toBe('file:///tmp/rapport.pdf');
    expect(mockPrint.mock.calls[0][0].html).toContain('Aucun versement');
  });

  it('rejette une période incorrecte', async () => {
    const db = await createTestDb();
    expect(() => validatePeriod('2025-02-01', '2025-01-01')).toThrow('précéder');
    expect(() => validatePeriod('2025-02-31', '2025-03-01')).toThrow('invalide');
    await expect(buildReport(db, { start: '2025-03-01', end: '2025-01-01' })).rejects.toThrow();
  });
});
