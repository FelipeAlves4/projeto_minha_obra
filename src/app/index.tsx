import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { loadProfile, saveProfile, setProtection } from '@/database/profile';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/ui/primary-button';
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
import { colors } from '@/theme/minha-obra';

type Page = 'Início' | 'Obras' | 'Equipe' | 'Contas' | 'Compra' | 'Diária' | 'Orçamento' | 'Configurações';
const actions: { label: string; mark: string; page: Page }[] = [
  { label: 'Anotar compra', mark: '+', page: 'Compra' },
  { label: 'Anotar diária', mark: '✓', page: 'Diária' },
  { label: 'Orçamento', mark: '≡', page: 'Orçamento' },
  { label: 'Acertar contas', mark: 'R$', page: 'Contas' },
];
const tabs: Page[] = ['Início', 'Obras', 'Equipe', 'Contas'];
const descriptions: Partial<Record<Page, string>> = {
  Obras: 'Suas obras e seus clientes ficarão aqui.',
  Equipe: 'Cadastre seus trabalhadores e acompanhe as diárias.',
  Contas: 'Acompanhe o que precisa receber e pagar.',
  Compra: 'O registro de materiais será disponibilizado na próxima etapa operacional.',
  Diária: 'O registro de presença e diárias ainda está em desenvolvimento.',
  Orçamento: 'A criação de orçamentos ainda está em desenvolvimento.',
  Configurações: 'A proteção do aplicativo e os backups serão adicionados antes do uso real.',
};

