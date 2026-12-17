import {
  ActiveSynergy,
  CatDef,
  CommanderDef,
  CommanderId,
  DailyMutatorDef,
  DogDef,
  DogKind,
  GlobalAuraStat,
  MissionMetric,
  MissionProgress,
  OwnedCatState,
  Rarity,
  RelicDef,
  RelicId,
  SkillId,
  SynergyTag,
  UpgradeKey,
  WaveMilestoneDef,
  WorldTierDef,
  WorldTierId,
} from './types';

export const WORLD_TIERS: readonly WorldTierDef[] = [
  {
    id: 1,
    name: 'Meowdowlands',
    subtitle: 'Wild Catnip Blooms',
    hazardName: 'Wild Catnip Blooms',
    badgeColor: '#46b858',
    enemyHpMult: 1.0,
    enemyDmgMult: 1.0,
    rewardMult: 1.0,
    unlockWaveTarget: 0,
    patrolTagsPerHour: 24,
    patrolTunaPerHour: 6,
    theme: 'meadow',
  },
  {
    id: 2,
    name: 'Sunbeam Dunes',
    subtitle: '1.6× Loot · Dust Devils',
    hazardName: 'Sweeping Dust Devils',
    badgeColor: '#e69729',
    enemyHpMult: 1.75,
    enemyDmgMult: 1.4,
    rewardMult: 1.6,
    unlockWaveTarget: 10,
    patrolTagsPerHour: 42,
    patrolTunaPerHour: 10,
    theme: 'desert',
  },
  {
    id: 3,
    name: 'Frostpeak Glade',
    subtitle: '2.4× Loot · Frost Patches',
    hazardName: 'Blizzard Chill Patches',
    badgeColor: '#3a9ee8',
    enemyHpMult: 2.9,
    enemyDmgMult: 1.9,
    rewardMult: 2.4,
    unlockWaveTarget: 10,
    patrolTagsPerHour: 68,
    patrolTunaPerHour: 16,
    theme: 'frost',
  },
  {
    id: 4,
    name: 'Barkwood Citadel',
    subtitle: '3.6× Loot · Ember Meteors',
    hazardName: 'Ember Meteor Strikes',
    badgeColor: '#d93848',
    enemyHpMult: 4.6,
    enemyDmgMult: 2.6,
    rewardMult: 3.6,
    unlockWaveTarget: 10,
    patrolTagsPerHour: 105,
    patrolTunaPerHour: 24,
    theme: 'citadel',
  },
] as const;

export const WORLD_TIER_BY_ID: Record<WorldTierId, WorldTierDef> = Object.fromEntries(
  WORLD_TIERS.map((t) => [t.id, t])
) as Record<WorldTierId, WorldTierDef>;

export const WAVE_MILESTONES: readonly WaveMilestoneDef[] = [
  { id: 't1_w5', tierId: 1, wave: 5, rewardTuna: 12, rewardTags: 30 },
  { id: 't1_w10', tierId: 1, wave: 10, rewardTuna: 18, rewardTags: 50, unlocksNextTier: true },
  { id: 't1_w15', tierId: 1, wave: 15, rewardTuna: 28, rewardTags: 80 },
  { id: 't1_w25', tierId: 1, wave: 25, rewardTuna: 45, rewardTags: 130 },
  { id: 't2_w5', tierId: 2, wave: 5, rewardTuna: 18, rewardTags: 55 },
  { id: 't2_w10', tierId: 2, wave: 10, rewardTuna: 28, rewardTags: 85, unlocksNextTier: true },
  { id: 't2_w15', tierId: 2, wave: 15, rewardTuna: 42, rewardTags: 130 },
  { id: 't2_w25', tierId: 2, wave: 25, rewardTuna: 65, rewardTags: 210 },
  { id: 't3_w5', tierId: 3, wave: 5, rewardTuna: 28, rewardTags: 90 },
  { id: 't3_w10', tierId: 3, wave: 10, rewardTuna: 42, rewardTags: 140, unlocksNextTier: true },
  { id: 't3_w15', tierId: 3, wave: 15, rewardTuna: 65, rewardTags: 220 },
  { id: 't3_w25', tierId: 3, wave: 25, rewardTuna: 95, rewardTags: 340 },
  { id: 't4_w5', tierId: 4, wave: 5, rewardTuna: 45, rewardTags: 150 },
  { id: 't4_w10', tierId: 4, wave: 10, rewardTuna: 70, rewardTags: 240 },
  { id: 't4_w15', tierId: 4, wave: 15, rewardTuna: 110, rewardTags: 380 },
  { id: 't4_w25', tierId: 4, wave: 25, rewardTuna: 180, rewardTags: 600 },
] as const;

export const RARITY_META: Record<
  Rarity,
  { label: string; color: string; bg: string; weight: number; border: string }
> = {
  common: { label: 'Common', color: '#7b8a97', bg: '#eef2f5', weight: 38, border: '#9fb0be' },
  rare: { label: 'Rare', color: '#2b82d9', bg: '#e5f2ff', weight: 26, border: '#5aa6f5' },
  epic: { label: 'Epic', color: '#8e44d9', bg: '#f3e8ff', weight: 17, border: '#b275f0' },
  legendary: { label: 'Legendary', color: '#d98a16', bg: '#fff5dc', weight: 11, border: '#f5b83d' },
  mythic: { label: 'Mythic', color: '#e04f26', bg: '#ffebe3', weight: 6, border: '#ff7a52' },
  glorious: { label: 'Glorious', color: '#d91e5b', bg: '#ffe3ec', weight: 3, border: '#ff5286' },
};

