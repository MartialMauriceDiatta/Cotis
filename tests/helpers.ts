import { DatabaseSync } from 'node:sqlite';
import type { Db, SqlValue } from '@/core/database/types';
import { runMigrations } from '@/core/database/migrations';
import type { CryptoProvider } from '@/features/auth/types';

function wrap(raw: DatabaseSync, state: { depth: number }): Db {
  const db: Db = {
    async exec(sql) {
      raw.exec(sql);
    },
    async run(sql, params: SqlValue[] = []) {
      raw.prepare(sql).run(...params);
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      return raw.prepare(sql).all(...params) as T[];
    },
    async first<T>(sql: string, params: SqlValue[] = []) {
      return ((raw.prepare(sql).get(...params) as T | undefined) ?? null) as T | null;
    },
    async transaction<T>(fn: (tx: Db) => Promise<T>) {
      if (state.depth > 0) return fn(db);
      state.depth++;
      raw.exec('BEGIN');
      try {
        const r = await fn(db);
        raw.exec('COMMIT');
        return r;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      } finally {
        state.depth--;
      }
    },
  };
  return db;
}

export async function createTestDb(): Promise<Db> {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  const db = wrap(raw, { depth: 0 });
  await runMigrations(db);
  return db;
}

export const testCrypto: CryptoProvider = {
  getPepper: async () => 'test-pepper',
  randomHex: (n) => 'ab'.repeat(n),
};

export function monthOf(offset = 0): string {
  const d = new Date();
  const idx = d.getFullYear() * 12 + d.getMonth() + offset;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`;
}
