import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { NativePurchases, PURCHASE_TYPE, Transaction } from '@capgo/native-purchases';
import { checkoutOverlay, type CheckoutOutcome } from './checkoutOverlay';
import {
  BillingProductInput,
  BillingPurchaseResult,
  DeviceType,
  HapticStyle,
  LifecycleMessage,
  PlatformAdapter,
  PlatformKitConfig,
} from './types';
import { IkemotoStudioSplash } from './studioSplash';
import { SupabaseTelemetryClient } from './supabaseTelemetry';
import {
  closeCrossPromoShelf,
  initCrossPromo,
  isCrossPromoModalOpen,
  mountFloatingCrossPromoPill,
} from '../crossPromo';

/**
 * Battle-tested Capacitor 9 iOS Platform Adapter.
 * - Persists saves cleanly to native iOS UserDefaults via @capacitor/preferences
 * - Hides StatusBar, hides SplashScreen on gameReady(), and fires ATT + AdMob init ~450ms AFTER SplashScreen.hide()
 * - Provides deferred native Taptic Engine haptics (@capacitor/haptics) off the animation frame
 * - Integrates AdMob (Interstitial with 120s launch grace & cooldown, Rewarded granting ONLY on Rewarded event)
 * - Automatically falls back safely when previewing the iOS build in a desktop browser
 */

const GOOGLE_TEST_IOS_INTERSTITIAL = 'ca-app-pub-3940256099942544/4411468910';
const GOOGLE_TEST_IOS_REWARDED = 'ca-app-pub-3940256099942544/1712485313';
const GOOGLE_TEST_ANDROID_INTERSTITIAL = 'ca-app-pub-3940256099942544/1033173712';
const GOOGLE_TEST_ANDROID_REWARDED = 'ca-app-pub-3940256099942544/5224354917';

export class IosCapacitorPlatformAdapter implements PlatformAdapter {
  readonly target = 'ios' as const;

  private config: PlatformKitConfig;
  private initialized = false;
  private readySent = false;
  private isNative = false;
  private isAndroid = false;
  private platformPaused = false;
  private platformAudioEnabled = true;
  private adMobReady = false;
  private adMobInitializing = false;
  private adListenersBound = false;
  private privacyOptionsRequired = false;
  private privacyOptionsBusy = false;
  private interstitialLoaded = false;
  private rewardedLoaded = false;
  private rewardedBusy = false;
  private interstitialPreloadPromise: Promise<boolean> | null = null;
  private rewardedPreloadPromise: Promise<boolean> | null = null;
  private interstitialRetryAttempt = 0;
  private rewardedRetryAttempt = 0;
  private interstitialRetryTimer: number | null = null;
  private rewardedRetryTimer: number | null = null;
  private lastRewardedLoadFailAt = 0;
  private lastRewardedLoadErrorCode = '';
  private lastRewardedLoadError = '';
  private billingInitialized = false;
  private billingLoading = false;
  private billingLastAttemptAt = 0;
  private billingBusy = false;
  private billingListenerBound = false;
  private handledTxIds = new Set<string>();
  private priceMap = new Map<string, string>();
  private splashActive = false;
  private gameplayActive = false;
  private crossPromoMounted = false;
  private studioSplash = new IkemotoStudioSplash();
  private telemetryClient: SupabaseTelemetryClient | null = null;
  // Full launch warmup grace window so players never see an interstitial right after opening the app
  private lastInterstitialAt = Date.now();
  private pauseListeners: Array<(paused: boolean) => void> = [];
  private audioListeners: Array<(enabled: boolean) => void> = [];
  private transactionUpdatedListeners: Array<(productId: string, transactionId?: string) => void> = [];
  private backButtonHandler: (() => boolean) | null = null;
  private interstitialDismissResolve: (() => void) | null = null;

  constructor(config: PlatformKitConfig) {
    this.config = config;
    const minDelaySec = config.iosInterstitialMinDelaySec ?? 60;
    const warmupSec = Math.min(minDelaySec, 45);
    this.lastInterstitialAt = Date.now() - (minDelaySec - warmupSec) * 1000;
  }

  private get interstitialId(): string {
    if (this.isAndroid) {
      return (
        this.config.androidAdMob?.interstitialAdId ||
        import.meta.env.VITE_ADMOB_ANDROID_INTERSTITIAL_ID ||
        GOOGLE_TEST_ANDROID_INTERSTITIAL
      );
    }
    return (
      this.config.iosAdMob?.interstitialAdId ||
      import.meta.env.VITE_ADMOB_IOS_INTERSTITIAL_ID ||
      GOOGLE_TEST_IOS_INTERSTITIAL
    );
  }

  private get rewardedId(): string {
    if (this.isAndroid) {
      return (
        this.config.androidAdMob?.rewardedAdId ||
        import.meta.env.VITE_ADMOB_ANDROID_REWARDED_ID ||
        GOOGLE_TEST_ANDROID_REWARDED
      );
    }
    return (
      this.config.iosAdMob?.rewardedAdId ||
      import.meta.env.VITE_ADMOB_IOS_REWARDED_ID ||
      GOOGLE_TEST_IOS_REWARDED
    );
  }