export const COMMANDERS: readonly CommanderDef[] = [
  {
    id: 'smoky',
    name: 'Smoky',
    title: 'Bow Captain',
    desc: 'Rapid accurate bow shots.',
    weaponKind: 'bow',
    baseHp: 34,
    baseDamage: 6,
    baseAttackRange: 150,
    baseAttackDelay: 0.7,
    coatColor: '#6f7782',
    bellyColor: '#a2aab4',
    helmetColor: '#9aa4b0',
    tunicColor: '#8d5a2b',
    trimColor: '#f2b73b',
    projectileColor: '#ffd54f',
    unlockTunaCost: 0,
    unlockWaveMilestone: 0,
  },
  {
    id: 'frostwhisker',
    name: 'Frostwhisker',
    title: 'Ice Archmage',
    desc: 'Frost Bolts slow dogs by 35% in an icy burst.',
    weaponKind: 'frost',
    baseHp: 32,
    baseDamage: 6,
    baseAttackRange: 160,
    baseAttackDelay: 0.78,
    coatColor: '#dff2ff',
    bellyColor: '#ffffff',
    helmetColor: '#2d74c4',
    tunicColor: '#2c4f82',
    trimColor: '#7ae8ff',
    projectileColor: '#7ae8ff',
    unlockTunaCost: 55,
    unlockWaveMilestone: 10,
  },
  {
    id: 'boomer',
    name: 'Capt. Boomer',
    title: 'Mortar Cat',
    desc: 'Explosive Yarn Bombs with big AoE splash.',
    weaponKind: 'mortar',
    baseHp: 44,
    baseDamage: 11,
    baseAttackRange: 156,
    baseAttackDelay: 1.12,
    coatColor: '#e88b3a',
    bellyColor: '#ffe0ba',
    helmetColor: '#3f4752',
    tunicColor: '#a63329',
    trimColor: '#ffd24d',
    projectileColor: '#ff6b35',
    unlockTunaCost: 110,
    unlockWaveMilestone: 18,
  },
] as const;

export const COMMANDER_BY_ID: Record<CommanderId, CommanderDef> = Object.fromEntries(
  COMMANDERS.map((c) => [c.id, c])
) as Record<CommanderId, CommanderDef>;

