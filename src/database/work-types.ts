export type Client = { id: number; name: string; phone: string };
export type Work = { id: number; client_id: number; title: string; address: string; status: 'active' | 'completed'; client_name: string };
export function required(value: string) {
  const clean = value.trim();
  if (!clean || clean.length > 100) throw new Error('Preencha o nome corretamente.');
  return clean;
}
export function optional(value: string, max: number) {
  const clean = value.trim();
  if (clean.length > max) throw new Error('Texto muito longo.');
  return clean;
}
