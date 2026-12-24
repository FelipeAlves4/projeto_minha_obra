const DAY = 86400000;
const REMIND_AFTER_DAYS = 21;

const daysSince = (date: string | null, today: string) =>
  date ? Math.floor((Date.parse(today + 'T12:00:00Z') - Date.parse(date + 'T12:00:00Z')) / DAY) : NaN;

export function backupReminder(last: string | null, today: string, hasRecords: boolean, postponed: string | null): string | null {
  if (!hasRecords || daysSince(postponed, today) < REMIND_AFTER_DAYS) return null;
  const days = daysSince(last, today);
  if (Number.isNaN(days)) return 'Você ainda não guardou uma cópia dos seus dados.';
  return days >= REMIND_AFTER_DAYS ? 'Sua última cópia foi há ' + days + ' dias.' : null;
}