export const CAT_ROSTER: readonly CatDef[] = [
  {
    id: 'zapper',
    name: 'Zapper',
    title: 'Bolt Scout',
    rarity: 'common',
    role: 'melee',
    synergyTag: 'swift',
    trait: 'swift',
    traitDesc: 'Ultra-fast sprint & snappy claw swipes',
    hatStyle: 'bandana',
    coatColor: '#f6d55c',
    bellyColor: '#fff4c2',
    accentColor: '#ff7b29',
    armorColor: '#486382',
    baseHp: 15,
    baseDamage: 5,
    attackRange: 30,
    attackDelay: 0.42,
    moveSpeed: 140,
    respawnTime: 10,
    scale: 0.94,
    auraStat: 'squadSpeed',
    auraPerStar: 3,
    auraLabel: 'Global Squad Speed',
  },
  {
    id: 'marmalade',
    name: 'Marmalade',
    title: 'Yarn Slinger',
    rarity: 'common',
    role: 'ranged',
    synergyTag: 'ranged',
    trait: 'ranged',
    traitDesc: 'Lobs snappy orange yarnballs from afar',
    hatStyle: 'hood',
    coatColor: '#f08c3a',
    bellyColor: '#ffe0ba',
    accentColor: '#4c9c50',
    armorColor: '#5c7c40',
    projectileColor: '#ff9636',
    baseHp: 12,
    baseDamage: 4,
    attackRange: 126,
    attackDelay: 0.76,
    moveSpeed: 78,
    respawnTime: 13,
    scale: 0.96,
    auraStat: 'heroDmg',
    auraPerStar: 4,
    auraLabel: 'Global Keep Damage',
  },
  {
    id: 'skye',
    name: 'Skye',
    title: 'Broadsword Cat',
    rarity: 'common',
    role: 'melee',
    synergyTag: 'tank',
    trait: 'reach',
    traitDesc: 'Extended blade reach & sturdy chainmail',
    hatStyle: 'viking',
    coatColor: '#77c5eb',
    bellyColor: '#d7f1ff',
    accentColor: '#2a6c9e',
    armorColor: '#4c7399',
    baseHp: 19,
    baseDamage: 6,
    attackRange: 38,
    attackDelay: 0.6,
    moveSpeed: 106,
    respawnTime: 14,
    scale: 1.0,
    auraStat: 'heroHp',
    auraPerStar: 5,
    auraLabel: 'Global Keep HP',
  },
  {
    id: 'snowclaw',
    name: 'Snowclaw',
    title: 'Frost Flurry',
    rarity: 'rare',
    role: 'melee',
    synergyTag: 'swift',
    trait: 'flurry',
    traitDesc: 'Blazing twin-claw flurry shreds swarms',
    hatStyle: 'ears',
    coatColor: '#f2f6fa',
    bellyColor: '#ffffff',
    accentColor: '#4db8e8',
    armorColor: '#3f769e',
    baseHp: 20,
    baseDamage: 6,
    attackRange: 32,
    attackDelay: 0.35,
    moveSpeed: 118,
    respawnTime: 14,
    scale: 0.98,
    auraStat: 'squadAtkSpd',
    auraPerStar: 4,
    auraLabel: 'Global Squad Atk Spd',
  },
  {
    id: 'pinky',
    name: 'Pinky',
    title: 'Hammer Paws',
    rarity: 'rare',
    role: 'melee',
    synergyTag: 'tank',
    trait: 'heavy',
    traitDesc: 'Crushing heavy blows against tough hounds',
    hatStyle: 'horned',
    coatColor: '#f28cb1',
    bellyColor: '#ffd9e8',
    accentColor: '#b8376c',
    armorColor: '#7d3a58',
    baseHp: 23,
    baseDamage: 10,
    attackRange: 34,
    attackDelay: 0.72,
    moveSpeed: 98,
    respawnTime: 15,
    scale: 1.03,
    auraStat: 'squadDmg',
    auraPerStar: 5,
    auraLabel: 'Global Squad Damage',
  },
  {
    id: 'choco',
    name: 'Choco',
    title: 'Cocoa Marksman',
    rarity: 'rare',
    role: 'ranged',
    synergyTag: 'ranged',
    trait: 'sniper',
    traitDesc: 'Long-range high-velocity cocoa bolts',
    hatStyle: 'beret',
    coatColor: '#8c5a3c',
    bellyColor: '#d9b59c',
    accentColor: '#e8b04a',
    armorColor: '#5c3c28',
    projectileColor: '#8f4f28',
    baseHp: 16,
    baseDamage: 7,
    attackRange: 148,
    attackDelay: 0.66,
    moveSpeed: 82,
    respawnTime: 15,
    scale: 0.98,
    auraStat: 'heroRange',
    auraPerStar: 3,
    auraLabel: 'Global Watch Range',
  },
  {
    id: 'azure',
    name: 'Azure',
    title: 'Bastion Knight',
    rarity: 'epic',
    role: 'melee',
    synergyTag: 'tank',
    trait: 'knockback',
    traitDesc: 'Shield bash shoves incoming dogs backward',
    hatStyle: 'knight',
    coatColor: '#4772d6',
    bellyColor: '#bdd1ff',
    accentColor: '#ffd24d',
    armorColor: '#3b4e7a',
    baseHp: 34,
    baseDamage: 9,
    attackRange: 35,
    attackDelay: 0.7,
    moveSpeed: 100,
    respawnTime: 17,
    scale: 1.08,
    auraStat: 'squadHp',
    auraPerStar: 6,
    auraLabel: 'Global Squad HP',
  },
  {
    id: 'inky',
    name: 'Inky',
    title: 'Shadow Ninja',
    rarity: 'legendary',
    role: 'melee',
    synergyTag: 'swift',
    trait: 'crit',
    traitDesc: '30% deadly critical strikes (2.2× damage)',
    hatStyle: 'ninja',
    coatColor: '#373b4a',
    bellyColor: '#676d82',
    accentColor: '#e84359',
    armorColor: '#252836',
    baseHp: 30,
    baseDamage: 11,
    attackRange: 35,
    attackDelay: 0.5,
    moveSpeed: 132,
    respawnTime: 18,
    scale: 1.02,
    auraStat: 'globalCrit',
    auraPerStar: 3,
    auraLabel: 'Global Crit Chance',
  },
  {
    id: 'ichigo',
    name: 'Ichigo',
    title: 'Berry Arcanist',
    rarity: 'legendary',
    role: 'ranged',
    synergyTag: 'ranged',
    trait: 'splash',
    traitDesc: 'Explosive berry furballs hit clusters of dogs',
    hatStyle: 'wizard',
    coatColor: '#ff7096',
    bellyColor: '#ffd6e2',
    accentColor: '#ffde59',
    armorColor: '#7a2e68',
    projectileColor: '#ff4d88',
    baseHp: 23,
    baseDamage: 10,
    attackRange: 140,
    attackDelay: 0.9,
    moveSpeed: 86,
    respawnTime: 19,
    scale: 1.02,
    auraStat: 'skillPower',
    auraPerStar: 6,
    auraLabel: 'Global Skill Power',
  },
  {
    id: 'tangy',
    name: 'Tangy',
    title: 'Sunblade Paladin',
    rarity: 'mythic',
    role: 'melee',
    synergyTag: 'tank',
    trait: 'cleave',
    traitDesc: 'Wide sweeping cleave strikes multiple foes',
    hatStyle: 'paladin',
    coatColor: '#ff9d2e',
    bellyColor: '#ffe7b3',
    accentColor: '#ff3b3b',
    armorColor: '#d99a26',
    baseHp: 46,
    baseDamage: 14,
    attackRange: 40,
    attackDelay: 0.6,
    moveSpeed: 110,
    respawnTime: 20,
    scale: 1.12,
    auraStat: 'tagGain',
    auraPerStar: 6,
    auraLabel: 'Global Dog Tag Bonus',
  },
  {
    id: 'latte',
    name: 'Latte',
    title: 'Royal Juggernaut',
    rarity: 'glorious',
    role: 'melee',
    synergyTag: 'tank',
    trait: 'juggernaut',
    traitDesc: 'Colossal royal tank — shockwave slam every 3rd hit',
    hatStyle: 'crown',
    coatColor: '#f3d9b8',
    bellyColor: '#fff7eb',
    accentColor: '#e83865',
    armorColor: '#c9883a',
    baseHp: 72,
    baseDamage: 18,
    attackRange: 42,
    attackDelay: 0.82,
    moveSpeed: 98,
    respawnTime: 22,
    scale: 1.2,
    auraStat: 'tunaGain',
    auraPerStar: 6,
    auraLabel: 'Global Tuna Can Bonus',
  },
] as const;

export const CAT_BY_ID: Record<string, CatDef> = Object.fromEntries(
  CAT_ROSTER.map((c) => [c.id, c])
);

export const SYNERGY_INFO: Record<
  SynergyTag,
  { name: string; color: string; desc1: string; desc2: string }
