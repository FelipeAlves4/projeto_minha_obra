import { File, Paths } from 'expo-file-system';

// Ficam fora do SQLite: não exigem migração nem entram na cópia de segurança.
async function read(name: string): Promise<string | null> {
  try {
    const file = new File(Paths.document, name);
    return file.exists ? (await file.text()).trim() || null : null;
  } catch {
    return null;
  }
}

async function write(name: string, date: string): Promise<void> {
  const file = new File(Paths.document, name);
  if (!file.exists) file.create();
  await file.write(date);
}

export const loadLastBackup = () => read('ultima-copia.txt');
export const markBackup = (date: string) => write('ultima-copia.txt', date);
export const loadPostponed = () => read('lembrete-adiado.txt');
export const postponeReminder = (date: string) => write('lembrete-adiado.txt', date);
