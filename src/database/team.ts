import {database} from './profile';
import {positiveCents,validDay,workerName,type Worker,type Shift,type Payment} from './team-types';
export async function listTeam(){
 const db=await database();
 const [workers,shifts,payments]=await Promise.all([
 db.getAllAsync<Worker>('SELECT * FROM workers ORDER BY active DESC,name COLLATE NOCASE'),
 db.getAllAsync<Shift>('SELECT s.*,w.title AS work_title FROM shifts s JOIN works w ON w.id=s.work_id ORDER BY worked_on DESC,s.id DESC'),
 db.getAllAsync<Payment>('SELECT * FROM worker_payments ORDER BY paid_on DESC,id DESC')]);
 return {workers,shifts,payments};
}
export async function saveWorker(id:number|null,name:string,rate:number){
 const n=workerName(name),r=positiveCents(rate),db=await database();
 const result=id===null?await db.runAsync('INSERT INTO workers(name,rate_cents) VALUES (?,?)',n,r):await db.runAsync('UPDATE workers SET name=?,rate_cents=? WHERE id=?',n,r,id);
 if(result.changes!==1)throw new Error('Trabalhador indisponível.');
}
export async function setWorkerActive(id:number,active:boolean){
 const r=await (await database()).runAsync('UPDATE workers SET active=? WHERE id=?',active?1:0,id);
 if(r.changes!==1)throw new Error('Trabalhador indisponível.');
}
export async function saveShift(worker:number,work:number,day:string,units:1|2){
 validDay(day);if(units!==1&&units!==2)throw new Error('Diária inválida.');
 const r=await (await database()).runAsync("INSERT INTO shifts(worker_id,work_id,worked_on,units,rate_cents) SELECT t.id,w.id,?,?,t.rate_cents FROM workers t CROSS JOIN works w WHERE t.id=? AND t.active=1 AND w.id=? AND w.status='active'",day,units,worker,work);
 if(r.changes!==1)throw new Error('Trabalhador ou obra indisponível.');
}
export async function correctShift(id:number,units:1|2){
 if(units!==1&&units!==2)throw new Error('Diária inválida.');
 const r=await (await database()).runAsync('UPDATE shifts SET units=? WHERE id=?',units,id);
 if(r.changes!==1)throw new Error('Diária indisponível.');
}
export async function removeShift(id:number){
 const r=await (await database()).runAsync('DELETE FROM shifts WHERE id=?',id);
 if(r.changes!==1)throw new Error('Diária indisponível.');
}
export async function addPayment(worker:number,day:string,cents:number,kind:Payment['kind']){
 validDay(day);positiveCents(cents);if(kind!=='advance'&&kind!=='payment')throw new Error('Tipo inválido.');
 const r=await (await database()).runAsync('INSERT INTO worker_payments(worker_id,paid_on,cents,kind) VALUES (?,?,?,?)',worker,day,cents,kind);
 if(r.changes!==1)throw new Error('Pagamento indisponível.');
}
export async function removePayment(id:number){
 const r=await (await database()).runAsync('DELETE FROM worker_payments WHERE id=?',id);
 if(r.changes!==1)throw new Error('Pagamento indisponível.');
}
