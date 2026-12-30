import { CAT_BY_ID, COMMANDER_BY_ID, DOG_DEFS, WORLD_TIER_BY_ID } from './data';
import { CatDef, CommanderDef, CommanderId, DogKind, WorldTierId } from './types';

export const INK = '#241a17';

export interface RenderHero {
  commanderId: CommanderId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  range: number;
  aimAngle: number;
  recoil: number;
  hitFlash: number;
  levelPop: number;
  catnipActive: boolean;
  hasThorns: boolean;
}

export interface RenderCat {
  slotIndex: number;
  catId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  respawnTotal: number;
  walkPhase: number;
  attackAnim: number;
  hitFlash: number;
  tier: number;
  rallying: boolean;
  bellBuffed: boolean;
  rallyPop?: number;
}

export interface RenderDog {
  id: number;
  kind: DogKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  maxHp: number;
  radius: number;
  walkPhase: number;
  attackAnim: number;
  hitFlash: number;
  hitSquash: number;
  slowTimer: number;
  hasteTimer: number;
  burrowed: boolean;
  focused: boolean;
  fuseProgress: number;
  dead?: boolean;
}

export interface RenderFieldDrop {
  id: number;
  kind: 'laser' | 'crate';
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface RenderBiomeHazard {
  kind: 'catnip_bloom' | 'dust_devil' | 'frost_patch';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface RenderLaserDot {
  active: boolean;
  x: number;
  y: number;
  timer: number;
}

export interface RenderProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  kind: 'arrow' | 'frost' | 'mortar' | 'yarn' | 'barrage' | 'splash' | 'bone';
  radius: number;
  spin: number;
}

export interface RenderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'dot' | 'ring' | 'slash' | 'dust' | 'star';
  angle?: number;
  maxRadius?: number;
}

export interface RenderLightning {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
}

export interface RenderTelegraph {
  x: number;
  y: number;
  radius: number;
  progress: number; // 0..1
  color: string;
}

export interface RenderFloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface RenderLoot {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  kind: 'fish' | 'tag' | 'tuna';
  life: number;
  maxLife: number;
}

export interface RenderRally {
  active: boolean;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  pulse: number;
  hasShockbell: boolean;
}

export interface RenderDecal {
  x: number;
  y: number;
  radius: number;
  kind: 'scorch' | 'frost';
  life: number;
  maxLife: number;
}

export interface RenderCorpse {
  kind: DogKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface RenderOrbSaw {
  x: number;
  y: number;
  spin: number;
}

export interface RenderLaserBeam {
  angle: number;
  length: number;
  life: number;
  maxLife: number;
}

export interface RenderSceneState {
  time: number;
  wave: number;
  tierId: WorldTierId;
  cameraShake: number;
  megaCatScale: number;
  hero: RenderHero;
  cats: RenderCat[];
  dogs: RenderDog[];
  corpses: RenderCorpse[];
  decals: RenderDecal[];
  saws: RenderOrbSaw[];
  laserBeam: RenderLaserBeam | null;
  projectiles: RenderProjectile[];
  particles: RenderParticle[];
  lightnings: RenderLightning[];
  telegraphs: RenderTelegraph[];
  fieldDrops: RenderFieldDrop[];
  hazards: RenderBiomeHazard[];
  laser: RenderLaserDot;
  floatTexts: RenderFloatText[];
  loots: RenderLoot[];
  rally: RenderRally;
  rallyHint?: { alpha: number; text: string; x: number; y: number };
  titleDemo: boolean;
  frenzyBoostActive: boolean;
  perfTier: 0 | 1 | 2;
  isAndroid: boolean;
  renderScale: number;
}

interface DecorItem {
  x: number;
  y: number;
  scale: number;
  variant: number;
  angle: number;
}

interface BiomeStyle {
  theme: 'meadow' | 'desert' | 'frost' | 'citadel';
  grassA: string;
  grassB: string;
  path: string;
  pathEdge: string;
  tuft: string;
  treeA: string;
  treeB: string;
  accentColors: string[];
  tint: string;
}

const WORLD_BIOMES: Record<'meadow' | 'desert' | 'frost' | 'citadel', BiomeStyle> = {
  meadow: {
    theme: 'meadow',
    grassA: '#6ab84b',
    grassB: '#5da641',
    path: '#d8b98a',
    pathEdge: '#bfa072',
    tuft: '#3f7d2f',
    treeA: '#3d7d36',
    treeB: '#509944',
    accentColors: ['#fff59d', '#ffab91', '#ffffff', '#b3e5fc'],
    tint: 'rgba(255,248,210,0)',
  },
  desert: {
    theme: 'desert',
    grassA: '#e3bc6b',
    grassB: '#d6ac58',
    path: '#c9885b',
    pathEdge: '#a86b42',
    tuft: '#9c7d36',
    treeA: '#438f4c',
    treeB: '#5eb564',
    accentColors: ['#ff8a65', '#ffd54f', '#ffe0b2', '#81c784'],
    tint: 'rgba(255,175,65,0.08)',
  },
  frost: {
    theme: 'frost',
    grassA: '#cbe8f7',
    grassB: '#b7dcf0',
    path: '#8ea9c4',
    pathEdge: '#6f8ba8',
    tuft: '#7ca3c4',
    treeA: '#2f6e68',
    treeB: '#e8f7ff',
    accentColors: ['#ffffff', '#80d8ff', '#b3e5fc', '#e1f5fe'],
    tint: 'rgba(90,170,255,0.08)',
  },
  citadel: {
    theme: 'citadel',
    grassA: '#463f4d',
    grassB: '#3a3342',
    path: '#6b5e6e',
    pathEdge: '#524554',
    tuft: '#634d57',
    treeA: '#382a3b',
    treeB: '#ff6b35',
    accentColors: ['#ff7043', '#ffca28', '#ff5252', '#ffab40'],
    tint: 'rgba(180,45,35,0.09)',
  },
};

const MAP_URLS: Partial<Record<BiomeStyle['theme'], string>> = {
  meadow: './maps/bg_meadow.webp',
  desert: './maps/bg_desert.webp',
  frost: './maps/bg_frost.webp',
  citadel: './maps/bg_citadel.webp',
};

const BACKDROP_PAD = 12;
const FLOAT_FONT_CACHE: Record<number, string> = {};

function getFloatFont(sz: number): string {
  const q = Math.max(10, Math.min(34, Math.round(sz / 2) * 2));
  let f = FLOAT_FONT_CACHE[q];
  if (!f) {
    f = `700 ${q}px Fredoka, sans-serif`;
    FLOAT_FONT_CACHE[q] = f;
  }
  return f;
}

interface CachedSprite {
  canvas: HTMLCanvasElement;
  ox: number;
  oy: number;
  lw: number;
  lh: number;
}

export class FurtifiedRenderer {
  private grassTufts: DecorItem[] = [];
  private flowers: DecorItem[] = [];
  private pebbles: DecorItem[] = [];
  private borderTrees: DecorItem[] = [];
  private groundCache: Partial<Record<BiomeStyle['theme'], HTMLCanvasElement>> = {};
  private mapImages: Partial<Record<BiomeStyle['theme'], HTMLImageElement>> = {};
  private mapLoaded: Partial<Record<BiomeStyle['theme'], boolean>> = {};
  private backdropCanvas: HTMLCanvasElement | null = null;
  private backdropKey = '';
  private keepCanvas: HTMLCanvasElement | null = null;
  private keepKey = '';
  private redVignetteStamp: HTMLCanvasElement | null = null;
  private greenVignetteStamp: HTMLCanvasElement | null = null;
  private sunbeamStamp: HTMLCanvasElement | null = null;
  private torchGlowStamp: HTMLCanvasElement | null = null;
  private dogSpriteCache = new Map<string, CachedSprite>();
  private dogSpriteBiome: BiomeStyle['theme'] | '' = '';
  private catSpriteCache = new Map<string, CachedSprite>();
  private sortScratch: Array<{ y: number; kind: 'hero' | 'cat' | 'dog'; ref: unknown }> = [];
  private atmoR = 255;
  private atmoG = 248;
  private atmoB = 210;
  private atmoA = 0;
  private torchAlpha = 0;
  private sunbeamAlpha = 0;
  private bossStormAlpha = 0;
  private lastAtmoTime = 0;

  constructor() {
    this.seedDecor();
    this.preloadMaps();
  }

