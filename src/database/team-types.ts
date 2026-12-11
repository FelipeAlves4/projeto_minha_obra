import {parseDate,displayDate} from './purchase-types';
export type Worker={id:number;name:string;rate_cents:number;active:number};
export type Shift={id:number;worker_id:number;work_id:number;worked_on:string;units:1|2;rate_cents:number;work_title:string};
export type Payment={id:number;worker_id:number;paid_on:string;cents:number;kind:'advance'|'payment'};
export function positiveCents(n:number){if(!Number.isSafeInteger(n)||n<1||n>999999999)throw new Error('Valor inválido.');return n;}
export function validDay(d:string){if(parseDate(displayDate(d))!==d)throw new Error('Data inválida.');return d;}
export function workerName(n:string){const s=n.trim();if(!s||s.length>100)throw new Error('Nome inválido.');return s;}
export function shiftValue(s:Shift){return s.units===2?s.rate_cents:Math.ceil(s.rate_cents/2);}
export function balance(workerId:number,shifts:Shift[],payments:Payment[],until?:string){
 const earned=shifts.filter(s=>s.worker_id===workerId&&(!until||s.worked_on<=until)).reduce((a,s)=>a+shiftValue(s),0);
 const paid=payments.filter(p=>p.worker_id===workerId&&(!until||p.paid_on<=until)).reduce((a,p)=>a+p.cents,0);
 return earned-paid;
}
export function totalDue(workers:Worker[],shifts:Shift[],payments:Payment[]){return workers.reduce((a,w)=>a+Math.max(0,balance(w.id,shifts,payments)),0);}
export function weekStart(day:string){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
