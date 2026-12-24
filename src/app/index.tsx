import { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SFSymbol, type AndroidSymbol } from 'expo-symbols';
import { BrandLogo } from '@/components/ui/brand-logo';
import { ActivityIndicator, AppState, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { loadProfile, saveProfile, setProtection } from '@/database/profile';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SecondaryButton } from '@/components/ui/primary-button';
import { authenticateDevice } from '@/services/device-auth';
import { WorksPanel } from '@/features/works/works-panel';
import { listWorks } from '@/database/works';
import type { Work } from '@/database/work-types';
import { PurchasesPanel } from '@/features/purchases/purchases-panel';
import { listPurchases } from '@/database/purchases';
import { money, type Purchase } from '@/database/purchase-types';
import { TeamPanel } from '@/features/team/team-panel';
import { listTeam } from '@/database/team';
import { totalDue } from '@/database/team-types';
import { FinancePanel } from '@/features/finance/finance-panel';
import { listServiceEntries } from '@/database/finance';
import { totalReceivable } from '@/database/finance-types';
import { QuotesPanel } from '@/features/quotes/quotes-panel';
import { exportBackup, pickBackup, importBackup } from '@/services/backup';
import { countBackup, type Backup } from '@/database/backup-types';
import { useAndroidBack } from '@/services/back';
import { loadLastBackup, markBackup, loadPostponed, postponeReminder } from '@/services/backup-reminder';
import { backupReminder } from '@/services/backup-reminder-core';
import { displayDate, today } from '@/database/purchase-types';
import { colors } from '@/theme/minha-obra';
import { useAppUpdates } from '@/features/updates/use-app-updates';
import { UpdatesCard } from '@/features/updates/updates-card';

type Page = 'Início' | 'Obras' | 'Equipe' | 'Contas' | 'Compra' | 'Diária' | 'Orçamento' | 'Configurações';
type IconName = { ios:SFSymbol; android:AndroidSymbol; web:AndroidSymbol };
const actions: { label: string; icon: IconName; page: Page }[] = [
  { label: 'Anotar compra', icon:{ios:'cart',android:'shopping_cart',web:'shopping_cart'}, page:'Compra' },
  { label: 'Anotar diária', icon:{ios:'calendar.badge.checkmark',android:'event_available',web:'event_available'}, page:'Diária' },
  { label: 'Orçamento', icon:{ios:'doc.text',android:'description',web:'description'}, page:'Orçamento' },
  { label: 'Acertar contas', icon:{ios:'wallet.pass',android:'account_balance_wallet',web:'account_balance_wallet'}, page:'Contas' },
];
const tabIcons: Partial<Record<Page, IconName>> = {
  'Início':{ios:'house',android:'home',web:'home'},
  Obras:{ios:'hammer',android:'construction',web:'construction'},
  Equipe:{ios:'person.2',android:'group',web:'group'},
  Contas:{ios:'wallet.pass',android:'account_balance_wallet',web:'account_balance_wallet'},
};
const tabs: Page[] = ['Início', 'Obras', 'Equipe', 'Contas'];
type Entry = { page: Page; create?: boolean; workId?: number };
const pageTitles: Partial<Record<Page, string>> = {
  Compra: 'Compras', Diária: 'Diárias', Orçamento: 'Orçamentos', Configurações: 'Ajustes',
};

