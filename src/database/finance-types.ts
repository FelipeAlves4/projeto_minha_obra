import {money, parseMoney, pending, type Purchase} from './purchase-types';
import {positiveCents,validDay,shiftValue,type Shift} from './team-types';
import type {Work} from './work-types';
export type EntryKind='charge'|'receipt';
export type ServiceEntry={id:number;work_id:number;description:string;cents:number;entry_on:string;kind:EntryKind;voided:number};
export type EntryInput={workId:number;description:string;cents:number;date:string;kind:EntryKind};
export function validateEntry(input:EntryInput){
 const description=input.description.trim();
 if(!description||description.length>150||!Number.isSafeInteger(input.workId)||input.workId<1||!['charge','receipt'].includes(input.kind))throw new Error('Registro inválido.');
 positiveCents(input.cents);validDay(input.date);
 return {...input,description};
}
export function summarize(workId:number,purchases:Purchase[],shifts:Shift[],entries:ServiceEntry[]){
 const p=purchases.filter(x=>x.work_id===workId), e=entries.filter(x=>x.work_id===workId&&!x.voided);
 const materials=p.reduce((a,x)=>a+x.cents,0), advanced=p.filter(x=>x.payer==='self').reduce((a,x)=>a+x.cents,0);
 const reimbursements=pending(p), reimbursed=advanced-reimbursements;
 const charges=e.filter(x=>x.kind==='charge').reduce((a,x)=>a+x.cents,0);
 const receipts=e.filter(x=>x.kind==='receipt').reduce((a,x)=>a+x.cents,0);
 const laborCost=shifts.filter(x=>x.work_id===workId).reduce((a,x)=>a+shiftValue(x),0);
 // O cliente paga a mão de obra do responsável (charges) e as diárias dos ajudantes (laborCost).
 const serviceBalance=charges+laborCost-receipts;
 return {materials,advanced,reimbursements,reimbursed,charges,receipts,serviceBalance,laborCost,due:reimbursements+Math.max(0,serviceBalance),credit:Math.max(0,-serviceBalance)};
}
export function totalReceivable(works:Work[],purchases:Purchase[],shifts:Shift[],entries:ServiceEntry[]){
 return works.reduce((a,w)=>a+summarize(w.id,purchases,shifts,entries).due,0);
}
export function daysTotal(days:string,rate:string):number|null{
 const count=days.trim();
 const cents=parseMoney(rate);
 if(cents===null||!/^\d{1,3}(?:[,.][05])?$/.test(count))return null;
 const total=Math.ceil(Number(count.replace(',','.'))*cents);
 return total>0&&total<=999999999?total:null;
}
export function settlementMessage(work:Work,purchases:Purchase[],shifts:Shift[],entries:ServiceEntry[]){
 const s=summarize(work.id,purchases,shifts,entries);
 const pendingItems=purchases.filter(p=>p.work_id===work.id&&p.payer==='self'&&!p.reimbursed);
 return ['Olá, '+work.client_name+'! Segue o acerto da obra '+work.title+'.','',
 ...(pendingItems.length?['Materiais que paguei:',...pendingItems.map(p=>'- '+p.description+': '+money(p.cents)),'Total de materiais: '+money(s.reimbursements),'']:[]),
 'Mão de obra: '+money(s.charges+s.laborCost),
 ...(s.receipts?['Já recebido pela mão de obra: '+money(s.receipts)]:[]),
 ...(s.credit?['Crédito a seu favor (não abatido dos materiais): '+money(s.credit)]:[]),
 '', 'Total a receber: '+money(s.due),'Obrigado!'].join('\n');
}
