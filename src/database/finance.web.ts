import {listWorks} from './works';
import {validateEntry,type ServiceEntry,type EntryInput} from './finance-types';
let entries:ServiceEntry[]=[];let next=1;
export async function listServiceEntries(){return [...entries].sort((a,b)=>b.entry_on.localeCompare(a.entry_on)||b.id-a.id);}
export async function addServiceEntry(input:EntryInput){
 const e=validateEntry(input);
 if(!(await listWorks()).some(w=>w.id===e.workId))throw new Error('Obra não encontrada.');
 entries=[...entries,{id:next++,work_id:e.workId,description:e.description,cents:e.cents,entry_on:e.date,kind:e.kind,voided:0}];
}
export async function voidServiceEntry(id:number){
 if(!entries.some(e=>e.id===id&&!e.voided))throw new Error('Registro indisponível.');
 entries=entries.map(e=>e.id===id?{...e,voided:1}:e);
}
