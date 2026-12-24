import {useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Platform,Pressable,Share,StyleSheet,Text,TextInput,View} from 'react-native';
import {PrimaryButton,SecondaryButton} from '@/components/ui/primary-button';
import {notify} from '@/services/notify';
import {useAndroidBack,confirmDiscard} from '@/services/back';
import {Notice} from '@/components/ui/notice';
import {missingText} from '@/utils/form';
import {colors} from '@/theme/minha-obra';
import {shareQuotePdf} from '@/services/quote-pdf';
import {listClients} from '@/database/works';
import type {Client} from '@/database/work-types';
import {listQuotes,saveQuote,setQuoteStatus} from '@/database/quotes';
import {labels,quoteText,quoteTotal,validateQuote,type Quote,type QuoteInput,type QuoteStatus} from '@/database/quote-types';
import {money,parseMoney,today,displayDate} from '@/database/purchase-types';
type Item={description:string;kind:'service'|'material';quantity:string;price:string};
type Draft={id:number|null;client:string;title:string;author:string;date:string;validity:string;notes:string;items:Item[]};
const blank=():Item=>({description:'',kind:'service',quantity:'1',price:''});
function convert(d:Draft):QuoteInput{return {client_name:d.client,title:d.title,author:d.author,issued_on:d.date,validity_days:Number(d.validity),notes:d.notes,items:d.items.map(i=>({description:i.description,kind:i.kind,quantity:Number(i.quantity),unit_cents:parseMoney(i.price)??0}))};}
const newDraft=(author:string):Draft=>({id:null,client:'',title:'',author,date:today(),validity:'15',notes:'',items:[blank()]});
export function QuotesPanel({author,visible,initialNew=false}:{author:string;visible:boolean;initialNew?:boolean}){
 const [rows,R]=useState<Quote[]>([]),[clients,C]=useState<Client[]>([]),[draft,D]=useState<Draft|null>(()=>initialNew?newDraft(author):null),[selected,S]=useState<number|null>(null);
 const [loading,L]=useState(true),[busy,B]=useState(false),[error,E]=useState(''),[notice,N]=useState(''),[retry,T]=useState(0),[confirm,F]=useState<QuoteStatus|null>(null);
 const guard=useRef(false);
 useEffect(()=>{let active=true;Promise.all([listQuotes(),listClients()]).then(([r,c])=>{if(active){R(r);C(c);}}).catch(()=>{if(active)E('Não foi possível carregar os orçamentos.');}).finally(()=>{if(active)L(false);});return()=>{active=false;};},[retry]);
 const show=(n:number)=>visible?money(n):'••••';
 const link=(label:string,action:()=>void,disabled=false)=><SecondaryButton title={label} disabled={busy||disabled} onPress={action}/>;
 useAndroidBack(()=>{if(busy)return true;
 if(draft){confirmDiscard(!!(draft.client||draft.title||draft.items.some(i=>i.description||i.price)),()=>{D(null);E('');});return true;}
 if(confirm){F(null);return true;}if(selected!==null){S(null);E('');N('');return true;}return false;});
 const field=(label:string,value:string,change:(v:string)=>void,maxLength:number,numeric=false)=><View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} editable={!busy} value={value} onChangeText={change} maxLength={maxLength} keyboardType={numeric?'decimal-pad':'default'} style={s.input}/></View>;
 function open(q?:Quote){E('');N('');F(null);D(q?{id:q.id,client:q.client_name,title:q.title,author:q.author,date:q.issued_on,validity:String(q.validity_days),notes:q.notes,items:q.items.map(i=>({description:i.description,kind:i.kind,quantity:String(i.quantity),price:(i.unit_cents/100).toFixed(2).replace('.',',')}))}:newDraft(author));}
 async function mutate(action:()=>Promise<void>){if(guard.current)return;guard.current=true;B(true);E('');N('');try{await action();D(null);F(null);N('Registro salvo.');notify('Registro salvo.');try{R(await listQuotes());}catch{E('Registro salvo. Reabra a tela para atualizar.');S(null);}}catch{E('Não foi possível salvar. Confira os dados e tente novamente.');notify('Não foi possível salvar.');}finally{guard.current=false;B(false);}}
 function submit(){if(!draft)return;try{const q=convert(draft);validateQuote(q);void mutate(()=>saveQuote(draft.id,q));}catch{E('Preencha cliente, título, responsável, validade e todos os itens. Use quantidades inteiras e valores positivos.');}}
 async function share(q:Quote){if(!visible||guard.current)return;guard.current=true;B(true);E('');try{await Share.share({message:quoteText(q)});}catch{E('Não foi possível abrir o compartilhamento.');}finally{guard.current=false;B(false);}}
 async function sharePdf(q:Quote){
 if(!visible||guard.current)return;
 guard.current=true;B(true);E('');
 try{await shareQuotePdf(q);}
 catch{E('Não foi possível gerar ou compartilhar o PDF. Tente novamente ou compartilhe em texto.');}
 finally{guard.current=false;B(false);}
 }
 const missing=draft?missingText([draft.client.trim()?'':'o cliente',draft.title.trim()?'':'o título',draft.author.trim()?'':'o responsável',
 Number.isInteger(Number(draft.validity))&&Number(draft.validity)>=1&&Number(draft.validity)<=365?'':'a validade em dias',
 draft.items.every(i=>i.description.trim()&&Number.isInteger(Number(i.quantity))&&Number(i.quantity)>0&&parseMoney(i.price)!==null)?'':'descrição, quantidade e valor de cada item'].filter(Boolean)):'';
 if(loading)return <ActivityIndicator color={colors.primary}/>;
 const quote=rows.find(q=>q.id===selected);
 const total=draft?quoteTotal(convert(draft).items):0;
 function updateItem(index:number,patch:Partial<Item>){if(draft)D({...draft,items:draft.items.map((i,j)=>j===index?{...i,...patch}:i)});}
 return <View style={s.panel}>
 {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
 {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}<Notice text={notice}/>
 {draft?<><Text style={s.title}>{draft.id===null?'Novo orçamento':'Editar orçamento'}</Text>
 {field('Cliente',draft.client,client=>D({...draft,client}),100)}
 {clients.length>0?<Text style={s.hint}>Ou escolha um cliente cadastrado:</Text>:null}
 {clients.map(c=><Pressable key={c.id} accessibilityRole="button" disabled={busy} onPress={()=>D({...draft,client:c.name})} style={s.choice}><Text style={s.label}>{c.name}</Text></Pressable>)}
 {field('Título do serviço ou obra',draft.title,title=>D({...draft,title}),100)}
 {field('Responsável',draft.author,author=>D({...draft,author}),100)}
 {field('Validade (dias)',draft.validity,validity=>D({...draft,validity}),3,true)}
 <Text style={s.title}>Itens do orçamento</Text>
 {draft.items.map((i,j)=><View key={j} style={s.item}><Text style={s.label}>Item {j+1}</Text><View style={s.row}>{(['service','material'] as const).map(k=><Pressable key={k} accessibilityRole="radio" accessibilityState={{checked:i.kind===k}} disabled={busy} onPress={()=>updateItem(j,{kind:k})} style={[s.choice,s.flex,i.kind===k&&s.selected]}><Text style={s.label}>{k==='service'?'Serviço':'Material'}</Text></Pressable>)}</View>
 {field('Descrição',i.description,description=>updateItem(j,{description}),150)}
 {field('Quantidade inteira',i.quantity,quantity=>updateItem(j,{quantity}),4,true)}
 {field('Valor unitário (R$)',i.price,price=>updateItem(j,{price}),10,true)}
 <Text style={s.hint}>Subtotal: {show((Number(i.quantity)||0)*(parseMoney(i.price)??0))}</Text>
 {draft.items.length>1?link('Remover item',()=>D({...draft,items:draft.items.filter((_,k)=>k!==j)})):null}</View>)}
 {link('Adicionar outro item',()=>D({...draft,items:[...draft.items,blank()]}),draft.items.length>=50)}
 <Text style={s.label}>Observações e condições de pagamento (opcional)</Text><TextInput accessibilityLabel="Observações" multiline maxLength={1000} editable={!busy} style={[s.input,{minHeight:90}]} value={draft.notes} onChangeText={notes=>D({...draft,notes})}/>
 <Text style={s.label}>Total do orçamento</Text><Text style={s.amount}>{Number.isFinite(total)?show(total):'—'}</Text>
 {missing?<Text style={s.hint}>{missing}</Text>:null}
 <PrimaryButton title={busy?'Salvando...':'Salvar rascunho'} disabled={busy||!!missing} onPress={submit}/>{link('Cancelar',()=>{D(null);E('');})}
 </>:quote?<>{link('‹ Todos os orçamentos',()=>{S(null);F(null);E('');N('');})}<Text style={s.title}>Orçamento #{String(quote.id).padStart(4,'0')}</Text><Text style={s.label}>{quote.title}</Text><Text style={s.hint}>{quote.client_name} · {labels[quote.status]} · {displayDate(quote.issued_on)}</Text><Text style={s.amount}>{show(quote.total_cents)}</Text>
 {quote.items.map((i,j)=><View key={j} style={s.item}><Text style={s.label}>{i.description}</Text><Text style={s.hint}>{i.kind==='service'?'Serviço':'Material'} · {i.quantity} × {show(i.unit_cents)}</Text><Text style={s.label}>{show(i.quantity*i.unit_cents)}</Text></View>)}
 <Text style={s.hint}>Validade: {quote.validity_days} dias</Text>{quote.notes?<Text style={s.hint}>{quote.notes}</Text>:null}
 <PrimaryButton title={busy?"Aguarde...":"Compartilhar PDF"} disabled={busy||!visible||Platform.OS==='web'} onPress={()=>{void sharePdf(quote);}}/>
 <PrimaryButton title="Compartilhar orçamento em texto" disabled={busy||!visible} onPress={()=>{void share(quote);}}/>
 <Text style={s.hint}>Escolha WhatsApp no menu do celular. Compartilhar não confirma envio nem aprovação.</Text>
 {quote.status==='draft'?link('Editar rascunho',()=>open(quote)):null}
 {quote.status==='draft'||quote.status==='sent'?<>{confirm?<><Text style={s.label}>Confirmar situação: {labels[confirm]}?</Text><PrimaryButton title="Confirmar" disabled={busy} onPress={()=>{void mutate(()=>setQuoteStatus(quote.id,confirm));}}/>{link('Voltar',()=>F(null))}</>:<>{quote.status==='draft'?link('Marcar como enviado',()=>F('sent')):null}{link('Marcar como aprovado',()=>F('accepted'))}{link('Marcar como recusado',()=>F('rejected'))}</>}</>:null}
 <Text style={s.hint}>Orçamentos não geram cobranças automáticas. Registre serviços contratados na aba Contas.</Text>
 </>:<>
 <PrimaryButton title="Criar orçamento" disabled={busy} onPress={()=>open()}/>
 <Text style={s.title}>Meus orçamentos</Text>{rows.length===0?<Text style={s.hint}>Nenhum orçamento criado.</Text>:null}
 {rows.map(q=><Pressable key={q.id} accessibilityRole="button" style={s.item} onPress={()=>{S(q.id);E('');N('');}}><Text style={s.label}>{q.title}</Text><Text style={s.hint}>{q.client_name} · {labels[q.status]}</Text><Text style={s.label}>{show(q.total_cents)} ›</Text></Pressable>)}
 {error?link('Atualizar lista',()=>{L(true);E('');T(v=>v+1);}):null}
 </>}
 </View>;
}
const s=StyleSheet.create({panel:{padding:20,gap:16,backgroundColor:colors.white,flexGrow:1},field:{gap:8},title:{fontSize:23,fontWeight:'700',color:colors.text},label:{fontSize:17,fontWeight:'600',color:colors.text},hint:{fontSize:16,lineHeight:24,color:colors.muted},error:{fontSize:16,color:'#9B2424'},amount:{fontSize:32,fontWeight:'700',color:colors.text},input:{minHeight:56,fontSize:18,color:colors.text,borderBottomWidth:1,borderColor:colors.muted,padding:10},choice:{minHeight:48,padding:12,borderRadius:12,backgroundColor:colors.surface,justifyContent:'center'},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:10,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line},row:{flexDirection:'row',gap:8},flex:{flex:1}});