  private preloadMaps(): void {
    if (typeof Image === 'undefined') return;
    for (const [theme, url] of Object.entries(MAP_URLS) as Array<[BiomeStyle['theme'], string]>) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        this.mapLoaded[theme] = true;
        this.backdropKey = '';
      };
      img.src = url;
      this.mapImages[theme] = img;
    }
  }

  private ensureOverlayStamps(): void {
    if (this.redVignetteStamp || typeof document === 'undefined') return;

    const mkCanvas = (w: number, h: number) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    };

    // 1. Red edge vignette (shared by Keep hit flash + Boss storm vignette)
    const red = mkCanvas(256, 256);
    const rg = red.getContext('2d');
    if (rg) {
      const grad = rg.createRadialGradient(128, 115, 56, 128, 115, 166);
      grad.addColorStop(0, 'rgba(220, 32, 42, 0)');
      grad.addColorStop(1, 'rgba(220, 32, 42, 1)');
      rg.fillStyle = grad;
      rg.fillRect(0, 0, 256, 256);
    }
    this.redVignetteStamp = red;

    // 2. Green edge vignette (Catnip Frenzy)
    const green = mkCanvas(256, 256);
    const gg = green.getContext('2d');
    if (gg) {
      const grad = gg.createRadialGradient(128, 115, 64, 128, 115, 166);
      grad.addColorStop(0, 'rgba(62, 201, 110, 0)');
      grad.addColorStop(1, 'rgba(62, 201, 110, 1)');
      gg.fillStyle = grad;
      gg.fillRect(0, 0, 256, 256);
    }
    this.greenVignetteStamp = green;

    // 3. Golden Hour diagonal sunbeam wash
    const sun = mkCanvas(256, 256);
    const sg = sun.getContext('2d');
    if (sg) {
      const grad = sg.createLinearGradient(0, 0, 192, 192);
      grad.addColorStop(0, 'rgba(255, 224, 130, 1)');
      grad.addColorStop(0.55, 'rgba(255, 160, 64, 0.3)');
      grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
      sg.fillStyle = grad;
      sg.fillRect(0, 0, 256, 256);
    }
    this.sunbeamStamp = sun;

    // 4. Keep warm torchlight radial halo (blitted only over halo bounding box)
    const torch = mkCanvas(192, 192);
    const tg = torch.getContext('2d');
    if (tg) {
      const grad = tg.createRadialGradient(96, 96, 8, 96, 96, 96);
      grad.addColorStop(0, 'rgba(255, 212, 110, 0.85)');
      grad.addColorStop(0.45, 'rgba(255, 152, 56, 0.42)');
      grad.addColorStop(1, 'rgba(255, 120, 32, 0)');
      tg.fillStyle = grad;
      tg.fillRect(0, 0, 192, 192);
    }
    this.torchGlowStamp = torch;
  }

  private getOrBakeBackdrop(
    biome: BiomeStyle,
    width: number,
    height: number,
    scale: number,
    cx: number,
    cy: number,
    renderScale: number
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const mapReady = Boolean(this.mapImages[biome.theme] && this.mapLoaded[biome.theme]);
    const qScale = Math.max(0.5, Math.min(2.5, renderScale));
    const key = `${biome.theme}|${mapReady ? 1 : 0}|${width}|${height}|${Math.round(qScale * 100)}`;
    if (this.backdropCanvas && this.backdropKey === key) {
      return this.backdropCanvas;
    }

    const bw = width + BACKDROP_PAD * 2;
    const bh = height + BACKDROP_PAD * 2;
    const pw = Math.max(1, Math.ceil(bw * qScale));
    const ph = Math.max(1, Math.ceil(bh * qScale));

    if (!this.backdropCanvas) {
      this.backdropCanvas = document.createElement('canvas');
    }
    if (this.backdropCanvas.width !== pw) this.backdropCanvas.width = pw;
    if (this.backdropCanvas.height !== ph) this.backdropCanvas.height = ph;

    const g = this.backdropCanvas.getContext('2d', { alpha: false });
    if (!g) return null;

    g.save();
    g.setTransform(pw / bw, 0, 0, ph / bh, 0, 0);

    // 1. Opaque base grass fill + sunlit radial vignette (baked once!)
    g.fillStyle = biome.grassA;
    g.fillRect(0, 0, bw, bh);

    const bcx = cx + BACKDROP_PAD;
    const bcy = cy + BACKDROP_PAD;
    const bgGrad = g.createRadialGradient(
      bcx,
      bcy,
      20 * scale,
      bcx,
      bcy,
      Math.max(width, height) * 0.75
    );
    bgGrad.addColorStop(0, 'rgba(255, 250, 205, 0.16)');
    bgGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    bgGrad.addColorStop(1, 'rgba(18, 36, 18, 0.34)');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, bw, bh);

    // 2. Painted WebP biome map (pre-scaled once to target resolution!) OR procedural ground cache
    g.save();
    g.translate(bcx, bcy);
    g.scale(scale, scale);
    const mapImg = this.mapImages[biome.theme];
    if (mapReady && mapImg) {
      const halfW = Math.max(bcx, bw - bcx) / scale;
      const halfH = Math.max(bcy, bh - bcy) / scale;
      const mapSize = Math.ceil(Math.max(halfW, halfH) * 2) + 8;
      const half = mapSize / 2;
      g.drawImage(mapImg, -half, -half, mapSize, mapSize);
    } else {
      const cached = this.getOrBakeGroundCanvas(biome);
      if (cached) {
        g.drawImage(cached, -cached.width / 2, -cached.height / 2);
      }
    }
    g.restore();

    // 3. Bake subtle biome color tint into static backdrop (eliminates per-frame full-screen fillRect!)
    if (biome.tint !== 'rgba(255,248,210,0)') {
      g.fillStyle = biome.tint;
      g.fillRect(0, 0, bw, bh);
    }

    g.restore();
    this.backdropKey = key;
    return this.backdropCanvas;
  }

  private getDogSprite(
    kind: DogKind,
    r: number,
    biomeTheme: BiomeStyle['theme'],
    variant: 'n' | 'f' | 'c',
    frame: 0 | 1 | 2
  ): CachedSprite | null {
    if (typeof document === 'undefined') return null;
    if (this.dogSpriteBiome !== biomeTheme) {
      this.dogSpriteCache.clear();
      this.dogSpriteBiome = biomeTheme;
    }
    const key = `${kind}|${variant}|${frame}`;
    const existing = this.dogSpriteCache.get(key);
    if (existing) return existing;

    const left = Math.ceil(r * 2.25);
    const right = Math.ceil(r * 2.35);
    const top = Math.ceil(r * 2.15);
    const bottom = Math.ceil(r * 1.45);
    const lw = left + right;
    const lh = top + bottom;
    const stampScale = 1.65;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(lw * stampScale));
    canvas.height = Math.max(1, Math.ceil(lh * stampScale));
    const g = canvas.getContext('2d');
    if (!g) return null;

    g.save();
    g.scale(canvas.width / lw, canvas.height / lh);
    g.translate(left, top);
    drawProceduralDogSprite(g, kind, r, {
      time: frame === 1 ? 0.18 : 0,
      flash: variant === 'f',
      chilled: variant === 'c',
      attackAnim: frame === 2 ? 0.5 : 0,
      walkPhase: frame === 1 ? Math.PI * 1.5 : Math.PI * 0.5,
      biomeTheme,
    });
    g.restore();

    const entry: CachedSprite = { canvas, ox: left, oy: top, lw, lh };
    this.dogSpriteCache.set(key, entry);
    return entry;
  }

  private getCatSprite(
    def: CatDef,
    variant: 'n' | 'f' | 'c',
    frame: 0 | 1 | 2
  ): CachedSprite | null {
    if (typeof document === 'undefined') return null;
    const key = `${def.id}|${variant}|${frame}`;
    const existing = this.catSpriteCache.get(key);
    if (existing) return existing;
    if (this.catSpriteCache.size > 48) {
      this.catSpriteCache.clear();
    }

    const left = 30;
    const right = 56;
    const top = 44;
    const bottom = 26;
    const lw = left + right;
    const lh = top + bottom;
    const stampScale = 1.75;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(lw * stampScale);
    canvas.height = Math.ceil(lh * stampScale);
    const g = canvas.getContext('2d');
    if (!g) return null;

    g.save();
    g.scale(canvas.width / lw, canvas.height / lh);
    g.translate(left, top);
    drawProceduralCatSprite(g, def, {
      time: frame === 1 ? 0.2 : 0,
      flash: variant === 'f',
      catnip: variant === 'c',
      attackAnim: frame === 2 ? 0.5 : 0,
      walkPhase: frame === 1 ? Math.PI * 1.5 : Math.PI * 0.5,
    });
    g.restore();

    const entry: CachedSprite = { canvas, ox: left, oy: top, lw, lh };
    this.catSpriteCache.set(key, entry);
    return entry;
  }

  private seedDecor(): void {
    let seed = 133742;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 42; i++) {
      const a = rand() * Math.PI * 2;
      const r = 56 + rand() * 255;
      this.grassTufts.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        scale: 0.75 + rand() * 0.6,
        variant: Math.floor(rand() * 3),
        angle: rand() * Math.PI,
      });
    }

    for (let i = 0; i < 24; i++) {
      const a = rand() * Math.PI * 2;
      const r = 74 + rand() * 235;
      this.flowers.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        scale: 0.8 + rand() * 0.5,
        variant: Math.floor(rand() * 4),
        angle: rand() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2;
      const r = 46 + rand() * 190;
      this.pebbles.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        scale: 0.7 + rand() * 0.7,
        variant: Math.floor(rand() * 2),
        angle: rand() * Math.PI,
      });
    }

    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (rand() - 0.5) * 0.14;
      const r = 282 + rand() * 38;
      this.borderTrees.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        scale: 0.9 + rand() * 0.45,
        variant: Math.floor(rand() * 2),
        angle: rand() * Math.PI * 2,
      });
    }
  }

  public getWorldScale(width: number, height: number): { scale: number; cx: number; cy: number } {
    const usableH = height * 0.72;
    const minDim = Math.min(width, usableH);
    const scale = Math.max(0.55, Math.min(1.45, minDim / 455));
    const cx = width * 0.5;
    const cy = height * 0.485;
    return { scale, cx, cy };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: RenderSceneState
  ): void {
    const tierDef = WORLD_TIER_BY_ID[state.tierId] || WORLD_TIER_BY_ID[1];
    const biome = WORLD_BIOMES[tierDef.theme];
    const { scale, cx, cy } = this.getWorldScale(width, height);
    const useSpriteCache = state.perfTier >= 1;
    const perfTier = state.perfTier;

    const shakeX = state.cameraShake > 0.01 ? (Math.random() - 0.5) * state.cameraShake * 8 : 0;
    const shakeY = state.cameraShake > 0.01 ? (Math.random() - 0.5) * state.cameraShake * 8 : 0;

    ctx.save();
    // Single pre-baked full-viewport backdrop blit (grassA + bgGrad + painted biome map + biome.tint)!
    const backdrop = this.getOrBakeBackdrop(
      biome,
      width,
      height,
      scale,
      cx,
      cy,
      state.renderScale
    );
    if (backdrop) {
      ctx.drawImage(
        backdrop,
        -BACKDROP_PAD + shakeX,
        -BACKDROP_PAD + shakeY,
        width + BACKDROP_PAD * 2,
        height + BACKDROP_PAD * 2
      );
    } else {
      ctx.fillStyle = biome.grassA;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.translate(cx + shakeX, cy + shakeY);
    ctx.scale(scale, scale);

    if (!this.mapLoaded[biome.theme] && perfTier < 2) {
      this.drawGroundFallbackDetails(ctx, biome, state);
    }
    this.drawDecals(ctx, state.decals);
    this.drawBiomeHazards(ctx, state.hazards, state.time);
    this.drawRangeRing(ctx, state);
    this.drawTelegraphs(ctx, state.telegraphs);
    this.drawFieldDrops(ctx, state.fieldDrops, state.time);
    this.drawRallyBeacon(ctx, state);
    this.drawRallyOnboardingHint(ctx, state);
    this.drawLaserDot(ctx, state.laser, state.time);
    this.drawKeepFoundation(ctx, biome, state);
    this.drawBatchedShadows(ctx, state);

    this.sortScratch.length = 0;
    this.sortScratch.push({ y: state.hero.y + 4, kind: 'hero', ref: state.hero });
    for (let i = 0; i < state.cats.length; i++) {
      const c = state.cats[i];
      this.sortScratch.push({ y: c.y + (c.alive ? 0 : -6), kind: 'cat', ref: c });
    }
    for (let i = 0; i < state.dogs.length; i++) {
      const d = state.dogs[i];
      if (d.dead) continue;
      this.sortScratch.push({ y: d.y, kind: 'dog', ref: d });
    }
    this.sortScratch.sort((a, b) => a.y - b.y);

    for (let i = 0; i < this.sortScratch.length; i++) {
      const item = this.sortScratch[i];
      if (item.kind === 'hero') {
        this.drawCommander(ctx, item.ref as RenderHero, state.time);
      } else if (item.kind === 'cat') {
        this.drawPawtector(
          ctx,
          item.ref as RenderCat,
          state.time,
          state.hero.catnipActive,
          state.megaCatScale,
          useSpriteCache,
          perfTier
        );
      } else {
        this.drawDog(ctx, item.ref as RenderDog, state.time, biome.theme, useSpriteCache, perfTier);
      }
    }

    this.drawCorpses(ctx, state.corpses, perfTier);
    this.drawOrbSaws(ctx, state.saws);
    if (state.laserBeam) this.drawLaserBeam(ctx, state.laserBeam, state.time);
    this.drawProjectiles(ctx, state.projectiles, perfTier);
    this.drawLightnings(ctx, state.lightnings);
    this.drawParticles(ctx, state.particles, perfTier);
    this.drawLoots(ctx, state.loots, state.time);
    this.drawFloatTexts(ctx, state.floatTexts, perfTier);
    if (!this.mapLoaded[biome.theme]) {
      this.drawBorderTrees(ctx, biome, state.time);
    }
    if (perfTier === 0) {
      this.drawButterflies(ctx, biome, state.time);
      this.drawCloudShadows(ctx, biome, state.time);
    }

    ctx.restore();

    if (perfTier === 0) {
      this.drawAmbientWeather(ctx, width, height, biome, state.time, state.isAndroid);
    }

    // Dynamic Wave Time-of-Day lighting using pre-baked gradient stamps (ZERO per-frame gradient allocations!)
    this.drawWaveAtmosphere(ctx, width, height, cx, cy, scale, state);

    // Crisp red edge vignette flash whenever the Keep takes a hit!
    if (state.hero.hitFlash > 0.02) {
      this.ensureOverlayStamps();
      if (this.redVignetteStamp) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.42, state.hero.hitFlash * 0.42);
        ctx.drawImage(this.redVignetteStamp, 0, 0, width, height);
        ctx.restore();
      }
    }

    if (state.hero.catnipActive) {
      this.ensureOverlayStamps();
      if (this.greenVignetteStamp) {
        ctx.save();
        ctx.globalAlpha = 0.14 + Math.sin(state.time * 12) * 0.04;
        ctx.drawImage(this.greenVignetteStamp, 0, 0, width, height);
        ctx.restore();
      }
    }
  }

  private getOrBakeGroundCanvas(biome: BiomeStyle): HTMLCanvasElement | null {
    const cached = this.groundCache[biome.theme];
    if (cached) return cached;
    if (typeof document === 'undefined') return null;

    const size = 760;
    const half = size / 2;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const g = off.getContext('2d');
    if (!g) return null;

    g.save();
    g.translate(half, half);

    // Seeded deterministic painterly variation per biome
    let seed =
      biome.theme === 'desert' ? 2021 : biome.theme === 'frost' ? 3037 : biome.theme === 'citadel' ? 4049 : 1013;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Base smooth sunlit radial terrain gradient (clean, warm, zero polka-dot blobs!)
    const turfGrad = g.createRadialGradient(-60, -80, 20, 0, 0, 365);
    if (biome.theme === 'meadow') {
      turfGrad.addColorStop(0, '#81cc52');
      turfGrad.addColorStop(0.5, '#68b446');
      turfGrad.addColorStop(1, '#4c8e35');
    } else if (biome.theme === 'desert') {
      turfGrad.addColorStop(0, '#f2cf7e');
      turfGrad.addColorStop(0.55, '#dfb560');
      turfGrad.addColorStop(1, '#c29342');
    } else if (biome.theme === 'frost') {
      turfGrad.addColorStop(0, '#e3f5ff');
      turfGrad.addColorStop(0.55, '#c4e3f5');
      turfGrad.addColorStop(1, '#9cc4df');
    } else {
      turfGrad.addColorStop(0, '#544a5e');
      turfGrad.addColorStop(0.55, '#3f3647');
      turfGrad.addColorStop(1, '#2a2230');
    }
    g.fillStyle = turfGrad;
    g.beginPath();
    g.arc(0, 0, 368, 0, Math.PI * 2);
    g.fill();

    // Fine organic micro-texture flecks (tiny 2-4px clover/grain dots, NOT giant circles!)
    for (let i = 0; i < 240; i++) {
      const a = rand() * Math.PI * 2;
      const r = 42 + Math.sqrt(rand()) * 315;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      g.fillStyle =
        i % 2 === 0
          ? biome.theme === 'meadow'
            ? 'rgba(165, 232, 102, 0.28)'
            : biome.theme === 'desert'
              ? 'rgba(255, 240, 185, 0.3)'
              : biome.theme === 'frost'
                ? 'rgba(255, 255, 255, 0.45)'
                : 'rgba(120, 100, 140, 0.22)'
          : 'rgba(25, 48, 22, 0.14)';
      g.beginPath();
      g.arc(x, y, 1.4 + rand() * 1.8, 0, Math.PI * 2);
      g.fill();
    }

    // Helper: draw hand-laid paving stones / slabs along a spoke road
    const drawSpokeRoad = (angle: number, edgeW: number, roadW: number) => {
      g.save();
      g.lineCap = 'round';
      g.strokeStyle = biome.pathEdge;
      g.lineWidth = edgeW;
      g.beginPath();
      g.moveTo(Math.cos(angle) * 32, Math.sin(angle) * 32);
      g.lineTo(Math.cos(angle) * 355, Math.sin(angle) * 355);
      g.stroke();

      g.strokeStyle = biome.path;
      g.lineWidth = roadW;
      g.stroke();

      // Subtle cobble / stone slabs along the road
      g.rotate(angle);
      for (let d = 58; d < 330; d += 22) {
        const w = 10 + rand() * 6;
        const h = roadW * 0.42;
        const yOff = (rand() - 0.5) * (roadW * 0.34);
        g.fillStyle = rand() < 0.5 ? 'rgba(255, 250, 235, 0.18)' : 'rgba(60, 40, 20, 0.14)';
        g.beginPath();
        g.roundRect(d - w * 0.5, yOff - h * 0.5, w, h, 3);
        g.fill();
      }
      g.restore();
    };

    if (biome.theme === 'desert') {
      // Sweeping dune ridges + 6-spoke sun trails
      g.strokeStyle = 'rgba(180, 128, 52, 0.25)';
      g.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(45 - i * 40, -35 + i * 28, 125 + i * 38, 0.2, 1.85);
        g.stroke();
      }
      for (let i = 0; i < 6; i++) {
        drawSpokeRoad((i * Math.PI) / 3 + Math.PI / 6, 28, 20);
      }
    } else if (biome.theme === 'frost') {
      // Glacier ice cracks + cardinal (+) bridges
      g.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      g.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.35;
        g.beginPath();
        g.moveTo(Math.cos(a) * 65, Math.sin(a) * 65);
        g.lineTo(Math.cos(a + 0.12) * 145, Math.sin(a + 0.12) * 145);
        g.lineTo(Math.cos(a - 0.06) * 215, Math.sin(a - 0.06) * 215);
        g.stroke();
      }
      for (let i = 0; i < 4; i++) {
        drawSpokeRoad((i * Math.PI) / 2, 36, 26);
      }
    } else if (biome.theme === 'citadel') {
      // Diagonal fortress stone causeways
      for (let i = 0; i < 4; i++) {
        drawSpokeRoad((i * Math.PI) / 2 + Math.PI / 4, 36, 26);
      }
    } else {
      // Classic 4-spoke diagonal meadow crossroads
      for (let i = 0; i < 4; i++) {
        drawSpokeRoad((i * Math.PI) / 2 + Math.PI / 4, 34, 26);
      }
    }

    // Central courtyard plaza with subtle cobble seam ring
    if (biome.theme === 'citadel' || biome.theme === 'frost') {
      const sides = biome.theme === 'citadel' ? 8 : 6;
      const drawPoly = (rad: number, fill: string) => {
        g.fillStyle = fill;
        g.beginPath();
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad + 2;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
      };
      drawPoly(58, biome.pathEdge);
      drawPoly(50, biome.path);
    } else {
      g.fillStyle = biome.pathEdge;
      g.beginPath();
      g.arc(0, 2, 55, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = biome.path;
      g.beginPath();
      g.arc(0, 2, 48, 0, Math.PI * 2);
      g.fill();
      // Cobblestone ring stones around plaza edge
      g.strokeStyle = 'rgba(85, 62, 36, 0.25)';
      g.lineWidth = 1.6;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.ellipse(Math.cos(a) * 44, Math.sin(a) * 44 + 2, 6, 4, a + Math.PI / 2, 0, Math.PI * 2);
        g.stroke();
      }
    }

    // Pebbles & biome-specific outer landmarks (boulders, fences, obelisks, crystal spires!)
    g.fillStyle =
      biome.theme === 'citadel'
        ? 'rgba(255, 112, 67, 0.25)'
        : biome.theme === 'frost'
          ? 'rgba(130, 180, 225, 0.35)'
          : 'rgba(130, 108, 82, 0.45)';
    for (let i = 0; i < this.pebbles.length; i++) {
      const p = this.pebbles[i];
      g.beginPath();
      g.ellipse(p.x, p.y, 4.5 * p.scale, 2.8 * p.scale, p.angle, 0, Math.PI * 2);
      g.fill();
    }

    // Road-side biome landmarks (6 crisp handcrafted props around ~200px ring)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.18;
      const lx = Math.cos(a) * (186 + (i % 2) * 26);
      const ly = Math.sin(a) * (186 + (i % 2) * 26);
      g.save();
      g.translate(lx, ly);
      // Cohesive cast shadow down-right
      g.fillStyle = 'rgba(16, 22, 16, 0.24)';
      g.beginPath();
      g.ellipse(4, 6, 12, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 2.2;
      if (biome.theme === 'meadow') {
        // Mossy grey boulder + tiny tuft
        g.fillStyle = '#8b918e';
        g.beginPath();
        g.ellipse(0, 0, 11, 8, -0.1, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#b4bdb8';
        g.beginPath();
        g.ellipse(-3, -2.5, 5.5, 3, -0.2, 0, Math.PI * 2);
        g.fill();
      } else if (biome.theme === 'desert') {
        // Carved sandstone ruin pillar
        g.fillStyle = '#d9a45b';
        g.beginPath();
        g.roundRect(-7, -14, 14, 18, 3);
        g.fill();
        g.stroke();
        g.fillStyle = '#f2cc8f';
        g.fillRect(-5, -12, 4, 14);
      } else if (biome.theme === 'frost') {
        // Glowing translucent cyan ice spire
        g.fillStyle = '#74d8ff';
        g.beginPath();
        g.moveTo(0, -18);
        g.lineTo(-8, 4);
        g.lineTo(8, 4);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#e0faff';
        g.beginPath();
        g.moveTo(0, -16);
        g.lineTo(-4, 2);
        g.lineTo(0, 2);
        g.closePath();
        g.fill();
      } else {
        // Dark iron monolith with glowing orange rune
        g.fillStyle = '#3d3347';
        g.beginPath();
        g.moveTo(-8, 5);
        g.lineTo(-6, -15);
        g.lineTo(0, -19);
        g.lineTo(6, -15);
        g.lineTo(8, 5);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#ff7b29';
        g.beginPath();
        g.arc(0, -7, 2.5, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    // Flowers / accent crystals baked cleanly
    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      const r = 3.2 * f.scale;
      g.fillStyle = biome.accentColors[f.variant % biome.accentColors.length];
      g.beginPath();
      g.arc(f.x, f.y, r, 0, Math.PI * 2);
      g.fill();
      if (biome.theme === 'meadow') {
        g.fillStyle = '#f5a623';
        g.beginPath();
        g.arc(f.x, f.y, r * 0.45, 0, Math.PI * 2);
        g.fill();
      }
    }

    g.restore();
    this.groundCache[biome.theme] = off;
    return off;
  }

  private drawGroundFallbackDetails(
    ctx: CanvasRenderingContext2D,
    biome: BiomeStyle,
    state: RenderSceneState
  ): void {
    // Dynamic animated biome touches on top of cached painterly ground (only when WebP map not yet loaded)
    if (biome.theme === 'desert') {
      // Shimmering desert oasis pond in SW quadrant
      ctx.fillStyle = '#c49a52';
      ctx.beginPath();
      ctx.ellipse(-118, 108, 34, 22, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38c7d4';
      ctx.beginPath();
      ctx.ellipse(-118, 108, 28, 17, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-124 + Math.sin(state.time * 2) * 2.5, 104, 12, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (biome.theme === 'citadel') {
      // Pulsing glowing lava fissures!
      const lavaPulse = 0.65 + Math.sin(state.time * 3.2) * 0.25;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(255, 92, 26, ${lavaPulse * 0.65})`;
      ctx.lineWidth = 9;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
        ctx.lineTo(Math.cos(a + 0.08) * 145, Math.sin(a + 0.08) * 145);
        ctx.lineTo(Math.cos(a - 0.05) * 260, Math.sin(a - 0.05) * 260);
      }
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 200, 64, ${lavaPulse * 0.85})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Gently swaying grass tufts (living breeze!)
    const sway = Math.sin(state.time * 2.2) * 1.6;
    ctx.strokeStyle = biome.tuft;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < this.grassTufts.length; i++) {
      const g = this.grassTufts[i];
      const s = 6 * g.scale;
      ctx.moveTo(g.x - s * 0.5, g.y);
      ctx.lineTo(g.x - s * 0.8 + sway, g.y - s);
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x + sway * 1.1, g.y - s * 1.25);
      ctx.moveTo(g.x + s * 0.5, g.y);
      ctx.lineTo(g.x + s * 0.85 + sway, g.y - s * 0.9);
    }
    ctx.stroke();
  }

  private drawButterflies(
    ctx: CanvasRenderingContext2D,
    biome: BiomeStyle,
    time: number
  ): void {
    if (biome.theme !== 'meadow') return;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = time * (0.35 + i * 0.12) + i * 2.1;
      const r = 110 + i * 48 + Math.sin(time * 1.7 + i) * 18;
      const bx = Math.cos(a) * r;
      const by = Math.sin(a) * r * 0.85;
      const flap = Math.abs(Math.sin(time * 14 + i * 3));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = i === 0 ? '#fff59d' : i === 1 ? '#ffccbc' : '#b3e5fc';
      ctx.beginPath();
      ctx.ellipse(-2.5, 0, 3.2 * flap + 0.8, 2.2, 0.3, 0, Math.PI * 2);
      ctx.ellipse(2.5, 0, 3.2 * flap + 0.8, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawCloudShadows(
    ctx: CanvasRenderingContext2D,
    biome: BiomeStyle,
    time: number
  ): void {
    ctx.save();
    ctx.fillStyle =
      biome.theme === 'citadel' ? 'rgba(18, 8, 20, 0.08)' : 'rgba(20, 38, 30, 0.055)';
    for (let i = 0; i < 2; i++) {
      const span = 760;
      const cx = (((time * (14 + i * 6) + i * 360) % span) - span * 0.5);
      const cy = -110 + i * 210 + Math.sin(time * 0.25 + i) * 28;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 125, 62, -0.22, 0, Math.PI * 2);
      ctx.ellipse(cx + 68, cy + 16, 82, 44, -0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAmbientWeather(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    biome: BiomeStyle,
    time: number,
    isAndroid: boolean
  ): void {
    const count = isAndroid ? 8 : 16;
    if (biome.theme === 'desert') {
      ctx.strokeStyle = 'rgba(255, 232, 170, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const seed = i * 73.13 + 11.7;
        const x = ((seed * 43 + time * (75 + (i % 5) * 18)) % (width + 80)) - 40;
        const y = ((seed * 29 + time * 14 + Math.sin(time * 2 + i) * 12) % (height + 40)) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 14 + (i % 3) * 6, y + 3);
      }
      ctx.stroke();
      return;
    }

    if (biome.theme === 'frost') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const seed = i * 73.13 + 11.7;
        const x = ((seed * 37 + Math.sin(time * 1.2 + i) * 22 + time * 12) % (width + 40)) - 20;
        const y = ((seed * 53 + time * (26 + (i % 4) * 8)) % (height + 40)) - 20;
        const r = 2.0 + (i % 3) * 0.9;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      return;
    }

    // Batched 2-color passes for meadow pollen & citadel embers
    for (let parity = 0; parity < 2; parity++) {
      ctx.fillStyle =
        biome.theme === 'meadow'
          ? parity === 0
            ? 'rgba(255, 252, 210, 0.55)'
            : 'rgba(255, 210, 195, 0.5)'
          : parity === 0
            ? 'rgba(255, 130, 40, 0.75)'
            : 'rgba(255, 224, 90, 0.75)';
      ctx.beginPath();
      for (let i = parity; i < count; i += 2) {
        const seed = i * 73.13 + 11.7;
        if (biome.theme === 'meadow') {
          const x = ((seed * 31 + time * (16 + (i % 4) * 5)) % (width + 40)) - 20;
          const y = ((seed * 47 + Math.sin(time * 1.4 + i) * 26 + time * 10) % (height + 40)) - 20;
          ctx.moveTo(x + 3.2, y);
          ctx.ellipse(x, y, 3.2, 2.0, time + i, 0, Math.PI * 2);
        } else {
          const x = ((seed * 41 + Math.sin(time * 2.1 + i) * 18) % (width + 40)) - 20;
          const rawY = (seed * 59 - time * (32 + (i % 4) * 12)) % (height + 40);
          const y = rawY < -20 ? rawY + height + 40 : rawY;
          const r = 1.8 + (i % 3) * 0.8;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    }
  }

  private drawWaveAtmosphere(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cx: number,
    cy: number,
    scale: number,
    state: RenderSceneState
  ): void {
    const dt = Math.max(0.008, Math.min(0.1, state.time - this.lastAtmoTime || 0.016));
    this.lastAtmoTime = state.time;

    let tR = 255;
    let tG = 248;
    let tB = 210;
    let tA = 0;
    let tTorch = 0;
    let tSunbeam = 0;
    let tBoss = 0;

    if (!state.titleDemo && state.wave > 0) {
      // Smooth 4-stage Time-of-Day cycle every 3 waves inside every biome!
      const phase = Math.floor((state.wave - 1) / 3) % 4;
      if (phase === 1) {
        // Waves 4-6, 16-18: Warm Golden Hour / Sunset
        tR = 255;
        tG = 128;
        tB = 38;
        tA = 0.16;
        tSunbeam = 0.15;
        tTorch = 0.28;
      } else if (phase === 2) {
        // Waves 7-9, 19-21: Cool Twilight / Night Siege + Warm Keep Torchlight!
        tR = 18;
        tG = 28;
        tB = 82;
        tA = 0.27;
        tTorch = 0.78;
      } else if (phase === 3) {
        // Waves 10-12, 22-24: Mystic Violet Dusk
        tR = 68;
        tG = 24;
        tB = 78;
        tA = 0.19;
        tSunbeam = 0.08;
        tTorch = 0.48;
      }
      if (state.dogs.some((d) => DOG_DEFS[d.kind]?.isBoss)) {
        tBoss = 1;
      }
    }

    const lerp = Math.min(1, dt * 2.2);
    this.atmoR += (tR - this.atmoR) * lerp;
    this.atmoG += (tG - this.atmoG) * lerp;
    this.atmoB += (tB - this.atmoB) * lerp;
    this.atmoA += (tA - this.atmoA) * lerp;
    this.torchAlpha += (tTorch - this.torchAlpha) * lerp;
    this.sunbeamAlpha += (tSunbeam - this.sunbeamAlpha) * lerp;
    this.bossStormAlpha += (tBoss - this.bossStormAlpha) * lerp;

    if (
      this.atmoA < 0.005 &&
      this.torchAlpha < 0.005 &&
      this.sunbeamAlpha < 0.005 &&
      this.bossStormAlpha < 0.005
    ) {
      return;
    }

    this.ensureOverlayStamps();
    ctx.save();

    // 1) Time-of-Day color wash
    if (this.atmoA >= 0.005) {
      ctx.fillStyle = `rgba(${Math.round(this.atmoR)}, ${Math.round(this.atmoG)}, ${Math.round(this.atmoB)}, ${this.atmoA.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 2) Warm diagonal Golden Hour sunbeams (pre-baked stamp, zero per-frame gradient!)
    if (this.sunbeamAlpha >= 0.005 && state.perfTier < 2 && this.sunbeamStamp) {
      ctx.globalAlpha = Math.min(1, this.sunbeamAlpha * 1.15);
      ctx.drawImage(this.sunbeamStamp, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }

    // 3) Flickering warm Keep torchlight halo (bounded stamp blit, NOT full-screen fillRect!)
    if (this.torchAlpha >= 0.005) {
      const flicker = 1 + Math.sin(state.time * 11) * 0.04 + Math.sin(state.time * 17) * 0.025;
      const haloR = Math.max(135, 185 * scale) * flicker;
      const useLighter = !state.isAndroid && state.perfTier === 0;
      if (this.torchGlowStamp) {
        if (useLighter) ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, this.torchAlpha * (useLighter ? 0.34 : 0.38));
        ctx.drawImage(this.torchGlowStamp, cx - haloR, cy - haloR, haloR * 2, haloR * 2);
      }

      // Gentle drifting twilight fireflies around the courtyard (tier 0 only)
      if (state.perfTier === 0) {
        ctx.fillStyle = '#ffec82';
        for (let i = 0; i < 7; i++) {
          const a = state.time * (0.32 + i * 0.09) + i * 1.45;
          const dist = (78 + (i % 3) * 44) * scale;
          const fx = cx + Math.cos(a) * dist;
          const fy = cy + Math.sin(a * 1.15) * dist * 0.85;
          const pulse = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 3.5 + i * 2.1));
          ctx.globalAlpha = this.torchAlpha * pulse * 0.72;
          ctx.beginPath();
          ctx.arc(fx, fy, 2.6 + pulse * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (useLighter) ctx.globalCompositeOperation = 'source-over';
    }

    // 4) Dramatic pulsing crimson Siege Storm vignette on Boss Waves (pre-baked stamp!)
    if (this.bossStormAlpha >= 0.005 && this.redVignetteStamp) {
      const pulse = 0.85 + Math.sin(state.time * 4.2) * 0.15;
      ctx.globalAlpha = Math.min(1, this.bossStormAlpha * 0.26 * pulse);
      ctx.drawImage(this.redVignetteStamp, 0, 0, width, height);
    }

    ctx.restore();
  }

  private drawDecals(ctx: CanvasRenderingContext2D, decals: RenderDecal[]): void {
    if (decals.length === 0) return;
    ctx.save();
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i];
      const alpha = Math.min(1, d.life / Math.max(0.01, d.maxLife * 0.45));
      ctx.globalAlpha = alpha * 0.55;
      if (d.kind === 'scorch') {
        ctx.fillStyle = '#2b1e1a';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 3, d.radius, d.radius * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4a2e22';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 3, d.radius * 0.55, d.radius * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#c8f2ff';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 3, d.radius, d.radius * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI) / 3;
          ctx.moveTo(d.x - Math.cos(a) * d.radius * 0.6, d.y + 3 - Math.sin(a) * d.radius * 0.4);
          ctx.lineTo(d.x + Math.cos(a) * d.radius * 0.6, d.y + 3 + Math.sin(a) * d.radius * 0.4);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawCorpses(
    ctx: CanvasRenderingContext2D,
    corpses: RenderCorpse[],
    perfTier: 0 | 1 | 2
  ): void {
    if (corpses.length === 0) return;
    ctx.save();
    for (let i = 0; i < corpses.length; i++) {
      const c = corpses[i];
      const def = DOG_DEFS[c.kind];
      const t = 1 - c.life / Math.max(0.01, c.maxLife);
      const scale = Math.max(0.25, 1 - t * 0.62);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * 0.9);
      ctx.translate(c.x, c.y - Math.sin(t * Math.PI) * 18);
      ctx.rotate(c.rot);
      ctx.scale(scale, scale);

      // Simplified tumbling cartoon dog with dizzy X_X eyes!
      ctx.fillStyle = def.coatColor;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * 0.88, 0, Math.PI * 2);
      ctx.fill();
      if (perfTier < 2) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      ctx.fillStyle = def.muzzleColor;
      ctx.beginPath();
      ctx.ellipse(0, 4, c.radius * 0.5, c.radius * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Comic X_X dizzy eyes (batched into 1 path!)
      if (perfTier < 2) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        const ex = c.radius * 0.3;
        const ey = -c.radius * 0.14;
        ctx.beginPath();
        ctx.moveTo(-ex - 2.8, ey - 2.8);
        ctx.lineTo(-ex + 2.8, ey + 2.8);
        ctx.moveTo(-ex + 2.8, ey - 2.8);
        ctx.lineTo(-ex - 2.8, ey + 2.8);
        ctx.moveTo(ex - 2.8, ey - 2.8);
        ctx.lineTo(ex + 2.8, ey + 2.8);
        ctx.moveTo(ex + 2.8, ey - 2.8);
        ctx.lineTo(ex - 2.8, ey + 2.8);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawOrbSaws(ctx: CanvasRenderingContext2D, saws: RenderOrbSaw[]): void {
    if (saws.length === 0) return;
    ctx.save();
    for (let i = 0; i < saws.length; i++) {
      const s = saws[i];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.spin);

      // Spiked cartoon yarn sawblade!
      ctx.fillStyle = '#cfd9e6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const teeth = 8;
      for (let k = 0; k < teeth * 2; k++) {
        const a = (k / (teeth * 2)) * Math.PI * 2;
        const rad = k % 2 === 0 ? 14 : 9.5;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bright yarn core
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  private drawLaserBeam(
    ctx: CanvasRenderingContext2D,
    beam: RenderLaserBeam,
    time: number
  ): void {
    const fade = Math.min(1, beam.life / Math.max(0.01, beam.maxLife * 0.35));
    const ex = Math.cos(beam.angle) * beam.length;
    const ey = Math.sin(beam.angle) * beam.length;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = fade * 0.42;
    ctx.strokeStyle = '#ff2442';
    ctx.lineWidth = 16 + Math.sin(time * 36) * 3;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.globalAlpha = fade * 0.95;
    ctx.strokeStyle = '#fff0f3';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // Glowing burn tip
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(ex, ey, 11 + Math.sin(time * 28) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRangeRing(ctx: CanvasRenderingContext2D, state: RenderSceneState): void {
    const r = state.hero.range;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = state.hero.catnipActive
      ? 'rgba(62, 201, 110, 0.09)'
      : state.frenzyBoostActive
        ? 'rgba(255, 202, 58, 0.08)'
        : 'rgba(255, 248, 214, 0.05)';
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -state.time * (state.hero.catnipActive ? 28 : 10);
    ctx.strokeStyle = state.hero.catnipActive
      ? 'rgba(105, 245, 145, 0.85)'
      : state.hero.commanderId === 'frostwhisker'
        ? 'rgba(155, 232, 255, 0.7)'
        : 'rgba(255, 244, 198, 0.62)';
    ctx.stroke();
    ctx.restore();
  }

  private drawTelegraphs(ctx: CanvasRenderingContext2D, telegraphs: RenderTelegraph[]): void {
    if (telegraphs.length === 0) return;
    ctx.save();
    ctx.lineWidth = 2.5;
    for (let i = 0; i < telegraphs.length; i++) {
      const t = telegraphs[i];
      const isOrange = t.color.toLowerCase().includes('ff9') || t.color.toLowerCase().includes('ff8') || t.color.toLowerCase().includes('ffa');
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
      ctx.fillStyle = isOrange ? 'rgba(255, 145, 0, 0.16)' : 'rgba(255, 59, 68, 0.14)';
      ctx.fill();
      ctx.strokeStyle = t.color || 'rgba(255, 77, 88, 0.85)';
      ctx.setLineDash([6, 5]);
      ctx.stroke();

      // Growing detonation fill
      ctx.beginPath();
      ctx.arc(t.x, t.y, Math.max(4, t.radius * t.progress), 0, Math.PI * 2);
      ctx.fillStyle = isOrange ? 'rgba(255, 145, 0, 0.30)' : 'rgba(255, 59, 68, 0.28)';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBiomeHazards(
    ctx: CanvasRenderingContext2D,
    hazards: RenderBiomeHazard[],
    time: number
  ): void {
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      const fade = Math.min(1, h.life / 0.8);
      ctx.save();
      ctx.globalAlpha = fade;
      if (h.kind === 'catnip_bloom') {
        const p = 1 + Math.sin(time * 5 + i) * 0.06;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius * p, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(72, 230, 120, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#5ce073';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Mini glowing catnip leaf emblem at center
        ctx.fillStyle = '#5ce073';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, 8, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (h.kind === 'dust_devil') {
        ctx.translate(h.x, h.y);
        ctx.rotate(time * 7);
        ctx.strokeStyle = 'rgba(215, 165, 95, 0.85)';
        ctx.lineWidth = 3.2;
        for (let ring = 0; ring < 3; ring++) {
          ctx.beginPath();
          ctx.arc(0, 0, (h.radius * (ring + 1)) / 3, ring * 1.4, ring * 1.4 + 4.2);
          ctx.stroke();
        }
      } else if (h.kind === 'frost_patch') {
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(130, 220, 255, 0.34)';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawFieldDrops(
    ctx: CanvasRenderingContext2D,
    drops: RenderFieldDrop[],
    time: number
  ): void {
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      const bob = Math.sin(time * 6 + i) * 3.5;
      const pulse = 1 + Math.sin(time * 8 + i) * 0.1;

      ctx.save();
      ctx.translate(d.x, d.y + bob);

      // Pulsing TAP halo
      ctx.beginPath();
      ctx.arc(0, 0, 22 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = d.kind === 'laser' ? 'rgba(255, 65, 90, 0.22)' : 'rgba(255, 213, 79, 0.24)';
      ctx.fill();
      ctx.strokeStyle = d.kind === 'laser' ? '#ff4d6d' : '#ffd54f';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (d.kind === 'laser') {
        // Cartoon Laser Pointer!
        ctx.rotate(-0.55);
        ctx.fillStyle = '#dce4ee';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-11, -5, 20, 10, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff3b5c';
        ctx.beginPath();
        ctx.arc(10, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Fish Supply Crate!
        ctx.fillStyle = '#d98a3b';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-12, -11, 24, 22, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(-3, -11, 6, 22);
        ctx.fillRect(-12, -3, 24, 6);
        ctx.strokeRect(-3, -11, 6, 22);
      }

      ctx.restore();

      ctx.save();
      ctx.font = '700 10px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      const lbl = d.kind === 'laser' ? 'LASER!' : 'LOOT!';
      ctx.strokeText(lbl, d.x, d.y - 22 + bob);
      ctx.fillStyle = d.kind === 'laser' ? '#ff8fa3' : '#ffe88f';
      ctx.fillText(lbl, d.x, d.y - 22 + bob);
      ctx.restore();
    }
  }

  private drawLaserDot(ctx: CanvasRenderingContext2D, laser: RenderLaserDot, time: number): void {
    if (!laser.active) return;
    const pulse = 1 + Math.sin(time * 24) * 0.25;
    ctx.save();
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, 18 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 40, 75, 0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, 7 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#ff2a55';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  private drawRallyBeacon(ctx: CanvasRenderingContext2D, state: RenderSceneState): void {
    const rally = state.rally;
    if (!rally.active) return;

    const fade = Math.min(1, rally.timer / 1.0);
    const pulse = (state.time * 1.8) % 1;

    ctx.save();
    ctx.globalAlpha = fade;

    ctx.beginPath();
    ctx.arc(rally.x, rally.y, 20 + pulse * 40, 0, Math.PI * 2);
    ctx.strokeStyle = rally.hasShockbell
      ? `rgba(255, 180, 50, ${(1 - pulse) * 0.9})`
      : `rgba(255, 224, 92, ${(1 - pulse) * 0.8})`;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rally.x, rally.y, rally.hasShockbell ? 56 : 44, 0, Math.PI * 2);
    ctx.fillStyle = rally.hasShockbell ? 'rgba(255, 174, 52, 0.18)' : 'rgba(255, 214, 64, 0.14)';
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = rally.hasShockbell ? '#ffab40' : '#ffd54f';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.setLineDash([]);

    const bob = Math.sin(state.time * 8) * 2;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rally.x, rally.y + 4);
    ctx.lineTo(rally.x, rally.y - 26 + bob);
    ctx.stroke();

    ctx.strokeStyle = '#d99a4e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(rally.x, rally.y + 4);
    ctx.lineTo(rally.x, rally.y - 26 + bob);
    ctx.stroke();

    ctx.fillStyle = '#ff6b4a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rally.x, rally.y - 26 + bob);
    ctx.lineTo(rally.x + 20, rally.y - 20 + bob);
    ctx.lineTo(rally.x, rally.y - 13 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd740';
    ctx.beginPath();
    ctx.arc(rally.x, rally.y - 28 + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawRallyOnboardingHint(ctx: CanvasRenderingContext2D, state: RenderSceneState): void {
    const hint = state.rallyHint;
    if (!hint || hint.alpha <= 0.01) return;

    const pulse = (state.time * 1.45) % 1;
    const bob = Math.sin(state.time * 5.5) * 3.5;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, hint.alpha));

    // Expanding golden target ring
    ctx.beginPath();
    ctx.arc(hint.x, hint.y, 16 + pulse * 34, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 224, 92, ${(1 - pulse) * 0.92})`;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Inner pulsing ring
    ctx.beginPath();
    ctx.arc(hint.x, hint.y, 24 + Math.sin(state.time * 5) * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 214, 64, 0.22)';
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);

    // Center golden reticle dot
    ctx.fillStyle = '#ffd740';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hint.x, hint.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clean 1-line localized pill banner above the ring
    const labelY = hint.y - 38 + bob;
    ctx.font = '800 13px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(hint.text).width;
    const pw = tw + 22;
    const ph = 24;

    ctx.fillStyle = 'rgba(54, 30, 16, 0.86)';
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(hint.x - pw * 0.5, labelY - ph * 0.5, pw, ph, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff8dc';
    ctx.fillText(hint.text, hint.x, labelY + 0.5);

    ctx.restore();
  }

  private getOrBakeKeepCanvas(
    biome: BiomeStyle,
    commanderId: CommanderId,
    hasThorns: boolean
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const key = `${biome.theme}|${commanderId}|${hasThorns ? 1 : 0}`;
    if (this.keepCanvas && this.keepKey === key) return this.keepCanvas;

    const logicalSize = 112;
    const half = logicalSize / 2;
    const pxSize = logicalSize * 2;
    if (!this.keepCanvas) {
      this.keepCanvas = document.createElement('canvas');
      this.keepCanvas.width = pxSize;
      this.keepCanvas.height = pxSize;
    }
    const g = this.keepCanvas.getContext('2d');
    if (!g) return null;

    g.clearRect(0, 0, pxSize, pxSize);
    g.save();
    g.scale(2, 2);
    g.translate(half, half);

    // Elevated 3D tower cast shadow down-right!
    g.fillStyle = 'rgba(18, 22, 16, 0.34)';
    g.beginPath();
    g.ellipse(6, 11, 36, 31, 0, 0, Math.PI * 2);
    g.fill();

    // Optional Thorny Bastion spikes around the keep!
    if (hasThorns) {
      g.fillStyle = '#cfd8e3';
      g.strokeStyle = INK;
      g.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.save();
        g.translate(Math.cos(a) * 35, Math.sin(a) * 35 + 4);
        g.rotate(a);
        g.beginPath();
        g.moveTo(0, -4);
        g.lineTo(9, 0);
        g.lineTo(0, 4);
        g.closePath();
        g.fill();
        g.stroke();
        g.restore();
      }
    }

    // Biome-matched Keep masonry & parapet skins!
    const wallBase =
      biome.theme === 'desert'
        ? '#cf9c52'
        : biome.theme === 'frost'
          ? '#6f9ec2'
          : biome.theme === 'citadel'
            ? '#3c3245'
            : '#8b8378';
    const wallCrest =
      biome.theme === 'desert'
        ? '#ecc77f'
        : biome.theme === 'frost'
          ? '#c4e6fa'
          : biome.theme === 'citadel'
            ? '#594b66'
            : '#a8a095';
    const deckColor =
      commanderId === 'frostwhisker'
        ? '#5e88b5'
        : biome.theme === 'desert'
          ? '#c97e38'
          : biome.theme === 'frost'
            ? '#7fa4c2'
            : biome.theme === 'citadel'
              ? '#6e473b'
              : '#b97b42';

    g.fillStyle = wallBase;
    g.strokeStyle = INK;
    g.lineWidth = 3.2;
    g.beginPath();
    g.arc(0, 4, 34, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = wallCrest;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.arc(Math.cos(a) * 30, Math.sin(a) * 30 + 4, 6.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      if (biome.theme === 'citadel' && i % 2 === 0) {
        g.fillStyle = '#ff7b29';
        g.beginPath();
        g.arc(Math.cos(a) * 30, Math.sin(a) * 30 + 4, 2.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = wallCrest;
      }
    }

    g.fillStyle = deckColor;
    g.beginPath();
    g.arc(0, 2, 24, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Top-left sunny rim sheen & bottom-right wall shade on Keep masonry!
    g.strokeStyle = 'rgba(255, 250, 225, 0.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 4, 30, Math.PI * 1.05, Math.PI * 1.55);
    g.stroke();
    g.strokeStyle = 'rgba(18, 12, 8, 0.25)';
    g.beginPath();
    g.arc(0, 4, 30, Math.PI * 0.1, Math.PI * 0.6);
    g.stroke();

    // Cute stacked Yarn-Ball Ammo Basket on right parapet!
    g.fillStyle = '#ff7b36';
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(24, 10, 4.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffd54f';
    g.beginPath();
    g.arc(27, 4, 4.0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.strokeStyle = 'rgba(60, 32, 14, 0.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-19, -4);
    g.lineTo(19, -4);
    g.moveTo(-21, 4);
    g.lineTo(21, 4);
    g.moveTo(-17, 12);
    g.lineTo(17, 12);
    g.stroke();

    g.restore();
    this.keepKey = key;
    return this.keepCanvas;
  }

  private drawKeepFoundation(
    ctx: CanvasRenderingContext2D,
    biome: BiomeStyle,
    state: RenderSceneState
  ): void {
    const pop = 1 + state.hero.levelPop * 0.14;
    const hasPop = state.hero.levelPop > 0.005;
    if (hasPop) {
      ctx.save();
      ctx.scale(pop, pop);
    }

    const keepImg = this.getOrBakeKeepCanvas(biome, state.hero.commanderId, state.hero.hasThorns);
    if (keepImg) {
      ctx.drawImage(keepImg, -56, -56, 112, 112);
    }

    // Fluttering Orange Keep Pennant Flag on top-left battlement!
    const wave = Math.sin(state.time * 6.5) * 2.4;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, -10);
    ctx.lineTo(-26, -34);
    ctx.stroke();
    ctx.strokeStyle = '#d99a4e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ff6b35';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.quadraticCurveTo(-16, -35 + wave, -9, -29 + wave * 0.8);
    ctx.quadraticCurveTo(-17, -25 + wave * 0.5, -26, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const hpRatio = Math.max(0, Math.min(1, state.hero.hp / Math.max(1, state.hero.maxHp)));
    ctx.beginPath();
    ctx.arc(0, 4, 39, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2);
    ctx.strokeStyle = 'rgba(20, 14, 12, 0.38)';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 4, 39, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
    ctx.strokeStyle = hpRatio > 0.5 ? '#5be36b' : hpRatio > 0.25 ? '#ffc93c' : '#ff4d4d';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    if (hasPop) {
      ctx.restore();
    }
  }

  private drawBatchedShadows(ctx: CanvasRenderingContext2D, state: RenderSceneState): void {
    ctx.fillStyle = 'rgba(20, 28, 16, 0.36)';
    ctx.beginPath();
    ctx.moveTo(18, 13);
    ctx.ellipse(0, 13, 19, 8.5, 0, 0, Math.PI * 2);

    for (let i = 0; i < state.cats.length; i++) {
      const c = state.cats[i];
      const def = CAT_BY_ID[c.catId];
      const rx = 15 * (def ? def.scale : 1) * state.megaCatScale;
      ctx.moveTo(c.x + rx, c.y + 14);
      ctx.ellipse(c.x, c.y + 14, rx, rx * 0.46, 0, 0, Math.PI * 2);
    }

    for (let i = 0; i < state.dogs.length; i++) {
      const d = state.dogs[i];
      if (d.dead || d.burrowed) continue;
      const rx = d.radius * 0.98;
      ctx.moveTo(d.x + rx, d.y + d.radius * 0.74);
      ctx.ellipse(d.x, d.y + d.radius * 0.74, rx, rx * 0.44, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  private drawCommander(ctx: CanvasRenderingContext2D, hero: RenderHero, time: number): void {
    const def = COMMANDER_BY_ID[hero.commanderId];
    const breathe = Math.sin(time * 4.2) * 0.03;
    const recoil = hero.recoil;
    const sx = 1 + breathe + recoil * 0.14;
    const sy = 1 - breathe - recoil * 0.11;

    ctx.save();
    ctx.translate(hero.x, hero.y - 4);
    ctx.scale(sx, sy);

    drawCommanderSprite(ctx, def, {
      time,
      aimAngle: hero.aimAngle,
      recoil: hero.recoil,
      flash: hero.hitFlash > 0,
      catnip: hero.catnipActive,
    });

    ctx.restore();
  }

  private drawPawtector(
    ctx: CanvasRenderingContext2D,
    cat: RenderCat,
    time: number,
    catnipActive: boolean,
    megaScale = 1,
    useSpriteCache = false,
    perfTier: 0 | 1 | 2 = 0
  ): void {
    const def = CAT_BY_ID[cat.catId];
    if (!def) return;

    ctx.save();
    ctx.translate(cat.x, cat.y);

    if (!cat.alive) {
      this.drawKnockedOutCat(ctx, def, cat, time);
      ctx.restore();
      return;
    }

    const s = def.scale * (1 + cat.tier * 0.06) * megaScale;
    const hop = Math.abs(Math.sin(cat.walkPhase)) * 3.5;
    const tilt = Math.sin(cat.walkPhase) * 0.08;
    const lunge = cat.attackAnim > 0 ? Math.sin(cat.attackAnim * Math.PI) * 7 : 0;

    if ((cat.tier > 0 || cat.bellBuffed) && perfTier < 2) {
      ctx.beginPath();
      ctx.arc(0, 6, 17 * s, 0, Math.PI * 2);
      ctx.strokeStyle = cat.bellBuffed
        ? '#ffab40'
        : cat.tier >= 3
          ? '#ff5286'
          : cat.tier === 2
            ? '#ffd24d'
            : '#7ae8ff';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.72 + Math.sin(time * 7) * 0.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.translate(Math.cos(cat.facing) * lunge, -hop + Math.sin(cat.facing) * lunge * 0.6);
    ctx.rotate(tilt);

    const flipX = Math.cos(cat.facing) < -0.15 ? -1 : 1;
    ctx.scale(s * flipX, s);

    if (useSpriteCache) {
      const variant: 'n' | 'f' | 'c' = cat.hitFlash > 0 ? 'f' : catnipActive ? 'c' : 'n';
      const frame: 0 | 1 | 2 =
        variant === 'n' && cat.attackAnim > 0.18 ? 2 : Math.sin(cat.walkPhase) >= 0 ? 0 : 1;
      const sprite = this.getCatSprite(def, variant, frame);
      if (sprite) {
        ctx.drawImage(sprite.canvas, -sprite.ox, -sprite.oy, sprite.lw, sprite.lh);
      } else {
        drawProceduralCatSprite(ctx, def, {
          time,
          flash: cat.hitFlash > 0,
          catnip: catnipActive,
          attackAnim: cat.attackAnim,
          walkPhase: cat.walkPhase,
        });
      }
    } else {
      drawProceduralCatSprite(ctx, def, {
        time,
        flash: cat.hitFlash > 0,
        catnip: catnipActive,
        attackAnim: cat.attackAnim,
        walkPhase: cat.walkPhase,
      });
    }

    ctx.restore();

    // Cute Rumble-Heroes style Rally '!' comic emote bubble when rallying!
    if ((cat.rallyPop ?? 0) > 0.02 && perfTier < 2) {
      const rp = cat.rallyPop ?? 0;
      const popS = 0.75 + Math.sin(rp * Math.PI) * 0.45;
      ctx.save();
      ctx.translate(cat.x, cat.y - 34 * s - (1 - rp) * 6);
      ctx.scale(popS, popS);
      ctx.fillStyle = '#ffd54f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '800 13px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    }

    if (cat.hp < cat.maxHp || cat.tier > 0) {
      const barY = cat.y - 28 * def.scale;
      if (cat.hp < cat.maxHp) {
        const w = 24;
        const ratio = Math.max(0, cat.hp / Math.max(1, cat.maxHp));
        ctx.fillStyle = 'rgba(20, 14, 12, 0.7)';
        ctx.fillRect(cat.x - w / 2 - 1, barY - 1, w + 2, 5);
        ctx.fillStyle = '#5ef078';
        ctx.fillRect(cat.x - w / 2, barY, w * ratio, 3);
      }
      if (cat.tier > 0) {
        ctx.fillStyle = '#ffd740';
        ctx.font = 'bold 10px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        const stars = '★'.repeat(Math.min(3, cat.tier));
        if (perfTier < 2) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.strokeText(stars, cat.x, barY - 4);
        }
        ctx.fillText(stars, cat.x, barY - 4);
      }
    }
  }

  private drawKnockedOutCat(
    ctx: CanvasRenderingContext2D,
    def: CatDef,
    cat: RenderCat,
    time: number
  ): void {
    const s = def.scale * 0.92;
    ctx.save();
    ctx.scale(s, s);
    ctx.globalAlpha = 0.85;

    ctx.fillStyle = def.coatColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 3, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    const drawX = (ex: number, ey: number) => {
      ctx.beginPath();
      ctx.moveTo(ex - 3, ey - 2.5);
      ctx.lineTo(ex + 3, ey + 2.5);
      ctx.moveTo(ex + 3, ey - 2.5);
      ctx.lineTo(ex - 3, ey + 2.5);
      ctx.stroke();
    };
    drawX(-5.5, 1);
    drawX(5.5, 1);

    const zFloat = (time * 1.4) % 1;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.font = 'bold 10px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1 - zFloat;
    ctx.strokeText('Z', 12 + zFloat * 6, -6 - zFloat * 14);
    ctx.fillText('Z', 12 + zFloat * 6, -6 - zFloat * 14);
    ctx.restore();

    const progress = 1 - Math.max(0, cat.respawnTimer / Math.max(0.1, cat.respawnTotal));
    ctx.beginPath();
    ctx.arc(0, 3, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 3, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 3.2;
    ctx.stroke();
  }

  private drawDog(
    ctx: CanvasRenderingContext2D,
    dog: RenderDog,
    time: number,
    biomeTheme: BiomeStyle['theme'] = 'meadow',
    useSpriteCache = false,
    perfTier: 0 | 1 | 2 = 0
  ): void {
    const def = DOG_DEFS[dog.kind];
    const r = dog.radius;

    // Burrowed Shiba Dirt Mound!
    if (dog.burrowed) {
      const rumble = Math.sin(time * 22) * 2;
      ctx.save();
      ctx.translate(dog.x + rumble, dog.y + 4);
      ctx.fillStyle = '#7a5230';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 10, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a67549';
      ctx.beginPath();
      ctx.arc(-6, 1, 5, 0, Math.PI * 2);
      ctx.arc(5, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    const hop = Math.abs(Math.sin(dog.walkPhase)) * (def.isBoss ? 2.5 : 3.2);
    const tilt = Math.sin(dog.walkPhase) * 0.08;
    const lunge = dog.attackAnim > 0 ? Math.sin(dog.attackAnim * Math.PI) * 6 : 0;
    const flipX = Math.cos(dog.facing) < -0.15 ? -1 : 1;
    const squashX = 1 + dog.hitSquash * 0.22;
    const squashY = 1 - dog.hitSquash * 0.18;

    // Golden Haste aura (Drummer buff) or Treasure Sparkle halo
    if ((dog.hasteTimer > 0 && perfTier < 2) || def.isTreasure) {
      ctx.beginPath();
      ctx.arc(dog.x, dog.y + 4, r + 6, 0, Math.PI * 2);
      ctx.fillStyle = def.isTreasure ? 'rgba(255, 224, 92, 0.3)' : 'rgba(255, 196, 54, 0.22)';
      ctx.fill();
      if (perfTier < 2 || def.isTreasure) {
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Chill aura under slowed dogs (tier 0/1; tier 2 already shows chilled blue sprite!)
    if (dog.slowTimer > 0 && perfTier < 2) {
      ctx.beginPath();
      ctx.arc(dog.x, dog.y + 4, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(122, 232, 255, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#7ae8ff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    if (dog.focused) {
      ctx.save();
      ctx.translate(dog.x, dog.y + 4);
      ctx.rotate(time * 2.5);
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(
      dog.x + Math.cos(dog.facing) * lunge,
      dog.y - hop + Math.sin(dog.facing) * lunge * 0.5
    );
    ctx.rotate(tilt);
    ctx.scale(flipX * squashX, squashY);

    if (useSpriteCache && !def.isBoss) {
      const variant: 'n' | 'f' | 'c' =
        dog.hitFlash > 0 ? 'f' : dog.slowTimer > 0 ? 'c' : 'n';
      const frame: 0 | 1 | 2 =
        variant === 'n' && dog.attackAnim > 0.15 ? 2 : Math.sin(dog.walkPhase) >= 0 ? 0 : 1;
      const sprite = this.getDogSprite(dog.kind, r, biomeTheme, variant, frame);
      if (sprite) {
        ctx.drawImage(sprite.canvas, -sprite.ox, -sprite.oy, sprite.lw, sprite.lh);
      } else {
        drawProceduralDogSprite(ctx, dog.kind, r, {
          time,
          flash: dog.hitFlash > 0,
          chilled: dog.slowTimer > 0 && dog.hitFlash <= 0,
          attackAnim: dog.attackAnim,
          walkPhase: dog.walkPhase,
          biomeTheme,
        });
      }
    } else {
      drawProceduralDogSprite(ctx, dog.kind, r, {
        time,
        flash: dog.hitFlash > 0,
        chilled: dog.slowTimer > 0 && dog.hitFlash <= 0,
        attackAnim: dog.attackAnim,
        walkPhase: dog.walkPhase,
        biomeTheme,
      });
    }

    ctx.restore();

    if (dog.hp < dog.maxHp || def.isBoss || def.isTreasure) {
      const w = def.isBoss ? 58 : def.isTreasure ? 38 : 26;
      const h = def.isBoss ? 6 : 4;
      const barY = dog.y - r * 1.25 - 6;
      const ratio = Math.max(0, dog.hp / Math.max(1, dog.maxHp));
      ctx.fillStyle = 'rgba(20, 12, 12, 0.78)';
      ctx.fillRect(dog.x - w / 2 - 1, barY - 1, w + 2, h + 2);
      ctx.fillStyle = def.isTreasure ? '#ffd54f' : def.isBoss ? '#ff9f1c' : '#ff595e';
      ctx.fillRect(dog.x - w / 2, barY, w * ratio, h);
    }
  }

  private drawProjectiles(
    ctx: CanvasRenderingContext2D,
    projectiles: RenderProjectile[],
    perfTier: 0 | 1 | 2
  ): void {
    if (projectiles.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      const angle = Math.atan2(p.vy, p.vx);

      // Smooth tapered cartoon motion trail (skipped at perfTier 2 for max throughput)
      if (perfTier < 2) {
        const spdSq = p.vx * p.vx + p.vy * p.vy;
        if (spdSq > 3600) {
          const spd = Math.sqrt(spdSq);
          const trailLen = Math.min(26, spd * 0.068);
          const tx = p.x - (p.vx / spd) * trailLen;
          const ty = p.y - (p.vy / spd) * trailLen;
          ctx.strokeStyle =
            p.kind === 'frost'
              ? 'rgba(130, 238, 255, 0.55)'
              : p.kind === 'mortar'
                ? 'rgba(255, 165, 60, 0.5)'
                : p.kind === 'bone'
                  ? 'rgba(255, 245, 220, 0.35)'
                  : p.kind === 'barrage'
                    ? 'rgba(255, 213, 79, 0.6)'
                    : 'rgba(255, 248, 225, 0.45)';
          ctx.lineWidth = Math.max(2.5, p.radius * 0.85);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.kind === 'arrow') {
        ctx.rotate(angle);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.strokeStyle = '#e0a96d';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#e8eef5';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(4, -3.8);
        ctx.lineTo(4, 3.8);
        ctx.closePath();
        ctx.fill();
        if (perfTier < 2) ctx.stroke();
      } else if (p.kind === 'frost') {
        ctx.rotate(angle);
        ctx.fillStyle = '#9cf0ff';
        ctx.strokeStyle = '#1b5d99';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(0, -5);
        ctx.lineTo(-9, 0);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
        if (perfTier < 2) ctx.stroke();
      } else if (p.kind === 'mortar') {
        ctx.rotate(p.spin);
        ctx.fillStyle = '#383d47';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff952b';
        ctx.beginPath();
        ctx.arc(p.radius * 0.65, -p.radius * 0.65, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'bone') {
        // Spinning enemy Dog Bone!
        ctx.rotate(p.spin);
        ctx.fillStyle = '#fff9eb';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-7, -2.5, 14, 5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-7, -2.5, 2.8, 0, Math.PI * 2);
        ctx.arc(-7, 2.5, 2.8, 0, Math.PI * 2);
        ctx.arc(7, -2.5, 2.8, 0, Math.PI * 2);
        ctx.arc(7, 2.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
        if (perfTier < 2) ctx.stroke();
      } else {
        ctx.rotate(p.spin);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (perfTier < 2) {
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.65, 0.2, 2.2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawLightnings(ctx: CanvasRenderingContext2D, lightnings: RenderLightning[]): void {
    if (lightnings.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < lightnings.length; i++) {
      const l = lightnings[i];
      if (l.points.length < 2) continue;
      ctx.globalAlpha = Math.max(0, l.life / l.maxLife);

      ctx.strokeStyle = '#38d9ff';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(l.points[0].x, l.points[0].y);
      for (let j = 1; j < l.points.length; j++) {
        ctx.lineTo(l.points[j].x, l.points[j].y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: RenderParticle[],
    perfTier: 0 | 1 | 2
  ): void {
    if (particles.length === 0) return;
    ctx.save();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const t = 1 - p.life / Math.max(0.001, p.maxLife);
      ctx.globalAlpha = Math.max(0, (p.kind === 'dust' ? 0.55 : 1) * (1 - t));
      if (p.kind === 'ring') {
        const r = p.size + (p.maxRadius ?? 50) * t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, 4.5 * (1 - t));
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'slash') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle ?? 0);
        const sweepR = p.size * (0.85 + t * 0.25);
        const thick = Math.max(2, 7.5 * (1 - t));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, sweepR, -0.95, 0.95);
        ctx.arc(-thick * 0.7, 0, Math.max(2, sweepR - thick), 0.85, -0.85, true);
        ctx.closePath();
        ctx.fill();
        if (perfTier < 2) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      } else if (p.kind === 'star') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.angle ?? 0) + t * 0.8);
        const outer = p.size * (0.75 + Math.sin(t * Math.PI) * 0.55);
        const inner = outer * 0.34;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const rad = k % 2 === 0 ? outer : inner;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        if (perfTier < 2) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(
          p.x,
          p.y,
          Math.max(1, p.size * (p.kind === 'dust' ? 1 + t * 0.6 : 1 - t * 0.5)),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawLoots(ctx: CanvasRenderingContext2D, loots: RenderLoot[], time: number): void {
    if (loots.length === 0) return;
    ctx.save();
    for (let i = 0; i < loots.length; i++) {
      const l = loots[i];
      const t = 1 - l.life / Math.max(0.01, l.maxLife);
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.globalAlpha = t > 0.82 ? (1 - t) / 0.18 : 1;
      const pulse = 1 + Math.sin(time * 14 + i) * 0.1;
      ctx.scale(pulse, pulse);

      if (l.kind === 'fish') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.stroke();
        ctx.strokeStyle = '#f5f0dc';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#f5f0dc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(2, -4);
        ctx.lineTo(2, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (l.kind === 'tag') {
        ctx.fillStyle = '#ff8b5c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-7, -4.5, 14, 9, 4);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffd54f';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-7, -5, 14, 10, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#29b6f6';
        ctx.fillRect(-5.5, 0, 11, 3.5);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawFloatTexts(
    ctx: CanvasRenderingContext2D,
    texts: RenderFloatText[],
    perfTier: 0 | 1 | 2
  ): void {
    if (texts.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = INK;
    let lastFont = '';
    for (let i = 0; i < texts.length; i++) {
      const f = texts[i];
      const t = 1 - f.life / Math.max(0.01, f.maxLife);
      ctx.globalAlpha = t > 0.65 ? (1 - t) / 0.35 : 1;
      const pop =
        t < 0.16
          ? 0.85 + Math.sin((t / 0.16) * Math.PI * 0.5) * 0.52
          : Math.max(1, 1.37 - (t - 0.16) * 1.4);
      const font = getFloatFont(13 * f.scale * pop);
      if (font !== lastFont) {
        ctx.font = font;
        lastFont = font;
      }
      if (perfTier >= 2) {
        ctx.fillStyle = INK;
        ctx.fillText(f.text, f.x + 1.2, f.y + 1.4);
      } else {
        ctx.strokeText(f.text, f.x, f.y);
      }
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  private drawBorderTrees(
    ctx: CanvasRenderingContext2D,
    biome: BiomeStyle,
    time: number
  ): void {
    const sway = Math.sin(time * 1.5) * 2.2;
    for (let i = 0; i < this.borderTrees.length; i++) {
      const tr = this.borderTrees[i];
      const s = tr.scale;
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.scale(s, s);

      ctx.fillStyle = 'rgba(15, 25, 14, 0.26)';
      ctx.beginPath();
      ctx.ellipse(2, 16, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      if (biome.theme === 'desert') {
        // Chunky cartoon Saguaro Cactus!
        ctx.fillStyle = biome.treeA;
        ctx.beginPath();
        ctx.roundRect(-7, -24, 14, 40, 7);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(-18, -14, 12, 8, 4);
        ctx.roundRect(-18, -22, 8, 14, 4);
        ctx.roundRect(6, -10, 12, 8, 4);
        ctx.roundRect(10, -18, 8, 14, 4);
        ctx.fill();
        ctx.stroke();
      } else if (biome.theme === 'frost') {
        // Snow-capped Evergreen Pine!
        ctx.fillStyle = '#5e4332';
        ctx.fillRect(-4, 4, 8, 12);
        ctx.strokeRect(-4, 4, 8, 12);
        ctx.fillStyle = biome.treeA;
        ctx.beginPath();
        ctx.moveTo(sway, -30);
        ctx.lineTo(-19, 6);
        ctx.lineTo(19, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Snow cap
        ctx.fillStyle = biome.treeB;
        ctx.beginPath();
        ctx.moveTo(sway, -30);
        ctx.lineTo(-10, -10);
        ctx.lineTo(0, -14);
        ctx.lineTo(10, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (biome.theme === 'citadel') {
        // Iron Brazier Pillar with flickering ember flame!
        ctx.fillStyle = biome.treeA;
        ctx.beginPath();
        ctx.roundRect(-11, -10, 22, 26, 4);
        ctx.fill();
        ctx.stroke();
        const flick = 1 + Math.sin(time * 9 + i) * 0.16;
        ctx.fillStyle = biome.treeB;
        ctx.beginPath();
        ctx.arc(0, -13, 10 * flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe082';
        ctx.beginPath();
        ctx.arc(0, -13, 5 * flick, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sunlit Meowdowlands leafy oak
        ctx.fillStyle = '#7a4f2d';
        ctx.fillRect(-5, 0, 10, 16);
        ctx.strokeRect(-5, 0, 10, 16);

        ctx.fillStyle = biome.treeA;
        ctx.beginPath();
        ctx.arc(-8 + sway * 0.5, -6, 16, 0, Math.PI * 2);
        ctx.arc(9 + sway * 0.5, -5, 15, 0, Math.PI * 2);
        ctx.arc(sway, -15, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = biome.treeB;
        ctx.beginPath();
        ctx.arc(-3 + sway, -15, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }
}

export function drawCommanderSprite(
  ctx: CanvasRenderingContext2D,
  def: CommanderDef,
  opts: { time: number; aimAngle: number; recoil: number; flash?: boolean; catnip?: boolean }
): void {
  const { time, aimAngle, recoil, flash = false, catnip = false } = opts;

  if (def.weaponKind === 'bow') {
    ctx.save();
    ctx.translate(12, -10);
    ctx.rotate(0.4);
    ctx.fillStyle = '#73441f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.fillRect(-4, -10, 8, 18);
    ctx.strokeRect(-4, -10, 8, 18);
    ctx.fillStyle = '#d9e368';
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-7, -16);
    ctx.lineTo(0, -13);
    ctx.lineTo(4, -17);
    ctx.lineTo(5, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Wagging tail
  const tailWag = Math.sin(time * 6.5) * 4;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.quadraticCurveTo(-24, 6 + tailWag, -22, -4 + tailWag);
  ctx.stroke();
  ctx.strokeStyle = def.coatColor;
  ctx.lineWidth = 3.6;
  ctx.stroke();

  // Tunic body + Rumble Heroes flowing scarf & 2-tone shading
  const scarfWave = Math.sin(time * 7.5) * 3;
  ctx.fillStyle = def.weaponKind === 'frost' ? '#49b6ff' : def.weaponKind === 'mortar' ? '#d9483b' : '#e0532c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.quadraticCurveTo(-24, 5 + scarfWave, -26, 13 + scarfWave * 0.7);
  ctx.lineTo(-16, 14 + scarfWave * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : def.tunicColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 6, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cozy knitted neck scarf band
  ctx.fillStyle = def.weaponKind === 'frost' ? '#49b6ff' : def.weaponKind === 'mortar' ? '#8c4b27' : '#e0532c';
  ctx.beginPath();
  ctx.roundRect(-14, 1, 28, 6.5, 3);
  ctx.fill();
  ctx.stroke();

  // Head + 2-tone cel highlight & underside shadow
  ctx.fillStyle = flash ? '#ffffff' : def.coatColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -6, 18, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.fillStyle = 'rgba(255, 255, 240, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-5.5, -13, 8, 4.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 18, 14, 0.14)';
    ctx.beginPath();
    ctx.ellipse(3, 4, 13, 4.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  const earPath = (side: number) => {
    ctx.fillStyle = def.coatColor;
    ctx.beginPath();
    ctx.moveTo(side * 12, -16);
    ctx.lineTo(side * 21, -22);
    ctx.lineTo(side * 18, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f29cb0';
    ctx.beginPath();
    ctx.moveTo(side * 14, -15);
    ctx.lineTo(side * 19, -19);
    ctx.lineTo(side * 17, -11);
    ctx.closePath();
    ctx.fill();
  };
  earPath(-1);
  earPath(1);

  // Commander headgear
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  if (def.weaponKind === 'frost') {
    // Pointy Glacier Wizard Hat
    ctx.fillStyle = def.helmetColor;
    ctx.beginPath();
    ctx.moveTo(-18, -13);
    ctx.lineTo(0, -35);
    ctx.lineTo(18, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7ae8ff';
    ctx.beginPath();
    ctx.arc(0, -21, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.weaponKind === 'mortar') {
    // Pirate Captain Tricorn / Helm
    ctx.fillStyle = def.helmetColor;
    ctx.beginPath();
    ctx.ellipse(0, -16, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.trimColor;
    ctx.beginPath();
    ctx.arc(0, -17, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Smoky's dented tin-pot helmet with cute painted orange paw print!
    ctx.fillStyle = def.helmetColor;
    ctx.beginPath();
    ctx.arc(0, -11, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-6, -18, 5, 2.4, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7b36';
    ctx.beginPath();
    ctx.arc(0, -17.5, 3.2, 0, Math.PI * 2);
    ctx.arc(-3.5, -21.2, 1.3, 0, Math.PI * 2);
    ctx.arc(0, -22.2, 1.3, 0, Math.PI * 2);
    ctx.arc(3.5, -21.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute rosy chibi cheeks on Commander
  ctx.fillStyle = 'rgba(255, 130, 155, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-11.5, -0.5, 3.4, 2.0, 0, 0, Math.PI * 2);
  ctx.ellipse(11.5, -0.5, 3.4, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling eyes
  const lookX = Math.cos(aimAngle) * 2.2;
  const lookY = Math.sin(aimAngle) * 1.4;
  ctx.fillStyle = catnip ? '#143d22' : INK;
  ctx.beginPath();
  ctx.arc(-7.2 + lookX, lookY - 4, 4.3, 0, Math.PI * 2);
  ctx.arc(7.2 + lookX, lookY - 4, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = catnip ? '#8cff9b' : '#ffffff';
  ctx.beginPath();
  ctx.arc(-8.4 + lookX, lookY - 5.2, 1.8, 0, Math.PI * 2);
  ctx.arc(6.0 + lookX, lookY - 5.2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle + whiskers
  ctx.fillStyle = def.bellyColor;
  ctx.beginPath();
  ctx.ellipse(-3, 0.5, 3.8, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(3, 0.5, 3.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8da1';
  ctx.beginPath();
  ctx.moveTo(0, -1.5);
  ctx.lineTo(-2.6, 1);
  ctx.lineTo(2.6, 1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(-14, -1);
  ctx.moveTo(-7, 2);
  ctx.lineTo(-14, 3);
  ctx.moveTo(7, 0);
  ctx.lineTo(14, -1);
  ctx.moveTo(7, 2);
  ctx.lineTo(14, 3);
  ctx.stroke();

  // Chunky Rumble-Heroes oversized aimed weapon!
  ctx.save();
  ctx.rotate(aimAngle);
  if (def.weaponKind === 'bow') {
    ctx.translate(21 - recoil * 4, 0);
    // Thick oversized wooden recurve bow
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-6, 0, 17.5, -1.18, 1.18);
    ctx.stroke();
    ctx.strokeStyle = '#c97e32';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = '#f5eedc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1, -16);
    ctx.lineTo(-8 - recoil * 5, 0);
    ctx.lineTo(1, 16);
    ctx.stroke();
    // Big notched arrow with bright orange yarn ball tip!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-8 - recoil * 5, 0);
    ctx.lineTo(14 - recoil * 2, 0);
    ctx.stroke();
    ctx.strokeStyle = '#e0a96d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ff6b2b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(15 - recoil * 2, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Gripping paw
    ctx.fillStyle = def.coatColor;
    ctx.beginPath();
    ctx.arc(9, 1, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (def.weaponKind === 'frost') {
    ctx.translate(20 - recoil * 3, 0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(13, 0);
    ctx.stroke();
    ctx.strokeStyle = '#75cfff';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    // Oversized glowing ice crystal diamond head!
    ctx.fillStyle = '#aef6ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(14, -8.5);
    ctx.lineTo(7, 0);
    ctx.lineTo(14, 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(15, -2.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Huge Brass-Rimmed Siege Mortar Barrel!
    ctx.translate(15 - recoil * 6, 0);
    ctx.fillStyle = '#434c59';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-6, -9.5, 24, 19, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2b73b';
    ctx.fillRect(13, -11, 5.5, 22);
    ctx.strokeRect(13, -11, 5.5, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-3, -6.5, 14, 3.5);
  }
  ctx.restore();
}

export function drawProceduralCatSprite(
  ctx: CanvasRenderingContext2D,
  def: CatDef,
  opts: { time: number; flash?: boolean; catnip?: boolean; attackAnim?: number; walkPhase?: number }
): void {
  const { time, flash = false, catnip = false, attackAnim = 0, walkPhase = 0 } = opts;

  // Flowing mini hero cape on Rare+ Pawtectors (Rumble Heroes silhouette pop!)
  if (def.rarity !== 'common') {
    const capeWave = Math.sin(time * 8 + walkPhase) * 3;
    ctx.fillStyle = def.accentColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.quadraticCurveTo(-20, 7 + capeWave, -19, 16 + capeWave * 0.6);
    ctx.lineTo(-5, 13 + capeWave * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const wag = Math.sin(time * 8) * 3.5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 7);
  ctx.quadraticCurveTo(-20, 4 + wag, -18, -5 + wag);
  ctx.stroke();
  ctx.strokeStyle = flash ? '#ffffff' : def.coatColor;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Animated alternating stubby chibi feet!
  const stepL = Math.max(0, Math.sin(walkPhase)) * 4.2;
  const stepR = Math.max(0, -Math.sin(walkPhase)) * 4.2;
  ctx.fillStyle = flash ? '#ffffff' : def.bellyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(-6.2, 14.5 - stepL, 4.6, 3.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(6.2, 14.5 - stepR, 4.6, 3.2, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Plump chibi torso + underside shade crescent
  ctx.fillStyle = flash ? '#ffffff' : def.armorColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 6.5, 13.5, 10.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.fillStyle = 'rgba(20, 12, 10, 0.18)';
    ctx.beginPath();
    ctx.ellipse(1.5, 11.5, 10.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = def.accentColor;
  ctx.fillRect(-10, 4.5, 20, 4.0);

  // Cute off-hand round paw bobbing playfully on left side
  ctx.fillStyle = flash ? '#ffffff' : def.coatColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-12.5, 6.5 + Math.sin(walkPhase) * 1.8, 3.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : def.coatColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -5, 14.5, 12.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 2.5D top-left sunny highlight crescent + cool underside chin shade on cat head
  if (!flash) {
    ctx.fillStyle = 'rgba(255, 255, 240, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-4.5, -10.5, 6.8, 3.6, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(24, 14, 12, 0.12)';
    ctx.beginPath();
    ctx.ellipse(2, 3.5, 10.5, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const ear = (side: number) => {
    ctx.fillStyle = flash ? '#ffffff' : def.coatColor;
    ctx.beginPath();
    ctx.moveTo(side * 6, -14);
    ctx.lineTo(side * 14, -22);
    ctx.lineTo(side * 13, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5a3b8';
    ctx.beginPath();
    ctx.moveTo(side * 8, -14);
    ctx.lineTo(side * 12.5, -18.5);
    ctx.lineTo(side * 11.8, -10.5);
    ctx.closePath();
    ctx.fill();
  };
  ear(-1);
  ear(1);

  drawCatHat(ctx, def);

  ctx.fillStyle = def.bellyColor;
  ctx.beginPath();
  ctx.ellipse(0, -0.5, 6.2, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy chibi cheeks!
  ctx.fillStyle = 'rgba(255, 124, 152, 0.52)';
  ctx.beginPath();
  ctx.ellipse(-9.5, -2.0, 3.0, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(9.5, -2.0, 3.0, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (attackAnim > 0.38) {
    // Fierce determined battle eyes (> <) during attack lunge!
    ctx.strokeStyle = catnip ? '#144022' : INK;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, -7.5);
    ctx.lineTo(-3.2, -5.2);
    ctx.lineTo(-7.5, -3.2);
    ctx.moveTo(7.5, -7.5);
    ctx.lineTo(3.2, -5.2);
    ctx.lineTo(7.5, -3.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = catnip ? '#144022' : INK;
    ctx.beginPath();
    ctx.arc(-5.4, -5.5, 3.5, 0, Math.PI * 2);
    ctx.arc(5.4, -5.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = catnip ? '#8cff9b' : '#ffffff';
    ctx.beginPath();
    ctx.arc(-6.4, -6.6, 1.45, 0, Math.PI * 2);
    ctx.arc(4.4, -6.6, 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ff859d';
  ctx.beginPath();
  ctx.moveTo(0, -2.5);
  ctx.lineTo(-2.2, -0.4);
  ctx.lineTo(2.2, -0.4);
  ctx.closePath();
  ctx.fill();

  // HUGE Rumble-Heroes oversized iconic weapon breaking the silhouette!
  const swing = attackAnim > 0 ? Math.sin(attackAnim * Math.PI) * 1.6 : 0;
  ctx.save();
  ctx.translate(14.5, 4);
  ctx.rotate(-0.48 + swing);
  if (def.role === 'ranged') {
    // Tall gnarled staff + HUGE glowing yarn/crystal orb head!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-1, 11);
    ctx.lineTo(3, -19);
    ctx.stroke();
    ctx.strokeStyle = '#c47e37';
    ctx.lineWidth = 3.0;
    ctx.stroke();
    // Brass orb cradle prongs
    ctx.fillStyle = '#f2b73b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-3.5, -19, 13, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Huge glowing orb tip
    ctx.fillStyle = def.projectileColor || def.accentColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(3, -24.5, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.arc(0.2, -27.5, 3.0, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.trait === 'knockback' || def.trait === 'heavy') {
    // Giant Rumble-Heroes War Hammer!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(1, -21);
    ctx.stroke();
    ctx.strokeStyle = '#b36b32';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.fillStyle = '#8d9cb0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-10.5, -31, 23, 13.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2b73b';
    ctx.fillRect(-10.5, -26, 23, 3.6);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(-8, -29, 17, 3);
  } else {
    // Giant chunky cartoon broadsword / golden cleave greatsword!
    const isBig = def.trait === 'juggernaut' || def.trait === 'cleave';
    const bladeH = isBig ? 34 : 28;
    const bladeW = isBig ? 12.5 : 10;
    // Pommel + grip
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(1, 9);
    ctx.lineTo(1, 0);
    ctx.stroke();
    ctx.strokeStyle = '#8c4b27';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Chunky beveled blade
    ctx.fillStyle = isBig ? '#ffd54f' : '#e6eef8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-bladeW * 0.42, 0);
    ctx.lineTo(-bladeW * 0.35, -bladeH * 0.78);
    ctx.lineTo(bladeW * 0.12, -bladeH);
    ctx.lineTo(bladeW * 0.62, -bladeH * 0.74);
    ctx.lineTo(bladeW * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright metallic center glint stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-bladeW * 0.12, -2);
    ctx.lineTo(-bladeW * 0.08, -bladeH * 0.76);
    ctx.lineTo(bladeW * 0.14, -bladeH * 0.88);
    ctx.lineTo(bladeW * 0.14, -2);
    ctx.closePath();
    ctx.fill();
    // Wide chunky crossguard
    ctx.fillStyle = isBig ? '#ff6b35' : def.accentColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-7.5, -2.5, 17, 5.2, 2.2);
    ctx.fill();
    ctx.stroke();
  }
  // Cute round weapon-gripping paw!
  ctx.fillStyle = flash ? '#ffffff' : def.coatColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(1, 3.2, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCatHat(ctx: CanvasRenderingContext2D, def: CatDef): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  switch (def.hatStyle) {
    case 'bandana':
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.roundRect(-13, -13, 26, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();
      break;
    case 'hood':
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, -10, 14, Math.PI * 1.05, -0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'viking':
    case 'knight':
    case 'paladin':
      ctx.fillStyle = def.hatStyle === 'paladin' ? '#f2b73b' : def.accentColor;
      ctx.beginPath();
      ctx.arc(0, -10, 13.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(-2.4, -23.5, 4.8, 13.5);
      ctx.strokeRect(-2.4, -23.5, 4.8, 13.5);
      break;
    case 'horned':
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, -10, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.moveTo(-10, -17);
      ctx.lineTo(-17, -25);
      ctx.lineTo(-6, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, -17);
      ctx.lineTo(17, -25);
      ctx.lineTo(6, -21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'beret':
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.ellipse(-2, -16, 13, 5.5, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'ninja':
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(-14, -12.5, 28, 4.5);
      ctx.strokeRect(-14, -12.5, 28, 4.5);
      ctx.fillStyle = '#cfd8e3';
      ctx.fillRect(-5, -13, 10, 5.5);
      ctx.strokeRect(-5, -13, 10, 5.5);
      break;
    case 'wizard':
      ctx.fillStyle = def.armorColor;
      ctx.beginPath();
      ctx.moveTo(-14, -13);
      ctx.lineTo(0, -29);
      ctx.lineTo(14, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, -20, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'crown':
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(-11, -13);
      ctx.lineTo(-11, -24);
      ctx.lineTo(-4, -18);
      ctx.lineTo(0, -26);
      ctx.lineTo(4, -18);
      ctx.lineTo(11, -24);
      ctx.lineTo(11, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, -16.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'ears':
    default:
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(-5, -16);
      ctx.lineTo(0, -22);
      ctx.lineTo(5, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
  }
}

const portraitCache = new Map<string, string>();

export function getCatPortraitDataUrl(catId: string): string {
  const cached = portraitCache.get(catId);
  if (cached) return cached;
  const def = CAT_BY_ID[catId];
  if (!def || typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  ctx.translate(45, 60);
  ctx.scale(1.42, 1.42);
  drawProceduralCatSprite(ctx, def, { time: 0.4 });
  ctx.restore();

  const url = canvas.toDataURL('image/png');
  canvas.width = 1;
  canvas.height = 1;
  portraitCache.set(catId, url);
  return url;
}

export function getCommanderPortraitDataUrl(commanderId: CommanderId): string {
  return `./portraits/cmd_${commanderId}.webp`;
}

export function drawProceduralDogSprite(
  ctx: CanvasRenderingContext2D,
  kind: DogKind,
  r: number,
  opts: {
    time: number;
    flash?: boolean;
    chilled?: boolean;
    attackAnim?: number;
    walkPhase?: number;
    biomeTheme?: 'meadow' | 'desert' | 'frost' | 'citadel';
  }
): void {
  const {
    time,
    flash = false,
    chilled = false,
    attackAnim = 0,
    walkPhase = 0,
    biomeTheme = 'meadow',
  } = opts;
  const def = DOG_DEFS[kind];
  const lineW = def.isBoss ? 3.2 : 2.3;

  // Biome-matched armor & helmet accents on higher World Tiers (Desert Brass, Frost Steel, Citadel Obsidian)!
  let themedArmor = def.armorColor;
  let themedAccent = def.accentColor;
  if (!def.isBoss && !def.isMedic && !def.isTreasure && !def.isSapper) {
    if (biomeTheme === 'desert') {
      if (kind === 'grunt') {
        themedArmor = '#c76822';
        themedAccent = '#dba63b';
      } else if (kind === 'raider' || kind === 'shield') {
        themedArmor = '#9e4724';
        themedAccent = '#e8b948';
      }
    } else if (biomeTheme === 'frost') {
      if (kind === 'grunt') {
        themedArmor = '#3d6ea8';
        themedAccent = '#9fdcf7';
      } else if (kind === 'raider' || kind === 'shield') {
        themedArmor = '#2c4f82';
        themedAccent = '#83c9f4';
      }
    } else if (biomeTheme === 'citadel') {
      if (kind === 'grunt') {
        themedArmor = '#3d2438';
        themedAccent = '#d9483b';
      } else if (kind === 'raider' || kind === 'shield') {
        themedArmor = '#261e2e';
        themedAccent = '#ff5e3a';
      }
    }
  }

  const bodyFill = flash ? '#ffffff' : chilled ? '#68a6d9' : themedArmor;
  const coatFill = flash ? '#ffffff' : chilled ? '#a8e1ff' : def.coatColor;
  const muzzleFill = flash ? '#ffffff' : chilled ? '#d6f2ff' : def.muzzleColor;

  // 1) Animated wagging cartoon dog tail peeking behind body!
  const wag = Math.sin(time * (kind === 'chihuahua' || kind === 'dasher' ? 18 : 11)) * 0.35;
  ctx.save();
  ctx.translate(-r * 0.72, r * 0.34);
  ctx.rotate(-0.45 + wag);
  ctx.strokeStyle = INK;
  ctx.lineWidth = def.isBoss ? 3 : 2.2;
  if (kind === 'poodle' || kind === 'boss_poodle') {
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.14, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'burrower' || kind === 'treasure') {
    // Curled Shiba / Husky cinnamon-roll tail!
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.24, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = muzzleFill;
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.24, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.08, r * 0.32, r * 0.15, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Fluttering Dasher speed scarf behind body!
  if (kind === 'dasher') {
    const flap = Math.sin(time * 16) * 2.6;
    ctx.fillStyle = '#e5383b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.02);
    ctx.quadraticCurveTo(-r * 1.12, -r * 0.12 + flap, -r * 1.42, r * 0.14 + flap);
    ctx.lineTo(-r * 1.24, r * 0.36 + flap * 0.7);
    ctx.quadraticCurveTo(-r * 0.9, r * 0.15, -r * 0.4, r * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 2) Animated alternating stubby chibi dog feet (dark war-boots on armored breeds)!
  const stepL = Math.max(0, Math.sin(walkPhase)) * (r * 0.22);
  const stepR = Math.max(0, -Math.sin(walkPhase)) * (r * 0.22);
  const hasBoots =
    kind === 'grunt' ||
    kind === 'raider' ||
    kind === 'shield' ||
    kind === 'boss_barkus' ||
    kind === 'boss_rex';
  ctx.fillStyle = flash ? '#ffffff' : chilled ? '#8bc8eb' : hasBoots ? '#3d332c' : muzzleFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = def.isBoss ? 2.8 : 2.2;
  ctx.beginPath();
  ctx.ellipse(-r * 0.38, r * 0.88 - stepL, r * 0.28, r * 0.2, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(r * 0.38, r * 0.88 - stepR, r * 0.28, r * 0.2, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3) Billowing Boss Capes!
  if (def.isBoss) {
    const capeWave = Math.sin(time * 7) * 2.5;
    ctx.fillStyle = kind === 'boss_poodle' ? '#6a24a8' : kind === 'boss_rex' ? '#a61420' : '#c92a2a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.22);
    ctx.quadraticCurveTo(-r * 1.15, r * 0.22 + capeWave, -r * 1.24, r * 0.72 + capeWave * 0.7);
    ctx.lineTo(-r * 0.14, r * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (kind === 'boss_poodle') {
      // Royal white ermine hem on Baron Von Poodle's cape!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-r * 1.16, r * 0.68 + capeWave * 0.6);
      ctx.lineTo(-r * 0.2, r * 0.8);
      ctx.stroke();
    }
  }

  // 4) Back Packs: Sapper TNT Bomb Keg or Treasure Husky Overflowing Tuna Sack!
  if (def.isSapper) {
    // Oversized striped red TNT bomb keg with brass hoops & crackling sparkler!
    ctx.save();
    ctx.translate(-r * 0.72, -r * 0.18);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#d62828';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-r * 0.54, -r * 0.56, r * 1.02, r * 1.05, 6);
    ctx.fill();
    ctx.stroke();
    // Brass barrel hoops
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-r * 0.52, -r * 0.3, r * 0.98, r * 0.16);
    ctx.fillRect(-r * 0.52, r * 0.14, r * 0.98, r * 0.16);
    // Fuse & lively star spark!
    ctx.strokeStyle = '#fff0cc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.05, -r * 0.56);
    ctx.quadraticCurveTo(-r * 0.2, -r * 0.9, -r * 0.02, -r * 0.96);
    ctx.stroke();
    const sparkR = r * (0.28 + Math.sin(time * 32) * 0.11);
    ctx.fillStyle = '#ff9500';
    ctx.beginPath();
    ctx.arc(-r * 0.02, -r * 0.98, sparkR * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff780';
    ctx.beginPath();
    ctx.arc(-r * 0.02, -r * 0.98, sparkR * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (def.isTreasure) {
    // Gigantic bulging golden Loot Sack overflowing with blue Tuna Cans & shiny coins!
    ctx.save();
    ctx.translate(-r * 0.82, -r * 0.2);
    ctx.fillStyle = '#f5a623';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.72, r * 0.8, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sack tie & overflowing Tuna Can!
    ctx.fillStyle = '#29b6f6';
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, -r * 0.88, r * 0.56, r * 0.42, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe55c';
    ctx.beginPath();
    ctx.arc(r * 0.24, -r * 0.62, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5) Chibi Armored Torso with 2-Tone Cel Shading + Studded Belt / Harness!
  ctx.fillStyle = bodyFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.3, r * 0.86, r * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!flash) {
    // Lower cel shadow crescent
    ctx.fillStyle = 'rgba(18, 10, 8, 0.22)';
    ctx.beginPath();
    ctx.ellipse(r * 0.06, r * 0.64, r * 0.68, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Leather belt + shiny brass buckle across torso!
    ctx.fillStyle = kind === 'boss_poodle' ? '#ffd54f' : '#3d281c';
    ctx.fillRect(-r * 0.76, r * 0.38, r * 1.52, r * 0.2);
    ctx.fillStyle = kind === 'boss_rex' ? '#ff4d5a' : '#ffd54f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-r * 0.16, r * 0.33, r * 0.38, r * 0.3, 2);
    ctx.fill();
    ctx.stroke();

    // Armored Shoulder Pauldron on frontline fighters!
    if (hasBoots) {
      ctx.fillStyle = kind === 'boss_barkus' ? '#ffd54f' : kind === 'boss_rex' ? '#3d4759' : themedAccent;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-r * 0.68, r * 0.08, r * 0.32, r * 0.26, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.74, r * 0.02, r * 0.14, r * 0.08, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute floating off-hand paw on left side (matches Rumble Heroes cat paws!)
  const pawBob = Math.sin(walkPhase + 1.2) * (r * 0.08);
  ctx.fillStyle = coatFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-r * 0.72, r * 0.4 + pawBob, r * 0.23, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 6) Chibi Head with Cel Highlight!
  ctx.fillStyle = coatFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.ellipse(r * 0.08, -r * 0.26, r * 0.8, r * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!flash) {
    ctx.fillStyle = 'rgba(255, 255, 240, 0.24)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.18, -r * 0.58, r * 0.38, r * 0.18, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7) Distinct Breed Ears & Iconic Headgear!
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineW;
  if (kind === 'poodle' || kind === 'boss_poodle') {
    // Fluffy triple pom-pom cloud ears & bouffant hairdo!
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(-r * 0.68, -r * 0.22, r * 0.36, 0, Math.PI * 2);
    ctx.arc(r * 0.72, -r * 0.22, r * 0.34, 0, Math.PI * 2);
    ctx.arc(r * 0.06, -r * 0.88, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Fancy ribbon bow for Poodle Lobber
    if (kind === 'poodle') {
      ctx.fillStyle = '#ff5ca8';
      ctx.beginPath();
      ctx.ellipse(-r * 0.26, -r * 1.12, r * 0.24, r * 0.14, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.16, -r * 1.12, r * 0.24, r * 0.14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(-r * 0.05, -r * 1.12, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'chihuahua' || kind === 'burrower' || kind === 'treasure' || kind === 'sapper') {
    // Perked triangular ears with pink/cream inner ear!
    const earH = kind === 'chihuahua' ? 1.58 : kind === 'sapper' ? 1.38 : 1.24;
    const drawPointyEar = (x0: number, xTip: number, x1: number) => {
      ctx.fillStyle = coatFill;
      ctx.beginPath();
      ctx.moveTo(x0, -r * 0.52);
      ctx.lineTo(xTip, -r * earH);
      ctx.lineTo(x1, -r * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = kind === 'chihuahua' || kind === 'sapper' ? '#ff9eb5' : muzzleFill;
      ctx.beginPath();
      ctx.moveTo(x0 * 0.9 + x1 * 0.1, -r * 0.58);
      ctx.lineTo(xTip * 0.86, -r * (earH * 0.86));
      ctx.lineTo(x1 * 0.9 + x0 * 0.1, -r * 0.72);
      ctx.closePath();
      ctx.fill();
    };
    drawPointyEar(-r * 0.56, -r * 1.02, -r * 0.14);
    drawPointyEar(r * 0.62, r * 1.08, r * 0.22);

    // Shiba Burrower yellow miner's helmet + glowing headlamp!
    if (kind === 'burrower') {
      ctx.fillStyle = '#f2b705';
      ctx.beginPath();
      ctx.arc(r * 0.06, -r * 0.56, r * 0.62, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing headlamp
      ctx.fillStyle = '#fff9a6';
      ctx.beginPath();
      ctx.arc(r * 0.16, -r * 0.82, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Corgi Sapper red explosive bandana
    if (kind === 'sapper') {
      ctx.fillStyle = '#d62828';
      ctx.beginPath();
      ctx.roundRect(-r * 0.58, -r * 0.74, r * 1.32, r * 0.22, 4);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Floppy hound ears!
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.ellipse(-r * 0.66, -r * 0.3, r * 0.24, r * 0.38, 0.32, 0, Math.PI * 2);
    ctx.ellipse(r * 0.68, -r * 0.3, r * 0.22, r * 0.34, -0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Breed-Specific War Helmets & Headgear!
    if (kind === 'dasher') {
      // Leather Aviator Cap + Shiny Brass Goggles!
      ctx.fillStyle = '#6e3f24';
      ctx.beginPath();
      ctx.arc(r * 0.06, -r * 0.5, r * 0.68, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Brass aviator goggles on forehead
      ctx.fillStyle = '#7ce8ff';
      ctx.strokeStyle = '#d99a26';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-r * 0.16, -r * 0.68, r * 0.2, 0, Math.PI * 2);
      ctx.arc(r * 0.34, -r * 0.68, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = lineW;
    } else if (kind === 'drummer') {
      // Feathered War Headband!
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.roundRect(-r * 0.6, -r * 0.78, r * 1.32, r * 0.24, 4);
      ctx.fill();
      ctx.stroke();
      // Bouncing twin war feathers
      const fBob = Math.sin(time * 14) * 2;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 1.05 + fBob, r * 0.16, r * 0.34, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff7b29';
      ctx.beginPath();
      ctx.ellipse(-r * 0.06, -r * 1.12 - fBob * 0.5, r * 0.15, r * 0.34, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'shield') {
      // Heavy Iron Bucket-Helm with visor band!
      ctx.fillStyle = '#6d8299';
      ctx.beginPath();
      ctx.roundRect(-r * 0.64, -r * 1.05, r * 1.42, r * 0.62, [10, 10, 3, 3]);
      ctx.fill();
      ctx.stroke();
      // Steel sheen + gold crest ridge
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(-r * 0.02, -r * 1.14, r * 0.18, r * 0.56);
      ctx.strokeRect(-r * 0.02, -r * 1.14, r * 0.18, r * 0.56);
    } else {
      // Riveted Iron War Helmet (Grunt, Raider, Medic, Bosses)
      ctx.fillStyle = themedAccent;
      ctx.beginPath();
      ctx.arc(r * 0.06, -r * 0.5, r * 0.7, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Helmet brim rim
      ctx.fillStyle = kind === 'medic' ? '#e8eef5' : '#4d5866';
      ctx.beginPath();
      ctx.roundRect(-r * 0.68, -r * 0.58, r * 1.48, r * 0.18, 4);
      ctx.fill();
      ctx.stroke();

      // Helmet top highlight glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.16, -r * 0.9, r * 0.22, r * 0.09, -0.3, 0, Math.PI * 2);
      ctx.fill();

      if (kind === 'grunt') {
        // Chunky iron Pickelhaube top spike on Bulldog Grunt!
        ctx.fillStyle = '#dce5f0';
        ctx.beginPath();
        ctx.moveTo(-r * 0.08, -r * 1.12);
        ctx.lineTo(r * 0.06, -r * 1.48);
        ctx.lineTo(r * 0.2, -r * 1.12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (kind === 'raider') {
        // Viking Bull Horns on Hound Raider!
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 0.85);
        ctx.lineTo(-r * 0.96, -r * 1.32);
        ctx.lineTo(-r * 0.22, -r * 1.02);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 0.52, -r * 0.85);
        ctx.lineTo(r * 1.04, -r * 1.32);
        ctx.lineTo(r * 0.3, -r * 1.02);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (def.isMedic) {
        // Crisp Red Cross on white Medic nurse cap!
        ctx.fillStyle = '#e5383b';
        ctx.fillRect(r * 0.06 - r * 0.11, -r * 1.06, r * 0.22, r * 0.46);
        ctx.fillRect(r * 0.06 - r * 0.23, -r * 0.94, r * 0.46, r * 0.22);
      }
    }
  }

  // Boss Crowns & Massive Warlord Horns!
  if (def.isBoss) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    if (kind === 'boss_poodle') {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(-r * 0.36, -r * 1.14);
      ctx.lineTo(-r * 0.44, -r * 1.56);
      ctx.lineTo(-r * 0.12, -r * 1.34);
      ctx.lineTo(r * 0.04, -r * 1.62);
      ctx.lineTo(r * 0.2, -r * 1.34);
      ctx.lineTo(r * 0.46, -r * 1.56);
      ctx.lineTo(r * 0.38, -r * 1.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Royal ruby jewel
      ctx.fillStyle = '#ff3b6b';
      ctx.beginPath();
      ctx.arc(r * 0.04, -r * 1.24, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = kind === 'boss_rex' ? '#ff4d5a' : '#fff3d1';
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.84);
      ctx.lineTo(-r * 1.02, -r * 1.46);
      ctx.lineTo(-r * 0.18, -r * 1.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.54, -r * 0.84);
      ctx.lineTo(r * 1.1, -r * 1.46);
      ctx.lineTo(r * 0.28, -r * 1.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Treasure Husky Bandit Eye-Mask!
  if (def.isTreasure) {
    ctx.fillStyle = '#26232b';
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, -r * 0.52, r * 1.06, r * 0.32, 6);
    ctx.fill();
  }

  // 8) Expressive Muzzle, Glossy Dog Nose, Underbite Fangs & Cute Tongue!
  ctx.fillStyle = muzzleFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(r * 0.24, -r * 0.04, r * 0.52, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Happy panting pink tongue on Pug Drummer, Chihuahua, or Treasure Husky!
  if (def.isDrummer || def.isTreasure || kind === 'chihuahua') {
    ctx.fillStyle = '#ff6b93';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(r * 0.28, r * 0.16, r * 0.16, r * 0.19, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Glossy black dog nose with specular dot!
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(r * 0.3, -r * 0.19, r * 0.2, r * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(r * 0.24, -r * 0.22, r * 0.045, 0, Math.PI * 2);
  ctx.fill();

  // Underbite Bulldog/Warlord Fangs!
  if (!def.isMedic && !def.isTreasure && !def.isDrummer) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.02, r * 0.08);
    ctx.lineTo(r * 0.1, -r * 0.11);
    ctx.lineTo(r * 0.19, r * 0.08);
    ctx.moveTo(r * 0.38, r * 0.08);
    ctx.lineTo(r * 0.46, -r * 0.11);
    ctx.lineTo(r * 0.54, r * 0.08);
    ctx.fill();
    ctx.stroke();
  }

  // 9) Expressive Glossy Cartoon Eyes (O_O shock when struck, glowing crimson on Dreadhound Rex!)
  const eyeScale = flash ? 1.32 : kind === 'chihuahua' ? 1.24 : 1;
  ctx.fillStyle = kind === 'boss_rex' ? '#ff3b4d' : '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-r * 0.05, -r * 0.36, r * 0.16 * eyeScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.42, -r * 0.36, r * 0.16 * eyeScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = kind === 'boss_rex' ? '#fff066' : INK;
  ctx.beginPath();
  ctx.arc(0, -r * 0.36, r * (flash ? 0.055 : 0.09), 0, Math.PI * 2);
  ctx.arc(r * 0.46, -r * 0.36, r * (flash ? 0.055 : 0.09), 0, Math.PI * 2);
  ctx.fill();
  // Cute specular white eye shine dots!
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-r * 0.03, -r * 0.4, r * 0.04, 0, Math.PI * 2);
  ctx.arc(r * 0.43, -r * 0.4, r * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Baron Von Poodle gold monocle!
  if (kind === 'boss_poodle') {
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(r * 0.42, -r * 0.36, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fierce cartoon brows!
  if (!def.isTreasure && !def.isMedic) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = def.isBoss ? 3 : 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, -r * 0.54);
    ctx.lineTo(r * 0.12, -r * 0.42);
    ctx.moveTo(r * 0.64, -r * 0.54);
    ctx.lineTo(r * 0.28, -r * 0.42);
    ctx.stroke();
  }

  // 10) Oversized Rumble-Heroes Weapons & Iconic Role Gear!
  const swing = attackAnim > 0 ? -Math.sin(attackAnim * Math.PI) * 1.45 : 0;

  if (def.isMedic) {
    // Strapped Alpine Rescue Barrel + Tall Glowing Green Medic Cross-Staff!
    ctx.fillStyle = '#b0652f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.24, r * 0.16, r * 0.72, r * 0.48, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-r * 0.12, r * 0.16, r * 0.12, r * 0.48);
    ctx.fillRect(r * 0.24, r * 0.16, r * 0.12, r * 0.48);

    // Tall Healing Cross-Staff held right!
    ctx.save();
    ctx.translate(r * 0.82, r * 0.18);
    ctx.rotate(-0.14 + Math.sin(time * 5) * 0.08);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.42);
    ctx.lineTo(0, -r * 1.32);
    ctx.stroke();
    ctx.strokeStyle = '#9c6334';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Glowing green Cross Emblem atop staff!
    ctx.fillStyle = '#4be374';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -r * 1.38, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.1, -r * 1.62, r * 0.2, r * 0.48);
    ctx.fillRect(-r * 0.24, -r * 1.48, r * 0.48, r * 0.2);
    // Gripping paw
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (def.isDrummer) {
    // Huge Gold-Rimmed War Drum + Animated Bouncing Drumsticks!
    const beat = Math.sin(time * 18) * 1.8;
    ctx.fillStyle = '#d97b1e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r * 0.56, r * 0.3 + beat * 0.4, r * 0.52, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.ellipse(r * 0.56, r * 0.18 + beat * 0.4, r * 0.45, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Animated twin drumsticks pounding!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.18, -r * 0.22 + beat);
    ctx.lineTo(r * 0.48, r * 0.12 - beat);
    ctx.moveTo(r * 0.96, -r * 0.22 - beat);
    ctx.lineTo(r * 0.66, r * 0.12 + beat);
    ctx.stroke();
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (kind === 'shield' || kind === 'boss_rex') {
    // Dreadhound Rex also wields a colossal glowing crimson sword!
    if (kind === 'boss_rex') {
      ctx.save();
      ctx.translate(-r * 0.72, r * 0.15);
      ctx.rotate(-0.55 - swing * 0.8);
      ctx.fillStyle = '#ff4d5a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, 0);
      ctx.lineTo(-r * 0.24, -r * 1.35);
      ctx.lineTo(0, -r * 1.75);
      ctx.lineTo(r * 0.24, -r * 1.35);
      ctx.lineTo(r * 0.16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(-r * 0.34, -r * 0.08, r * 0.68, r * 0.18);
      ctx.strokeRect(-r * 0.34, -r * 0.08, r * 0.68, r * 0.18);
      ctx.restore();
    }
    // Colossal Riveted Steel Tower Shield!
    ctx.save();
    ctx.translate(r * 0.74, r * 0.16);
    const shieldMetal =
      kind === 'boss_rex'
        ? '#363f52'
        : biomeTheme === 'desert'
          ? '#b8843b'
          : biomeTheme === 'frost'
            ? '#5c99cc'
            : biomeTheme === 'citadel'
              ? '#3c2d45'
              : '#718ba8';
    const shieldRim =
      kind === 'boss_rex' || biomeTheme === 'citadel' ? '#ff4d5a' : '#f2c14e';
    ctx.fillStyle = shieldMetal;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-r * 0.38, -r * 0.64, r * 0.76, r * 1.4, 8);
    ctx.fill();
    ctx.stroke();
    // Gold shield rim & spiked boss stud
    ctx.strokeStyle = shieldRim;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-r * 0.26, -r * 0.52, r * 0.52, r * 1.16, 5);
    ctx.stroke();
    ctx.fillStyle = shieldRim === '#ff4d5a' ? '#ff4d5a' : '#ffd54f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, r * 0.06, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'poodle' || kind === 'boss_poodle') {
    // Oversized Royal Bone-Scepter / Giant Spiked Bone Club!
    ctx.save();
    ctx.translate(r * 0.82, r * 0.18);
    ctx.rotate(0.22 + swing * 0.85);
    ctx.strokeStyle = INK;
    ctx.lineWidth = def.isBoss ? 7.5 : 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.36);
    ctx.lineTo(0, -r * 1.25);
    ctx.stroke();
    ctx.strokeStyle = kind === 'boss_poodle' ? '#ffd54f' : '#ffffff';
    ctx.lineWidth = def.isBoss ? 4 : 3.2;
    ctx.stroke();
    if (kind === 'boss_poodle') {
      // Glowing purple Royal Scepter Orb!
      ctx.fillStyle = '#b44cff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -r * 1.38, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2c7ff';
      ctx.beginPath();
      ctx.arc(-r * 0.1, -r * 1.48, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Oversized cartoonish Bone Knobs at top of club!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 1.28, r * 0.22, 0, Math.PI * 2);
      ctx.arc(r * 0.2, -r * 1.28, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'dasher') {
    // Long Jousting Bone-Lance with fluttering pennant!
    ctx.save();
    ctx.translate(r * 0.65, r * 0.22);
    ctx.rotate(0.12 + swing * 0.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, 0);
    ctx.lineTo(r * 1.55, -r * 0.22);
    ctx.stroke();
    ctx.strokeStyle = '#c98a4b';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // Chunky spearhead
    ctx.fillStyle = '#e8f0f8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r * 1.35, -r * 0.42);
    ctx.lineTo(r * 1.95, -r * 0.26);
    ctx.lineTo(r * 1.38, -r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gripping paw
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'burrower') {
    // Oversized Iron Miner's Pickaxe!
    ctx.save();
    ctx.translate(r * 0.8, r * 0.2);
    ctx.rotate(0.28 + swing);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.38);
    ctx.lineTo(0, -r * 1.25);
    ctx.stroke();
    ctx.strokeStyle = '#8c5a32';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Curved pickaxe steel head!
    ctx.fillStyle = '#cbd6e3';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 1.05);
    ctx.quadraticCurveTo(0, -r * 1.48, r * 0.76, -r * 1.02);
    ctx.quadraticCurveTo(0, -r * 1.2, -r * 0.72, -r * 1.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (kind === 'raider' || kind === 'boss_barkus') {
    // Massive Double-Headed Viking / Golden Warlord Battleaxe!
    ctx.save();
    ctx.translate(r * 0.84, r * 0.2);
    ctx.rotate(0.24 + swing);
    const axeH = kind === 'boss_barkus' ? 1.65 : 1.55;
    ctx.strokeStyle = INK;
    ctx.lineWidth = def.isBoss ? 8 : 6.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.44);
    ctx.lineTo(0, -r * axeH);
    ctx.stroke();
    ctx.strokeStyle = '#7d4d2a';
    ctx.lineWidth = def.isBoss ? 4 : 3;
    ctx.stroke();
    // Huge twin curved battleaxe blades!
    ctx.fillStyle = kind === 'boss_barkus' ? '#ffd54f' : '#dce5f0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -r * (axeH - 0.16));
    ctx.quadraticCurveTo(r * 0.76, -r * (axeH + 0.14), r * 0.72, -r * (axeH - 0.42));
    ctx.quadraticCurveTo(r * 0.46, -r * (axeH - 0.78), 0, -r * (axeH - 0.56));
    ctx.quadraticCurveTo(-r * 0.46, -r * (axeH - 0.78), -r * 0.72, -r * (axeH - 0.42));
    ctx.quadraticCurveTo(-r * 0.76, -r * (axeH + 0.14), 0, -r * (axeH - 0.16));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright edge highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(r * 0.44, -r * (axeH - 0.34), r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (!def.isSapper && !def.isTreasure) {
    // Bulldog Grunt & Chihuahua: Oversized Chunky Notched War-Cleaver / Bone-Dagger!
    ctx.save();
    ctx.translate(r * 0.8, r * 0.2);
    ctx.rotate(0.28 + swing);
    const bladeLen = kind === 'chihuahua' ? 1.55 : 1.68;
    const bladeW = kind === 'chihuahua' ? 0.36 : 0.44;
    // Wooden handle + brass pommel
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.36);
    ctx.lineTo(0, -r * 0.24);
    ctx.stroke();
    ctx.strokeStyle = '#8c542b';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    // Thick beveled cleaver blade breaking high above helmet!
    ctx.fillStyle = '#dce5f0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.18);
    ctx.lineTo(-r * 0.22, -r * (bladeLen * 0.88));
    ctx.lineTo(r * 0.08, -r * bladeLen);
    ctx.lineTo(r * bladeW, -r * (bladeLen * 0.72));
    // Cool battle-notch on cleaver edge!
    ctx.lineTo(r * (bladeW * 0.55), -r * (bladeLen * 0.56));
    ctx.lineTo(r * bladeW, -r * (bladeLen * 0.44));
    ctx.lineTo(r * 0.28, -r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Metallic bevel highlight streak
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-r * 0.08, -r * 0.28);
    ctx.lineTo(-r * 0.1, -r * (bladeLen * 0.84));
    ctx.lineTo(r * 0.06, -r * (bladeLen * 0.9));
    ctx.lineTo(r * 0.04, -r * 0.28);
    ctx.closePath();
    ctx.fill();
    // Brass crossguard
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, -r * 0.24, r * 0.72, r * 0.18, 3);
    ctx.fill();
    ctx.stroke();
    // Dog gripping paw
    ctx.fillStyle = coatFill;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

const ILLUSTRATED_BOSS_PORTRAITS: Partial<Record<DogKind, string>> = {
  boss_barkus: './portraits/boss_barkus.webp',
  boss_poodle: './portraits/boss_poodle.webp',
  boss_rex: './portraits/boss_rex.webp',
};

export function getDogPortraitDataUrl(kind: DogKind): string {
  const illustrated = ILLUSTRATED_BOSS_PORTRAITS[kind];
  if (illustrated) return illustrated;
  const key = `dog_${kind}`;
  const cached = portraitCache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.save();
  ctx.translate(45, 58);
  const r = DOG_DEFS[kind].isBoss ? 19 : 21;
  drawProceduralDogSprite(ctx, kind, r, { time: 0.4 });
  ctx.restore();

  const url = canvas.toDataURL('image/png');
  canvas.width = 1;
  canvas.height = 1;
  portraitCache.set(key, url);
  return url;
}
