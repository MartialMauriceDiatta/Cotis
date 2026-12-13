import { z } from 'zod';
import { CURRENCY, MAX_AMOUNT } from '@/core/constants';
import type { ContributionRow, ContributionWithMember, Db } from '@/core/database/types';
import type { Period } from '@/core/utils/dates';
import { isValidDate, today } from '@/core/utils/dates';
import { AppError } from '@/core/utils/errors';
import { newId, newReference } from '@/core/utils/id';

export interface ContributionInput {
  memberId: string;
  amount: number;
  paymentDate: string;
  note?: string;
}

export const contributionSchema = z.object({
  memberId: z.string().min(1, 'Sélectionnez un membre.'),
  amount: z
    .number({ error: 'Montant invalide.' })
    .int('Le montant doit être un nombre entier de FCFA.')
    .positive('Le montant doit être strictement positif.')
    .max(MAX_AMOUNT, 'Montant trop élevé.'),
  paymentDate: z
    .string()
    .refine((v) => isValidDate(v), 'Date invalide (format AAAA-MM-JJ).')
    .refine((v) => v <= today(), 'La date du versement ne peut pas être dans le futur.'),
  note: z.string().trim().max(500).optional(),
});

export async function addContribution(db: Db, input: ContributionInput): Promise<ContributionRow> {
  const parsed = contributionSchema.safeParse(input);
  if (!parsed.success) throw new AppError(parsed.error.issues[0].message);
  const d = parsed.data;

  return db.transaction(async (tx) => {
    const member = await tx.first<{ id: string; status: string }>('SELECT id, status FROM members WHERE id = ?', [
      d.memberId,
    ]);
    if (!member) throw new AppError('Membre introuvable.');
    if (member.status !== 'active') throw new AppError('Ce membre est désactivé : réactivez-le avant un versement.');

    const row: ContributionRow = {
      id: newId('ctb'),
      member_id: d.memberId,
      amount: d.amount,
      currency: CURRENCY,
      payment_date: d.paymentDate,
      reference: newReference(d.paymentDate),
      status: 'valid',
      note: d.note || null,
      created_at: new Date().toISOString(),
    };
    for (let attempt = 0; attempt < 5; attempt++) {
      const clash = await tx.first('SELECT 1 AS x FROM contributions WHERE reference = ?', [row.reference]);
      if (!clash) break;
      row.reference = newReference(d.paymentDate);
    }
    await tx.run(
      `INSERT INTO contributions (id, member_id, amount, currency, payment_date, reference, status, note, created_at)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [row.id, row.member_id, row.amount, row.currency, row.payment_date, row.reference, row.status, row.note, row.created_at],
    );
    await tx.run('INSERT INTO audit_logs (id, action, entity_id, details, created_at) VALUES (?,?,?,?,?)', [
      newId('aud'),
      'CONTRIBUTION_CREATED',
      row.id,
      JSON.stringify({ member_id: row.member_id, amount: row.amount, reference: row.reference }),
      row.created_at,
    ]);
    return row;
  });
}

export async function cancelContribution(db: Db, contributionId: string, reason: string): Promise<void> {
  const motif = reason.trim();
  if (motif.length < 3) throw new AppError("Le motif d'annulation est obligatoire (3 caractères minimum).");
  await db.transaction(async (tx) => {
    const c = await tx.first<ContributionRow>('SELECT * FROM contributions WHERE id = ?', [contributionId]);
    if (!c) throw new AppError('Versement introuvable.');
    if (c.status === 'cancelled') throw new AppError('Ce versement est déjà annulé.');
    const now = new Date().toISOString();
    await tx.run("UPDATE contributions SET status = 'cancelled' WHERE id = ?", [contributionId]);
    await tx.run('INSERT INTO audit_logs (id, action, entity_id, details, created_at) VALUES (?,?,?,?,?)', [
      newId('aud'),
      'CONTRIBUTION_CANCELLED',
      contributionId,
      JSON.stringify({
        reason: motif,
        cancelled_at: now,
        amount: c.amount,
        reference: c.reference,
        member_id: c.member_id,
        payment_date: c.payment_date,
      }),
      now,
    ]);
  });
}

export interface ContributionFilter {
  period?: Period;
  memberId?: string;
  includeCancelled?: boolean;
  limit?: number;
}

export async function listContributions(db: Db, f: ContributionFilter = {}): Promise<ContributionWithMember[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (!f.includeCancelled) where.push("c.status = 'valid'");
  if (f.memberId) {
    where.push('c.member_id = ?');
    params.push(f.memberId);
  }
  if (f.period) {
    where.push('c.payment_date >= ? AND c.payment_date <= ?');
    params.push(f.period.start, f.period.end);
  }
  const limit = f.limit ? ` LIMIT ${Math.floor(f.limit)}` : '';
  return db.all<ContributionWithMember>(
    `SELECT c.*, m.first_name, m.last_name FROM contributions c
     JOIN members m ON m.id = c.member_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY c.payment_date DESC, c.created_at DESC${limit}`,
    params,
  );
}

export async function getContribution(db: Db, id: string): Promise<ContributionWithMember | null> {
  return db.first<ContributionWithMember>(
    `SELECT c.*, m.first_name, m.last_name FROM contributions c JOIN members m ON m.id = c.member_id WHERE c.id = ?`,
    [id],
  );
}

export interface CancellationInfo {
  reason: string;
  cancelledAt: string;
}

export async function getCancellation(db: Db, contributionId: string): Promise<CancellationInfo | null> {
  const row = await db.first<{ details: string | null }>(
    "SELECT details FROM audit_logs WHERE entity_id = ? AND action = 'CONTRIBUTION_CANCELLED' ORDER BY created_at DESC LIMIT 1",
    [contributionId],
  );
  if (!row?.details) return null;
  try {
    const d = JSON.parse(row.details) as { reason: string; cancelled_at: string };
    return { reason: d.reason, cancelledAt: d.cancelled_at };
  } catch {
    return null;
  }
}
