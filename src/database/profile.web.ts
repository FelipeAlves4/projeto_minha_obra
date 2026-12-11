// A prévia web é apenas visual. Evita exigir configuração WASM do SQLite no navegador.
let profile: { name: string } | null = null;

export async function loadProfile() { return profile; }
export async function saveProfile(name: string) {
  const clean = name.trim();
  if (!clean || clean.length > 60) throw new Error('Nome inválido.');
  profile = { name: clean };
}
