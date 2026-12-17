export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic' | 'glorious';

export type AttackRole = 'melee' | 'ranged';

export type SynergyTag = 'ranged' | 'swift' | 'tank';

export type CatTrait =
  | 'swift'
  | 'ranged'
  | 'reach'
  | 'flurry'
  | 'heavy'
  | 'sniper'
  | 'knockback'
  | 'crit'
  | 'splash'
  | 'cleave'
  | 'juggernaut';

export type CatHatStyle =
  | 'bandana'
  | 'hood'
  | 'viking'
  | 'ears'
  | 'horned'
  | 'beret'
  | 'knight'
  | 'ninja'
  | 'wizard'
  | 'paladin'
  | 'crown';

export type CommanderId = 'smoky' | 'frostwhisker' | 'boomer';

export type WorldTierId = 1 | 2 | 3 | 4;

export type GlobalAuraStat =
  | 'squadSpeed'
  | 'heroDmg'
  | 'heroHp'
  | 'squadAtkSpd'
  | 'squadDmg'
  | 'heroRange'
  | 'squadHp'
  | 'globalCrit'
  | 'skillPower'
  | 'tagGain'
  | 'tunaGain';

export interface WorldTierDef {
  id: WorldTierId;
  name: string;
  subtitle: string;
  hazardName: string;
  badgeColor: string;
  enemyHpMult: number;
  enemyDmgMult: number;
  rewardMult: number;
  unlockWaveTarget: number;
  patrolTagsPerHour: number;
  patrolTunaPerHour: number;
  theme: 'meadow' | 'desert' | 'frost' | 'citadel';
}

export interface CommanderDef {
  id: CommanderId;
  name: string;
  title: string;
  desc: string;
  weaponKind: 'bow' | 'frost' | 'mortar';
  baseHp: number;
  baseDamage: number;
  baseAttackRange: number;
  baseAttackDelay: number;
  coatColor: string;
  bellyColor: string;
  helmetColor: string;
  tunicColor: string;
  trimColor: string;
  projectileColor: string;
  unlockTunaCost: number;
  unlockWaveMilestone: number;
}

export interface CatDef {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  role: AttackRole;
  synergyTag: SynergyTag;
  trait: CatTrait;
  traitDesc: string;
  hatStyle: CatHatStyle;
  coatColor: string;
  bellyColor: string;
  accentColor: string;
  armorColor: string;
  projectileColor?: string;
  baseHp: number;
  baseDamage: number;
  attackRange: number;
  attackDelay: number;
  moveSpeed: number;
  respawnTime: number;
  scale: number;
  auraStat: GlobalAuraStat;
  auraPerStar: number;
  auraLabel: string;
}

export type DogKind =
  | 'grunt'
  | 'chihuahua'
  | 'dasher'
  | 'poodle'
  | 'raider'
  | 'medic'
  | 'drummer'
  | 'shield'
  | 'sapper'
  | 'burrower'
  | 'treasure'
  | 'boss_barkus'
  | 'boss_poodle'
  | 'boss_rex';

export interface DogDef {
  kind: DogKind;
  name: string;
  blurb: string;
  coatColor: string;
  muzzleColor: string;
  armorColor: string;
  accentColor: string;
  minWave: number;
  weight: number;
  baseHp: number;
  baseDamage: number;
  attackRange: number;
  attackDelay: number;
  moveSpeed: number;
  radius: number;
  fishBones: number;
  dogTagChance: number;
  dogTagAmount: number;
  tunaChance: number;
  tunaAmount: number;
  isBoss?: boolean;
  isRanged?: boolean;
  isSapper?: boolean;
  isMedic?: boolean;
  isDrummer?: boolean;
  isBurrower?: boolean;
  isTreasure?: boolean;
  swarmCount?: number;
}

export type RelicId =
  | 'twin_quiver'
  | 'ricochet_yarn'
  | 'vampiric_purr'
  | 'static_collar'
  | 'golden_fishbowl'
  | 'catnip_overdose'
  | 'iron_bastion'
  | 'pack_alpha'
  | 'bouncing_bell'
  | 'yarn_saws'
  | 'rally_thunder'
  | 'frost_nova'
  | 'explosive_yarn'
  | 'mega_cat'
  | 'laser_drone'
  | 'bounty_magnet';

