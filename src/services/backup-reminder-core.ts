const DAY = 86400000;
const REMIND_AFTER_DAYS = 7;

export function backupReminder(last: string | null, today: string, hasRecords: boolean): string | null {
  if (!hasRecords) return null;
  const days = last ? Math.floor((Date.parse(today + 'T12:00:00Z') - Date.parse(last + 'T12:00:00Z')) / DAY) : NaN;
  if (Number.isNaN(days)) return 'Você ainda não guardou uma cópia dos seus dados.';
  return days >= REMIND_AFTER_DAYS ? 'Sua última cópia foi há ' + days + ' dias.' : null;
}