> = {
  ranged: {
    name: 'Yarn Artillery',
    color: '#ff9636',
    desc1: '+20% Proj Speed & Splash',
    desc2: '+35% Proj Speed & Splash',
  },
  swift: {
    name: 'Zoomie Pack',
    color: '#3ec96e',
    desc1: '+18% Move Spd & +12% Crit',
    desc2: '+30% Move Spd & +22% Crit',
  },
  tank: {
    name: 'Fur Wall',
    color: '#3ea4f5',
    desc1: '+25% Squad HP & Armor',
    desc2: '+45% Squad HP & Armor',
  },
};

export function computeActiveSynergies(
  equippedSquad: (string | null)[],
  unlockedSlots: number
): ActiveSynergy[] {
  const counts: Record<SynergyTag, number> = { ranged: 0, swift: 0, tank: 0 };
  for (let i = 0; i < unlockedSlots; i++) {
    const id = equippedSquad[i];
    if (!id) continue;
    const def = CAT_BY_ID[id];
    if (def) counts[def.synergyTag] += 1;
  }
  const active: ActiveSynergy[] = [];
  for (const tag of ['ranged', 'swift', 'tank'] as SynergyTag[]) {
    if (counts[tag] >= 2) {
      const tier: 1 | 2 = counts[tag] >= 3 ? 2 : 1;
      const meta = SYNERGY_INFO[tag];
      active.push({
        tag,
        name: meta.name,
        count: counts[tag],
        tier,
        desc: tier === 2 ? meta.desc2 : meta.desc1,
        color: meta.color,
      });
    }
  }
  return active;
}

export const ASCEND_SHARD_COSTS = [0, 1, 2, 4, 6] as const;
export const MAX_CAT_STARS = 5;

export function getShardsForNextStar(currentStars: number): number {
  if (currentStars >= MAX_CAT_STARS) return 0;
  return ASCEND_SHARD_COSTS[Math.max(1, Math.min(4, currentStars))] || 1;
}

export function computeGlobalAuras(
  ownedCats: Record<string, OwnedCatState>
): Record<GlobalAuraStat, number> {
  const totals: Record<GlobalAuraStat, number> = {
    squadSpeed: 0,
    heroDmg: 0,
    heroHp: 0,
    squadAtkSpd: 0,
    squadDmg: 0,
    heroRange: 0,
    squadHp: 0,
    globalCrit: 0,
    skillPower: 0,
    tagGain: 0,
    tunaGain: 0,
  };
  for (const state of Object.values(ownedCats)) {
    const def = CAT_BY_ID[state.id];
    if (!def) continue;
    const stars = Math.max(1, state.stars || 1);
    totals[def.auraStat] += def.auraPerStar * stars;
  }
  return totals;
}

export const PATROL_MAX_HOURS = 12;
export const PATROL_MIN_MINUTES = 1;

export function calculatePatrolLoot(
  unlockedTier: WorldTierId,
  lastClaimAtMs: number,
  nowMs: number,
  ownedCats: Record<string, OwnedCatState>
): { minutes: number; capped: boolean; tags: number; tuna: number; ready: boolean } {
  const elapsedMin = Math.max(0, (nowMs - lastClaimAtMs) / 60_000);
  const maxMin = PATROL_MAX_HOURS * 60;
  const clampedMin = Math.min(maxMin, elapsedMin);
  const hours = clampedMin / 60;
  const tier = WORLD_TIER_BY_ID[unlockedTier];
  const auras = computeGlobalAuras(ownedCats);
  const tags = Math.floor(hours * tier.patrolTagsPerHour * (1 + auras.tagGain / 100));
  const tuna = Math.floor(hours * tier.patrolTunaPerHour * (1 + auras.tunaGain / 100));
  return {
    minutes: Math.floor(clampedMin),
    capped: elapsedMin >= maxMin,
    tags: Math.max(clampedMin >= PATROL_MIN_MINUTES ? 1 : 0, tags),
    tuna: Math.max(clampedMin >= 5 ? 1 : 0, tuna),
    ready: clampedMin >= PATROL_MIN_MINUTES,
  };
}

