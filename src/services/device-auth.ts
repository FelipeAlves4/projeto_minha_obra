import * as LocalAuthentication from 'expo-local-authentication';

export async function authenticateDevice(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    if (level === LocalAuthentication.SecurityLevel.NONE) {
      return { ok: false, message: 'Configure uma forma de desbloqueio nas configurações do celular e tente novamente.' };
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Confirme sua identidade',
      cancelLabel: 'Cancelar',
      fallbackLabel: 'Usar senha do celular',
      disableDeviceFallback: false,
    });
    if (result.success) return { ok: true };
    return { ok: false, message: 'Identidade não confirmada. Tente novamente.' };
  } catch {
    return { ok: false, message: 'Autenticação indisponível neste dispositivo ou nesta versão do aplicativo.' };
  }
}