  private get isTestingAds(): boolean {
    const cfg = this.isAndroid ? this.config.androidAdMob : this.config.iosAdMob;
    if (typeof cfg?.initializeForTesting === 'boolean') {
      return cfg.initializeForTesting;
    }
    return (
      this.interstitialId.startsWith('ca-app-pub-3940256099942544/') ||
      this.rewardedId.startsWith('ca-app-pub-3940256099942544/')
    );
  }

  private setPausedAndAudio(paused: boolean, audioEnabled: boolean): void {
    if (this.platformPaused !== paused) {
      this.platformPaused = paused;
      for (const fn of this.pauseListeners) fn(this.platformPaused);
    }
    if (this.platformAudioEnabled !== audioEnabled) {
      this.platformAudioEnabled = audioEnabled;
      for (const fn of this.audioListeners) fn(this.platformAudioEnabled);
    }
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.isNative = Capacitor.isNativePlatform();
    this.isAndroid = Capacitor.getPlatform() === 'android';

    const telUrl =
      this.config.iosTelemetry?.supabaseUrl || import.meta.env.VITE_TELEMETRY_SUPABASE_URL || '';
    const telKey =
      this.config.iosTelemetry?.supabasePublishableKey || import.meta.env.VITE_TELEMETRY_SUPABASE_KEY || '';
    const telEnabled = this.isNative || import.meta.env.VITE_TELEMETRY_DEBUG_WEB === 'true';

    this.telemetryClient = new SupabaseTelemetryClient({
      url: telUrl,
      publishableKey: telKey,
      appId: this.config.appId || 'unbolt',
      appVersion: this.config.gameVersion,
      platform: this.isAndroid ? 'android' : 'ios',
      enabled: telEnabled,
      getDeviceType: () => this.getDeviceType(),
      getLocale: () => this.getLanguage(),
    });
    void this.telemetryClient.init();

    if (this.isNative) {
      this.splashActive = true;
      this.studioSplash.mountBackdrop();
      // Hold game BGM & simulation until the Ikemoto Systems CRT logo splash finishes
      this.setPausedAndAudio(true, false);

      try {
        await StatusBar.hide();
      } catch {
        // ignore if unsupported on device
      }

      // Hand off from native LaunchScreen to our matching CRT overlay immediately so
      // the logo reveal + signature chime overlap with Three.js / asset boot underneath.
      requestAnimationFrame(() => {
        void SplashScreen.hide({ fadeOutDuration: 80 })
          .catch(() => {})
          .finally(() => {
            this.studioSplash.startReveal();
          });
      });

      App.addListener('appStateChange', ({ isActive }) => {
        this.telemetryClient?.handleAppStateChange(isActive);
        if (isActive && this.billingBusy) {
          checkoutOverlay.markConfirming();
        }
        if (this.splashActive) return;
        this.setPausedAndAudio(!isActive, isActive);
        if (isActive && this.adMobReady && navigator.onLine) {
          if (!this.rewardedLoaded && !this.rewardedPreloadPromise && this.rewardedRetryTimer === null) {
            this.rewardedRetryAttempt = 0;
            void this.preloadRewarded();
          }
          if (!this.interstitialLoaded && !this.interstitialPreloadPromise && this.interstitialRetryTimer === null) {
            this.interstitialRetryAttempt = 0;
            void this.preloadInterstitial();
          }
        }
        if (isActive && !this.platformPaused && this.platformAudioEnabled) {
          for (const fn of this.audioListeners) fn(true);
        }
      });

      if (this.isAndroid) {
        App.addListener('backButton', () => {
          if (isCrossPromoModalOpen()) {
            closeCrossPromoShelf();
            return;
          }
          if (this.backButtonHandler && this.backButtonHandler()) {
            return;
          }
          void App.minimizeApp().catch(() => {});
        });
      }
    }

    this.initialized = true;
  }

  isPrivacyOptionsRequired(): boolean {
    return this.isNative && this.privacyOptionsRequired;
  }

  async showPrivacyOptionsForm(): Promise<boolean> {
    if (!this.isNative || this.privacyOptionsBusy) return false;
    this.privacyOptionsBusy = true;
    this.setPausedAndAudio(true, false);
    try {
      await AdMob.showPrivacyOptionsForm();
      const refreshed = await AdMob.requestConsentInfo().catch(() => null);
      if (refreshed) {
        this.privacyOptionsRequired =
          String(refreshed.privacyOptionsRequirementStatus) === 'REQUIRED';
        if (refreshed.canRequestAds && !this.adMobReady) {
          void this.initAdMob();
        }
      }
      this.telemetryClient?.track('ump_privacy_options_updated', {
        privacy_options_required: this.privacyOptionsRequired,
      });
      return true;
    } catch {
      return false;
    } finally {
      this.privacyOptionsBusy = false;
      this.setPausedAndAudio(false, true);
    }
  }