export const DOG_DEFS: Record<DogKind, DogDef> = {
  grunt: {
    kind: 'grunt',
    name: 'Bulldog Grunt',
    blurb: 'Sturdy frontline brawler marching straight for the Keep.',
    coatColor: '#d99b66',
    muzzleColor: '#f2cfa8',
    armorColor: '#d95b26',
    accentColor: '#7a8796',
    minWave: 1,
    weight: 40,
    baseHp: 11,
    baseDamage: 2,
    attackRange: 26,
    attackDelay: 1.05,
    moveSpeed: 40,
    radius: 17,
    fishBones: 3,
    dogTagChance: 0.34,
    dogTagAmount: 1,
    tunaChance: 0.14,
    tunaAmount: 1,
  },
  chihuahua: {
    kind: 'chihuahua',
    name: 'Chihuahua Pack',
    blurb: 'Chaotic swarm of tiny ankle-biters. Great fodder for AoE!',
    coatColor: '#e8c48e',
    muzzleColor: '#fff0d6',
    armorColor: '#e0533c',
    accentColor: '#ffd54f',
    minWave: 2,
    weight: 18,
    baseHp: 4,
    baseDamage: 1,
    attackRange: 20,
    attackDelay: 0.72,
    moveSpeed: 74,
    radius: 11,
    fishBones: 1,
    dogTagChance: 0.16,
    dogTagAmount: 1,
    tunaChance: 0.06,
    tunaAmount: 1,
    swarmCount: 5,
  },
  dasher: {
    kind: 'dasher',
    name: 'Dachshund Dasher',
    blurb: 'Low-slung speedster that rushes flanks at high velocity.',
    coatColor: '#b56338',
    muzzleColor: '#e3a87c',
    armorColor: '#3a7a5c',
    accentColor: '#f2c249',
    minWave: 2,
    weight: 22,
    baseHp: 8,
    baseDamage: 2,
    attackRange: 24,
    attackDelay: 0.85,
    moveSpeed: 64,
    radius: 14,
    fishBones: 3,
    dogTagChance: 0.32,
    dogTagAmount: 1,
    tunaChance: 0.14,
    tunaAmount: 1,
  },
  poodle: {
    kind: 'poodle',
    name: 'Poodle Lobber',
    blurb: 'Keeps its distance and hurls spinning Dog Bones at your Keep.',
    coatColor: '#f0e6f5',
    muzzleColor: '#ffffff',
    armorColor: '#8f47a8',
    accentColor: '#ff7eb6',
    minWave: 3,
    weight: 19,
    baseHp: 13,
    baseDamage: 3,
    attackRange: 135,
    attackDelay: 2.1,
    moveSpeed: 36,
    radius: 16,
    fishBones: 5,
    dogTagChance: 0.44,
    dogTagAmount: 2,
    tunaChance: 0.18,
    tunaAmount: 1,
    isRanged: true,
  },
  raider: {
    kind: 'raider',
    name: 'Hound Raider',
    blurb: 'Armored skirmisher with tough hide and heavy swings.',
    coatColor: '#7d6b5d',
    muzzleColor: '#c2b3a6',
    armorColor: '#7a2f3b',
    accentColor: '#d99f38',
    minWave: 4,
    weight: 20,
    baseHp: 22,
    baseDamage: 4,
    attackRange: 28,
    attackDelay: 1.0,
    moveSpeed: 46,
    radius: 18,
    fishBones: 5,
    dogTagChance: 0.46,
    dogTagAmount: 2,
    tunaChance: 0.2,
    tunaAmount: 1,
  },
  medic: {
    kind: 'medic',
    name: 'St. Bernard Medic',
    blurb: 'Carries a rescue keg and pulses healing rings to nearby dogs. Focus first!',
    coatColor: '#c97a4b',
    muzzleColor: '#fff5e6',
    armorColor: '#2e8f58',
    accentColor: '#ffffff',
    minWave: 4,
    weight: 14,
    baseHp: 24,
    baseDamage: 2,
    attackRange: 112,
    attackDelay: 1.4,
    moveSpeed: 34,
    radius: 19,
    fishBones: 7,
    dogTagChance: 0.58,
    dogTagAmount: 2,
    tunaChance: 0.24,
    tunaAmount: 1,
    isMedic: true,
  },
  drummer: {
    kind: 'drummer',
    name: 'Pug War-Drummer',
    blurb: 'Bangs a war drum that gives nearby hounds +45% movement haste!',
    coatColor: '#e0c097',
    muzzleColor: '#423630',
    armorColor: '#c97a16',
    accentColor: '#ffe066',
    minWave: 5,
    weight: 13,
    baseHp: 19,
    baseDamage: 2,
    attackRange: 120,
    attackDelay: 1.5,
    moveSpeed: 38,
    radius: 16,
    fishBones: 7,
    dogTagChance: 0.58,
    dogTagAmount: 2,
    tunaChance: 0.24,
    tunaAmount: 1,
    isDrummer: true,
  },
  shield: {
    kind: 'shield',
    name: 'Mastiff Shield',
    blurb: 'Heavy tower-shield tank that resists knockback.',
    coatColor: '#5c5552',
    muzzleColor: '#9c928c',
    armorColor: '#3f536e',
    accentColor: '#d4dbe3',
    minWave: 5,
    weight: 15,
    baseHp: 46,
    baseDamage: 6,
    attackRange: 30,
    attackDelay: 1.35,
    moveSpeed: 31,
    radius: 21,
    fishBones: 8,
    dogTagChance: 0.65,
    dogTagAmount: 3,
    tunaChance: 0.28,
    tunaAmount: 2,
  },
  sapper: {
    kind: 'sapper',
    name: 'Corgi Sapper',
    blurb: 'Carries a lit sausage keg! Kill before the red blast ring fills.',
    coatColor: '#e8983e',
    muzzleColor: '#fff2db',
    armorColor: '#c92a2a',
    accentColor: '#ffca3a',
    minWave: 6,
    weight: 14,
    baseHp: 14,
    baseDamage: 12,
    attackRange: 34,
    attackDelay: 1.0,
    moveSpeed: 68,
    radius: 15,
    fishBones: 7,
    dogTagChance: 0.55,
    dogTagAmount: 2,
    tunaChance: 0.24,
    tunaAmount: 1,
    isSapper: true,
  },
  burrower: {
    kind: 'burrower',
    name: 'Shiba Burrower',
    blurb: 'Tunnels underground past your outer defenses and pops up inside the ring!',
    coatColor: '#e08b3c',
    muzzleColor: '#fff6e3',
    armorColor: '#4c382a',
    accentColor: '#ff6b4a',
    minWave: 6,
    weight: 14,
    baseHp: 18,
    baseDamage: 5,
    attackRange: 25,
    attackDelay: 0.85,
    moveSpeed: 54,
    radius: 16,
    fishBones: 7,
    dogTagChance: 0.58,
    dogTagAmount: 2,
    tunaChance: 0.24,
    tunaAmount: 1,
    isBurrower: true,
  },
  treasure: {
    kind: 'treasure',
    name: 'Treasure Husky',
    blurb: 'Rare sparkling loot-runner! Intercept before it escapes for massive Tuna & Tags!',
    coatColor: '#ffe066',
    muzzleColor: '#fffdf2',
    armorColor: '#ff962b',
    accentColor: '#29b6f6',
    minWave: 3,
    weight: 0,
    baseHp: 34,
    baseDamage: 0,
    attackRange: 0,
    attackDelay: 99,
    moveSpeed: 72,
    radius: 18,
    fishBones: 28,
    dogTagChance: 1.0,
    dogTagAmount: 12,
    tunaChance: 1.0,
    tunaAmount: 8,
    isTreasure: true,
  },
  boss_barkus: {
    kind: 'boss_barkus',
    name: 'Chieftain Barkus',
    blurb: 'Armored bulldog warlord with a devastating telegraphed Ground Slam.',
    coatColor: '#8c3b2b',
    muzzleColor: '#d99b7e',
    armorColor: '#33292a',
    accentColor: '#ffbe33',
    minWave: 5,
    weight: 0,
    baseHp: 205,
    baseDamage: 12,
    attackRange: 38,
    attackDelay: 1.55,
    moveSpeed: 26,
    radius: 30,
    fishBones: 40,
    dogTagChance: 1.0,
    dogTagAmount: 15,
    tunaChance: 1.0,
    tunaAmount: 10,
    isBoss: true,
  },
  boss_poodle: {
    kind: 'boss_poodle',
    name: 'Baron Von Poodle',
    blurb: 'Royal artillery hound firing 3-Bone volleys while summoning Dashers.',
    coatColor: '#f7ecff',
    muzzleColor: '#ffffff',
    armorColor: '#5e2485',
    accentColor: '#ffde59',
    minWave: 10,
    weight: 0,
    baseHp: 230,
    baseDamage: 10,
    attackRange: 132,
    attackDelay: 2.1,
    moveSpeed: 24,
    radius: 28,
    fishBones: 52,
    dogTagChance: 1.0,
    dogTagAmount: 20,
    tunaChance: 1.0,
    tunaAmount: 14,
    isBoss: true,
    isRanged: true,
  },
  boss_rex: {
    kind: 'boss_rex',
    name: 'Dreadhound Rex',
    blurb: 'Colossal iron juggernaut with towering armor and bone-shaking slams.',
    coatColor: '#3d3940',
    muzzleColor: '#857d8a',
    armorColor: '#212736',
    accentColor: '#ff4d5a',
    minWave: 15,
    weight: 0,
    baseHp: 310,
    baseDamage: 16,
    attackRange: 42,
    attackDelay: 1.45,
    moveSpeed: 28,
    radius: 33,
    fishBones: 70,
    dogTagChance: 1.0,
    dogTagAmount: 28,
    tunaChance: 1.0,
    tunaAmount: 18,
    isBoss: true,
  },
};

