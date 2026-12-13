import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from '@/core/constants';
import type { Db } from '@/core/database/types';
import { AppError } from '@/core/utils/errors';
import { newId } from '@/core/utils/id';
import type { CryptoProvider, ManagerRow } from '../types';

export const PBKDF2_ITERATIONS = 20000;

const credentialsSchema = z.object({
  username: z.string().trim().min(3, "L'identifiant doit contenir au moins 3 caractères."),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`),
});

const passwordSchema = credentialsSchema.shape.password;

function toHex(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += b.toString(16).padStart(2, '0');
  return s;
}

function derive(password: string, saltHex: string, pepper: string, iterations: number): string {
  const enc = new TextEncoder();
  return toHex(pbkdf2(sha256, enc.encode(password + pepper), enc.encode(saltHex), { c: iterations, dkLen: 32 }));
}

export async function hashPassword(password: string, crypto: CryptoProvider): Promise<string> {
  const salt = crypto.randomHex(16);
  const pepper = await crypto.getPepper();
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${derive(password, salt, pepper, PBKDF2_ITERATIONS)}`;
}

export async function verifyPassword(password: string, stored: string, crypto: CryptoProvider): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split('$');
  if (scheme !== 'pbkdf2' || !iter || !salt || !hash) return false;
  const pepper = await crypto.getPepper();
  const candidate = derive(password, salt, pepper, Number(iter));
  // comparaison à temps constant
  if (candidate.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= candidate.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

export async function getManager(db: Db): Promise<ManagerRow | null> {
  return db.first<ManagerRow>('SELECT * FROM manager LIMIT 1');
}

export async function isInitialized(db: Db): Promise<boolean> {
  return (await getManager(db)) !== null;
}

export async function setupManager(
  db: Db,
  crypto: CryptoProvider,
  username: string,
  password: string,
): Promise<ManagerRow> {
  const parsed = credentialsSchema.safeParse({ username, password });
  if (!parsed.success) throw new AppError(parsed.error.issues[0].message);
  if (await isInitialized(db)) throw new AppError('Le compte responsable existe déjà.');
  const row: ManagerRow = {
    id: newId('mgr'),
    username: parsed.data.username,
    password_hash: await hashPassword(parsed.data.password, crypto),
    created_at: new Date().toISOString(),
  };
  await db.transaction(async (tx) => {
    await tx.run('INSERT INTO manager (id, username, password_hash, created_at) VALUES (?,?,?,?)', [
      row.id,
      row.username,
      row.password_hash,
      row.created_at,
    ]);
    await tx.run('INSERT INTO audit_logs (id, action, entity_id, details, created_at) VALUES (?,?,?,?,?)', [
      newId('aud'),
      'MANAGER_CREATED',
      row.id,
      null,
      row.created_at,
    ]);
  });
  return row;
}

export async function login(db: Db, crypto: CryptoProvider, username: string, password: string): Promise<ManagerRow> {
  const manager = await getManager(db);
  if (!manager) throw new AppError("Le compte responsable n'est pas encore initialisé.");
  const okUser = manager.username.toLowerCase() === username.trim().toLowerCase();
  const okPass = await verifyPassword(password, manager.password_hash, crypto);
  if (!okUser || !okPass) throw new AppError('Identifiant ou mot de passe incorrect.');
  return manager;
}

export async function changePassword(
  db: Db,
  crypto: CryptoProvider,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const manager = await getManager(db);
  if (!manager) throw new AppError("Le compte responsable n'existe pas.");
  if (!(await verifyPassword(currentPassword, manager.password_hash, crypto))) {
    throw new AppError('Le mot de passe actuel est incorrect.');
  }
  const parsed = passwordSchema.safeParse(newPassword);
  if (!parsed.success) throw new AppError(parsed.error.issues[0].message);
  const hash = await hashPassword(newPassword, crypto);
  await db.transaction(async (tx) => {
    await tx.run('UPDATE manager SET password_hash = ? WHERE id = ?', [hash, manager.id]);
    await tx.run('INSERT INTO audit_logs (id, action, entity_id, details, created_at) VALUES (?,?,?,?,?)', [
      newId('aud'),
      'PASSWORD_CHANGED',
      manager.id,
      null,
      new Date().toISOString(),
    ]);
  });
}
