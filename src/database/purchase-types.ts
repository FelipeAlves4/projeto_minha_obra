export type Payer = 'self' | 'client';
export type PurchaseInput = { workId: number; description: string; cents: number; date: string; payer: Payer };
export type Purchase = { id: number; work_id: number; description: string; cents: number; purchased_on: string; payer: Payer; reimbursed: number; work_title: string; client_name: string };
export function parseMoney(value: string): number | null {
  const s=value.trim();
  if (!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(s)) return null;
  const [whole,fraction='']=s.replace(',','.').split('.');
  const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return cents>0 && cents<=999999999 ? cents : null;
}
export function money(cents: number) {
  return (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
}
export function today() {
  const d=new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function displayDate(date: string) {return date.split('-').reverse().join('/');}
export function parseDate(value:string): string|null {
  const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if(!m)return null;
  const iso=m[3]+'-'+m[2]+'-'+m[1];
  const d=new Date(iso+'T12:00:00Z');
  return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===iso&&iso>='1900-01-01'&&iso<=today()?iso:null;
}
export function validatePurchase(p: PurchaseInput) {
  const description=p.description.trim();
  if(!description||description.length>150||!Number.isSafeInteger(p.workId)||p.workId<1||
    !Number.isSafeInteger(p.cents)||p.cents<1||p.cents>999999999||
    parseDate(displayDate(p.date))!==p.date||!['self','client'].includes(p.payer)) throw new Error('Compra inválida.');
  return {...p,description};
}
export function pending(rows: Purchase[]) {return rows.reduce((sum,p)=>sum+(p.payer==='self'&&!p.reimbursed?p.cents:0),0);}
