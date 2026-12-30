import { platformBridge } from '../platform/bridge';
import { telemetry } from '../platform/telemetry';
import { soundEngine } from './audio';
import { locCommander, locDog, locTierName, t } from './i18n';
import {
  CAT_BY_ID,
  COMMANDER_BY_ID,
  COMMANDERS,
  DOG_DEFS,
  SKILLS,
  WAVE_MILESTONES,
  WORLD_TIER_BY_ID,
  computeActiveSynergies,
  computeGlobalAuras,
  getCatTempLevelCost,
  getTempUpgradeCost,
  getTodayDailySiege,
  rollRelicChoices,
} from './data';
import {
  FurtifiedRenderer,
  RenderBiomeHazard,
  RenderCat,
  RenderCorpse,
  RenderDecal,
  RenderDog,
  RenderFieldDrop,
  RenderFloatText,
  RenderHero,
  RenderLaserBeam,
  RenderLaserDot,
  RenderLightning,
  RenderLoot,
  RenderOrbSaw,
  RenderParticle,
  RenderProjectile,
  RenderRally,
  RenderSceneState,
  RenderTelegraph,
} from './renderer';
import { incrementMissionProgress, scheduleSave } from './save';
import {
  ActiveSynergy,
  CommanderId,
  DailyMutatorDef,
  DailyMutatorId,
  DogKind,
  GameScreen,
  GlobalAuraStat,
  RelicDef,
  RelicId,
  RunSummary,
  SaveData,
  SkillId,
  SynergyTag,
  TempUpgrades,
  UpgradeKey,
  WorldTierId,
} from './types';

interface SimCat extends RenderCat {
  tempLevel: number;
  attackCooldown: number;
  roamX: number;
  roamY: number;
  roamWait: number;
  hitCount: number;
  dustTimer: number;
}

interface SimDog extends RenderDog {
  attackCooldown: number;
  specialCooldown: number;
  knockVx: number;
  knockVy: number;
  waveLevel: number;
  armingSapper: boolean;
  dustTimer: number;
  escapeVx: number;
  escapeVy: number;
}

interface SimBiomeHazard extends RenderBiomeHazard {
  vx: number;
  vy: number;
  tickTimer: number;
}

interface SimProjectile extends RenderProjectile {
  fromEnemy: boolean;
  fromCommander: boolean;
  damage: number;
  pierce: number;
  bouncesLeft: number;
  splashRadius: number;
  knockback: number;
  slowDur: number;
  life: number;
  hitIds: Set<number>;
}

interface SimTelegraph extends RenderTelegraph {
  elapsed: number;
  duration: number;
  damage: number;
  sourceDogId: number;
  isSapper: boolean;
  isMeteor?: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  tierId: WorldTierId;
  isDailySiege: boolean;
  dailyMutatorId: DailyMutatorId | '';
  dailyMutatorName: string;
  wave: number;
  waveProgress: number;
  bossBannerTimer: number;
  bossName: string;
  bossKind: DogKind;
  heroHp: number;
  heroMaxHp: number;
  commanderId: CommanderId;
  fishBones: number;
  runDogTags: number;
  runTunaCans: number;
  kills: number;
  comboCount: number;
  speedMult: 1 | 2;
  rallyActive: boolean;
  catnipRemaining: number;
  frenzyBoostRemaining: number;
  laserRemaining: number;
  activeSynergies: ActiveSynergy[];
  skillCooldowns: Record<SkillId, number>;
  tempUpgrades: TempUpgrades;
  relicStacks: Partial<Record<RelicId, number>>;
  relicDraftChoices: RelicDef[];
  relicRerollUsed: boolean;
  cats: Array<{
    slotIndex: number;
    catId: string;
    tempLevel: number;
    permLevel: number;
    tier: number;
    alive: boolean;
    respawnTimer: number;
    hp: number;
    maxHp: number;
    tempUpgradeCost: number;
  }>;
  reviveAvailable: boolean;
  summary: RunSummary | null;
  missionToast: string;
}

const WAVE_DURATION_BASE = 20;
const SPAWN_RADIUS = 278;
const ANDROID_MAX_PIXELS = 600_000;
const ANDROID_MAX_DIM = 1080;

function detectAndroid(): boolean {
  if (typeof window !== 'undefined') {
    const cap = (window as unknown as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
    if (cap?.getPlatform?.() === 'android') return true;
  }
  if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)) {
    return true;
  }
  return false;
}

