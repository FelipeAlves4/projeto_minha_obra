import { database } from './profile';
import { validatePurchase, type Purchase, type PurchaseInput } from './purchase-types';
export async function listPurchases() {
  return (await database()).getAllAsync<Purchase>('SELECT p.*, w.title AS work_title, c.name AS client_name FROM purchases p JOIN works w ON w.id=p.work_id JOIN clients c ON c.id=w.client_id ORDER BY purchased_on DESC,p.id DESC');
}
export async function savePurchase(id:number|null,input:PurchaseInput) {
  const p=validatePurchase(input),db=await database();
  if(id===null) {
    const result=await db.runAsync("INSERT INTO purchases(work_id,description,cents,purchased_on,payer) SELECT id,?,?,?,? FROM works WHERE id=? AND status='active'",p.description,p.cents,p.date,p.payer,p.workId);
    if(result.changes!==1)throw new Error('Obra indisponível.');
  } else {
    const result=await db.runAsync('UPDATE purchases SET work_id=?,description=?,cents=?,purchased_on=?,payer=? WHERE id=? AND reimbursed=0 AND (work_id=? OR EXISTS(SELECT 1 FROM works WHERE id=? AND status=\'active\'))',p.workId,p.description,p.cents,p.date,p.payer,id,p.workId,p.workId);
    if(result.changes!==1)throw new Error('Compra indisponível para edição.');
  }
}
export async function markReimbursed(id:number,received:boolean) {
  const result=await (await database()).runAsync('UPDATE purchases SET reimbursed=? WHERE id=? AND payer=\'self\' AND reimbursed=?',received?1:0,id,received?0:1);
  if(result.changes!==1)throw new Error('Compra já atualizada ou indisponível.');
}
