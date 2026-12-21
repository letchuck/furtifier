import { Capacitor, registerPlugin } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { DeviceType } from './types';

/**
 * Lightweight, privacy-first batched telemetry client for Ikemoto Systems mobile games (iOS + Android).
 * - Sends INSERT-only batches to Supabase PostgREST (`public.game_events`) using `sb_publishable_*`
 * - Uses a random per-install UUID in `@capacitor/preferences` (never touches IDFA / ATT / AAID)
 * - Buffers in memory, flushes every 20s / 15 events / on app background, persists offline queue
 * - Only imported by the native mobile adapter so PlayGama Web `dist/` remains 100% clean
 */

export type MobileTelemetryPlatform = 'ios' | 'android';

export interface SupabaseTelemetryConfig {
  url: string;
  publishableKey: string;
  appId: string;
  appVersion: string;
  platform?: MobileTelemetryPlatform;
  enabled: boolean;
  getDeviceType: () => DeviceType;
  getLocale: () => string;
}

interface StoredMeta {
  installId: string;
  firstSeenMs: number;
  sessionCount: number;
}

interface QueuedEventRow {
  app_id: string;
  platform: MobileTelemetryPlatform;
  app_version: string;
  install_id: string;
  session_id: string;
  event_name: string;
  device_type: DeviceType;
  locale: string;
  props: Record<string, string | number | boolean>;
  client_ts: string;
}

const META_KEY = 'ikesys_telemetry_meta_v1';
const QUEUE_KEY = 'ikesys_telemetry_queue_v1';
const FLUSH_INTERVAL_MS = 20_000;
const BATCH_TRIGGER_SIZE = 15;
const MAX_BATCH_SIZE = 40;
const MAX_QUEUE_SIZE = 120;
const SESSION_GAP_MS = 30 * 60 * 1000;
const MAX_PERF_SAMPLES_PER_SESSION = 12;

interface FirebaseBridgePluginApi {
  logEvent(opts: {
    name: string;
    params?: Record<string, string | number | boolean>;
  }): Promise<void>;
}

const FirebaseBridge = registerPlugin<FirebaseBridgePluginApi>('FirebaseBridge');
const FIREBASE_BLOCKED_EVENTS = new Set([
  'performance_sample',
  'session_start',
  'session_started',
  'session_end',
  'first_open',
  'ad_impression',
  'in_app_purchase',
  'app_update',
  'os_update',
  'screen_view',
  'user_engagement',
  'game_ready',
  'ump_consent_resolved',
]);

function forwardToFirebaseAnalytics(
  eventName: string,
  props: Record<string, string | number | boolean>
): void {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  if (
    !eventName ||
    FIREBASE_BLOCKED_EVENTS.has(eventName) ||
    eventName.startsWith('firebase_') ||
    eventName.startsWith('ga_') ||
    eventName.startsWith('google_')
  ) {
    return;
  }
  const fbName = eventName.slice(0, 40);
  if (!/^[a-z][a-z0-9_]*$/.test(fbName)) return;
  const cleanParams: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const [k, v] of Object.entries(props)) {
    if (count >= 25) break;
    const pk = k.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
    if (!/^[a-z][a-z0-9_]*$/.test(pk)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) {
      cleanParams[pk] = v;
      count += 1;
    } else if (typeof v === 'boolean') {
      cleanParams[pk] = v;
      count += 1;
    } else if (typeof v === 'string') {
      cleanParams[pk] = v.length > 100 ? v.slice(0, 100) : v;
      count += 1;
    }
  }
  void FirebaseBridge.logEvent({ name: fbName, params: cleanParams }).catch(() => {});
}

function generateUuidV4(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fallback below
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function sanitizeEventName(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : null;
}

function sanitizeLocale(raw: string): string {
  const cleaned = (raw || 'en').trim().toLowerCase().slice(0, 16);
  return cleaned.length > 0 ? cleaned : 'en';
}

function sanitizeProps(
  data?: Record<string, string | number | boolean>
): Record<string, string | number | boolean> {
  if (!data) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === 'number') {
      if (Number.isFinite(v)) out[k] = v;
    } else if (typeof v === 'boolean') {
      out[k] = v;
    } else if (typeof v === 'string') {
      out[k] = v.length > 200 ? v.slice(0, 200) : v;
    }
  }
  return out;
}

