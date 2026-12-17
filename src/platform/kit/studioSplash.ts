import logoUrl from './assets/ikemoto_logo_lockup.png';
import chimeUrl from './assets/ikemoto_chime.mp3';

/**
 * Reusable Ikemoto Systems CRT Studio Splash Screen (iOS / Native only).
 * Seamlessly matches the native LaunchScreen CRT scanline backdrop (`ios-assets/Splash-2732.png`),
 * fades in the glowing IKEMOTO SYSTEMS emblem + wordmark while playing the signature chime IN PARALLEL
 * with game engine boot, and fades cleanly into the live game once BOTH the reveal window and
 * `markGameReady()` have completed.
 */

interface NavigatorWithAudioSession extends Navigator {
  audioSession?: { type: string };
}

function isAutomatedCapture(): boolean {
  if (typeof window === 'undefined') return true;
  const w = window as unknown as { __vt?: unknown };
  if (w.__vt) return true;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return true;
  return false;
}

export class IkemotoStudioSplash {
  private rootEl: HTMLDivElement | null = null;
  private logoEl: HTMLImageElement | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private mounted = false;
  private revealStarted = false;
  private revealWindowReady = false;
  private gameReadyFlag = false;
  private finished = false;
  private canSkip = false;
  private holdTimer = 0;
  private resolveWaiters: Array<() => void> = [];

  /**
   * Mounts the dark CRT scanline backdrop immediately BEFORE SplashScreen.hide()
   * so handing off from native iOS LaunchScreen to WebView has zero flash.
   */
  mountBackdrop(): void {
    if (this.mounted || typeof document === 'undefined' || isAutomatedCapture()) return;
    this.mounted = true;

    const root = document.createElement('div');
    root.id = 'ikemoto-studio-splash';
    root.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:2147483647',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'background-color:#151515',
      'overflow:hidden',
      'opacity:1',
      'transition:opacity 420ms ease-out',
      'touch-action:none',
      'user-select:none',
      '-webkit-user-select:none',
    ].join(';');

    // Glowing IKEMOTO SYSTEMS lockup (fades in smoothly after backdrop settles)
    const logo = document.createElement('img');
    logo.src = logoUrl;
    logo.alt = 'IKEMOTO SYSTEMS';
    logo.draggable = false;
    logo.style.cssText = [
      'position:relative',
      'z-index:1',
      'width:min(68vw, 440px)',
      'max-height:54vh',
      'object-fit:contain',
      'opacity:0',
      'transform:scale(0.95)',
      'transition:opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 900ms cubic-bezier(0.22, 1, 0.36, 1)',
      'filter:drop-shadow(0 0 18px rgba(255, 204, 0, 0.42))',
      'will-change:opacity, transform',
    ].join(';');

    // Fine CRT horizontal scanlines layered OVER both backdrop & glowing logo (matches Unity splash)
    const scanlines = document.createElement('div');
    scanlines.style.cssText = [
      'position:absolute',
      'inset:0',
      'z-index:2',
      'pointer-events:none',
      'background:repeating-linear-gradient(to bottom, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1.5px, rgba(0,0,0,0.34) 1.5px, rgba(0,0,0,0.34) 3.5px)',
    ].join(';');

    // Subtle CRT outer edge vignette
    const vignette = document.createElement('div');
    vignette.style.cssText = [
      'position:absolute',
      'inset:0',
      'z-index:3',
      'pointer-events:none',
      'background:radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(0,0,0,0.78) 100%)',
    ].join(';');

    root.appendChild(logo);
    root.appendChild(scanlines);
    root.appendChild(vignette);

    const mountNow = () => {
      if (document.body && !document.body.contains(root)) {
        document.body.appendChild(root);
      }
    };
    if (document.body) mountNow();
    else window.addEventListener('DOMContentLoaded', mountNow, { once: true });

    // Preload signature startup chime
    try {
      const nav = navigator as NavigatorWithAudioSession;
      if (nav && nav.audioSession) nav.audioSession.type = 'playback';
      const audio = new Audio(chimeUrl);
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audio.preload = 'auto';
      audio.volume = 0.85;
      this.audioEl = audio;
    } catch {
      // ignore
    }

    const onTap = () => {
      if (this.audioEl && this.audioEl.paused && !this.finished) {
        void this.audioEl.play().catch(() => {});
      }
      if (this.canSkip) {
        this.revealWindowReady = true;
        this.tryFinish();
      }
    };
    root.addEventListener('pointerdown', onTap, { passive: true });
    root.addEventListener('touchstart', onTap, { passive: true });

    this.rootEl = root;
    this.logoEl = logo;
  }

  private flushWaiters(): void {
    const waiters = this.resolveWaiters.splice(0, this.resolveWaiters.length);
    for (const resolve of waiters) resolve();
  }

  private tryFinish(): void {
    if (this.finished || !this.gameReadyFlag || !this.revealWindowReady) return;
    this.finished = true;
    window.clearTimeout(this.holdTimer);

    const root = this.rootEl;
    if (!root) {
      this.flushWaiters();
      return;
    }

    root.style.opacity = '0';
    root.style.pointerEvents = 'none';
    window.setTimeout(() => {
      if (this.audioEl) {
        try {
          this.audioEl.pause();
        } catch {
          // ignore
        }
      }
      root.remove();
      this.rootEl = null;
      this.logoEl = null;
      this.flushWaiters();
    }, 430);
  }

  /**
   * Starts the glowing logo fade-in + signature chime immediately while the game boots underneath.
   */
  startReveal(): void {
    if (this.revealStarted || !this.mounted || !this.logoEl || isAutomatedCapture()) return;
    this.revealStarted = true;
    const logo = this.logoEl;

    // 1. Hold pure CRT scanline backdrop for a crisp beat (140ms), then fade logo in + play chime
    window.setTimeout(() => {
      if (this.finished) return;
      logo.style.opacity = '1';
      logo.style.transform = 'scale(1)';
      try {
        const nav = navigator as NavigatorWithAudioSession;
        if (nav && nav.audioSession) nav.audioSession.type = 'playback';
        if (this.audioEl) {
          this.audioEl.currentTime = 0;
          void this.audioEl.play().catch(() => {});
        }
      } catch {
        // ignore
      }
    }, 140);

    // 2. Allow returning players to tap-skip after 850ms once the game is ready
    window.setTimeout(() => {
      this.canSkip = true;
    }, 850);

    // 3. Hold through the chime shimmer (~2.55s) then allow transition as soon as game is ready
    this.holdTimer = window.setTimeout(() => {
      this.revealWindowReady = true;
      this.tryFinish();
    }, 2550);
  }

  /**
   * Signals that the game engine has painted its first frame and is ready for player input.
   * Resolves once BOTH the game is ready AND the splash reveal window (or tap-skip) has completed.
   */
  markGameReady(): Promise<void> {
    if (!this.mounted || this.finished || isAutomatedCapture()) {
      return Promise.resolve();
    }
    this.gameReadyFlag = true;
    if (!this.revealStarted) {
      this.startReveal();
    }
    if (this.revealWindowReady) {
      return new Promise<void>((resolve) => {
        this.resolveWaiters.push(resolve);
        this.tryFinish();
      });
    }
    return new Promise<void>((resolve) => {
      this.resolveWaiters.push(resolve);
    });
  }

  /**
   * Backwards-compatible helper: runs reveal + completes once finished.
   */
  playSequence(): Promise<void> {
    this.startReveal();
    return this.markGameReady();
  }
}
