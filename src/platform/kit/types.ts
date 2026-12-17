/**
 * Reusable Multi-Platform Game Kit — Shared Contracts.
 * Copy `src/platform/kit/` into any Vite/HTML5 game to target PlayGama Web and iOS (Capacitor)
 * from a single codebase without changing gameplay code.
 */

export type PlatformTarget = 'playgama' | 'ios';

export type DeviceType = 'mobile' | 'tablet' | 'desktop' | 'tv';

export type HapticStyle = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

export type LifecycleMessage =
  | 'level_started'
  | 'level_completed'
  | 'level_failed'
  | 'level_paused'
  | 'level_resumed'
  | 'player_got_achievement';

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank?: number;
}

export interface BillingProductInput {
  id: string;
  isConsumable: boolean;
  fallbackPrice: string;
}

export interface BillingPurchaseResult {
  success: boolean;
  cancelled?: boolean;
  pending?: boolean;
  alreadyOwned?: boolean;
  error?: string;
  transactionId?: string;
}

export interface PlatformKitConfig {
  /** Short slug identifying the game in shared telemetry (e.g. 'unbolt', 'cannon-bears') */
  appId?: string;
  gameVersion: string;
  /** Minimum seconds between iOS interstitial ads (PlayGama uses playgama-bridge-config.json) */
  iosInterstitialMinDelaySec?: number;
  /** StoreKit 2 (iOS) + Google Play Billing (Android) product definitions */
  billingProducts?: readonly BillingProductInput[];
  /** AdMob iOS Ad Unit IDs (defaults to Google's official iOS test IDs if omitted) */
  iosAdMob?: {
    interstitialAdId?: string;
    rewardedAdId?: string;
    testingDevices?: string[];
    initializeForTesting?: boolean;
  };
  /** AdMob Android Ad Unit IDs (defaults to Google's official Android test IDs if omitted) */
  androidAdMob?: {
    interstitialAdId?: string;
    rewardedAdId?: string;
    testingDevices?: string[];
    initializeForTesting?: boolean;
  };
  /** Optional Supabase iOS telemetry endpoint (INSERT-only publishable key) */
  iosTelemetry?: {
    supabaseUrl?: string;
    supabasePublishableKey?: string;
  };
}

export interface PlatformAdapter {
  readonly target: PlatformTarget;

  init(): Promise<void>;
  getLanguage(): string;
  getDeviceType(): DeviceType;
  isTouchDevice(): boolean;
  isPlatformAudioEnabled(): boolean;
  isPlatformPaused(): boolean;
  isRewardedSupported(): boolean;
  isInterstitialSupported(): boolean;

  onPauseStateChange(cb: (paused: boolean) => void): void;
  onAudioStateChange(cb: (enabled: boolean) => void): void;

  setLoadingProgress(percent: number): void;
  gameReady(): void;
  sendLifecycle(msg: LifecycleMessage, params?: Record<string, string>): void;
  sendAnalytics(eventName: string, data?: Record<string, string | number | boolean>): void;

  storageGet(keys: string[]): Promise<Array<string | null>>;
  storageSet(keys: string[], values: string[]): Promise<void>;

  showInterstitial(placement?: string): Promise<void> | void;
  showRewarded(placement?: string): Promise<boolean>;

  haptic(style: HapticStyle): void;

  /** Extensible leaderboard hooks (Game Center on iOS / Bridge Leaderboards on PlayGama) */
  submitLeaderboardScore?(boardId: string, score: number): Promise<void>;
  getLeaderboardEntries?(boardId: string, limit?: number): Promise<LeaderboardEntry[]>;

  /** StoreKit 2 (iOS) + Google Play Billing (Android) hooks (false/unsupported on PlayGama web) */
  isBillingSupported?(): boolean;
  getLocalizedPrice?(productId: string, fallbackPrice: string): string;
  purchaseProduct?(product: BillingProductInput): Promise<BillingPurchaseResult>;
  restorePurchases?(): Promise<string[]>;
  onTransactionUpdated?(cb: (productId: string, transactionId?: string) => void): void;
  setBackButtonHandler?(handler: () => boolean): void;
  getPrivacyPolicyUrl?(): string | null;
  isPrivacyOptionsRequired?(): boolean;
  showPrivacyOptionsForm?(): Promise<boolean>;
}