export default function HomeScreen() {
  const [step, setStep] = useState(-1);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [name, setName] = useState('');
  const [entry, setEntry] = useState<Entry>({ page: 'Início' });
  const page = entry.page;
  const [visible, setVisible] = useState(true);
  const [works, setWorks] = useState<Work[]>([]);
  const [purchases,setPurchases]=useState<Purchase[]|null>(null);
  const [receivable,setReceivable]=useState<number|null>(null);
  const [teamDue,setTeamDue]=useState<number|null>(null);
  const [worksError, setWorksError] = useState(false);
  const [teamError, setTeamError] = useState(false);
  const [worksRevision, setWorksRevision] = useState(0);
  const [protectedApp, setProtectedApp] = useState(false);
  const [locked, setLocked] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const authRef = useRef(false);
  const backupRef = useRef(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [pendingBackup, setPendingBackup] = useState<Backup | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [postponed, setPostponed] = useState<string | null>(null);
  const [askBackupSaved, setAskBackupSaved] = useState(false);
  useEffect(() => {
    let active = true;
    void loadLastBackup().then(date => { if (active) setLastBackup(date); });
    void loadPostponed().then(date => { if (active) setPostponed(date); });
    return () => { active = false; };
  }, []);
  const {phase: updatePhase, controller: updates} = useAppUpdates(step === 2 && !locked);
  const [dismissedUpdate, setDismissedUpdate] = useState(false);
  const updateRestarting = updatePhase === 'restarting';
  const updateBlocked = backupBusy || authBusy || !!pendingBackup || updateRestarting;
  useEffect(() => {
    if (!protectedApp) return;
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active' && !authRef.current) setLocked(true);
    });
    return () => subscription.remove();
  }, [protectedApp]);
  useEffect(() => {
    let active = true;
    loadProfile().then(profile => {
      if (!active) return;
      setName(profile?.name ?? '');
      setProtectedApp(profile?.protected === 1);
      setLocked(profile?.protected === 1);
      setStep(profile ? 2 : 0);
    }).catch(() => {
      if (active) setError('Não foi possível abrir seus dados. Nenhum dado foi apagado.');
    });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (step !== 2 || locked || page !== 'Início') return;
    let active = true;
    // Begin the asynchronous refresh after this effect; ignore obsolete requests.
    void Promise.resolve().then(() => {
      if (!active) return;
      setPurchases(null);
      setTeamDue(null);
      setTeamError(false);
      setReceivable(null);
      setWorksError(false);
      listTeam().then(d=>{if(active)setTeamDue(totalDue(d.workers,d.shifts,d.payments));}).catch(()=>{if(active){setTeamDue(null);setTeamError(true);}});
      Promise.all([listWorks(),listPurchases(),listServiceEntries(),listTeam()]).then(([w,p,e,team])=>{
        if(active){setWorks(w);setPurchases(p);setReceivable(totalReceivable(w,p,team.shifts,e));}
      }).catch(()=>{if(active){setWorksError(true);setPurchases(null);setReceivable(null);}});
    });
    return () => { active = false; };
  }, [step, locked, page, worksRevision]);

  function goTo(next: Page, options: Omit<Entry, 'page'> = {}) {
    if (backupRef.current || updates.getSnapshot() === 'restarting' || (next === page && !options.create && options.workId === undefined)) return;
    setPendingBackup(null);
    setAskBackupSaved(false);
    setEntry({ page: next, ...options });
  }
  useAndroidBack(() => {
    if (updateRestarting || backupRef.current) return true;
    if (step === 1) { setError(''); setStep(0); return true; }
    if (step === 2 && !locked && page !== 'Início') { goTo('Início'); return true; }
    return false;
  });
  const activeWorks = works.filter(w => w.status === 'active');

  async function authenticate(mode: 'unlock' | 'enable' | 'disable') {
    if (authRef.current || updates.getSnapshot() === 'restarting') return;
    authRef.current = true;
    setAuthBusy(true);
    setAuthMessage('');
    try {
      const result = await authenticateDevice();
      if (!result.ok) {
        setAuthMessage(result.message);
        return;
      }
      if (mode !== 'unlock') {
        await setProtection(mode === 'enable');
        setProtectedApp(mode === 'enable');
      }
      setLocked(mode !== 'disable' && AppState.currentState === 'background');
    } catch {
      setAuthMessage('Não foi possível concluir a operação. Tente novamente.');
    } finally {
      authRef.current = false;
      setAuthBusy(false);
    }
  }

  async function handleBackup(action: 'export' | 'pick' | 'restore') {
    if (backupRef.current || locked || updates.getSnapshot() === 'restarting' || Platform.OS === 'web') return;
    if (action === 'restore' && !pendingBackup) return;
    backupRef.current = true;
    setBackupBusy(true);
    setBackupMessage('');
    try {
      if (action === 'export') {
        await exportBackup();
        setAskBackupSaved(true);
      } else if (action === 'pick') {
        setPendingBackup(null);
        const file = await pickBackup();
        setPendingBackup(file);
      } else if (pendingBackup) {
        await importBackup(pendingBackup);
        setPendingBackup(null);
        setWorksRevision(v => v + 1);
        setBackupMessage('Dados restaurados. Confira suas obras, equipe e contas.');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setBackupMessage(
        message.startsWith('Já existem registros') || message.includes('Arquivo') || message.includes('Backup muito grande')
          ? message
          : 'Não foi possível concluir. Nenhum registro existente foi substituído.'
      );
    } finally {
      backupRef.current = false;
      setBackupBusy(false);
    }
  }

  async function confirmBackupSaved() {
    setAskBackupSaved(false);
    try {
      await markBackup(today());
      setLastBackup(today());
      setBackupMessage('Ótimo. A data da cópia foi anotada.');
    } catch {
      setBackupMessage('A cópia continua guardada, mas não foi possível anotar a data.');
    }
  }

  function handleUpdate() {
    if (locked || authRef.current || backupRef.current || pendingBackup || (page !== 'Início' && page !== 'Configurações')) return;
    const phase = updates.getSnapshot();
    if (phase === 'available' || phase === 'download-error') {
      setDismissedUpdate(false);
      void updates.download();
    } else if (phase === 'ready' || phase === 'restart-error') {
      void updates.restart();
    } else {
      void updates.check();
    }
  }

  async function finishSetup() {
    const clean = name.trim();
    if (!clean || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError('');
    try {
      await saveProfile(clean);
      setName(clean);
      setStep(2);
    } catch {
      setError('Não foi possível salvar seu nome. Tente novamente.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (step === -1) return <SafeAreaView style={styles.safe}>
    <View style={styles.setup}>
      <Text style={styles.heading}>MinhaObra</Text>
      {error ? <>
        <Text accessibilityRole="alert" style={styles.body}>{error}</Text>
        <PrimaryButton title="Tentar novamente" onPress={() => { setError(''); setAttempt(v => v + 1); }} />
      </> : <>
        <ActivityIndicator color={colors.primary} size="large" />
        <Text style={styles.body}>Carregando seus dados...</Text>
      </>}
    </View>
  </SafeAreaView>;
  if (step === 0) return <SafeAreaView style={styles.welcome}>
    <StatusBar style="dark" />
    <View style={styles.hero}>
      <BrandLogo />
      <Text style={styles.tagline}>Seu trabalho, suas contas.</Text>
    </View>
    <PrimaryButton title="Começar" onPress={() => setStep(1)} />
  </SafeAreaView>;
  if (step === 1) return <SafeAreaView style={styles.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.setup}>
      <Pressable accessibilityRole="button" disabled={saving} onPress={() => { setError(''); setStep(0); }} style={styles.touch}><Text style={styles.link}>Voltar</Text></Pressable>
      <Text style={styles.heading}>Como podemos te chamar?</Text>
      <Text style={styles.body}>Vamos deixar o aplicativo do seu jeito.</Text>
      <Text style={styles.label}>Seu nome</Text>
      <TextInput accessibilityLabel="Seu nome" autoCapitalize="words" maxLength={60} editable={!saving} value={name} onChangeText={setName} placeholder="Digite seu nome" placeholderTextColor={colors.muted} style={styles.input} />
      <PrimaryButton title={saving ? 'Salvando...' : 'Continuar'} disabled={saving || !name.trim()} onPress={() => { void finishSetup(); }} />
      {error ? <Text accessibilityRole="alert" style={styles.body}>{error}</Text> : null}
      <Text style={styles.note}>{Platform.OS === 'web' ? 'Prévia web: dados apenas nesta sessão.' : 'Seu nome será salvo neste celular, sem precisar de internet.'}</Text>
    </ScrollView>
  </SafeAreaView>;
  if (locked) return <SafeAreaView style={styles.welcome}>
    <StatusBar style="dark" />
    <View style={styles.hero}>
      <BrandLogo />
      <Text style={styles.tagline}>Desbloqueie para acessar suas contas.</Text>
      {authMessage ? <Text accessibilityRole="alert" style={styles.tagline}>{authMessage}</Text> : null}
    </View>
    <PrimaryButton title={authBusy ? 'Aguardando...' : 'Desbloquear'} disabled={authBusy} onPress={() => { void authenticate('unlock'); }} />
  </SafeAreaView>;
  const reminder = purchases !== null && !worksError ? backupReminder(lastBackup, today(), works.length > 0, postponed) : null;
  return <SafeAreaView style={styles.safe}>
    <ScrollView key={page + ':' + (entry.workId ?? '') + ':' + (entry.create ? 'new' : '')} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <View style={[styles.header, page !== 'Início' && styles.compactHeader]}>
        <View style={styles.headerRow}>
          {page === 'Início'
            ? <View style={styles.brandRow}><BrandLogo compact /></View>
            : <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao início" disabled={backupBusy || updateRestarting} onPress={() => goTo('Início')} style={styles.headerBack}><Text style={styles.headerAction}>‹ Início</Text></Pressable>}
          <View style={styles.headerTools}>
            <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar valores' : 'Mostrar valores'} onPress={() => setVisible(v => !v)} style={styles.headerControl}><Text style={styles.headerAction}>{visible ? 'Ocultar' : 'Mostrar'}</Text></Pressable>
            {page !== 'Configurações' ? <Pressable accessibilityRole="button" disabled={backupBusy || updateRestarting} onPress={() => goTo('Configurações')} style={styles.headerControl}><Text style={styles.headerAction}>Ajustes</Text></Pressable> : null}
          </View>
        </View>
        <Text style={styles.greeting}>{page === 'Início' ? 'Olá, ' + name.trim() + '!' : pageTitles[page] ?? page}</Text>
      </View>
      {page === 'Início' ? <View style={styles.home}>
        {(!dismissedUpdate || updatePhase === 'restarting') ? <UpdatesCard phase={updatePhase} compact disabled={updateBlocked} onAction={handleUpdate} onLater={()=>setDismissedUpdate(true)} /> : null}
        <View style={styles.balanceCard}>
          <Pressable accessibilityRole="button" accessibilityLabel="Ver contas a receber dos clientes" onPress={() => goTo('Contas')} style={styles.balanceRow}>
            <View style={styles.balanceText}>
              <Text style={styles.label}>A receber dos clientes</Text>
              <Text style={styles.money}>{!visible ? '••••••' : receivable === null ? '—' : money(receivable)}</Text>
              <Text style={styles.note}>{worksError ? 'Não foi possível carregar' : receivable === null ? 'Carregando...' : 'Materiais, mão de obra e diárias'}</Text>
            </View>
            <Text accessible={false} style={styles.chevron}>›</Text>
          </Pressable>
          <View style={styles.cardRule} />
          <Pressable accessibilityRole="button" accessibilityLabel="Ver pagamentos pendentes da equipe" onPress={() => goTo('Equipe')} style={styles.balanceRow}>
            <View style={styles.balanceText}>
              <Text style={styles.label}>A pagar à equipe</Text>
              <Text style={styles.secondaryMoney}>{!visible ? '••••••' : teamDue === null ? '—' : money(teamDue)}</Text>
              {teamDue === null ? <Text style={styles.note}>{teamError ? 'Não foi possível carregar' : 'Carregando...'}</Text> : null}
            </View>
            <Text accessible={false} style={styles.chevron}>›</Text>
          </Pressable>
          {worksError || teamError ? <Pressable accessibilityRole="button" style={styles.touch} onPress={() => setWorksRevision(v => v + 1)}><Text style={styles.link}>Atualizar valores</Text></Pressable> : null}
        </View>
        {reminder ? <View style={styles.backupPreview}>
          <Text style={styles.label}>{reminder}</Text>
          <Text style={styles.body}>Se o celular quebrar ou sumir, só a cópia recupera suas contas.</Text>
          <SecondaryButton title="Guardar cópia agora" onPress={() => goTo('Configurações')} />
          <SecondaryButton title="Lembrar depois" onPress={() => { setPostponed(today()); void postponeReminder(today()).catch(() => undefined); }} />
        </View> : null}
        <Text style={styles.section}>O que vamos fazer hoje?</Text>
        <View style={styles.actionGrid}>{actions.map(a => <Pressable key={a.page} accessibilityRole="button" accessibilityLabel={a.page === 'Orçamento' ? 'Novo orçamento' : a.label} onPress={() => goTo(a.page, { create: a.page !== 'Contas' })} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <View style={styles.circle}><SymbolView name={a.icon} size={26} tintColor={colors.accent} /></View>
          <Text style={styles.actionLabel}>{a.page === 'Orçamento' ? 'Novo orçamento' : a.label}</Text>
          <Text accessible={false} style={styles.actionArrow}>›</Text>
        </Pressable>)}</View>
        <Pressable accessibilityRole="button" accessibilityLabel="Ver meus orçamentos" onPress={() => goTo('Orçamento')} style={styles.historyLink}><Text style={styles.link}>Ver meus orçamentos</Text><Text accessible={false} style={styles.chevron}>›</Text></Pressable>
        <View style={styles.listCard}>
          <View style={styles.sectionRow}><Text style={[styles.section, styles.flex]}>Minhas obras</Text><Pressable accessibilityRole="button" onPress={() => goTo('Obras')} style={styles.touch}><Text style={styles.link}>Ver todas</Text></Pressable></View>
          {worksError ? <Text style={styles.body}>Não foi possível carregar as obras.</Text> : purchases === null ? <ActivityIndicator color={colors.primary} /> : activeWorks.length === 0 ? <><Text style={styles.body}>Nenhuma obra em andamento.</Text><PrimaryButton title="Cadastrar obra" onPress={() => goTo('Obras', {create:true})} /></> : activeWorks.slice(0,3).map(w => <Pressable key={w.id} accessibilityRole="button" accessibilityLabel={'Ver contas da obra ' + w.title} onPress={() => goTo('Contas', {workId:w.id})} style={styles.listRow}>
            <View style={styles.flex}><Text style={styles.label}>{w.title}</Text><Text style={styles.body}>{w.client_name}</Text></View><Text accessible={false} style={styles.chevron}>›</Text>
          </Pressable>)}
        </View>
        <View style={styles.listCard}>
          <View style={styles.sectionRow}><Text style={[styles.section,styles.flex]}>Últimas compras</Text><Pressable accessibilityRole="button" onPress={() => goTo('Compra')} style={styles.touch}><Text style={styles.link}>Ver todas</Text></Pressable></View>
          {purchases === null ? <Text style={styles.body}>{worksError?'Compras indisponíveis.':'Carregando compras...'}</Text> : purchases.length === 0 ? <Text style={styles.body}>Nenhuma compra registrada.</Text> : purchases.slice(0,3).map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={'Ver compras da obra ' + p.work_title} onPress={() => goTo('Compra',{workId:p.work_id})} style={styles.listRow}>
            <View style={styles.flex}><Text style={styles.label}>{p.description}</Text><Text style={styles.body}>{p.work_title}</Text><Text style={styles.note}>{visible ? money(p.cents) : '••••'} · {p.payer==='client'?'Pago pelo cliente':p.reimbursed?'Reembolsado':'A receber'}</Text></View><Text accessible={false} style={styles.chevron}>›</Text>
          </Pressable>)}
        </View>
      </View> : page === 'Orçamento' ? <QuotesPanel author={name.trim()} visible={visible} initialNew={entry.create} /> : page === 'Contas' ? <FinancePanel visible={visible} initialWorkId={entry.workId} onChanged={()=>setWorksRevision(v=>v+1)} onPurchases={(workId)=>goTo('Compra',{workId})} onWorks={()=>goTo('Obras')} onTeam={()=>goTo('Equipe')} /> : page === 'Compra' ? <PurchasesPanel key={page} accounts={false} visible={visible} initialNew={entry.create} initialWorkId={entry.workId} onWorks={()=>goTo('Obras')} onChanged={()=>setWorksRevision(v=>v+1)} /> : (page === 'Equipe' || page === 'Diária') ? <TeamPanel key={page} daily={page==='Diária'} initialNew={entry.create} visible={visible} onChanged={()=>setWorksRevision(v=>v+1)} onWorks={()=>goTo('Obras')} /> : page === 'Obras' ? <WorksPanel initialNew={entry.create} onAccounts={(workId)=>goTo('Contas',{workId})} onChanged={()=>setWorksRevision(v=>v+1)} /> : page === 'Configurações' ? <View style={styles.content}>
        <Text style={styles.section}>Atualizações</Text>
        <UpdatesCard phase={updatePhase} disabled={updateBlocked} onAction={handleUpdate} />
        <View style={styles.rule} />
        <Text style={styles.section}>Proteção do aplicativo</Text>
        <Text style={styles.body}>{protectedApp ? 'Proteção ativada.' : 'Proteção desativada.'} Use a digital ou a credencial do celular, quando disponível.</Text>
        <PrimaryButton title={authBusy ? 'Aguardando...' : protectedApp ? 'Desativar proteção' : 'Ativar proteção'} disabled={authBusy || backupBusy || updateRestarting || Platform.OS === 'web'} onPress={() => { void authenticate(protectedApp ? 'disable' : 'enable'); }} />
        {authMessage ? <Text accessibilityRole="alert" style={styles.body}>{authMessage}</Text> : null}
        {protectedApp ? <PrimaryButton title="Bloquear agora" disabled={authBusy || backupBusy || updateRestarting} onPress={() => { setAuthMessage(''); setLocked(true); }} /> : null}
        <View style={styles.rule} />
        <Text style={styles.section}>Cópia de segurança</Text>
        <Text style={styles.body}>Guarde suas obras, compras, diárias, pagamentos e orçamentos em um arquivo. Você não precisa pagar por um servidor.</Text>
        <Text style={styles.note}>O arquivo contém dados privados sem senha. Guarde no seu Drive pessoal ou em outro local seguro, fora do aplicativo.</Text>
        <PrimaryButton title={backupBusy ? 'Aguarde...' : 'Guardar cópia dos dados'} disabled={backupBusy || authBusy || updateRestarting || Platform.OS === 'web' || !!pendingBackup} onPress={() => { void handleBackup('export'); }} />
        {askBackupSaved ? <View style={styles.backupPreview}>
          <Text style={styles.label}>A cópia foi guardada fora do aplicativo?</Text>
          <PrimaryButton title="Sim, guardei" onPress={() => { void confirmBackupSaved(); }} />
          <SecondaryButton title="Ainda não" onPress={() => setAskBackupSaved(false)} />
        </View> : null}
        {lastBackup ? <Text style={styles.note}>Última cópia confirmada: {displayDate(lastBackup)}</Text> : null}
        <Text style={styles.body}>Trocou de celular? Recupere a cópia antes de cadastrar novos registros. Seu nome e a proteção do celular são configurados separadamente.</Text>
        {!pendingBackup ? <PrimaryButton title="Recuperar uma cópia" disabled={backupBusy || authBusy || updateRestarting || Platform.OS === 'web'} onPress={() => { void handleBackup('pick'); }} /> : <View style={styles.backupPreview}>
          <Text style={styles.label}>Cópia identificada</Text>
          <Text style={styles.body}>{new Date(pendingBackup.createdAt).toLocaleString('pt-BR')}</Text>
          <Text style={styles.body}>{pendingBackup.tables.clients.length} clientes · {pendingBackup.tables.works.length} obras · {countBackup(pendingBackup)} registros no total.</Text>
          <Text style={styles.note}>Só será restaurada se não houver registros neste celular. Nada será apagado.</Text>
          <PrimaryButton title="Confirmar recuperação" disabled={backupBusy || updateRestarting} onPress={() => { void handleBackup('restore'); }} />
          <Pressable accessibilityRole="button" disabled={backupBusy || updateRestarting} onPress={() => { setPendingBackup(null); setBackupMessage(''); }} style={styles.touch}><Text style={styles.link}>Cancelar</Text></Pressable>
        </View>}
        {backupMessage ? <Text accessibilityRole="alert" style={styles.body}>{backupMessage}</Text> : null}
        {Platform.OS === 'web' ? <Text style={styles.note}>Disponível no aplicativo do celular.</Text> : null}
      </View> : null}
    </ScrollView>
    <View style={styles.tabs}>{tabs.map(t => <Pressable key={t} accessibilityRole="tab" accessibilityLabel={t} accessibilityState={{ selected: page === t }} disabled={backupBusy || updateRestarting} onPress={() => goTo(t)} style={[styles.tab, page === t && styles.selected]}>
      {tabIcons[t] ? <SymbolView name={tabIcons[t]} size={22} tintColor={page===t?colors.accent:colors.muted} /> : null}
      <Text style={[styles.tabLabel, page === t && styles.activeLabel]}>{t}</Text>
    </Pressable>)}</View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  welcome: { flex: 1, backgroundColor: colors.surface, padding: 24 },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  tagline: { color: colors.muted, fontSize: 17, textAlign: 'center' },
  setup: { padding: 24, gap: 20 }, heading: { fontSize: 28, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 24, color: colors.muted }, label: { fontSize: 17, fontWeight: '600', color: colors.text },
  input: { borderBottomWidth: 1, borderColor: colors.muted, minHeight: 56, fontSize: 20, color: colors.text, paddingVertical: 12 },
  note: { fontSize: 14, lineHeight: 21, color: colors.muted }, link: { color: colors.accent, fontSize: 17, fontWeight: '600' },
  scroll: { flexGrow: 1, backgroundColor: colors.surface }, header: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 18 },
  compactHeader: { paddingBottom: 16, gap: 8 },
  headerRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent:'space-between', alignItems: 'center', gap: 8 },
  brandRow: { flexDirection:'row', alignItems:'center', gap:8 }, headerTools:{flexDirection:'row',flexWrap:'wrap',gap:4},
  headerBack:{minHeight:48,justifyContent:'center',paddingHorizontal:4}, headerControl:{minHeight:48,justifyContent:'center',paddingHorizontal:6},
  touch: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  headerAction: { color: colors.white, fontSize: 16 }, greeting: { color: colors.white, fontSize: 26, fontWeight: '600' },
  content: { padding: 24, gap: 16, backgroundColor:colors.white, flexGrow:1 },
  home: { padding: 16, gap: 16, flexGrow:1 },
  balanceCard:{ backgroundColor:colors.white,borderRadius:20,padding:18,borderWidth:1,borderColor:colors.line,gap:14 },
  balanceRow:{flexDirection:'row',alignItems:'center',gap:12,minHeight:60}, balanceText:{flex:1,gap:4}, cardRule:{height:1,backgroundColor:colors.line},
  money: { fontSize: 34, fontWeight: '700', color: colors.primary, letterSpacing: -0.8 }, secondaryMoney:{fontSize:26,fontWeight:'700',color:colors.text},
  chevron:{fontSize:30,color:colors.accent,fontWeight:'500'}, flex:{flex:1},
  listCard:{backgroundColor:colors.white,borderRadius:20,padding:16,borderWidth:1,borderColor:colors.line,gap:8},
  historyLink:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:4},
  sectionRow:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'}, listRow:{minHeight:64,paddingVertical:12,borderTopWidth:1,borderColor:colors.line,flexDirection:'row',alignItems:'center',gap:12},
  backupPreview: { backgroundColor: colors.soft, padding: 16, borderRadius: 16, gap: 12 },
  rule: { height: 1, backgroundColor: colors.line, marginVertical: 8 }, section: { fontSize: 22, fontWeight: '600', color: colors.text },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  action: { width: '48%', minHeight:122, alignItems:'flex-start', gap:8, padding:14, borderRadius:18, backgroundColor:colors.white,borderColor:colors.line,borderWidth:1 }, pressed:{opacity:0.7}, circle: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 17, fontWeight: '600', color: colors.text }, actionArrow:{color:colors.accent,fontSize:22,position:'absolute',top:18,right:12},
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line, padding: 8, gap: 4 }, tab: { flex: 1, minHeight: 60, justifyContent: 'center', alignItems: 'center', gap:4, borderRadius: 16 },
  selected: { backgroundColor: colors.soft }, tabLabel: { fontSize: 15, color: colors.muted, textAlign: 'center' }, activeLabel: { color: colors.accent, fontWeight: '700' },
});
