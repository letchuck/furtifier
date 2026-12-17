import {
  DeviceType,
  HapticStyle,
  LifecycleMessage,
  PlatformAdapter,
  PlatformKitConfig,
} from './types';

/**
 * Reusable PlayGama Bridge v2 Adapter.
 * Meets all mandatory PlayGama SDK checks (gameVersion before init, Storage-only saves,
 * platform.language, isAudioEnabled, PAUSE/AUDIO_STATE_CHANGED, game_ready, interstitial & rewarded).
 */

interface RawPlaygamaBridge {
  gameVersion?: string;
  isInitialized?: boolean;
  EVENT_NAME?: {
    PAUSE_STATE_CHANGED?: string;
    AUDIO_STATE_CHANGED?: string;
    INTERSTITIAL_STATE_CHANGED?: string;
    REWARDED_STATE_CHANGED?: string;
  };
  initialize?: () => Promise<void>;
  setGameLoadingProgress?: (percent: number) => void;
  platform?: {
    id?: string;
    language?: string;
    isAudioEnabled?: boolean;
    isExternalLinksAllowed?: boolean;
    sendMessage?: (msg: string, params?: Record<string, string>) => void;
    on?: (event: string, cb: (val: boolean) => void) => void;
  };
  device?: {
    type?: DeviceType;
  };
  storage?: {
    get?: (keys: string[]) => Promise<Array<string | null | undefined>>;
    set?: (keys: string[], values: string[]) => Promise<void>;
  };
  advertisement?: {
    isInterstitialSupported?: boolean;
    isRewardedSupported?: boolean;
    interstitialState?: string;
    rewardedState?: string;
    showInterstitial?: (placement?: string) => void;
    showRewarded?: (placement?: string) => void;
    on?: (event: string, cb: (state: string) => void) => void;
    off?: (event: string, cb: (state: string) => void) => void;
  };
  analytics?: {
    send?: (eventName: string, data?: Record<string, string | number | boolean>) => void;
  };
}

function getRawBridge(): RawPlaygamaBridge | null {
  return (window as unknown as { bridge?: RawPlaygamaBridge }).bridge ?? null;
}

export class PlaygamaPlatformAdapter implements PlatformAdapter {
  readonly target = 'playgama' as const;

  private config: PlatformKitConfig;
  private readySent = false;
  private readyDispatched = false;
  private initialized = false;
  private bridgeInitSettled = false;
  private bridgeListenersAttached = false;
  private pendingLifecycle: Array<{ msg: LifecycleMessage; params?: Record<string, string> }> = [];
  private platformPaused = false;
  private platformAudioEnabled = true;
  private language = 'en';
  private deviceType: DeviceType = 'desktop';
  private pauseListeners: Array<(paused: boolean) => void> = [];
  private audioListeners: Array<(enabled: boolean) => void> = [];
  private rewardedBusy = false;

  constructor(config: PlatformKitConfig) {
    this.config = config;
  }

  private hydrateBridgeState(b: RawPlaygamaBridge): void {
    if (b.platform?.language) {
      this.language = String(b.platform.language).trim().toLowerCase() || 'en';
    }
    if (typeof b.platform?.isAudioEnabled === 'boolean') {
      this.platformAudioEnabled = b.platform.isAudioEnabled;
    }
    if (b.device?.type) {
      this.deviceType = b.device.type;
    } else if (window.matchMedia?.('(pointer: coarse)').matches) {
      this.deviceType = 'mobile';
    }

    if (!this.bridgeListenersAttached && b.platform && typeof b.platform.on === 'function') {
      this.bridgeListenersAttached = true;
      b.platform.on(b.EVENT_NAME?.PAUSE_STATE_CHANGED || 'pause_state_changed', (isPaused: boolean) => {
        this.platformPaused = Boolean(isPaused);
        for (const fn of this.pauseListeners) fn(this.platformPaused);
      });

      b.platform.on(b.EVENT_NAME?.AUDIO_STATE_CHANGED || 'audio_state_changed', (isEnabled: boolean) => {
        this.platformAudioEnabled = Boolean(isEnabled);
        for (const fn of this.audioListeners) fn(this.platformAudioEnabled);
      });
    }

    if (b.advertisement?.interstitialState === 'opened') {
      this.platformPaused = true;
      this.platformAudioEnabled = false;
    }
  }

  private flushDeferredBridgeMessages(b: RawPlaygamaBridge): void {
    if (this.readySent && !this.readyDispatched && b.platform?.sendMessage) {
      this.readyDispatched = true;
      try {
        b.platform.sendMessage('game_ready');
      } catch {
        // ignore
      }
    }
    if (this.pendingLifecycle.length > 0 && b.platform?.sendMessage) {
      const queued = this.pendingLifecycle.splice(0, this.pendingLifecycle.length);
      for (const item of queued) {
        try {
          b.platform.sendMessage(item.msg, item.params);
        } catch {
          // ignore
        }
      }
    }
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    const b = getRawBridge();
    if (b) {
      b.gameVersion = this.config.gameVersion;
      const existingInit = (window as unknown as { __unboltBridgeInitPromise?: Promise<void> })
        .__unboltBridgeInitPromise;
      if (b.isInitialized) {
        this.bridgeInitSettled = true;
      } else if (existingInit || typeof b.initialize === 'function') {
        const rawInit = existingInit ?? Promise.resolve(b.initialize!());
        const initPromise = rawInit
          .then(() => {
            this.bridgeInitSettled = true;
            this.hydrateBridgeState(b);
            this.flushDeferredBridgeMessages(b);
          })
          .catch(() => {
            this.bridgeInitSettled = true;
          });
        await Promise.race([
          initPromise,
          new Promise<void>((resolve) => window.setTimeout(resolve, existingInit ? 1500 : 6000)),
        ]);
      } else {
        this.bridgeInitSettled = true;
      }

      this.hydrateBridgeState(b);
    } else if (window.matchMedia?.('(pointer: coarse)').matches) {
      this.deviceType = 'mobile';
    }

    this.initialized = true;
  }

