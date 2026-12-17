import { platformBridge } from '../platform/bridge';
import { WAVE_MILESTONES, generateMission, getShardsForNextStar } from './data';
import {
  CommanderId,
  DogKind,
  MissionMetric,
  MissionProgress,
  OwnedCatState,
  PermUpgrades,
  SaveData,
  WorldTierId,
} from './types';

const SAVE_KEY = 'furtified_save_v1';

export function createDefaultPermUpgrades(): PermUpgrades {
  return {
    damage: 0,
    health: 0,
    attackSpeed: 0,
    attackRange: 0,
    squadSpeed: 0,
    squadRespawn: 0,
    bonusFish: 0,
    bonusTags: 0,
    bonusTuna: 0,
  };
}

function createInitialMissions(): MissionProgress[] {
  const m0 = generateMission(0, []);
  const m1 = generateMission(1, [m0.metric]);
  const m2 = generateMission(2, [m0.metric, m1.metric]);
  return [m0, m1, m2];
}

export function createDefaultSave(): SaveData {
  // Seed Patrol Chest with 15 min headstart so new players discover the idle patrol loop immediately
  const starterPatrolMs = Date.now() - 15 * 60 * 1000;
  return {
    version: 5,
    dogTags: 0,
    tunaCans: 15,
    bestWave: 0,
    selectedTier: 1,
    unlockedTier: 1,
    tierBestWaves: { 1: 0, 2: 0, 3: 0, 4: 0 },
    claimedMilestones: [],
    discoveredDogs: ['grunt'],
    claimedBestiary: [],
    dailySiegeDate: '',
    dailySiegeBestWave: 0,
    dailySiegeClaimedDate: '',
    totalRuns: 0,
    totalKills: 0,
    unlockedSlots: 2,
    equippedSquad: ['zapper', 'marmalade', null, null, null, null],
    ownedCats: {
      zapper: { id: 'zapper', level: 1, stars: 1, shards: 0 },
      marmalade: { id: 'marmalade', level: 1, stars: 1, shards: 0 },
    },
    selectedCommander: 'smoky',
    unlockedCommanders: ['smoky'],
    permUpgrades: createDefaultPermUpgrades(),
    adsRemoved: false,
    starterPackBought: false,
    starterCrownOwned: false,
    freeTunaAdDate: '',
    freeTunaAdCount: 0,
    hasUsedRally: false,
    muted: false,
    musicMuted: false,
    sfxMuted: false,
    hapticsEnabled: true,
    adoptedCount: 0,
    pityCounter: 0,
    missions: createInitialMissions(),
    missionsCompleted: 0,
    dailyDayIndex: 0,
    lastDailyClaimDate: '',
    lastPatrolClaimAt: starterPatrolMs,
  };
}

function normalizeOwnedCats(raw: unknown): Record<string, OwnedCatState> {
  if (!raw || typeof raw !== 'object') {
    return { zapper: { id: 'zapper', level: 1, stars: 1, shards: 0 } };
  }
  const out: Record<string, OwnedCatState> = {};
  for (const [id, val] of Object.entries(raw as Record<string, Record<string, unknown>>)) {
    if (!val || typeof val !== 'object') continue;
    const level = Number.isFinite(val.level) ? Math.max(1, Math.floor(Number(val.level))) : 1;
    const stars = Number.isFinite(val.stars) ? Math.max(1, Math.min(5, Math.floor(Number(val.stars)))) : 1;
    // Migrate legacy `copies` (>1) into shards
    const legacyExtra = Number.isFinite(val.copies) ? Math.max(0, Math.floor(Number(val.copies)) - 1) : 0;
    const shards = Number.isFinite(val.shards) ? Math.max(0, Math.floor(Number(val.shards))) : legacyExtra;
    out[id] = { id, level, stars, shards };
  }
  if (Object.keys(out).length === 0) {
    out.zapper = { id: 'zapper', level: 1, stars: 1, shards: 0 };
  }
  return out;
}

