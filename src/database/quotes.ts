import {database} from './profile';
import {validateQuote,type Quote,type QuoteInput,type QuoteStatus} from './quote-types';
type Row=Omit<Quote,'items'>&{items_json:string};
export async function listQuotes():Promise<Quote[]>{
 const rows=await (await database()).getAllAsync<Row>('SELECT * FROM quotes ORDER BY id DESC');
 return rows.map(({items_json,...r})=>{const q=validateQuote({...r,items:JSON.parse(items_json)});if(q.total_cents!==r.total_cents)throw new Error('Orçamento inconsistente.');return {...r,items:q.items};});
}
export async function saveQuote(id:number|null,input:QuoteInput){
 const q=validateQuote(input),db=await database(),args=[q.client_name,q.title,q.author,q.issued_on,q.validity_days,q.notes,JSON.stringify(q.items),q.total_cents] as const;
 const r=id===null?await db.runAsync('INSERT INTO quotes(client_name,title,author,issued_on,validity_days,notes,items_json,total_cents) VALUES (?,?,?,?,?,?,?,?)',...args):await db.runAsync("UPDATE quotes SET client_name=?,title=?,author=?,issued_on=?,validity_days=?,notes=?,items_json=?,total_cents=? WHERE id=? AND status='draft'",...args,id);
 if(r.changes!==1)throw new Error('Somente rascunhos podem ser editados.');
}
export async function setQuoteStatus(id:number,status:QuoteStatus){
 const allowed:Record<QuoteStatus,QuoteStatus[]>={draft:['sent','accepted','rejected'],sent:['accepted','rejected'],accepted:[],rejected:[]};
 const db=await database(),row=await db.getFirstAsync<{status:QuoteStatus}>('SELECT status FROM quotes WHERE id=?',id);
 if(!row||!allowed[row.status].includes(status))throw new Error('Transição inválida.');
 const r=await db.runAsync('UPDATE quotes SET status=? WHERE id=? AND status=?',status,id,row.status);
 if(r.changes!==1)throw new Error('Orçamento atualizado por outra operação.');
}