  getLanguage(): string {
    return this.language;
  }

  getDeviceType(): DeviceType {
    return this.deviceType;
  }

  isTouchDevice(): boolean {
    return this.deviceType === 'mobile' || this.deviceType === 'tablet';
  }

  isPlatformAudioEnabled(): boolean {
    return this.platformAudioEnabled;
  }

  isPlatformPaused(): boolean {
    return this.platformPaused;
  }

  isRewardedSupported(): boolean {
    const b = getRawBridge();
    if (!b || !b.advertisement) return true;
    if (typeof b.advertisement.isRewardedSupported === 'boolean') {
      return b.advertisement.isRewardedSupported;
    }
    return true;
  }

  isInterstitialSupported(): boolean {
    const b = getRawBridge();
    if (!b || !b.advertisement) return false;
    return Boolean(b.advertisement.isInterstitialSupported);
  }

  onPauseStateChange(cb: (paused: boolean) => void): void {
    this.pauseListeners.push(cb);
  }

  onAudioStateChange(cb: (enabled: boolean) => void): void {
    this.audioListeners.push(cb);
  }

  setLoadingProgress(percent: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    try {
      getRawBridge()?.setGameLoadingProgress?.(clamped);
    } catch {
      // ignore
    }
  }

  gameReady(): void {
    if (this.readySent) return;
    this.readySent = true;
    const b = getRawBridge();
    if (!b?.platform?.sendMessage) return;
    if (!this.bridgeInitSettled && !b.isInitialized) {
      // Bridge initialize() is still in flight; flushDeferredBridgeMessages will dispatch game_ready the instant it resolves
      return;
    }
    this.readyDispatched = true;
    try {
      b.platform.sendMessage('game_ready');
    } catch {
      // ignore
    }
  }

  sendLifecycle(msg: LifecycleMessage, params?: Record<string, string>): void {
    const b = getRawBridge();
    if (!b?.platform?.sendMessage) return;
    if (!this.bridgeInitSettled && !b.isInitialized) {
      if (this.pendingLifecycle.length < 8) {
        this.pendingLifecycle.push({ msg, params });
      }
      return;
    }
    try {
      b.platform.sendMessage(msg, params);
    } catch {
      // ignore
    }
  }

  sendAnalytics(eventName: string, data?: Record<string, string | number | boolean>): void {
    try {
      getRawBridge()?.analytics?.send?.(eventName, data);
    } catch {
      // ignore
    }
  }

  async storageGet(keys: string[]): Promise<Array<string | null>> {
    const b = getRawBridge();
    if (!b?.storage?.get) return keys.map(() => null);
    try {
      const res = await Promise.race([
        b.storage.get(keys),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500)),
      ]);
      return keys.map((_, i) => {
        const v = Array.isArray(res) ? res[i] : null;
        return typeof v === 'string' ? v : null;
      });
    } catch {
      return keys.map(() => null);
    }
  }

  async storageSet(keys: string[], values: string[]): Promise<void> {
    const b = getRawBridge();
    if (!b?.storage?.set) return;
    try {
      await b.storage.set(keys, values);
    } catch {
      // ignore
    }
  }

  showInterstitial(placement = 'game_over'): void {
    if (this.rewardedBusy) return;
    const b = getRawBridge();
    if (!b?.advertisement?.showInterstitial) return;
    if (!b.advertisement.isInterstitialSupported) return;
    const state = b.advertisement.interstitialState;
    if (state === 'loading' || state === 'opened') return;
    try {
      b.advertisement.showInterstitial(placement);
    } catch {
      // ignore
    }
  }

  showRewarded(placement = 'bonus_coins'): Promise<boolean> {
    if (this.rewardedBusy) return Promise.resolve(false);
    const b = getRawBridge();
    if (!b?.advertisement?.showRewarded || !b.advertisement.isRewardedSupported) {
      return Promise.resolve(false);
    }

    this.rewardedBusy = true;
    return new Promise<boolean>((resolve) => {
      let granted = false;
      let settled = false;
      const evName = b.EVENT_NAME?.REWARDED_STATE_CHANGED ?? 'rewarded_state_changed';

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        this.rewardedBusy = false;
        window.clearTimeout(safetyTimer);
        b.advertisement?.off?.(evName, handler);
        resolve(ok);
      };

      const handler = (state: string) => {
        if (state === 'rewarded') {
          granted = true;
        } else if (state === 'closed') {
          finish(granted);
        } else if (state === 'failed') {
          finish(false);
        }
      };

      const safetyTimer = window.setTimeout(() => finish(granted), 45000);

      try {
        b.advertisement?.on?.(evName, handler);
        b.advertisement?.showRewarded?.(placement);
      } catch {
        finish(false);
      }
    });
  }

  haptic(_style: HapticStyle): void {
    // Web browsers on PlayGama have no Taptic Engine; silent no-op
  }
}
