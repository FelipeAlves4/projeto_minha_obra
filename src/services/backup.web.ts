import type { Backup } from '@/database/backup-types';
export async function exportBackup(): Promise<void> { throw new Error('Backup disponível no aplicativo móvel.'); }
export async function pickBackup(): Promise<Backup | null> { throw new Error('Backup disponível no aplicativo móvel.'); }
export async function importBackup(_backup: Backup): Promise<void> { throw new Error('Backup disponível no aplicativo móvel.'); }
