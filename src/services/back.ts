import { useEffect, useRef } from 'react';
import { Alert, BackHandler } from 'react-native';

// Devolva true quando o "voltar" do Android já foi tratado. O React Native chama
// primeiro quem se registrou por último, então o painel aberto vem antes do Início.
export function useAndroidBack(onBack: () => boolean) {
  const handler = useRef(onBack);
  useEffect(() => { handler.current = onBack; });
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => handler.current());
    return () => subscription.remove();
  }, []);
}

export function confirmDiscard(dirty: boolean, discard: () => void) {
  if (!dirty) { discard(); return; }
  Alert.alert('Sair sem salvar?', 'O que você preencheu será perdido.', [
    { text: 'Continuar preenchendo', style: 'cancel' },
    { text: 'Sair', style: 'destructive', onPress: discard },
  ]);
}
