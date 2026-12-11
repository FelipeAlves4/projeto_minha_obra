import { required, optional, type Client, type Work } from './work-types';
let clients: Client[] = [], works: Omit<Work,'client_name'>[] = [], next = 1;
export async function listClients() { return [...clients].sort((a,b)=>a.name.localeCompare(b.name)); }
export async function listWorks(): Promise<Work[]> { return works.map(w=>({...w,client_name:clients.find(c=>c.id===w.client_id)?.name ?? ''})); }
export async function saveClient(id: number | null,name: string,phone: string) {
  const item = {id:id ?? next++,name:required(name),phone:optional(phone,40)};
  if(id!==null && !clients.some(c=>c.id===id)) throw new Error('Cliente não encontrado.');
  clients=[...clients.filter(c=>c.id!==item.id),item]; return item.id;
}
export async function saveWork(id: number | null,clientId: number,title: string,address: string) {
  if(!clients.some(c=>c.id===clientId)) throw new Error('Cliente não encontrado.');
  const old=works.find(w=>w.id===id);
  if(id!==null && !old) throw new Error('Obra não encontrada.');
  const item={id:id ?? next++,client_id:clientId,title:required(title),address:optional(address,250),status:old?.status ?? ('active' as const)};
  works=[...works.filter(w=>w.id!==item.id),item]; return item.id;
}
export async function changeWorkStatus(id:number,status:Work['status']) {
  if(!works.some(w=>w.id===id)) throw new Error('Obra não encontrada.');
  works=works.map(w=>w.id===id?{...w,status}:w);
}
