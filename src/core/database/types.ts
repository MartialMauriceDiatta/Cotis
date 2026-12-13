export type SqlValue = string | number | null;

/** Abstraction minimale de SQLite : expo-sqlite en production, node:sqlite en test. */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

export interface MemberRow {
  id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  registered_at: string;
  status: 'active' | 'inactive';
  note: string | null;
}

export interface ContributionRow {
  id: string;
  member_id: string;
  amount: number;
  currency: string;
  payment_date: string;
  reference: string;
  status: 'valid' | 'cancelled';
  note: string | null;
  created_at: string;
}

export interface ContributionWithMember extends ContributionRow {
  first_name: string;
  last_name: string;
}

export interface AuditRow {
  id: string;
  action: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}
