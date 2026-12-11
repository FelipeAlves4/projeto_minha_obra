import {database} from './profile';
import {validateEntry,type ServiceEntry,type EntryInput} from './finance-types';
export async function listServiceEntries(){
 return (await database()).getAllAsync<ServiceEntry>('SELECT * FROM service_entries ORDER BY entry_on DESC,id DESC');
}
export async function addServiceEntry(input:EntryInput){
 const e=validateEntry(input);
 const r=await (await database()).runAsync("INSERT INTO service_entries(work_id,description,cents,entry_on,kind) SELECT id,?,?,?,? FROM works WHERE id=?",e.description,e.cents,e.date,e.kind,e.workId);
 if(r.changes!==1)throw new Error('Obra não encontrada.');
}
export async function voidServiceEntry(id:number){
 const r=await (await database()).runAsync('UPDATE service_entries SET voided=1 WHERE id=? AND voided=0',id);
 if(r.changes!==1)throw new Error('Registro indisponível.');
}
