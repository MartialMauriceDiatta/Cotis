import { z } from 'zod';
import type { Db, MemberRow } from '@/core/database/types';
import { isValidDate, today } from '@/core/utils/dates';
import { AppError } from '@/core/utils/errors';
import { newId } from '@/core/utils/id';
import type { MemberInput } from '../types';

export const memberSchema = z.object({
  firstName: z.string().trim().min(1, 'Le prénom est obligatoire.').max(60),
  lastName: z.string().trim().min(1, 'Le nom est obligatoire.').max(60),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{6,20}$/, 'Numéro de téléphone invalide.')
    .optional()
    .or(z.literal('')),
  note: z.string().trim().max(500).optional(),
  registeredAt: z
    .string()
    .refine((v) => isValidDate(v), 'Date d’inscription invalide (AAAA-MM-JJ).')
    .optional(),
});

function parse(input: MemberInput) {
  const r = memberSchema.safeParse(input);
  if (!r.success) throw new AppError(r.error.issues[0].message);
  return r.data;
}

async function audit(db: Db, action: string, entityId: string, details?: unknown) {
  await db.run('INSERT INTO audit_logs (id, action, entity_id, details, created_at) VALUES (?,?,?,?,?)', [
    newId('aud'),
    action,
    entityId,
    details ? JSON.stringify(details) : null,
    new Date().toISOString(),
  ]);
}

export async function createMember(db: Db, input: MemberInput): Promise<MemberRow> {
  const d = parse(input);
  const row: MemberRow = {
    id: newId('mem'),
    first_name: d.firstName,
    last_name: d.lastName,
    phone: d.phone || null,
    registered_at: d.registeredAt ?? today(),
    status: 'active',
    note: d.note || null,
  };
  await db.transaction(async (tx) => {
    await tx.run(
      'INSERT INTO members (id, first_name, last_name, phone, registered_at, status, note) VALUES (?,?,?,?,?,?,?)',
      [row.id, row.first_name, row.last_name, row.phone, row.registered_at, row.status, row.note],
    );
    await audit(tx, 'MEMBER_CREATED', row.id, { name: `${row.first_name} ${row.last_name}` });
  });
  return row;
}

export async function getMember(db: Db, id: string): Promise<MemberRow | null> {
  return db.first<MemberRow>('SELECT * FROM members WHERE id = ?', [id]);
}

export async function updateMember(db: Db, id: string, input: MemberInput): Promise<MemberRow> {
  const d = parse(input);
  const existing = await getMember(db, id);
  if (!existing) throw new AppError('Membre introuvable.');
  const updated: MemberRow = {
    ...existing,
    first_name: d.firstName,
    last_name: d.lastName,
    phone: d.phone || null,
    note: d.note || null,
    registered_at: d.registeredAt ?? existing.registered_at,
  };
  await db.transaction(async (tx) => {
    await tx.run(
      'UPDATE members SET first_name=?, last_name=?, phone=?, note=?, registered_at=? WHERE id=?',
      [updated.first_name, updated.last_name, updated.phone, updated.note, updated.registered_at, id],
    );
    await audit(tx, 'MEMBER_UPDATED', id);
  });
  return updated;
}

export async function setMemberStatus(db: Db, id: string, status: 'active' | 'inactive'): Promise<void> {
  const existing = await getMember(db, id);
  if (!existing) throw new AppError('Membre introuvable.');
  await db.transaction(async (tx) => {
    await tx.run('UPDATE members SET status = ? WHERE id = ?', [status, id]);
    await audit(tx, status === 'active' ? 'MEMBER_REACTIVATED' : 'MEMBER_DEACTIVATED', id);
  });
}

export async function listMembers(
  db: Db,
  opts: { search?: string; status?: 'active' | 'inactive' | 'all' } = {},
): Promise<MemberRow[]> {
  const where: string[] = [];
  const params: string[] = [];
  if (opts.status && opts.status !== 'all') {
    where.push('status = ?');
    params.push(opts.status);
  }
  const q = opts.search?.trim().toLowerCase();
  if (q) {
    where.push("(lower(first_name || ' ' || last_name) LIKE ? OR lower(last_name || ' ' || first_name) LIKE ? OR IFNULL(phone,'') LIKE ?)");
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const sql = `SELECT * FROM members ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY lower(last_name), lower(first_name)`;
  return db.all<MemberRow>(sql, params);
}
