import {
  addContribution,
  cancelContribution,
  getCancellation,
  listContributions,
} from '@/features/contributions/services/contributionService';
import { getDashboardStats, getMemberTotals, getMembersWithoutContribution } from '@/features/dashboard/services/statsService';
import { createMember, setMemberStatus } from '@/features/members/services/memberService';
import { monthRange } from '@/core/utils/dates';
import { createTestDb, monthOf } from './helpers';

const day = (offset: number, d = '10') => `${monthOf(offset)}-${d}`;

async function setup() {
  const db = await createTestDb();
  const a = await createMember(db, { firstName: 'Awa', lastName: 'Diop', registeredAt: day(-6, '01') });
  const b = await createMember(db, { firstName: 'Moussa', lastName: 'Fall', registeredAt: day(-6, '01') });
  return { db, a, b };
}

describe('versements', () => {
  it('enregistre un versement avec référence unique', async () => {
    const { db, a } = await setup();
    const c = await addContribution(db, { memberId: a.id, amount: 5000, paymentDate: day(0, '01') });
    expect(c.status).toBe('valid');
    expect(c.currency).toBe('XOF');
    expect(c.reference).toMatch(/^COT-\d{8}-/);
  });

  it('autorise plusieurs versements le même mois sans écraser', async () => {
    const { db, a } = await setup();
    await addContribution(db, { memberId: a.id, amount: 5000, paymentDate: day(0, '01') });
    await addContribution(db, { memberId: a.id, amount: 2500, paymentDate: day(0, '01') });
    const list = await listContributions(db, { memberId: a.id });
    expect(list).toHaveLength(2);
    expect(new Set(list.map((c) => c.reference)).size).toBe(2);
    expect((await getMemberTotals(db, a.id, monthOf(0))).totalMonth).toBe(7500);
  });

  it.each([0, -100])('refuse le montant %p', async (amount) => {
    const { db, a } = await setup();
    await expect(addContribution(db, { memberId: a.id, amount, paymentDate: day(0, '01') })).rejects.toThrow('positif');
  });

  it('refuse un montant décimal', async () => {
    const { db, a } = await setup();
    await expect(addContribution(db, { memberId: a.id, amount: 10.5, paymentDate: day(0, '01') })).rejects.toThrow('entier');
  });

  it('refuse une date invalide ou future', async () => {
    const { db, a } = await setup();
    await expect(addContribution(db, { memberId: a.id, amount: 100, paymentDate: '2025-02-30' })).rejects.toThrow('invalide');
    await expect(addContribution(db, { memberId: a.id, amount: 100, paymentDate: '2999-01-01' })).rejects.toThrow('futur');
  });

  it('refuse un membre inexistant ou désactivé', async () => {
    const { db, a } = await setup();
    await expect(addContribution(db, { memberId: 'zzz', amount: 100, paymentDate: day(0, '01') })).rejects.toThrow('introuvable');
    await setMemberStatus(db, a.id, 'inactive');
    await expect(addContribution(db, { memberId: a.id, amount: 100, paymentDate: day(0, '01') })).rejects.toThrow('désactivé');
  });

  it('un membre désactivé conserve son historique', async () => {
    const { db, a } = await setup();
    await addContribution(db, { memberId: a.id, amount: 1000, paymentDate: day(0, '01') });
    await setMemberStatus(db, a.id, 'inactive');
    expect(await listContributions(db, { memberId: a.id })).toHaveLength(1);
  });
});

