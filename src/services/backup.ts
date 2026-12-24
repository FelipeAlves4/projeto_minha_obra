import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { database } from '@/database/profile';
import { snapshot, restoreEmpty } from '@/database/backup-core';
import { BACKUP_LIMIT, parseBackup, type Backup } from '@/database/backup-types';

export async function exportBackup(): Promise<void> {
  if (!await Sharing.isAvailableAsync()) throw new Error('Compartilhamento indisponível neste celular.');
  const db = await database();
  let backup: Backup | undefined;
  await db.withExclusiveTransactionAsync(async tx => { backup = await snapshot(tx); });
  if (!backup) throw new Error('Não foi possível ler os dados.');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = new File(Paths.cache, 'minha-obra-' + stamp + '.json');
  try {
    const payload = JSON.stringify(backup);
    if (payload.length > BACKUP_LIMIT) throw new Error('Backup muito grande.');
    file.create();
    await file.write(payload);
    if (file.size > BACKUP_LIMIT) throw new Error('Backup muito grande.');
    await Sharing.shareAsync(file.uri, {mimeType:'application/json', UTI:'public.json', dialogTitle:'Guardar cópia dos dados'});
  } catch (error) {
    try { if (file.exists) await file.delete(); } catch { /* cache cleanup is best effort */ }
    throw error;
  }
  // Retain the cache file for receivers that read asynchronously. The user
  // must save it outside the app; the OS may clear this temporary file.
}

export async function pickBackup(): Promise<Backup | null> {
  const result = await DocumentPicker.getDocumentAsync({type:['application/json','text/plain','application/octet-stream'],copyToCacheDirectory:true,multiple:false});
  if (result.canceled) return null;
  const file = new File(result.assets[0].uri);
  try {
    if (file.size > BACKUP_LIMIT || (result.assets[0].size ?? 0) > BACKUP_LIMIT) throw new Error('Arquivo muito grande.');
    return parseBackup(await file.text());
  } finally {
    // Picker produces a cache copy, not the original. Do not delete the source
    // if a platform returned a different location.
    if (file.uri.startsWith(Paths.cache.uri + (Paths.cache.uri.endsWith('/') ? '' : '/'))) {
      try { await file.delete(); } catch { /* cache may already be gone */ }
    }
  }
}

export async function importBackup(backup: Backup): Promise<void> {
  const db = await database();
  await db.withExclusiveTransactionAsync(async tx => { await restoreEmpty(tx, backup); });
}
