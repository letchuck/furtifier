/**
 * Furtified! Studio-Grade Procedural WebAudio SFX & Adaptive Folk-March BGM Engine
 *
 * Built with all 4 iOS WKWebView audio reliability layers:
 *   1. navigator.audioSession.type = 'playback'
 *   2. 4-second silent PCM WAV <audio playsinline loop> unlock channel (iOS only)
 *   3. (ctx.state !== 'running' && !== 'closed') recovery for 'interrupted' state
 *   4. Clean node disconnect onended + instant mute/pause suspend
 *
 * Mastering & Synthesis:
 *   - Separate musicGain + sfxGain buses -> DynamicsCompressorNode -> masterGain
 *   - Pre-cached white & pink noise AudioBuffers (zero per-SFX allocations)
 *   - Acoustic plucked-string filter envelopes, dual-detuned brass, formant cat meows & dog yips
 *   - Lookahead WebAudio scheduler (zero setInterval rhythm jitter) with 3 adaptive moods:
 *     'hub' (cozy meadow lute), 'battle' (64-step adventure march), 'boss' (heroic war-drum march)
 */

export type MusicMode = 'hub' | 'battle' | 'boss';

export type SfxName =
  | 'arrow'
  | 'frost'
  | 'mortar'
  | 'lightning'
  | 'explosion'
  | 'yarn'
  | 'slash'
  | 'hit'
  | 'keepHit'
  | 'catKo'
  | 'crit'
  | 'dogDie'
  | 'chihuahuaDie'
  | 'bossHorn'
  | 'waveClear'
  | 'loot'
  | 'upgrade'
  | 'promote'
  | 'relic'
  | 'rally'
  | 'catnip'
  | 'barrage'
  | 'roar'
  | 'healPulse'
  | 'drumBeat'
  | 'burrowPop'
  | 'sapperFuse'
  | 'huskyAlert'
  | 'laser'
  | 'cratePop'
  | 'catnipBloom'
  | 'dustDevil'
  | 'frostPatch'
  | 'meteorWarn'
  | 'adopt'
  | 'tab'
  | 'click'
  | 'defeat';

function isIosTouchBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function setWebKitAudioSessionPlayback(): void {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // ignore unsupported browsers
  }
}

