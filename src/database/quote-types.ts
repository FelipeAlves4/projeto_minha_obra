import {money,displayDate} from './purchase-types';
export type QuoteItem={description:string;kind:'service'|'material';quantity:number;unit_cents:number};
export type QuoteStatus='draft'|'sent'|'accepted'|'rejected';
export type QuoteInput={client_name:string;title:string;author:string;issued_on:string;validity_days:number;notes:string;items:QuoteItem[]};
export type Quote=QuoteInput & {id:number;total_cents:number;status:QuoteStatus};
export const labels:Record<QuoteStatus,string>={draft:'Rascunho',sent:'Enviado',accepted:'Aprovado',rejected:'Recusado'};
export function quoteTotal(items:QuoteItem[]){return items.reduce((sum,i)=>sum+i.quantity*i.unit_cents,0);}
export function validateQuote(q:QuoteInput){
 const client_name=q.client_name.trim(),title=q.title.trim(),author=q.author.trim(),notes=q.notes.trim();
 const d=new Date(q.issued_on+'T12:00:00Z');
 if(!client_name||client_name.length>100||!title||title.length>100||!author||author.length>100||notes.length>1000||!Number.isInteger(q.validity_days)||q.validity_days<1||q.validity_days>365||Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==q.issued_on||q.items.length<1||q.items.length>50)throw new Error('Confira os dados do orçamento.');
 const items=q.items.map(i=>{const description=i.description.trim();if(!description||description.length>150||!['service','material'].includes(i.kind)||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>9999||!Number.isSafeInteger(i.unit_cents)||i.unit_cents<1||i.unit_cents>999999999)throw new Error('Item inválido.');return {...i,description};});
 const total=quoteTotal(items);
 if(!Number.isSafeInteger(total)||total<1||total>999999999)throw new Error('Total fora do limite.');
 return {...q,client_name,title,author,notes,items,total_cents:total};
}
export function quoteText(q:Quote){
 return ['ORÇAMENTO #'+String(q.id).padStart(4,'0'),q.title,'Cliente: '+q.client_name,'Responsável: '+q.author,'Emissão: '+displayDate(q.issued_on),'Validade: '+q.validity_days+' dias','',...q.items.map(i=>i.description+' ('+(i.kind==='service'?'Serviço':'Material')+') — '+i.quantity+' × '+money(i.unit_cents)+' = '+money(i.quantity*i.unit_cents)),'','TOTAL: '+money(q.total_cents),...(q.notes?['','Observações: '+q.notes]:[])].join('\n');
}
export function escapeHtml(s:string){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]??c));}
export function quoteHtml(q:Quote){
 const e=escapeHtml;
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>@page{size:A4;margin:16mm}body{font:14px Arial,sans-serif;color:#272522}header{background:#272522;color:white;padding:24px;border-bottom:5px solid #f49a25}h1{margin:0;font-size:28px}h2{font-size:20px}p{line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{padding:10px 6px;text-align:left;border-bottom:1px solid #e5ded4;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}.total{background:#fff0dc;padding:18px;text-align:right;font-size:22px;break-inside:avoid}footer{color:#625a51;margin-top:24px}</style></head><body><header><h1>Orçamento #'+String(q.id).padStart(4,'0')+'</h1><p>'+e(q.author)+'</p></header><h2>'+e(q.title)+'</h2><p>Cliente: '+e(q.client_name)+'<br>Emissão: '+e(displayDate(q.issued_on))+' · Validade: '+q.validity_days+' dias</p><table><thead><tr><th style="width:40%">Descrição</th><th>Qtd.</th><th>Unitário</th><th>Subtotal</th></tr></thead><tbody>'+q.items.map(i=>'<tr><td>'+e(i.description)+'<br>'+ (i.kind==='service'?'Serviço':'Material')+'</td><td>'+i.quantity+'</td><td>'+e(money(i.unit_cents))+'</td><td>'+e(money(i.quantity*i.unit_cents))+'</td></tr>').join('')+'</tbody></table><p class="total">Total: <strong>'+e(money(q.total_cents))+'</strong></p>'+(q.notes?'<h2>Observações</h2><p>'+e(q.notes)+'</p>':'')+'<footer>Proposta comercial · MinhaObra</footer></body></html>';
}
