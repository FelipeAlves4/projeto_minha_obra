export type UpdatePhase = 'unavailable' | 'idle' | 'checking' | 'current' | 'available' | 'downloading' | 'ready' | 'restarting' | 'check-error' | 'download-error' | 'restart-error';
export type UpdateOffer = 'new' | 'rollback' | 'none';

export interface UpdateDriver {
  enabled: boolean;
  check(): Promise<UpdateOffer>;
  download(): Promise<boolean>;
  restart(): Promise<void>;
}

/** The update lifecycle never initiates a restart without a user action. */
export class UpdateController {
  private phase: UpdatePhase;
  private listeners = new Set<() => void>();
  private lastAutomaticCheck: number | null = null;
  constructor(private readonly driver: UpdateDriver) {
    this.phase = driver.enabled ? 'idle' : 'unavailable';
  }
  getSnapshot = (): UpdatePhase => this.phase;
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  private set(phase: UpdatePhase) {
    this.phase = phase;
    this.listeners.forEach(listener => listener());
  }
  check = async (automatic = false, now = Date.now()): Promise<void> => {
    if (!['idle', 'current', 'check-error'].includes(this.phase)) return;
    if (automatic && this.lastAutomaticCheck !== null && now - this.lastAutomaticCheck < 6 * 60 * 60 * 1000) return;
    this.lastAutomaticCheck = now;
    this.set('checking');
    try {
      const result = await this.driver.check();
      // Rollback may launch old code against a newer local schema. Do not
      // fetch rollback directives: ship a forward correction instead.
      this.set(result === 'new' ? 'available' : result === 'rollback' ? 'check-error' : 'current');
    } catch {
      this.set('check-error');
    }
  };
  download = async (): Promise<void> => {
    if (this.phase !== 'available' && this.phase !== 'download-error') return;
    this.set('downloading');
    try {
      const downloaded = await this.driver.download();
      this.set(downloaded ? 'ready' : 'download-error');
    } catch {
      this.set('download-error');
    }
  };
  restart = async (): Promise<void> => {
    if (this.phase !== 'ready' && this.phase !== 'restart-error') return;
    this.set('restarting');
    try {
      await this.driver.restart();
      // The native reload ends this process; no state change is assumed here.
    } catch {
      this.set('restart-error');
    }
  };
}
