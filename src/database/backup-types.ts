import { validateQuote, type QuoteInput } from './quote-types';

type Value = string | number;
type Row = Record<string, Value>;
type Rule = (value: unknown) => boolean;
const integer = (min: number, max: number): Rule =>
  v => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const id = integer(1, Number.MAX_SAFE_INTEGER);
const cents = integer(1, 999999999);
const flag = integer(0, 1);
const str = (max: number, required = false): Rule =>
  v => typeof v === 'string' && v.length <= max && (!required || v.trim().length > 0);
const oneOf = (...values: string[]): Rule => v => typeof v === 'string' && values.includes(v);
const day: Rule = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(v + 'T12:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === v;
};

// The order is significant: parents precede children during restoration.
export const backupSchema = {
  clients: { id, name: str(100, true), phone: str(100) },
  works: { id, client_id: id, title: str(100, true), address: str(500), status: oneOf('active', 'completed') },
  purchases: { id, work_id: id, description: str(150, true), cents, purchased_on: day, payer: oneOf('self', 'client'), reimbursed: flag },
  workers: { id, name: str(100, true), rate_cents: cents, active: flag },
  shifts: { id, worker_id: id, work_id: id, worked_on: day, units: integer(1, 2), rate_cents: cents },
  worker_payments: { id, worker_id: id, paid_on: day, cents, kind: oneOf('advance', 'payment') },
  service_entries: { id, work_id: id, description: str(150, true), cents, entry_on: day, kind: oneOf('charge', 'receipt'), voided: flag },
  quotes: { id, client_name: str(100, true), title: str(100, true), author: str(100, true), issued_on: day, validity_days: integer(1, 365), notes: str(1000), items_json: str(100000, true), total_cents: cents, status: oneOf('draft', 'sent', 'accepted', 'rejected') },
} satisfies Record<string, Record<string, Rule>>;
export type BackupTable = keyof typeof backupSchema;
export const backupTables = Object.keys(backupSchema) as BackupTable[];
export const BACKUP_LIMIT = 10 * 1024 * 1024;
export type Backup = {
  format: 'minha-obra-backup';
  version: 1;
  schema: 7;
  createdAt: string;
  tables: Record<BackupTable, Row[]>;
};
function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function exactKeys(obj: Record<string, unknown>, keys: string[]) {
  return Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k));
}
function invalid(): never { throw new Error('Arquivo de backup inválido ou incompatível.'); }

export function validateBackup(input: unknown): Backup {
  if (!object(input) || input.format !== 'minha-obra-backup' || input.version !== 1 || input.schema !== 7 ||
      typeof input.createdAt !== 'string' || !Number.isFinite(Date.parse(input.createdAt)) ||
      !object(input.tables) || !exactKeys(input.tables, backupTables)) invalid();
  const tables = {} as Backup['tables'];
  for (const table of backupTables) {
    const rows = input.tables[table];
    if (!Array.isArray(rows) || rows.length > 100000) invalid();
    const rules: Record<string, Rule> = backupSchema[table];
    const columns = Object.keys(rules);
    const seen = new Set<number>();
    tables[table] = rows.map((row: unknown) => {
      if (!object(row) || !exactKeys(row, columns) || !columns.every(k => rules[k](row[k]))) invalid();
      const data = row as Row;
      const key = data.id as number;
      if (seen.has(key)) invalid();
      seen.add(key);
      if (table === 'purchases' && data.payer === 'client' && data.reimbursed !== 0) invalid();
      if (table === 'quotes') {
        try {
          const quote = validateQuote({ ...data, items: JSON.parse(data.items_json as string) } as QuoteInput);
          if (quote.total_cents !== data.total_cents) invalid();
        } catch { invalid(); }
      }
      return data;
    });
  }
  const clientIds = new Set(tables.clients.map(r => r.id));
  const workIds = new Set(tables.works.map(r => r.id));
  const workerIds = new Set(tables.workers.map(r => r.id));
  const shiftKeys = new Set<string>();
  const dailyUnits = new Map<string, number>();
  if (tables.works.some(r => !clientIds.has(r.client_id)) ||
      [...tables.purchases, ...tables.shifts, ...tables.service_entries].some(r => !workIds.has(r.work_id)) ||
      [...tables.shifts, ...tables.worker_payments].some(r => !workerIds.has(r.worker_id))) invalid();
  for (const r of tables.shifts) {
    const dayKey = r.worker_id + ':' + r.worked_on;
    const shiftKey = dayKey + ':' + r.work_id;
    const units = (dailyUnits.get(dayKey) ?? 0) + Number(r.units);
    if (shiftKeys.has(shiftKey) || units > 2) invalid();
    shiftKeys.add(shiftKey);
    dailyUnits.set(dayKey, units);
  }
  return {format:'minha-obra-backup',version:1,schema:7,createdAt:input.createdAt,tables};
}

export function parseBackup(text: string): Backup {
  if (text.length > BACKUP_LIMIT) throw new Error('Arquivo muito grande.');
  try { return validateBackup(JSON.parse(text)); }
  catch { return invalid(); }
}

export function countBackup(backup: Backup) {
  return backupTables.reduce((sum, table) => sum + backup.tables[table].length, 0);
}