export const DOG_ORDER: readonly DogKind[] = [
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
  'treasure',
  'boss_barkus',
  'boss_poodle',
  'boss_rex',
];

export const BESTIARY_REWARD_TUNA = 5;

export const RELIC_POOL: readonly RelicDef[] = [
  { id: 'twin_quiver', name: 'Twin Volley', icon: '🏹', rarity: 'legendary', desc: 'Commander fires +1 extra projectile per shot!', maxStacks: 3 },
  { id: 'ricochet_yarn', name: 'Ricochet Yarn', icon: '🧶', rarity: 'epic', desc: 'All friendly projectiles bounce to +1 nearby dog!', maxStacks: 3 },
  { id: 'static_collar', name: 'Static Collar', icon: '⚡', rarity: 'legendary', desc: 'Every 3rd Commander hit zaps 3 dogs with Chain Lightning!', maxStacks: 3 },
  { id: 'vampiric_purr', name: 'Vampiric Purr', icon: '💖', rarity: 'rare', desc: 'Every 6 dog kills heals the Keep for +5% Max HP!', maxStacks: 3 },
  { id: 'golden_fishbowl', name: 'Golden Fishbowl', icon: '🐠', rarity: 'rare', desc: '+35% Fish Bones & +25% Dog Tag drops this run!', maxStacks: 3 },
  { id: 'catnip_overdose', name: 'Catnip Overdose', icon: '🌿', rarity: 'epic', desc: 'All 3 Active Skill cooldowns recharge 22% faster!', maxStacks: 3 },
  { id: 'iron_bastion', name: 'Thorny Bastion', icon: '🛡️', rarity: 'rare', desc: 'Keep takes 22% less damage & reflects thorns!', maxStacks: 3 },
  { id: 'pack_alpha', name: 'Pack Alpha', icon: '👑', rarity: 'epic', desc: 'All Pawtectors gain +30% Damage & +25% Max HP!', maxStacks: 4 },
  { id: 'bouncing_bell', name: 'Rally Shockbell', icon: '🔔', rarity: 'rare', desc: 'Rally Flag blasts dogs back & buffs nearby cats +35% ATK!', maxStacks: 2 },
  { id: 'yarn_saws', name: 'Orbiting Yarn Saws', icon: '🌀', rarity: 'legendary', desc: '2 spinning yarn sawblades orbit the Keep slicing approaching dogs! (+1 saw/stack)', maxStacks: 3 },
  { id: 'rally_thunder', name: 'Thunder Flag', icon: '🌩️', rarity: 'epic', desc: 'Planting Rally Flag calls a lightning bolt blasting dogs in 85px!', maxStacks: 3 },
  { id: 'frost_nova', name: 'Frostbite Collar', icon: '❄️', rarity: 'rare', desc: 'Every 5th kill triggers a chilling Frost Nova damaging nearby dogs!', maxStacks: 3 },
  { id: 'explosive_yarn', name: 'Pyro Yarn', icon: '💥', rarity: 'epic', desc: 'Defeated dogs explode in a fiery chain-blast dealing 35% Max HP!', maxStacks: 3 },
  { id: 'mega_cat', name: 'Titan Catnip', icon: '🦁', rarity: 'legendary', desc: 'Pawtectors grow +30% bigger with +40% DMG & crit shockwaves!', maxStacks: 2 },
  { id: 'laser_drone', name: 'Auto-Laser Turret', icon: '🔴', rarity: 'epic', desc: 'Every 7s the Keep sweeps a scorching laser beam across nearby dogs!', maxStacks: 3 },
  { id: 'bounty_magnet', name: 'Lucky Cat Bell', icon: '🍀', rarity: 'rare', desc: 'At 5×+ Combo: +40% Fish Bones, +30% Tags & +15% Attack Speed!', maxStacks: 2 },
] as const;

