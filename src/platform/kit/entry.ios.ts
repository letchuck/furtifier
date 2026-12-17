import { soundEngine } from '../../game/audio';
import mobileBgmUrl from './furtified_bgm_mobile.mp3';
import { IosCapacitorPlatformAdapter } from './iosCapacitorAdapter';
import { PlatformAdapter, PlatformKitConfig } from './types';

// iOS/Android-only studio acoustic BGM & telemetry defaults (excluded from PlayGama `dist/` via build-time alias)
soundEngine.setMobileBgmUrl(mobileBgmUrl);
const DEFAULT_IOS_TELEMETRY_URL = 'https://dkhdzkxcsgpilatdcmsi.supabase.co';
const DEFAULT_IOS_TELEMETRY_KEY = 'sb_publishable_JtGb2EhI1xNSjpW-mHRmkg_D7QazRVa';

export function createAdapter(config: PlatformKitConfig): PlatformAdapter {
  const merged: PlatformKitConfig = {
    ...config,
    iosTelemetry: {
      supabaseUrl:
        config.iosTelemetry?.supabaseUrl ||
        import.meta.env.VITE_TELEMETRY_SUPABASE_URL ||
        DEFAULT_IOS_TELEMETRY_URL,
      supabasePublishableKey:
        config.iosTelemetry?.supabasePublishableKey ||
        import.meta.env.VITE_TELEMETRY_SUPABASE_KEY ||
        DEFAULT_IOS_TELEMETRY_KEY,
    },
  };
  return new IosCapacitorPlatformAdapter(merged);
}
