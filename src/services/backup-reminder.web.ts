let last: string | null = null;
let postponed: string | null = null;
export async function loadLastBackup() { return last; }
export async function markBackup(date: string) { last = date; }
export async function loadPostponed() { return postponed; }
export async function postponeReminder(date: string) { postponed = date; }