export class FurtifiedEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new FurtifiedRenderer();
  private save: SaveData;
  private onHudChange: (hud: HudSnapshot) => void;

  private readonly isAndroid = detectAndroid();
  private perfTier: 0 | 1 | 2 = 0;
  private frameEmaMs = 16.67;
  private perfBadSec = 0;
  private perfGoodSec = 0;
  private perfWarmupSec = 0;
  private hitSetPool: Set<number>[] = [];

  private rafId: number | null = null;
  private lastFrameMs = 0;
  private width = 390;
  private height = 844;
  private dpr = 1;
  private dirtyStoppedFrame = true;

  private screen: GameScreen = 'title';
  private previewTierId: WorldTierId | null = null;
  private activeDailyMutator: DailyMutatorDef | null = null;
  private activeRunTierId: WorldTierId = 1;
  private platformPaused = false;
  private speedMult: 1 | 2 = 1;
  private simTime = 0;
  private runTime = 0;
  private cameraShake = 0;
  private hitStopTimer = 0;
  private sawAngle = 0;
  private sawHitTick = 0;
  private rallyThunderCd = 0;
  private laserDroneCd = 5.0;
  private laserBeam: RenderLaserBeam | null = null;
  private laserBeamSweepDir = 1;
  private laserBeamTick = 0;

  private wave = 1;
  private waveTimer = 0;
  private waveDuration = WAVE_DURATION_BASE;
  private spawnTimer = 0;
  private bossSpawnedThisWave = false;
  private bossBannerTimer = 0;
  private bossName = 'Chieftain Barkus';
  private bossKind: DogKind = 'boss_barkus';

  private fishBones = 0;
  private runFishEarned = 0;
  private runDogTags = 0;
  private runTunaCans = 0;
  private kills = 0;
  private bossesSlain = 0;
  private commanderHitCount = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private frenzyBoostTimer = 0;
  private missionToast = '';
  private missionToastTimer = 0;
  private newlyUnlockedCommander: CommanderId | null = null;
  private newlyUnlockedTier: WorldTierId | null = null;
  private globalAuras: Record<GlobalAuraStat, number> = computeGlobalAuras({});
  private activeSynergies: ActiveSynergy[] = [];

  private watchedRewardedThisRun = false;
  private reviveAvailable = true;
  private isNewBestThisRun = false;
  private runFinalized = false;
  private crownTagRemainder = 0;
  private crownTunaRemainder = 0;
  private rallyHintAlpha = 0;
  private summary: RunSummary | null = null;

  private relicStacks: Partial<Record<RelicId, number>> = {};
  private relicDraftChoices: RelicDef[] = [];
  private relicRerollUsed = false;

  private tempUpgrades: TempUpgrades = {
    damage: 0,
    health: 0,
    attackSpeed: 0,
    attackRange: 0,
    squadSpeed: 0,
    squadRespawn: 0,
  };

  private skillCooldowns: Record<SkillId, number> = {
    catnip: 0,
    barrage: 0,
    roar: 0,
  };
  private catnipTimer = 0;

  private hero: RenderHero = {
    commanderId: 'smoky',
    x: 0,
    y: 0,
    hp: 34,
    maxHp: 34,
    range: 150,
    aimAngle: 0,
    recoil: 0,
    hitFlash: 0,
    levelPop: 0,
    catnipActive: false,
    hasThorns: false,
  };
  private heroAttackCd = 0;

  private cats: SimCat[] = [];
  private dogs: SimDog[] = [];
  private corpses: RenderCorpse[] = [];
  private decals: RenderDecal[] = [];
  private saws: RenderOrbSaw[] = [];
  private projectiles: SimProjectile[] = [];
  private particles: RenderParticle[] = [];
  private lightnings: RenderLightning[] = [];
  private telegraphs: SimTelegraph[] = [];
  private fieldDrops: RenderFieldDrop[] = [];
  private hazards: SimBiomeHazard[] = [];
  private floatTexts: RenderFloatText[] = [];
  private loots: RenderLoot[] = [];
  private nextDogId = 1;
  private nextFieldDropId = 1;
  private focusedDogId: number | null = null;
  private fieldDropTimer = 18;
  private hazardTimer = 14;
  private treasureSpawnedThisWave = false;

  private laser: RenderLaserDot = {
    active: false,
    x: 0,
    y: 0,
    timer: 0,
  };

  private rally: RenderRally = {
    active: false,
    x: 0,
    y: 0,
    timer: 0,
    maxTimer: 8,
    pulse: 0,
    hasShockbell: false,
  };

  private isPointerDown = false;
  private lastHudPushMs = 0;
  private hudDirty = true;

  constructor(
    canvas: HTMLCanvasElement,
    save: SaveData,
    onHudChange: (hud: HudSnapshot) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.save = save;
    this.globalAuras = computeGlobalAuras(save.ownedCats);
    this.activeSynergies = computeActiveSynergies(save.equippedSquad, save.unlockedSlots);
    this.onHudChange = onHudChange;

    if (this.isAndroid && typeof document !== 'undefined') {
      document.body.classList.add('platform-android');
    }

    this.resize();
    this.setupTitleDemo();
    this.bindInput();
  }

  private acquireHitSet(): Set<number> {
    const s = this.hitSetPool.pop();
    if (s) {
      s.clear();
      return s;
    }
    return new Set<number>();
  }

  private releaseHitSet(s: Set<number>): void {
    if (this.hitSetPool.length < 48) {
      s.clear();
      this.hitSetPool.push(s);
    }
  }

  private clearProjectiles(): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      this.releaseHitSet(this.projectiles[i].hitIds);
    }
    this.projectiles.length = 0;
  }

  private clearEnemyProjectiles(): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.projectiles[i].fromEnemy) {
        this.releaseHitSet(this.projectiles[i].hitIds);
        const last = this.projectiles.length - 1;
        if (i !== last) this.projectiles[i] = this.projectiles[last];
        this.projectiles.pop();
      }
    }
  }

  private updatePerfGovernor(rawMs: number): void {
    // Keep desktop/iPad high quality completely untouched; govern Android WebView smoothly
    if (!this.isAndroid) return;
    if (rawMs <= 4 || rawMs > 180) return;

    const dtSec = rawMs / 1000;
    this.perfWarmupSec += dtSec;
    this.frameEmaMs = this.frameEmaMs * 0.92 + rawMs * 0.08;
    if (this.perfWarmupSec < 1.2) return;

    if (this.perfTier === 0) {
      if (this.frameEmaMs > 22) {
        this.perfBadSec += dtSec;
      } else {
        this.perfBadSec = Math.max(0, this.perfBadSec - dtSec * 0.5);
      }
      if (this.perfBadSec >= 1.8) {
        this.setPerfTier(1);
      }
    } else if (this.perfTier === 1) {
      if (this.frameEmaMs > 28) {
        this.perfBadSec += dtSec;
        this.perfGoodSec = 0;
      } else if (this.frameEmaMs < 15.5) {
        this.perfGoodSec += dtSec;
        this.perfBadSec = 0;
      } else {
        this.perfBadSec = Math.max(0, this.perfBadSec - dtSec * 0.5);
        this.perfGoodSec = Math.max(0, this.perfGoodSec - dtSec * 0.5);
      }
      if (this.perfBadSec >= 1.8) {
        this.setPerfTier(2);
      } else if (this.perfGoodSec >= 6.0) {
        this.setPerfTier(0);
      }
    } else {
      if (this.frameEmaMs < 16.0) {
        this.perfGoodSec += dtSec;
      } else {
        this.perfGoodSec = Math.max(0, this.perfGoodSec - dtSec * 0.5);
      }
      if (this.perfGoodSec >= 7.0) {
        this.setPerfTier(1);
      }
    }
  }

  private setPerfTier(tier: 0 | 1 | 2): void {
    if (this.perfTier === tier) return;
    this.perfTier = tier;
    this.perfBadSec = 0;
    this.perfGoodSec = 0;
    this.perfWarmupSec = 0;
    this.frameEmaMs = 16.67;
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('perf-low', tier >= 2);
    }
    this.resize();
  }

  public setSave(save: SaveData): void {
    this.save = save;
    this.globalAuras = computeGlobalAuras(save.ownedCats);
    this.activeSynergies = computeActiveSynergies(save.equippedSquad, save.unlockedSlots);
    this.hero.commanderId = save.selectedCommander;
    if (this.screen === 'title') {
      this.rebuildSquadForScene();
      this.syncHeroStats(true);
      this.dirtyStoppedFrame = true;
    }
    this.hudDirty = true;
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastFrameMs = performance.now();
    const tick = (nowMs: number) => {
      this.rafId = window.requestAnimationFrame(tick);
      const rawMs = nowMs - this.lastFrameMs;
      this.lastFrameMs = nowMs;

      if (this.platformPaused || this.screen === 'paused' || this.screen === 'relic_draft') {
        if (this.dirtyStoppedFrame) {
          this.dirtyStoppedFrame = false;
          this.renderFrame();
        }
        return;
      }

      if (this.screen === 'playing') {
        telemetry.recordGameplayFrame(rawMs, nowMs);
        this.updatePerfGovernor(rawMs);
      }

      const clampedDt = Math.min(0.055, Math.max(0.001, rawMs / 1000));
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - clampedDt);
        this.cameraShake = Math.max(0, this.cameraShake - clampedDt * 2.2);
        this.renderFrame();
        return;
      }
      const scaledDt = this.screen === 'playing' ? clampedDt * this.speedMult : clampedDt;

      if (scaledDt > 0.025) {
        const half = scaledDt * 0.5;
        this.stepSimulation(half);
        this.stepSimulation(half);
      } else {
        this.stepSimulation(scaledDt);
      }

      this.renderFrame();

      const hudInterval = this.isAndroid ? 160 : 120;
      if (
        (this.hudDirty && this.screen !== 'playing') ||
        nowMs - this.lastHudPushMs >= hudInterval
      ) {
        this.hudDirty = false;
        this.lastHudPushMs = nowMs;
        this.pushHud();
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect?.width || window.innerWidth));
    this.height = Math.max(480, Math.round(rect?.height || window.innerHeight));
    const isTouch = platformBridge.isTouchDevice();
    const rawDpr = window.devicePixelRatio || 1;
    let fitScale: number;
    if (this.isAndroid) {
      const baseDpr = Math.min(1.2, rawDpr);
      const pixelFit = Math.sqrt(ANDROID_MAX_PIXELS / Math.max(1, this.width * this.height));
      const tierScale = this.perfTier === 2 ? 0.72 : this.perfTier === 1 ? 0.84 : 1.0;
      const baseFit = Math.min(baseDpr, ANDROID_MAX_DIM / this.width, ANDROID_MAX_DIM / this.height, pixelFit);
      fitScale = Math.max(0.5, baseFit * tierScale);
    } else {
      const targetDpr = isTouch ? Math.min(1.75, rawDpr) : Math.min(2, rawDpr);
      const maxDim = isTouch ? 2048 : 2560;
      fitScale = Math.min(targetDpr, maxDim / this.width, maxDim / this.height);
    }
    this.dpr = fitScale;
    this.canvas.width = Math.max(1, Math.round(this.width * fitScale));
    this.canvas.height = Math.max(1, Math.round(this.height * fitScale));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.dirtyStoppedFrame = true;
  }

  public setPlatformPaused(paused: boolean): void {
    this.platformPaused = paused;
    telemetry.setSamplingActive(!paused && this.screen === 'playing');
    if (!paused) this.dirtyStoppedFrame = true;
  }

  public setManualPaused(paused: boolean): void {
    if (this.screen !== 'playing' && this.screen !== 'paused') return;
    this.screen = paused ? 'paused' : 'playing';
    telemetry.setSamplingActive(!paused && !this.platformPaused);
    soundEngine.setPaused(paused);
    this.dirtyStoppedFrame = true;
    this.hudDirty = true;
    this.pushHud();
  }

  public toggleSpeed(): void {
    this.speedMult = this.speedMult === 1 ? 2 : 1;
    soundEngine.play('click');
    this.hudDirty = true;
    this.pushHud();
  }

  public setPreviewTier(tierId: WorldTierId): void {
    this.previewTierId = tierId;
    this.dirtyStoppedFrame = true;
  }

  public startDailySiege(): void {
    const today = getTodayDailySiege();
    this.activeDailyMutator = today.mutator;
    this.activeRunTierId = today.featuredTierId;
    this.startNewRun(true);
  }

  public startNewRun(isDaily = false): void {
    if (!isDaily) {
      this.activeDailyMutator = null;
      this.activeRunTierId = this.save.selectedTier;
    }
    this.previewTierId = null;
    soundEngine.unlock();
    soundEngine.setMusicMode('battle');
    soundEngine.setFrenzyTempo(false);
    soundEngine.ensureBgmStarted();
    soundEngine.play('rally');
    telemetry.markFirstInteraction('start_run');

    this.screen = 'playing';
    this.perfWarmupSec = 0;
    this.perfBadSec = 0;
    this.perfGoodSec = 0;
    this.frameEmaMs = 16.67;
    this.speedMult = 1;
    this.runTime = 0;
    this.wave = 1;
    this.waveTimer = 0;
    this.waveDuration = WAVE_DURATION_BASE;
    this.spawnTimer = 0.15;
    this.bossSpawnedThisWave = false;
    this.bossBannerTimer = 0;
    this.fishBones = 0;
    this.runFishEarned = 0;
    this.runDogTags = 0;
    this.runTunaCans = 0;
    this.kills = 0;
    this.bossesSlain = 0;
    this.commanderHitCount = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.newlyUnlockedCommander = null;
    this.newlyUnlockedTier = null;
    this.globalAuras = computeGlobalAuras(this.save.ownedCats);
    this.activeSynergies = computeActiveSynergies(this.save.equippedSquad, this.save.unlockedSlots);
    this.watchedRewardedThisRun = false;
    this.reviveAvailable = true;
    this.isNewBestThisRun = false;
    this.runFinalized = false;
    this.crownTagRemainder = 0;
    this.crownTunaRemainder = 0;
    this.rallyHintAlpha = !this.save.hasUsedRally ? 1 : 0;
    this.summary = null;
    this.focusedDogId = null;
    this.catnipTimer = 0;
    this.relicStacks = {};
    this.relicDraftChoices = [];
    this.relicRerollUsed = false;
    this.skillCooldowns = { catnip: 0, barrage: 0, roar: 0 };
    this.rally.active = false;
    this.rally.hasShockbell = false;
    this.laser.active = false;
    this.laser.timer = 0;
    this.fieldDropTimer = 11;
    this.hazardTimer = 13;
    this.treasureSpawnedThisWave = false;
    this.hitStopTimer = 0;
    this.rallyThunderCd = 0;
    this.laserDroneCd = 4.5;
    this.tempUpgrades = {
      damage: 0,
      health: 0,
      attackSpeed: 0,
      attackRange: 0,
      squadSpeed: 0,
      squadRespawn: 0,
    };

    this.dogs.length = 0;
    this.corpses.length = 0;
    this.decals.length = 0;
    this.saws.length = 0;
    this.laserBeam = null;
    this.clearProjectiles();
    this.particles.length = 0;
    this.lightnings.length = 0;
    this.telegraphs.length = 0;
    this.fieldDrops.length = 0;
    this.hazards.length = 0;
    this.floatTexts.length = 0;
    this.loots.length = 0;

    this.hero.commanderId = this.save.selectedCommander;
    this.hero.hasThorns = false;
    this.syncHeroStats(true);
    this.rebuildSquadForScene();

    telemetry.setSamplingActive(true);
    telemetry.trackRunStart(this.cats.length, this.save.bestWave);
    platformBridge.haptic('medium', this.save.hapticsEnabled);
    this.hudDirty = true;
    this.pushHud();
  }

  public returnToTitle(): void {
    this.screen = 'title';
    soundEngine.setPaused(false);
    soundEngine.setMusicMode('hub');
    soundEngine.setFrenzyTempo(false);
    telemetry.setSamplingActive(false);
    this.setupTitleDemo();
    this.hudDirty = true;
    this.pushHud();
  }

  public setupTitleDemo(): void {
    this.wave = 1;
    this.dogs.length = 0;
    this.corpses.length = 0;
    this.decals.length = 0;
    this.saws.length = 0;
    this.laserBeam = null;
    this.clearProjectiles();
    this.particles.length = 0;
    this.lightnings.length = 0;
    this.telegraphs.length = 0;
    this.fieldDrops.length = 0;
    this.hazards.length = 0;
    this.floatTexts.length = 0;
    this.loots.length = 0;
    this.rally.active = false;
    this.laser.active = false;
    this.laser.timer = 0;
    this.catnipTimer = 0;
    this.relicStacks = {};
    this.tempUpgrades = {
      damage: 0,
      health: 0,
      attackSpeed: 0,
      attackRange: 0,
      squadSpeed: 0,
      squadRespawn: 0,
    };
    this.hero.commanderId = this.save.selectedCommander;
    this.hero.hasThorns = false;
    this.syncHeroStats(true);
    this.rebuildSquadForScene();
    this.spawnTimer = 0.8;
  }

  public getScreen(): GameScreen {
    return this.screen;
  }

  private getRelicCount(id: RelicId): number {
    return this.relicStacks[id] || 0;
  }

  private getSynergyTier(tag: SynergyTag): 0 | 1 | 2 {
    const found = this.activeSynergies.find((s) => s.tag === tag);
    return found ? found.tier : 0;
  }

  // ---- Stats formulas ----

  private getCommanderDef() {
    return COMMANDER_BY_ID[this.hero.commanderId];
  }

  private getTierDef() {
    if (this.activeDailyMutator) {
      return WORLD_TIER_BY_ID[this.activeRunTierId] || WORLD_TIER_BY_ID[1];
    }
    return WORLD_TIER_BY_ID[this.save.selectedTier] || WORLD_TIER_BY_ID[1];
  }

  private getHeroDamage(): number {
    const cmd = this.getCommanderDef();
    const lvl = this.save.permUpgrades.damage + this.tempUpgrades.damage;
    const auraMult = 1 + this.globalAuras.heroDmg / 100;
    const mutMult = this.activeDailyMutator?.id === 'glass_cannon' ? 2 : 1;
    return Math.round((cmd.baseDamage + lvl * (cmd.weaponKind === 'mortar' ? 4.2 : 3.2)) * auraMult * mutMult);
  }

  private getHeroMaxHp(): number {
    const cmd = this.getCommanderDef();
    const lvl = this.save.permUpgrades.health + this.tempUpgrades.health;
    const auraMult = 1 + this.globalAuras.heroHp / 100;
    return Math.round((cmd.baseHp + lvl * 10) * auraMult);
  }

  private getHeroAttackDelay(): number {
    const cmd = this.getCommanderDef();
    const lvl = this.save.permUpgrades.attackSpeed + this.tempUpgrades.attackSpeed;
    const base = cmd.baseAttackDelay / Math.pow(1.09, lvl);
    const catnipBoost = this.catnipTimer > 0 ? 1.75 : 1;
    const luckyStacks = this.comboCount >= 5 ? this.getRelicCount('bounty_magnet') : 0;
    const luckyBoost = 1 + luckyStacks * 0.15;
    return Math.max(0.12, base / (catnipBoost * luckyBoost));
  }

  private getHeroRange(): number {
    const cmd = this.getCommanderDef();
    const lvl = this.save.permUpgrades.attackRange + this.tempUpgrades.attackRange;
    const auraMult = 1 + this.globalAuras.heroRange / 100;
    return Math.min(248, cmd.baseAttackRange * Math.pow(1.055, lvl) * auraMult);
  }

  private getSquadSpeedMult(): number {
    const lvl = this.save.permUpgrades.squadSpeed + this.tempUpgrades.squadSpeed;
    const auraMult = 1 + this.globalAuras.squadSpeed / 100;
    const swiftTier = this.getSynergyTier('swift');
    const synMult = swiftTier === 2 ? 1.3 : swiftTier === 1 ? 1.18 : 1;
    const mutMult = this.activeDailyMutator?.id === 'turbo_zoomies' ? 1.4 : 1;
    return Math.pow(1.08, lvl) * auraMult * synMult * mutMult * (this.catnipTimer > 0 ? 1.5 : 1);
  }

  private getSquadRespawnMult(): number {
    const lvl = this.save.permUpgrades.squadRespawn + this.tempUpgrades.squadRespawn;
    return Math.max(0.35, Math.pow(0.92, lvl));
  }

  private getCatEffectiveLevel(cat: SimCat): number {
    const perm = this.save.ownedCats[cat.catId]?.level ?? 1;
    return perm + cat.tempLevel;
  }

  private getCatStarMult(catId: string): number {
    const stars = Math.max(1, this.save.ownedCats[catId]?.stars ?? 1);
    return 1 + (stars - 1) * 0.25;
  }

  private getCatMaxHp(cat: SimCat): number {
    const def = CAT_BY_ID[cat.catId];
    const lvl = this.getCatEffectiveLevel(cat);
    const tierMult = 1 + cat.tier * 0.28;
    const starMult = this.getCatStarMult(cat.catId);
    const alphaMult = 1 + this.getRelicCount('pack_alpha') * 0.25;
    const auraMult = 1 + this.globalAuras.squadHp / 100;
    const tankTier = this.getSynergyTier('tank');
    const synMult = tankTier === 2 ? 1.45 : tankTier === 1 ? 1.25 : 1;
    return Math.round(def.baseHp * (1 + (lvl - 1) * 0.28) * tierMult * starMult * alphaMult * auraMult * synMult);
  }

  private getCatDamage(cat: SimCat): number {
    const def = CAT_BY_ID[cat.catId];
    const lvl = this.getCatEffectiveLevel(cat);
    const tierMult = 1 + cat.tier * 0.32;
    const starMult = this.getCatStarMult(cat.catId);
    const alphaMult = 1 + this.getRelicCount('pack_alpha') * 0.3;
    const megaMult = 1 + this.getRelicCount('mega_cat') * 0.4;
    const bellMult = cat.bellBuffed ? 1 + this.getRelicCount('bouncing_bell') * 0.35 : 1;
    const auraMult = 1 + this.globalAuras.squadDmg / 100;
    const mutMult = this.activeDailyMutator?.id === 'glass_cannon' ? 2 : 1;
    return Math.round(
      def.baseDamage *
        (1 + (lvl - 1) * 0.25) *
        tierMult *
        starMult *
        alphaMult *
        megaMult *
        bellMult *
        auraMult *
        mutMult
    );
  }

  private syncHeroStats(fullHeal: boolean): void {
    const prevMax = this.hero.maxHp;
    const nextMax = this.getHeroMaxHp();
    this.hero.maxHp = nextMax;
    if (fullHeal) {
      this.hero.hp = nextMax;
    } else if (nextMax > prevMax) {
      this.hero.hp = Math.min(nextMax, this.hero.hp + (nextMax - prevMax));
    }
    this.hero.range = this.getHeroRange();
    this.hero.hasThorns = this.getRelicCount('iron_bastion') > 0;
  }

  private rebuildSquadForScene(): void {
    this.cats.length = 0;
    const equipped = this.save.equippedSquad.slice(0, this.save.unlockedSlots);
    const count = equipped.filter((id) => id && CAT_BY_ID[id]).length;
    let idx = 0;
    for (let s = 0; s < equipped.length; s++) {
      const id = equipped[s];
      if (!id || !CAT_BY_ID[id]) continue;
      const angle = (idx / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
      const dist = 62;
      const cat: SimCat = {
        slotIndex: s,
        catId: id,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        vx: 0,
        vy: 0,
        facing: angle,
        hp: 10,
        maxHp: 10,
        alive: true,
        respawnTimer: 0,
        respawnTotal: CAT_BY_ID[id].respawnTime,
        walkPhase: idx * 1.3,
        attackAnim: 0,
        hitFlash: 0,
        tier: 0,
        rallying: false,
        bellBuffed: false,
        rallyPop: 0,
        tempLevel: 0,
        attackCooldown: 0.2,
        roamX: Math.cos(angle) * dist,
        roamY: Math.sin(angle) * dist,
        roamWait: 0.4 + idx * 0.3,
        hitCount: 0,
        dustTimer: 0,
      };
      cat.maxHp = this.getCatMaxHp(cat);
      cat.hp = cat.maxHp;
      this.cats.push(cat);
      idx++;
    }
  }

  private noteMission(metric: Parameters<typeof incrementMissionProgress>[1], delta = 1): void {
    if (this.screen !== 'playing') return;
    if (incrementMissionProgress(this.save, metric, delta)) {
      this.missionToast = `🎯 ${t('toastBountyDone')}`;
      this.missionToastTimer = 2.8;
      scheduleSave(this.save);
      this.hudDirty = true;
    }
  }

  // ---- Relic Draft ----

  private openRelicDraft(): void {
    const choices = rollRelicChoices(this.relicStacks, 3);
    if (choices.length === 0) return;
    this.relicDraftChoices = choices;
    this.relicRerollUsed = false;
    this.screen = 'relic_draft';
    telemetry.setSamplingActive(false);
    soundEngine.play('relic');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    this.dirtyStoppedFrame = true;
    this.hudDirty = true;
    this.pushHud();
  }

  public pickRelic(id: RelicId): void {
    if (this.screen !== 'relic_draft') return;
    this.relicStacks[id] = (this.relicStacks[id] || 0) + 1;
    this.relicDraftChoices = [];
    this.screen = 'playing';
    this.syncHeroStats(false);
    this.rally.hasShockbell = this.getRelicCount('bouncing_bell') > 0;

    if (id === 'pack_alpha') {
      for (const c of this.cats) {
        const prev = c.maxHp;
        c.maxHp = this.getCatMaxHp(c);
        if (c.alive) c.hp = Math.min(c.maxHp, c.hp + Math.max(4, c.maxHp - prev));
      }
    }

    this.spawnRing(0, 0, 24, 155, '#ffd740', 0.5);
    this.spawnFloatText(0, -38, 'RELIC EQUIPPED!', '#ffd740', 1.35);
    soundEngine.play('promote');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    platformBridge.sendAnalytics('relic_picked', { relic: id, wave: this.wave });
    telemetry.setSamplingActive(true);
    this.hudDirty = true;
    this.pushHud();
  }

  public async tryRerollRelics(): Promise<boolean> {
    if (this.screen !== 'relic_draft' || this.relicRerollUsed) return false;
    const ok = await platformBridge.showRewarded('reroll_relic');
    if (!ok) return false;
    this.watchedRewardedThisRun = true;
    this.relicRerollUsed = true;
    const excludeIds = this.relicDraftChoices.map((r) => r.id);
    this.relicDraftChoices = rollRelicChoices(this.relicStacks, 3, excludeIds);
    soundEngine.play('relic');
    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  public async activateFrenzyBoost(): Promise<boolean> {
    if (this.frenzyBoostTimer > 0) return false;
    const ok = await platformBridge.showRewarded('frenzy_boost');
    if (!ok) return false;
    this.watchedRewardedThisRun = true;
    this.frenzyBoostTimer = 120; // 2 minutes of 2x Fish Bones!
    soundEngine.play('promote');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    this.spawnFloatText(0, -40, '2× BONE FRENZY!', '#ffd54f', 1.35);
    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  // ---- Player Actions ----

  public buyTempUpgrade(key: UpgradeKey): boolean {
    if (this.screen !== 'playing') return false;
    if (!(key in this.tempUpgrades)) return false;
    const tKey = key as keyof TempUpgrades;
    const cost = getTempUpgradeCost(key, this.tempUpgrades[tKey], this.save.permUpgrades[key]);
    if (this.fishBones < cost) return false;

    this.fishBones -= cost;
    this.tempUpgrades[tKey] += 1;
    this.syncHeroStats(false);
    this.hero.levelPop = 1;
    this.spawnRing(0, 0, 26, 75, '#ffd740', 0.4);
    soundEngine.play('upgrade');
    platformBridge.haptic('light', this.save.hapticsEnabled);
    telemetry.trackUpgrade('temp', key, this.tempUpgrades[tKey]);
    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  public buyCatTempLevel(slotIndex: number): boolean {
    if (this.screen !== 'playing') return false;
    const cat = this.cats.find((c) => c.slotIndex === slotIndex);
    if (!cat) return false;
    const permLvl = this.save.ownedCats[cat.catId]?.level ?? 1;
    const cost = getCatTempLevelCost(cat.tempLevel, permLvl);
    if (this.fishBones < cost) return false;

    this.fishBones -= cost;
    cat.tempLevel += 1;
    const newTier = Math.min(3, Math.floor(cat.tempLevel / 3));
    const promoted = newTier > cat.tier;
    cat.tier = newTier;
    const prevMax = cat.maxHp;
    cat.maxHp = this.getCatMaxHp(cat);
    if (cat.alive) {
      cat.hp = Math.min(cat.maxHp, cat.hp + Math.max(4, cat.maxHp - prevMax));
    }

    if (promoted) {
      this.noteMission('promotes', 1);
      soundEngine.play('promote');
      platformBridge.haptic('success', this.save.hapticsEnabled);
      this.spawnRing(cat.x, cat.y, 12, 64, '#ffd740', 0.5);
      this.spawnFloatText(cat.x, cat.y - 24, `★ PROMOTED!`, '#ffd740', 1.25);
    } else {
      soundEngine.play('upgrade');
      platformBridge.haptic('light', this.save.hapticsEnabled);
      this.spawnRing(cat.x, cat.y, 10, 34, '#7ae8ff', 0.32);
      this.spawnFloatText(cat.x, cat.y - 18, `LVL UP!`, '#7ae8ff', 1.0);
    }
    telemetry.trackUpgrade('cat_temp', cat.catId, cat.tempLevel);
    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  public useSkill(id: SkillId): boolean {
    if (this.screen !== 'playing') return false;
    if (this.skillCooldowns[id] > 0) return false;
    const def = SKILLS.find((s) => s.id === id);
    if (!def) return false;

    const cdMult = Math.pow(0.78, this.getRelicCount('catnip_overdose'));
    this.skillCooldowns[id] = Math.max(3, def.cooldown * cdMult);
    telemetry.trackSkillUsed(id, this.wave);
    this.noteMission('skills', 1);

    if (id === 'catnip') {
      this.catnipTimer = 6.0;
      soundEngine.play('catnip');
      platformBridge.haptic('medium', this.save.hapticsEnabled);
      this.spawnRing(0, 0, 24, this.hero.range, '#5ef078', 0.55);
      this.spawnFloatText(0, -34, 'CATNIP FRENZY!', '#7dff95', 1.35);
      for (const c of this.cats) {
        if (c.alive) this.spawnBurst(c.x, c.y, '#5ef078', 6);
      }
    } else if (id === 'barrage') {
      soundEngine.play('barrage');
      platformBridge.haptic('heavy', this.save.hapticsEnabled);
      this.cameraShake = Math.max(this.cameraShake, 0.55);
      const count = 10;
      const skillMult = 1 + this.globalAuras.skillPower / 100;
      const dmg = Math.round(this.getHeroDamage() * 2.35 * skillMult);
      const bounces = this.getRelicCount('ricochet_yarn');
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + this.hero.aimAngle;
        this.projectiles.push({
          x: Math.cos(a) * 18,
          y: Math.sin(a) * 18,
          vx: Math.cos(a) * 340,
          vy: Math.sin(a) * 340,
          color: '#ffbe33',
          kind: 'barrage',
          radius: 8,
          spin: 0,
          fromEnemy: false,
          fromCommander: false,
          damage: dmg,
          pierce: 4,
          bouncesLeft: bounces,
          splashRadius: 0,
          knockback: 72,
          slowDur: 0,
          life: 1.1,
          hitIds: this.acquireHitSet(),
        });
      }
      this.spawnRing(0, 0, 18, 95, '#ffbe33', 0.35);
      this.spawnFloatText(0, -34, 'YARN BARRAGE!', '#ffd54f', 1.3);
    } else if (id === 'roar') {
      soundEngine.play('roar');
      platformBridge.haptic('success', this.save.hapticsEnabled);
      this.cameraShake = Math.max(this.cameraShake, 0.6);
      const skillMult = 1 + this.globalAuras.skillPower / 100;
      const healAmt = Math.round(this.hero.maxHp * 0.35 * skillMult);
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + healAmt);
      this.spawnFloatText(0, -36, `+${healAmt} HP ROAR!`, '#6ec6ff', 1.3);
      this.spawnRing(0, 0, 22, 175, '#4fc3f7', 0.5);

      for (const c of this.cats) {
        c.alive = true;
        c.respawnTimer = 0;
        c.hp = c.maxHp;
        this.spawnRing(c.x, c.y, 10, 38, '#6ec6ff', 0.35);
      }
      for (const d of this.dogs) {
        if (d.dead) continue;
        const dist = Math.hypot(d.x, d.y) || 1;
        if (dist < 190) {
          const push = DEF_KNOCK_FORCE(d.kind) * 1.45;
          d.knockVx += (d.x / dist) * push;
          d.knockVy += (d.y / dist) * push;
        }
      }
      // Clear enemy bone projectiles in mid-air!
      this.clearEnemyProjectiles();
      this.sweepDeadDogs();
    }

    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  public async tryReviveWithAd(): Promise<boolean> {
    if (this.screen !== 'defeat' || !this.reviveAvailable || this.summary?.doubled) return false;
    const rewarded = await platformBridge.showRewarded('revive');
    if (!rewarded) return false;

    this.watchedRewardedThisRun = true;
    this.reviveAvailable = false;
    this.screen = 'playing';
    this.summary = null;
    this.hero.hp = Math.round(this.hero.maxHp * 0.65);

    for (const c of this.cats) {
      c.alive = true;
      c.respawnTimer = 0;
      c.hp = c.maxHp;
    }
    this.telegraphs.length = 0;
    this.clearEnemyProjectiles();
    for (const d of this.dogs) {
      if (d.dead) continue;
      // Disarm any Corgi Sapper whose telegraph was cleared so it never soft-locks frozen on field
      d.armingSapper = false;
      d.fuseProgress = 0;
      const dist = Math.hypot(d.x, d.y) || 1;
      const pushDist = Math.max(dist, this.hero.range + 45);
      d.x = (d.x / dist) * pushDist;
      d.y = (d.y / dist) * pushDist;
    }
    this.spawnRing(0, 0, 24, 210, '#ffd740', 0.6);
    this.spawnFloatText(0, -34, 'SECOND WIND!', '#ffd740', 1.45);
    soundEngine.play('promote');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    telemetry.setSamplingActive(true);
    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  public async tryDoubleRunLoot(): Promise<boolean> {
    if (this.screen !== 'defeat' || !this.summary || this.summary.doubled) return false;
    const rewarded = await platformBridge.showRewarded('double_loot');
    if (!rewarded) return false;

    this.watchedRewardedThisRun = true;
    // Prevent 3x currency dupe exploit: cashing out 2x run loot closes revive for this run
    this.reviveAvailable = false;
    this.save.dogTags += this.summary.dogTagsEarned;
    this.save.tunaCans += this.summary.tunaCansEarned;
    this.summary = {
      ...this.summary,
      dogTagsEarned: this.summary.dogTagsEarned * 2,
      tunaCansEarned: this.summary.tunaCansEarned * 2,
      doubled: true,
    };
    scheduleSave(this.save, true);
    soundEngine.play('adopt');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    this.hudDirty = true;
    this.pushHud();
    return true;
  }

  // ---- Input: Tap/Drag Rally Flag & Focus Target ----

  private bindInput(): void {
    const toWorld = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const { scale, cx, cy } = this.renderer.getWorldScale(this.width, this.height);
      return { wx: (px - cx) / scale, wy: (py - cy) / scale };
    };

    const triggerShockbell = (rx: number, ry: number) => {
      const bellStacks = this.getRelicCount('bouncing_bell');
      if (bellStacks > 0) {
        this.spawnRing(rx, ry, 14, 72, '#ffab40', 0.34);
        const dmg = Math.round(this.getHeroDamage() * (0.85 * bellStacks));
        for (let i = this.dogs.length - 1; i >= 0; i--) {
          const d = this.dogs[i];
          if (d.dead || d.burrowed) continue;
          const dist = Math.hypot(d.x - rx, d.y - ry);
          if (dist <= 72 + d.radius) {
            const a = Math.atan2(d.y - ry, d.x - rx);
            this.damageDog(d, dmg, false, a, 120);
          }
        }
      }

      // Thunder Flag relic: calls a crackling sky lightning bolt onto the Rally tap!
      const thunderStacks = this.getRelicCount('rally_thunder');
      if (thunderStacks > 0 && this.rallyThunderCd <= 0) {
        this.rallyThunderCd = 2.4;
        this.lightnings.push({
          points: [
            { x: rx - 14, y: ry - 220 },
            { x: rx + 12, y: ry - 140 },
            { x: rx - 10, y: ry - 65 },
            { x: rx, y: ry },
          ],
          life: 0.28,
          maxLife: 0.28,
        });
        this.spawnRing(rx, ry, 14, 86, '#7af5ff', 0.38);
        this.spawnDecal(rx, ry, 28, 'scorch');
        this.cameraShake = Math.max(this.cameraShake, 0.36);
        soundEngine.play('lightning');
        const tdmg = Math.round(this.getHeroDamage() * (1.6 + thunderStacks * 0.85));
        for (let i = this.dogs.length - 1; i >= 0; i--) {
          const d = this.dogs[i];
          if (d.dead || d.burrowed) continue;
          if (Math.hypot(d.x - rx, d.y - ry) <= 86 + d.radius) {
            const a = Math.atan2(d.y - ry, d.x - rx);
            this.damageDog(d, tdmg, true, a, 135);
          }
        }
      }
      this.sweepDeadDogs();
    };

    const placeRally = (clientX: number, clientY: number, isDrag: boolean) => {
      if (this.screen !== 'playing') return;
      const { wx, wy } = toWorld(clientX, clientY);
      const maxR = Math.min(235, this.hero.range * 1.18);
      const dist = Math.hypot(wx, wy);
      const clampedX = dist > maxR ? (wx / dist) * maxR : wx;
      const clampedY = dist > maxR ? (wy / dist) * maxR : wy;

      // Tap interactive Arena Toys (Laser Pointer / Supply Crate) first!
      if (!isDrag) {
        for (let i = this.fieldDrops.length - 1; i >= 0; i--) {
          const drop = this.fieldDrops[i];
          if (Math.hypot(drop.x - wx, drop.y - wy) <= 32) {
            this.fieldDrops.splice(i, 1);
            if (drop.kind === 'laser') {
              this.laser.active = true;
              this.laser.timer = 5.5;
              this.laser.x = clampedX;
              this.laser.y = clampedY;
              for (const c of this.cats) if (c.alive) c.rallyPop = 1;
              soundEngine.play('laser');
              platformBridge.haptic('success', this.save.hapticsEnabled);
              this.spawnRing(drop.x, drop.y, 12, 68, '#ff2640', 0.42);
              this.spawnFloatText(drop.x, drop.y - 20, 'LASER CHASE!', '#ff4d63', 1.3);
              this.missionToast = t('toastLaserChase');
              this.missionToastTimer = 2.6;
            } else {
              const bonus = 15 + this.wave * 4;
              const heal = Math.max(4, Math.round(this.hero.maxHp * 0.15));
              this.fishBones += bonus;
              this.runFishEarned += bonus;
              this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + heal);
              soundEngine.play('cratePop');
              platformBridge.haptic('success', this.save.hapticsEnabled);
              this.spawnBurst(drop.x, drop.y, '#ffd54f', 10);
              this.spawnRing(drop.x, drop.y, 10, 56, '#5ef078', 0.36);
              this.spawnFloatText(drop.x, drop.y - 18, `+${bonus} BONES & +${heal} HP!`, '#ffd54f', 1.2);
              this.spawnMagneticLoot(drop.x, drop.y, 'fish', -65, -245);
            }
            this.hudDirty = true;
            return;
          }
        }
      }

      // While Laser Chase is active, dragging moves the red dot directly!
      if (this.laser.active) {
        this.laser.x = clampedX;
        this.laser.y = clampedY;
        return;
      }

      if (!isDrag) {
        if (!this.save.hasUsedRally) {
          this.save.hasUsedRally = true;
          scheduleSave(this.save);
        }
        this.noteMission('rally', 1);
        let hitDog: SimDog | null = null;
        let bestDist = 36;
        for (const d of this.dogs) {
          if (d.dead || d.burrowed) continue;
          const dd = Math.hypot(d.x - wx, d.y - wy);
          if (dd < d.radius + 18 && dd < bestDist) {
            bestDist = dd;
            hitDog = d;
          }
        }
        if (hitDog) {
          this.focusedDogId = hitDog.id;
          this.rally.active = true;
          this.rally.x = hitDog.x;
          this.rally.y = hitDog.y;
          this.rally.timer = this.rally.maxTimer;
          soundEngine.play('rally');
          platformBridge.haptic('light', this.save.hapticsEnabled);
          this.spawnRing(hitDog.x, hitDog.y, 10, 42, '#ff595e', 0.35);
          triggerShockbell(hitDog.x, hitDog.y);
          this.hudDirty = true;
          return;
        }
      }

      this.rally.active = true;
      this.rally.x = clampedX;
      this.rally.y = clampedY;
      this.rally.timer = this.rally.maxTimer;
      if (!isDrag) {
        for (const c of this.cats) if (c.alive) c.rallyPop = 1;
        soundEngine.play('rally');
        platformBridge.haptic('light', this.save.hapticsEnabled);
        this.spawnRing(clampedX, clampedY, 8, 44, '#ffd54f', 0.36);
        triggerShockbell(clampedX, clampedY);
      }
      this.hudDirty = true;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      soundEngine.unlock();
      this.isPointerDown = true;
      placeRally(e.clientX, e.clientY, false);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown || this.screen !== 'playing') return;
      placeRally(e.clientX, e.clientY, true);
    });

    const endDrag = () => {
      this.isPointerDown = false;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      if (e.key === '1') this.useSkill('catnip');
      else if (e.key === '2') this.useSkill('barrage');
      else if (e.key === '3') this.useSkill('roar');
      else if (e.key === 'x' || e.key === 'X') this.toggleSpeed();
    });
  }

  // ---- Core Simulation Step ----

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.8);
    this.hero.recoil = Math.max(0, this.hero.recoil - dt * 5.5);
    this.hero.hitFlash = Math.max(0, this.hero.hitFlash - dt * 5.0);
    this.hero.levelPop = Math.max(0, this.hero.levelPop - dt * 3.5);
    this.bossBannerTimer = Math.max(0, this.bossBannerTimer - dt);

    if (this.missionToastTimer > 0) {
      this.missionToastTimer -= dt;
      if (this.missionToastTimer <= 0) {
        this.missionToast = '';
        this.hudDirty = true;
      }
    }

    if (this.screen === 'playing') {
      this.runTime += dt;
      if (this.catnipTimer > 0) this.catnipTimer = Math.max(0, this.catnipTimer - dt);
      if (this.frenzyBoostTimer > 0) this.frenzyBoostTimer = Math.max(0, this.frenzyBoostTimer - dt);
      this.hero.catnipActive = this.catnipTimer > 0;

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.comboCount = 0;
          this.hudDirty = true;
        }
      }

      for (const k of ['catnip', 'barrage', 'roar'] as SkillId[]) {
        if (this.skillCooldowns[k] > 0) {
          this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
        }
      }

      if (this.rally.active) {
        this.rally.timer -= dt;
        if (this.rally.timer <= 0) this.rally.active = false;
      }

      if (this.laser.active) {
        this.laser.timer -= dt;
        if (this.laser.timer <= 0) {
          this.laser.active = false;
          this.laser.timer = 0;
          this.hudDirty = true;
        }
      }

      this.updateFieldDrops(dt);
      this.updateBiomeHazards(dt);
      this.updateRelicSystems(dt);
      this.updateWaveSpawning(dt);
      if (this.save.hasUsedRally || this.wave > 1) {
        if (this.rallyHintAlpha > 0) this.rallyHintAlpha = Math.max(0, this.rallyHintAlpha - dt * 2.4);
      } else {
        this.rallyHintAlpha = Math.min(1, this.rallyHintAlpha + dt * 2.5);
      }
      const bossAliveNow = this.dogs.some((d) => !d.dead && DOG_DEFS[d.kind].isBoss);
      soundEngine.setMusicMode(bossAliveNow ? 'boss' : 'battle');
      soundEngine.setFrenzyTempo(this.catnipTimer > 0 || this.laser.active);
    } else if (this.screen === 'title') {
      this.updateTitleDemoSpawning(dt);
    }

    if (this.screen === 'defeat') {
      // Freeze combat after Keep falls; only let lingering particles & corpses settle cleanly.
      this.sweepDeadDogs();
      this.updateParticlesAndTexts(dt);
      return;
    }

    this.updateHeroCombat(dt);
    this.updateCats(dt);
    this.updateDogs(dt);
    this.updateTelegraphs(dt);
    this.updateProjectiles(dt);
    this.sweepDeadDogs();
    this.updateParticlesAndTexts(dt);
  }

  private sweepDeadDogs(): void {
    let write = 0;
    for (let read = 0; read < this.dogs.length; read++) {
      const d = this.dogs[read];
      if (d && !d.dead) {
        this.dogs[write++] = d;
      }
    }
    this.dogs.length = write;
  }

  private updateRelicSystems(dt: number): void {
    if (this.rallyThunderCd > 0) this.rallyThunderCd = Math.max(0, this.rallyThunderCd - dt);

    // 1. Orbiting Yarn Saws relic!
    const sawStacks = this.getRelicCount('yarn_saws');
    if (sawStacks > 0) {
      const sawCount = 1 + sawStacks;
      const orbitR = 78;
      this.sawAngle += dt * (2.5 + sawStacks * 0.3);
      this.saws.length = 0;
      for (let i = 0; i < sawCount; i++) {
        const a = this.sawAngle + (i / sawCount) * Math.PI * 2;
        this.saws.push({
          x: Math.cos(a) * orbitR,
          y: Math.sin(a) * orbitR,
          spin: this.simTime * 14,
        });
      }
      this.sawHitTick -= dt;
      if (this.sawHitTick <= 0) {
        this.sawHitTick = 0.24;
        const sawDmg = Math.max(2, Math.round(this.getHeroDamage() * (0.65 + sawStacks * 0.25)));
        for (const saw of this.saws) {
          for (let j = this.dogs.length - 1; j >= 0; j--) {
            const d = this.dogs[j];
            if (d.dead || d.burrowed) continue;
            if (Math.hypot(d.x - saw.x, d.y - saw.y) <= d.radius + 17) {
              const pushA = Math.atan2(d.y, d.x);
              this.damageDog(d, sawDmg, false, pushA, 65);
              this.spawnBurst(saw.x, saw.y, '#ffbe33', 2);
              soundEngine.play('slash');
            }
          }
        }
      }
    } else if (this.saws.length > 0) {
      this.saws.length = 0;
    }

    // 2. Auto-Laser Turret relic!
    const droneStacks = this.getRelicCount('laser_drone');
    if (droneStacks > 0) {
      if (this.laserBeam) {
        this.laserBeam.life -= dt;
        this.laserBeam.angle += this.laserBeamSweepDir * dt * 0.85;
        this.laserBeamTick -= dt;
        if (this.laserBeamTick <= 0) {
          this.laserBeamTick = 0.16;
          const beamDmg = Math.max(2, Math.round(this.getHeroDamage() * (0.55 + droneStacks * 0.25)));
          const bx = Math.cos(this.laserBeam.angle);
          const by = Math.sin(this.laserBeam.angle);
          for (let j = this.dogs.length - 1; j >= 0; j--) {
            const d = this.dogs[j];
            if (d.dead || d.burrowed) continue;
            const proj = d.x * bx + d.y * by;
            if (proj > 12 && proj < this.laserBeam.length + d.radius) {
              const perp = Math.abs(d.x * -by + d.y * bx);
              if (perp <= d.radius + 13) {
                this.damageDog(d, beamDmg, false, this.laserBeam.angle, 18);
                this.spawnBurst(d.x, d.y, '#ff4d63', 1);
              }
            }
          }
        }
        if (this.laserBeam.life <= 0) this.laserBeam = null;
      } else {
        this.laserDroneCd -= dt;
        if (this.laserDroneCd <= 0) {
          const target = this.dogs.find((d) => !d.dead && !d.burrowed && Math.hypot(d.x, d.y) <= this.hero.range + 40);
          if (target) {
            this.laserDroneCd = Math.max(3.6, 7.2 - (droneStacks - 1) * 0.9);
            const baseA = Math.atan2(target.y, target.x);
            this.laserBeamSweepDir = Math.random() < 0.5 ? 1 : -1;
            this.laserBeam = {
              angle: baseA - this.laserBeamSweepDir * 0.48,
              length: Math.min(240, this.hero.range * 1.12),
              life: 1.25,
              maxLife: 1.25,
            };
            this.laserBeamTick = 0;
            soundEngine.play('laser');
          }
        }
      }
    }
  }

  private updateFieldDrops(dt: number): void {
    for (let i = this.fieldDrops.length - 1; i >= 0; i--) {
      this.fieldDrops[i].life -= dt;
      if (this.fieldDrops[i].life <= 0) {
        this.fieldDrops.splice(i, 1);
      }
    }
    this.fieldDropTimer -= dt;
    if (this.fieldDropTimer <= 0 && this.fieldDrops.length < 2) {
      this.fieldDropTimer = 21 + Math.random() * 8;
      const angle = Math.random() * Math.PI * 2;
      const r = 68 + Math.random() * Math.max(36, this.hero.range * 0.72 - 68);
      const kind: 'laser' | 'crate' = Math.random() < 0.52 ? 'laser' : 'crate';
      this.fieldDrops.push({
        id: this.nextFieldDropId++,
        kind,
        x: Math.cos(angle) * r,
        y: Math.sin(angle) * r,
        life: 13,
        maxLife: 13,
      });
      this.spawnRing(Math.cos(angle) * r, Math.sin(angle) * r, 8, 36, kind === 'laser' ? '#ff4d63' : '#ffd54f', 0.35);
    }
  }

  private updateBiomeHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.life -= dt;
      hz.x += hz.vx * dt;
      hz.y += hz.vy * dt;
      if (hz.kind === 'dust_devil') {
        hz.tickTimer -= dt;
        if (hz.tickTimer <= 0) {
          hz.tickTimer = 0.25;
          for (const d of this.dogs) {
            if (!d.dead && !d.burrowed && Math.hypot(d.x - hz.x, d.y - hz.y) <= hz.radius + d.radius) {
              const a = Math.atan2(d.y - hz.y, d.x - hz.x) + 0.8;
              d.knockVx += Math.cos(a) * 110;
              d.knockVy += Math.sin(a) * 110;
            }
          }
          for (const c of this.cats) {
            if (c.alive && Math.hypot(c.x - hz.x, c.y - hz.y) <= hz.radius + 14) {
              const a = Math.atan2(c.y - hz.y, c.x - hz.x) + 0.8;
              c.x += Math.cos(a) * 14;
              c.y += Math.sin(a) * 14;
            }
          }
        }
      }
      if (hz.life <= 0) {
        this.hazards.splice(i, 1);
      }
    }

    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      const tierId = this.activeRunTierId;
      this.hazardTimer = tierId === 4 ? 12 : 16 + Math.random() * 5;
      if (tierId === 1) {
        // Tier 1: Wild Catnip Bloom — buffs cats standing inside!
        const a = Math.random() * Math.PI * 2;
        const r = 64 + Math.random() * 58;
        this.hazards.push({
          kind: 'catnip_bloom',
          x: Math.cos(a) * r,
          y: Math.sin(a) * r,
          radius: 44,
          life: 11,
          maxLife: 11,
          vx: 0,
          vy: 0,
          tickTimer: 0,
        });
        this.spawnFloatText(Math.cos(a) * r, Math.sin(a) * r - 24, 'CATNIP BLOOM!', '#7dff95', 1.05);
        soundEngine.play('catnipBloom');
      } else if (tierId === 2) {
        // Tier 2: Sweeping Dust Devil crossing the arena
        const a = Math.random() * Math.PI * 2;
        const sx = Math.cos(a) * 235;
        const sy = Math.sin(a) * 235;
        const tx = Math.cos(a + Math.PI + (Math.random() - 0.5) * 0.7) * 235;
        const ty = Math.sin(a + Math.PI + (Math.random() - 0.5) * 0.7) * 235;
        const dist = Math.hypot(tx - sx, ty - sy) || 1;
        this.hazards.push({
          kind: 'dust_devil',
          x: sx,
          y: sy,
          radius: 36,
          life: 7.5,
          maxLife: 7.5,
          vx: ((tx - sx) / dist) * 66,
          vy: ((ty - sy) / dist) * 66,
          tickTimer: 0,
        });
        soundEngine.play('dustDevil');
      } else if (tierId === 3) {
        // Tier 3: Blizzard Frost Patch slowing units inside
        const a = Math.random() * Math.PI * 2;
        const r = 74 + Math.random() * 68;
        this.hazards.push({
          kind: 'frost_patch',
          x: Math.cos(a) * r,
          y: Math.sin(a) * r,
          radius: 52,
          life: 11,
          maxLife: 11,
          vx: 0,
          vy: 0,
          tickTimer: 0,
        });
        soundEngine.play('frostPatch');
      } else {
        // Tier 4: Telegraphed Ember Meteor Strike hitting dogs AND cats!
        const a = Math.random() * Math.PI * 2;
        const r = 64 + Math.random() * 78;
        const mx = Math.cos(a) * r;
        const my = Math.sin(a) * r;
        const dmg = Math.round(14 * (1 + (this.wave - 1) * 0.16) * this.getTierDef().enemyDmgMult);
        this.telegraphs.push({
          x: mx,
          y: my,
          radius: 56,
          progress: 0,
          color: '#ff6d00',
          elapsed: 0,
          duration: 1.5,
          damage: dmg,
          sourceDogId: 0,
          isSapper: false,
          isMeteor: true,
        });
        this.spawnFloatText(mx, my - 26, 'METEOR!', '#ff9100', 1.1);
        soundEngine.play('meteorWarn');
      }
    }
  }

  private recordDogDiscovery(kind: DogKind): void {
    if (this.screen !== 'playing') return;
    if (!this.save.discoveredDogs.includes(kind)) {
      this.save.discoveredDogs.push(kind);
      const def = DOG_DEFS[kind];
      this.missionToast = t('toastNewDog', { name: locDog(kind).name });
      this.missionToastTimer = 3.2;
      scheduleSave(this.save);
      this.hudDirty = true;
    }
  }

  private updateTitleDemoSpawning(dt: number): void {
    this.spawnTimer -= dt;
    const aliveDogs = this.dogs.reduce((n, d) => n + (d.dead ? 0 : 1), 0);
    if (this.spawnTimer <= 0 && aliveDogs < 4) {
      this.spawnTimer = 2.0;
      this.spawnDog(Math.random() < 0.25 ? 'poodle' : 'grunt', 1);
    }
    this.hero.hp = this.hero.maxHp;
  }

  private updateWaveSpawning(dt: number): void {
    this.waveTimer += dt;
    const bossInterval = this.activeDailyMutator?.id === 'boss_rush' ? 3 : 5;
    const isBossWave = this.wave % bossInterval === 0;

    if (isBossWave && !this.bossSpawnedThisWave && this.waveTimer > 2.0) {
      this.bossSpawnedThisWave = true;
      // Biome-signature boss leads the rotation for each tier!
      const bossCycle: DogKind[] =
        this.activeRunTierId === 2
          ? ['boss_poodle', 'boss_rex', 'boss_barkus']
          : this.activeRunTierId >= 3
            ? ['boss_rex', 'boss_barkus', 'boss_poodle']
            : ['boss_barkus', 'boss_poodle', 'boss_rex'];
      const bossKind = bossCycle[(Math.floor(this.wave / bossInterval) - 1) % bossCycle.length];
      this.bossBannerTimer = 2.8;
      this.bossKind = bossKind;
      this.bossName = `${locDog(bossKind).name} (${t('wave', { n: this.wave })})`;
      this.spawnDog(bossKind, this.wave);
      soundEngine.play('bossHorn');
      platformBridge.haptic('heavy', this.save.hapticsEnabled);
      this.cameraShake = 0.65;
    }

    // Rare sparkling Treasure Husky! Guaranteed on Wave 4 so players discover it early, then ~30% chance per wave >= 3!
    if (
      !this.treasureSpawnedThisWave &&
      this.wave >= 3 &&
      this.waveTimer > 6.5 &&
      (this.wave === 4 || Math.random() < 0.3)
    ) {
      this.treasureSpawnedThisWave = true;
      this.spawnDog('treasure', this.wave);
      soundEngine.play('huskyAlert');
      platformBridge.haptic('medium', this.save.hapticsEnabled);
      this.missionToast = t('toastTreasureDog');
      this.missionToastTimer = 3.2;
      this.hudDirty = true;
    }

    const bossAlive = isBossWave && this.dogs.some((d) => !d.dead && DOG_DEFS[d.kind].isBoss);
    const MAX_ACTIVE_DOGS = 55;
    this.spawnTimer -= dt;
    const spawnInterval = Math.max(0.36, 1.48 * Math.pow(0.935, this.wave - 1));
    if (this.spawnTimer <= 0) {
      this.spawnTimer = spawnInterval;
      if (this.dogs.length < MAX_ACTIVE_DOGS) {
        const batch = this.wave >= 8 && Math.random() < 0.35 ? 2 : 1;
        for (let i = 0; i < batch && this.dogs.length < MAX_ACTIVE_DOGS; i++) {
          this.spawnDog(this.pickDogKindForWave(), this.wave);
          // Pull opening Wave 1 vanguard closer so action starts within ~1s on narrow 390px phones
          if (this.wave === 1 && this.waveTimer < 1.2 && this.dogs.length > 0) {
            const opening = this.dogs[this.dogs.length - 1];
            const d0 = Math.hypot(opening.x, opening.y) || 1;
            const nearR = 188;
            opening.x = (opening.x / d0) * nearR;
            opening.y = (opening.y / d0) * nearR;
          }
        }
      }
    }

    if (this.waveTimer >= this.waveDuration && !bossAlive) {
      this.advanceWave();
    }
  }

  private pickDogKindForWave(): DogKind {
    const isStampede = this.activeDailyMutator?.id === 'chihuahua_stampede';
    const pool: DogKind[] = [
      'grunt',
      'chihuahua',
      'dasher',
      'poodle',
      'raider',
      'medic',
      'drummer',
      'shield',
      'sapper',
      'burrower',
    ];
    const candidates: Array<{ kind: DogKind; w: number }> = [];
    let totalWeight = 0;
    for (const kind of pool) {
      const def = DOG_DEFS[kind];
      const minW = isStampede && kind === 'chihuahua' ? 1 : def.minWave;
      if (this.wave >= minW) {
        const w = isStampede && kind === 'chihuahua' ? 48 : def.weight;
        candidates.push({ kind, w });
        totalWeight += w;
      }
    }
    let r = Math.random() * totalWeight;
    for (const c of candidates) {
      r -= c.w;
      if (r <= 0) return c.kind;
    }
    return 'grunt';
  }

  private spawnDog(kind: DogKind, waveNum: number): void {
    const def = DOG_DEFS[kind];
    this.recordDogDiscovery(kind);

    const tier = this.getTierDef();
    const baseAngle = Math.random() * Math.PI * 2;
    // Daily Siege uses accessible balanced scaling (1.15x) regardless of featured visual biome!
    const tierHpMult = this.activeDailyMutator ? 1.15 : tier.enemyHpMult;
    const hpScale =
      (1 + (waveNum - 1) * 0.22 + Math.pow(Math.max(0, waveNum - 1), 1.3) * 0.042) *
      (this.screen === 'playing' ? tierHpMult : 1);
    const maxHp = Math.round(def.baseHp * hpScale);
    const stampedeSwarm =
      this.activeDailyMutator?.id === 'chihuahua_stampede' && kind === 'chihuahua' ? 8 : def.swarmCount;
    const count = stampedeSwarm && this.screen === 'playing' ? stampedeSwarm : 1;

    for (let s = 0; s < count; s++) {
      const spreadA = count > 1 ? (s - (count - 1) / 2) * 0.14 : 0;
      const spreadR = count > 1 ? (s % 2) * 14 : 0;
      const angle = baseAngle + spreadA;
      const sx = Math.cos(angle) * (SPAWN_RADIUS + spreadR);
      const sy = Math.sin(angle) * (SPAWN_RADIUS + spreadR);

      let escapeVx = 0;
      let escapeVy = 0;
      let facing = angle + Math.PI;
      if (def.isTreasure) {
        // Run on a chord crossing ~88px off center so players can intercept with Rally / Laser!
        const side = Math.random() < 0.5 ? 1 : -1;
        const tangentAngle = angle + Math.PI + side * 0.42;
        escapeVx = Math.cos(tangentAngle) * def.moveSpeed;
        escapeVy = Math.sin(tangentAngle) * def.moveSpeed;
        facing = tangentAngle;
      }

      this.dogs.push({
        id: this.nextDogId++,
        kind,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        facing,
        hp: maxHp,
        maxHp,
        radius: def.radius,
        walkPhase: Math.random() * Math.PI * 2,
        attackAnim: 0,
        hitFlash: 0,
        hitSquash: 0,
        slowTimer: 0,
        hasteTimer: 0,
        burrowed: Boolean(def.isBurrower),
        focused: false,
        fuseProgress: 0,
        attackCooldown: 0.45,
        specialCooldown: def.isMedic ? 2.4 : def.isDrummer ? 1.8 : 4.5,
        knockVx: 0,
        knockVy: 0,
        waveLevel: waveNum,
        armingSapper: false,
        dustTimer: 0,
        escapeVx,
        escapeVy,
      });
    }
  }

  private advanceWave(): void {
    const clearedWave = this.wave;
    const aliveCats = this.cats.filter((c) => c.alive).length;
    telemetry.trackWaveCleared(clearedWave, this.kills, aliveCats);
    this.noteMission('waves', 1);

    const frenzyMult = this.frenzyBoostTimer > 0 ? 2 : 1;
    const bonusBones = (6 + clearedWave * 2) * frenzyMult;
    this.fishBones += bonusBones;
    this.runFishEarned += bonusBones;
    this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + Math.round(this.hero.maxHp * 0.1));

    const tierId = this.activeRunTierId;
    if (this.activeDailyMutator) {
      const todayKey = getTodayDailySiege().dateKey;
      const prevDailyBest =
        this.save.dailySiegeDate === todayKey ? this.save.dailySiegeBestWave : 0;
      if (clearedWave > prevDailyBest) {
        this.save.dailySiegeDate = todayKey;
        this.save.dailySiegeBestWave = clearedWave;
        this.isNewBestThisRun = true;
        if (
          clearedWave >= this.activeDailyMutator.targetWave &&
          this.save.dailySiegeClaimedDate !== todayKey &&
          prevDailyBest < this.activeDailyMutator.targetWave
        ) {
          this.missionToast = t('toastDailyGoal');
          this.missionToastTimer = 3.5;
        }
        scheduleSave(this.save);
      }
    } else if (clearedWave > (this.save.tierBestWaves[tierId] || 0)) {
      this.save.tierBestWaves[tierId] = clearedWave;
      this.isNewBestThisRun = true;
      // Check if clearing the Tier unlock wave (Wave 10) unlocks the next World Tier!
      const nextTierId = (tierId + 1) as WorldTierId;
      const unlockWave = WORLD_TIER_BY_ID[nextTierId]?.unlockWaveTarget || 10;
      if (clearedWave >= unlockWave && tierId === this.save.unlockedTier && this.save.unlockedTier < 4) {
        const nextTier = nextTierId;
        this.save.unlockedTier = nextTier;
        this.newlyUnlockedTier = nextTier;
        this.missionToast = `🌍 ${t('toastUnlockTier', { t: nextTier, name: locTierName(nextTier) })}`;
        this.missionToastTimer = 3.8;
      }
      // Check if a wave milestone just became claimable!
      for (const ms of WAVE_MILESTONES) {
        if (
          ms.tierId === tierId &&
          ms.wave === clearedWave &&
          !this.save.claimedMilestones.includes(ms.id)
        ) {
          this.missionToast = `🏆 ${t('toastMilestoneReady', { w: ms.wave })}`;
          this.missionToastTimer = 3.2;
        }
      }
      scheduleSave(this.save);
    }

    if (!this.activeDailyMutator && clearedWave > this.save.bestWave) {
      this.save.bestWave = clearedWave;
      // Check free Commander wave-milestone unlocks!
      for (const cmd of COMMANDERS) {
        if (
          cmd.unlockWaveMilestone > 0 &&
          clearedWave >= cmd.unlockWaveMilestone &&
          !this.save.unlockedCommanders.includes(cmd.id)
        ) {
          this.save.unlockedCommanders.push(cmd.id);
          this.newlyUnlockedCommander = cmd.id;
          this.missionToast = `🎉 ${t('toastUnlockCmd', { name: locCommander(cmd.id).name })}`;
          this.missionToastTimer = 3.5;
        }
      }
      scheduleSave(this.save);
    }

    this.wave += 1;
    this.waveTimer = 0;
    this.waveDuration = Math.min(30, WAVE_DURATION_BASE + Math.floor(this.wave * 0.6));
    this.bossSpawnedThisWave = false;
    this.treasureSpawnedThisWave = false;

    this.spawnRing(0, 0, 28, 130, '#fff59d', 0.45);
    this.spawnFloatText(0, -40, `WAVE ${this.wave}!`, '#fff59d', 1.35);

    // Relic Draft: every 2 waves during Relic Rain, else Wave 3 & every Boss clear!
    const triggerRelic =
      this.activeDailyMutator?.id === 'relic_rain'
        ? clearedWave % 2 === 0
        : clearedWave === 3 || clearedWave % 5 === 0;
    if (triggerRelic) {
      this.openRelicDraft();
      return;
    }

    soundEngine.play('waveClear');
    this.hudDirty = true;
    this.pushHud();
  }

  private updateHeroCombat(dt: number): void {
    this.heroAttackCd -= dt;
    const range = this.hero.range;

    let target: SimDog | null = null;
    if (this.focusedDogId !== null) {
      const f = this.dogs.find((d) => !d.dead && d.id === this.focusedDogId);
      if (f && !f.burrowed && Math.hypot(f.x, f.y) <= range + f.radius) target = f;
      else if (!f) this.focusedDogId = null;
    }
    if (!target) {
      let bestDist = range;
      for (const d of this.dogs) {
        if (d.dead || d.burrowed) continue;
        const dist = Math.hypot(d.x, d.y) - d.radius;
        if (dist <= bestDist) {
          bestDist = dist;
          target = d;
        }
      }
    }

    if (target) {
      const targetAngle = Math.atan2(target.y, target.x);
      let diff = targetAngle - this.hero.aimAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.hero.aimAngle += diff * Math.min(1, dt * 16);
      if (this.heroAttackCd <= 0) {
        this.heroAttackCd = this.getHeroAttackDelay();
        this.hero.recoil = 1;

        const cmd = this.getCommanderDef();
        const volleyCount = 1 + this.getRelicCount('twin_quiver');
        const bounces = this.getRelicCount('ricochet_yarn');
        const spreadStep = 0.14;
        const rangedSyn = this.getSynergyTier('ranged');
        const synMult = rangedSyn === 2 ? 1.35 : rangedSyn === 1 ? 1.2 : 1;
        const speed = (cmd.weaponKind === 'mortar' ? 275 : cmd.weaponKind === 'frost' ? 345 : 385) * synMult;
        const baseSplash = cmd.weaponKind === 'mortar' ? 62 : cmd.weaponKind === 'frost' ? 32 : 0;

        for (let i = 0; i < volleyCount; i++) {
          const offset = (i - (volleyCount - 1) / 2) * spreadStep;
          const a = targetAngle + offset;
          this.projectiles.push({
            x: Math.cos(a) * 18,
            y: Math.sin(a) * 18,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            color: cmd.projectileColor,
            kind: cmd.weaponKind === 'mortar' ? 'mortar' : cmd.weaponKind === 'frost' ? 'frost' : 'arrow',
            radius: cmd.weaponKind === 'mortar' ? 8 : 5.5,
            spin: 0,
            fromEnemy: false,
            fromCommander: true,
            damage: this.getHeroDamage(),
            pierce: 1,
            bouncesLeft: bounces,
            splashRadius: baseSplash > 0 ? Math.round(baseSplash * synMult) : 0,
            knockback: cmd.weaponKind === 'mortar' ? 95 : 16,
            slowDur: cmd.weaponKind === 'frost' ? 2.6 : 0,
            life: 1.15,
            hitIds: this.acquireHitSet(),
          });
        }

        soundEngine.play(
          cmd.weaponKind === 'mortar' ? 'mortar' : cmd.weaponKind === 'frost' ? 'frost' : 'arrow'
        );
      }
    }
  }

  private updateCats(dt: number): void {
    const speedMult = this.getSquadSpeedMult();
    const respawnMult = this.getSquadRespawnMult();
    const rangeBound = this.hero.range * 1.04;
    const hasBell = this.getRelicCount('bouncing_bell') > 0;

    for (let i = 0; i < this.cats.length; i++) {
      const cat = this.cats[i];
      const def = CAT_BY_ID[cat.catId];
      if (!def) continue;

      cat.attackAnim = Math.max(0, cat.attackAnim - dt * 4.5);
      cat.hitFlash = Math.max(0, cat.hitFlash - dt * 5.0);
      if (cat.rallyPop && cat.rallyPop > 0) cat.rallyPop = Math.max(0, cat.rallyPop - dt * 1.9);
      cat.bellBuffed =
        hasBell && this.rally.active && Math.hypot(cat.x - this.rally.x, cat.y - this.rally.y) <= 64;

      if (!cat.alive) {
        cat.respawnTimer -= dt;
        if (cat.respawnTimer <= 0) {
          cat.alive = true;
          cat.maxHp = this.getCatMaxHp(cat);
          cat.hp = cat.maxHp;
          this.spawnRing(cat.x, cat.y, 8, 30, '#5ef078', 0.35);
          this.spawnFloatText(cat.x, cat.y - 16, 'BACK!', '#7dff95', 0.95);
        }
        continue;
      }

      cat.attackCooldown -= dt;

      // Check biome hazard zones under this cat
      let inBloom = false;
      let inFrost = false;
      for (const hz of this.hazards) {
        if (Math.hypot(cat.x - hz.x, cat.y - hz.y) <= hz.radius) {
          if (hz.kind === 'catnip_bloom') inBloom = true;
          else if (hz.kind === 'frost_patch') inFrost = true;
        }
      }

      const moveSpeed = def.moveSpeed * speedMult * (inFrost ? 0.72 : 1) * (inBloom ? 1.25 : 1);
      const effectiveRange = def.attackRange + (cat.tier > 0 && def.role === 'ranged' ? cat.tier * 8 : 0);
      let moved = false;

      // Laser Chase Frenzy! Cats sprint wildly after the red dot & auto-cleave dogs along the way!
      if (this.laser.active) {
        cat.rallying = true;
        const ldx = this.laser.x - cat.x;
        const ldy = this.laser.y - cat.y;
        const ldist = Math.hypot(ldx, ldy);
        if (ldist > 10) {
          const laserSpd = moveSpeed * 2.15;
          cat.facing = Math.atan2(ldy, ldx);
          cat.x += (ldx / ldist) * laserSpd * dt;
          cat.y += (ldy / ldist) * laserSpd * dt;
          cat.walkPhase += dt * (laserSpd * 0.12);
          moved = true;
        }
        if (cat.attackCooldown <= 0) {
          let nearDog: SimDog | null = null;
          let nearDist = 48;
          for (const d of this.dogs) {
            if (d.dead || d.burrowed) continue;
            const dd = Math.hypot(d.x - cat.x, d.y - cat.y);
            if (dd < nearDist + d.radius) {
              nearDist = dd;
              nearDog = d;
            }
          }
          if (nearDog) {
            cat.attackCooldown = Math.max(0.14, def.attackDelay * 0.45);
            cat.attackAnim = 1;
            const angle = Math.atan2(nearDog.y - cat.y, nearDog.x - cat.x);
            this.damageDog(nearDog, Math.round(this.getCatDamage(cat) * 1.35), true, angle, 52);
            soundEngine.play('slash');
          }
        }
      } else {
        let target: SimDog | null = null;
        const searchAnchorX = this.rally.active ? this.rally.x : 0;
        const searchAnchorY = this.rally.active ? this.rally.y : 0;
        const maxEngageR = this.rally.active ? 145 : rangeBound + 42;
        let bestScore = Infinity;

        for (const d of this.dogs) {
          if (d.dead || d.burrowed) continue;
          const dFromAnchor = Math.hypot(d.x - searchAnchorX, d.y - searchAnchorY);
          const dFromKeep = Math.hypot(d.x, d.y);
          if (dFromAnchor > maxEngageR && dFromKeep > rangeBound + 25) continue;
          const score = Math.hypot(d.x - cat.x, d.y - cat.y) + (d.id === this.focusedDogId ? -85 : 0);
          if (score < bestScore) {
            bestScore = score;
            target = d;
          }
        }

        if (target) {
          const dx = target.x - cat.x;
          const dy = target.y - cat.y;
          const dist = Math.hypot(dx, dy) || 1;
          cat.facing = Math.atan2(dy, dx);
          cat.rallying = this.rally.active;

          if (dist <= effectiveRange + target.radius) {
            cat.vx = 0;
            cat.vy = 0;
            if (cat.attackCooldown <= 0) {
              const catnipDiv = this.catnipTimer > 0 ? 1.75 : 1;
              const bloomDiv = inBloom ? 1.4 : 1;
              const bellDiv = cat.bellBuffed ? 1.3 : 1;
              const luckyDiv =
                this.comboCount >= 5 ? 1 + this.getRelicCount('bounty_magnet') * 0.15 : 1;
              const tierDiv = 1 + cat.tier * 0.1;
              const auraDiv = 1 + this.globalAuras.squadAtkSpd / 100;
              cat.attackCooldown = Math.max(
                0.13,
                def.attackDelay / (catnipDiv * bloomDiv * bellDiv * luckyDiv * tierDiv * auraDiv)
              );
              cat.attackAnim = 1;
              this.performCatAttack(cat, def, target);
            }
          } else {
            let gx = target.x;
            let gy = target.y;
            const gDist = Math.hypot(gx, gy);
            if (gDist > rangeBound + 22 && !this.rally.active) {
              gx = (gx / gDist) * (rangeBound + 12);
              gy = (gy / gDist) * (rangeBound + 12);
            }
            const mdx = gx - cat.x;
            const mdy = gy - cat.y;
            const md = Math.hypot(mdx, mdy) || 1;
            cat.vx = (mdx / md) * moveSpeed;
            cat.vy = (mdy / md) * moveSpeed;
            cat.x += cat.vx * dt;
            cat.y += cat.vy * dt;
            cat.walkPhase += dt * (moveSpeed * 0.11);
            moved = true;
          }
        } else if (this.rally.active) {
          cat.rallying = true;
          const slotAngle = (i / Math.max(1, this.cats.length)) * Math.PI * 2;
          const spread = this.cats.length > 1 ? 26 : 6;
          const gx = this.rally.x + Math.cos(slotAngle) * spread;
          const gy = this.rally.y + Math.sin(slotAngle) * spread;
          const dx = gx - cat.x;
          const dy = gy - cat.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            cat.facing = Math.atan2(dy, dx);
            cat.x += (dx / dist) * moveSpeed * dt;
            cat.y += (dy / dist) * moveSpeed * dt;
            cat.walkPhase += dt * (moveSpeed * 0.11);
            moved = true;
          }
        } else {
          cat.rallying = false;
          const dx = cat.roamX - cat.x;
          const dy = cat.roamY - cat.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 10) {
            cat.facing = Math.atan2(dy, dx);
            cat.x += (dx / dist) * moveSpeed * 0.62 * dt;
            cat.y += (dy / dist) * moveSpeed * 0.62 * dt;
            cat.walkPhase += dt * 7;
          } else {
            cat.roamWait -= dt;
            if (cat.roamWait <= 0) {
              cat.roamWait = 1.4 + Math.random() * 1.8;
              const a = Math.random() * Math.PI * 2;
              const r = 46 + Math.random() * Math.max(24, this.hero.range * 0.65 - 46);
              cat.roamX = Math.cos(a) * r;
              cat.roamY = Math.sin(a) * r;
            }
          }
        }
      }

      if (moved) {
        cat.dustTimer -= dt;
        if (cat.dustTimer <= 0) {
          cat.dustTimer = 0.24;
          this.spawnDust(cat.x, cat.y + 10);
        }
      }

      const keepDist = Math.hypot(cat.x, cat.y);
      if (keepDist < 42 && keepDist > 0.01) {
        cat.x = (cat.x / keepDist) * 42;
        cat.y = (cat.y / keepDist) * 42;
      }
      for (let j = i + 1; j < this.cats.length; j++) {
        const other = this.cats[j];
        if (!other.alive) continue;
        const sx = cat.x - other.x;
        const sy = cat.y - other.y;
        const sd = Math.hypot(sx, sy);
        if (sd < 24 && sd > 0.01) {
          const push = (24 - sd) * 0.35;
          cat.x += (sx / sd) * push;
          cat.y += (sy / sd) * push;
          other.x -= (sx / sd) * push;
          other.y -= (sy / sd) * push;
        }
      }

      cat.respawnTotal = Math.max(4, def.respawnTime * respawnMult);
    }
  }

  private performCatAttack(cat: SimCat, def: (typeof CAT_BY_ID)[string], target: SimDog): void {
    if (!target || target.dead) return;
    const baseDmg = this.getCatDamage(cat);
    cat.hitCount += 1;

    if (def.role === 'ranged') {
      const angle = Math.atan2(target.y - cat.y, target.x - cat.x);
      const rangedSyn = this.getSynergyTier('ranged');
      const synMult = rangedSyn === 2 ? 1.35 : rangedSyn === 1 ? 1.2 : 1;
      const speed = (def.trait === 'sniper' ? 375 : 305) * synMult;
      const baseSplash = def.trait === 'splash' ? 48 + cat.tier * 10 : rangedSyn > 0 ? 22 : 0;
      const splash = baseSplash > 0 ? Math.round(baseSplash * synMult) : 0;
      this.projectiles.push({
        x: cat.x + Math.cos(angle) * 10,
        y: cat.y + Math.sin(angle) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: def.projectileColor || def.accentColor,
        kind: splash > 0 ? 'splash' : 'yarn',
        radius: splash > 0 ? 7.5 : 5.5,
        spin: 0,
        fromEnemy: false,
        fromCommander: false,
        damage: baseDmg,
        pierce: cat.tier >= 2 ? 2 : 1,
        bouncesLeft: this.getRelicCount('ricochet_yarn'),
        splashRadius: splash,
        knockback: 18,
        slowDur: 0,
        life: 1.1,
        hitIds: this.acquireHitSet(),
      });
      soundEngine.play('yarn');
      return;
    }

    let dmg = baseDmg;
    let isCrit = false;
    if (def.trait === 'crit' && Math.random() < 0.3 + cat.tier * 0.05) {
      dmg = Math.round(dmg * 2.2);
      isCrit = true;
    }

    const angle = Math.atan2(target.y - cat.y, target.x - cat.x);
    if (this.particles.length < this.getMaxParticles()) {
      this.particles.push({
        x: cat.x + Math.cos(angle) * 16,
        y: cat.y + Math.sin(angle) * 16,
        vx: 0,
        vy: 0,
        life: 0.16,
        maxLife: 0.16,
        size: def.trait === 'cleave' || def.trait === 'juggernaut' ? 28 : 18,
        color: isCrit ? '#ffd740' : '#ffffff',
        kind: 'slash',
        angle,
      });
    }

    const knock = def.trait === 'knockback' ? 115 : def.trait === 'juggernaut' ? 88 : 22;
    this.damageDog(target, dmg, isCrit, angle, knock);

    // Titan Catnip crit shockwave + crunchy micro hit-stop!
    const megaStacks = this.getRelicCount('mega_cat');
    if (megaStacks > 0 && isCrit) {
      this.spawnRing(target.x, target.y, 12, 62, '#ffd54f', 0.32);
      this.cameraShake = Math.max(this.cameraShake, 0.25);
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.022);
      for (let k = this.dogs.length - 1; k >= 0; k--) {
        const other = this.dogs[k];
        if (other.dead || other.id === target.id || other.burrowed) continue;
        if (Math.hypot(other.x - target.x, other.y - target.y) <= 62 + other.radius) {
          const a = Math.atan2(other.y - target.y, other.x - target.x);
          this.damageDog(other, Math.round(dmg * 0.65), false, a, 70);
        }
      }
    }

    if (def.trait === 'cleave' || (cat.tier >= 2 && def.role === 'melee')) {
      for (const other of this.dogs) {
        if (other.dead || other.burrowed || other.id === target.id) continue;
        if (Math.hypot(other.x - target.x, other.y - target.y) <= 44) {
          this.damageDog(other, Math.round(dmg * 0.65), false, angle, 24);
        }
      }
    }
    if (def.trait === 'juggernaut' && cat.hitCount % 3 === 0) {
      this.spawnRing(cat.x, cat.y, 16, 72, '#ffd54f', 0.35);
      this.cameraShake = Math.max(this.cameraShake, 0.25);
      for (const other of this.dogs) {
        if (other.dead || other.burrowed) continue;
        if (Math.hypot(other.x - cat.x, other.y - cat.y) <= 72) {
          const a = Math.atan2(other.y - cat.y, other.x - cat.x);
          this.damageDog(other, Math.round(dmg * 0.9), true, a, 120);
        }
      }
    }

    soundEngine.play(isCrit ? 'crit' : 'slash', this.comboCount);
  }

  private updateDogs(dt: number): void {
    for (let i = this.dogs.length - 1; i >= 0; i--) {
      const dog = this.dogs[i];
      if (!dog || dog.dead) continue;
      const def = DOG_DEFS[dog.kind];
      dog.focused = dog.id === this.focusedDogId;
      dog.attackAnim = Math.max(0, dog.attackAnim - dt * 4);
      dog.hitFlash = Math.max(0, dog.hitFlash - dt * 5.5);
      dog.hitSquash = Math.max(0, dog.hitSquash - dt * 6.5);
      dog.slowTimer = Math.max(0, dog.slowTimer - dt);
      dog.hasteTimer = Math.max(0, dog.hasteTimer - dt);
      dog.attackCooldown -= dt;
      dog.specialCooldown -= dt;

      if (Math.abs(dog.knockVx) > 1 || Math.abs(dog.knockVy) > 1) {
        dog.x += dog.knockVx * dt;
        dog.y += dog.knockVy * dt;
        const damp = Math.pow(0.06, dt);
        dog.knockVx *= damp;
        dog.knockVy *= damp;
      }

      // Treasure Husky sprints across the arena dropping golden sparkles!
      if (def.isTreasure) {
        const chillMult = dog.slowTimer > 0 ? 0.65 : 1;
        dog.x += dog.escapeVx * chillMult * dt;
        dog.y += dog.escapeVy * chillMult * dt;
        dog.walkPhase += dt * 13;
        dog.dustTimer -= dt;
        if (dog.dustTimer <= 0) {
          dog.dustTimer = 0.22;
          this.spawnBurst(dog.x, dog.y, '#ffd740', 1);
        }
        if (Math.hypot(dog.x, dog.y) > SPAWN_RADIUS + 42) {
          dog.dead = true;
          if (this.focusedDogId === dog.id) this.focusedDogId = null;
          this.spawnFloatText(
            Math.max(-140, Math.min(140, dog.x * 0.55)),
            Math.max(-140, Math.min(140, dog.y * 0.55)),
            'HUSKY ESCAPED!',
            '#ffd54f',
            1.0
          );
        }
        continue;
      }

      // Shiba Burrower tunnels underground untargetable, then pops out inside the Keep perimeter!
      if (def.isBurrower && dog.burrowed) {
        const distKeep = Math.hypot(dog.x, dog.y) || 1;
        const spd = def.moveSpeed * 1.65;
        dog.facing = Math.atan2(-dog.y, -dog.x);
        dog.x += (-dog.x / distKeep) * spd * dt;
        dog.y += (-dog.y / distKeep) * spd * dt;
        dog.dustTimer -= dt;
        if (dog.dustTimer <= 0) {
          dog.dustTimer = 0.16;
          this.spawnDust(dog.x, dog.y + 4);
        }
        if (distKeep <= Math.min(this.hero.range * 0.66, 118)) {
          dog.burrowed = false;
          soundEngine.play('burrowPop');
          this.spawnBurst(dog.x, dog.y, '#9c6e46', 8);
          this.spawnRing(dog.x, dog.y, 8, 36, '#c79765', 0.3);
          this.spawnFloatText(dog.x, dog.y - 20, 'AMBUSH!', '#ffab40', 1.05);
        }
        continue;
      }

      // St. Bernard Medic: stops behind frontline & pulses emerald heal rings!
      if (def.isMedic && dog.specialCooldown <= 0 && this.screen === 'playing') {
        dog.specialCooldown = 3.6;
        let healedAny = false;
        for (const ally of this.dogs) {
          if (ally.dead || ally.burrowed || ally.hp >= ally.maxHp) continue;
          if (Math.hypot(ally.x - dog.x, ally.y - dog.y) <= 95) {
            const healAmt = Math.max(2, Math.round(ally.maxHp * 0.18));
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            healedAny = true;
          }
        }
        if (healedAny) {
          soundEngine.play('healPulse');
          this.spawnRing(dog.x, dog.y, 12, 95, '#5ef078', 0.42);
          this.spawnFloatText(dog.x, dog.y - 24, '+HEAL!', '#7dff95', 1.0);
        }
      }

      // Pug War-Drummer: pulses golden drum wave granting nearby dogs +45% Haste!
      if (def.isDrummer && dog.specialCooldown <= 0 && this.screen === 'playing') {
        dog.specialCooldown = 2.6;
        let buffed = false;
        for (const ally of this.dogs) {
          if (ally.dead || ally.id === dog.id || ally.burrowed) continue;
          if (Math.hypot(ally.x - dog.x, ally.y - dog.y) <= 115) {
            ally.hasteTimer = Math.max(ally.hasteTimer, 2.5);
            buffed = true;
          }
        }
        if (buffed) {
          soundEngine.play('drumBeat');
          this.spawnRing(dog.x, dog.y, 14, 115, '#ffd54f', 0.38);
          this.spawnFloatText(dog.x, dog.y - 22, 'HASTE!', '#ffd740', 0.95);
        }
      }

      // Sapper Corgi arms explosion telegraph once close!
      if (def.isSapper && !dog.armingSapper) {
        const distKeep = Math.hypot(dog.x, dog.y);
        let nearCat = false;
        for (const c of this.cats) {
          if (c.alive && Math.hypot(c.x - dog.x, c.y - dog.y) < 48) {
            nearCat = true;
            break;
          }
        }
        if (distKeep < 68 || nearCat) {
          dog.armingSapper = true;
          const tierDmg =
            this.screen === 'playing'
              ? this.activeDailyMutator
                ? 1.1
                : this.getTierDef().enemyDmgMult
              : 1;
          const mutDmg = this.activeDailyMutator?.id === 'glass_cannon' ? 2 : 1;
          const dmg = Math.round(def.baseDamage * (1 + (dog.waveLevel - 1) * 0.12) * tierDmg * mutDmg);
          this.telegraphs.push({
            x: dog.x,
            y: dog.y,
            radius: 62,
            progress: 0,
            color: '#ff3b44',
            elapsed: 0,
            duration: 1.15,
            damage: dmg,
            sourceDogId: dog.id,
            isSapper: true,
          });
          soundEngine.play('sapperFuse');
          this.spawnFloatText(dog.x, dog.y - 24, 'BOOM SOON!', '#ff6b6b', 1.0);
        }
      }

      if (dog.armingSapper) {
        // Sapper stays planted while fuse counts down
        continue;
      }

      // Boss special abilities (telegraphed slam or Baron summons!)
      const hasActiveSlam =
        def.isBoss && this.telegraphs.some((tel) => !tel.isSapper && tel.sourceDogId === dog.id);
      if (hasActiveSlam) {
        // Boss plants feet during slam wind-up so the telegraph stays readable & dodgeable
        continue;
      }

      if (def.isBoss && dog.specialCooldown <= 0 && this.screen === 'playing') {
        dog.specialCooldown = dog.kind === 'boss_poodle' ? 6.5 : 5.5;
        if (dog.kind === 'boss_poodle') {
          if (this.dogs.length < 55) {
            this.spawnDog('dasher', dog.waveLevel);
          }
          this.spawnFloatText(dog.x, dog.y - 36, 'SUMMON!', '#d58cff', 1.15);
        } else if (Math.hypot(dog.x, dog.y) < 120) {
          const tierDmg = this.activeDailyMutator ? 1.1 : this.getTierDef().enemyDmgMult;
          const mutDmg = this.activeDailyMutator?.id === 'glass_cannon' ? 2 : 1;
          const dmg = Math.round(def.baseDamage * 1.45 * (1 + (dog.waveLevel - 1) * 0.1) * tierDmg * mutDmg);
          this.telegraphs.push({
            x: dog.x,
            y: dog.y,
            radius: 76,
            progress: 0,
            color: '#ff3b44',
            elapsed: 0,
            duration: 1.35,
            damage: dmg,
            sourceDogId: dog.id,
            isSapper: false,
          });
          this.spawnFloatText(dog.x, dog.y - 38, 'SLAM!', '#ff595e', 1.25);
        }
      }

      let targetCat: SimCat | null = null;
      let bestCatDist = (def.isRanged ? 110 : 52) + dog.radius;
      for (const c of this.cats) {
        if (!c.alive) continue;
        const d = Math.hypot(c.x - dog.x, c.y - dog.y);
        if (d < bestCatDist) {
          bestCatDist = d;
          targetCat = c;
        }
      }

      const tx = targetCat ? targetCat.x : 0;
      const ty = targetCat ? targetCat.y : 0;
      const targetRadius = targetCat ? 16 : 36;
      const dx = tx - dog.x;
      const dy = ty - dog.y;
      const dist = Math.hypot(dx, dy) || 1;
      dog.facing = Math.atan2(dy, dx);

      // Support dogs (Medic & Drummer) prefer hovering at ~112px unless fighting a nearby cat
      const holdBackDist = def.isMedic ? 112 : def.isDrummer ? 118 : 0;
      if (holdBackDist > 0 && !targetCat && dist <= holdBackDist) {
        continue;
      }

      if (dist <= def.attackRange + targetRadius) {
        if (dog.attackCooldown <= 0) {
          dog.attackCooldown = def.attackDelay * (dog.slowTimer > 0 ? 1.35 : 1);
          dog.attackAnim = 1;
          const tierDmg =
            this.screen === 'playing'
              ? this.activeDailyMutator
                ? 1.1
                : this.getTierDef().enemyDmgMult
              : 1;
          const mutDmg = this.activeDailyMutator?.id === 'glass_cannon' ? 2 : 1;
          const dmg = Math.round(def.baseDamage * (1 + (dog.waveLevel - 1) * 0.12) * tierDmg * mutDmg);

          if (def.isRanged) {
            const count = dog.kind === 'boss_poodle' ? 3 : 1;
            for (let b = 0; b < count; b++) {
              const a = dog.facing + (b - (count - 1) / 2) * 0.24;
              this.projectiles.push({
                x: dog.x + Math.cos(a) * 14,
                y: dog.y + Math.sin(a) * 14,
                vx: Math.cos(a) * 165,
                vy: Math.sin(a) * 165,
                color: '#fff8e7',
                kind: 'bone',
                radius: 6,
                spin: 0,
                fromEnemy: true,
                fromCommander: false,
                damage: dmg,
                pierce: 1,
                bouncesLeft: 0,
                splashRadius: 0,
                knockback: 0,
                slowDur: 0,
                life: 1.5,
                hitIds: this.acquireHitSet(),
              });
            }
          } else if (targetCat) {
            this.damageCat(targetCat, dmg);
          } else if (this.screen === 'playing') {
            this.damageKeep(dmg, dog);
            if (this.screen !== 'playing') return;
          }
        }
      } else {
        let frostPatchSlow = 1;
        for (const hz of this.hazards) {
          if (hz.kind === 'frost_patch' && Math.hypot(dog.x - hz.x, dog.y - hz.y) <= hz.radius) {
            frostPatchSlow = 0.62;
            break;
          }
        }
        const chillMult = (dog.slowTimer > 0 ? 0.65 : 1) * frostPatchSlow;
        const hasteMult =
          (dog.hasteTimer > 0 ? 1.45 : 1) *
          (this.activeDailyMutator?.id === 'turbo_zoomies' ? 1.4 : 1);
        const spd =
          def.moveSpeed * (1 + Math.min(0.45, (dog.waveLevel - 1) * 0.025)) * chillMult * hasteMult;
        dog.x += (dx / dist) * spd * dt;
        dog.y += (dy / dist) * spd * dt;
        dog.walkPhase += dt * (spd * 0.17);
        dog.dustTimer -= dt;
        if (dog.dustTimer <= 0 && spd > 42) {
          dog.dustTimer = 0.34;
          this.spawnDust(dog.x, dog.y + dog.radius * 0.55);
        }
      }
    }
  }

  private updateTelegraphs(dt: number): void {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tel = this.telegraphs[i];
      let source: SimDog | undefined;
      if (tel.sourceDogId !== 0) {
        source = this.dogs.find((d) => !d.dead && d.id === tel.sourceDogId);
        if (!source) {
          // Source killed before detonation — telegraph cancelled!
          this.telegraphs.splice(i, 1);
          continue;
        }
        tel.x = source.x;
        tel.y = source.y;
      }
      tel.elapsed += dt;
      tel.progress = Math.min(1, tel.elapsed / tel.duration);

      if (tel.elapsed >= tel.duration) {
        this.telegraphs.splice(i, 1);
        this.spawnRing(tel.x, tel.y, 12, tel.radius, tel.isMeteor ? '#ff9100' : '#ff595e', 0.38);
        this.spawnBurst(tel.x, tel.y, '#ff952b', 10);
        this.spawnDecal(tel.x, tel.y, tel.radius * 0.55, 'scorch');
        this.cameraShake = Math.max(this.cameraShake, 0.55);
        soundEngine.play('explosion');

        // Hit any Pawtector inside blast
        for (const c of this.cats) {
          if (c.alive && Math.hypot(c.x - tel.x, c.y - tel.y) <= tel.radius + 12) {
            this.damageCat(c, tel.damage);
          }
        }
        // Meteor strikes hit dogs too — tactical baiting reward!
        if (tel.isMeteor) {
          for (let j = this.dogs.length - 1; j >= 0; j--) {
            const d = this.dogs[j];
            if (!d.dead && !d.burrowed && Math.hypot(d.x - tel.x, d.y - tel.y) <= tel.radius + d.radius) {
              const a = Math.atan2(d.y - tel.y, d.x - tel.x);
              this.damageDog(d, Math.round(tel.damage * 1.4), true, a, 95);
            }
          }
        }
        // Hit Cat Keep if inside blast
        if (this.screen === 'playing' && Math.hypot(tel.x, tel.y) <= tel.radius + 32) {
          this.damageKeep(tel.damage, source || null);
        }

        // Sapper self-destructs after exploding
        if (tel.isSapper && source) {
          source.dead = true;
          if (this.focusedDogId === source.id) this.focusedDogId = null;
        }
      }
    }
  }

  private damageCat(cat: SimCat, rawDmg: number): void {
    const tankTier = this.getSynergyTier('tank');
    const armorMult = tankTier === 2 ? 0.7 : tankTier === 1 ? 0.82 : 1;
    const dmg = Math.max(1, Math.round(rawDmg * armorMult));
    cat.hp -= dmg;
    cat.hitFlash = 1;
    this.spawnFloatText(cat.x, cat.y - 16, `-${dmg}`, '#ff9e80', 0.85);
    if (cat.hp <= 0) {
      cat.alive = false;
      cat.hp = 0;
      cat.respawnTimer = cat.respawnTotal;
      soundEngine.play('catKo');
      this.spawnBurst(cat.x, cat.y, '#ffffff', 6);
      this.spawnFloatText(cat.x, cat.y - 20, 'KO!', '#ff595e', 1.05);
    }
  }

  private damageKeep(rawDmg: number, attacker: SimDog | null): void {
    if (this.screen !== 'playing') return;
    const bastionStacks = this.getRelicCount('iron_bastion');
    const reduction = Math.min(0.55, bastionStacks * 0.22);
    const dmg = Math.max(1, Math.round(rawDmg * (1 - reduction)));

    this.hero.hp = Math.max(0, this.hero.hp - dmg);
    this.hero.hitFlash = 1;
    this.cameraShake = Math.max(this.cameraShake, attacker && DOG_DEFS[attacker.kind].isBoss ? 0.55 : 0.28);
    this.spawnFloatText(0, -28, `-${dmg}`, '#ff595e', 1.05);
    soundEngine.play('keepHit');

    if (bastionStacks > 0 && attacker) {
      const thornDmg = Math.max(2, Math.round(this.getHeroDamage() * 0.55 * bastionStacks));
      const a = Math.atan2(attacker.y, attacker.x);
      this.damageDog(attacker, thornDmg, false, a, 35);
    }

    if (this.hero.hp <= 0) {
      this.handleDefeat();
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += dt * 14;

      if (p.life <= 0) {
        this.releaseHitSet(p.hitIds);
        const last = this.projectiles.length - 1;
        if (i !== last) this.projectiles[i] = this.projectiles[last];
        this.projectiles.pop();
        continue;
      }

      if (p.fromEnemy) {
        // Enemy bone hits blocking Pawtector or Center Cat Keep
        let hit = false;
        for (const c of this.cats) {
          if (c.alive && Math.hypot(c.x - p.x, c.y - p.y) <= 16 + p.radius) {
            this.damageCat(c, p.damage);
            hit = true;
            break;
          }
        }
        if (!hit && this.screen === 'playing' && Math.hypot(p.x, p.y) <= 34 + p.radius) {
          this.damageKeep(p.damage, null);
          hit = true;
        }
        if (hit) {
          this.releaseHitSet(p.hitIds);
          const last = this.projectiles.length - 1;
          if (i !== last) this.projectiles[i] = this.projectiles[last];
          this.projectiles.pop();
        }
        continue;
      }

      let removed = false;
      for (let j = this.dogs.length - 1; j >= 0; j--) {
        const d = this.dogs[j];
        if (!d || d.dead || d.burrowed || p.hitIds.has(d.id)) continue;
        const dist = Math.hypot(d.x - p.x, d.y - p.y);
        if (dist <= d.radius + p.radius + 3) {
          p.hitIds.add(d.id);
          const angle = Math.atan2(p.vy, p.vx);

          if (p.splashRadius > 0) {
            this.spawnRing(p.x, p.y, 8, p.splashRadius, p.color, 0.3);
            if (p.kind === 'mortar') {
              this.spawnBurst(p.x, p.y, '#ff952b', 7);
              this.spawnDecal(p.x, p.y, 22, 'scorch');
              soundEngine.play('explosion');
            }
            for (let k = this.dogs.length - 1; k >= 0; k--) {
              const target = this.dogs[k];
              if (!target || target.dead || target.burrowed) continue;
              if (Math.hypot(target.x - p.x, target.y - p.y) <= p.splashRadius + target.radius) {
                if (p.slowDur > 0) target.slowTimer = Math.max(target.slowTimer, p.slowDur);
                this.damageDog(target, p.damage, p.kind === 'mortar', angle, p.knockback);
              }
            }
          } else {
            if (p.slowDur > 0) d.slowTimer = Math.max(d.slowTimer, p.slowDur);
            this.damageDog(d, p.damage, p.kind === 'barrage', angle, p.knockback);
          }

          // Static Collar Chain Lightning on every 3rd Commander hit!
          if (p.fromCommander) {
            this.commanderHitCount += 1;
            const staticStacks = this.getRelicCount('static_collar');
            if (staticStacks > 0 && this.commanderHitCount % 3 === 0) {
              this.triggerChainLightning(d, staticStacks);
            }
          }

          // Ricochet Yarn bounce!
          if (p.bouncesLeft > 0) {
            const next = this.findNearestUnhitDog(p.x, p.y, p.hitIds, 130);
            if (next) {
              p.bouncesLeft -= 1;
              const spd = Math.hypot(p.vx, p.vy) || 300;
              const ba = Math.atan2(next.y - p.y, next.x - p.x);
              p.vx = Math.cos(ba) * spd;
              p.vy = Math.sin(ba) * spd;
              p.life = Math.max(p.life, 0.55);
              break;
            }
          }

          p.pierce -= 1;
          if (p.pierce <= 0) {
            this.releaseHitSet(p.hitIds);
            const last = this.projectiles.length - 1;
            if (i !== last) this.projectiles[i] = this.projectiles[last];
            this.projectiles.pop();
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;
    }
  }

  private findNearestUnhitDog(x: number, y: number, exclude: Set<number>, maxDist: number): SimDog | null {
    let best: SimDog | null = null;
    let bestD = maxDist;
    for (const d of this.dogs) {
      if (d.dead || d.burrowed || exclude.has(d.id)) continue;
      const dist = Math.hypot(d.x - x, d.y - y);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  }

  private triggerChainLightning(originDog: SimDog, stacks: number): void {
    const jumps = 2 + stacks;
    const dmg = Math.round(this.getHeroDamage() * (0.75 + stacks * 0.25));
    const hit = this.acquireHitSet();
    hit.add(originDog.id);
    const pts: Array<{ x: number; y: number }> = [{ x: originDog.x, y: originDog.y }];
    let curX = originDog.x;
    let curY = originDog.y;

    for (let j = 0; j < jumps; j++) {
      const next = this.findNearestUnhitDog(curX, curY, hit, 135);
      if (!next) break;
      hit.add(next.id);
      pts.push({
        x: (curX + next.x) * 0.5 + (Math.random() - 0.5) * 18,
        y: (curY + next.y) * 0.5 + (Math.random() - 0.5) * 18,
      });
      pts.push({ x: next.x, y: next.y });
      curX = next.x;
      curY = next.y;
      this.damageDog(next, dmg, true, 0, 12);
    }
    this.releaseHitSet(hit);

    if (pts.length >= 2) {
      this.lightnings.push({ points: pts, life: 0.22, maxLife: 0.22 });
      soundEngine.play('lightning');
    }
  }

  private damageDog(
    dog: SimDog,
    damage: number,
    isCrit: boolean,
    hitAngle: number,
    knockback: number
  ): void {
    if (!dog || dog.dead) return;

    const swiftTier = this.getSynergyTier('swift');
    const synCrit = swiftTier === 2 ? 22 : swiftTier === 1 ? 12 : 0;
    const totalCrit = this.globalAuras.globalCrit + synCrit;
    if (!isCrit && totalCrit > 0 && Math.random() * 100 < totalCrit) {
      isCrit = true;
      damage = Math.round(damage * 1.8);
    }

    dog.hp -= damage;
    dog.hitFlash = 1;
    dog.hitSquash = 1;
    // Spiky 4-point cartoon comic impact star flash!
    const maxParticles = this.isAndroid
      ? this.perfTier === 2
        ? 16
        : this.perfTier === 1
          ? 28
          : 42
      : 70;
    if ((isCrit || this.perfTier < 2) && this.particles.length < maxParticles) {
      this.particles.push({
        x: dog.x + (Math.random() - 0.5) * 8,
        y: dog.y + (Math.random() - 0.5) * 6,
        vx: 0,
        vy: 0,
        life: isCrit ? 0.24 : 0.16,
        maxLife: isCrit ? 0.24 : 0.16,
        size: isCrit ? 15 : 10,
        color: isCrit ? '#ffd740' : '#fff8e1',
        kind: 'star',
        angle: Math.random() * Math.PI,
      });
    }
    const resist = DOG_DEFS[dog.kind].isBoss ? 0.14 : dog.kind === 'shield' ? 0.45 : 1;
    dog.knockVx += Math.cos(hitAngle) * knockback * resist;
    dog.knockVy += Math.sin(hitAngle) * knockback * resist;

    this.spawnFloatText(
      dog.x + (Math.random() - 0.5) * 10,
      dog.y - dog.radius - 4,
      isCrit ? `${damage}!` : `${damage}`,
      isCrit ? '#ffd740' : '#ffffff',
      isCrit ? 1.25 : 0.92
    );

    if (dog.hp <= 0) {
      this.killDog(dog, hitAngle);
    }
  }

  private killDog(dog: SimDog, hitAngle = 0, chainDepth = 0): void {
    if (!dog || dog.dead) return;
    dog.dead = true;
    if (this.focusedDogId === dog.id) this.focusedDogId = null;

    const def = DOG_DEFS[dog.kind];
    this.spawnBurst(dog.x, dog.y, def.coatColor, def.isBoss ? 14 : 6);

    // Comic knockback tumble corpse with dizzy X_X eyes!
    const maxCorpses = this.isAndroid
      ? this.perfTier === 2
        ? 4
        : this.perfTier === 1
          ? 6
          : 10
      : 22;
    if (this.corpses.length >= maxCorpses) this.corpses.shift();
    const launchA =
      Number.isFinite(hitAngle) && hitAngle !== 0 ? hitAngle : Math.atan2(dog.y, dog.x);
    const launchSpd = def.isBoss ? 75 : 135 + Math.random() * 55;
    this.corpses.push({
      kind: dog.kind,
      x: dog.x,
      y: dog.y,
      vx: Math.cos(launchA) * launchSpd,
      vy: Math.sin(launchA) * launchSpd,
      rot: 0,
      vrot: (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 6),
      radius: dog.radius,
      life: 0.46,
      maxLife: 0.46,
    });

    if (def.isBoss) {
      this.spawnRing(dog.x, dog.y, 16, 115, '#ffd54f', 0.55);
      this.cameraShake = 0.72;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.042);
      platformBridge.haptic('heavy', this.save.hapticsEnabled);
    }
    soundEngine.play(dog.kind === 'chihuahua' ? 'chihuahuaDie' : 'dogDie', this.comboCount);

    if (this.screen !== 'playing') return;

    this.kills += 1;
    this.comboCount += 1;
    this.comboTimer = 2.6;
    this.save.totalKills += 1;
    this.noteMission('kills', 1);

    if (def.isBoss) {
      this.bossesSlain += 1;
      this.noteMission('bosses', 1);
    }

    // Frostbite Collar relic: every 5th kill unleashes an icy Frost Nova!
    const frostStacks = this.getRelicCount('frost_nova');
    if (frostStacks > 0 && this.kills % 5 === 0 && chainDepth < 2) {
      this.spawnRing(dog.x, dog.y, 12, 95, '#7af5ff', 0.4);
      this.spawnDecal(dog.x, dog.y, 34, 'frost');
      soundEngine.play('frost');
      const fdmg = Math.max(3, Math.round(this.getHeroDamage() * (0.85 + frostStacks * 0.45)));
      for (let k = this.dogs.length - 1; k >= 0; k--) {
        const other = this.dogs[k];
        if (!other || other.dead || other.burrowed) continue;
        if (Math.hypot(other.x - dog.x, other.y - dog.y) <= 95 + other.radius) {
          other.slowTimer = Math.max(other.slowTimer, 3.2);
          const a = Math.atan2(other.y - dog.y, other.x - dog.x);
          this.damageDog(other, fdmg, false, a, 35);
        }
      }
    }

    // Pyro Yarn relic: defeated dogs explode in a fiery chain-blast!
    const pyroStacks = this.getRelicCount('explosive_yarn');
    if (pyroStacks > 0 && chainDepth < 2) {
      this.spawnRing(dog.x, dog.y, 10, 62, '#ff6d2e', 0.34);
      this.spawnBurst(dog.x, dog.y, '#ff952b', 6);
      this.spawnDecal(dog.x, dog.y, 20, 'scorch');
      soundEngine.play('explosion');
      const pdmg = Math.max(
        4,
        Math.round(dog.maxHp * (0.35 + (pyroStacks - 1) * 0.15))
      );
      for (let k = this.dogs.length - 1; k >= 0; k--) {
        const other = this.dogs[k];
        if (!other || other.dead || other.burrowed) continue;
        if (Math.hypot(other.x - dog.x, other.y - dog.y) <= 62 + other.radius) {
          const a = Math.atan2(other.y - dog.y, other.x - dog.x);
          other.hp -= pdmg;
          other.hitFlash = 1;
          other.hitSquash = 1;
          this.spawnFloatText(other.x, other.y - other.radius - 4, `${pdmg}`, '#ff9100', 0.95);
          if (other.hp <= 0) {
            this.killDog(other, a, chainDepth + 1);
          }
        }
      }
    }

    // Vampiric Purr relic healing!
    const vampStacks = this.getRelicCount('vampiric_purr');
    if (vampStacks > 0 && this.kills % 6 === 0 && this.hero.hp < this.hero.maxHp) {
      const heal = Math.max(2, Math.round(this.hero.maxHp * 0.05 * vampStacks));
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + heal);
      this.spawnFloatText(0, -34, `+${heal} HP`, '#ff85b3', 1.0);
    }

    const fishbowlStacks = this.getRelicCount('golden_fishbowl');
    const luckyStacks = this.comboCount >= 5 ? this.getRelicCount('bounty_magnet') : 0;
    const fishMult =
      (1 + fishbowlStacks * 0.35 + luckyStacks * 0.4) * (this.frenzyBoostTimer > 0 ? 2 : 1);
    const bones = Math.max(1, Math.round((def.fishBones + this.save.permUpgrades.bonusFish) * fishMult));
    const { scale: lootScale, cy: lootCy } = this.renderer.getWorldScale(this.width, this.height);
    const bannerTargetY = Math.min(-215, -(lootCy - 44) / Math.max(0.55, lootScale));
    this.fishBones += bones;
    this.runFishEarned += bones;
    this.spawnMagneticLoot(dog.x, dog.y, 'fish', -65, bannerTargetY);

    const tierReward = this.activeDailyMutator
      ? this.activeDailyMutator.rewardMult
      : this.getTierDef().rewardMult;
    const tagAura = 1 + this.globalAuras.tagGain / 100;
    const tunaAura = 1 + this.globalAuras.tunaGain / 100;
    const hasStarterCrown = Boolean(this.save.starterCrownOwned || this.save.starterPackBought);

    const tagChance = Math.min(
      1,
      def.dogTagChance *
        (1 + this.save.permUpgrades.bonusTags * 0.15 + fishbowlStacks * 0.25 + luckyStacks * 0.3)
    );
    if (Math.random() < tagChance) {
      const baseTags = Math.max(
        1,
        Math.round((def.dogTagAmount + Math.floor(this.save.permUpgrades.bonusTags * 0.35)) * tierReward * tagAura)
      );
      let tags = baseTags;
      if (hasStarterCrown) {
        const boosted = baseTags * 1.1 + this.crownTagRemainder;
        tags = Math.max(1, Math.floor(boosted + 1e-6));
        this.crownTagRemainder = Math.max(0, boosted - tags);
      }
      this.runDogTags += tags;
      this.save.dogTags += tags;
      this.spawnMagneticLoot(dog.x + 8, dog.y - 4, 'tag', -10, bannerTargetY);
    }

    const tunaChance = Math.min(1, def.tunaChance * (1 + this.save.permUpgrades.bonusTuna * 0.12));
    let earnedTuna = 0;
    if (Math.random() < tunaChance) {
      const baseTuna = Math.max(
        1,
        Math.round((def.tunaAmount + Math.floor(this.save.permUpgrades.bonusTuna * 0.25)) * tierReward * tunaAura)
      );
      let tuna = baseTuna;
      if (hasStarterCrown) {
        const boosted = baseTuna * 1.1 + this.crownTunaRemainder;
        tuna = Math.max(1, Math.floor(boosted + 1e-6));
        this.crownTunaRemainder = Math.max(0, boosted - tuna);
      }
      earnedTuna = tuna;
      this.runTunaCans += tuna;
      this.save.tunaCans += tuna;
      this.spawnMagneticLoot(dog.x - 8, dog.y - 6, 'tuna', 45, bannerTargetY);
      soundEngine.play('loot');
    }

    if (def.isBoss || def.isTreasure) {
      const displayTuna = earnedTuna || def.tunaAmount;
      this.spawnRing(dog.x, dog.y, 14, 96, '#ffd54f', 0.48);
      this.spawnFloatText(
        dog.x,
        dog.y - 32,
        def.isTreasure ? `JACKPOT! +${displayTuna} TUNA!` : `+${displayTuna} TUNA!`,
        '#ffd54f',
        1.35
      );
      scheduleSave(this.save);
    }

    this.hudDirty = true;
  }

  private spawnMagneticLoot(
    x: number,
    y: number,
    kind: 'fish' | 'tag' | 'tuna',
    targetX: number,
    targetY: number
  ): void {
    const maxLoots = this.isAndroid
      ? this.perfTier === 2
        ? 10
        : this.perfTier === 1
          ? 14
          : 20
      : 36;
    if (this.loots.length >= maxLoots) {
      if (kind === 'fish') return;
      this.loots.shift();
    }
    const maxLife = kind === 'tuna' ? 1.05 : 0.85;
    this.loots.push({
      x,
      y,
      startX: x,
      startY: y,
      targetX,
      targetY,
      kind,
      life: maxLife,
      maxLife,
    });
  }

  private handleDefeat(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'defeat';
    telemetry.setSamplingActive(false);
    soundEngine.setMusicMode('hub');
    soundEngine.setFrenzyTempo(false);
    soundEngine.play('defeat');
    platformBridge.haptic('warning', this.save.hapticsEnabled);

    const tierId = this.activeRunTierId;
    const clearedWave = Math.max(0, this.wave - 1);
    if (clearedWave > 0) {
      if (this.activeDailyMutator) {
        const todayKey = getTodayDailySiege().dateKey;
        const prevDaily =
          this.save.dailySiegeDate === todayKey ? this.save.dailySiegeBestWave : 0;
        if (clearedWave > prevDaily) {
          this.save.dailySiegeDate = todayKey;
          this.save.dailySiegeBestWave = clearedWave;
          this.isNewBestThisRun = true;
        }
      } else {
        if (clearedWave > (this.save.tierBestWaves[tierId] || 0)) {
          this.save.tierBestWaves[tierId] = clearedWave;
          this.isNewBestThisRun = true;
        }
        if (clearedWave > this.save.bestWave) {
          this.save.bestWave = clearedWave;
        }
      }
    }
    scheduleSave(this.save, true);

    let relicTotal = 0;
    for (const v of Object.values(this.relicStacks)) relicTotal += v || 0;

    this.summary = {
      tierId,
      isDailySiege: Boolean(this.activeDailyMutator),
      dailyMutatorName: this.activeDailyMutator?.name,
      waveReached: this.wave,
      isNewBest: this.isNewBestThisRun,
      kills: this.kills,
      bossesSlain: this.bossesSlain,
      durationSec: this.runTime,
      dogTagsEarned: this.runDogTags,
      tunaCansEarned: this.runTunaCans,
      fishBonesEarned: this.runFishEarned,
      relicsCollected: relicTotal,
      doubled: false,
      newlyUnlockedCommander: this.newlyUnlockedCommander,
      newlyUnlockedTier: this.newlyUnlockedTier,
    };

    this.hudDirty = true;
    this.pushHud();
  }

  public async finalizeDefeatAndExit(action: 'retry' | 'camp'): Promise<void> {
    if (this.runFinalized) return;
    this.runFinalized = true;
    const isDaily = Boolean(this.activeDailyMutator);

    this.save.totalRuns += 1;
    scheduleSave(this.save, true);
    telemetry.trackRunEnded(this.wave, this.kills, this.runTime, this.runDogTags, this.runTunaCans);

    await platformBridge.maybeShowRunInterstitial({
      adsRemoved: this.save.adsRemoved,
      totalRuns: this.save.totalRuns,
      waveReached: this.wave,
      watchedRewardedThisRun: this.watchedRewardedThisRun,
    });

    if (action === 'retry') {
      if (isDaily) this.startDailySiege();
      else this.startNewRun();
    } else {
      this.returnToTitle();
    }
  }

  private updateParticlesAndTexts(dt: number): void {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i];
      c.life -= dt;
      if (c.life <= 0) {
        const last = this.corpses.length - 1;
        if (i !== last) this.corpses[i] = this.corpses[last];
        this.corpses.pop();
      } else {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const damp = Math.pow(0.18, dt);
        c.vx *= damp;
        c.vy *= damp;
        c.rot += c.vrot * dt;
      }
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) {
        const last = this.decals.length - 1;
        if (i !== last) this.decals[i] = this.decals[last];
        this.decals.pop();
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      this.lightnings[i].life -= dt;
      if (this.lightnings[i].life <= 0) {
        const last = this.lightnings.length - 1;
        if (i !== last) this.lightnings[i] = this.lightnings[last];
        this.lightnings.pop();
      }
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i];
      f.life -= dt;
      f.y -= 28 * dt;
      if (f.life <= 0) {
        const last = this.floatTexts.length - 1;
        if (i !== last) this.floatTexts[i] = this.floatTexts[last];
        this.floatTexts.pop();
      }
    }
    for (let i = this.loots.length - 1; i >= 0; i--) {
      const l = this.loots[i];
      l.life -= dt;
      if (l.life <= 0) {
        const last = this.loots.length - 1;
        if (i !== last) this.loots[i] = this.loots[last];
        this.loots.pop();
        continue;
      }
      const t = 1 - l.life / l.maxLife;
      if (t < 0.35) {
        // Bouncy drop pop
        const p = t / 0.35;
        l.x = l.startX;
        l.y = l.startY - Math.sin(p * Math.PI) * 16;
      } else {
        // Magnetic swoop toward top HUD currency pills!
        const fly = (t - 0.35) / 0.65;
        const ease = fly * fly;
        l.x = l.startX + (l.targetX - l.startX) * ease;
        l.y = l.startY + (l.targetY - l.startY) * ease;
      }
    }
  }

  private getMaxParticles(): number {
    if (!this.isAndroid) return 72;
    return this.perfTier === 2 ? 16 : this.perfTier === 1 ? 28 : 42;
  }

  private spawnDust(x: number, y: number): void {
    if (this.perfTier >= 1) return;
    if (this.isAndroid && Math.random() < 0.5) return;
    if (this.particles.length >= this.getMaxParticles() - 4) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 6,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 8,
      life: 0.32,
      maxLife: 0.32,
      size: 3.4,
      color: '#e8d8b7',
      kind: 'dust',
    });
  }

  private spawnRing(x: number, y: number, startR: number, maxR: number, color: string, dur: number): void {
    if (this.particles.length >= this.getMaxParticles()) return;
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: dur,
      maxLife: dur,
      size: startR,
      maxRadius: maxR,
      color,
      kind: 'ring',
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    const cap = this.getMaxParticles();
    const n = this.isAndroid
      ? this.perfTier >= 1
        ? Math.max(1, Math.ceil(count * 0.45))
        : Math.max(1, Math.ceil(count * 0.7))
      : count;
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= cap) break;
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 85;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        size: 3.5 + Math.random() * 3,
        color,
        kind: 'dot',
      });
    }
  }

  private spawnDecal(x: number, y: number, radius: number, kind: 'scorch' | 'frost'): void {
    const maxDecals = this.isAndroid
      ? this.perfTier === 2
        ? 4
        : this.perfTier === 1
          ? 6
          : 10
      : 18;
    if (this.decals.length >= maxDecals) this.decals.shift();
    this.decals.push({ x, y, radius, kind, life: 6.5, maxLife: 6.5 });
  }

  private spawnFloatText(x: number, y: number, text: string, color: string, scale = 1): void {
    const maxTexts = this.isAndroid
      ? this.perfTier === 2
        ? 7
        : this.perfTier === 1
          ? 10
          : 14
      : 26;
    if (this.floatTexts.length >= maxTexts) {
      if (scale < 1.0) return;
      this.floatTexts.shift();
    }
    this.floatTexts.push({ x, y, text, color, life: 0.72, maxLife: 0.72, scale });
  }

  private renderFrame(): void {
    this.ctx.save();
    const renderScale = this.canvas.width / this.width;
    this.ctx.setTransform(renderScale, 0, 0, this.canvas.height / this.height, 0, 0);
    const scene: RenderSceneState = {
      time: this.simTime,
      wave: this.wave,
      tierId:
        this.screen === 'title'
          ? this.previewTierId || this.save.selectedTier
          : this.activeRunTierId,
      cameraShake: this.cameraShake,
      megaCatScale: 1 + this.getRelicCount('mega_cat') * 0.26,
      hero: this.hero,
      cats: this.cats,
      dogs: this.dogs,
      corpses: this.corpses,
      decals: this.decals,
      saws: this.saws,
      laserBeam: this.laserBeam,
      projectiles: this.projectiles,
      particles: this.particles,
      lightnings: this.lightnings,
      telegraphs: this.telegraphs,
      fieldDrops: this.fieldDrops,
      hazards: this.hazards,
      laser: this.laser,
      floatTexts: this.floatTexts,
      loots: this.loots,
      rally: this.rally,
      rallyHint:
        this.screen === 'playing' && this.rallyHintAlpha > 0.01
          ? { alpha: this.rallyHintAlpha, text: t('rallyHint'), x: 0, y: 96 }
          : undefined,
      titleDemo: this.screen === 'title',
      frenzyBoostActive: this.frenzyBoostTimer > 0,
      perfTier: this.perfTier,
      isAndroid: this.isAndroid,
      renderScale,
    };
    this.renderer.render(this.ctx, this.width, this.height, scene);
    this.ctx.restore();
  }

  public pushHud(): void {
    const snap: HudSnapshot = {
      screen: this.screen,
      tierId: this.screen === 'title' ? this.save.selectedTier : this.activeRunTierId,
      isDailySiege: Boolean(this.activeDailyMutator),
      dailyMutatorId: this.activeDailyMutator?.id || '',
      dailyMutatorName: this.activeDailyMutator?.name || '',
      wave: this.wave,
      waveProgress: Math.min(1, this.waveTimer / Math.max(1, this.waveDuration)),
      bossBannerTimer: this.bossBannerTimer,
      bossName: this.bossName,
      bossKind: this.bossKind,
      heroHp: Math.ceil(this.hero.hp),
      heroMaxHp: this.hero.maxHp,
      commanderId: this.hero.commanderId,
      fishBones: this.fishBones,
      runDogTags: this.runDogTags,
      runTunaCans: this.runTunaCans,
      kills: this.kills,
      comboCount: this.comboCount,
      speedMult: this.speedMult,
      rallyActive: this.rally.active,
      catnipRemaining: this.catnipTimer,
      frenzyBoostRemaining: this.frenzyBoostTimer,
      laserRemaining: this.laser.active ? this.laser.timer : 0,
      activeSynergies: this.activeSynergies,
      skillCooldowns: { ...this.skillCooldowns },
      tempUpgrades: { ...this.tempUpgrades },
      relicStacks: { ...this.relicStacks },
      relicDraftChoices: this.relicDraftChoices,
      relicRerollUsed: this.relicRerollUsed,
      cats: this.cats.map((c) => {
        const permLevel = this.save.ownedCats[c.catId]?.level ?? 1;
        return {
          slotIndex: c.slotIndex,
          catId: c.catId,
          tempLevel: c.tempLevel,
          permLevel,
          tier: c.tier,
          alive: c.alive,
          respawnTimer: c.respawnTimer,
          hp: Math.ceil(c.hp),
          maxHp: c.maxHp,
          tempUpgradeCost: getCatTempLevelCost(c.tempLevel, permLevel),
        };
      }),
      reviveAvailable: this.reviveAvailable,
      summary: this.summary,
      missionToast: this.missionToast,
    };
    this.onHudChange(snap);
  }
}

function DEF_KNOCK_FORCE(kind: DogKind): number {
  if (DOG_DEFS[kind].isBoss) return 68;
  if (kind === 'shield') return 120;
  return 190;
}