export class SupabaseTelemetryClient {
  private readonly cfg: SupabaseTelemetryConfig;
  private readonly endpoint: string;
  private readonly enabled: boolean;

  private meta: StoredMeta | null = null;
  private sessionId = generateUuidV4();
  private perfSamplesThisSession = 0;
  private backgroundedAtMs = 0;

  private queue: QueuedEventRow[] = [];
  private pendingBeforeInit: Array<{
    eventName: string;
    props: Record<string, string | number | boolean>;
    clientTs: string;
  }> = [];

  private initialized = false;
  private flushing = false;
  private flushTimer: number | null = null;

  constructor(cfg: SupabaseTelemetryConfig) {
    this.cfg = cfg;
    const base = cfg.url.trim().replace(/\/+$/, '');
    this.endpoint = base ? `${base}/rest/v1/game_events` : '';
    this.enabled = Boolean(cfg.enabled && this.endpoint && cfg.publishableKey.trim() && cfg.appId.trim());
  }

  async init(): Promise<void> {
    if (!this.enabled || this.initialized) return;

    const now = Date.now();
    let loadedMeta: StoredMeta | null = null;
    try {
      const { value } = await Preferences.get({ key: META_KEY });
      if (value) {
        const parsed = JSON.parse(value) as Partial<StoredMeta>;
        if (
          typeof parsed.installId === 'string' &&
          parsed.installId.length >= 32 &&
          typeof parsed.firstSeenMs === 'number' &&
          typeof parsed.sessionCount === 'number'
        ) {
          loadedMeta = {
            installId: parsed.installId,
            firstSeenMs: parsed.firstSeenMs,
            sessionCount: parsed.sessionCount,
          };
        }
      }
    } catch {
      // start fresh below
    }

    if (!loadedMeta) {
      loadedMeta = {
        installId: generateUuidV4(),
        firstSeenMs: now,
        sessionCount: 0,
      };
    }

    // Restore any offline-queued events from previous sessions
    try {
      const { value } = await Preferences.get({ key: QUEUE_KEY });
      if (value) {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          for (const row of parsed) {
            if (row && typeof row === 'object' && typeof row.event_name === 'string') {
              this.queue.push(row as QueuedEventRow);
            }
          }
          if (this.queue.length > MAX_QUEUE_SIZE) {
            this.queue = this.queue.slice(this.queue.length - MAX_QUEUE_SIZE);
          }
        }
      }
    } catch {
      // ignore corrupted queue
    }

    this.meta = loadedMeta;
    this.initialized = true;

    this.startNewSession(now);

    // Drain any events fired between constructor and init() completion
    for (const item of this.pendingBeforeInit) {
      this.enqueueRow(item.eventName, item.props, item.clientTs);
    }
    this.pendingBeforeInit = [];