function mergeSave(raw: Partial<SaveData> | null): SaveData {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  const equipped = Array.isArray(raw.equippedSquad)
    ? raw.equippedSquad.slice(0, 6).map((v) => (typeof v === 'string' ? v : null))
    : def.equippedSquad.slice();
  while (equipped.length < 6) equipped.push(null);

  const ownedCats = normalizeOwnedCats(raw.ownedCats);
  if (!equipped.some((id) => id && ownedCats[id])) {
    equipped[0] = Object.keys(ownedCats)[0] || 'zapper';
  }

  const unlockedCommanders: CommanderId[] = Array.isArray(raw.unlockedCommanders)
    ? (Array.from(new Set(['smoky', ...raw.unlockedCommanders])) as CommanderId[])
    : ['smoky'];

  const selectedCommander: CommanderId =
    raw.selectedCommander && unlockedCommanders.includes(raw.selectedCommander)
      ? raw.selectedCommander
      : 'smoky';

  const missions =
    Array.isArray(raw.missions) && raw.missions.length === 3
      ? raw.missions
      : createInitialMissions();

  const bestWave = Number.isFinite(raw.bestWave) ? Math.max(0, Math.floor(raw.bestWave!)) : def.bestWave;
  const rawTierBest = (raw.tierBestWaves || {}) as Partial<Record<WorldTierId, number>>;
  const tierBestWaves: Record<WorldTierId, number> = {
    1: Math.max(bestWave, Number(rawTierBest[1]) || 0),
    2: Number(rawTierBest[2]) || 0,
    3: Number(rawTierBest[3]) || 0,
    4: Number(rawTierBest[4]) || 0,
  };

  let unlockedTier: WorldTierId = Number.isFinite(raw.unlockedTier)
    ? (Math.max(1, Math.min(4, Math.floor(raw.unlockedTier!))) as WorldTierId)
    : 1;
  if (tierBestWaves[1] >= 10 && unlockedTier < 2) unlockedTier = 2;
  if (tierBestWaves[2] >= 10 && unlockedTier < 3) unlockedTier = 3;
  if (tierBestWaves[3] >= 10 && unlockedTier < 4) unlockedTier = 4;

  const selectedTier: WorldTierId =
    Number.isFinite(raw.selectedTier) && Number(raw.selectedTier) <= unlockedTier
      ? (Math.max(1, Math.min(4, Math.floor(raw.selectedTier!))) as WorldTierId)
      : unlockedTier;

  const claimedMilestones = Array.isArray(raw.claimedMilestones)
    ? raw.claimedMilestones.filter((v): v is string => typeof v === 'string')
    : [];

  const discoveredDogs = Array.isArray(raw.discoveredDogs)
    ? (Array.from(new Set(['grunt', ...raw.discoveredDogs])) as DogKind[])
    : (['grunt'] as DogKind[]);

  const claimedBestiary = Array.isArray(raw.claimedBestiary)
    ? (raw.claimedBestiary.filter((v): v is DogKind => typeof v === 'string') as DogKind[])
    : [];

  return {
    version: 5,
    dogTags: Number.isFinite(raw.dogTags) ? Math.max(0, Math.floor(raw.dogTags!)) : def.dogTags,
    tunaCans: Number.isFinite(raw.tunaCans) ? Math.max(0, Math.floor(raw.tunaCans!)) : def.tunaCans,
    bestWave,
    selectedTier,
    unlockedTier,
    tierBestWaves,
    claimedMilestones,
    discoveredDogs,
    claimedBestiary,
    dailySiegeDate: typeof raw.dailySiegeDate === 'string' ? raw.dailySiegeDate : '',
    dailySiegeBestWave: Number.isFinite(raw.dailySiegeBestWave)
      ? Math.max(0, Math.floor(raw.dailySiegeBestWave!))
      : 0,
    dailySiegeClaimedDate:
      typeof raw.dailySiegeClaimedDate === 'string' ? raw.dailySiegeClaimedDate : '',
    totalRuns: Number.isFinite(raw.totalRuns) ? Math.max(0, Math.floor(raw.totalRuns!)) : def.totalRuns,
    totalKills: Number.isFinite(raw.totalKills) ? Math.max(0, Math.floor(raw.totalKills!)) : def.totalKills,
    unlockedSlots: Number.isFinite(raw.unlockedSlots)
      ? Math.min(6, Math.max(2, Math.floor(raw.unlockedSlots!)))
      : def.unlockedSlots,
    equippedSquad: equipped,
    ownedCats,
    selectedCommander,
    unlockedCommanders,
    permUpgrades: {
      ...createDefaultPermUpgrades(),
      ...(raw.permUpgrades || {}),
    },
    adsRemoved: Boolean(raw.adsRemoved),
    starterPackBought: Boolean(raw.starterPackBought),
    starterCrownOwned: Boolean(raw.starterCrownOwned || raw.starterPackBought),
    freeTunaAdDate: typeof raw.freeTunaAdDate === 'string' ? raw.freeTunaAdDate : '',
    freeTunaAdCount: Number.isFinite(raw.freeTunaAdCount)
      ? Math.max(0, Math.floor(raw.freeTunaAdCount!))
      : 0,
    hasUsedRally:
      typeof raw.hasUsedRally === 'boolean'
        ? raw.hasUsedRally
        : Number.isFinite(raw.totalRuns) && Number(raw.totalRuns) > 0,
    muted: Boolean(raw.muted),
    musicMuted: Boolean(raw.musicMuted),
    sfxMuted: Boolean(raw.sfxMuted),
    hapticsEnabled: raw.hapticsEnabled !== false,
    language:
      raw.language === 'en' ||
      raw.language === 'ja' ||
      raw.language === 'ko' ||
      raw.language === 'zh' ||
      raw.language === 'de' ||
      raw.language === 'es'
        ? raw.language
        : undefined,
    adoptedCount: Number.isFinite(raw.adoptedCount) ? Math.max(0, Math.floor(raw.adoptedCount!)) : def.adoptedCount,
    pityCounter: Number.isFinite(raw.pityCounter) ? Math.max(0, Math.min(4, Math.floor(raw.pityCounter!))) : 0,
    missions,
    missionsCompleted: Number.isFinite(raw.missionsCompleted) ? Math.max(0, Math.floor(raw.missionsCompleted!)) : 0,
    dailyDayIndex: Number.isFinite(raw.dailyDayIndex) ? Math.max(0, Math.min(6, Math.floor(raw.dailyDayIndex!))) : 0,
    lastDailyClaimDate: typeof raw.lastDailyClaimDate === 'string' ? raw.lastDailyClaimDate : '',
    lastPatrolClaimAt:
      Number.isFinite(raw.lastPatrolClaimAt) && raw.lastPatrolClaimAt! > 0
        ? raw.lastPatrolClaimAt!
        : def.lastPatrolClaimAt,
  };
}

