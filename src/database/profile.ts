import * as SQLite from 'expo-sqlite';

type Profile = { name: string; protected: number };
let connection: Promise<SQLite.SQLiteDatabase> | undefined;

async function initialize() {
  const db = await SQLite.openDatabaseAsync('minha-obra.db');
  try {
    await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > 7) throw new Error('Banco de dados criado por uma versão mais recente.');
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
    if (version < 5) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          CREATE TABLE workers (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
            rate_cents INTEGER NOT NULL CHECK(typeof(rate_cents)='integer' AND rate_cents BETWEEN 1 AND 999999999),
            active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
          );
          CREATE TABLE shifts (
            id INTEGER PRIMARY KEY,
            worker_id INTEGER NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
            work_id INTEGER NOT NULL REFERENCES works(id) ON DELETE RESTRICT,
            worked_on TEXT NOT NULL,
            units INTEGER NOT NULL CHECK(units IN (1,2)),
            rate_cents INTEGER NOT NULL CHECK(typeof(rate_cents)='integer' AND rate_cents BETWEEN 1 AND 999999999),
            UNIQUE(worker_id,work_id,worked_on)
          );
          CREATE INDEX shifts_worker_date ON shifts(worker_id,worked_on);
          CREATE TRIGGER shifts_limit_insert BEFORE INSERT ON shifts
          WHEN NEW.units + COALESCE((SELECT SUM(units) FROM shifts WHERE worker_id=NEW.worker_id AND worked_on=NEW.worked_on),0)>2
          BEGIN SELECT RAISE(ABORT,'daily limit'); END;
          CREATE TRIGGER shifts_limit_update BEFORE UPDATE ON shifts
          WHEN NEW.units + COALESCE((SELECT SUM(units) FROM shifts WHERE worker_id=NEW.worker_id AND worked_on=NEW.worked_on AND id<>OLD.id),0)>2
          BEGIN SELECT RAISE(ABORT,'daily limit'); END;
          CREATE TABLE worker_payments (
            id INTEGER PRIMARY KEY,
            worker_id INTEGER NOT NULL REFERENCES workers(id) ON DELETE RESTRICT,
            paid_on TEXT NOT NULL,
            cents INTEGER NOT NULL CHECK(typeof(cents)='integer' AND cents BETWEEN 1 AND 999999999),
            kind TEXT NOT NULL CHECK(kind IN ('advance','payment'))
          );
          CREATE INDEX worker_payments_worker_date ON worker_payments(worker_id,paid_on);
          PRAGMA user_version = 5;
        `);
      });
    }
    if (version < 6) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          CREATE TABLE service_entries (
            id INTEGER PRIMARY KEY,
            work_id INTEGER NOT NULL REFERENCES works(id) ON DELETE RESTRICT,
            description TEXT NOT NULL CHECK(length(trim(description)) BETWEEN 1 AND 150),
            cents INTEGER NOT NULL CHECK(typeof(cents)='integer' AND cents BETWEEN 1 AND 999999999),
            entry_on TEXT NOT NULL,
            kind TEXT NOT NULL CHECK(kind IN ('charge','receipt')),
            voided INTEGER NOT NULL DEFAULT 0 CHECK(voided IN (0,1))
          );
          CREATE INDEX service_entries_work_idx ON service_entries(work_id,entry_on);
          CREATE TRIGGER works_keep_financial_client BEFORE UPDATE OF client_id ON works
          WHEN NEW.client_id<>OLD.client_id AND (
            EXISTS(SELECT 1 FROM purchases WHERE work_id=OLD.id)
            OR EXISTS(SELECT 1 FROM shifts WHERE work_id=OLD.id)
            OR EXISTS(SELECT 1 FROM service_entries WHERE work_id=OLD.id)
          )
          BEGIN SELECT RAISE(ABORT,'work has financial history'); END;
          PRAGMA user_version = 6;
        `);
      });
    }
    if (version < 7) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(`
          CREATE TABLE quotes (
            id INTEGER PRIMARY KEY,
            client_name TEXT NOT NULL CHECK(length(trim(client_name)) BETWEEN 1 AND 100),
            title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 100),
            author TEXT NOT NULL,
            issued_on TEXT NOT NULL,
            validity_days INTEGER NOT NULL CHECK(validity_days BETWEEN 1 AND 365),
            notes TEXT NOT NULL DEFAULT '',
            items_json TEXT NOT NULL,
            total_cents INTEGER NOT NULL CHECK(typeof(total_cents)='integer' AND total_cents BETWEEN 1 AND 999999999),
            status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','sent','accepted','rejected'))
          );
          PRAGMA user_version = 7;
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
