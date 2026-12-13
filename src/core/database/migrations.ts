import type { Db } from './types';

export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'schema initial',
    sql: `
      CREATE TABLE manager (
        id TEXT PRIMARY KEY NOT NULL,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE members (
        id TEXT PRIMARY KEY NOT NULL,
        first_name TEXT NOT NULL CHECK (length(trim(first_name)) > 0),
        last_name TEXT NOT NULL CHECK (length(trim(last_name)) > 0),
        phone TEXT,
        registered_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
        note TEXT
      );
      CREATE TABLE contributions (
        id TEXT PRIMARY KEY NOT NULL,
        member_id TEXT NOT NULL REFERENCES members(id),
        amount INTEGER NOT NULL CHECK (amount > 0),
        currency TEXT NOT NULL DEFAULT 'XOF',
        payment_date TEXT NOT NULL,
        reference TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','cancelled')),
        note TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE audit_logs (
        id TEXT PRIMARY KEY NOT NULL,
        action TEXT NOT NULL,
        entity_id TEXT,
        details TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX idx_contrib_date ON contributions(payment_date);
      CREATE INDEX idx_contrib_member ON contributions(member_id);
      CREATE INDEX idx_contrib_status ON contributions(status);
      CREATE INDEX idx_members_status ON members(status);
      CREATE INDEX idx_audit_entity ON audit_logs(entity_id);
    `,
  },
];

export async function runMigrations(db: Db, migrations: Migration[] = MIGRATIONS): Promise<number> {
  const row = await db.first<{ user_version: number }>('PRAGMA user_version');
  let current = row?.user_version ?? 0;
  for (const m of [...migrations].sort((a, b) => a.version - b.version)) {
    if (m.version <= current) continue;
    await db.transaction(async (tx) => {
      await tx.exec(m.sql);
    });
    await db.exec(`PRAGMA user_version = ${m.version}`);
    current = m.version;
  }
  return current;
}
