/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLATFORM?: string;
  readonly VITE_ADMOB_IOS_INTERSTITIAL_ID?: string;
  readonly VITE_ADMOB_IOS_REWARDED_ID?: string;
  readonly VITE_ADMOB_ANDROID_INTERSTITIAL_ID?: string;
  readonly VITE_ADMOB_ANDROID_REWARDED_ID?: string;
  readonly VITE_TELEMETRY_SUPABASE_URL?: string;
  readonly VITE_TELEMETRY_SUPABASE_KEY?: string;
  readonly VITE_TELEMETRY_DEBUG_WEB?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
