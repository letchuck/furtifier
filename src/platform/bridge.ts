import { FURTIFIED_STORE_PRODUCTS, FurtifiedStoreProduct } from '../game/store';
import {
  BillingPurchaseResult,
  createPlatformAdapter,
  HapticStyle,
  LifecycleMessage,
  PlatformAdapter,
} from './kit';

export const GAME_VERSION =
  (import.meta.env.VITE_GAME_VERSION as string | undefined) || '2.0.10';

const INTERSTITIAL_COOLDOWN_MS = 60_000;
const POST_REWARDED_GRACE_MS = 45_000;

class FurtifiedPlatformBridge {
  private readonly adapter: PlatformAdapter;
  private initialized = false;
  // Launch grace period: 45s on mobile before first interstitial, 60s cooldown thereafter
  private lastInterstitialAt = Date.now() - 15_000;
  private lastRewardedAt = 0;
  private qualifyingRunsSinceInterstitial = 0;

  constructor() {
    this.adapter = createPlatformAdapter({
      appId: 'furtified',
      gameVersion: GAME_VERSION,
      iosInterstitialMinDelaySec: 60,
      iosAdMob: {
        interstitialAdId:
          import.meta.env.VITE_ADMOB_IOS_INTERSTITIAL_ID ||
          'ca-app-pub-1572166785119996/3331321320',
        rewardedAdId:
          import.meta.env.VITE_ADMOB_IOS_REWARDED_ID ||
          'ca-app-pub-1572166785119996/4698254219',
      },
      androidAdMob: {
        interstitialAdId:
          import.meta.env.VITE_ADMOB_ANDROID_INTERSTITIAL_ID ||
          'ca-app-pub-1572166785119996/7958931663',
        rewardedAdId:
          import.meta.env.VITE_ADMOB_ANDROID_REWARDED_ID ||
          'ca-app-pub-1572166785119996/3169639412',
      },
      billingProducts: FURTIFIED_STORE_PRODUCTS.map((p) => ({
        id: p.id,
        isConsumable: p.isConsumable,
        fallbackPrice: p.fallbackPrice,
      })),
    });
  }

  get raw(): PlatformAdapter {
    return this.adapter;
  }

  get target() {
    return this.adapter.target;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    await this.adapter.init();
    this.initialized = true;
  }

  getLanguage(): string {
    return this.adapter.getLanguage();
  }

  isTouchDevice(): boolean {
    return this.adapter.isTouchDevice();
  }

  isPlatformAudioEnabled(): boolean {
    return this.adapter.isPlatformAudioEnabled();
  }

  isPlatformPaused(): boolean {
    return this.adapter.isPlatformPaused();
  }

  isRewardedSupported(): boolean {
    return this.adapter.isRewardedSupported();
  }

  isInterstitialSupported(): boolean {
    return this.adapter.isInterstitialSupported();
  }

  onPauseStateChange(cb: (paused: boolean) => void): void {
    this.adapter.onPauseStateChange(cb);
  }

  onAudioStateChange(cb: (enabled: boolean) => void): void {
    this.adapter.onAudioStateChange(cb);
  }

  setLoadingProgress(percent: number): void {
    this.adapter.setLoadingProgress(percent);
  }

  gameReady(): void {
    this.adapter.gameReady();
  }

  sendLifecycle(msg: LifecycleMessage, params?: Record<string, string>): void {
    this.adapter.sendLifecycle(msg, params);
  }

  sendAnalytics(eventName: string, data?: Record<string, string | number | boolean>): void {
    this.adapter.sendAnalytics(eventName, data);
  }

  haptic(style: HapticStyle, enabled = true): void {
    if (!enabled) return;
    setTimeout(() => this.adapter.haptic(style), 0);
  }

  /**
   * Interstitial cadence guardrail:
   * - Never if adsRemoved
   * - Never during player's first 3 completed runs
   * - Never on quick early deaths (< wave 2)
   * - Never within 120s of launch/previous interstitial or 90s of a rewarded ad
   * - Only every 3rd qualifying run
   */
  async maybeShowRunInterstitial(opts: {
    adsRemoved: boolean;
    totalRuns: number;
    waveReached: number;
    watchedRewardedThisRun: boolean;
  }): Promise<void> {
    const isPlaygama = this.adapter.target === 'playgama';
    if (opts.adsRemoved) return;
    if (opts.totalRuns < (isPlaygama ? 3 : 2)) return;
    if (opts.waveReached < 2) return;
    if (opts.watchedRewardedThisRun) return;

    this.qualifyingRunsSinceInterstitial += 1;
    if (this.qualifyingRunsSinceInterstitial < (isPlaygama ? 3 : 2)) return;

    const now = Date.now();
    const cooldownMs = isPlaygama ? 120_000 : INTERSTITIAL_COOLDOWN_MS;
    const rewardedGraceMs = isPlaygama ? 90_000 : POST_REWARDED_GRACE_MS;
    if (now - this.lastInterstitialAt < cooldownMs) return;
    if (this.lastRewardedAt > 0 && now - this.lastRewardedAt < rewardedGraceMs) return;

    this.qualifyingRunsSinceInterstitial = 0;
    this.lastInterstitialAt = now;
    await this.adapter.showInterstitial('run_end');
  }

  async showRewarded(
    placement: 'revive' | 'double_loot' | 'free_tuna' | 'reroll_relic' | 'frenzy_boost' | 'patrol_double'
  ): Promise<boolean> {
    const ok = await this.adapter.showRewarded(placement);
    if (ok) {
      this.lastRewardedAt = Date.now();
    }
    return ok;
  }

  isBillingSupported(): boolean {
    return this.adapter.isBillingSupported ? this.adapter.isBillingSupported() : false;
  }

  getLocalizedPrice(product: FurtifiedStoreProduct): string {
    return this.adapter.getLocalizedPrice
      ? this.adapter.getLocalizedPrice(product.id, product.fallbackPrice)
      : product.fallbackPrice;
  }

  async purchaseProduct(product: FurtifiedStoreProduct): Promise<BillingPurchaseResult> {
    if (!this.adapter.purchaseProduct) {
      return { success: false, error: 'Billing unavailable on web preview' };
    }
    return this.adapter.purchaseProduct(product);
  }

  async restorePurchases(): Promise<string[]> {
    if (!this.adapter.restorePurchases) return [];
    return this.adapter.restorePurchases();
  }

  onTransactionUpdated(cb: (productId: string, transactionId?: string) => void): void {
    this.adapter.onTransactionUpdated?.(cb);
  }

  setBackButtonHandler(handler: () => boolean): void {
    this.adapter.setBackButtonHandler?.(handler);
  }

  getPrivacyPolicyUrl(): string | null {
    return this.adapter.getPrivacyPolicyUrl ? this.adapter.getPrivacyPolicyUrl() : null;
  }

  isPrivacyOptionsRequired(): boolean {
    return Boolean(this.adapter.isPrivacyOptionsRequired?.());
  }

  async showPrivacyOptionsForm(): Promise<boolean> {
    if (!this.adapter.showPrivacyOptionsForm) return false;
    return this.adapter.showPrivacyOptionsForm();
  }
}

export const platformBridge = new FurtifiedPlatformBridge();