function createSilentWavBlobUrl(seconds = 4, sampleRate = 8000): string {
  const numSamples = seconds * sampleRate;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

// MIDI note number -> Hz (0 = rest)
function midiHz(note: number): number {
  if (note <= 0) return 0;
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Pentatonic combo climb intervals (semitones)
const COMBO_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16, 19];

// ---- Adaptive Musical Scores (eighth-note grids, MIDI numbers, 0 = rest) ----

// HUB: 32 steps (4 bars) — Warm cozy G-major pastoral lute & gentle upright bass (104 BPM)
const HUB_LEAD = [
  67, 0, 71, 74, 76, 0, 74, 71,
  67, 0, 64, 67, 71, 0, 69, 0,
  72, 0, 71, 69, 67, 0, 64, 67,
  69, 0, 71, 69, 67, 0, 0, 0,
];
const HUB_HARM = [
  59, 0, 62, 0, 64, 0, 62, 0,
  59, 0, 55, 0, 59, 0, 57, 0,
  60, 0, 59, 0, 55, 0, 52, 0,
  57, 0, 54, 0, 55, 0, 59, 0,
];
const HUB_BASS = [
  43, 0, 0, 0, 50, 0, 0, 0,
  40, 0, 0, 0, 47, 0, 0, 0,
  48, 0, 0, 0, 43, 0, 0, 0,
  50, 0, 0, 0, 43, 0, 50, 0,
];

// BATTLE: 64 steps (8 bars: A + B) — Jaunty medieval-adventure folk march in G major (126 BPM)
const BATTLE_LEAD = [
  // A-section (bars 1-4): bright heroic hook
  67, 0, 71, 74, 79, 0, 76, 74,
  71, 74, 76, 0, 74, 0, 71, 0,
  72, 0, 76, 74, 72, 71, 69, 67,
  69, 0, 71, 74, 74, 0, 0, 0,
  // B-section (bars 5-8): upbeat chorus lift + turnaround
  76, 0, 79, 76, 74, 0, 71, 74,
  72, 74, 76, 79, 81, 0, 79, 0,
  76, 74, 72, 71, 69, 71, 72, 74,
  71, 0, 69, 67, 67, 0, 0, 0,
];
const BATTLE_HARM = [
  59, 0, 62, 0, 67, 0, 64, 0,
  59, 0, 64, 0, 62, 0, 59, 0,
  60, 0, 64, 0, 60, 0, 57, 0,
  57, 0, 62, 0, 66, 0, 62, 0,
  64, 0, 67, 0, 62, 0, 59, 0,
  60, 0, 64, 0, 69, 0, 67, 0,
  64, 0, 60, 0, 57, 0, 62, 0,
  59, 0, 57, 0, 59, 0, 62, 0,
];
const BATTLE_BASS = [
  43, 0, 50, 0, 43, 0, 50, 0,
  40, 0, 47, 0, 40, 0, 47, 0,
  48, 0, 55, 0, 43, 0, 50, 0,
  45, 0, 50, 0, 50, 0, 45, 47,
  48, 0, 55, 0, 43, 0, 50, 0,
  48, 0, 52, 0, 50, 0, 54, 0,
  40, 0, 48, 0, 45, 0, 50, 0,
  43, 0, 50, 0, 43, 0, 50, 0,
];

// BOSS: 32 steps (4 bars) — Heroic D-Dorian war-drum march with brass stabs (138 BPM)
const BOSS_LEAD = [
  62, 65, 69, 0, 74, 0, 72, 69,
  70, 0, 69, 65, 67, 0, 64, 0,
  62, 65, 69, 72, 74, 0, 76, 74,
  72, 69, 67, 65, 69, 0, 62, 0,
];
const BOSS_BRASS = [
  50, 0, 0, 0, 0, 0, 57, 0,
  53, 0, 0, 0, 55, 0, 0, 0,
  50, 0, 0, 0, 57, 0, 0, 0,
  55, 0, 53, 0, 50, 0, 0, 0,
];
const BOSS_BASS = [
  38, 38, 45, 38, 38, 38, 48, 45,
  41, 41, 48, 41, 43, 43, 45, 43,
  38, 38, 45, 38, 48, 48, 50, 48,
  43, 43, 41, 41, 38, 45, 38, 0,
];

class FurtifiedAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private whiteNoiseBuf: AudioBuffer | null = null;
  private pinkNoiseBuf: AudioBuffer | null = null;

  private silentEl: HTMLAudioElement | null = null;
  private silentUrl: string | null = null;

  private userMuted = false;
  private musicMuted = false;
  private sfxMuted = false;
  private platformMuted = false;
  private paused = false;

  private musicMode: MusicMode = 'hub';
  private frenzyTempo = false;
  private mobileBgmUrl: string | null = null;
  private mobileBgmBuffer: AudioBuffer | null = null;
  private mobileBgmLoading = false;
  private mobileBgmSource: AudioBufferSourceNode | null = null;
  private bgmSchedulerId: number | null = null;
  private bgmStep = 0;
  private nextNoteTime = 0;
  private bgmWanted = false;
  private listenersBound = false;
  private lastPlayedAt: Partial<Record<SfxName, number>> = {};
  private activeSfxVoices = 0;
  private readonly MAX_SFX_VOICES = 18;
  private modeFadeTimer: number | null = null;
  private pendingMusicMode: MusicMode | null = null;

  private get effectiveMuted(): boolean {
    return this.userMuted || this.platformMuted || this.paused;
  }

  private get effectiveMusicOn(): boolean {
    return !this.effectiveMuted && !this.musicMuted;
  }

  private get effectiveSfxOn(): boolean {
    return !this.effectiveMuted && !this.sfxMuted;
  }

  public init(): void {
    if (this.listenersBound || typeof window === 'undefined') return;
    this.listenersBound = true;
    const onGesture = () => {
      if (this.isAudioFullyRunning()) return;
      this.unlock();
    };
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('touchend', onGesture, { capture: true, passive: true });
    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('click', onGesture, { capture: true, passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.pauseSilentChannel();
        this.stopBgmLoop();
        if (this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (!this.effectiveMuted) {
        this.unlock();
      }
    });

    const onFocusResume = () => {
      if (!this.effectiveMuted) {
        this.unlock();
      }
    };
    window.addEventListener('focus', onFocusResume);
    window.addEventListener('pageshow', onFocusResume);
  }

  public setUserMuted(muted: boolean): void {
    this.userMuted = muted;
    this.syncGain();
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.syncGain();
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    this.syncGain();
  }

  public setPlatformMuted(muted: boolean): void {
    this.platformMuted = muted;
    this.syncGain();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncGain();
  }

  public setMobileBgmUrl(url: string): void {
    this.mobileBgmUrl = url;
    if (this.ctx && this.ctx.state === 'running') {
      this.ensureMobileBgmDecoded();
    }
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.pendingMusicMode === mode) return;
    if (this.pendingMusicMode === null && this.musicMode === mode) return;
    const shouldFade =
      Boolean(this.ctx && this.musicGain && this.effectiveMusicOn && this.ctx.state === 'running');
    if (this.modeFadeTimer !== null) {
      window.clearTimeout(this.modeFadeTimer);
      this.modeFadeTimer = null;
      this.pendingMusicMode = null;
    }
    if (shouldFade && this.ctx && this.musicGain) {
      this.pendingMusicMode = mode;
      const now = this.ctx.currentTime;
      const g = this.musicGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.001, g.value), now);
      g.linearRampToValueAtTime(0.001, now + 0.175);
      this.modeFadeTimer = window.setTimeout(() => {
        this.modeFadeTimer = null;
        this.pendingMusicMode = null;
        this.musicMode = mode;
        this.bgmStep = 0;
        this.syncMobileBgmPlayback();
        if (this.ctx && this.musicGain && this.effectiveMusicOn) {
          const tNow = this.ctx.currentTime;
          this.musicGain.gain.cancelScheduledValues(tNow);
          this.musicGain.gain.setValueAtTime(0.001, tNow);
          this.musicGain.gain.linearRampToValueAtTime(0.34, tNow + 0.175);
        }
      }, 175);
      return;
    }
    this.musicMode = mode;
    this.bgmStep = 0;
    this.syncMobileBgmPlayback();
  }

  public setFrenzyTempo(active: boolean): void {
    this.frenzyTempo = active;
    if (this.mobileBgmSource && this.ctx) {
      this.mobileBgmSource.playbackRate.setTargetAtTime(active ? 1.09 : 1.0, this.ctx.currentTime, 0.08);
    }
  }

  public isUserMuted(): boolean {
    return this.userMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  private mobileBgmStartCtxTime = 0;
  private mobileBgmOffsetSec = 0;

  private syncGain(): void {
    if (this.modeFadeTimer !== null && (!this.effectiveMusicOn || this.effectiveMuted)) {
      window.clearTimeout(this.modeFadeTimer);
      this.modeFadeTimer = null;
      this.pendingMusicMode = null;
    }
    if (this.ctx && this.masterGain && this.musicGain && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMuted ? 0 : 0.68, now, 0.025);
      this.musicGain.gain.setTargetAtTime(this.effectiveMusicOn ? 0.34 : 0, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.effectiveSfxOn ? 0.82 : 0, now, 0.02);
    }
    if (this.effectiveMuted) {
      this.pauseSilentChannel();
      this.stopBgmLoop();
    } else {
      // Automatically create/resume AudioContext + iOS silent Playback channel once splash,
      // ATT dialog, AdMob ad, or background pause clears (Capacitor sets mediaTypesRequiringUserActionForPlayback = []).
      if (!this.ctx || (this.ctx.state as string) !== 'running') {
        this.unlock();
        window.setTimeout(() => {
          if (!this.effectiveMuted && (!this.ctx || (this.ctx.state as string) !== 'running')) {
            this.unlock();
          }
        }, 140);
      } else {
        this.startSilentChannel();
      }
      if (this.bgmWanted && this.effectiveMusicOn && this.ctx && this.ctx.state === 'running') {
        this.startBgmLoop();
      } else if (!this.effectiveMusicOn) {
        this.stopBgmLoop();
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      setWebKitAudioSessionPlayback();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -6;
      this.compressor.knee.value = 6;
      this.compressor.ratio.value = 12;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.12;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.effectiveMuted ? 0 : 0.68;

      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = this.effectiveMusicOn ? 0.34 : 0;

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = this.effectiveSfxOn ? 0.82 : 0;

      this.musicGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      this.buildNoiseBuffers(ctx);

      ctx.onstatechange = () => {
        if (!this.ctx) return;
        if (this.ctx.state !== 'running') {
          this.activeSfxVoices = 0;
        } else if (this.bgmWanted && this.effectiveMusicOn) {
          this.startBgmLoop();
        }
      };
    }
    return this.ctx;
  }

  private buildNoiseBuffers(ctx: AudioContext): void {
    const length = Math.floor(ctx.sampleRate * 1.4);
    const white = ctx.createBuffer(1, length, ctx.sampleRate);
    const wData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuf = white;

    const pink = ctx.createBuffer(1, length, ctx.sampleRate);
    const pData = pink.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.12;
      b6 = w * 0.115926;
    }
    this.pinkNoiseBuf = pink;
  }

  private startSilentChannel(): void {
    if (!isIosTouchBrowser() || this.effectiveMuted) return;
    if (!this.silentEl) {
      this.silentUrl = createSilentWavBlobUrl(4, 8000);
      const el = document.createElement('audio');
      el.src = this.silentUrl;
      el.loop = true;
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      this.silentEl = el;
    }
    if (this.silentEl.paused) {
      void this.silentEl.play().catch(() => {});
    }
  }

  private pauseSilentChannel(): void {
    if (this.silentEl && !this.silentEl.paused) {
      this.silentEl.pause();
    }
  }

  private isAudioFullyRunning(): boolean {
    if (!this.ctx || this.ctx.state !== 'running') return false;
    if (this.bgmWanted && this.effectiveMusicOn && this.bgmSchedulerId === null) return false;
    if (isIosTouchBrowser() && (!this.silentEl || this.silentEl.paused)) return false;
    return true;
  }

  public unlock(): void {
    if (this.effectiveMuted) return;
    if (this.isAudioFullyRunning()) return;
    setWebKitAudioSessionPlayback();
    this.startSilentChannel();
    if (this.ctx && this.ctx.state === 'running') {
      if (this.bgmWanted && this.effectiveMusicOn && this.bgmSchedulerId === null) {
        this.startBgmLoop();
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if ((ctx.state as string) !== 'running' && (ctx.state as string) !== 'closed') {
      void ctx
        .resume()
        .then(() => {
          try {
            const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate);
            const src = ctx.createBufferSource();
            src.buffer = silentBuf;
            src.connect(ctx.destination);
            src.onended = () => src.disconnect();
            src.start(0);
          } catch {
            // ignore
          }
          this.syncGain();
          if (this.bgmWanted && this.effectiveMusicOn) this.startBgmLoop();
        })
        .catch(() => {});
    } else if (ctx.state === 'running') {
      try {
        const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.onended = () => src.disconnect();
        src.start(0);
      } catch {
        // ignore
      }
      if (this.bgmWanted && this.effectiveMusicOn) this.startBgmLoop();
    }
  }

  public ensureBgmStarted(): void {
    this.bgmWanted = true;
    this.unlock();
    if (this.ctx && this.ctx.state === 'running' && this.effectiveMusicOn) {
      this.startBgmLoop();
    }
  }

  // ---- Adaptive Lookahead BGM Sequencer ----

  private getStepDurationSec(): number {
    let bpm = this.musicMode === 'hub' ? 104 : this.musicMode === 'boss' ? 138 : 126;
    if (this.frenzyTempo && this.musicMode !== 'hub') bpm *= 1.1;
    // Eighth-note step duration
    return 60 / bpm / 2;
  }

  private ensureMobileBgmDecoded(): void {
    if (!this.mobileBgmUrl || this.mobileBgmBuffer || this.mobileBgmLoading || !this.ctx) return;
    this.mobileBgmLoading = true;
    const url = this.mobileBgmUrl;
    const ctx = this.ctx;
    void fetch(url)
      .then((res) => res.arrayBuffer())
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.mobileBgmBuffer = decoded;
        this.mobileBgmLoading = false;
        this.syncMobileBgmPlayback();
      })
      .catch(() => {
        this.mobileBgmLoading = false;
      });
  }

  private syncMobileBgmPlayback(): void {
    const shouldUseMp3 =
      Boolean(this.mobileBgmBuffer) &&
      this.musicMode === 'battle' &&
      this.bgmWanted &&
      this.effectiveMusicOn &&
      this.ctx?.state === 'running';

    if (shouldUseMp3 && this.ctx && this.musicGain && this.mobileBgmBuffer) {
      // Stop procedural 28ms interval while mastered MP3 plays
      if (this.bgmSchedulerId !== null) {
        window.clearInterval(this.bgmSchedulerId);
        this.bgmSchedulerId = null;
      }
      if (!this.mobileBgmSource) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.mobileBgmBuffer;
        src.loop = true;
        src.playbackRate.value = this.frenzyTempo ? 1.09 : 1.0;
        src.connect(this.musicGain);
        const dur = Math.max(0.1, this.mobileBgmBuffer.duration);
        const offset = this.mobileBgmOffsetSec % dur;
        this.mobileBgmStartCtxTime = this.ctx.currentTime - offset;
        src.start(0, offset);
        this.mobileBgmSource = src;
      }
    } else if (this.mobileBgmSource) {
      if (this.ctx && this.mobileBgmBuffer) {
        const dur = Math.max(0.1, this.mobileBgmBuffer.duration);
        this.mobileBgmOffsetSec = (this.ctx.currentTime - this.mobileBgmStartCtxTime) % dur;
      }
      try {
        this.mobileBgmSource.stop();
        this.mobileBgmSource.disconnect();
      } catch {
        // ignore already stopped
      }
      this.mobileBgmSource = null;
      if (this.effectiveMusicOn && this.bgmWanted && this.ctx?.state === 'running') {
        this.startBgmLoop();
      }
    }
  }

  private startBgmLoop(): void {
    if (!this.effectiveMusicOn || !this.ctx) return;
    this.ensureMobileBgmDecoded();
    this.syncMobileBgmPlayback();
    if (this.mobileBgmSource && this.musicMode === 'battle') return;
    if (this.bgmSchedulerId !== null) return;
    this.nextNoteTime = this.ctx.currentTime + 0.06;
    this.bgmSchedulerId = window.setInterval(() => {
      if (!this.effectiveMusicOn || !this.ctx || this.ctx.state !== 'running' || !this.musicGain) {
        return;
      }
      // If studio acoustic MP3 loop is actively playing for 'battle', skip procedural battle notes
      if (this.mobileBgmSource && this.musicMode === 'battle') {
        this.nextNoteTime = this.ctx.currentTime + 0.06;
        return;
      }
      const lookahead = 0.12;
      if (this.nextNoteTime < this.ctx.currentTime - 0.2) {
        this.nextNoteTime = this.ctx.currentTime + 0.04;
      }
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        this.scheduleBgmStep(this.bgmStep, this.nextNoteTime);
        this.nextNoteTime += this.getStepDurationSec();
        this.bgmStep += 1;
      }
    }, 28);
  }

  private stopBgmLoop(): void {
    if (this.bgmSchedulerId !== null) {
      window.clearInterval(this.bgmSchedulerId);
      this.bgmSchedulerId = null;
    }
    if (this.mobileBgmSource) {
      if (this.ctx && this.mobileBgmBuffer) {
        const dur = Math.max(0.1, this.mobileBgmBuffer.duration);
        this.mobileBgmOffsetSec = (this.ctx.currentTime - this.mobileBgmStartCtxTime) % dur;
      }
      try {
        this.mobileBgmSource.stop();
        this.mobileBgmSource.disconnect();
      } catch {
        // ignore already stopped
      }
      this.mobileBgmSource = null;
    }
  }

  private duckMusicBriefly(dur = 0.45): void {
    if (!this.ctx || !this.musicGain || !this.effectiveMusicOn || this.effectiveMuted) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(0.14, now, 0.02);
    this.musicGain.gain.setTargetAtTime(0.34, now + dur, 0.14);
  }

  private scheduleBgmStep(step: number, at: number): void {
    if (!this.musicGain) return;
    const dest = this.musicGain;

    if (this.musicMode === 'hub') {
      const idx = step % HUB_LEAD.length;
      const swing = idx % 2 === 1 ? 0.016 : 0;
      const t = at + swing;
      const lead = midiHz(HUB_LEAD[idx]);
      const harm = midiHz(HUB_HARM[idx]);
      const bass = midiHz(HUB_BASS[idx]);

      if (lead > 0) this.playPluck(lead, 0.24, 0.34, t, dest, 2200);
      if (harm > 0) this.playPluck(harm, 0.12, 0.42, t, dest, 1200);
      if (bass > 0) this.playWarmTone(bass, 'sine', 0.22, 0.46, t, dest, bass * 0.995, 380);
      // Whisper-soft wooden shaker brush on off-beats
      if (idx % 4 === 2) {
        this.playNoise('white', 'bandpass', 4200, 3200, 2.2, 0.022, 0.045, t, dest);
      }
      return;
    }

    if (this.musicMode === 'boss') {
      const idx = step % BOSS_LEAD.length;
      const lead = midiHz(BOSS_LEAD[idx]);
      const brass = midiHz(BOSS_BRASS[idx]);
      const bass = midiHz(BOSS_BASS[idx]);

      if (lead > 0) this.playPluck(lead, 0.24, 0.22, at, dest, 3200);
      if (brass > 0) this.playBrass(brass, 0.22, 0.42, at, dest);
      if (bass > 0) this.playWarmTone(bass, 'triangle', 0.25, 0.2, at, dest, bass * 0.98, 420);

      // Driving heroic war-drum pattern
      if (idx % 4 === 0) {
        this.playDrum(118, 46, 0.32, 0.17, at, dest, 0.15);
      } else if (idx % 4 === 2) {
        this.playDrum(175, 92, 0.18, 0.11, at, dest, 0.35);
      } else if (idx % 8 === 7) {
        this.playDrum(150, 72, 0.16, 0.09, at, dest, 0.25);
      }
      return;
    }

    // BATTLE: 64-step jaunty medieval-adventure folk march
    const idx = step % BATTLE_LEAD.length;
    const lead = midiHz(BATTLE_LEAD[idx]);
    const harm = midiHz(BATTLE_HARM[idx]);
    const bass = midiHz(BATTLE_BASS[idx]);

    if (lead > 0) this.playPluck(lead, 0.25, 0.26, at, dest, 2700);
    if (harm > 0) this.playPluck(harm, 0.12, 0.3, at, dest, 1450);
    if (bass > 0) this.playWarmTone(bass, 'triangle', 0.22, 0.26, at, dest, bass * 0.99, 420);

    // Cozy folk march percussion: warm bodhrán on 1 & 3, crisp wood-rim click on 2 & 4
    const beat = idx % 8;
    if (beat === 0 || beat === 4) {
      this.playDrum(128, 54, 0.22, 0.14, at, dest, 0.08);
    } else if (beat === 2 || beat === 6) {
      this.playNoise('white', 'bandpass', 2400, 1800, 4.5, 0.065, 0.038, at, dest);
    } else if (beat === 7) {
      this.playNoise('white', 'highpass', 3600, 3600, 1.0, 0.032, 0.025, at, dest);
    }
  }

  // ---- Organic Synthesis Primitives ----

  private acquireSfxVoice(dest: AudioNode): (() => void) | null {
    if (dest !== this.sfxGain) return () => {};
    if (this.activeSfxVoices >= this.MAX_SFX_VOICES) return null;
    this.activeSfxVoices += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
  }

  private playWarmTone(
    freq: number,
    type: OscillatorType,
    vol: number,
    dur: number,
    at: number,
    dest: AudioNode,
    endFreq?: number,
    cutoffHz = 3600
  ): void {
    if (!this.ctx) return;
    const release = this.acquireSfxVoice(dest);
    if (!release) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), at + dur);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, at);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(dest);

    osc.onended = () => {
      release();
      osc.disconnect();
      filter.disconnect();
      g.disconnect();
    };
    osc.start(at);
    osc.stop(at + dur + 0.025);
  }

  private playPluck(
    freq: number,
    vol: number,
    dur: number,
    at: number,
    dest: AudioNode,
    brightHz = 2600
  ): void {
    if (!this.ctx) return;
    const release = this.acquireSfxVoice(dest);
    if (!release) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, at);
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.003, at);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.28;

    filter.type = 'lowpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(Math.max(freq * 2.5, brightHz), at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.45), at + Math.min(0.18, dur));

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(g);
    g.connect(dest);

    osc1.onended = () => {
      release();
      osc1.disconnect();
      osc2.disconnect();
      osc2Gain.disconnect();
      filter.disconnect();
      g.disconnect();
    };
    osc1.start(at);
    osc2.start(at);
    osc1.stop(at + dur + 0.025);
    osc2.stop(at + dur + 0.025);
  }

  private playBrass(freq: number, vol: number, dur: number, at: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const release = this.acquireSfxVoice(dest);
    if (!release) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.996, at);
    osc2.frequency.setValueAtTime(freq * 1.005, at);

    filter.type = 'lowpass';
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(240, at);
    filter.frequency.exponentialRampToValueAtTime(1450, at + Math.min(0.09, dur * 0.3));
    filter.frequency.exponentialRampToValueAtTime(520, at + dur);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.045, dur * 0.2));
    g.gain.setValueAtTime(vol * 0.85, at + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(dest);

    osc1.onended = () => {
      release();
      osc1.disconnect();
      osc2.disconnect();
      filter.disconnect();
      g.disconnect();
    };
    osc1.start(at);
    osc2.start(at);
    osc1.stop(at + dur + 0.03);
    osc2.stop(at + dur + 0.03);
  }

  private playNoise(
    kind: 'white' | 'pink',
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number,
    vol: number,
    dur: number,
    at: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const buf = kind === 'pink' ? this.pinkNoiseBuf : this.whiteNoiseBuf;
    if (!buf) return;
    const release = this.acquireSfxVoice(dest);
    if (!release) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(startFreq, at);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), at + dur);
    }

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.008, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);

    src.onended = () => {
      release();
      src.disconnect();
      filter.disconnect();
      g.disconnect();
    };
    const offset = Math.random() * Math.max(0.05, buf.duration - dur - 0.05);
    src.start(at, offset, dur + 0.02);
  }

  private playDrum(
    startHz: number,
    endHz: number,
    vol: number,
    dur: number,
    at: number,
    dest: AudioNode,
    noiseAmt = 0.2
  ): void {
    this.playWarmTone(startHz, 'sine', vol, dur, at, dest, endHz, 800);
    if (noiseAmt > 0) {
      this.playNoise('pink', 'bandpass', 1400, 480, 1.4, vol * noiseAmt, Math.min(0.07, dur * 0.5), at, dest);
    }
  }

  private playMeow(
    startHz: number,
    peakHz: number,
    endHz: number,
    vol: number,
    dur: number,
    at: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const release = this.acquireSfxVoice(this.sfxGain);
    if (!release) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startHz, at);
    osc.frequency.exponentialRampToValueAtTime(peakHz, at + dur * 0.38);
    osc.frequency.exponentialRampToValueAtTime(endHz, at + dur);

    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 4.2;
    f1.frequency.setValueAtTime(720, at);
    f1.frequency.exponentialRampToValueAtTime(1320, at + dur * 0.42);
    f1.frequency.exponentialRampToValueAtTime(640, at + dur);

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 5.5;
    f2.frequency.setValueAtTime(1850, at);
    f2.frequency.exponentialRampToValueAtTime(2650, at + dur * 0.4);
    f2.frequency.exponentialRampToValueAtTime(1450, at + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + dur * 0.14);
    g.gain.setValueAtTime(vol * 0.85, at + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(this.sfxGain);

    osc.onended = () => {
      release();
      osc.disconnect();
      f1.disconnect();
      f2.disconnect();
      g.disconnect();
    };
    osc.start(at);
    osc.stop(at + dur + 0.03);
  }

  private playBark(baseHz: number, vol: number, dur: number, at: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const release = this.acquireSfxVoice(this.sfxGain);
    if (!release) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseHz * 0.85, at);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 1.35, at + dur * 0.28);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.52, at + dur);

    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 3.2;
    f.frequency.setValueAtTime(baseHz * 3.2, at);
    f.frequency.exponentialRampToValueAtTime(baseHz * 1.8, at + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);

    osc.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);

    osc.onended = () => {
      release();
      osc.disconnect();
      f.disconnect();
      g.disconnect();
    };
    osc.start(at);
    osc.stop(at + dur + 0.025);
  }

  // ---- Public SFX Trigger (38 Layered Voices + Optional Combo Pitch) ----

  public play(name: SfxName, comboIndex = 0): void {
    if (!this.effectiveSfxOn) return;
    if (!this.ctx || (this.ctx.state as string) !== 'running') {
      this.unlock();
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfxGain) return;

    const nowMs = performance.now();
    const minGap =
      name === 'arrow' || name === 'yarn' || name === 'slash' || name === 'hit'
        ? 62
        : name === 'loot' || name === 'dogDie' || name === 'chihuahuaDie'
          ? 52
          : 28;
    if (nowMs - (this.lastPlayedAt[name] || 0) < minGap) return;
    this.lastPlayedAt[name] = nowMs;

    const t = ctx.currentTime;
    const dst = this.sfxGain;
    const jitter = 0.96 + Math.random() * 0.08;
    const comboMult = Math.pow(
      2,
      COMBO_SEMITONES[Math.max(0, Math.min(COMBO_SEMITONES.length - 1, Math.floor(comboIndex / 2)))] / 12
    );

    switch (name) {
      // ---- Commander & Squad Weapons ----
      case 'arrow':
        // Wooden bowstring twang + crisp feathered air whoosh
        this.playPluck(260 * jitter, 0.16, 0.095, t, dst, 1600);
        this.playNoise('white', 'bandpass', 2800 * jitter, 1100, 2.2, 0.11, 0.075, t, dst);
        break;

      case 'frost':
        // Crystalline chime + icy crackle shimmer
        this.playPluck(1046 * jitter, 0.14, 0.16, t, dst, 4400);
        this.playPluck(1568 * jitter, 0.1, 0.18, t + 0.025, dst, 4800);
        this.playNoise('white', 'highpass', 4200, 2400, 1.4, 0.08, 0.1, t, dst);
        break;

      case 'mortar':
        // Deep hollow cannon thoomp + quick spark pop
        this.playDrum(165 * jitter, 52, 0.34, 0.2, t, dst, 0.35);
        this.playNoise('pink', 'lowpass', 950, 240, 1.0, 0.18, 0.14, t, dst);
        break;

      case 'yarn':
        // Playful bouncy yarn-ball launch
        this.playWarmTone(340 * jitter, 'triangle', 0.15, 0.11, t, dst, 620 * jitter, 2200);
        this.playNoise('white', 'bandpass', 1700, 900, 2.0, 0.06, 0.06, t, dst);
        break;

      case 'slash':
        // Fast high-passed claw swipe + subtle impact snap
        this.playNoise('white', 'bandpass', 3600 * jitter, 900, 1.8, 0.14, 0.085, t, dst);
        this.playWarmTone(310 * jitter, 'triangle', 0.11, 0.065, t, dst, 145, 1600);
        break;

      case 'lightning':
        // Crisp high-voltage crackle + electric arc snap
        this.playNoise('white', 'bandpass', 4800, 1400, 2.6, 0.19, 0.14, t, dst);
        this.playWarmTone(1180 * jitter, 'sawtooth', 0.11, 0.09, t, dst, 420, 3400);
        this.playWarmTone(860 * jitter, 'triangle', 0.1, 0.11, t + 0.03, dst, 1620, 4200);
        break;

      case 'explosion':
        // Punchy sub-bass boom + filtered pink debris crackle
        this.playDrum(128, 34, 0.42, 0.32, t, dst, 0.25);
        this.playNoise('pink', 'lowpass', 1400, 180, 0.9, 0.34, 0.32, t, dst);
        this.playNoise('white', 'bandpass', 2200, 620, 1.2, 0.12, 0.18, t + 0.02, dst);
        break;

      // ---- Impacts & Unit Voices ----
      case 'hit':
        this.playDrum(210 * jitter, 95, 0.13, 0.065, t, dst, 0.25);
        break;

      case 'keepHit':
        // Chunky timber wall thud + shield rattle
        this.playDrum(140 * jitter, 48, 0.32, 0.16, t, dst, 0.4);
        this.playNoise('pink', 'bandpass', 780, 260, 1.8, 0.18, 0.12, t, dst);
        break;

      case 'catKo':
        // Sympathetic tiny descending cartoon mew + soft puff
        this.playMeow(640, 690, 380, 0.18, 0.24, t);
        this.playNoise('pink', 'lowpass', 1200, 320, 1.0, 0.1, 0.12, t + 0.02, dst);
        break;

      case 'crit':
        // Satisfying punch + shimmering pentatonic combo bell!
        this.playDrum(240, 110, 0.18, 0.08, t, dst, 0.2);
        this.playPluck(660 * comboMult, 0.2, 0.18, t, dst, 4200);
        this.playPluck(990 * comboMult, 0.14, 0.22, t + 0.03, dst, 4800);
        break;

      case 'dogDie':
        // Comic canine yip + fluffy cartoon poof + subtle combo chime
        this.playBark(290 * jitter, 0.16, 0.13, t);
        this.playNoise('pink', 'bandpass', 950, 340, 1.2, 0.13, 0.11, t + 0.015, dst);
        if (comboIndex >= 3) {
          this.playPluck(523.25 * comboMult, 0.09, 0.14, t + 0.02, dst, 3000);
        }
        break;

      case 'chihuahuaDie':
        // Tiny high-pitched comic ankle-biter squeak-yip!
        this.playBark(540 * jitter, 0.13, 0.09, t);
        this.playNoise('white', 'bandpass', 1800, 700, 1.5, 0.08, 0.07, t + 0.01, dst);
        break;

      // ---- Active Skills & Rally ----
      case 'rally':
        // Cheerful tin whistle double-chirp + tiny energetic cat chirp!
        this.playWarmTone(784, 'sine', 0.16, 0.09, t, dst, 1046, 3600);
        this.playWarmTone(1046, 'triangle', 0.15, 0.14, t + 0.065, dst, 1318, 3800);
        this.playMeow(520, 740, 620, 0.12, 0.14, t + 0.02);
        break;

      case 'catnip':
        // Sparkling emerald harp rush + joyful purr-chirp!
        this.playPluck(523.25, 0.18, 0.2, t, dst, 3800);
        this.playPluck(659.25, 0.18, 0.2, t + 0.055, dst, 4000);
        this.playPluck(783.99, 0.19, 0.22, t + 0.11, dst, 4200);
        this.playPluck(1046.5, 0.22, 0.34, t + 0.165, dst, 4800);
        this.playMeow(580, 920, 760, 0.16, 0.2, t + 0.08);
        break;

      case 'barrage':
        // Rapid multi-bow volley flutter!
        for (let i = 0; i < 4; i++) {
          const off = i * 0.042;
          this.playPluck(300 + i * 75, 0.16, 0.1, t + off, dst, 2600);
          this.playNoise('white', 'bandpass', 2600 + i * 350, 1000, 2.0, 0.11, 0.07, t + off, dst);
        }
        break;

      case 'roar':
        // Heroic cartoon battle cat MREOW-ROAR + shockwave boom!
        this.duckMusicBriefly(0.45);
        this.playDrum(150, 44, 0.36, 0.32, t, dst, 0.3);
        this.playMeow(320, 560, 250, 0.32, 0.38, t + 0.02);
        this.playBrass(220, 0.18, 0.34, t + 0.04, dst);
        this.playNoise('pink', 'bandpass', 1100, 320, 1.0, 0.2, 0.28, t, dst);
        break;

      // ---- Special Enemies, Arena Toys & Biome Hazards ----
      case 'healPulse':
        // Gentle emerald harp triad
        this.playPluck(587.33, 0.13, 0.22, t, dst, 2600);
        this.playPluck(739.99, 0.13, 0.24, t + 0.055, dst, 2800);
        this.playPluck(880, 0.14, 0.28, t + 0.11, dst, 3000);
        break;

      case 'drumBeat':
        // Pug War-Drummer resonant double war-drum thump!
        this.playDrum(165, 68, 0.26, 0.16, t, dst, 0.32);
        this.playDrum(185, 76, 0.22, 0.14, t + 0.11, dst, 0.28);
        break;

      case 'burrowPop':
        // Earthy dirt spray crunch + playful ambush pop!
        this.playNoise('pink', 'bandpass', 900, 260, 1.0, 0.26, 0.18, t, dst);
        this.playDrum(180, 460, 0.22, 0.11, t + 0.02, dst, 0.15);
        break;

      case 'sapperFuse':
        // Sizzling cartoon bomb fuse hiss
        this.playNoise('white', 'highpass', 3400, 5200, 1.5, 0.14, 0.26, t, dst);
        break;

      case 'huskyAlert':
        // Bright treasure jingle bells!
        this.playPluck(1046.5, 0.18, 0.18, t, dst, 5000);
        this.playPluck(1318.5, 0.18, 0.18, t + 0.075, dst, 5200);
        this.playPluck(1567.98, 0.22, 0.3, t + 0.15, dst, 5500);
        this.playNoise('white', 'highpass', 5500, 4800, 1.2, 0.07, 0.18, t + 0.05, dst);
        break;

      case 'laser':
        // Playful laser-pointer click + sparkly zing!
        this.playWarmTone(1240, 'sine', 0.16, 0.12, t, dst, 1880, 4800);
        this.playWarmTone(1760, 'triangle', 0.13, 0.16, t + 0.055, dst, 1120, 4600);
        this.playMeow(660, 960, 820, 0.14, 0.14, t + 0.08);
        break;

      case 'cratePop':
        // Wooden crate pop + cheerful coin/bone cascade!
        this.playDrum(240, 110, 0.22, 0.09, t, dst, 0.45);
        this.playPluck(659.25, 0.18, 0.16, t + 0.04, dst, 3600);
        this.playPluck(880, 0.18, 0.18, t + 0.1, dst, 4000);
        this.playPluck(1174.66, 0.2, 0.24, t + 0.16, dst, 4400);
        break;

      case 'catnipBloom':
        this.playPluck(659.25, 0.12, 0.22, t, dst, 3000);
        this.playPluck(987.77, 0.13, 0.28, t + 0.07, dst, 3600);
        break;

      case 'dustDevil':
        this.playNoise('pink', 'bandpass', 420, 1250, 2.2, 0.18, 0.42, t, dst);
        break;

      case 'frostPatch':
        this.playNoise('white', 'bandpass', 3600, 1800, 2.0, 0.12, 0.28, t, dst);
        this.playPluck(1318.5, 0.12, 0.22, t + 0.04, dst, 4400);
        break;

      case 'meteorWarn':
        // Incoming whistling ember shriek
        this.playWarmTone(920, 'sine', 0.14, 0.36, t, dst, 260, 2400);
        this.playNoise('pink', 'bandpass', 1600, 420, 1.8, 0.12, 0.32, t, dst);
        break;

      // ---- Fanfare, Progression & UI ----
      case 'bossHorn':
        // Dramatic warm low-brass war horn fifth + booming double war drum!
        this.duckMusicBriefly(0.75);
        this.playDrum(110, 40, 0.38, 0.24, t, dst, 0.25);
        this.playDrum(110, 40, 0.34, 0.28, t + 0.18, dst, 0.25);
        this.playBrass(146.83, 0.34, 0.68, t + 0.04, dst);
        this.playBrass(220.0, 0.24, 0.62, t + 0.12, dst);
        break;

      case 'waveClear':
        // Upbeat medieval brass & lute victory flourish!
        this.playPluck(523.25, 0.18, 0.16, t, dst, 3400);
        this.playPluck(659.25, 0.18, 0.16, t + 0.07, dst, 3600);
        this.playPluck(783.99, 0.2, 0.2, t + 0.14, dst, 4000);
        this.playBrass(523.25, 0.16, 0.32, t + 0.21, dst);
        this.playPluck(1046.5, 0.22, 0.34, t + 0.21, dst, 4600);
        break;

      case 'loot':
        // Sparkly high marimba/coin clink
        this.playPluck(880 * jitter, 0.11, 0.14, t, dst, 4200);
        this.playPluck(1318.5 * jitter, 0.09, 0.16, t + 0.035, dst, 4800);
        break;

      case 'upgrade':
        // Crisp forged chime up-triad
        this.playPluck(440, 0.18, 0.14, t, dst, 3200);
        this.playPluck(554.37, 0.18, 0.15, t + 0.055, dst, 3400);
        this.playPluck(659.25, 0.22, 0.24, t + 0.11, dst, 4000);
        break;

      case 'promote':
        // Glorious major-9th hero promotion fanfare!
        this.duckMusicBriefly(0.42);
        this.playPluck(523.25, 0.2, 0.16, t, dst, 3800);
        this.playPluck(659.25, 0.2, 0.16, t + 0.07, dst, 4000);
        this.playPluck(783.99, 0.22, 0.18, t + 0.14, dst, 4200);
        this.playBrass(523.25, 0.2, 0.36, t + 0.21, dst);
        this.playPluck(1046.5, 0.24, 0.38, t + 0.21, dst, 4800);
        this.playPluck(1174.66, 0.16, 0.34, t + 0.28, dst, 5000);
        break;

      case 'relic':
        // Magical shimmering harp glissando
        this.playPluck(587.33, 0.18, 0.2, t, dst, 3600);
        this.playPluck(739.99, 0.18, 0.2, t + 0.065, dst, 3800);
        this.playPluck(880.0, 0.2, 0.24, t + 0.13, dst, 4200);
        this.playPluck(1174.66, 0.24, 0.38, t + 0.195, dst, 4800);
        break;

      case 'adopt':
        // Joyful adoption chest fanfare + happy celebratory cat meow!
        this.duckMusicBriefly(0.55);
        this.playPluck(523.25, 0.2, 0.16, t, dst, 3800);
        this.playPluck(659.25, 0.2, 0.16, t + 0.08, dst, 4000);
        this.playPluck(783.99, 0.22, 0.18, t + 0.16, dst, 4200);
        this.playPluck(1046.5, 0.26, 0.4, t + 0.24, dst, 4800);
        this.playMeow(620, 980, 740, 0.2, 0.24, t + 0.26);
        break;

      case 'defeat':
        // Warm sympathetic descending horn/lute cadence
        this.duckMusicBriefly(0.75);
        this.playBrass(392.0, 0.22, 0.26, t, dst);
        this.playBrass(349.23, 0.22, 0.26, t + 0.22, dst);
        this.playBrass(293.66, 0.24, 0.46, t + 0.44, dst);
        break;

      case 'tab':
        // Soft wooden tab tick
        this.playDrum(420, 260, 0.11, 0.045, t, dst, 0.25);
        break;

      case 'click':
      default:
        // Tactile crisp wooden button pop
        this.playDrum(520, 310, 0.14, 0.055, t, dst, 0.3);
        this.playPluck(740, 0.08, 0.06, t, dst, 2400);
        break;
    }
  }
}

export const soundEngine = new FurtifiedAudio();