describe('totaux et filtres', () => {
  it('calcule total mensuel, individuel et filtre par période', async () => {
    const { db, a, b } = await setup();
    await addContribution(db, { memberId: a.id, amount: 5000, paymentDate: day(0, '01') });
    await addContribution(db, { memberId: b.id, amount: 3000, paymentDate: day(0, '02') });
    await addContribution(db, { memberId: a.id, amount: 1000, paymentDate: day(-1, '15') });

    const stats = await getDashboardStats(db, monthOf(0));
    expect(stats.totalCollected).toBe(8000);
    expect(stats.contributorsCount).toBe(2);
    expect(stats.contributionsCount).toBe(2);
    expect(stats.averagePerContributor).toBe(4000);
    expect(stats.activeMembers).toBe(2);
    expect(stats.evolution).toHaveLength(6);
    expect(stats.evolution[5].total).toBe(8000);
    expect(stats.evolution[4].total).toBe(1000);
    expect(stats.recent.length).toBe(3);

    const ta = await getMemberTotals(db, a.id, monthOf(0));
    expect(ta).toEqual({ totalAll: 6000, totalMonth: 5000, count: 2 });

    const prev = await listContributions(db, { period: monthRange(monthOf(-1)) });
    expect(prev).toHaveLength(1);
  });

  it('base vide : statistiques à zéro', async () => {
    const db = await createTestDb();
    const s = await getDashboardStats(db, monthOf(0));
    expect(s.totalCollected).toBe(0);
    expect(s.averagePerContributor).toBe(0);
    expect(s.recent).toEqual([]);
  });

  it('refuse un mois invalide', async () => {
    const db = await createTestDb();
    await expect(getDashboardStats(db, '2025-13')).rejects.toThrow('Mois invalide');
  });

  it('liste les membres sans versement', async () => {
    const { db, a, b } = await setup();
    await addContribution(db, { memberId: a.id, amount: 100, paymentDate: day(0, '01') });
    const missing = await getMembersWithoutContribution(db, monthRange(monthOf(0)));
    expect(missing.map((m) => m.id)).toEqual([b.id]);
  });
});

describe('annulation et audit', () => {
  it('exige un motif', async () => {
    const { db, a } = await setup();
    const c = await addContribution(db, { memberId: a.id, amount: 100, paymentDate: day(0, '01') });
    await expect(cancelContribution(db, c.id, '  ')).rejects.toThrow('motif');
  });

  it('exclut les versements annulés des statistiques sans les supprimer', async () => {
    const { db, a } = await setup();
    const c1 = await addContribution(db, { memberId: a.id, amount: 4000, paymentDate: day(0, '01') });
    await addContribution(db, { memberId: a.id, amount: 1000, paymentDate: day(0, '02') });
    await cancelContribution(db, c1.id, 'Erreur de saisie');

    const stats = await getDashboardStats(db, monthOf(0));
    expect(stats.totalCollected).toBe(1000);
    expect((await getMemberTotals(db, a.id, monthOf(0))).totalAll).toBe(1000);
    expect(await listContributions(db, { memberId: a.id })).toHaveLength(1);

    const all = await listContributions(db, { memberId: a.id, includeCancelled: true });
    expect(all).toHaveLength(2);
    expect(all.find((c) => c.id === c1.id)?.amount).toBe(4000);

    const info = await getCancellation(db, c1.id);
    expect(info?.reason).toBe('Erreur de saisie');
    const logs = await db.all<{ action: string }>('SELECT action FROM audit_logs WHERE entity_id = ?', [c1.id]);
    expect(logs.map((l) => l.action)).toEqual(['CONTRIBUTION_CREATED', 'CONTRIBUTION_CANCELLED']);
  });

  it('refuse une double annulation', async () => {
    const { db, a } = await setup();
    const c = await addContribution(db, { memberId: a.id, amount: 100, paymentDate: day(0, '01') });
    await cancelContribution(db, c.id, 'Doublon');
    await expect(cancelContribution(db, c.id, 'Encore')).rejects.toThrow('déjà annulé');
    await expect(cancelContribution(db, 'nope', 'Motif')).rejects.toThrow('introuvable');
  });

  it('la base refuse un montant nul (contrainte SQL)', async () => {
    const { db, a } = await setup();
    await expect(
      db.run(
        "INSERT INTO contributions (id, member_id, amount, currency, payment_date, reference, status, created_at) VALUES ('x',?,0,'XOF','2025-01-01','R1','valid','2025-01-01')",
        [a.id],
      ),
    ).rejects.toThrow();
  });
});
