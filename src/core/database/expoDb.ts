import * as SQLite from 'expo-sqlite';
import { DB_NAME } from '../constants';
import { AppError } from '../utils/errors';
import { runMigrations } from './migrations';
import type { Db, SqlValue } from './types';

function wrap(db: SQLite.SQLiteDatabase, inTx: boolean): Db {
  const guard = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof AppError) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      throw new AppError(`Erreur de base de données : ${msg}`);
    }
  };
  return {
    exec: (sql) => guard(() => db.execAsync(sql)),
    run: (sql, params = []) => guard(async () => void (await db.runAsync(sql, params))),
    all: <T,>(sql: string, params: SqlValue[] = []) => guard(() => db.getAllAsync<T>(sql, params)),
    first: <T,>(sql: string, params: SqlValue[] = []) => guard(() => db.getFirstAsync<T>(sql, params)),
    transaction: async <T,>(fn: (tx: Db) => Promise<T>) => {
      if (inTx) return fn(wrap(db, true));
      let result!: T;
      await guard(() =>
        db.withExclusiveTransactionAsync(async (txn) => {
          result = await fn(wrap(txn as unknown as SQLite.SQLiteDatabase, true));
        }),
      );
      return result;
    },
  };
}

let instance: Db | null = null;

export async function getDb(): Promise<Db> {
  if (instance) return instance;
  const raw = await SQLite.openDatabaseAsync(DB_NAME);
  await raw.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const db = wrap(raw, false);
  await runMigrations(db);
  instance = db;
  return db;
}