  private async initAdMob(): Promise<void> {
    if (this.adMobReady || this.adMobInitializing) return;
    this.adMobInitializing = true;
    try {
      // 1. Google UMP consent flow (required for EEA, UK, and Switzerland before requesting ads)
      let canRequestAds = true;
      try {
        let consentInfo = await AdMob.requestConsentInfo();
        this.privacyOptionsRequired =
          String(consentInfo.privacyOptionsRequirementStatus) === 'REQUIRED';

        if (
          consentInfo.isConsentFormAvailable &&
          consentInfo.status === AdmobConsentStatus.REQUIRED
        ) {
          this.setPausedAndAudio(true, false);
          try {
            consentInfo = await AdMob.showConsentForm();
          } finally {
            this.setPausedAndAudio(false, true);
          }
          this.privacyOptionsRequired =
            String(consentInfo.privacyOptionsRequirementStatus) === 'REQUIRED';
        }

        if (typeof consentInfo.canRequestAds === 'boolean') {
          canRequestAds = consentInfo.canRequestAds;
        }
        this.telemetryClient?.track('ump_consent_resolved', {
          status: consentInfo.status,
          can_request_ads: canRequestAds,
          privacy_options_required: this.privacyOptionsRequired,
        });
      } catch {
        // Non-EEA / offline / transient UMP failure: continue gracefully
        canRequestAds = true;
      }

      // 2. Request iOS App Tracking Transparency authorization once the app is active and visible (iOS only)
      if (!this.isAndroid) {
        const tracking = await AdMob.trackingAuthorizationStatus().catch(() => null);
        if (tracking && tracking.status === 'notDetermined') {
          await AdMob.requestTrackingAuthorization().catch(() => {});
          // iOS ATT dialog interrupts WKWebView AudioContext; explicitly trigger audio recovery once dismissed
          if (!this.splashActive && !this.platformPaused && this.platformAudioEnabled) {
            for (const fn of this.audioListeners) fn(true);
          }
        }
      }

      if (!canRequestAds) {
        this.adMobReady = false;
        return;
      }

      const adCfg = this.isAndroid ? this.config.androidAdMob : this.config.iosAdMob;
      await AdMob.initialize({
        testingDevices: adCfg?.testingDevices ?? [],
        initializeForTesting: this.isTestingAds,
      });

      this.adMobReady = true;

      if (!this.adListenersBound) {
        this.adListenersBound = true;
        AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
          this.interstitialLoaded = true;
        });
        AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
          this.interstitialLoaded = false;
          this.setPausedAndAudio(true, false);
        });
        AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
          this.setPausedAndAudio(false, true);
          this.resolveInterstitialWait();
          void this.preloadInterstitial();
        });
        AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => {
          this.interstitialLoaded = false;
        });
        AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => {
          this.setPausedAndAudio(false, true);
          this.resolveInterstitialWait();
          void this.preloadInterstitial();
        });

        AdMob.addListener(RewardAdPluginEvents.Loaded, () => {
          this.rewardedLoaded = true;
        });
        AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
          this.rewardedLoaded = false;
        });
      }

      window.setTimeout(() => {
        void this.preloadRewarded();
      }, 800);
      window.setTimeout(() => {
        void this.preloadInterstitial();
      }, 2500);
    } catch {
      this.adMobReady = false;
    } finally {
      this.adMobInitializing = false;
    }
  }

  private extractAdError(err: unknown): { code: string; message: string } {
    if (err && typeof err === 'object') {
      const rec = err as { code?: unknown; message?: unknown };
      const code = rec.code !== undefined && rec.code !== null ? String(rec.code) : '';
      const message =
        typeof rec.message === 'string' && rec.message
          ? rec.message
          : err instanceof Error
            ? err.message
            : String(err);
      return { code, message: message.slice(0, 140) };
    }
    return { code: '', message: err ? String(err).slice(0, 140) : '' };
  }

  private isRewardedCancelledError(code: string, message: string): boolean {
    return code === 'REWARDED_AD_CANCELLED' || /cancel|dismiss/i.test(message);
  }

  private scheduleInterstitialRetry(): void {
    if (!this.adMobReady || !navigator.onLine) return;
    if (this.interstitialRetryTimer !== null || this.interstitialRetryAttempt >= 5) return;
    const delays = [8_000, 20_000, 45_000, 90_000, 120_000];
    const delayMs = delays[Math.min(this.interstitialRetryAttempt, delays.length - 1)];
    this.interstitialRetryTimer = window.setTimeout(() => {
      this.interstitialRetryTimer = null;
      void this.preloadInterstitial();
    }, delayMs);
  }

  private scheduleRewardedRetry(): void {
    if (!this.adMobReady || !navigator.onLine) return;
    if (this.rewardedRetryTimer !== null || this.rewardedRetryAttempt >= 5) return;
    const delays = [8_000, 20_000, 45_000, 90_000, 120_000];
    const delayMs = delays[Math.min(this.rewardedRetryAttempt, delays.length - 1)];
    this.rewardedRetryTimer = window.setTimeout(() => {
      this.rewardedRetryTimer = null;
      void this.preloadRewarded();
    }, delayMs);
  }

  private preloadInterstitial(): Promise<boolean> {
    if (!this.adMobReady || !navigator.onLine) return Promise.resolve(false);
    if (this.interstitialPreloadPromise) return this.interstitialPreloadPromise;
    if (this.interstitialRetryTimer !== null) {
      window.clearTimeout(this.interstitialRetryTimer);
      this.interstitialRetryTimer = null;
    }
    this.interstitialPreloadPromise = (async () => {
      try {
        await AdMob.prepareInterstitial({
          adId: this.interstitialId,
          isTesting: this.isTestingAds,
        });
        this.interstitialLoaded = true;
        this.interstitialRetryAttempt = 0;
        return true;
      } catch (err) {
        this.interstitialLoaded = false;
        this.interstitialRetryAttempt += 1;
        const { code, message } = this.extractAdError(err);
        this.telemetryClient?.track('ad_interstitial_load_failed', {
          error_code: code || 'unknown',
          error: message || 'load_failed',
          attempt: this.interstitialRetryAttempt,
        });
        void code;
        void message;
        this.scheduleInterstitialRetry();
        return false;
      } finally {
        this.interstitialPreloadPromise = null;
      }
    })();
    return this.interstitialPreloadPromise;
  }

  private preloadRewarded(): Promise<boolean> {
    if (!this.adMobReady || !navigator.onLine) return Promise.resolve(false);
    if (this.rewardedPreloadPromise) return this.rewardedPreloadPromise;
    if (this.rewardedRetryTimer !== null) {
      window.clearTimeout(this.rewardedRetryTimer);
      this.rewardedRetryTimer = null;
    }
    this.rewardedPreloadPromise = (async () => {
      try {
        await AdMob.prepareRewardVideoAd({
          adId: this.rewardedId,
          isTesting: this.isTestingAds,
        });
        this.rewardedLoaded = true;
        this.rewardedRetryAttempt = 0;
        this.lastRewardedLoadFailAt = 0;
        this.lastRewardedLoadErrorCode = '';
        this.lastRewardedLoadError = '';
        return true;
      } catch (err) {
        this.rewardedLoaded = false;
        this.rewardedRetryAttempt += 1;
        this.lastRewardedLoadFailAt = Date.now();
        const { code, message } = this.extractAdError(err);
        this.lastRewardedLoadErrorCode = code || 'unknown';
        this.lastRewardedLoadError = message || 'load_failed';
        this.telemetryClient?.track('ad_rewarded_load_failed', {
          error_code: this.lastRewardedLoadErrorCode,
          error: this.lastRewardedLoadError,
          attempt: this.rewardedRetryAttempt,
        });
        this.scheduleRewardedRetry();
        return false;
      } finally {
        this.rewardedPreloadPromise = null;
      }
    })();
    return this.rewardedPreloadPromise;
  }

  getLanguage(): string {
    const navLang = navigator.language || 'en';
    return navLang.trim().toLowerCase() || 'en';
  }

  getDeviceType(): DeviceType {
    const isIpad =
      /iPad/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && Math.min(window.innerWidth, window.innerHeight) >= 740);
    return isIpad ? 'tablet' : 'mobile';
  }

  isTouchDevice(): boolean {
    return true;
  }

  isPlatformAudioEnabled(): boolean {
    return this.platformAudioEnabled;
  }

  isPlatformPaused(): boolean {
    return this.platformPaused;
  }

  isRewardedSupported(): boolean {
    if (!this.isNative) return true;
    return this.adMobReady && this.rewardedLoaded && navigator.onLine;
  }

  isInterstitialSupported(): boolean {
    if (!this.isNative) return false;
    return this.adMobReady && navigator.onLine;
  }

  onPauseStateChange(cb: (paused: boolean) => void): void {
    this.pauseListeners.push(cb);
  }

  onAudioStateChange(cb: (enabled: boolean) => void): void {
    this.audioListeners.push(cb);
  }

  setLoadingProgress(_percent: number): void {
    // Native iOS SplashScreen covers initial load until gameReady()
  }

  gameReady(): void {
    if (this.readySent) return;
    this.readySent = true;
    this.telemetryClient?.track('game_ready');
    if (this.isNative) {
      void this.studioSplash.markGameReady().finally(() => {
        this.splashActive = false;
        this.setPausedAndAudio(false, true);
        if (!this.crossPromoMounted) {
          this.crossPromoMounted = true;
          initCrossPromo({
            sourceAppId: 'furtified',
            getLanguage: () => this.getLanguage(),
            onTrack: (ev, props) => this.telemetryClient?.track(ev, props),
            onOpen: () => this.setPausedAndAudio(true, false),
            onClose: () => this.setPausedAndAudio(false, true),
          });
          mountFloatingCrossPromoPill({
            isVisible: () =>
              !this.splashActive &&
              !this.gameplayActive &&
              !this.platformPaused &&
              !this.rewardedBusy &&
              !this.billingBusy,
            corner: 'bottom-left',
            offsetX: 12,
            offsetY: 12,
          });
        }
        // Delay ATT + AdMob + StoreKit/Play Billing init until after the studio splash clears & first game screen is active
        window.setTimeout(() => {
          void this.initAdMob();
          void this.initBilling();
        }, 350);
        // Stagger initial telemetry upload so it never competes with boot or AdMob init
        this.telemetryClient?.scheduleInitialFlush(3000);
      });
    } else {
      this.telemetryClient?.scheduleInitialFlush(1500);
    }
  }

  sendLifecycle(msg: LifecycleMessage, _params?: Record<string, string>): void {
    if (msg === 'level_started') this.gameplayActive = true;
    else if (msg === 'level_completed' || msg === 'level_failed') this.gameplayActive = false;
    // Lifecycle milestones are already sent as structured events via sendAnalytics()
  }

  sendAnalytics(eventName: string, data?: Record<string, string | number | boolean>): void {
    if (eventName === 'level_started' || eventName === 'run_started' || eventName === 'dive_started') {
      this.gameplayActive = true;
    } else if (
      eventName === 'level_completed' ||
      eventName === 'level_failed' ||
      eventName === 'run_ended' ||
      eventName === 'dive_completed'
    ) {
      this.gameplayActive = false;
    }
    this.telemetryClient?.track(eventName, data);
  }

  async storageGet(keys: string[]): Promise<Array<string | null>> {
    return Promise.all(
      keys.map(async (key) => {
        try {
          const { value } = await Preferences.get({ key });
          return value ?? null;
        } catch {
          return null;
        }
      })
    );
  }

  async storageSet(keys: string[], values: string[]): Promise<void> {
    await Promise.all(
      keys.map(async (key, i) => {
        try {
          await Preferences.set({ key, value: values[i] ?? '' });
        } catch {
          // ignore
        }
      })
    );
  }

  private resolveInterstitialWait(): void {
    const fn = this.interstitialDismissResolve;
    this.interstitialDismissResolve = null;
    fn?.();
  }

  setBackButtonHandler(handler: () => boolean): void {
    this.backButtonHandler = handler;
  }

  onTransactionUpdated(cb: (productId: string, transactionId?: string) => void): void {
    this.transactionUpdatedListeners.push(cb);
  }

  async showInterstitial(placement = 'game_over'): Promise<void> {
    if (!this.isNative || !this.adMobReady || !navigator.onLine) return;
    const minDelayMs = (this.config.iosInterstitialMinDelaySec ?? 120) * 1000;
    const now = Date.now();
    if (now - this.lastInterstitialAt < minDelayMs) return;

    if (!this.interstitialLoaded) {
      this.telemetryClient?.track('ad_interstitial_not_ready', { placement });
      void this.preloadInterstitial();
      return;
    }

    this.lastInterstitialAt = now;
    this.telemetryClient?.track('ad_interstitial_shown', { placement });

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        if (this.interstitialDismissResolve === finish) {
          this.interstitialDismissResolve = null;
        }
        resolve();
      };
      this.interstitialDismissResolve = finish;
      const timer = window.setTimeout(finish, 15000);

      void AdMob.showInterstitial().catch(() => {
        this.telemetryClient?.track('ad_interstitial_failed', { placement });
        this.setPausedAndAudio(false, true);
        void this.preloadInterstitial();
        finish();
      });
    });
  }

  async showRewarded(placement = 'bonus_coins'): Promise<boolean> {
    if (this.rewardedBusy) return false;
    if (!this.isNative) {
      return true;
    }
    if (!this.adMobReady || !navigator.onLine) return false;

    this.rewardedBusy = true;
    try {
      if (!this.rewardedLoaded) {
        // Debounce rapid taps after a fresh load failure so players cannot spam AdMob / telemetry
        if (Date.now() - this.lastRewardedLoadFailAt >= 2500) {
          this.rewardedRetryAttempt = 0;
          await this.preloadRewarded();
        }
      }
      if (!this.rewardedLoaded) {
        this.telemetryClient?.track('ad_rewarded_failed', {
          placement: placement,
          reason: 'not_loaded',
          ...(this.lastRewardedLoadErrorCode ? { error_code: this.lastRewardedLoadErrorCode } : {}),
          ...(this.lastRewardedLoadError ? { error: this.lastRewardedLoadError } : {}),
        });
        return false;
      }

      this.rewardedLoaded = false;
      this.setPausedAndAudio(true, false);
      this.telemetryClient?.track('ad_rewarded_started', { placement: placement });

      return await new Promise<boolean>((resolve) => {
        let rewarded = false;
        let showed = false;
        let settled = false;
        const handles: Array<{ remove: () => Promise<void> }> = [];
        let showStartTimer: number | null = null;
        let showCeilingTimer: number | null = null;

        const finish = (
          ok: boolean,
          outcome: 'completed' | 'dismissed' | 'failed',
          reason?: string,
          errorCode?: string,
          errorMsg?: string
        ) => {
          if (settled) return;
          settled = true;
          if (showStartTimer !== null) {
            window.clearTimeout(showStartTimer);
            showStartTimer = null;
          }
          if (showCeilingTimer !== null) {
            window.clearTimeout(showCeilingTimer);
            showCeilingTimer = null;
          }
          for (const h of handles) void h.remove().catch(() => {});
          this.setPausedAndAudio(false, true);
          this.rewardedRetryAttempt = 0;
          void this.preloadRewarded();
          this.telemetryClient?.track(`ad_rewarded_${outcome}`, {
            placement: placement,
            ...(reason ? { reason } : {}),
            ...(errorCode ? { error_code: errorCode } : {}),
            ...(errorMsg ? { error: errorMsg.slice(0, 140) } : {}),
          });
          resolve(ok);
        };

        const armCeilingTimer = () => {
          if (showStartTimer !== null) {
            window.clearTimeout(showStartTimer);
            showStartTimer = null;
          }
          if (showCeilingTimer === null) {
            // Generous 180s ceiling only while the full-screen ad is actively presented (covers 60s+ video + playable endcard pods)
            showCeilingTimer = window.setTimeout(
              () => finish(rewarded, rewarded ? 'completed' : 'failed', rewarded ? undefined : 'show_timeout'),
              180_000
            );
          }
        };

        // Short 15s guard ONLY waiting for the ad presentation to begin; cancelled as soon as Showed or Rewarded fires
        showStartTimer = window.setTimeout(() => {
          if (!showed && !rewarded) {
            finish(false, 'failed', 'start_timeout');
          }
        }, 15_000);

        void Promise.all([
          AdMob.addListener(RewardAdPluginEvents.Showed, () => {
            showed = true;
            armCeilingTimer();
          }),
          AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
            rewarded = true;
            showed = true;
            armCeilingTimer();
          }),
          AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
            finish(rewarded, rewarded ? 'completed' : 'dismissed');
          }),
          AdMob.addListener(RewardAdPluginEvents.FailedToShow, (err) => {
            const { code, message } = this.extractAdError(err);
            finish(false, 'failed', 'failed_to_show', code || undefined, message || undefined);
          }),
        ]).then((listeners) => {
          handles.push(...listeners);
          void AdMob.showRewardVideoAd()
            .then((item) => {
              if (item && typeof item === 'object' && ('amount' in item || 'type' in item)) {
                rewarded = true;
                showed = true;
                armCeilingTimer();
              }
            })
            .catch((err) => {
              if (rewarded) {
                finish(true, 'completed');
                return;
              }
              const { code, message } = this.extractAdError(err);
              if (this.isRewardedCancelledError(code, message)) {
                finish(false, 'dismissed');
              } else {
                finish(false, 'failed', 'show_rejected', code || undefined, message || undefined);
              }
            });
        });
      });
    } finally {
      this.rewardedBusy = false;
    }
  }

  private isValidPurchasedTransaction(tx: Transaction | null | undefined): tx is Transaction {
    if (!tx?.productIdentifier) return false;
    if (tx.verificationError || tx.revocationDate) return false;
    if (!this.isAndroid && tx.isActive === false) return false;
    if (this.isAndroid && tx.purchaseState !== undefined && tx.purchaseState !== '1') return false;
    return true;
  }

  private withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: number | null = null;
    return new Promise<T>((resolve, reject) => {
      timer = window.setTimeout(() => reject(new Error(`${label} timed out`)), ms);
      promise.then(
        (val) => {
          if (timer !== null) window.clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          if (timer !== null) window.clearTimeout(timer);
          reject(err);
        }
      );
    });
  }

  private async handleRecoveredTransaction(tx: Transaction, finishIfNeeded: boolean): Promise<void> {
    if (!this.isValidPurchasedTransaction(tx)) return;
    const txId = tx.transactionId || tx.purchaseToken || '';
    if (txId && this.handledTxIds.has(txId)) return;
    if (txId) this.handledTxIds.add(txId);
    for (const cb of this.transactionUpdatedListeners) {
      try {
        cb(tx.productIdentifier, txId || undefined);
      } catch {
        // ignore listener error
      }
    }
    this.telemetryClient?.track('iap_transaction_recovered', { product_id: tx.productIdentifier });
    if (!this.isAndroid && (finishIfNeeded || tx.needsFinish) && tx.transactionId) {
      await this.withTimeout(
        NativePurchases.finishTransaction({ transactionId: tx.transactionId }),
        8_000,
        'finish_transaction'
      ).catch(() => {});
    }
  }

  private isTransientAndroidBillingError(err: unknown): boolean {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '').toUpperCase()
        : '';
    const msg = (err instanceof Error ? err.message : String(err)).toUpperCase();
    return (
      code === 'BILLING_SETUP_TIMEOUT' ||
      code === 'BILLING_SETUP_FAILED' ||
      code === 'SERVICE_DISCONNECTED' ||
      code === 'SERVICE_UNAVAILABLE' ||
      code === 'NETWORK_ERROR' ||
      /TIMED?\s*OUT|DISCONNECTED|SERVICE_UNAVAILABLE|NETWORK_ERROR|SETUP_FAILED/.test(msg)
    );
  }

  private async initBilling(force = false): Promise<boolean> {
    if (!this.isNative || this.billingLoading) return false;
    const products = this.config.billingProducts ?? [];
    if (products.length === 0) return false;
    if (this.billingInitialized && this.priceMap.size >= products.length && !force) return false;
    const now = Date.now();
    if (!force && now - this.billingLastAttemptAt < 4000) return false;

    this.billingLoading = true;
    this.billingLastAttemptAt = now;
    const prevCount = this.priceMap.size;
    try {
      // On Android, @capgo/native-purchases tears down BillingClient on every call with a 5s bind timeout.
      // Skip redundant isBillingSupported() cold-bind on Android and go straight to getProducts().
      if (!this.isAndroid) {
        const { isBillingSupported } = await this.withTimeout(
          NativePurchases.isBillingSupported(),
          10_000,
          'billing_supported'
        );
        if (!isBillingSupported) return false;
      }

      if (!this.billingListenerBound && typeof NativePurchases.addListener === 'function') {
        this.billingListenerBound = true;
        void NativePurchases.addListener('transactionUpdated', (tx: Transaction) => {
          void this.handleRecoveredTransaction(tx, Boolean(tx.needsFinish));
        }).catch(() => {});
      }

      const queryProducts = () =>
        this.withTimeout(
          NativePurchases.getProducts({
            productIdentifiers: products.map((p) => p.id),
            productType: PURCHASE_TYPE.INAPP,
          }),
          12_000,
          'get_products'
        );
      let res;
      try {
        res = await queryProducts();
      } catch (firstErr) {
        if (!this.isTransientAndroidBillingError(firstErr)) throw firstErr;
        await new Promise((r) => window.setTimeout(r, 800));
        res = await queryProducts();
      }
      for (const item of res.products ?? []) {
        if (item.identifier && item.priceString) {
          this.priceMap.set(item.identifier, item.priceString);
        }
      }
      if (this.priceMap.size > 0) {
        this.billingInitialized = true;
      }
      if (prevCount === 0) {
        this.telemetryClient?.track('iap_catalog_loaded', {
          loaded_count: this.priceMap.size,
          expected_count: products.length,
        });
      }

      try {
        const { transactions } = await this.withTimeout(
          NativePurchases.getUnfinishedTransactions(),
          8_000,
          'unfinished_transactions'
        );
        for (const tx of transactions ?? []) {
          await this.handleRecoveredTransaction(tx, true);
        }
      } catch {
        // Ignore if unsupported on older OS/store states
      }

      return this.priceMap.size > prevCount;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.telemetryClient?.track('iap_catalog_failed', { error: msg.slice(0, 120) });
      // Fall back to configured fallbackPrice strings cleanly and retry if user reconnects
      return false;
    } finally {
      this.billingLoading = false;
    }
  }

  async refreshBillingProducts(): Promise<boolean> {
    const expected = this.config.billingProducts?.length ?? 0;
    if (!this.isNative || (expected > 0 && this.priceMap.size >= expected)) return false;
    return this.initBilling(true);
  }

  isBillingSupported(): boolean {
    return true;
  }

  getPrivacyPolicyUrl(): string {
    return 'https://www.ikemotosystems.com/privacy/';
  }

  getLocalizedPrice(productId: string, fallbackPrice: string): string {
    return this.priceMap.get(productId) ?? fallbackPrice;
  }

  async purchaseProduct(product: BillingProductInput): Promise<BillingPurchaseResult> {
    if (this.billingBusy) {
      return { success: false, error: 'Purchase already in progress' };
    }
    if (!this.isNative) {
      return {
        success: true,
        transactionId: `web_sandbox_${Date.now()}`,
      };
    }

    this.billingBusy = true;
    this.setPausedAndAudio(true, false);
    let overlayOutcome: CheckoutOutcome = 'error';
    checkoutOverlay.show('purchase', this.getLanguage());
    try {
      // On Android, NativePurchases.purchaseProduct() queries Play directly for this SKU;
      // skipping initBilling(true) cuts 3 sequential 5s-timeout BillingClient cold-binds down to 1.
      if (!this.isAndroid) {
        const expected = this.config.billingProducts?.length ?? 0;
        if (!this.billingInitialized || this.priceMap.size < expected) {
          await this.initBilling(true);
        }
      }
      const invokePurchase = () =>
        this.withTimeout(
          NativePurchases.purchaseProduct({
            productIdentifier: product.id,
            productType: PURCHASE_TYPE.INAPP,
            quantity: 1,
            ...(this.isAndroid
              ? {
                  isConsumable: product.isConsumable,
                  autoAcknowledgePurchases: true,
                }
              : {}),
          }),
          90_000,
          'purchase_product'
        );
      let tx;
      try {
        tx = await invokePurchase();
      } catch (firstErr) {
        if (!this.isTransientAndroidBillingError(firstErr)) throw firstErr;
        await new Promise((r) => window.setTimeout(r, 800));
        tx = await invokePurchase();
      }
      if (tx?.verificationError) {
        this.telemetryClient?.track('iap_purchase_failed', {
          product_id: product.id,
          error_code: 'verification_failed',
          error: tx.verificationError.slice(0, 140),
        });
        overlayOutcome = 'error';
        return { success: false, error: tx.verificationError };
      }
      if (this.isAndroid && tx?.purchaseState === '0') {
        this.telemetryClient?.track('iap_purchase_pending', { product_id: product.id });
        overlayOutcome = 'pending';
        return {
          success: false,
          pending: true,
          error: 'Purchase pending approval',
        };
      }
      const androidStateOk =
        !this.isAndroid || tx?.purchaseState === undefined || tx.purchaseState === '1';
      const iosStateOk = this.isAndroid || tx?.isActive !== false;
      const txId = tx?.transactionId || tx?.purchaseToken || '';
      const ok = Boolean(txId && androidStateOk && iosStateOk);
      if (ok) {
        this.handledTxIds.add(txId);
        if (!this.isAndroid && tx?.needsFinish && tx.transactionId) {
          await this.withTimeout(
            NativePurchases.finishTransaction({ transactionId: tx.transactionId }),
            8_000,
            'finish_transaction'
          ).catch(() => {});
        }
        this.telemetryClient?.track('iap_purchase_success', { product_id: product.id });
        overlayOutcome = 'success';
      }
      return {
        success: ok,
        transactionId: txId || undefined,
      };
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const msg = err instanceof Error ? err.message : String(err);
      const cancelled = code === 'USER_CANCELED' || /cancel/i.test(msg);
      const pending = code === 'PURCHASE_PENDING' || /pending/i.test(msg);
      const alreadyOwned = code === 'ITEM_ALREADY_OWNED' || /already.?owned/i.test(msg);
      const evName = cancelled
        ? 'iap_purchase_cancelled'
        : pending
          ? 'iap_purchase_pending'
          : alreadyOwned
            ? 'iap_already_owned'
            : 'iap_purchase_failed';
      this.telemetryClient?.track(evName, {
        product_id: product.id,
        error_code: code || 'unknown',
        ...(evName === 'iap_purchase_failed' ? { error: msg.slice(0, 140) } : {}),
      });
      overlayOutcome = cancelled ? 'cancelled' : pending ? 'pending' : alreadyOwned ? 'restored' : 'error';
      return {
        success: false,
        cancelled,
        pending,
        alreadyOwned,
        error: msg,
      };
    } finally {
      this.billingBusy = false;
      this.setPausedAndAudio(false, true);
      checkoutOverlay.finish(overlayOutcome);
    }
  }

  async restorePurchases(): Promise<string[]> {
    if (!this.isNative) return [];
    this.setPausedAndAudio(true, false);
    let overlayOutcome: CheckoutOutcome = 'error';
    checkoutOverlay.show('restore', this.getLanguage());
    try {
      const doRestore = () =>
        this.withTimeout(NativePurchases.restorePurchases(), 20_000, 'restore_purchases');
      try {
        await doRestore();
      } catch (firstErr) {
        if (!this.isTransientAndroidBillingError(firstErr)) throw firstErr;
        await new Promise((r) => window.setTimeout(r, 800));
        await doRestore();
      }
      const doGetPurchases = () =>
        this.withTimeout(
          NativePurchases.getPurchases(
            this.isAndroid
              ? { productType: PURCHASE_TYPE.INAPP }
              : { productType: PURCHASE_TYPE.INAPP, onlyCurrentEntitlements: true }
          ),
          15_000,
          'get_purchases'
        );
      let purchasesRes;
      try {
        purchasesRes = await doGetPurchases();
      } catch (firstErr) {
        if (!this.isTransientAndroidBillingError(firstErr)) throw firstErr;
        await new Promise((r) => window.setTimeout(r, 800));
        purchasesRes = await doGetPurchases();
      }
      const { purchases } = purchasesRes;
      const activeIds: string[] = [];
      for (const tx of purchases ?? []) {
        if (!this.isValidPurchasedTransaction(tx)) continue;
        const id = tx.productIdentifier;
        if (id && !activeIds.includes(id)) {
          activeIds.push(id);
        }
      }
      this.telemetryClient?.track('iap_restore', { restored_count: activeIds.length });
      overlayOutcome = activeIds.length > 0 ? 'restored' : 'none_found';
      return activeIds;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.telemetryClient?.track('iap_restore_failed', { error: msg.slice(0, 120) });
      return [];
    } finally {
      this.setPausedAndAudio(false, true);
      checkoutOverlay.finish(overlayOutcome);
    }
  }

  haptic(style: HapticStyle): void {
    if (!this.isNative) return;
    // Defer off the active animation frame so UIImpactFeedbackGenerator never stalls WebGL rendering
    window.setTimeout(() => {
      try {
        if (style === 'success') {
          void Haptics.notification({ type: NotificationType.Success });
        } else if (style === 'warning') {
          void Haptics.notification({ type: NotificationType.Warning });
        } else if (style === 'heavy') {
          void Haptics.impact({ style: ImpactStyle.Heavy });
        } else if (style === 'medium') {
          void Haptics.impact({ style: ImpactStyle.Medium });
        } else {
          void Haptics.impact({ style: ImpactStyle.Light });
        }
      } catch {
        // ignore
      }
    }, 0);
  }
}
