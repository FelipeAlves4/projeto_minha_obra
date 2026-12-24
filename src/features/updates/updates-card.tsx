import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { PrimaryButton } from '@/components/ui/primary-button';
import { colors } from '@/theme/minha-obra';
import type { UpdatePhase } from './update-controller';

const content: Record<UpdatePhase, { title: string; detail: string; button?: string }> = {
  unavailable: {title:'Atualizações do app',detail:'Disponível no APK vinculado à conta Expo. Não funciona na prévia.'},
  idle: {title:'Atualizações do app',detail:'Verifique se existe uma versão mais recente.',button:'Verificar atualizações'},
  checking: {title:'Verificando atualizações',detail:'Você pode continuar utilizando o MinhaObra.'},
  current: {title:'Aplicativo atualizado',detail:'Nenhuma atualização compatível encontrada.',button:'Verificar novamente'},
  available: {title:'Nova atualização disponível',detail:'Baixe as melhorias quando estiver conectado à internet.',button:'Baixar atualização'},
  downloading: {title:'Baixando atualização',detail:'Você pode continuar usando o aplicativo enquanto o download termina.'},
  ready: {title:'Atualização pronta',detail:'Salve o que estava fazendo. Reinicie o aplicativo para aplicar as melhorias.',button:'Reiniciar e atualizar'},
  restarting: {title:'Reiniciando',detail:'Aguarde um instante.'},
  'check-error': {title:'Não foi possível verificar',detail:'Confira sua conexão ou tente mais tarde. O aplicativo continua funcionando.',button:'Tentar novamente'},
  'download-error': {title:'Não foi possível baixar',detail:'A atualização não foi confirmada. Confira a conexão e tente de novo.',button:'Tentar baixar novamente'},
  'restart-error': {title:'Não foi possível reiniciar',detail:'A atualização foi baixada. Tente reiniciar ou feche e abra o aplicativo.',button:'Reiniciar novamente'},
};

const homePhases: UpdatePhase[] = ['available','downloading','ready','restarting','download-error','restart-error'];
export function UpdatesCard({ phase, compact=false, disabled=false, onAction, onLater }: {
  phase: UpdatePhase; compact?: boolean; disabled?: boolean; onAction: () => void; onLater?: () => void;
}) {
  const status = content[phase];
  if (compact && !homePhases.includes(phase)) return null;
  const busy = ['checking','downloading','restarting'].includes(phase);
  return <View style={styles.card}>
    <View style={styles.row}>
      <View style={styles.icon}><Text accessible={false} style={styles.mark}>↓</Text></View>
      <View style={styles.main}>
        <Text accessibilityRole="header" style={styles.title}>{status.title}</Text>
        <Text accessibilityLiveRegion="polite" style={styles.detail}>{status.detail}</Text>
      </View>
      {busy ? <ActivityIndicator color={colors.primary} /> : null}
    </View>
    {status.button ? <PrimaryButton title={status.button} onPress={onAction} disabled={disabled} /> : null}
    {compact && onLater && !busy ? <Pressable accessibilityRole="button" onPress={onLater} style={styles.later}><Text style={styles.laterText}>Mais tarde</Text></Pressable> : null}
  </View>;
}
const styles=StyleSheet.create({
  card:{padding:16,borderRadius:18,backgroundColor:colors.soft,borderWidth:1,borderColor:colors.line,gap:12},
  row:{flexDirection:'row',alignItems:'center',gap:12},main:{flex:1,gap:4},
  icon:{width:44,height:44,borderRadius:14,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},
  mark:{fontSize:28,fontWeight:'700',color:colors.white},title:{fontSize:18,fontWeight:'700',color:colors.text},
  detail:{fontSize:15,lineHeight:22,color:colors.muted},later:{minHeight:48,justifyContent:'center',alignItems:'center'},
  laterText:{color:colors.primary,fontSize:16,fontWeight:'600'},
});
