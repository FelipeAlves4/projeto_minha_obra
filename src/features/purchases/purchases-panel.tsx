import {useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {PrimaryButton,SecondaryButton} from '@/components/ui/primary-button';
import {DateField} from '@/components/ui/date-field';
import {notify} from '@/services/notify';
import {useAndroidBack,confirmDiscard} from '@/services/back';
import {Notice} from '@/components/ui/notice';
import {missingText} from '@/utils/form';
import {colors} from '@/theme/minha-obra';
import {listWorks} from '@/database/works';
import type {Work} from '@/database/work-types';
import {listPurchases,savePurchase,markReimbursed} from '@/database/purchases';
import {money,parseMoney,parseDate,displayDate,today,pending,type Purchase,type Payer} from '@/database/purchase-types';
type Form={id:number|null;workId:number|null;description:string;amount:string;date:string;payer:Payer};
function newPurchase(works:Work[], preferred?:number|null):Form {
 const active=works.filter(w=>w.status==='active');
 return {id:null,workId:preferred!=null&&active.some(w=>w.id===preferred)?preferred:active.length===1?active[0].id:null,description:'',amount:'',date:displayDate(today()),payer:'self'};
}
export function PurchasesPanel({accounts,onWorks,onChanged,visible,initialNew=false,initialWorkId}:{accounts:boolean;onWorks:()=>void;onChanged:()=>void;visible:boolean;initialNew?:boolean;initialWorkId?:number}) {
 const [works,W]=useState<Work[]>([]),[rows,R]=useState<Purchase[]>([]),[form,F]=useState<Form|null>(null);
 const [filter,S]=useState<number|null>(initialWorkId??null),[loading,L]=useState(true),[busy,B]=useState(false),[error,E]=useState(''),[notice,N]=useState('');
 const [confirm,C]=useState<Purchase|null>(null);
 const [showFilters,setShowFilters]=useState(false),[loadFailed,setLoadFailed]=useState(false),[retry,setRetry]=useState(0);
 const guard=useRef(false);
 const show=(n:number)=>visible?money(n):'••••';
 async function refresh(){const [w,r]=await Promise.all([listWorks(),listPurchases()]);W(w);R(r);}
 useEffect(()=>{let active=true;Promise.all([listWorks(),listPurchases()]).then(([w,r])=>{if(active){W(w);R(r);if(initialNew&&w.some(x=>x.status==='active'))F(newPurchase(w,initialWorkId));}}).catch(()=>{if(active){setLoadFailed(true);E('Não foi possível carregar as compras.');}}).finally(()=>{if(active)L(false);});return()=>{active=false;};},[initialNew,initialWorkId,retry]);
 useAndroidBack(()=>{if(busy)return true;if(form){confirmDiscard(!!(form.amount||form.description),()=>{F(null);E('');});return true;}if(confirm){C(null);return true;}if(showFilters){setShowFilters(false);return true;}return false;});
 const activeWorks=works.filter(w=>w.status==='active');
 function open(p?:Purchase){E('');N('');C(null);F(p?{id:p.id,workId:p.work_id,description:p.description,amount:(p.cents/100).toFixed(2).replace('.',','),date:displayDate(p.purchased_on),payer:p.payer}:newPurchase(works,filter));}
 async function mutate(action:()=>Promise<void>,message:string){
 if(guard.current)return;guard.current=true;B(true);E('');N('');
 try{await action();F(null);C(null);N(message);notify(message);onChanged();try{await refresh();}catch{E('Alteração salva. Reabra esta tela para atualizar a lista.');}}
 catch{E('Não foi possível salvar. Confira os dados e tente novamente.');notify('Não foi possível salvar.');}
 finally{guard.current=false;B(false);}
 }
 function submit(){if(!form)return;const cents=parseMoney(form.amount),date=parseDate(form.date);
 if(cents===null||date===null||form.workId===null||!form.description.trim()){E('Informe a obra, material, valor e uma data válida (até hoje).');return;}
 const p={workId:form.workId,description:form.description,cents,date,payer:form.payer};
 void mutate(()=>savePurchase(form.id,p),'Compra salva.');
 }
 const missing=form?missingText([parseMoney(form.amount)===null?'o valor':'',form.description.trim()?'':'o que comprou',form.workId===null?'a obra':'',parseDate(form.date)===null?'uma data válida':''].filter(Boolean)):'';
 if(loading)return <ActivityIndicator color={colors.primary}/>;
 if(loadFailed)return <View style={s.panel}><Text accessibilityRole="alert" style={s.error}>{error}</Text><PrimaryButton title="Tentar novamente" onPress={()=>{L(true);setLoadFailed(false);E('');setRetry(v=>v+1);}}/></View>;
 const selected=rows.filter(p=>filter===null||p.work_id===filter);
 return <View style={s.panel}>
 {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
 {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
 <Notice text={notice}/>
 {form?<><Text style={s.title}>{form.id===null?'Nova compra':'Editar compra'}</Text>
 <Text style={s.label}>Quanto gastou? (R$)</Text><TextInput accessibilityLabel="Valor em reais" keyboardType="decimal-pad" style={s.amount} value={form.amount} editable={!busy} maxLength={10} onChangeText={amount=>F({...form,amount})} placeholder="0,00" placeholderTextColor={colors.muted}/>
 <Text style={s.label}>O que comprou?</Text><TextInput accessibilityLabel="Material" style={s.input} value={form.description} maxLength={150} editable={!busy} onChangeText={description=>F({...form,description})} placeholder="Ex.: 3 sacos de cimento" placeholderTextColor={colors.muted}/>
 <Text style={s.label}>Para qual obra?</Text>{works.filter(w=>w.status==='active'||(form.id!==null&&w.id===rows.find(p=>p.id===form.id)?.work_id)).map(w=><Pressable key={w.id} disabled={busy} accessibilityRole="radio" accessibilityState={{checked:w.id===form.workId}} onPress={()=>F({...form,workId:w.id})} style={[s.choice,w.id===form.workId&&s.selected]}><Text style={s.label}>{w.id===form.workId?'✓ ':''}{w.title}</Text><Text style={s.hint}>{w.client_name}</Text></Pressable>)}
 <Text style={s.label}>Quem pagou?</Text>{(['self','client'] as const).map(p=><Pressable key={p} disabled={busy} accessibilityRole="radio" accessibilityState={{checked:form.payer===p}} style={[s.choice,form.payer===p&&s.selected]} onPress={()=>F({...form,payer:p})}><Text style={s.label}>{form.payer===p?'✓ ':''}{p==='self'?'Eu paguei — cliente me devolve':'Cliente já pagou'}</Text></Pressable>)}
 <DateField accessibilityLabel="Data da compra" value={form.date} disabled={busy} onChange={date=>F({...form,date})}/>
 {missing?<Text style={s.hint}>{missing}</Text>:null}
 <PrimaryButton title={busy?'Salvando...':'Salvar compra'} disabled={busy||form.workId===null||!form.description.trim()||parseMoney(form.amount)===null||parseDate(form.date)===null} onPress={submit}/>
 <SecondaryButton title="Cancelar" disabled={busy} onPress={()=>{F(null);E('');}}/>
 </>:<>
 <Text style={s.label}>Reembolsos a receber{filter!==null?' nesta obra':''}</Text><Text style={s.amount}>{show(pending(selected))}</Text>
 <Text style={s.hint}>Total de materiais: {show(selected.reduce((a,p)=>a+p.cents,0))}</Text>
 <PrimaryButton title="Anotar compra" disabled={busy||activeWorks.length===0} onPress={()=>open()}/>
 {activeWorks.length===0?<><Text style={s.hint}>Cadastre ou reabra uma obra para registrar compras.</Text><PrimaryButton title="Ver obras" onPress={onWorks}/></>:null}
 <SecondaryButton expanded={showFilters} title={(filter===null?'Todas as obras':works.find(w=>w.id===filter)?.title??'Obra selecionada')+' · '+(showFilters?'Fechar filtro':'Filtrar por obra')} onPress={()=>setShowFilters(v=>!v)}/>
 {showFilters?<><Pressable accessibilityRole="radio" accessibilityState={{checked:filter===null}} style={[s.choice,filter===null&&s.selected]} onPress={()=>{S(null);setShowFilters(false);}}><Text style={s.label}>Todas as obras</Text></Pressable>
 {works.map(w=><Pressable key={w.id} accessibilityRole="radio" accessibilityState={{checked:filter===w.id}} style={[s.choice,filter===w.id&&s.selected]} onPress={()=>{S(w.id);setShowFilters(false);}}><Text style={s.label}>{w.title}</Text></Pressable>)}</>:null}
 <Text style={s.title}>{accounts?'Histórico de reembolsos e compras':'Compras registradas'}</Text>
 {selected.length===0?<Text style={s.hint}>Nenhuma compra registrada.</Text>:null}
 {selected.map(p=><View key={p.id} style={s.item}><Text style={s.label}>{p.description}</Text><Text style={s.hint}>{p.work_title} · {p.client_name} · {displayDate(p.purchased_on)}</Text><Text style={s.value}>{show(p.cents)}</Text><Text style={s.hint}>{p.payer==='client'?'Pago pelo cliente':p.reimbursed?'Reembolso recebido':'Aguardando reembolso'}</Text>
 {!p.reimbursed?<SecondaryButton title="Editar compra" disabled={busy} onPress={()=>open(p)}/>:null}
 {p.payer==='self'?confirm?.id===p.id?<><Text style={s.label}>{p.reimbursed?'Voltar este valor para pendente?':'Confirmar recebimento integral?'}</Text><PrimaryButton title="Confirmar" disabled={busy} onPress={()=>{void mutate(()=>markReimbursed(p.id,!p.reimbursed),p.reimbursed?'Reembolso voltou a ficar pendente.':'Reembolso registrado.');}}/><SecondaryButton title="Cancelar" disabled={busy} onPress={()=>C(null)}/></>:<SecondaryButton title={p.reimbursed?'Desfazer recebimento':'Marcar como recebido'} disabled={busy} onPress={()=>C(p)}/>:null}
 </View>)}
 </>}
 </View>;
}
const s=StyleSheet.create({panel:{padding:20,gap:16,backgroundColor:colors.white,flexGrow:1},title:{fontSize:23,fontWeight:'700',color:colors.text},label:{fontSize:17,fontWeight:'600',color:colors.text},hint:{fontSize:16,lineHeight:23,color:colors.muted},error:{fontSize:16,color:'#9B2424'},amount:{fontSize:32,fontWeight:'700',color:colors.text,minHeight:48},value:{fontSize:23,fontWeight:'700',color:colors.primary},input:{fontSize:18,minHeight:56,borderBottomWidth:1,borderColor:colors.muted,color:colors.text,padding:10},choice:{minHeight:48,borderRadius:12,padding:12,backgroundColor:colors.surface,justifyContent:'center'},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:10,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line}});
