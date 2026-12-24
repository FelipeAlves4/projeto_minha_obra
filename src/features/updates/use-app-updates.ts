import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { updateDriver } from '@/services/app-updates';
import { UpdateController } from './update-controller';

export function useAppUpdates(canCheck: boolean) {
  const [controller] = useState(() => new UpdateController(updateDriver));
  const phase = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  useEffect(() => {
    if (!canCheck) return;
    void controller.check(true);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void controller.check(true);
    });
    return () => sub.remove();
  }, [canCheck, controller]);
  return {phase, controller};
}
