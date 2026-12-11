import { database } from './profile';
import { required, optional, type Client, type Work } from './work-types';
export async function listClients() {
  return (await database()).getAllAsync<Client>('SELECT id, name, phone FROM clients ORDER BY name COLLATE NOCASE, id');
}
export async function listWorks() {
  return (await database()).getAllAsync<Work>('SELECT w.*, c.name AS client_name FROM works w JOIN clients c ON c.id = w.client_id ORDER BY w.status, w.id DESC');
}
export async function saveClient(id: number | null, name: string, phone: string) {
  const db = await database();
  const n = required(name), p = optional(phone, 40);
  if (id === null) return (await db.runAsync('INSERT INTO clients(name,phone) VALUES (?,?)', n,p)).lastInsertRowId;
  const result = await db.runAsync('UPDATE clients SET name=?, phone=? WHERE id=?',n,p,id);
  if (result.changes !== 1) throw new Error('Cliente não encontrado.');
  return id;
}
export async function saveWork(id: number | null, clientId: number, title: string, address: string) {
  const db = await database();
  const t = required(title), a = optional(address, 250);
  if (id === null) return (await db.runAsync('INSERT INTO works(client_id,title,address) VALUES (?,?,?)',clientId,t,a)).lastInsertRowId;
  const result = await db.runAsync('UPDATE works SET client_id=?,title=?,address=? WHERE id=?',clientId,t,a,id);
  if (result.changes !== 1) throw new Error('Obra não encontrada.');
  return id;
}
export async function changeWorkStatus(id: number, status: Work['status']) {
  const result = await (await database()).runAsync('UPDATE works SET status=? WHERE id=?',status,id);
  if (result.changes !== 1) throw new Error('Obra não encontrada.');
}
