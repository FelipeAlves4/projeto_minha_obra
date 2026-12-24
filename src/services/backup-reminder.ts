import { File, Paths } from 'expo-file-system';

// Fica fora do SQLite: não exige migração nem entra na cópia de segurança.
const record = () => new File(Paths.document, 'ultima-copia.txt');

export async function loadLastBackup(): Promise<string | null> {
  try {
    const file = record();
    return file.exists ? (await file.text()).trim() || null : null;
  } catch {
    return null;
  }
}

export async function markBackup(date: string): Promise<void> {
  const file = record();
  if (!file.exists) file.create();
  await file.write(date);
}
