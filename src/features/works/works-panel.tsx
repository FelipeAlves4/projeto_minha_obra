import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, Platform } from 'react-native';
import { PrimaryButton, SecondaryButton } from '@/components/ui/primary-button';
import {matchesSearch} from '@/utils/form';
import {notify} from '@/services/notify';
import {useAndroidBack,confirmDiscard} from '@/services/back';
import {Notice} from '@/components/ui/notice';
import {missingText} from '@/utils/form';
import { colors } from '@/theme/minha-obra';
import { listClients, listWorks, saveClient, saveWork, changeWorkStatus } from '@/database/works';
import type { Client, Work } from '@/database/work-types';

type Form = { kind: 'client' | 'work'; id: number | null; name: string; detail: string; clientId: number | null };
const clientForm=():Form=>({kind:'client',id:null,name:'',detail:'',clientId:null});
const workForm=(clientId:number|null):Form=>({kind:'work',id:null,name:'',detail:'',clientId});
export function WorksPanel({ onChanged, onAccounts, initialNew=false }: { onChanged: () => void; onAccounts:(workId:number)=>void; initialNew?:boolean }) {
  const [clients,setClients]=useState<Client[]>([]);
  const [works,setWorks]=useState<Work[]>([]);
  const [section,setSection]=useState<'works'|'clients'>('works');
  const [form,setForm]=useState<Form|null>(null);
  const [search,setSearch]=useState('');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const guard=useRef(false);
  const [expanded,setExpanded]=useState<number|null>(null),[showDone,setShowDone]=useState(false);
  const interruptedWork=useRef<Form|null>(null);
  const [confirmWork,setConfirmWork]=useState<number|null>(null);
  const [loadFailed,setLoadFailed]=useState(false),[retry,setRetry]=useState(0);
  async function refresh() {
    const [c,w]=await Promise.all([listClients(),listWorks()]);
    setClients(c); setWorks(w);
  }
  useEffect(()=>{ let active=true;
    Promise.all([listClients(),listWorks()]).then(([c,w])=>{if(active){setClients(c);setWorks(w);if(initialNew)setForm(c.length?workForm(c.length===1?c[0].id:null):clientForm());}}).catch(()=>{if(active){setLoadFailed(true);setError('Não foi possível carregar os cadastros.');}}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[initialNew,retry]);
  function open(next:Form) {interruptedWork.current=null;setError('');setNotice('');setConfirmWork(null);setForm(next);}
  function addClientFromWork() { if(form?.kind==='work'){interruptedWork.current=form;setForm(clientForm());setError('');setNotice('');} }
  function cancelForm(){const previous=interruptedWork.current;interruptedWork.current=null;setForm(previous);setError('');setNotice('');}
  useAndroidBack(()=>{if(busy)return true;if(form){confirmDiscard(!!(form.name||form.detail),cancelForm);return true;}if(confirmWork!==null){setConfirmWork(null);return true;}return false;});
  async function submit() {
    if (!form || guard.current) return;
    guard.current=true;setBusy(true);setError('');
    try {
      let newClientId:number|null=null;
      if(form.kind==='client') {
        const id=await saveClient(form.id,form.name,form.detail);
        if(form.id===null&&section==='works')newClientId=id;
      } else { if(form.clientId===null) throw new Error('Escolha um cliente.'); await saveWork(form.id,form.clientId,form.name,form.detail); }
      setForm(null);setNotice(form.kind==='client'?'Cliente cadastrado.':'Obra salva.');notify(form.kind==='client'?'Cliente cadastrado.':'Obra salva.');onChanged();
      try {
        await refresh();
        if(newClientId!==null){setNotice('Cliente cadastrado. Agora informe a obra.');setForm({...interruptedWork.current??workForm(newClientId),clientId:newClientId});interruptedWork.current=null;}
      } catch {setError('Cadastro salvo, mas não foi possível atualizar a lista.');}
    } catch {setError('Não foi possível salvar. Confira os campos e tente novamente.');notify('Não foi possível salvar.');}
    finally {guard.current=false;setBusy(false);}
  }
  async function toggle(w:Work) {
    if(guard.current)return;
    guard.current=true;setBusy(true);setError('');
    try {await changeWorkStatus(w.id,w.status==='active'?'completed':'active');onChanged();setConfirmWork(null);setNotice(w.status==='active'?'Obra concluída.':'Obra reaberta.');notify(w.status==='active'?'Obra concluída.':'Obra reaberta.');await refresh();}
    catch {setError('Não foi possível atualizar a situação. Reabra a tela para conferir.');}
    finally {guard.current=false;setBusy(false);}
  }
  const missing=form?missingText(form.kind==='client'?(form.name.trim()?[]:['o nome do cliente']):[form.name.trim()?'':'o nome da obra',form.clientId===null?'o cliente':''].filter(Boolean)):'';
  if(loading)return <ActivityIndicator color={colors.primary}/>;
  if(loadFailed)return <View style={s.panel}><Text accessibilityRole="alert" style={s.error}>{error}</Text><PrimaryButton title="Tentar novamente" onPress={()=>{setLoading(true);setLoadFailed(false);setError('');setRetry(v=>v+1);}}/></View>;
  const query=search.trim();
  const filteredClients=clients.filter(c=>matchesSearch(c.name,query));
  const filteredWorks=works.filter(w=>matchesSearch(w.title+' '+w.client_name,query));
  const activeList=filteredWorks.filter(w=>w.status==='active'),doneList=filteredWorks.filter(w=>w.status!=='active');
  // Na busca, as concluídas aparecem sem precisar abrir a seção.
  const doneVisible=showDone||query!=='';
  const card=(w:Work)=>{
    const isOpen=expanded===w.id;
    return <View key={w.id} style={s.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={w.title} accessibilityState={{expanded:isOpen}} disabled={busy} style={s.cardHead} onPress={()=>{setExpanded(isOpen?null:w.id);setConfirmWork(null);}}>
        <View style={s.flex}><Text style={s.label}>{w.title}</Text><Text style={s.hint}>{w.client_name}</Text></View>
        <Text accessible={false} style={s.chevron}>{isOpen?'▾':'›'}</Text>
      </Pressable>
      {isOpen?<View style={s.cardBody}>{w.address?<Text style={s.hint}>{w.address}</Text>:null}<PrimaryButton title="Ver contas da obra" disabled={busy} onPress={()=>onAccounts(w.id)}/>{confirmWork===w.id?<><Text style={s.hint}>{w.status==='active'?'Concluir esta obra? Os registros e valores pendentes serão mantidos.':'Reabrir esta obra?'}</Text><PrimaryButton title="Confirmar" disabled={busy} onPress={()=>{void toggle(w);}}/><SecondaryButton title="Cancelar" disabled={busy} onPress={()=>setConfirmWork(null)}/></>:<View style={s.row}><View style={s.flex}><SecondaryButton title="Editar" disabled={busy} onPress={()=>open({kind:'work',id:w.id,name:w.title,detail:w.address,clientId:w.client_id})}/></View><View style={s.flex}><SecondaryButton title={w.status==='active'?'Concluir':'Reabrir'} disabled={busy} onPress={()=>setConfirmWork(w.id)}/></View></View>}</View>:null}
    </View>;
  };
  return <View style={s.panel}>
    {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
    {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
    <Notice text={notice}/>
    {form?<><Text style={s.title}>{form.kind==='client'?(form.id===null?'Cadastrar cliente':'Editar cliente'):(form.id===null?'Cadastrar obra':'Editar obra')}</Text>
      <Text style={s.label}>{form.kind==='client'?'Nome do cliente':'Nome da obra'}</Text>
      <TextInput accessibilityLabel={form.kind==='client'?'Nome do cliente':'Nome da obra'} style={s.input} value={form.name} maxLength={100} editable={!busy} onChangeText={name=>setForm({...form,name})} placeholder={form.kind==='client'?'Ex.: João Silva':'Ex.: Reforma da cozinha'} placeholderTextColor={colors.muted}/>
      {form.kind==='work'?<><Text style={s.label}>Cliente</Text>{clients.map(c=><Pressable key={c.id} disabled={busy} accessibilityRole="radio" accessibilityState={{checked:form.clientId===c.id}} onPress={()=>setForm({...form,clientId:c.id})} style={[s.choice,form.clientId===c.id&&s.selected]}><Text style={s.label}>{form.clientId===c.id?'✓  ':''}{c.name}</Text></Pressable>)}{form.id===null?<SecondaryButton title="+ Cadastrar novo cliente" disabled={busy} onPress={addClientFromWork}/>:null}</>:null}
      <Text style={s.label}>{form.kind==='client'?'Telefone (opcional)':'Endereço (opcional)'}</Text>
      <TextInput accessibilityLabel={form.kind==='client'?'Telefone':'Endereço'} style={s.input} value={form.detail} editable={!busy} maxLength={form.kind==='client'?40:250} keyboardType={form.kind==='client'?'phone-pad':'default'} onChangeText={detail=>setForm({...form,detail})} placeholderTextColor={colors.muted}/>
      {missing?<Text style={s.hint}>{missing}</Text>:null}
      <PrimaryButton title={busy?'Salvando...':'Salvar'} disabled={busy||!form.name.trim()||(form.kind==='work'&&form.clientId===null)} onPress={()=>{void submit();}}/>
      <SecondaryButton title="Cancelar" disabled={busy} onPress={cancelForm}/>
    </>:<>
      <View style={s.row}>{(['works','clients'] as const).map(k=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:section===k}} style={[s.choice,s.flex,section===k&&s.selected]} onPress={()=>{setSection(k);setSearch('');setNotice('');setConfirmWork(null);}}><Text style={s.label}>{k==='works'?'Obras':'Clientes'}</Text></Pressable>)}</View>
      <PrimaryButton title={section==='clients'?'Cadastrar cliente':clients.length===0?'Cadastrar cliente e obra':'Cadastrar obra'} disabled={busy} onPress={()=>open(section==='clients'||clients.length===0?clientForm():workForm(clients.length===1?clients[0].id:null))}/>
      {section==='works'&&clients.length===0?<Text style={s.hint}>Comece pelo nome do cliente; a obra vem logo depois.</Text>:null}
      <TextInput accessibilityLabel="Buscar cadastro" placeholder="Buscar por nome" placeholderTextColor={colors.muted} style={s.input} value={search} onChangeText={setSearch}/>
      {section==='clients'?filteredClients.map(c=><Pressable key={c.id} accessibilityRole="button" disabled={busy} style={s.item} onPress={()=>open({kind:'client',id:c.id,name:c.name,detail:c.phone,clientId:null})}><Text style={s.label}>{c.name}</Text><Text style={s.hint}>{c.phone||'Sem telefone'} · Editar</Text></Pressable>):<>
        {activeList.map(card)}
        {doneList.length>0?<><SecondaryButton expanded={doneVisible} title={'Obras concluídas ('+doneList.length+')'} onPress={()=>setShowDone(v=>!v)}/>{doneVisible?doneList.map(card):null}</>:null}
      </>}
      {(section==='clients'?filteredClients.length:filteredWorks.length)===0?<Text style={s.hint}>{query?'Nenhum cadastro encontrado.':'Nenhum cadastro ainda.'}</Text>:null}
    </>}
  </View>;
}
const s=StyleSheet.create({
  panel:{padding:20,gap:16,backgroundColor:colors.white,flexGrow:1}, title:{fontSize:26,fontWeight:'700',color:colors.text},label:{fontSize:16,fontWeight:'600',color:colors.text},hint:{fontSize:16,color:colors.muted,lineHeight:24},error:{fontSize:16,color:'#9B2424'},input:{minHeight:56,borderBottomWidth:1,borderColor:colors.muted,fontSize:18,color:colors.text,padding:10},row:{flexDirection:'row',gap:8},flex:{flex:1},card:{borderWidth:1,borderColor:colors.line,borderRadius:16},cardHead:{minHeight:64,padding:14,flexDirection:'row',alignItems:'center',gap:12},cardBody:{gap:8,padding:14,paddingTop:0},chevron:{fontSize:26,color:colors.accent},choice:{minHeight:48,borderRadius:12,backgroundColor:colors.surface,padding:12,justifyContent:'center'},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:8,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line}
});
