let last: string | null = null;
export async function loadLastBackup() { return last; }
export async function markBackup(date: string) { last = date; }