    if (typeof window !== 'undefined' && this.flushTimer === null) {
      this.flushTimer = window.setInterval(() => {
        void this.flush(false);
      }, FLUSH_INTERVAL_MS);

      window.addEventListener('pagehide', () => {
        void this.flush(true);
      });
    }
  }

  /** Call ~2–3s after gameReady() so initial network traffic never competes with boot or AdMob init */
  scheduleInitialFlush(delayMs = 3000): void {
    if (!this.enabled || typeof window === 'undefined') return;
    window.setTimeout(() => {
      void this.flush(false);
    }, delayMs);
  }

  handleAppStateChange(isActive: boolean): void {
    if (!this.enabled || !this.initialized) return;
    const now = Date.now();
    if (!isActive) {
      this.backgroundedAtMs = now;
      void this.flush(true);
    } else if (this.backgroundedAtMs > 0 && now - this.backgroundedAtMs >= SESSION_GAP_MS) {
      this.backgroundedAtMs = 0;
      this.startNewSession(now);
    } else {
      this.backgroundedAtMs = 0;
    }
  }

  track(eventName: string, data?: Record<string, string | number | boolean>): void {
    if (!this.enabled) return;
    const safeName = sanitizeEventName(eventName);
    if (!safeName) return;

    if (safeName === 'performance_sample') {
      if (this.perfSamplesThisSession >= MAX_PERF_SAMPLES_PER_SESSION) return;
      this.perfSamplesThisSession += 1;
    }

    const props = sanitizeProps(data);
    forwardToFirebaseAnalytics(safeName, props);
    const clientTs = new Date().toISOString();

    if (!this.initialized || !this.meta) {
      if (this.pendingBeforeInit.length < 40) {
        this.pendingBeforeInit.push({ eventName: safeName, props, clientTs });
      }
      return;
    }

    this.enqueueRow(safeName, props, clientTs);
    if (this.queue.length >= BATCH_TRIGGER_SIZE) {
      void this.flush(false);
    }
  }

  private startNewSession(nowMs: number): void {
    if (!this.meta) return;
    this.meta.sessionCount += 1;
    this.sessionId = generateUuidV4();
    this.perfSamplesThisSession = 0;
    this.persistMeta();

    const daysSinceInstall = Math.max(
      0,
      Math.floor((nowMs - this.meta.firstSeenMs) / (24 * 60 * 60 * 1000))
    );

    this.enqueueRow(
      'session_started',
      {
        session_number: this.meta.sessionCount,
        days_since_install: daysSinceInstall,
        is_first_session: this.meta.sessionCount === 1,
        screen_w: typeof window !== 'undefined' ? Math.round(window.innerWidth) : 0,
        screen_h: typeof window !== 'undefined' ? Math.round(window.innerHeight) : 0,
      },
      new Date(nowMs).toISOString()
    );
  }

  private enqueueRow(
    eventName: string,
    props: Record<string, string | number | boolean>,
    clientTs: string
  ): void {
    if (!this.meta) return;
    const platform: MobileTelemetryPlatform =
      this.cfg.platform ?? (Capacitor.getPlatform() === 'android' ? 'android' : 'ios');
    this.queue.push({
      app_id: this.cfg.appId,
      platform,
      app_version: this.cfg.appVersion,
      install_id: this.meta.installId,
      session_id: this.sessionId,
      event_name: eventName,
      device_type: this.cfg.getDeviceType(),
      locale: sanitizeLocale(this.cfg.getLocale()),
      props,
      client_ts: clientTs,
    });
    if (this.queue.length > MAX_QUEUE_SIZE) {
      this.queue.splice(0, this.queue.length - MAX_QUEUE_SIZE);
    }
  }

  private persistMeta(): void {
    if (!this.meta) return;
    void Preferences.set({ key: META_KEY, value: JSON.stringify(this.meta) }).catch(() => {});
  }

  private persistQueue(): void {
    if (this.queue.length === 0) {
      void Preferences.remove({ key: QUEUE_KEY }).catch(() => {});
      return;
    }
    const trimmed =
      this.queue.length > MAX_QUEUE_SIZE
        ? this.queue.slice(this.queue.length - MAX_QUEUE_SIZE)
        : this.queue;
    void Preferences.set({ key: QUEUE_KEY, value: JSON.stringify(trimmed) }).catch(() => {});
  }

  async flush(keepalive: boolean): Promise<void> {
    if (!this.enabled || !this.initialized || this.flushing || this.queue.length === 0) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.persistQueue();
      return;
    }

    this.flushing = true;
    const batch = this.queue.splice(0, MAX_BATCH_SIZE);

    try {
      const apiKey = this.cfg.publishableKey.trim();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        apikey: apiKey,
        Prefer: 'return=minimal',
      };
      // Supabase publishable keys (sb_publishable_*) must NOT be sent as Bearer JWTs
      if (!apiKey.startsWith('sb_')) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(batch),
        keepalive,
      });

      if (res.ok) {
        this.persistQueue();
      } else if (res.status >= 500 || res.status === 429) {
        // Transient server/rate error: re-queue for retry later
        this.requeue(batch);
        this.persistQueue();
      } else {
        // 4xx payload/schema error: drop bad batch so we never infinite-retry
        this.persistQueue();
      }
    } catch {
      // Offline / network failure: re-queue and persist to Preferences for next launch
      this.requeue(batch);
      this.persistQueue();
    } finally {
      this.flushing = false;
    }
  }

  private requeue(batch: QueuedEventRow[]): void {
    this.queue = [...batch, ...this.queue];
    if (this.queue.length > MAX_QUEUE_SIZE) {
      this.queue = this.queue.slice(this.queue.length - MAX_QUEUE_SIZE);
    }
  }
}
