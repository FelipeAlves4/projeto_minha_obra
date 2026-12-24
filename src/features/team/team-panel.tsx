import {useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {PrimaryButton,SecondaryButton} from '@/components/ui/primary-button';
import {WorkPicker} from '@/components/ui/work-picker';
import {DateField} from '@/components/ui/date-field';
import {notify} from '@/services/notify';
import {useAndroidBack,confirmDiscard} from '@/services/back';
import {Notice} from '@/components/ui/notice';
import {missingText} from '@/utils/form';
import {colors} from '@/theme/minha-obra';
import {listWorks} from '@/database/works';
import type {Work} from '@/database/work-types';
import {listTeam,saveWorker,setWorkerActive,saveShift,correctShift,removeShift,addPayment,removePayment} from '@/database/team';
import {balance,totalDue,shiftValue,weekStart,type Worker,type Shift,type Payment} from '@/database/team-types';
import {money,parseMoney,parseDate,displayDate,today} from '@/database/purchase-types';
type Form={kind:'worker'|'shift'|'payment';id:number|null;worker:number|null;work:number|null;name:string;amount:string;date:string;units:1|2;paymentKind:Payment['kind']};
const empty=(kind:Form['kind'],worker:number|null=null):Form=>({kind,id:null,worker,work:null,name:'',amount:'',date:displayDate(today()),units:2,paymentKind:'payment'});
function newShift(workers:Worker[],works:Work[]):Form {
 const active=workers.filter(w=>w.active), available=works.filter(w=>w.status==='active');
 return {...empty('shift',active.length===1?active[0].id:null),work:available.length===1?available[0].id:null};
}
export function TeamPanel({daily,visible,onChanged,onWorks,initialNew=false}:{daily:boolean;visible:boolean;onChanged:()=>void;onWorks:()=>void;initialNew?:boolean}){
 const [data,D]=useState<{workers:Worker[];shifts:Shift[];payments:Payment[]}>({workers:[],shifts:[],payments:[]});
 const [works,W]=useState<Work[]>([]),[form,F]=useState<Form|null>(null),[selected,S]=useState<number|null>(null);
 const [loading,L]=useState(true),[busy,B]=useState(false),[error,E]=useState(''),[notice,N]=useState('');
 const [confirm,C]=useState<{label:string;action:()=>Promise<void>}|null>(null);
 const guard=useRef(false);
 const [loadFailed,setLoadFailed]=useState(false),[retry,setRetry]=useState(0);
 const show=(n:number)=>visible?money(n):'••••';
 useAndroidBack(()=>{if(busy)return true;if(confirm){C(null);return true;}if(form){confirmDiscard(!!(form.name||form.amount),()=>{F(null);E('');});return true;}if(selected!==null){S(null);return true;}return false;});
 async function refresh(){const [d,w]=await Promise.all([listTeam(),listWorks()]);D(d);W(w);}
 useEffect(()=>{let active=true;Promise.all([listTeam(),listWorks()]).then(([d,w])=>{if(active){D(d);W(w);if(initialNew&&daily&&d.workers.some(x=>x.active)&&w.some(x=>x.status==='active'))F(newShift(d.workers,w));}}).catch(()=>{if(active){setLoadFailed(true);E('Não foi possível carregar a equipe.');}}).finally(()=>{if(active)L(false);});return()=>{active=false;};},[daily,initialNew,retry]);
 function open(f:Form){E('');N('');C(null);F(f);}
 async function mutate(action:()=>Promise<void>,message='Registro salvo.'){
 if(guard.current)return;guard.current=true;B(true);E('');N('');
 try{await action();F(null);C(null);N(message);notify(message);onChanged();try{await refresh();}catch{E('Alteração salva. Reabra a tela para atualizar.');}}
 catch{E('Não foi possível salvar. Confira os campos. Uma pessoa pode trabalhar no máximo uma diária por dia, inclusive entre obras.');notify('Não foi possível salvar. Cada pessoa faz no máximo uma diária por dia.');}
 finally{guard.current=false;B(false);}
 }
 function submit(){if(!form)return;const f=form,cents=parseMoney(f.amount),day=parseDate(f.date);
 if(f.kind==='worker'){if(!f.name.trim()||cents===null)return;void mutate(()=>saveWorker(f.id,f.name,cents));}
 else if(f.kind==='shift'){if(f.worker===null||f.work===null||!day)return;const worker=f.worker,work=f.work;void mutate(()=>saveShift(worker,work,day,f.units));}
 else {if(f.worker===null||!day||cents===null)return;const worker=f.worker;void mutate(()=>addPayment(worker,day,cents,f.paymentKind));}
 }
 const active=data.workers.filter(w=>w.active),activeWorks=works.filter(w=>w.status==='active');
 const choose=(label:string,checked:boolean,action:()=>void,key?:string|number)=><Pressable key={key} accessibilityRole="radio" accessibilityState={{checked}} disabled={busy} style={[s.choice,checked&&s.selected]} onPress={action}><Text style={s.label}>{checked?'✓ ':''}{label}</Text></Pressable>;
 const link=(label:string,action:()=>void)=><SecondaryButton title={label} disabled={busy} onPress={action}/>;
 const missing=form?missingText((form.kind==='worker'
 ?[form.name.trim()?'':'o nome',parseMoney(form.amount)===null?'o valor da diária':'']
 :[form.worker===null?'o trabalhador':'',form.kind==='shift'&&form.work===null?'a obra':'',form.kind==='payment'&&parseMoney(form.amount)===null?'o valor':'',parseDate(form.date)===null?'uma data válida':'']).filter(Boolean)):'';
 const start=weekStart(today()),worker= data.workers.find(w=>w.id===selected);
 if(loading)return <ActivityIndicator color={colors.primary}/>;
 if(loadFailed)return <View style={s.panel}><Text accessibilityRole="alert" style={s.error}>{error}</Text><PrimaryButton title="Tentar novamente" onPress={()=>{L(true);setLoadFailed(false);E('');setRetry(v=>v+1);}}/></View>;
 return <View style={s.panel}>
 {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
 {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
 <Notice text={notice}/>
 {confirm?<View style={s.item}><Text style={s.label}>{confirm.label}</Text><PrimaryButton title="Confirmar" disabled={busy} onPress={()=>{void mutate(confirm.action,'Alteração registrada.');}}/>{link('Cancelar',()=>C(null))}</View>:form?<><Text style={s.title}>{form.kind==='worker'?(form.id===null?'Novo trabalhador':'Editar trabalhador'):form.kind==='shift'?'Anotar diária':'Registrar pagamento'}</Text>
 {form.kind==='worker'?<><Text style={s.label}>Nome</Text><TextInput accessibilityLabel="Nome do trabalhador" value={form.name} editable={!busy} maxLength={100} onChangeText={name=>F({...form,name})} style={s.input} placeholder="Ex.: Carlos" placeholderTextColor={colors.muted}/></>:<><Text style={s.label}>Trabalhador</Text>{(form.kind==='shift'?active:data.workers).map(w=>choose(w.name,form.worker===w.id,()=>F({...form,worker:w.id}),w.id))}
 <DateField value={form.date} disabled={busy} onChange={date=>F({...form,date})}/></>}
 {form.kind==='shift'?<><Text style={s.label}>Obra</Text><WorkPicker works={activeWorks} value={form.work} disabled={busy} onChange={work=>F({...form,work})}/>
 <Text style={s.label}>Quanto trabalhou?</Text>{choose('Diária inteira',form.units===2,()=>F({...form,units:2}))}{choose('Meia diária',form.units===1,()=>F({...form,units:1}))}
 {form.worker!==null?<Text style={s.amount}>{show(form.units===2?(active.find(w=>w.id===form.worker)?.rate_cents??0):Math.ceil((active.find(w=>w.id===form.worker)?.rate_cents??0)/2))}</Text>:null}
 </>:<><Text style={s.label}>{form.kind==='worker'?'Valor da diária (R$)':'Valor pago (R$)'}</Text><TextInput accessibilityLabel="Valor em reais" keyboardType="decimal-pad" style={s.input} maxLength={10} value={form.amount} editable={!busy} onChangeText={amount=>F({...form,amount})} placeholder="0,00" placeholderTextColor={colors.muted}/>
 {form.kind==='payment'?<>{choose('Pagamento',form.paymentKind==='payment',()=>F({...form,paymentKind:'payment'}))}{choose('Adiantamento / vale',form.paymentKind==='advance',()=>F({...form,paymentKind:'advance'}))}<Text style={s.hint}>Registre somente valores que já foram entregues ao trabalhador.</Text></>:<Text style={s.hint}>Alterar a diária não muda os dias já registrados.</Text>}</>}
 {missing?<Text style={s.hint}>{missing}</Text>:null}
 <PrimaryButton title={busy?'Salvando...':'Salvar'} disabled={busy||(form.kind==='worker'?(!form.name.trim()||parseMoney(form.amount)===null):form.worker===null||parseDate(form.date)===null||(form.kind==='shift'?form.work===null:parseMoney(form.amount)===null))} onPress={submit}/>{link('Cancelar',()=>{F(null);E('');})}
 </>:worker?<><Text style={s.title}>{worker.name}</Text><Text style={s.hint}>Diária atual: {show(worker.rate_cents)}</Text>
 <Text style={s.label}>Saldo acumulado</Text><Text style={s.amount}>{show(Math.abs(balance(worker.id,data.shifts,data.payments)))}</Text><Text style={s.hint}>{balance(worker.id,data.shifts,data.payments)<0?'Crédito de adiantamento': 'A pagar'}</Text>
 <Text style={s.label}>Nesta semana (desde {displayDate(start)})</Text><Text style={s.hint}>Diárias: {show(data.shifts.filter(x=>x.worker_id===worker.id&&x.worked_on>=start).reduce((a,x)=>a+shiftValue(x),0))} · Pagamentos: {show(data.payments.filter(x=>x.worker_id===worker.id&&x.paid_on>=start).reduce((a,x)=>a+x.cents,0))}</Text>
 <PrimaryButton title="Registrar pagamento ou vale" onPress={()=>open(empty('payment',worker.id))} disabled={busy}/>
 {link('Editar trabalhador',()=>open({...empty('worker'),id:worker.id,name:worker.name,amount:(worker.rate_cents/100).toFixed(2).replace('.',',')}))}
 {link(worker.active?'Arquivar trabalhador':'Reativar trabalhador',()=>C({label:worker.active?'Arquivar sem apagar histórico?':'Reativar trabalhador?',action:()=>setWorkerActive(worker.id,!worker.active)}))}
 <Text style={s.title}>Diárias registradas</Text>
 {data.shifts.filter(x=>x.worker_id===worker.id).map(x=><View key={x.id} style={s.item}><Text style={s.label}>{displayDate(x.worked_on)} · {x.work_title}</Text><Text style={s.hint}>{x.units===2?'Inteira':'Meia'} · {show(shiftValue(x))}</Text>{link(x.units===2?'Corrigir para meia diária':'Corrigir para inteira',()=>C({label:'Corrigir esta diária? O saldo será recalculado.',action:()=>correctShift(x.id,x.units===2?1:2)}))}{link('Remover lançamento incorreto',()=>C({label:'Remover definitivamente esta diária? Confira os pagamentos já feitos.',action:()=>removeShift(x.id)}))}</View>)}
 <Text style={s.title}>Pagamentos e vales</Text>{data.payments.filter(x=>x.worker_id===worker.id).map(x=><View key={x.id} style={s.item}><Text style={s.label}>{displayDate(x.paid_on)} · {x.kind==='advance'?'Vale':'Pagamento'}</Text><Text style={s.hint}>{show(x.cents)}</Text>{link('Remover lançamento incorreto',()=>C({label:'Remover definitivamente este pagamento do controle? Isso não desfaz a entrega de dinheiro.',action:()=>removePayment(x.id)}))}</View>)}
 {link('Voltar à equipe',()=>S(null))}
 </>:<>
 <Text style={s.label}>Total a pagar à equipe</Text><Text style={s.amount}>{show(totalDue(data.workers,data.shifts,data.payments))}</Text>
 <PrimaryButton title={daily&&active.length?'Anotar diária':'Cadastrar trabalhador'} disabled={busy||(daily&&active.length>0&&!activeWorks.length)} onPress={()=>open(daily&&active.length?newShift(data.workers,works):empty('worker'))}/>
 {daily?(active.length?link('Cadastrar trabalhador',()=>open(empty('worker'))):<Text style={s.hint}>Cadastre um trabalhador para começar a anotar diárias.</Text>):link('Anotar diária',()=>{if(!active.length||!activeWorks.length){E('Cadastre um trabalhador e uma obra ativa primeiro.');return;}open(newShift(data.workers,works));})}
 {!activeWorks.length?<>{link('Ver obras',onWorks)}<Text style={s.hint}>É necessário ter uma obra em andamento para registrar diárias.</Text></>:null}
 <Text style={s.title}>Minha equipe</Text>{data.workers.length===0?<Text style={s.hint}>Nenhum trabalhador cadastrado.</Text>:null}
 {data.workers.map(w=><Pressable key={w.id} accessibilityRole="button" style={s.item} onPress={()=>{S(w.id);E('');N('');}}><Text style={s.label}>{w.name}{w.active?'':' · Arquivado'}</Text><Text style={s.hint}>Diária: {show(w.rate_cents)}</Text><Text style={s.label}>{balance(w.id,data.shifts,data.payments)<0?'Adiantado: ':'A pagar: '}{show(Math.abs(balance(w.id,data.shifts,data.payments)))}</Text><Text style={s.hint}>Ver histórico e pagamentos ›</Text></Pressable>)}
 </>}
 </View>;
}
const s=StyleSheet.create({panel:{padding:20,gap:16,backgroundColor:colors.white,flexGrow:1},title:{fontSize:23,fontWeight:'700',color:colors.text},label:{fontSize:17,fontWeight:'600',color:colors.text},hint:{fontSize:16,lineHeight:23,color:colors.muted},error:{fontSize:16,color:'#9B2424'},amount:{fontSize:32,fontWeight:'700',color:colors.text},input:{minHeight:56,fontSize:18,color:colors.text,borderBottomWidth:1,borderColor:colors.muted,padding:10},choice:{minHeight:48,padding:12,borderRadius:12,backgroundColor:colors.surface,justifyContent:'center'},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:10,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line}});
