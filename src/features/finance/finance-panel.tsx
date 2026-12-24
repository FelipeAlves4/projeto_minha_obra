import {useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Platform,Pressable,Share,StyleSheet,Text,TextInput,View} from 'react-native';
import {PrimaryButton,SecondaryButton} from '@/components/ui/primary-button';
import {DateField} from '@/components/ui/date-field';
import {notify} from '@/services/notify';
import {useAndroidBack,confirmDiscard} from '@/services/back';
import {Notice} from '@/components/ui/notice';
import {missingText} from '@/utils/form';
import {colors} from '@/theme/minha-obra';
import {listWorks} from '@/database/works';
import type {Work} from '@/database/work-types';
import {listPurchases} from '@/database/purchases';
import {money,parseMoney,parseDate,displayDate,today,type Purchase} from '@/database/purchase-types';
import {listTeam} from '@/database/team';
import type {Shift} from '@/database/team-types';
import {listServiceEntries,addServiceEntry,voidServiceEntry} from '@/database/finance';
import {summarize,totalReceivable,settlementMessage,daysTotal,type ServiceEntry,type EntryKind} from '@/database/finance-types';
type Data={works:Work[];purchases:Purchase[];shifts:Shift[];entries:ServiceEntry[]};
type Form={kind:EntryKind;description:string;amount:string;date:string;byDay:boolean;days:string};
async function load():Promise<Data>{
 const [works,purchases,team,entries]=await Promise.all([listWorks(),listPurchases(),listTeam(),listServiceEntries()]);
 return {works,purchases,shifts:team.shifts,entries};
}
export function FinancePanel({visible,onChanged,onPurchases,onWorks,onTeam,initialWorkId}:{visible:boolean;onChanged:()=>void;onPurchases:(workId?:number)=>void;onWorks:()=>void;onTeam:()=>void;initialWorkId?:number}){
 const [data,D]=useState<Data|null>(null),[selected,S]=useState<number|null>(initialWorkId??null),[form,F]=useState<Form|null>(null);
 const [error,E]=useState(''),[notice,N]=useState(''),[busy,B]=useState(false),[loading,L]=useState(true),[retry,T]=useState(0);
 const [search,setSearch]=useState('');
 const [confirm,C]=useState<number|null>(null),[preview,P]=useState(false);
 const guard=useRef(false);
 useEffect(()=>{let active=true;load().then(d=>{if(active)D(d);}).catch(()=>{if(active)E('Não foi possível carregar as contas.');}).finally(()=>{if(active)L(false);});return()=>{active=false;};},[retry]);
 const show=(n:number)=>visible?money(n):'••••';
 const link=(label:string,action:()=>void,disabled=false)=><SecondaryButton title={label} disabled={busy||disabled} onPress={action}/>;
 useAndroidBack(()=>{if(busy)return true;
 if(form){confirmDiscard(!!(form.amount||form.days),()=>F(null));return true;}
 if(confirm!==null){C(null);return true;}if(preview){P(false);return true;}
 if(selected!==null&&selected!==initialWorkId){S(null);N('');E('');return true;}return false;});
 async function mutate(action:()=>Promise<void>,message:string){
 if(guard.current)return;guard.current=true;B(true);E('');N('');
 try{await action();F(null);C(null);P(false);N(message);notify(message);onChanged();try{D(await load());}catch{D(null);E('Registro salvo. Atualize a tela antes de continuar.');}}
 catch{E('Não foi possível salvar. Confira os campos e tente novamente.');notify('Não foi possível salvar.');}
 finally{guard.current=false;B(false);}
 }
 const formCents=form?(form.byDay?daysTotal(form.days,form.amount):parseMoney(form.amount)):null;
 const missing=form?missingText([form.description.trim()?'':'a descrição',form.byDay&&!/^\d{1,3}(?:[,.][05])?$/.test(form.days.trim())?'quantos dias':'',formCents===null?'o valor':'',parseDate(form.date)===null?'uma data válida':''].filter(Boolean)):'';
 if(loading)return <ActivityIndicator color={colors.primary}/>;
 if(!data)return <View style={s.panel}><Text accessibilityRole="alert" style={s.error}>{error||'Contas indisponíveis.'}</Text><PrimaryButton title="Tentar novamente" onPress={()=>{L(true);E('');T(v=>v+1);}}/></View>;
 const work=data.works.find(w=>w.id===selected);
 const summary=work?summarize(work.id,data.purchases,data.shifts,data.entries):null;
 const message=work?settlementMessage(work,data.purchases,data.shifts,data.entries):'';
 function open(kind:EntryKind){E('');N('');C(null);P(false);F({kind,description:kind==='receipt'?'Pagamento recebido':'Minha mão de obra',amount:'',date:displayDate(today()),byDay:false,days:''});}
  function submit(){if(!form||!work)return;const cents=formCents,date=parseDate(form.date);if(cents===null||!date||!form.description.trim())return;
 const detail=form.byDay?': '+form.days.trim()+(Number(form.days.replace(',','.'))>1?' dias':' dia')+' × '+money(parseMoney(form.amount)??0):'';
 const input={workId:work.id,description:(form.description.trim()+detail).slice(0,150),cents,date,kind:form.kind};void mutate(()=>addServiceEntry(input),'Registro salvo.');}
 async function share(){if(!visible||!message||guard.current)return;guard.current=true;B(true);E('');try{await Share.share({message});}catch{E('Não foi possível abrir o compartilhamento.');}finally{guard.current=false;B(false);}}
 return <View style={s.panel}>
 {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
 {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}<Notice text={notice}/>
 {work&&summary?form?<><Text style={s.title}>{form.kind==='charge'?'Minha mão de obra':'Registrar recebimento'}</Text><Text style={s.hint}>{work.title} · {work.client_name}</Text>
 <Text style={s.label}>Descrição</Text><TextInput accessibilityLabel="Descrição" style={s.input} value={form.description} maxLength={150} editable={!busy} onChangeText={description=>F({...form,description})} placeholder="Ex.: Instalação elétrica" placeholderTextColor={colors.muted}/>
 {form.kind==='charge'?<><Text style={s.label}>Como vai cobrar?</Text><View style={s.row}>{[false,true].map(byDay=><Pressable key={String(byDay)} accessibilityRole="radio" accessibilityState={{checked:form.byDay===byDay}} disabled={busy} onPress={()=>F({...form,byDay,amount:'',days:''})} style={[s.choice,s.flex,form.byDay===byDay&&s.selected]}><Text style={s.label}>{form.byDay===byDay?'✓ ':''}{byDay?'Por dia':'Valor fechado'}</Text></Pressable>)}</View></>:null}
 {form.byDay?<><Text style={s.label}>Quantos dias?</Text><TextInput accessibilityLabel="Quantos dias" keyboardType="decimal-pad" style={s.input} value={form.days} maxLength={5} editable={!busy} onChangeText={days=>F({...form,days})} placeholder="Ex.: 3 ou 2,5" placeholderTextColor={colors.muted}/></>:null}
 <Text style={s.label}>{form.byDay?'Quanto por dia? (R$)':'Valor (R$)'}</Text><TextInput accessibilityLabel="Valor em reais" keyboardType="decimal-pad" style={s.input} value={form.amount} maxLength={10} editable={!busy} onChangeText={amount=>F({...form,amount})} placeholder="0,00" placeholderTextColor={colors.muted}/>
 {form.byDay&&formCents!==null?<Text style={s.amount}>{show(formCents)}</Text>:null}
 <DateField value={form.date} disabled={busy} onChange={date=>F({...form,date})}/>
 <Text style={s.hint}>{form.kind==='charge'?'Coloque só a sua parte. Ajudantes (diárias) e materiais já entram na conta sozinhos.':'Dinheiro que o cliente já pagou pela mão de obra e diárias. Material se marca como recebido em Compras.'}</Text>
 {missing?<Text style={s.hint}>{missing}</Text>:null}
 <PrimaryButton title={busy?'Salvando...':'Salvar'} disabled={busy||!form.description.trim()||formCents===null||parseDate(form.date)===null} onPress={submit}/>{link('Cancelar',()=>F(null))}
 </>:<>
 {link('‹ Todas as obras',()=>{S(null);P(false);C(null);N('');E('');})}
 <Text style={s.title}>{work.title}</Text><Text style={s.hint}>{work.client_name} · Acerto acumulado</Text>
 <Text style={s.label}>Total a receber</Text><Text style={s.amount}>{show(summary.due)}</Text>
 <View style={s.item}>
 <Text style={s.label}>Materiais que você pagou: {show(summary.reimbursements)}</Text>
 <Text style={s.label}>Ajudantes (diárias): {show(summary.laborCost)}</Text>
 <Text style={s.label}>Minha mão de obra: {show(summary.charges)}</Text>
 {summary.receipts>0?<Text style={s.label}>Já recebido: − {show(summary.receipts)}</Text>:null}
 {summary.credit>0?<Text style={s.hint}>Crédito do cliente: {show(summary.credit)} (não abatido dos materiais).</Text>:null}
 <Text style={s.hint}>Total de materiais da obra: {show(summary.materials)} · Reembolsos recebidos: {show(summary.reimbursed)}</Text>
 </View>
 <PrimaryButton title="Adicionar minha mão de obra" disabled={busy} onPress={()=>open('charge')}/>
 <PrimaryButton title="Registrar recebimento" disabled={busy} onPress={()=>open('receipt')}/>
 {link('Ver compras e reembolsos',()=>onPurchases(work.id))}
 {link('Ver equipe e diárias',onTeam)}
 <Text style={s.title}>Compartilhar acerto</Text>
 {!visible?<Text style={s.hint}>Mostre os valores no cabeçalho para visualizar e compartilhar.</Text>:null}
 <PrimaryButton title={preview?'Ocultar mensagem':'Conferir mensagem'} disabled={!visible||busy} onPress={()=>P(v=>!v)}/>
 {preview&&visible?<><Text selectable style={s.message}>{message}</Text><PrimaryButton title="Compartilhar mensagem" disabled={busy} onPress={()=>{void share();}}/><Text style={s.hint}>Escolha WhatsApp na lista de aplicativos e confira o destinatário antes de enviar.</Text></>:null}
 <Text style={s.title}>Mão de obra e recebimentos</Text>
 {data.entries.filter(e=>e.work_id===work.id).length===0?<Text style={s.hint}>Nada registrado ainda.</Text>:null}
 {data.entries.filter(e=>e.work_id===work.id).map(e=><View key={e.id} style={s.item}><Text style={s.label}>{e.description}</Text><Text style={s.hint}>{displayDate(e.entry_on)} · {e.kind==='charge'?'Mão de obra':'Recebimento'}{e.voided?' · Cancelado':''}</Text><Text style={s.label}>{show(e.cents)}</Text>
 {!e.voided?(confirm===e.id?<><Text style={s.hint}>Cancelar este registro? O histórico ficará salvo e o saldo será recalculado. Isso não devolve dinheiro.</Text><PrimaryButton title="Confirmar cancelamento" disabled={busy} onPress={()=>{void mutate(()=>voidServiceEntry(e.id),'Registro cancelado.');}}/>{link('Voltar',()=>C(null))}</>:link('Cancelar lançamento incorreto',()=>C(e.id))):null}</View>)}
 </>:<>
 <Text style={s.label}>Total a receber dos clientes</Text><Text style={s.amount}>{show(totalReceivable(data.works,data.purchases,data.shifts,data.entries))}</Text>
 <Text style={s.hint}>Materiais que você pagou + mão de obra + diárias, menos o que já recebeu. Crédito de uma obra não abate outra.</Text>
 {link('Compras e reembolsos',()=>onPurchases())}{link('Pagamentos da equipe',onTeam)}
 <Text style={s.title}>Acertar por obra</Text>
 {data.works.length===0?<><Text style={s.hint}>Cadastre uma obra primeiro.</Text><PrimaryButton title="Ver obras" onPress={onWorks}/></>:null}
 {data.works.length>4?<TextInput accessibilityLabel="Buscar obra para acerto" placeholder="Buscar obra ou cliente" placeholderTextColor={colors.muted} style={s.input} value={search} onChangeText={setSearch}/>:null}
 {data.works.filter(w=>(w.title+' '+w.client_name).toLowerCase().includes(search.trim().toLowerCase())).map(w=><Pressable key={w.id} accessibilityRole="button" style={s.item} onPress={()=>{S(w.id);E('');N('');P(false);}}><Text style={s.label}>{w.title}</Text><Text style={s.hint}>{w.client_name} · {w.status==='active'?'Em andamento':'Concluída'}</Text><Text style={s.label}>A receber: {show(summarize(w.id,data.purchases,data.shifts,data.entries).due)} ›</Text></Pressable>)}
 {data.works.length>0&&!data.works.some(w=>(w.title+' '+w.client_name).toLowerCase().includes(search.trim().toLowerCase()))?<Text style={s.hint}>Nenhuma obra encontrada.</Text>:null}
 </>}
 </View>;
}
const s=StyleSheet.create({panel:{padding:20,gap:16,backgroundColor:colors.white,flexGrow:1},title:{fontSize:23,fontWeight:'700',color:colors.text},label:{fontSize:17,fontWeight:'600',color:colors.text},hint:{fontSize:16,lineHeight:24,color:colors.muted},error:{fontSize:16,color:'#9B2424'},amount:{fontSize:32,fontWeight:'700',color:colors.text},input:{minHeight:56,fontSize:18,color:colors.text,borderBottomWidth:1,borderColor:colors.muted,padding:10},choice:{minHeight:48,padding:12,borderRadius:12,backgroundColor:colors.surface,justifyContent:'center'},row:{flexDirection:'row',gap:8},flex:{flex:1},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:10,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line},message:{fontSize:16,lineHeight:24,color:colors.text,backgroundColor:colors.soft,padding:16,borderRadius:12}});