export const RELIC_BY_ID: Record<RelicId, RelicDef> = Object.fromEntries(
  RELIC_POOL.map((r) => [r.id, r])
) as Record<RelicId, RelicDef>;

export interface SkillDef {
  id: SkillId;
  name: string;
  shortName: string;
  cooldown: number;
  color: string;
  hotkey: string;
  desc: string;
}

export const SKILLS: readonly SkillDef[] = [
  { id: 'catnip', name: 'Catnip Frenzy', shortName: 'Catnip', cooldown: 16, color: '#3ec96e', hotkey: '1', desc: '6s Zoomies: +75% Atk Spd & +50% Move Spd' },
  { id: 'barrage', name: 'Yarn Barrage', shortName: 'Barrage', cooldown: 12, color: '#f5a623', hotkey: '2', desc: 'Radial volley of 10 piercing golden furballs' },
  { id: 'roar', name: 'Rally Roar', shortName: 'Roar', cooldown: 20, color: '#3ea4f5', hotkey: '3', desc: 'Heal 35% HP, revive KO cats & shove dogs back' },
] as const;

export interface UpgradeMeta {
  key: UpgradeKey;
  label: string;
  shortLabel: string;
  group: 'hero' | 'squad' | 'economy';
  inRun: boolean;
  icon: string;
  desc: string;
}

export const UPGRADE_META: readonly UpgradeMeta[] = [
  { key: 'damage', label: 'Keep Damage', shortLabel: 'Damage', group: 'hero', inRun: true, icon: '⚔️', desc: '+3 Commander ATK' },
  { key: 'health', label: 'Keep Health', shortLabel: 'Max HP', group: 'hero', inRun: true, icon: '❤️', desc: '+10 Keep HP & Heal' },
  { key: 'attackSpeed', label: 'Fire Rate', shortLabel: 'Atk Spd', group: 'hero', inRun: true, icon: '⚡', desc: '+9% Attack Speed' },
  { key: 'attackRange', label: 'Watch Range', shortLabel: 'Range', group: 'hero', inRun: true, icon: '🎯', desc: '+6% Perimeter Ring' },
  { key: 'squadSpeed', label: 'Zoomie Paws', shortLabel: 'Cat Spd', group: 'squad', inRun: true, icon: '🐾', desc: '+8% Squad Move Speed' },
  { key: 'squadRespawn', label: 'Catnap Recovery', shortLabel: 'Respawn', group: 'squad', inRun: true, icon: '💤', desc: '-8% Cat KO Respawn' },
  { key: 'bonusFish', label: 'Fish Bone Loot', shortLabel: '+Bones', group: 'economy', inRun: false, icon: '🐟', desc: '+1 Fish Bone / Dog' },
  { key: 'bonusTags', label: 'Dog Tag Bounty', shortLabel: '+Tags', group: 'economy', inRun: false, icon: '🏷️', desc: '+15% Dog Tag Drops' },
  { key: 'bonusTuna', label: 'Tuna Forager', shortLabel: '+Tuna', group: 'economy', inRun: false, icon: '🥫', desc: '+12% Tuna Can Drops' },
] as const;

export const DAILY_REWARDS = [
  { day: 1, tuna: 10, tags: 25, label: 'Day 1 Treat' },
  { day: 2, tuna: 14, tags: 35, label: 'Day 2 Treat' },
  { day: 3, tuna: 18, tags: 50, label: 'Day 3 Treat' },
  { day: 4, tuna: 22, tags: 65, label: 'Day 4 Treat' },
  { day: 5, tuna: 28, tags: 85, label: 'Day 5 Treat' },
  { day: 6, tuna: 35, tags: 110, label: 'Day 6 Treat' },
  { day: 7, tuna: 55, tags: 180, label: 'Royal Feast!' },
] as const;

export const PITY_GUARANTEE_THRESHOLD = 5;
export const SLOT_UNLOCK_COSTS = [0, 0, 18, 38, 70, 120] as const;

export function getAdoptionCost(adoptedCount: number): number {
  return 15 + adoptedCount * 9;
}

export function getCatPermUpgradeCost(level: number): number {
  return 10 + level * 8;
}

export function getTempUpgradeCost(key: UpgradeKey, tempLevel: number, permLevel: number): number {
  const base = key === 'attackRange' ? 10 : 8;
  const effective = tempLevel + Math.floor(permLevel * 0.45);
  return Math.round(base + effective * 4.5 + Math.pow(tempLevel, 1.32) * 1.4);
}

export function getPermUpgradeCost(key: UpgradeKey, permLevel: number): number {
  const isEcon = key === 'bonusFish' || key === 'bonusTags' || key === 'bonusTuna';
  const base = isEcon ? 18 : 10;
  return Math.round(base + permLevel * (isEcon ? 13 : 7) + Math.pow(permLevel, 1.36) * 2.1);
}

export function getCatTempLevelCost(tempLevel: number, permLevel: number): number {
  return Math.round(12 + (tempLevel + permLevel) * 8 + tempLevel * tempLevel * 1.5);
}

