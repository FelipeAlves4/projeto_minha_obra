export function missingText(missing: string[]): string {
  if (!missing.length) return '';
  const last = missing[missing.length - 1];
  const list = missing.length === 1 ? last : missing.slice(0, -1).join(', ') + ' e ' + last;
  return 'Para salvar, falta: ' + list + '.';
}
