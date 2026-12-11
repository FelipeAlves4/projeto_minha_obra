export async function authenticateDevice(): Promise<{ ok: true } | { ok: false; message: string }> {
  return { ok: false, message: 'Proteção indisponível na prévia web.' };
}
