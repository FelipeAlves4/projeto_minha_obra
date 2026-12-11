import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, Platform } from 'react-native';
import { PrimaryButton } from '@/components/ui/primary-button';
import { colors } from '@/theme/minha-obra';
import { listClients, listWorks, saveClient, saveWork, changeWorkStatus } from '@/database/works';
import type { Client, Work } from '@/database/work-types';

type Form = { kind: 'client' | 'work'; id: number | null; name: string; detail: string; clientId: number | null };
export function WorksPanel({ onChanged }: { onChanged: () => void }) {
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
  async function refresh() {
    const [c,w]=await Promise.all([listClients(),listWorks()]);
    setClients(c); setWorks(w);
  }
  useEffect(()=>{ let active=true;
    Promise.all([listClients(),listWorks()]).then(([c,w])=>{if(active){setClients(c);setWorks(w);}}).catch(()=>{if(active)setError('Não foi possível carregar os cadastros.');}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);
  function open(next:Form) {setError('');setNotice('');setForm(next);}
  async function submit() {
    if (!form || guard.current) return;
    guard.current=true;setBusy(true);setError('');
    try {
      if(form.kind==='client') await saveClient(form.id,form.name,form.detail);
      else { if(form.clientId===null) throw new Error('Escolha um cliente.'); await saveWork(form.id,form.clientId,form.name,form.detail); }
      setForm(null);setNotice('Cadastro salvo.');onChanged();
      try {await refresh();} catch {setError('Cadastro salvo, mas não foi possível atualizar a lista.');}
    } catch {setError('Não foi possível salvar. Confira os campos e tente novamente.');}
    finally {guard.current=false;setBusy(false);}
  }
  async function toggle(w:Work) {
    if(guard.current)return;
    guard.current=true;setBusy(true);setError('');
    try {await changeWorkStatus(w.id,w.status==='active'?'completed':'active');onChanged();await refresh();}
    catch {setError('Não foi possível atualizar a situação. Reabra a tela para conferir.');}
    finally {guard.current=false;setBusy(false);}
  }
  if(loading)return <ActivityIndicator color={colors.primary}/>;
  return <View style={s.panel}>
    {Platform.OS==='web'?<Text style={s.hint}>Prévia web: dados temporários.</Text>:null}
    {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
    {notice?<Text accessibilityRole="alert" style={s.hint}>{notice}</Text>:null}
    {form?<><Text style={s.title}>{form.id===null?'Novo cadastro':'Editar cadastro'}</Text>
      <Text style={s.label}>{form.kind==='client'?'Nome do cliente':'Nome da obra'}</Text>
      <TextInput accessibilityLabel={form.kind==='client'?'Nome do cliente':'Nome da obra'} style={s.input} value={form.name} maxLength={100} editable={!busy} onChangeText={name=>setForm({...form,name})} placeholder={form.kind==='client'?'Ex.: João Silva':'Ex.: Reforma da cozinha'} placeholderTextColor={colors.muted}/>
      {form.kind==='work'?<><Text style={s.label}>Cliente</Text>{clients.map(c=><Pressable key={c.id} disabled={busy} accessibilityRole="radio" accessibilityState={{checked:form.clientId===c.id}} onPress={()=>setForm({...form,clientId:c.id})} style={[s.choice,form.clientId===c.id&&s.selected]}><Text style={s.label}>{form.clientId===c.id?'✓  ':''}{c.name}</Text></Pressable>)}</>:null}
      <Text style={s.label}>{form.kind==='client'?'Telefone (opcional)':'Endereço (opcional)'}</Text>
      <TextInput accessibilityLabel={form.kind==='client'?'Telefone':'Endereço'} style={s.input} value={form.detail} editable={!busy} maxLength={form.kind==='client'?40:250} keyboardType={form.kind==='client'?'phone-pad':'default'} onChangeText={detail=>setForm({...form,detail})} placeholderTextColor={colors.muted}/>
      <PrimaryButton title={busy?'Salvando...':'Salvar'} disabled={busy||!form.name.trim()||(form.kind==='work'&&form.clientId===null)} onPress={()=>{void submit();}}/>
      <Pressable accessibilityRole="button" disabled={busy} onPress={()=>{setForm(null);setError('');}} style={s.choice}><Text style={s.label}>Cancelar</Text></Pressable>
    </>:<>
      <View style={s.row}>{(['works','clients'] as const).map(k=><Pressable key={k} accessibilityRole="tab" accessibilityState={{selected:section===k}} style={[s.choice,s.flex,section===k&&s.selected]} onPress={()=>{setSection(k);setSearch('');setNotice('');}}><Text style={s.label}>{k==='works'?'Obras':'Clientes'}</Text></Pressable>)}</View>
      <PrimaryButton title={section==='clients'||clients.length===0?'Cadastrar cliente':'Cadastrar obra'} disabled={busy} onPress={()=>open({kind:section==='clients'||clients.length===0?'client':'work',id:null,name:'',detail:'',clientId:clients.length===1?clients[0].id:null})}/>
      {section==='works'&&clients.length===0?<Text style={s.hint}>Cadastre um cliente antes de criar sua primeira obra.</Text>:null}
      <TextInput accessibilityLabel="Buscar cadastro" placeholder="Buscar por nome" placeholderTextColor={colors.muted} style={s.input} value={search} onChangeText={setSearch}/>
      {section==='clients'?clients.filter(c=>c.name.toLowerCase().includes(search.trim().toLowerCase())).map(c=><Pressable key={c.id} accessibilityRole="button" disabled={busy} style={s.item} onPress={()=>open({kind:'client',id:c.id,name:c.name,detail:c.phone,clientId:null})}><Text style={s.label}>{c.name}</Text><Text style={s.hint}>{c.phone||'Sem telefone'} · Editar</Text></Pressable>):works.filter(w=>(w.title+' '+w.client_name).toLowerCase().includes(search.trim().toLowerCase())).map(w=><View key={w.id} style={s.item}><Text style={s.label}>{w.title}</Text><Text style={s.hint}>{w.client_name} · {w.status==='active'?'Em andamento':'Concluída'}</Text>{w.address?<Text style={s.hint}>{w.address}</Text>:null}<View style={s.row}><Pressable accessibilityRole="button" disabled={busy} style={[s.choice,s.flex]} onPress={()=>open({kind:'work',id:w.id,name:w.title,detail:w.address,clientId:w.client_id})}><Text style={s.label}>Editar</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} style={[s.choice,s.flex]} onPress={()=>{void toggle(w);}}><Text style={s.label}>{w.status==='active'?'Concluir':'Reabrir'}</Text></Pressable></View></View>)}
      {(section==='clients'?clients.length:works.length)===0?<Text style={s.hint}>Nenhum cadastro ainda.</Text>:null}
    </>}
  </View>;
}
const s=StyleSheet.create({
  panel:{padding:24,gap:16}, title:{fontSize:26,fontWeight:'700',color:colors.text},label:{fontSize:16,fontWeight:'600',color:colors.text},hint:{fontSize:16,color:colors.muted,lineHeight:24},error:{fontSize:16,color:'#9B2424'},input:{minHeight:56,borderBottomWidth:1,borderColor:colors.muted,fontSize:18,color:colors.text,padding:10},row:{flexDirection:'row',gap:8},flex:{flex:1},choice:{minHeight:48,borderRadius:12,backgroundColor:colors.surface,padding:12,justifyContent:'center'},selected:{backgroundColor:colors.soft,borderWidth:1,borderColor:colors.primary},item:{gap:8,paddingVertical:16,borderBottomWidth:1,borderColor:colors.line}
});