export function rollRandomCat(guaranteeEpicPlus = false, excludeIds: string[] = []): CatDef {
  let pool = guaranteeEpicPlus
    ? CAT_ROSTER.filter(
        (c) =>
          c.rarity === 'epic' ||
          c.rarity === 'legendary' ||
          c.rarity === 'mythic' ||
          c.rarity === 'glorious'
      )
    : CAT_ROSTER.slice();
  if (excludeIds.length > 0) {
    const filtered = pool.filter((c) => !excludeIds.includes(c.id));
    if (filtered.length > 0) pool = filtered;
  }
  let total = 0;
  for (const c of pool) total += RARITY_META[c.rarity].weight;
  let r = Math.random() * total;
  for (const c of pool) {
    r -= RARITY_META[c.rarity].weight;
    if (r <= 0) return c;
  }
  return pool[0];
}

export function rollRelicChoices(
  currentStacks: Partial<Record<RelicId, number>>,
  count = 3,
  excludeIds: readonly RelicId[] = []
): RelicDef[] {
  const eligible = RELIC_POOL.filter((r) => (currentStacks[r.id] || 0) < r.maxStacks);
  if (excludeIds.length === 0) {
    return eligible.slice().sort(() => Math.random() - 0.5).slice(0, count);
  }
  const preferred = eligible
    .filter((r) => !excludeIds.includes(r.id))
    .sort(() => Math.random() - 0.5);
  if (preferred.length >= count) {
    return preferred.slice(0, count);
  }
  const fallback = eligible
    .filter((r) => excludeIds.includes(r.id))
    .sort(() => Math.random() - 0.5);
  return [...preferred, ...fallback].slice(0, count);
}

const MISSION_TEMPLATES: Array<{
  metric: MissionMetric;
  title: (t: number) => string;
  baseTarget: number;
  scale: number;
  tuna: number;
  tags: number;
}> = [
  { metric: 'kills', title: (t) => `Defeat ${t} Canine Invaders`, baseTarget: 25, scale: 15, tuna: 8, tags: 20 },
  { metric: 'waves', title: (t) => `Clear ${t} Battle Waves`, baseTarget: 4, scale: 3, tuna: 10, tags: 25 },
  { metric: 'rally', title: (t) => `Plant the Rally Flag ${t}×`, baseTarget: 4, scale: 3, tuna: 8, tags: 18 },
  { metric: 'skills', title: (t) => `Activate Hero Skills ${t}×`, baseTarget: 4, scale: 3, tuna: 9, tags: 20 },
  { metric: 'promotes', title: (t) => `Promote a Pawtector ★ ${t}×`, baseTarget: 1, scale: 1, tuna: 12, tags: 30 },
  { metric: 'bosses', title: (t) => `Defeat ${t} Canine Boss${t > 1 ? 'es' : ''}`, baseTarget: 1, scale: 1, tuna: 16, tags: 40 },
];

export function generateMission(seedIndex: number, excludeMetrics: MissionMetric[] = []): MissionProgress {
  const candidates = MISSION_TEMPLATES.filter((m) => !excludeMetrics.includes(m.metric));
  const pool = candidates.length > 0 ? candidates : MISSION_TEMPLATES;
  const tpl = pool[seedIndex % pool.length];
  const tier = Math.floor(seedIndex / MISSION_TEMPLATES.length);
  const target = tpl.baseTarget + tier * tpl.scale;
  return {
    id: `m_${seedIndex}_${tpl.metric}`,
    metric: tpl.metric,
    title: tpl.title(target),
    target,
    progress: 0,
    rewardTuna: tpl.tuna + tier * 3,
    rewardTags: tpl.tags + tier * 8,
  };
}

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const DAILY_MUTATORS: readonly DailyMutatorDef[] = [
  {
    id: 'chihuahua_stampede',
    name: 'Chihuahua Stampede',
    desc: 'Double Chihuahua swarms from Wave 1 · +60% Loot',
    badgeColor: '#e67e22',
    rewardMult: 1.6,
    targetWave: 8,
    rewardTuna: 25,
    rewardTags: 60,
  },
  {
    id: 'turbo_zoomies',
    name: 'Turbo Zoomies',
    desc: 'All cats & dogs move +40% faster · +50% Loot',
    badgeColor: '#2ecc71',
    rewardMult: 1.5,
    targetWave: 8,
    rewardTuna: 25,
    rewardTags: 60,
  },
  {
    id: 'boss_rush',
    name: 'Boss Rush',
    desc: 'Canine Bosses arrive every 3 Waves · +80% Loot',
    badgeColor: '#d93848',
    rewardMult: 1.8,
    targetWave: 8,
    rewardTuna: 30,
    rewardTags: 75,
  },
  {
    id: 'glass_cannon',
    name: 'Glass Cannon',
    desc: 'Cats, Keep & Dogs all deal 2× Damage · +60% Loot',
    badgeColor: '#9b59b6',
    rewardMult: 1.6,
    targetWave: 8,
    rewardTuna: 25,
    rewardTags: 60,
  },
  {
    id: 'relic_rain',
    name: 'Relic Rain',
    desc: 'Relic Draft every 2 Waves · +45% Loot',
    badgeColor: '#3a9ee8',
    rewardMult: 1.45,
    targetWave: 8,
    rewardTuna: 25,
    rewardTags: 60,
  },
] as const;

export function getTodayDailySiege(dateKey = getTodayKey()): {
  dateKey: string;
  mutator: DailyMutatorDef;
  featuredTierId: WorldTierId;
} {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const mutator = DAILY_MUTATORS[hash % DAILY_MUTATORS.length];
  const featuredTierId = (((hash >> 3) % 4) + 1) as WorldTierId;
  return { dateKey, mutator, featuredTierId };
}