export function incrementMissionProgress(
  save: SaveData,
  metric: MissionMetric,
  delta = 1
): boolean {
  let newlyCompleted = false;
  for (const m of save.missions) {
    if (m.metric === metric && m.progress < m.target) {
      m.progress = Math.min(m.target, m.progress + delta);
      if (m.progress >= m.target) newlyCompleted = true;
    }
  }
  return newlyCompleted;
}

export function countClaimableMissions(save: SaveData): number {
  let count = 0;
  for (const m of save.missions) {
    if (m.progress >= m.target) count++;
  }
  return count;
}

export function countClaimableMilestones(save: SaveData): number {
  let count = 0;
  for (const ms of WAVE_MILESTONES) {
    if (save.tierBestWaves[ms.tierId] >= ms.wave && !save.claimedMilestones.includes(ms.id)) {
      count++;
    }
  }
  return count;
}

export function countAscendableCats(save: SaveData): number {
  let count = 0;
  for (const c of Object.values(save.ownedCats)) {
    const need = getShardsForNextStar(c.stars);
    if (need > 0 && c.shards >= need) count++;
  }
  return count;
}

export function countClaimableBestiary(save: SaveData): number {
  let count = 0;
  for (const k of save.discoveredDogs) {
    if (!save.claimedBestiary.includes(k)) count++;
  }
  return count;
}

let saveTimer: number | null = null;
let pendingSaveData: SaveData | null = null;

export async function loadSaveData(): Promise<SaveData> {
  try {
    const [rawStr] = await platformBridge.raw.storageGet([SAVE_KEY]);
    if (rawStr) return mergeSave(JSON.parse(rawStr) as Partial<SaveData>);
  } catch {
    // ignore corrupted storage
  }
  return createDefaultSave();
}

export function scheduleSave(data: SaveData, immediate = false): void {
  pendingSaveData = data;
  if (immediate) {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    flushSave();
    return;
  }
  if (saveTimer !== null) return;
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    flushSave();
  }, 450);
}

export function flushSave(): void {
  if (!pendingSaveData) return;
  const serialized = JSON.stringify(pendingSaveData);
  pendingSaveData = null;
  void platformBridge.raw.storageSet([SAVE_KEY], [serialized]);
}
