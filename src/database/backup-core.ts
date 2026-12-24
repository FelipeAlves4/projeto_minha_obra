import { backupSchema, backupTables, validateBackup, type Backup } from './backup-types';

type SqlValue = string | number;
type Connection = {
  getAllAsync<T>(sql: string, ...args: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...args: SqlValue[]): Promise<T | null>;
  runAsync(sql: string, ...args: SqlValue[]): Promise<unknown>;
};
async function ensureSchema(db: Connection) {
  const row = await db.getFirstAsync<{user_version: number}>('PRAGMA user_version');
  if (row?.user_version !== 7) throw new Error('Versão do banco incompatível com este backup.');
}
export async function snapshot(db: Connection): Promise<Backup> {
  await ensureSchema(db);
  const tables = {} as Backup['tables'];
  for (const table of backupTables) {
    const columns = Object.keys(backupSchema[table]);
    tables[table] = await db.getAllAsync('SELECT ' + columns.join(',') + ' FROM ' + table + ' ORDER BY id');
  }
  return validateBackup({format:'minha-obra-backup',version:1,schema:7,createdAt:new Date().toISOString(),tables});
}
// Caller MUST run this inside a transaction with automatic rollback on error.
export async function restoreEmpty(db: Connection, input: Backup): Promise<void> {
  const backup = validateBackup(input);
  await ensureSchema(db);
  // Never delete or replace records, even when only one table has data.
  for (const table of backupTables) {
    if (await db.getFirstAsync('SELECT id FROM ' + table + ' LIMIT 1')) {
      throw new Error('Já existem registros neste celular. Para evitar perdas, restaure somente em uma instalação sem registros.');
    }
  }
  for (const table of backupTables) {
    const columns = Object.keys(backupSchema[table]);
    const sql = 'INSERT INTO ' + table + '(' + columns.join(',') + ') VALUES (' + columns.map(()=>'?').join(',') + ')';
    for (const row of backup.tables[table]) await db.runAsync(sql, ...columns.map(k => row[k]));
  }
  // Expo exclusive transactions use a fresh connection: verify references explicitly.
  if ((await db.getAllAsync('PRAGMA foreign_key_check')).length) throw new Error('Backup contém referências inválidas.');
}
