import {listWorks} from './works';
import {validatePurchase,type Purchase,type PurchaseInput} from './purchase-types';
let rows: Omit<Purchase,'work_title'|'client_name'>[]=[];let next=1;
export async function listPurchases():Promise<Purchase[]> {
 const works=await listWorks();
 return rows.map(p=>({...p,work_title:works.find(w=>w.id===p.work_id)?.title??'',client_name:works.find(w=>w.id===p.work_id)?.client_name??''})).sort((a,b)=>b.purchased_on.localeCompare(a.purchased_on)||b.id-a.id);
}
export async function savePurchase(id:number|null,input:PurchaseInput) {
 const p=validatePurchase(input),old=rows.find(r=>r.id===id),w=(await listWorks()).find(w=>w.id===p.workId);
 if(!w||(w.status!=='active'&&old?.work_id!==w.id)||(id!==null&&(!old||old.reimbursed)))throw new Error('Compra indisponível.');
 const item={id:id??next++,work_id:p.workId,description:p.description,cents:p.cents,purchased_on:p.date,payer:p.payer,reimbursed:0};
 rows=[...rows.filter(r=>r.id!==item.id),item];
}
export async function markReimbursed(id:number,received:boolean) {
 if(!rows.some(r=>r.id===id&&r.payer==='self'&&r.reimbursed===(received?0:1)))throw new Error('Compra indisponível.');
 rows=rows.map(r=>r.id===id?{...r,reimbursed:received?1:0}:r);
}
