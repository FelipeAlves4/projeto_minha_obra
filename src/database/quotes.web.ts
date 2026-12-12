import {validateQuote,type Quote,type QuoteInput,type QuoteStatus} from './quote-types';
let rows:Quote[]=[];let next=1;
export async function listQuotes(){return [...rows].sort((a,b)=>b.id-a.id);}
export async function saveQuote(id:number|null,input:QuoteInput){const q=validateQuote(input);if(id!==null&&!rows.some(r=>r.id===id&&r.status==='draft'))throw new Error('Somente rascunhos podem ser editados.');const item:Quote={...q,id:id??next++,status:'draft'};rows=[...rows.filter(r=>r.id!==item.id),item];}
export async function setQuoteStatus(id:number,status:QuoteStatus){const allowed:Record<QuoteStatus,QuoteStatus[]>={draft:['sent','accepted','rejected'],sent:['accepted','rejected'],accepted:[],rejected:[]};const q=rows.find(r=>r.id===id);if(!q||!allowed[q.status].includes(status))throw new Error('Transição inválida.');rows=rows.map(r=>r.id===id?{...r,status}:r);}