export default function HomeScreen() {
  const [step, setStep] = useState(-1);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [name, setName] = useState('');
  const [page, setPage] = useState<Page>('Início');
  const [visible, setVisible] = useState(true);
  const [works, setWorks] = useState<Work[]>([]);
  const [purchases,setPurchases]=useState<Purchase[]|null>(null);
  const [receivable,setReceivable]=useState<number|null>(null);
  const [teamDue,setTeamDue]=useState<number|null>(null);
  const [worksError, setWorksError] = useState(false);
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
      setReceivable(null);
      setWorksError(false);
      listTeam().then(d=>{if(active)setTeamDue(totalDue(d.workers,d.shifts,d.payments));}).catch(()=>{if(active)setTeamDue(null);});
      Promise.all([listWorks(),listPurchases(),listServiceEntries()]).then(([w,p,e])=>{
        if(active){setWorks(w);setPurchases(p);setReceivable(totalReceivable(w,p,e));}
      }).catch(()=>{if(active){setWorksError(true);setPurchases(null);setReceivable(null);}});
    });
    return () => { active = false; };
  }, [step, locked, page, worksRevision]);

  async function authenticate(mode: 'unlock' | 'enable' | 'disable') {
    if (authRef.current) return;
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
    if (backupRef.current || locked || Platform.OS === 'web') return;
    if (action === 'restore' && !pendingBackup) return;
    backupRef.current = true;
    setBackupBusy(true);
    setBackupMessage('');
    try {
      if (action === 'export') {
        await exportBackup();
        setBackupMessage('Confira se o arquivo foi salvo fora do aplicativo. O menu pode ter sido cancelado.');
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
    <View style={styles.hero}>
      <View style={styles.brandMark}><Text style={styles.brandSymbol}>✓</Text></View>
      <Text style={styles.brand}>MinhaObra</Text>
      <Text style={styles.tagline}>Seu trabalho, suas contas.</Text>
    </View>
    <PrimaryButton title="Começar" light onPress={() => setStep(1)} />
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
    <View style={styles.hero}>
      <View style={styles.brandMark}><Text style={styles.brandSymbol}>✓</Text></View>
      <Text style={styles.brand}>MinhaObra</Text>
      <Text style={styles.tagline}>Desbloqueie para acessar suas contas.</Text>
      {authMessage ? <Text accessibilityRole="alert" style={styles.tagline}>{authMessage}</Text> : null}
    </View>
    <PrimaryButton title={authBusy ? 'Aguardando...' : 'Desbloquear'} light disabled={authBusy} onPress={() => { void authenticate('unlock'); }} />
  </SafeAreaView>;
  return <SafeAreaView style={styles.safe}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{name.trim().charAt(0).toUpperCase()}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar valores' : 'Mostrar valores'} onPress={() => setVisible(v => !v)} style={styles.touch}><Text style={styles.headerAction}>{visible ? 'Ocultar' : 'Mostrar'}</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={backupBusy} onPress={() => setPage('Configurações')} style={styles.touch}><Text style={styles.headerAction}>Ajustes</Text></Pressable>
        </View>
        <Text style={styles.greeting}>{page === 'Início' ? 'Olá, ' + name.trim() + '!' : page}</Text>
      </View>
      {page === 'Início' ? <View style={styles.content}>
        <Text style={styles.label}>Total a receber dos clientes</Text>
        <Text style={styles.money}>{visible ? (receivable===null?'—':money(receivable)) : '••••••'}</Text>
        <Pressable accessibilityRole="button" onPress={()=>setPage('Equipe')} style={styles.touch}><Text style={styles.body}>A pagar à equipe: {visible?(teamDue===null?'—':money(teamDue)):'••••'}</Text></Pressable>
        <View style={styles.rule} />
        <View style={styles.actionGrid}>{actions.map(a => <Pressable key={a.page} accessibilityRole="button" onPress={() => setPage(a.page)} style={styles.action}>
          <View style={styles.circle}><Text style={styles.actionMark}>{a.mark}</Text></View>
          <Text style={styles.actionLabel}>{a.label}</Text>
        </Pressable>)}</View>
        <View style={styles.rule} />
        <Text style={styles.section}>Minhas obras</Text>
        {worksError ? <Text style={styles.body}>Não foi possível carregar as obras.</Text> : works.filter(w=>w.status==='active').length===0 ? <Text style={styles.body}>Nenhuma obra em andamento.</Text> : works.filter(w=>w.status==='active').slice(0,3).map(w=><Pressable key={w.id} accessibilityRole="button" onPress={()=>setPage('Obras')} style={styles.touch}><Text style={styles.label}>{w.title}</Text><Text style={styles.body}>{w.client_name}</Text></Pressable>)}
        <PrimaryButton title="Ver minhas obras" onPress={()=>setPage('Obras')} />
        <View style={styles.rule} />
        <Text style={styles.section}>Últimas movimentações</Text>
        {purchases===null?<Text style={styles.body}>Saldo de compras indisponível ou carregando.</Text>:purchases.length===0?<Text style={styles.body}>Nenhuma movimentação registrada.</Text>:purchases.slice(0,3).map(p=><Pressable key={p.id} accessibilityRole="button" onPress={()=>setPage('Compra')} style={styles.touch}><Text style={styles.label}>{p.description} · {visible?money(p.cents):'••••'}</Text><Text style={styles.body}>{p.work_title}</Text></Pressable>)}
      </View> : page === 'Orçamento' ? <QuotesPanel author={name.trim()} visible={visible} /> : page === 'Contas' ? <FinancePanel visible={visible} onChanged={()=>setWorksRevision(v=>v+1)} onPurchases={()=>setPage('Compra')} onWorks={()=>setPage('Obras')} onTeam={()=>setPage('Equipe')} /> : page === 'Compra' ? <PurchasesPanel key={page} accounts={false} visible={visible} onWorks={()=>setPage('Obras')} onChanged={()=>setWorksRevision(v=>v+1)} /> : (page === 'Equipe' || page === 'Diária') ? <TeamPanel key={page} daily={page==='Diária'} visible={visible} onChanged={()=>setWorksRevision(v=>v+1)} onWorks={()=>setPage('Obras')} /> : page === 'Obras' ? <WorksPanel onChanged={()=>setWorksRevision(v=>v+1)} /> : page === 'Configurações' ? <View style={styles.content}>
        <Text style={styles.section}>Proteção do aplicativo</Text>
        <Text style={styles.body}>{protectedApp ? 'Proteção ativada.' : 'Proteção desativada.'} Use a digital ou a credencial do celular, quando disponível.</Text>
        <PrimaryButton title={authBusy ? 'Aguardando...' : protectedApp ? 'Desativar proteção' : 'Ativar proteção'} disabled={authBusy || backupBusy || Platform.OS === 'web'} onPress={() => { void authenticate(protectedApp ? 'disable' : 'enable'); }} />
        {authMessage ? <Text accessibilityRole="alert" style={styles.body}>{authMessage}</Text> : null}
        {protectedApp ? <PrimaryButton title="Bloquear agora" disabled={authBusy || backupBusy} onPress={() => { setAuthMessage(''); setLocked(true); }} /> : null}
        <View style={styles.rule} />
        <Text style={styles.section}>Cópia de segurança</Text>
        <Text style={styles.body}>Guarde suas obras, compras, diárias, pagamentos e orçamentos em um arquivo. Você não precisa pagar por um servidor.</Text>
        <Text style={styles.note}>O arquivo contém dados privados sem senha. Guarde no seu Drive pessoal ou em outro local seguro, fora do aplicativo.</Text>
        <PrimaryButton title={backupBusy ? 'Aguarde...' : 'Guardar cópia dos dados'} disabled={backupBusy || authBusy || Platform.OS === 'web' || !!pendingBackup} onPress={() => { void handleBackup('export'); }} />
        <Text style={styles.body}>Trocou de celular? Recupere a cópia antes de cadastrar novos registros. Seu nome e a proteção do celular são configurados separadamente.</Text>
        {!pendingBackup ? <PrimaryButton title="Recuperar uma cópia" disabled={backupBusy || authBusy || Platform.OS === 'web'} onPress={() => { void handleBackup('pick'); }} /> : <View style={styles.backupPreview}>
          <Text style={styles.label}>Cópia identificada</Text>
          <Text style={styles.body}>{new Date(pendingBackup.createdAt).toLocaleString('pt-BR')}</Text>
          <Text style={styles.body}>{pendingBackup.tables.clients.length} clientes · {pendingBackup.tables.works.length} obras · {countBackup(pendingBackup)} registros no total.</Text>
          <Text style={styles.note}>Só será restaurada se não houver registros neste celular. Nada será apagado.</Text>
          <PrimaryButton title="Confirmar recuperação" disabled={backupBusy} onPress={() => { void handleBackup('restore'); }} />
          <Pressable accessibilityRole="button" disabled={backupBusy} onPress={() => { setPendingBackup(null); setBackupMessage(''); }} style={styles.touch}><Text style={styles.link}>Cancelar</Text></Pressable>
        </View>}
        {backupMessage ? <Text accessibilityRole="alert" style={styles.body}>{backupMessage}</Text> : null}
        {Platform.OS === 'web' ? <Text style={styles.note}>Disponível no aplicativo do celular.</Text> : null}
      </View> : <View style={styles.content}>
        <Text style={styles.heading}>{page}</Text>
        <Text style={styles.body}>{descriptions[page]}</Text>
        <Text style={styles.note}>Disponível em uma fase futura. Nenhum registro será criado nesta versão.</Text>
        <PrimaryButton title="Voltar ao início" onPress={() => setPage('Início')} />
      </View>}
    </ScrollView>
    <View style={styles.tabs}>{tabs.map(t => <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: page === t }} disabled={backupBusy} onPress={() => { setPendingBackup(null); setPage(t); }} style={[styles.tab, page === t && styles.selected]}>
      <Text style={[styles.tabLabel, page === t && styles.activeLabel]}>{t}</Text>
    </Pressable>)}</View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  welcome: { flex: 1, backgroundColor: colors.primary, padding: 24 },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  brandMark: { width: 76, height: 76, borderRadius: 24, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  brandSymbol: { color: colors.white, fontSize: 44 }, brand: { color: colors.white, fontSize: 36, fontWeight: '700', letterSpacing: -1.5 },
  tagline: { color: '#D6E9E0', fontSize: 17, textAlign: 'center' },
  setup: { padding: 24, gap: 20 }, heading: { fontSize: 28, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 24, color: colors.muted }, label: { fontSize: 17, fontWeight: '600', color: colors.text },
  input: { borderBottomWidth: 1, borderColor: colors.muted, minHeight: 56, fontSize: 20, color: colors.text, paddingVertical: 12 },
  note: { fontSize: 14, lineHeight: 21, color: colors.muted }, link: { color: colors.primary, fontSize: 17, fontWeight: '600' },
  scroll: { flexGrow: 1 }, header: { backgroundColor: colors.primary, padding: 24, gap: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#326052', alignItems: 'center', justifyContent: 'center', marginRight: 'auto' },
  avatarText: { fontSize: 22, color: colors.white, fontWeight: '600' }, touch: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 8 },
  headerAction: { color: colors.white, fontSize: 16 }, greeting: { color: colors.white, fontSize: 26, fontWeight: '600' },
  content: { padding: 24, gap: 16 }, money: { fontSize: 36, fontWeight: '700', color: colors.text, letterSpacing: -1 },
  backupPreview: { backgroundColor: colors.soft, padding: 16, borderRadius: 16, gap: 12 },
  rule: { height: 1, backgroundColor: colors.line, marginVertical: 8 }, section: { fontSize: 22, fontWeight: '600', color: colors.text },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  action: { width: '46%', alignItems: 'center', gap: 8, paddingVertical: 8 }, circle: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  actionMark: { color: colors.primary, fontSize: 27, fontWeight: '600' }, actionLabel: { fontSize: 16, fontWeight: '500', color: colors.text, textAlign: 'center' },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line, padding: 8, gap: 4 }, tab: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  selected: { backgroundColor: colors.soft }, tabLabel: { fontSize: 15, color: colors.muted, textAlign: 'center' }, activeLabel: { color: colors.primary, fontWeight: '700' },
});
