import * as SQLite from 'expo-sqlite';

type Profile = { name: string; protected: number };
let connection: Promise<SQLite.SQLiteDatabase> | undefined;

async function initialize() {
  const db = await SQLite.openDatabaseAsync('minha-obra.db');
  try {
    await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > 4) throw new Error('Banco de dados criado por uma versão mais recente.');
    if (version === 0) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS local_profile (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60)
          );
          PRAGMA user_version = 1;
        `);
      });
    }
    if (version < 2) {
      await db.withTransactionAsync(async () => {
        await db.execAsync('ALTER TABLE local_profile ADD COLUMN protected INTEGER NOT NULL DEFAULT 0 CHECK (protected IN (0,1)); PRAGMA user_version = 2;');
      });
    }
    if (version < 3) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          CREATE TABLE clients (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
            phone TEXT NOT NULL DEFAULT ''
          );
          CREATE TABLE works (
            id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
            title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 100),
            address TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed'))
          );
          CREATE INDEX works_client_idx ON works(client_id);
          PRAGMA user_version = 3;
        `);
      });
    }
    if (version < 4) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          CREATE TABLE purchases (
            id INTEGER PRIMARY KEY,
            work_id INTEGER NOT NULL REFERENCES works(id) ON DELETE RESTRICT,
            description TEXT NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 150),
            cents INTEGER NOT NULL CHECK(typeof(cents)='integer' AND cents BETWEEN 1 AND 999999999),
            purchased_on TEXT NOT NULL,
            payer TEXT NOT NULL CHECK(payer IN ('self','client')),
            reimbursed INTEGER NOT NULL DEFAULT 0 CHECK(reimbursed IN (0,1)),
            CHECK(payer='self' OR reimbursed=0)
          );
          CREATE INDEX purchases_work_idx ON purchases(work_id,purchased_on);
          PRAGMA user_version = 4;
        `);
      });
    }
    return db;
  } catch (error) {
    await db.closeAsync().catch(() => undefined);
    throw error;
  }
}

export function database() {
  if (!connection) connection = initialize().catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

export async function loadProfile(): Promise<Profile | null> {
  const db = await database();
  return db.getFirstAsync<Profile>('SELECT name, protected FROM local_profile WHERE id = 1');
}

export async function saveProfile(name: string): Promise<void> {
  const clean = name.trim();
  if (!clean || clean.length > 60) throw new Error('Nome inválido.');
  const db = await database();
  await db.runAsync(
    'INSERT INTO local_profile (id, name) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name',
    clean,
  );
}

export async function setProtection(enabled: boolean): Promise<void> {
  const db = await database();
  const result = await db.runAsync('UPDATE local_profile SET protected = ? WHERE id = 1', enabled ? 1 : 0);
  if (result.changes !== 1) throw new Error('Perfil não encontrado.');
}
