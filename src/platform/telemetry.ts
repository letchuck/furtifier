import { GAME_VERSION, platformBridge } from './bridge';

const SAMPLE_WINDOW_MS = 30_000;
const MAX_RESUME_PAUSE_MS = 60_000;
const MAX_PERF_SAMPLES_PER_SESSION = 12;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

class FurtifiedTelemetry {
  private windowStartMs = 0;
  private activeMs = 0;
  private frameTimesMs: number[] = [];
  private over50 = 0;
  private over100 = 0;
  private over250 = 0;
  private jsErrorCount = 0;
  private unhandledRejectionCount = 0;
  private perfSamplesSent = 0;
  private firstTapTracked = false;
  private sessionStartMs = performance.now();
  private windowFocused = true;
  private skipNextFrame = true;
  private samplingActive = false;
  private pausedAtMs = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.markPaused();
        else this.markResumed();
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', () => {
        this.windowFocused = false;
        this.markPaused();
      });
      window.addEventListener('focus', () => {
        this.windowFocused = true;
        this.markResumed();
      });
      window.addEventListener('error', () => {
        this.jsErrorCount += 1;
      });
      window.addEventListener('unhandledrejection', () => {
        this.unhandledRejectionCount += 1;
      });
    }
  }

  private markPaused(): void {
    if (this.pausedAtMs === 0) this.pausedAtMs = performance.now();
    this.skipNextFrame = true;
  }

  private markResumed(): void {
    const now = performance.now();
    if (this.pausedAtMs > 0 && now - this.pausedAtMs > MAX_RESUME_PAUSE_MS) {
      this.resetFrameWindow();
    } else {
      this.skipNextFrame = true;
    }
    this.pausedAtMs = 0;
  }

  private resetFrameWindow(): void {
    this.windowStartMs = performance.now();
    this.activeMs = 0;
    this.frameTimesMs.length = 0;
    this.over50 = 0;
    this.over100 = 0;
    this.over250 = 0;
    this.skipNextFrame = true;
  }

  markGameReady(): void {
    this.sessionStartMs = performance.now();
    this.windowFocused = typeof document === 'undefined' ? true : document.visibilityState === 'visible';
    this.resetFrameWindow();
  }

  markFirstInteraction(action: string): void {
    if (this.firstTapTracked) return;
    this.firstTapTracked = true;
    platformBridge.sendAnalytics('first_interaction', {
      action,
      ms_since_ready: Math.round(performance.now() - this.sessionStartMs),
    });
  }

  setSamplingActive(active: boolean): void {
    if (active === this.samplingActive) return;
    this.samplingActive = active;
    if (!active) this.markPaused();
    else this.markResumed();
  }

  recordGameplayFrame(rawFrameMs: number, nowMs: number): void {
    if (!this.samplingActive || !this.windowFocused) {
      this.skipNextFrame = true;
      return;
    }
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      this.skipNextFrame = true;
      return;
    }
    if (this.skipNextFrame) {
      this.skipNextFrame = false;
      return;
    }
    if (rawFrameMs <= 0 || rawFrameMs > 2000) return;

    if (this.windowStartMs === 0) this.windowStartMs = nowMs;
    this.activeMs += rawFrameMs;
    this.frameTimesMs.push(rawFrameMs);
    if (rawFrameMs > 50) this.over50 += 1;
    if (rawFrameMs > 100) this.over100 += 1;
    if (rawFrameMs > 250) this.over250 += 1;

    if (this.activeMs >= SAMPLE_WINDOW_MS && this.perfSamplesSent < MAX_PERF_SAMPLES_PER_SESSION) {
      const sorted = this.frameTimesMs.slice().sort((a, b) => a - b);
      const count = sorted.length;
      const avgMs = count > 0 ? this.activeMs / count : 16.67;
      const fpsAvg = avgMs > 0 ? Math.round((1000 / avgMs) * 10) / 10 : 60;
      const p95Ms = Math.round(percentile(sorted, 0.95) * 10) / 10;
      const p99Ms = Math.round(percentile(sorted, 0.99) * 10) / 10;
      this.perfSamplesSent += 1;

      platformBridge.sendAnalytics('performance_sample', {
        game_version: GAME_VERSION,
        fps_avg: fpsAvg,
        frame_p95_ms: p95Ms,
        frame_p99_ms: p99Ms,
        frames: count,
        stalls_50ms: this.over50,
        stalls_100ms: this.over100,
        stalls_250ms: this.over250,
        js_errors: this.jsErrorCount,
        unhandled_rejections: this.unhandledRejectionCount,
      });

      this.resetFrameWindow();
    }
  }

  trackRunStart(squadSize: number, bestWave: number): void {
    platformBridge.sendLifecycle('level_started', { mode: 'defense', squad_size: String(squadSize) });
    platformBridge.sendAnalytics('run_started', {
      squad_size: squadSize,
      best_wave: bestWave,
    });
  }

  trackWaveCleared(wave: number, kills: number, squadAlive: number): void {
    platformBridge.sendAnalytics('wave_cleared', {
      wave,
      kills,
      squad_alive: squadAlive,
    });
  }

  trackRunEnded(wave: number, kills: number, durationSec: number, dogTags: number, tunaCans: number): void {
    platformBridge.sendLifecycle('level_failed', { mode: 'defense', wave: String(wave) });
    platformBridge.sendAnalytics('run_ended', {
      wave,
      kills,
      duration_sec: Math.round(durationSec),
      dog_tags: dogTags,
      tuna_cans: tunaCans,
    });
  }

  trackSkillUsed(skill: string, wave: number): void {
    platformBridge.sendAnalytics('skill_used', { skill, wave });
  }

  trackCatAdopted(catId: string, rarity: string, isDuplicate: boolean): void {
    platformBridge.sendAnalytics('cat_adopted', {
      cat_id: catId,
      rarity,
      is_duplicate: isDuplicate,
    });
  }

  trackUpgrade(scope: 'temp' | 'perm' | 'cat_temp' | 'cat_perm', key: string, newLevel: number): void {
    platformBridge.sendAnalytics('upgrade_bought', {
      scope,
      key,
      level: newLevel,
    });
  }
}

export const telemetry = new FurtifiedTelemetry();