export interface RelicDef {
  id: RelicId;
  name: string;
  icon: string;
  rarity: 'rare' | 'epic' | 'legendary';
  desc: string;
  maxStacks: number;
}

export type UpgradeKey =
  | 'damage'
  | 'health'
  | 'attackSpeed'
  | 'attackRange'
  | 'squadSpeed'
  | 'squadRespawn'
  | 'bonusFish'
  | 'bonusTags'
  | 'bonusTuna';

export type SkillId = 'catnip' | 'barrage' | 'roar';

export interface PermUpgrades {
  damage: number;
  health: number;
  attackSpeed: number;
  attackRange: number;
  squadSpeed: number;
  squadRespawn: number;
  bonusFish: number;
  bonusTags: number;
  bonusTuna: number;
}

export interface TempUpgrades {
  damage: number;
  health: number;
  attackSpeed: number;
  attackRange: number;
  squadSpeed: number;
  squadRespawn: number;
}

export interface OwnedCatState {
  id: string;
  level: number;
  stars: number;
  shards: number;
}

export type MissionMetric =
  | 'kills'
  | 'waves'
  | 'rally'
  | 'skills'
  | 'promotes'
  | 'bosses'
  | 'adopts';

export interface MissionProgress {
  id: string;
  metric: MissionMetric;
  title: string;
  target: number;
  progress: number;
  rewardTuna: number;
  rewardTags: number;
}

export interface WaveMilestoneDef {
  id: string;
  tierId: WorldTierId;
  wave: number;
  rewardTuna: number;
  rewardTags: number;
  unlocksNextTier?: boolean;
}

export interface ActiveSynergy {
  tag: SynergyTag;
  name: string;
  count: number;
  tier: 1 | 2; // 2+ cats = tier 1, 3+ cats = tier 2
  desc: string;
  color: string;
}

export type DailyMutatorId =
  | 'chihuahua_stampede'
  | 'turbo_zoomies'
  | 'boss_rush'
  | 'glass_cannon'
  | 'relic_rain';

export interface DailyMutatorDef {
  id: DailyMutatorId;
  name: string;
  desc: string;
  badgeColor: string;
  rewardMult: number;
  targetWave: number;
  rewardTuna: number;
  rewardTags: number;
}

export interface SaveData {
  version: number;
  dogTags: number;
  tunaCans: number;
  bestWave: number;
  selectedTier: WorldTierId;
  unlockedTier: WorldTierId;
  tierBestWaves: Record<WorldTierId, number>;
  claimedMilestones: string[];
  discoveredDogs: DogKind[];
  claimedBestiary: DogKind[];
  dailySiegeDate: string;
  dailySiegeBestWave: number;
  dailySiegeClaimedDate: string;
  totalRuns: number;
  totalKills: number;
  unlockedSlots: number;
  equippedSquad: (string | null)[];
  ownedCats: Record<string, OwnedCatState>;
  selectedCommander: CommanderId;
  unlockedCommanders: CommanderId[];
  permUpgrades: PermUpgrades;
  adsRemoved: boolean;
  starterPackBought: boolean;
  starterCrownOwned: boolean;
  freeTunaAdDate: string;
  freeTunaAdCount: number;
  hasUsedRally: boolean;
  muted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  hapticsEnabled: boolean;
  language?: 'en' | 'ja' | 'ko' | 'zh' | 'de' | 'es';
  adoptedCount: number;
  pityCounter: number;
  missions: MissionProgress[];
  missionsCompleted: number;
  dailyDayIndex: number;
  lastDailyClaimDate: string;
  lastPatrolClaimAt: number;
}

export type GameScreen = 'title' | 'playing' | 'paused' | 'relic_draft' | 'defeat';

export type HubTab = 'upgrades' | 'squad' | 'missions' | 'shop' | 'patrol' | 'daily' | null;

export interface RunSummary {
  tierId: WorldTierId;
  isDailySiege: boolean;
  dailyMutatorName?: string;
  waveReached: number;
  isNewBest: boolean;
  kills: number;
  bossesSlain: number;
  durationSec: number;
  dogTagsEarned: number;
  tunaCansEarned: number;
  fishBonesEarned: number;
  relicsCollected: number;
  doubled: boolean;
  newlyUnlockedCommander: CommanderId | null;
  newlyUnlockedTier: WorldTierId | null;
}
