import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, Platform } from 'react-native';
import { PrimaryButton } from '@/components/ui/primary-button';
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
  async function submit() {
    if (!form || guard.current) return;
    guard.current=true;setBusy(true);setError('');
    try {
      let newClientId:number|null=null;
      if(form.kind==='client') {
        const id=await saveClient(form.id,form.name,form.detail);
        if(form.id===null&&section==='works')newClientId=id;
      } else { if(form.clientId===null) throw new Error('Escolha um cliente.'); await saveWork(form.id,form.clientId,form.name,form.detail); }
      setForm(null);setNotice(form.kind==='client'?'Cliente cadastrado.':'Obra salva.');onChanged();
      try {
        await refresh();
        if(newClientId!==null){setNotice('Cliente cadastrado. Agora informe a obra.');setForm({...interruptedWork.current??workForm(newClientId),clientId:newClientId});interruptedWork.current=null;}
      } catch {setError('Cadastro salvo, mas não foi possível atualizar a lista.');}
    } catch {setError('Não foi possível salvar. Confira os campos e tente novamente.');}
    finally {guard.current=false;setBusy(false);}
  }
  async function toggle(w:Work) {
    if(guard.current)return;
    guard.current=true;setBusy(true);setError('');
    try {await changeWorkStatus(w.id,w.status==='active'?'completed':'active');onChanged();setConfirmWork(null);setNotice(w.status==='active'?'Obra concluída.':'Obra reaberta.');await refresh();}
    catch {setError('Não foi possível atualizar a situação. Reabra a tela para conferir.');}
    finally {guard.current=false;setBusy(false);}
  }
  if(loading)return <ActivityIndicator color={colors.primary}/>;
  if(loadFailed)return <View style={s.panel}><Text accessibilityRole="alert" style={s.error}>{error}</Text><PrimaryButton title="Tentar novamente" onPress={()=>{setLoading(true);setLoadFailed(false);setError('');setRetry(v=>v+1);}}/></View>;
  const query=search.trim().toLowerCase();
  const filteredClients=clients.filter(c=>c.name.toLowerCase().includes(query));
  const filteredWorks=works.filter(w=>(w.title+' '+w.client_name).toLowerCase().includes(query));
  return <View style={s.panel}>
    {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
    {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
    {notice?<Text accessibilityRole="alert" style={s.hint}>{notice}</Text>:null}
    {form?<><Text style={s.title}>{form.kind==='client'?(form.id===null?'Cadastrar cliente':'Editar cliente'):(form.id===null?'Cadastrar obra':'Editar obra')}</Text>
      <Text style={s.label}>{form.kind==='client'?'Nome do cliente':'Nome da obra'}</Text>
      <TextInput accessibilityLabel={form.kind==='client'?'Nome do cliente':'Nome da obra'} style={s.input} value={form.name} maxLength={100} editable={!busy} onChangeText={name=>setForm({...form,name})} placeholder={form.kind==='client'?'Ex.: João Silva':'Ex.: Reforma da cozinha'} placeholderTextColor={colors.muted}/>
      {form.kind==='work'?<><Text style={s.label}>Cliente</Text>{clients.map(c=><Pressable key={c.id} disabled={busy} accessibilityRole="radio" accessibilityState={{checked:form.clientId===c.id}} onPress={()=>setForm({...form,clientId:c.id})} style={[s.choice,form.clientId===c.id&&s.selected]}><Text style={s.label}>{form.clientId===c.id?'✓  ':''}{c.name}</Text></Pressable>)}{form.id===null?<Pressable accessibilityRole="button" disabled={busy} onPress={addClientFromWork} style={s.choice}><Text style={s.label}>+ Cadastrar novo cliente</Text></Pressable>:null}</>:null}
      <Text style={s.label}>{form.kind==='client'?'Telefone (opcional)':'Endereço (opcional)'}</Text>
      <TextInput accessibilityLabel={form.kind==='client'?'Telefone':'Endereço'} style={s.input} value={form.detail} editable={!busy} maxLength={form.kind==='client'?40:250} keyboardType={form.kind==='client'?'phone-pad':'default'} onChangeText={detail=>setForm({...form,detail})} placeholderTextColor={colors.muted}/>
      <PrimaryButton title={busy?'Salvando...':'Salvar'} disabled={busy||!form.name.trim()||(form.kind==='work'&&form.clientId===null)} onPress={()=>{void submit();}}/>
      <Pressable accessibilityRole="button" disabled={busy} onPress={cancelForm} style={s.choice}><Text style={s.label}>Cancelar</Text></Pressable>
    </>:<>
      <View style={s.row}>{(['works','clients'] as const).map(k=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:section===k}} style={[s.choice,s.flex,section===k&&s.selected]} onPress={()=>{setSection(k);setSearch('');setNotice('');setConfirmWork(null);}}><Text style={s.label}>{k==='works'?'Obras':'Clientes'}</Text></Pressable>)}</View>
      <PrimaryButton title={section==='clients'?'Cadastrar cliente':clients.length===0?'Cadastrar cliente e obra':'Cadastrar obra'} disabled={busy} onPress={()=>open(section==='clients'||clients.length===0?clientForm():workForm(clients.length===1?clients[0].id:null))}/>
      {section==='works'&&clients.length===0?<Text style={s.hint}>Comece pelo nome do cliente; a obra vem logo depois.</Text>:null}
      <TextInput accessibilityLabel="Buscar cadastro" placeholder="Buscar por nome" placeholderTextColor={colors.muted} style={s.input} value={search} onChangeText={setSearch}/>
      {section==='clients'?filteredClients.map(c=><Pressable key={c.id} accessibilityRole="button" disabled={busy} style={s.item} onPress={()=>open({kind:'client',id:c.id,name:c.name,detail:c.phone,clientId:null})}><Text style={s.label}>{c.name}</Text><Text style={s.hint}>{c.phone||'Sem telefone'} · Editar</Text></Pressable>):filteredWorks.map(w=><View key={w.id} style={s.item}><Text style={s.label}>{w.title}</Text><Text style={s.hint}>{w.client_name} · {w.status==='active'?'Em andamento':'Concluída'}</Text>{w.address?<Text style={s.hint}>{w.address}</Text>:null}<PrimaryButton title="Ver contas da obra" disabled={busy} onPress={()=>onAccounts(w.id)}/>{confirmWork===w.id?<><Text style={s.hint}>{w.status==='active'?'Concluir esta obra? Os registros e valores pendentes serão mantidos.':'Reabrir esta obra?'}</Text><PrimaryButton title="Confirmar" disabled={busy} onPress={()=>{void toggle(w);}}/><Pressable accessibilityRole="button" disabled={busy} style={s.choice} onPress={()=>setConfirmWork(null)}><Text style={s.label}>Cancelar</Text></Pressable></>:<View style={s.row}><Pressable accessibilityRole="button" disabled={busy} style={[s.choice,s.flex]} onPress={()=>open({kind:'work',id:w.id,name:w.title,detail:w.address,clientId:w.client_id})}><Text style={s.label}>Editar</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} style={[s.choice,s.flex]} onPress={()=>setConfirmWork(w.id)}><Text style={s.label}>{w.status==='active'?'Concluir':'Reabrir'}</Text></Pressable></View>}</View>)}
      {(section==='clients'?filteredClients.length:filteredWorks.length)===0?<Text style={s.hint}>{query?'Nenhum cadastro encontrado.':'Nenhum cadastro ainda.'}</Text>:null}
    </>}
  </View>;
}
const s=StyleSheet.create({
  panel:{padding:20,gap:16,backgroundColor:colors.white,flexGrow:1}, title:{fontSize:26,fontWeight:'700',color:colors.text},label:{fontSize:16,fontWeight:'600',color:colors.text},hint:{fontSize:16,color:colors.muted,lineHeight:24},error:{fontSize:16,color:'#9B2424'},input:{minHeight:56,borderBottomWidth:1,borderColor:colors.muted,fontSize:18,color:colors.text,padding:10},row:{flexDirection:'row',gap:8},flex:{flex:1},choice:{minHeight:48,borderRadius:12,backgroundColor:colors.surface,padding:12,justifyContent:'center'},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:8,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line}
});
