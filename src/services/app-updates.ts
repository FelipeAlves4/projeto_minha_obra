import * as Updates from 'expo-updates';
import type { UpdateDriver } from '@/features/updates/update-controller';

export const updateDriver: UpdateDriver = {
  enabled: !__DEV__ && Updates.isEnabled && !!Updates.channel,
  async check() {
    const result = await Updates.checkForUpdateAsync();
    if (result.isRollBackToEmbedded) return 'rollback';
    return result.isAvailable ? 'new' : 'none';
  },
  async download() {
    // Recheck before fetching so a replaced/withdrawn offer doesn't cause a
    // normal rollback to be downloaded deliberately.
    const offer = await Updates.checkForUpdateAsync();
    if (!offer.isAvailable || offer.isRollBackToEmbedded) return false;
    const result = await Updates.fetchUpdateAsync();
    return result.isNew;
  },
  async restart() {
    await Updates.reloadAsync();
  },
};
