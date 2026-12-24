import type { UpdateDriver } from '@/features/updates/update-controller';
export const updateDriver: UpdateDriver = {
  enabled: false,
  async check() { return 'none'; },
  async download() { return false; },
  async restart() { throw new Error('Atualizações indisponíveis na prévia web.'); },
};
