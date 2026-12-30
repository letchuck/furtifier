import { platformBridge } from '../platform/bridge';
import { telemetry } from '../platform/telemetry';
import { soundEngine } from './audio';
import {
  BESTIARY_REWARD_TUNA,
  CAT_BY_ID,
  CAT_ROSTER,
  COMMANDERS,
  DAILY_REWARDS,
  DOG_DEFS,
  DOG_ORDER,
  MAX_CAT_STARS,
  PATROL_MAX_HOURS,
  PITY_GUARANTEE_THRESHOLD,
  RARITY_META,
  RELIC_BY_ID,
  SKILLS,
  SLOT_UNLOCK_COSTS,
  SYNERGY_INFO,
  UPGRADE_META,
  WAVE_MILESTONES,
  WORLD_TIER_BY_ID,
  WORLD_TIERS,
  calculatePatrolLoot,
  computeActiveSynergies,
  generateMission,
  getAdoptionCost,
  getCatPermUpgradeCost,
  getPermUpgradeCost,
  getShardsForNextStar,
  getTempUpgradeCost,
  getTodayDailySiege,
  getTodayKey,
  rollRandomCat,
} from './data';
import { FurtifiedEngine, HudSnapshot } from './engine';
import {
  LANG_LABELS,
  LANG_ORDER,
  UiStringKey,
  getLang,
  locCatTrait,
  locCommander,
  locDog,
  locMissionTitle,
  locMutator,
  locRarity,
  locRelic,
  locSkill,
  locStoreProduct,
  locSynergyName,
  locSynergyTag,
  locTierName,
  locUpgrade,
  setLang,
  t,
} from './i18n';
import { IconName, ico } from './icons';
import {
  getCatPortraitDataUrl,
  getCommanderPortraitDataUrl,
  getDogPortraitDataUrl,
} from './renderer';
import {
  countAscendableCats,
  countClaimableBestiary,
  countClaimableMilestones,
  countClaimableMissions,
  scheduleSave,
} from './save';
import {
  FURTIFIED_STORE_PRODUCTS,
  FurtifiedStoreProduct,
  IAP_ID_REMOVE_ADS,
  IAP_ID_STARTER,
} from './store';
import {
  CatDef,
  HubTab,
  RelicId,
  SaveData,
  SkillId,
  TempUpgrades,
  UpgradeKey,
  WorldTierId,
} from './types';

const UPGRADE_ICONS: Record<UpgradeKey, IconName> = {
  damage: 'sword',
  health: 'heart',
  attackSpeed: 'bolt',
  attackRange: 'target',
  squadSpeed: 'paw',
  squadRespawn: 'zzz',
  bonusFish: 'fish',
  bonusTags: 'tag',
  bonusTuna: 'tuna',
};

const SKILL_ICONS: Record<SkillId, IconName> = {
  catnip: 'catnip',
  barrage: 'barrage',
  roar: 'roar',
};

const SKILL_SHORT_KEYS: Record<SkillId, UiStringKey> = {
  catnip: 'lblSkillCatnip',
  barrage: 'lblSkillBarrage',
  roar: 'lblSkillRoar',
};

const UPGRADE_SHORT_KEYS: Partial<Record<UpgradeKey, UiStringKey>> = {
  damage: 'lblUpgDmg',
  health: 'lblUpgHp',
  attackSpeed: 'lblUpgSpd',
  attackRange: 'lblUpgRng',
  squadSpeed: 'lblUpgPaw',
  squadRespawn: 'lblUpgNap',
};

const FREE_TUNA_DAILY_CAP = 3;

const RELIC_VISUALS: Record<RelicId, { icon: IconName; stat: string; short: string }> = {
  twin_quiver: { icon: 'target', stat: '+1 SHOT', short: 'Extra shot per volley' },
  ricochet_yarn: { icon: 'barrage', stat: 'BOUNCE +1', short: 'Shots ricochet to dogs' },
  static_collar: { icon: 'bolt', stat: '3× ZAP', short: 'Chain zap every 3rd hit' },
  vampiric_purr: { icon: 'heart', stat: '+5% HEAL', short: 'Heal Keep every 6 kills' },
  golden_fishbowl: { icon: 'fish', stat: '+35% LOOT', short: 'More Fish & Dog Tags' },
  catnip_overdose: { icon: 'catnip', stat: '-22% CD', short: 'Faster skill recharge' },
  iron_bastion: { icon: 'daily', stat: 'THORNS', short: '-22% dmg & thorns' },
  pack_alpha: { icon: 'squad', stat: '+30% CATS', short: 'Squad DMG & +25% HP' },
  bouncing_bell: { icon: 'roar', stat: 'FLAG +35%', short: 'Rally blasts & buffs' },
  yarn_saws: { icon: 'upgrades', stat: '2 SAWS', short: 'Spinning Keep blades' },
  rally_thunder: { icon: 'bolt', stat: 'ZAP FLAG', short: 'Rally calls lightning' },
  frost_nova: { icon: 'zzz', stat: 'FROST', short: 'Chill blast every 5 kills' },
  explosive_yarn: { icon: 'barrage', stat: '35% BOOM', short: 'Dogs explode on KO' },
  mega_cat: { icon: 'paw', stat: '+40% GIANT', short: 'Huge cats & shockwaves' },
  laser_drone: { icon: 'target', stat: 'LASER 7s', short: 'Keep sweeps laser beam' },
  bounty_magnet: { icon: 'tuna', stat: '5× LOOT', short: '+40% Fish at 5× combo' },
};

interface PlayHudRefs {
  catsKey: string;
  tierId: WorldTierId;
  relicKey: string;
  bossKey: string;
  lastHp: string;
  lastHpDanger: boolean;
  lastFish: string;
  lastTag: string;
  lastTuna: string;
  lastSpeed: number;
  lastWave: number;
  lastWavePct: number;
  lastKills: number;
  lastCombo: number;
  lastFrenzySec: number;
  lastLaserSec: number;
  lastBossVisible: boolean;
  lastToast: string;
  hpStat: HTMLElement;
  hpVal: HTMLElement;
  fishVal: HTMLElement;
  tagVal: HTMLElement;
  tunaVal: HTMLElement;
  spdBtn: HTMLButtonElement;
  waveNum: HTMLElement;
  waveFill: HTMLElement;
  waveKills: HTMLElement;
  comboPill: HTMLElement;
  frenzyPill: HTMLElement;
  relicStrip: HTMLElement;
  laserBanner: HTMLElement;
  bossBanner: HTMLElement;
  bossImg: HTMLImageElement;
  bossName: HTMLElement;
  toastEl: HTMLElement;
  keepBtns: Record<
    string,
    { btn: HTMLButtonElement; lvl: HTMLElement; cost: HTMLElement; lastKey: string }
  >;
  catBtns: Array<{
    slotIndex: number;
    btn: HTMLButtonElement;
    lvl: HTMLElement;
    stars: HTMLElement;
    cost: HTMLElement;
    lastKey: string;
  }>;
  skillBtns: Record<
    SkillId,
    { btn: HTMLButtonElement; cdNum: HTMLElement; lastKey: string }
  >;
}

export class FurtifiedUI {
  private root: HTMLElement;
  private engine: FurtifiedEngine;
  private save: SaveData;
  private hud: HudSnapshot | null = null;
  private activeHubTab: HubTab = null;
  private settingsOpen = false;
  private processedTxIds = new Set<string>();
  private bountySubTab: 'bounties' | 'milestones' | 'bestiary' = 'bounties';
  private squadSubTab: 'team' | 'leaders' | 'adopt' = 'team';
  private inspectedCatId: string | null = null;
  private selectedSlot = 0;
  private previewTier: WorldTierId;
  private revealCat: {
    cat: CatDef;
    isDuplicate: boolean;
    guaranteedPity: boolean;
    shardsNow: number;
    shardsNeeded: number;
  } | null = null;
  private toastText = '';
  private toastTimer: number | null = null;
  private lastRenderSignature = '';
  private playHud: PlayHudRefs | null = null;
  private defeatActionBusy = false;
  private shopActionBusy = false;

  constructor(root: HTMLElement, engine: FurtifiedEngine, save: SaveData) {
    this.root = root;
    this.engine = engine;
    this.save = save;
    this.previewTier = save.selectedTier;
  }

  public handleBackButton(): boolean {
    if (this.revealCat) {
      this.revealCat = null;
      this.forceRender();
      return true;
    }
    if (this.inspectedCatId) {
      this.inspectedCatId = null;
      this.forceRender();
      return true;
    }
    if (this.settingsOpen) {
      this.settingsOpen = false;
      this.forceRender();
      return true;
    }
    if (this.activeHubTab) {
      this.activeHubTab = null;
      this.forceRender();
      return true;
    }
    const screen = this.engine.getScreen();
    if (screen === 'playing') {
      this.engine.setManualPaused(true);
      return true;
    }
    if (screen === 'paused') {
      this.engine.setManualPaused(false);
      return true;
    }
    if (screen === 'defeat') {
      void this.engine.finalizeDefeatAndExit('camp');
      return true;
    }
    if (screen === 'relic_draft') {
      return true;
    }
    return false;
  }

  public handleTransactionUpdated(productId: string, transactionId?: string): void {
    if (transactionId && this.processedTxIds.has(transactionId)) return;
    const prod = FURTIFIED_STORE_PRODUCTS.find((p) => p.id === productId);
    if (!prod) return;

    if (prod.removesAds && this.save.adsRemoved) return;
    if (prod.isStarterBundle && (this.save.starterPackBought || this.save.starterCrownOwned)) return;
    if (prod.isConsumable && !transactionId) return;

    if (transactionId) this.processedTxIds.add(transactionId);
    if (prod.removesAds) this.save.adsRemoved = true;
    if (prod.isStarterBundle) {
      this.save.starterPackBought = true;
      this.save.starterCrownOwned = true;
    }
    if (prod.tunaGrant) this.save.tunaCans += prod.tunaGrant;
    if (prod.dogTagGrant) this.save.dogTags += prod.dogTagGrant;
    scheduleSave(this.save, true);
    soundEngine.play('adopt');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    this.showToast(t('unlockedBang', { name: locStoreProduct(prod.icon).title }));
    this.forceRender();
  }

  private bindInstantTap(btn: HTMLButtonElement, fn: () => void): void {
    let lastDown = 0;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      lastDown = performance.now();
      fn();
    });
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      // Fallback for keyboard / synthetic .click() without pointerdown
      if (performance.now() - lastDown > 350) {
        fn();
      }
    });
  }

  public updateHud(hud: HudSnapshot): void {
    this.hud = hud;
    if (hud.screen === 'playing' && !this.revealCat) {
      const catsKey = hud.cats.map((c) => `${c.slotIndex}:${c.catId}`).join(',');
      if (!this.playHud || this.playHud.catsKey !== catsKey || this.playHud.tierId !== hud.tierId) {
        this.mountPlayHud(hud, catsKey);
      }
      this.patchPlayHudInPlace(hud);
      return;
    }
    this.playHud = null;
    const sig = this.computeSignature(hud);
    if (sig === this.lastRenderSignature) return;
    this.lastRenderSignature = sig;
    this.render();
  }

  private isDailyClaimable(): boolean {
    return this.save.lastDailyClaimDate !== getTodayKey();
  }

  private computeSignature(h: HudSnapshot): string {
    if (h.screen === 'defeat') {
      return [
        'defeat',
        this.toastText,
        h.reviveAvailable ? 1 : 0,
        h.summary
          ? `${h.summary.waveReached}:${h.summary.kills}:${h.summary.dogTagsEarned}:${h.summary.tunaCansEarned}:${h.summary.doubled}:${h.summary.isNewBest}`
          : '',
      ].join('|');
    }
    if (h.screen === 'paused') {
      return [
        'paused',
        getLang(),
        this.toastText,
        this.save.muted ? 1 : 0,
        this.save.musicMuted ? 1 : 0,
        this.save.sfxMuted ? 1 : 0,
        this.save.hapticsEnabled ? 1 : 0,
      ].join('|');
    }
    if (h.screen === 'relic_draft') {
      return [
        'relic_draft',
        getLang(),
        h.wave,
        h.relicRerollUsed ? 1 : 0,
        h.relicDraftChoices.map((r) => `${r.id}:${h.relicStacks[r.id] || 0}`).join(','),
        this.toastText,
      ].join('|');
    }
    const cdStr = `${Math.ceil(h.skillCooldowns.catnip)}:${Math.ceil(h.skillCooldowns.barrage)}:${Math.ceil(h.skillCooldowns.roar)}`;
    const catsStr = h.cats
      .map((c) => `${c.catId}:${c.tempLevel}:${c.tier}:${c.alive ? 1 : 0}:${Math.ceil(c.respawnTimer)}`)
      .join(',');
    const upgStr = `${h.tempUpgrades.damage},${h.tempUpgrades.health},${h.tempUpgrades.attackSpeed},${h.tempUpgrades.attackRange},${h.tempUpgrades.squadSpeed},${h.tempUpgrades.squadRespawn}`;
    const relicStr = Object.entries(h.relicStacks)
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    const patrolMin = Math.floor((Date.now() - this.save.lastPatrolClaimAt) / 60_000);
    return [
      getLang(),
      h.screen,
      h.tierId,
      h.isDailySiege ? 1 : 0,
      this.previewTier,
      this.activeHubTab,
      this.settingsOpen ? 1 : 0,
      this.bountySubTab,
      this.squadSubTab,
      this.inspectedCatId || '',
      this.selectedSlot,
      this.revealCat?.cat.id || '',
      this.toastText,
      h.missionToast,
      h.wave,
      Math.round(h.waveProgress * 25),
      h.bossBannerTimer > 0 ? 1 : 0,
      h.heroHp,
      h.heroMaxHp,
      h.commanderId,
      h.fishBones,
      h.comboCount >= 5 ? h.comboCount : 0,
      Math.ceil(h.frenzyBoostRemaining),
      Math.ceil(h.laserRemaining),
      h.activeSynergies.map((s) => `${s.tag}${s.tier}`).join(','),
      this.save.dogTags,
      this.save.tunaCans,
      this.save.bestWave,
      this.save.selectedTier,
      this.save.unlockedTier,
      this.save.claimedMilestones.length,
      this.save.discoveredDogs.length,
      this.save.claimedBestiary.length,
      this.save.dailySiegeBestWave,
      this.save.dailySiegeClaimedDate,
      this.save.unlockedSlots,
      this.save.selectedCommander,
      this.save.unlockedCommanders.length,
      this.save.pityCounter,
      countClaimableMissions(this.save),
      countClaimableMilestones(this.save),
      countClaimableBestiary(this.save),
      countAscendableCats(this.save),
      this.isDailyClaimable() ? 1 : 0,
      patrolMin,
      this.save.muted ? 1 : 0,
      this.save.musicMuted ? 1 : 0,
      this.save.sfxMuted ? 1 : 0,
      this.save.hapticsEnabled ? 1 : 0,
      this.save.adsRemoved ? 1 : 0,
      this.save.starterPackBought ? 1 : 0,
      this.save.starterCrownOwned ? 1 : 0,
      this.save.freeTunaAdDate,
      this.save.freeTunaAdCount,
      h.speedMult,
      h.rallyActive ? 1 : 0,
      h.catnipRemaining > 0 ? 1 : 0,
      cdStr,
      upgStr,
      relicStr,
      h.relicDraftChoices.map((r) => r.id).join(','),
      h.relicRerollUsed ? 1 : 0,
      catsStr,
      h.reviveAvailable ? 1 : 0,
      h.summary ? `${h.summary.waveReached}:${h.summary.doubled}` : '',
    ].join('|');
  }

  private showToast(msg: string): void {
    this.toastText = msg;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastText = '';
      this.forceRender();
    }, 2400);
    this.forceRender();
  }

  public forceRender(): void {
    this.lastRenderSignature = '';
    if (this.hud) this.updateHud(this.hud);
  }

  private hasAffordablePermUpgrade(): number {
    let count = 0;
    for (const m of UPGRADE_META) {
      if (this.save.dogTags >= getPermUpgradeCost(m.key, this.save.permUpgrades[m.key])) count++;
    }
    return count;
  }

  private hasAffordableSquadAction(): boolean {
    if (countAscendableCats(this.save) > 0) return true;
    if (this.save.tunaCans >= getAdoptionCost(this.save.adoptedCount)) return true;
    if (
      this.save.unlockedSlots < 6 &&
      this.save.tunaCans >= SLOT_UNLOCK_COSTS[this.save.unlockedSlots]
    ) {
      return true;
    }
    return false;
  }

  private render(): void {
    const hud = this.hud;
    if (!hud) return;

    this.root.innerHTML = '';

    // 1. Full-Width Apple-Safe Warm Oak Top Banner (No Individual Nested Pills!)
    const topBanner = document.createElement('div');
    topBanner.className = 'top-banner ui-interactive';

    const topRow = document.createElement('div');
    topRow.className = 'top-banner-row';

    const currencies = document.createElement('div');
    currencies.className = 'banner-stats';

    if (hud.screen === 'playing' || hud.screen === 'paused' || hud.screen === 'relic_draft') {
      currencies.innerHTML = `
        <span class="bstat bstat--hp">${ico('heart', 24)}<span>${hud.heroHp}/${hud.heroMaxHp}</span></span>
        <span class="bstat">${ico('fish', 24)}<span>${hud.fishBones}</span></span>
        <span class="bstat">${ico('tag', 22)}<span>${this.save.dogTags}</span></span>
        <span class="bstat">${ico('tuna', 22)}<span>${this.save.tunaCans}</span></span>
      `;
    } else {
      const tagStat = document.createElement('span');
      tagStat.className = 'bstat';
      tagStat.innerHTML = `${ico('tag', 26)}<span>${this.save.dogTags}</span>`;
      currencies.appendChild(tagStat);

      const tunaBtn = document.createElement('button');
      tunaBtn.className = 'bstat bstat--btn';
      tunaBtn.innerHTML = `${ico('tuna', 26)}<span>${this.save.tunaCans}</span><b class="pill-plus">+</b>`;
      tunaBtn.onclick = () => {
        soundEngine.unlock();
        soundEngine.play('click');
        this.activeHubTab = 'shop';
        this.forceRender();
      };
      currencies.appendChild(tunaBtn);
    }

    const controls = document.createElement('div');
    controls.className = 'banner-controls';

    if (hud.screen === 'playing' || hud.screen === 'paused' || hud.screen === 'relic_draft') {
      const spdBtn = document.createElement('button');
      spdBtn.className = `banner-ctrl-btn ${hud.speedMult === 2 ? 'active' : ''}`;
      spdBtn.textContent = `${hud.speedMult}×`;
      spdBtn.title = 'Speed (X)';
      spdBtn.onclick = () => this.engine.toggleSpeed();
      controls.appendChild(spdBtn);

      const pauseBtn = document.createElement('button');
      pauseBtn.className = 'banner-ctrl-btn';
      pauseBtn.innerHTML = hud.screen === 'paused' ? ico('play', 16) : ico('pause', 16);
      pauseBtn.title = 'Pause';
      pauseBtn.onclick = () => this.engine.setManualPaused(hud.screen !== 'paused');
      controls.appendChild(pauseBtn);
    } else {
      const todaySiege = getTodayDailySiege();
      const dailyBestToday =
        this.save.dailySiegeDate === todaySiege.dateKey ? this.save.dailySiegeBestWave : 0;
      const dailyGoalReady =
        dailyBestToday >= todaySiege.mutator.targetWave &&
        this.save.dailySiegeClaimedDate !== todaySiege.dateKey;

      const dailyBtn = document.createElement('button');
      dailyBtn.className = 'sticker-btn sticker-btn--banner';
      dailyBtn.title = 'Daily Siege';
      dailyBtn.setAttribute('aria-label', 'Daily Siege');
      dailyBtn.innerHTML = `${ico('daily', 34)}${dailyGoalReady ? `<span class="badge-dot">!</span>` : ''}`;
      dailyBtn.onclick = () => {
        soundEngine.unlock();
        soundEngine.play('click');
        this.activeHubTab = 'daily';
        this.forceRender();
      };
      controls.appendChild(dailyBtn);

      const patrol = calculatePatrolLoot(
        this.save.unlockedTier,
        this.save.lastPatrolClaimAt,
        Date.now(),
        this.save.ownedCats
      );
      const patrolBtn = document.createElement('button');
      patrolBtn.className = 'sticker-btn sticker-btn--banner';
      patrolBtn.title = 'Patrol Chest';
      patrolBtn.setAttribute('aria-label', 'Patrol Chest');
      const showPatrolDot = patrol.ready && this.save.totalRuns >= 1;
      patrolBtn.innerHTML = `${ico('patrol', 34)}${showPatrolDot ? `<span class="badge-dot">!</span>` : ''}`;
      patrolBtn.onclick = () => {
        soundEngine.unlock();
        soundEngine.play('click');
        this.activeHubTab = 'patrol';
        this.forceRender();
      };
      controls.appendChild(patrolBtn);

      const muteBtn = document.createElement('button');
      muteBtn.className = 'banner-ctrl-btn';
      muteBtn.innerHTML = this.save.muted ? ico('soundOff', 18) : ico('soundOn', 18);
      muteBtn.title = 'Sound';
      muteBtn.onclick = () => {
        this.save.muted = !this.save.muted;
        soundEngine.setUserMuted(this.save.muted);
        if (!this.save.muted) {
          soundEngine.unlock();
          soundEngine.ensureBgmStarted();
          soundEngine.play('click');
        }
        scheduleSave(this.save, true);
        this.forceRender();
      };
      controls.appendChild(muteBtn);

      const settingsBtn = document.createElement('button');
      settingsBtn.className = 'banner-ctrl-btn';
      settingsBtn.innerHTML = ico('gear', 18);
      settingsBtn.title = t('settingsTitle');
      settingsBtn.setAttribute('aria-label', t('settingsTitle'));
      settingsBtn.onclick = () => {
        soundEngine.unlock();
        soundEngine.play('click');
        this.activeHubTab = null;
        this.settingsOpen = true;
        this.forceRender();
      };
      controls.appendChild(settingsBtn);
    }

    topRow.appendChild(currencies);
    topRow.appendChild(controls);
    topBanner.appendChild(topRow);

    if (hud.screen === 'playing' || hud.screen === 'paused' || hud.screen === 'relic_draft') {
      const waveTrack = document.createElement('div');
      waveTrack.className = 'top-wave-track';
      waveTrack.innerHTML = `
        <div class="top-wave-fill" style="width:${Math.round(hud.waveProgress * 100)}%"></div>
        <div class="top-wave-overlay">
          <span class="top-wave-lbl">${t('wave', { n: hud.wave })}</span>
          <span class="top-wave-right">${ico('dog', 14)} ${hud.kills}</span>
        </div>
      `;
      topBanner.appendChild(waveTrack);
    }

    this.root.appendChild(topBanner);

    // 2. Middle region
    if (hud.screen === 'title') {
      this.renderTitleOverlay();
    } else if (hud.screen === 'playing' || hud.screen === 'paused' || hud.screen === 'relic_draft') {
      const waveWrap = document.createElement('div');
      waveWrap.className = 'wave-wrap';

      const relicEntries = Object.entries(hud.relicStacks).filter(([, v]) => (v || 0) > 0);
      const synChips = hud.activeSynergies
        .map(
          (s) =>
            `<span class="synergy-chip" style="background:${s.color};" title="${s.desc}">${locSynergyName(s.tag)} ${s.tier === 2 ? 'II' : 'I'}</span>`
        )
        .join('');
      const relicChips = relicEntries
        .map(([id, cnt]) => {
          const r = RELIC_BY_ID[id as RelicId];
          return `<span class="relic-chip" title="${locRelic(r.id).name}">${r.icon}${cnt! > 1 ? `×${cnt}` : ''}</span>`;
        })
        .join('');
      const dailyChip = hud.isDailySiege
        ? `<span class="synergy-chip" style="background:#8e44ad;">${t('dailyChip', { name: locMutator(hud.dailyMutatorId, hud.dailyMutatorName, '').name })}</span>`
        : '';
      const relicHtml =
        dailyChip || synChips || relicChips
          ? `<div class="relic-strip">${dailyChip}${synChips}${relicChips}</div>`
          : '';

      const laserHtml =
        hud.laserRemaining > 0
          ? `<div class="laser-banner">${t('laserBanner', { s: Math.ceil(hud.laserRemaining) })}</div>`
          : '';

      waveWrap.innerHTML = `
        ${relicHtml}
        ${laserHtml}
        ${
          hud.bossBannerTimer > 0
            ? `<div class="boss-banner"><img class="boss-banner-img" src="${getDogPortraitDataUrl(hud.bossKind)}" alt="${hud.bossName}" /><span>${hud.bossName}</span></div>`
            : ''
        }
      `;
      this.root.appendChild(waveWrap);
    }

    // 3. Modals
    if (this.revealCat) {
      this.renderRevealModal();
    } else if (hud.screen === 'relic_draft') {
      this.renderRelicDraftModal(hud);
    } else if (hud.screen === 'title' && this.settingsOpen) {
      this.renderSettingsModal();
    } else if (hud.screen === 'title' && this.activeHubTab) {
      this.renderHubModal();
    } else if (hud.screen === 'paused') {
      this.renderPauseModal();
    } else if (hud.screen === 'defeat') {
      this.renderDefeatModal(hud);
    }

    // 4. Toast
    const activeToast = this.toastText || hud.missionToast;
    if (activeToast) {
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.textContent = activeToast;
      this.root.appendChild(toast);
    }
  }

  private renderTitleOverlay(): void {
    const center = document.createElement('div');
    center.className = 'title-center';

    const tierDef = WORLD_TIER_BY_ID[this.previewTier];
    const tierUnlocked = this.previewTier <= this.save.unlockedTier;
    const tierBest = this.save.tierBestWaves[this.previewTier] || 0;

    // Top Mascot Logo + Clean Floating Tier Switcher Pill
    const logo = document.createElement('div');
    logo.className = 'logo-box ui-interactive';
    logo.innerHTML = `<img src="./furtified_logo.webp" alt="Furtified!" class="logo-img" />`;

    const switcher = document.createElement('div');
    switcher.className = 'tier-switcher';

    const prevBtn = document.createElement('button');
    prevBtn.className = 'tier-arrow';
    prevBtn.textContent = '◀';
    prevBtn.disabled = this.previewTier <= 1;
    prevBtn.onclick = () => {
      if (this.previewTier <= 1) return;
      this.previewTier = (this.previewTier - 1) as WorldTierId;
      this.engine.setPreviewTier(this.previewTier);
      if (this.previewTier <= this.save.unlockedTier) {
        this.save.selectedTier = this.previewTier;
        scheduleSave(this.save);
        this.engine.setSave(this.save);
      }
      soundEngine.play('click');
      this.forceRender();
    };

    const info = document.createElement('div');
    info.className = 'tier-info';
    const tierName = locTierName(tierDef.id);
    info.innerHTML = `
      <div class="tier-name" style="color:${tierDef.badgeColor};">
        ${tierUnlocked ? `T${tierDef.id} · ${tierName}` : `${ico('lock', 13)} T${tierDef.id} · ${tierName}`}
      </div>
      <div class="tier-sub">
        ${tierUnlocked ? t('bestLoot', { w: tierBest, m: tierDef.rewardMult }) : t('clearToUnlock', { t: tierDef.id - 1, w: tierDef.unlockWaveTarget })}
      </div>
    `;

    const nextBtn = document.createElement('button');
    nextBtn.className = 'tier-arrow';
    nextBtn.textContent = '▶';
    nextBtn.disabled = this.previewTier >= WORLD_TIERS.length;
    nextBtn.onclick = () => {
      if (this.previewTier >= WORLD_TIERS.length) return;
      this.previewTier = (this.previewTier + 1) as WorldTierId;
      this.engine.setPreviewTier(this.previewTier);
      if (this.previewTier <= this.save.unlockedTier) {
        this.save.selectedTier = this.previewTier;
        scheduleSave(this.save);
        this.engine.setSave(this.save);
      }
      soundEngine.play('click');
      this.forceRender();
    };

    switcher.appendChild(prevBtn);
    switcher.appendChild(info);
    switcher.appendChild(nextBtn);
    logo.appendChild(switcher);
    center.appendChild(logo);

    // Bottom Actions: Compact Gift Pill (if ready) + Emerald PLAY CTA + Clean 4-Icon Bottom Dock
    const actions = document.createElement('div');
    actions.className = 'title-actions ui-interactive';

    const claimableMs = countClaimableMilestones(this.save);
    if (this.isDailyClaimable()) {
      const reward = DAILY_REWARDS[this.save.dailyDayIndex % DAILY_REWARDS.length];
      const dailyBanner = document.createElement('button');
      dailyBanner.className = 'daily-cta-banner';
      dailyBanner.innerHTML = `${ico('gift', 16)} +${reward.tuna} ${ico('tuna', 16)} +${reward.tags} ${ico('tag', 16)}`;
      dailyBanner.onclick = () => {
        soundEngine.unlock();
        this.bountySubTab = 'bounties';
        this.activeHubTab = 'missions';
        this.forceRender();
      };
      actions.appendChild(dailyBanner);
    }

    const playBtn = document.createElement('button');
    playBtn.className = tierUnlocked ? 'play-cta' : 'play-cta locked';
    playBtn.id = 'btn-play-start';
    if (tierUnlocked) {
      playBtn.innerHTML = `${ico('play', 24)} ${t('play')}`;
      playBtn.onclick = () => {
        this.save.selectedTier = this.previewTier;
        this.activeHubTab = null;
        this.engine.startNewRun();
      };
    } else {
      playBtn.innerHTML = `${ico('lock', 22)} ${t('tierLocked', { n: this.previewTier })}`;
      playBtn.onclick = () => {
        this.showToast(t('clearToUnlock', { t: this.previewTier - 1, w: tierDef.unlockWaveTarget }));
      };
    }
    actions.appendChild(playBtn);

    // Standalone Sticker-Bordered Painted Icon Row (Just the Icon Itself, Zero Boxes!)
    const nav = document.createElement('div');
    nav.className = 'hub-nav';

    const permCount = this.hasAffordablePermUpgrade();
    const squadReady = this.hasAffordableSquadAction();
    const ascCount = countAscendableCats(this.save);
    const claimableBestiary = countClaimableBestiary(this.save);
    const missionBadge =
      countClaimableMissions(this.save) +
      claimableMs +
      claimableBestiary +
      (this.isDailyClaimable() ? 1 : 0);

    const makeHubBtn = (
      id: HubTab,
      icon: IconName,
      ariaLabel: string,
      microLabel: string,
      badge: string | null
    ) => {
      const b = document.createElement('button');
      b.className = 'sticker-btn sticker-btn--hub';
      b.title = microLabel;
      b.setAttribute('aria-label', ariaLabel);
      b.innerHTML = `
        ${ico(icon, 52, 'sticker-ico')}
        <span class="sticker-lbl">${microLabel}</span>
        ${badge ? `<span class="badge-dot">${badge}</span>` : ''}
      `;
      b.onclick = () => {
        soundEngine.unlock();
        soundEngine.play('click');
        this.settingsOpen = false;
        this.activeHubTab = id;
        this.forceRender();
      };
      return b;
    };

    nav.appendChild(
      makeHubBtn('upgrades', 'upgrades', 'Upgrades', t('lblUpgrades'), permCount > 0 ? String(permCount) : null)
    );
    nav.appendChild(
      makeHubBtn(
        'squad',
        'squad',
        'Squad',
        t('lblSquad'),
        ascCount > 0 ? `★${ascCount}` : squadReady ? '!' : null
      )
    );
    nav.appendChild(
      makeHubBtn('missions', 'quests', 'Quests', t('lblQuests'), missionBadge > 0 ? String(missionBadge) : null)
    );
    nav.appendChild(makeHubBtn('shop', 'shop', 'Shop', t('lblShop'), null));
    actions.appendChild(nav);

    center.appendChild(actions);
    this.root.appendChild(center);
  }

  /**
   * Builds the entire Active Play HUD DOM ONCE so HUD ticks NEVER tear down buttons
   * under the user's finger. Left rail = Keep upgrades, Right rail = Squad upgrades,
   * Bottom center = 3 standalone painted skills.
   */
  private mountPlayHud(hud: HudSnapshot, catsKey: string): void {
    this.root.innerHTML = '';

    // 1. Full-Width Apple-Safe Warm Oak Top Banner + Edge-to-Edge Wave Progress Bar!
    const topBanner = document.createElement('div');
    topBanner.className = 'top-banner ui-interactive';

    const topRow = document.createElement('div');
    topRow.className = 'top-banner-row';

    const currencies = document.createElement('div');
    currencies.className = 'banner-stats';
    currencies.innerHTML = `
      <span class="bstat bstat--hp">${ico('heart', 24)}<span data-ref="hp"></span></span>
      <span class="bstat">${ico('fish', 24)}<span data-ref="fish"></span></span>
      <span class="bstat">${ico('tag', 22)}<span data-ref="tag"></span></span>
      <span class="bstat">${ico('tuna', 22)}<span data-ref="tuna"></span></span>
    `;

    const controls = document.createElement('div');
    controls.className = 'banner-controls';

    const spdBtn = document.createElement('button');
    spdBtn.className = 'banner-ctrl-btn';
    spdBtn.title = 'Speed (X)';
    this.bindInstantTap(spdBtn, () => this.engine.toggleSpeed());
    controls.appendChild(spdBtn);

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'banner-ctrl-btn';
    pauseBtn.innerHTML = ico('pause', 16);
    pauseBtn.title = 'Pause';
    this.bindInstantTap(pauseBtn, () => this.engine.setManualPaused(true));
    controls.appendChild(pauseBtn);

    topRow.appendChild(currencies);
    topRow.appendChild(controls);
    topBanner.appendChild(topRow);

    // Full-Width Edge-to-Edge Wave Progress Bar along bottom lip of top banner!
    const waveTrack = document.createElement('div');
    waveTrack.className = 'top-wave-track';
    waveTrack.innerHTML = `
      <div class="top-wave-fill" data-ref="waveFill"></div>
      <div class="top-wave-overlay">
        <span class="top-wave-lbl" data-ref="waveNum">WAVE 1</span>
        <span class="top-wave-right">
          <span class="top-wave-combo" data-ref="combo" style="display:none;"></span>
          <span class="top-wave-frenzy" data-ref="frenzy" style="display:none;"></span>
          ${ico('dog', 14)} <span data-ref="waveKills">0</span>
        </span>
      </div>
    `;
    topBanner.appendChild(waveTrack);
    this.root.appendChild(topBanner);

    // 2. Dynamic Relics & Boss Banners right below top card
    const waveWrap = document.createElement('div');
    waveWrap.className = 'wave-wrap';
    waveWrap.innerHTML = `
      <div class="relic-strip" data-ref="relics" style="display:none;"></div>
      <div class="laser-banner" data-ref="laser" style="display:none;"></div>
      <div class="boss-banner" data-ref="boss" style="display:none;">
        <img class="boss-banner-img" data-ref="bossImg" src="" alt="" />
        <span data-ref="bossName"></span>
      </div>
    `;
    this.root.appendChild(waveWrap);

    // 3. LEFT SIDE RAIL: 6 Keep Upgrades (Icon + Level + Cost — No Bottom Cards!)
    const leftRail = document.createElement('div');
    leftRail.className = 'play-rail play-rail--left ui-interactive';
    const keepBtns: PlayHudRefs['keepBtns'] = {};
    for (const m of UPGRADE_META) {
      if (!m.inRun) continue;
      const lu = locUpgrade(m.key);
      const shortKey = UPGRADE_SHORT_KEYS[m.key];
      const shortLbl = shortKey ? t(shortKey) : m.shortLabel;
      const btn = document.createElement('button');
      btn.className = 'rail-upg-btn';
      btn.title = `${lu.label}: ${lu.desc}`;
      btn.setAttribute('aria-label', lu.label);
      btn.innerHTML = `
        <span class="rail-lvl" data-ref="lvl">1</span>
        ${ico(UPGRADE_ICONS[m.key], 38, 'rail-ico')}
        <span class="rail-lbl">${shortLbl}</span>
        <span class="rail-cost">${ico('fish', 12)}<span data-ref="cost">8</span></span>
      `;
      this.bindInstantTap(btn, () => {
        if (!this.hud) return;
        const tKey = m.key as keyof TempUpgrades;
        const cost = getTempUpgradeCost(m.key, this.hud.tempUpgrades[tKey], this.save.permUpgrades[m.key]);
        if (this.hud.fishBones >= cost) this.engine.buyTempUpgrade(m.key);
      });
      leftRail.appendChild(btn);
      keepBtns[m.key] = {
        btn,
        lvl: btn.querySelector('[data-ref="lvl"]') as HTMLElement,
        cost: btn.querySelector('[data-ref="cost"]') as HTMLElement,
        lastKey: '',
      };
    }
    this.root.appendChild(leftRail);

    // 4. RIGHT SIDE RAIL: Equipped Squad Cats (Portrait + Level/KO + Cost — No Tab Switching!)
    const rightRail = document.createElement('div');
    rightRail.className = 'play-rail play-rail--right ui-interactive';
    const catBtns: PlayHudRefs['catBtns'] = [];
    for (const c of hud.cats) {
      const def = CAT_BY_ID[c.catId];
      if (!def) continue;
      const btn = document.createElement('button');
      btn.className = 'rail-upg-btn rail-cat-btn';
      btn.title = def.name;
      btn.setAttribute('aria-label', def.name);
      btn.innerHTML = `
        <span class="rail-lvl" data-ref="lvl">1</span>
        <span class="rail-cat-frame"><img src="${getCatPortraitDataUrl(c.catId)}" alt="${def.name}" draggable="false" /></span>
        <span class="rail-stars" data-ref="stars"></span>
        <span class="rail-cost">${ico('fish', 13)}<span data-ref="cost">12</span></span>
      `;
      const slotIdx = c.slotIndex;
      this.bindInstantTap(btn, () => {
        if (!this.hud) return;
        const liveCat = this.hud.cats.find((x) => x.slotIndex === slotIdx);
        if (liveCat && this.hud.fishBones >= liveCat.tempUpgradeCost) {
          this.engine.buyCatTempLevel(slotIdx);
        }
      });
      rightRail.appendChild(btn);
      catBtns.push({
        slotIndex: slotIdx,
        btn,
        lvl: btn.querySelector('[data-ref="lvl"]') as HTMLElement,
        stars: btn.querySelector('[data-ref="stars"]') as HTMLElement,
        cost: btn.querySelector('[data-ref="cost"]') as HTMLElement,
        lastKey: '',
      });
    }
    this.root.appendChild(rightRail);

    // 5. BOTTOM CENTER: 3 Standalone Pre-Baked Sticker Skill Icons (Zero Dock!)
    const bottom = document.createElement('div');
    bottom.className = 'play-bottom ui-interactive';
    const skillBar = document.createElement('div');
    skillBar.className = 'skill-bar';
    const skillBtns = {} as PlayHudRefs['skillBtns'];
    for (const sk of SKILLS) {
      const lsk = locSkill(sk.id);
      const btn = document.createElement('button');
      btn.className = `sticker-btn sticker-btn--skill skill-btn--${sk.id} ready`;
      btn.title = `${lsk.name}: ${lsk.desc}`;
      btn.setAttribute('aria-label', lsk.name);
      btn.innerHTML = `
        ${ico(SKILL_ICONS[sk.id], 52, 'skill-ico-img')}
        <span class="sticker-lbl">${t(SKILL_SHORT_KEYS[sk.id])}</span>
        <span class="skill-cd-num" data-ref="cd"></span>
      `;
      this.bindInstantTap(btn, () => {
        if (this.hud && this.hud.skillCooldowns[sk.id] <= 0) {
          this.engine.useSkill(sk.id);
        }
      });
      skillBar.appendChild(btn);
      skillBtns[sk.id] = {
        btn,
        cdNum: btn.querySelector('[data-ref="cd"]') as HTMLElement,
        lastKey: '',
      };
    }
    bottom.appendChild(skillBar);
    this.root.appendChild(bottom);

    // 6. Toast slot (in-place!)
    const toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.style.display = 'none';
    this.root.appendChild(toastEl);

    const waveFillEl = waveTrack.querySelector('[data-ref="waveFill"]') as HTMLElement;
    waveFillEl.style.width = '100%';
    waveFillEl.style.transformOrigin = 'left center';
    waveFillEl.style.transform = 'scaleX(0)';

    this.playHud = {
      catsKey,
      tierId: hud.tierId,
      relicKey: '',
      bossKey: '',
      lastHp: '',
      lastHpDanger: false,
      lastFish: '',
      lastTag: '',
      lastTuna: '',
      lastSpeed: -1,
      lastWave: -1,
      lastWavePct: -1,
      lastKills: -1,
      lastCombo: -1,
      lastFrenzySec: -1,
      lastLaserSec: -1,
      lastBossVisible: false,
      lastToast: '__init__',
      hpStat: currencies.querySelector('.bstat--hp') as HTMLElement,
      hpVal: currencies.querySelector('[data-ref="hp"]') as HTMLElement,
      fishVal: currencies.querySelector('[data-ref="fish"]') as HTMLElement,
      tagVal: currencies.querySelector('[data-ref="tag"]') as HTMLElement,
      tunaVal: currencies.querySelector('[data-ref="tuna"]') as HTMLElement,
      spdBtn,
      waveNum: waveTrack.querySelector('[data-ref="waveNum"]') as HTMLElement,
      waveFill: waveFillEl,
      waveKills: waveTrack.querySelector('[data-ref="waveKills"]') as HTMLElement,
      comboPill: waveTrack.querySelector('[data-ref="combo"]') as HTMLElement,
      frenzyPill: waveTrack.querySelector('[data-ref="frenzy"]') as HTMLElement,
      relicStrip: waveWrap.querySelector('[data-ref="relics"]') as HTMLElement,
      laserBanner: waveWrap.querySelector('[data-ref="laser"]') as HTMLElement,
      bossBanner: waveWrap.querySelector('[data-ref="boss"]') as HTMLElement,
      bossImg: waveWrap.querySelector('[data-ref="bossImg"]') as HTMLImageElement,
      bossName: waveWrap.querySelector('[data-ref="bossName"]') as HTMLElement,
      toastEl,
      keepBtns,
      catBtns,
      skillBtns,
    };
  }

  private patchPlayHudInPlace(hud: HudSnapshot): void {
    const r = this.playHud;
    if (!r) return;

    const hpStr = `${hud.heroHp}/${hud.heroMaxHp}`;
    if (hpStr !== r.lastHp) {
      r.lastHp = hpStr;
      r.hpVal.textContent = hpStr;
    }
    const hpDanger = hud.heroMaxHp > 0 && hud.heroHp / hud.heroMaxHp <= 0.32;
    if (hpDanger !== r.lastHpDanger) {
      r.lastHpDanger = hpDanger;
      r.hpStat.classList.toggle('is-danger', hpDanger);
    }
    const fishStr = String(hud.fishBones);
    if (fishStr !== r.lastFish) {
      r.lastFish = fishStr;
      r.fishVal.textContent = fishStr;
    }
    const tagStr = String(this.save.dogTags);
    if (tagStr !== r.lastTag) {
      r.lastTag = tagStr;
      r.tagVal.textContent = tagStr;
    }
    const tunaStr = String(this.save.tunaCans);
    if (tunaStr !== r.lastTuna) {
      r.lastTuna = tunaStr;
      r.tunaVal.textContent = tunaStr;
    }

    if (hud.speedMult !== r.lastSpeed) {
      r.lastSpeed = hud.speedMult;
      r.spdBtn.textContent = `${hud.speedMult}×`;
      r.spdBtn.classList.toggle('active', hud.speedMult === 2);
    }

    if (hud.wave !== r.lastWave) {
      r.lastWave = hud.wave;
      r.waveNum.textContent = t('wave', { n: hud.wave });
    }
    const wavePct = Math.round(hud.waveProgress * 100);
    if (wavePct !== r.lastWavePct) {
      r.lastWavePct = wavePct;
      r.waveFill.style.transform = `scaleX(${wavePct / 100})`;
    }
    if (hud.kills !== r.lastKills) {
      r.lastKills = hud.kills;
      r.waveKills.textContent = String(hud.kills);
    }

    const comboVal = hud.comboCount >= 5 ? hud.comboCount : 0;
    if (comboVal !== r.lastCombo) {
      r.lastCombo = comboVal;
      if (comboVal > 0) {
        r.comboPill.style.display = '';
        r.comboPill.textContent = `×${comboVal}`;
      } else {
        r.comboPill.style.display = 'none';
      }
    }

    const frenzySec = hud.frenzyBoostRemaining > 0 ? Math.ceil(hud.frenzyBoostRemaining) : 0;
    if (frenzySec !== r.lastFrenzySec) {
      r.lastFrenzySec = frenzySec;
      if (frenzySec > 0) {
        r.frenzyPill.style.display = '';
        r.frenzyPill.textContent = `2× ${frenzySec}s`;
      } else {
        r.frenzyPill.style.display = 'none';
      }
    }

    const laserSec = hud.laserRemaining > 0 ? Math.ceil(hud.laserRemaining) : 0;
    if (laserSec !== r.lastLaserSec) {
      r.lastLaserSec = laserSec;
      if (laserSec > 0) {
        r.laserBanner.style.display = '';
        r.laserBanner.textContent = t('laserShort', { s: laserSec });
      } else {
        r.laserBanner.style.display = 'none';
      }
    }

    const bossVisible = hud.bossBannerTimer > 0;
    if (bossVisible !== r.lastBossVisible) {
      r.lastBossVisible = bossVisible;
      r.bossBanner.style.display = bossVisible ? '' : 'none';
    }
    if (bossVisible) {
      const bKey = `${hud.bossKind}:${hud.bossName}`;
      if (r.bossKey !== bKey) {
        r.bossKey = bKey;
        r.bossImg.src = getDogPortraitDataUrl(hud.bossKind);
        r.bossName.textContent = hud.bossName;
      }
    }

    const relicEntries = Object.entries(hud.relicStacks).filter(([, v]) => (v || 0) > 0);
    const relicKey = `${getLang()}|${hud.isDailySiege ? hud.dailyMutatorName : ''}|${hud.activeSynergies.map((s) => `${s.tag}${s.tier}`).join(',')}|${relicEntries.map(([k, v]) => `${k}:${v}`).join(',')}`;
    if (relicKey !== r.relicKey) {
      r.relicKey = relicKey;
      const synChips = hud.activeSynergies
        .map(
          (s) =>
            `<span class="synergy-chip" style="background:${s.color};" title="${s.desc}">${locSynergyName(s.tag)} ${s.tier === 2 ? 'II' : 'I'}</span>`
        )
        .join('');
      const relicChips = relicEntries
        .map(([id, cnt]) => {
          const rd = RELIC_BY_ID[id as RelicId];
          return `<span class="relic-chip" title="${locRelic(rd.id).name}">${rd.icon}${cnt! > 1 ? `×${cnt}` : ''}</span>`;
        })
        .join('');
      const dailyChip = hud.isDailySiege
        ? `<span class="synergy-chip" style="background:#8e44ad;">${locMutator(hud.dailyMutatorId, hud.dailyMutatorName, '').name}</span>`
        : '';
      const html = `${dailyChip}${synChips}${relicChips}`;
      r.relicStrip.innerHTML = html;
      r.relicStrip.style.display = html ? '' : 'none';
    }

    // Left Rail Keep Upgrades (dirty-checked in-place!)
    for (const m of UPGRADE_META) {
      if (!m.inRun) continue;
      const ref = r.keepBtns[m.key];
      if (!ref) continue;
      const tKey = m.key as keyof TempUpgrades;
      const tempLvl = hud.tempUpgrades[tKey];
      const permLvl = this.save.permUpgrades[m.key];
      const cost = getTempUpgradeCost(m.key, tempLvl, permLvl);
      const canAfford = hud.fishBones >= cost;
      const lvlNum = permLvl + tempLvl + 1;
      const key = `${canAfford ? 1 : 0}|${lvlNum}|${cost}`;
      if (key !== ref.lastKey) {
        ref.lastKey = key;
        ref.btn.classList.toggle('affordable', canAfford);
        ref.btn.classList.toggle('disabled', !canAfford);
        ref.lvl.textContent = String(lvlNum);
        ref.cost.textContent = String(cost);
      }
    }

    // Right Rail Squad Upgrades (dirty-checked in-place!)
    for (const ref of r.catBtns) {
      const c = hud.cats.find((x) => x.slotIndex === ref.slotIndex);
      if (!c) continue;
      const canAfford = hud.fishBones >= c.tempUpgradeCost;
      const lvlStr = c.alive ? String(c.permLevel + c.tempLevel) : `${Math.ceil(c.respawnTimer)}s`;
      const key = `${canAfford ? 1 : 0}|${c.alive ? 1 : 0}|${lvlStr}|${c.tier}|${c.tempUpgradeCost}`;
      if (key !== ref.lastKey) {
        ref.lastKey = key;
        ref.btn.classList.toggle('affordable', canAfford);
        ref.btn.classList.toggle('disabled', !canAfford);
        ref.btn.classList.toggle('is-ko', !c.alive);
        ref.lvl.textContent = lvlStr;
        ref.stars.textContent = c.tier > 0 ? '★'.repeat(c.tier) : '';
        ref.cost.textContent = String(c.tempUpgradeCost);
      }
    }

    // Bottom Skills (dirty-checked in-place!)
    const roarUrgent = hud.heroMaxHp > 0 && hud.heroHp / hud.heroMaxHp <= 0.4;
    for (const sk of SKILLS) {
      const ref = r.skillBtns[sk.id];
      const cd = hud.skillCooldowns[sk.id];
      const ready = cd <= 0;
      const urgent = sk.id === 'roar' && ready && roarUrgent;
      const cdStr = ready ? '' : String(Math.ceil(cd));
      const key = `${ready ? 1 : 0}|${urgent ? 1 : 0}|${cdStr}`;
      if (key !== ref.lastKey) {
        ref.lastKey = key;
        ref.btn.classList.toggle('ready', ready);
        ref.btn.classList.toggle('cooling', !ready);
        ref.btn.classList.toggle('is-urgent', urgent);
        ref.cdNum.textContent = cdStr;
      }
    }

    const activeToast = this.toastText || hud.missionToast;
    if (activeToast !== r.lastToast) {
      r.lastToast = activeToast;
      if (activeToast) {
        r.toastEl.style.display = '';
        r.toastEl.textContent = activeToast;
      } else {
        r.toastEl.style.display = 'none';
      }
    }
  }

  private renderRelicDraftModal(hud: HudSnapshot): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop relic-draft-backdrop';

    const stage = document.createElement('div');
    stage.className = 'relic-draft-stage';
    stage.innerHTML = `
      <div class="relic-draft-banner">
        <div class="relic-draft-wave">${ico('star', 14)} ${t('waveCleared', { n: hud.wave - 1 })} ${ico('star', 14)}</div>
        <h2 class="relic-draft-title">${t('pickRelic')}</h2>
      </div>
    `;

    const row = document.createElement('div');
    row.className = 'relic-draft-row';

    hud.relicDraftChoices.forEach((r, idx) => {
      const cur = hud.relicStacks[r.id] || 0;
      const vis = RELIC_VISUALS[r.id];
      const lr = locRelic(r.id);
      const btn = document.createElement('button');
      btn.className = `relic-pick-card relic-pick--${r.rarity} relic-pick--pos${idx}`;
      btn.style.animationDelay = `${idx * 65}ms`;
      btn.innerHTML = `
        <div class="relic-pick-head">
          <span class="relic-pick-rar">${locRarity(r.rarity)}</span>
          ${cur > 0 ? `<span class="relic-pick-lv">Lv${cur}→${cur + 1}</span>` : ''}
        </div>
        <div class="relic-pick-art">
          <div class="relic-pick-burst"></div>
          ${ico(vis.icon, 56, 'relic-pick-img')}
        </div>
        <div class="relic-pick-stat">${lr.stat}</div>
        <div class="relic-pick-name">${lr.name}</div>
        <div class="relic-pick-desc">${lr.short}</div>
      `;
      this.bindInstantTap(btn, () => this.engine.pickRelic(r.id));
      row.appendChild(btn);
    });

    stage.appendChild(row);

    if (!hud.relicRerollUsed && platformBridge.isRewardedSupported()) {
      const rerollBtn = document.createElement('button');
      rerollBtn.className = 'btn-blue relic-reroll-btn';
      rerollBtn.innerHTML = `${ico('ad', 17)} ${t('reroll')}`;
      rerollBtn.onclick = async () => {
        const ok = await this.engine.tryRerollRelics();
        if (!ok) this.showToast(t('adNotReady'));
      };
      stage.appendChild(rerollBtn);
    }

    backdrop.appendChild(stage);
    this.root.appendChild(backdrop);
  }

  private renderHubModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.onclick = (e) => {
      if (e.target === backdrop) {
        this.activeHubTab = null;
        this.inspectedCatId = null;
        this.forceRender();
      }
    };

    const card = document.createElement('div');
    card.className = 'modal-card';

    const titleMap: Record<Exclude<HubTab, null>, { icon: IconName; label: string }> = {
      upgrades: { icon: 'upgrades', label: t('tabUpgrades') },
      squad: { icon: 'squad', label: t('tabSquad') },
      missions: { icon: 'quests', label: t('tabQuests') },
      shop: { icon: 'shop', label: t('tabShop') },
      patrol: { icon: 'patrol', label: t('tabPatrol') },
      daily: { icon: 'bolt', label: t('tabDaily') },
    };
    const tabMeta = titleMap[this.activeHubTab!];

    const header = document.createElement('div');
    header.className = `modal-header modal-header--${this.activeHubTab}`;
    header.innerHTML = `<h2 class="modal-title">${ico(tabMeta.icon, 21)} ${tabMeta.label}</h2>`;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'icon-btn modal-close-btn';
    closeBtn.innerHTML = ico('close', 17);
    closeBtn.onclick = () => {
      soundEngine.play('click');
      this.activeHubTab = null;
      this.inspectedCatId = null;
      this.forceRender();
    };
    header.appendChild(closeBtn);
    card.appendChild(header);

    const body = document.createElement('div');
    body.className = 'modal-body';

    if (this.activeHubTab === 'upgrades') this.fillUpgradesBody(body);
    else if (this.activeHubTab === 'squad') this.fillSquadBody(body);
    else if (this.activeHubTab === 'missions') this.fillMissionsBody(body);
    else if (this.activeHubTab === 'shop') this.fillShopBody(body);
    else if (this.activeHubTab === 'patrol') this.fillPatrolBody(body);
    else if (this.activeHubTab === 'daily') this.fillDailySiegeBody(body);

    card.appendChild(body);
    backdrop.appendChild(card);

    if (this.activeHubTab === 'squad' && this.inspectedCatId) {
      this.renderCatInspectorOverlay(backdrop, this.inspectedCatId);
    }

    this.root.appendChild(backdrop);
  }

  private fillDailySiegeBody(body: HTMLElement): void {
    const today = getTodayDailySiege();
    const mut = today.mutator;
    const lm = locMutator(mut.id, mut.name, mut.desc);
    const biome = WORLD_TIER_BY_ID[today.featuredTierId];
    const bestToday =
      this.save.dailySiegeDate === today.dateKey ? this.save.dailySiegeBestWave : 0;
    const claimedToday = this.save.dailySiegeClaimedDate === today.dateKey;
    const goalReached = bestToday >= mut.targetWave;

    const infoBox = document.createElement('div');
    infoBox.className = 'reveal-box';
    infoBox.innerHTML = `
      <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
        <span class="rarity-tag" style="background:${mut.badgeColor};font-size:11px;">${today.dateKey}</span>
        <span class="rarity-tag" style="background:${biome.badgeColor};font-size:11px;">T${biome.id} ${locTierName(biome.id)}</span>
      </div>
      <div style="font-weight:700;font-size:21px;color:#2c180c;">${lm.name}</div>
      <div style="font-size:12.5px;color:#5c4028;margin-top:4px;line-height:1.3;">${lm.desc}</div>
      <div class="summary-stats" style="margin-top:10px;">
        <div class="stat-box">
          <div class="stat-val">W${bestToday} / W${mut.targetWave}</div>
          <div class="stat-lbl">${t('todaysBest')}</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${ico('tuna', 16)} ${mut.rewardTuna} · ${ico('tag', 16)} ${mut.rewardTags}</div>
          <div class="stat-lbl">${t('waveChest', { w: mut.targetWave })}</div>
        </div>
      </div>
    `;
    body.appendChild(infoBox);

    if (goalReached && !claimedToday) {
      const claimBtn = document.createElement('button');
      claimBtn.className = 'btn-gold btn-full';
      claimBtn.innerHTML = `${ico('gift', 18)} ${t('claimDailyChest', { t: mut.rewardTuna, g: mut.rewardTags })}`;
      claimBtn.onclick = () => {
        this.save.dailySiegeClaimedDate = today.dateKey;
        this.save.tunaCans += mut.rewardTuna;
        this.save.dogTags += mut.rewardTags;
        scheduleSave(this.save, true);
        soundEngine.play('adopt');
        platformBridge.haptic('success', this.save.hapticsEnabled);
        platformBridge.sendAnalytics('daily_siege_claimed', { mutator: mut.id, wave: bestToday });
        this.showToast(t('toastClaimed', { t: mut.rewardTuna, g: mut.rewardTags }));
      };
      body.appendChild(claimBtn);
    } else if (claimedToday) {
      const doneNote = document.createElement('div');
      doneNote.style.textAlign = 'center';
      doneNote.style.fontSize = '12px';
      doneNote.style.fontWeight = '700';
      doneNote.style.color = '#288a3c';
      doneNote.textContent = t('dailyClaimedNote');
      body.appendChild(doneNote);
    }

    const playBtn = document.createElement('button');
    playBtn.className = 'btn-primary btn-full';
    playBtn.innerHTML = `${ico('play', 18)} ${t('playDailySiege')}`;
    playBtn.onclick = () => {
      this.activeHubTab = null;
      this.engine.startDailySiege();
    };
    body.appendChild(playBtn);
  }

  private fillPatrolBody(body: HTMLElement): void {
    const tier = WORLD_TIER_BY_ID[this.save.unlockedTier];
    const patrol = calculatePatrolLoot(
      this.save.unlockedTier,
      this.save.lastPatrolClaimAt,
      Date.now(),
      this.save.ownedCats
    );

    const hrs = Math.floor(patrol.minutes / 60);
    const mins = patrol.minutes % 60;
    const elapsedText = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;

    const infoBox = document.createElement('div');
    infoBox.className = 'reveal-box';
    infoBox.innerHTML = `
      <div style="font-size:13px;font-weight:700;color:#7a5634;">
        T${tier.id} ${locTierName(tier.id)} · ${elapsedText} / ${PATROL_MAX_HOURS}h
      </div>
      <div style="font-size:11px;color:#7a5634;margin-top:2px;">
        ${tier.patrolTagsPerHour}/hr ${ico('tag', 13)} · ${tier.patrolTunaPerHour}/hr ${ico('tuna', 13)}
      </div>
      <div class="summary-stats" style="margin-top:10px;">
        <div class="stat-box"><div class="stat-val">${ico('tag', 19)} +${patrol.tags}</div><div class="stat-lbl">${t('dogTags')}</div></div>
        <div class="stat-box"><div class="stat-val">${ico('tuna', 19)} +${patrol.tuna}</div><div class="stat-lbl">${t('tunaCans')}</div></div>
      </div>
    `;
    body.appendChild(infoBox);

    let patrolBusy = false;
    const claim = (mult: 1 | 2) => {
      if (patrolBusy) return;
      patrolBusy = true;
      this.save.dogTags += patrol.tags * mult;
      this.save.tunaCans += patrol.tuna * mult;
      this.save.lastPatrolClaimAt = Date.now();
      scheduleSave(this.save, true);
      soundEngine.play('adopt');
      platformBridge.haptic('success', this.save.hapticsEnabled);
      platformBridge.sendAnalytics('patrol_claimed', {
        minutes: patrol.minutes,
        mult,
        tier: this.save.unlockedTier,
      });
      this.showToast(t('toastClaimed', { t: patrol.tuna * mult, g: patrol.tags * mult }));
      this.activeHubTab = null;
      this.forceRender();
    };

    const claimBtn = document.createElement('button');
    claimBtn.className = patrol.ready ? 'btn-primary btn-full' : 'btn-muted btn-full';
    claimBtn.disabled = !patrol.ready;
    claimBtn.innerHTML = patrol.ready ? `${ico('patrol', 18)} ${t('claimLoot')}` : t('checkBackMin');
    claimBtn.onclick = () => claim(1);
    body.appendChild(claimBtn);

    if (patrol.ready && platformBridge.isRewardedSupported()) {
      const dblBtn = document.createElement('button');
      dblBtn.className = 'btn-gold btn-full';
      dblBtn.innerHTML = `${ico('ad', 18)} ${t('doubleClaim', { g: patrol.tags * 2, t: patrol.tuna * 2 })}`;
      dblBtn.onclick = async () => {
        if (patrolBusy) return;
        dblBtn.disabled = true;
        claimBtn.disabled = true;
        try {
          const ok = await platformBridge.showRewarded('patrol_double');
          if (ok) claim(2);
          else {
            this.showToast(t('adNotReady'));
            dblBtn.disabled = false;
            claimBtn.disabled = false;
          }
        } catch {
          dblBtn.disabled = false;
          claimBtn.disabled = false;
        }
      };
      body.appendChild(dblBtn);
    }
  }

  private fillUpgradesBody(body: HTMLElement): void {
    const list = document.createElement('div');
    list.className = 'perm-list';

    for (const m of UPGRADE_META) {
      const lvl = this.save.permUpgrades[m.key];
      const cost = getPermUpgradeCost(m.key, lvl);
      const canAfford = this.save.dogTags >= cost;
      const lu = locUpgrade(m.key);

      const row = document.createElement('div');
      row.className = 'perm-row';
      row.innerHTML = `
        <div class="perm-info">
          <div class="perm-ico">${ico(UPGRADE_ICONS[m.key], 20)}</div>
          <div>
            <div style="font-weight:700;font-size:14px;">${lu.label} <span style="color:#8a623c;">Lv.${lvl}</span></div>
            <div style="font-size:11px;color:#6e5644;">${lu.desc}</div>
          </div>
        </div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.className = canAfford ? 'btn-primary' : 'btn-muted';
      buyBtn.innerHTML = `${ico('tag', 14)} ${cost}`;
      buyBtn.disabled = !canAfford;
      buyBtn.onclick = () => {
        if (this.save.dogTags < cost) return;
        this.save.dogTags -= cost;
        this.save.permUpgrades[m.key] += 1;
        scheduleSave(this.save, true);
        this.engine.setSave(this.save);
        soundEngine.play('upgrade');
        platformBridge.haptic('light', this.save.hapticsEnabled);
        telemetry.trackUpgrade('perm', m.key, this.save.permUpgrades[m.key]);
        this.forceRender();
      };
      row.appendChild(buyBtn);
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  private fillSquadBody(body: HTMLElement): void {
    const adoptCost = getAdoptionCost(this.save.adoptedCount);
    const canAdopt = this.save.tunaCans >= adoptCost;
    const ascCount = countAscendableCats(this.save);
    const canBuyCmd = COMMANDERS.some(
      (c) => !this.save.unlockedCommanders.includes(c.id) && this.save.tunaCans >= c.unlockTunaCost
    );

    // Clean 3-Tab Chunky Wooden Switcher (Zero Clutter!)
    const tabs = document.createElement('div');
    tabs.className = 'squad-tabs';
    const mkTab = (id: 'team' | 'leaders' | 'adopt', label: string, badge: string | null) => {
      const b = document.createElement('button');
      b.className = `squad-tab-btn ${this.squadSubTab === id ? 'active' : ''}`;
      b.innerHTML = `<span>${label}</span>${badge ? `<span class="squad-tab-badge">${badge}</span>` : ''}`;
      b.onclick = () => {
        if (this.squadSubTab === id) return;
        soundEngine.play('click');
        this.squadSubTab = id;
        this.inspectedCatId = null;
        this.forceRender();
      };
      tabs.appendChild(b);
    };
    mkTab('team', t('squadSubTeam'), ascCount > 0 ? `★${ascCount}` : null);
    mkTab('leaders', t('squadSubLeaders'), canBuyCmd ? '!' : null);
    mkTab('adopt', t('squadSubAdopt'), canAdopt ? '!' : null);
    body.appendChild(tabs);

    if (this.squadSubTab === 'leaders') {
      this.fillSquadLeadersTab(body);
      return;
    }
    if (this.squadSubTab === 'adopt') {
      this.fillSquadAdoptTab(body);
      return;
    }

    // --- TAB 1: SQUAD (Compact 6-Slot Team Tray + Colorful 3-Col Visual Grid) ---
    const teamCard = document.createElement('div');
    teamCard.className = 'team-tray-card';

    const slotsEl = document.createElement('div');
    slotsEl.className = 'team-tray-slots';
    for (let i = 0; i < 6; i++) {
      const unlocked = i < this.save.unlockedSlots;
      const box = document.createElement('button');
      box.className = `mini-slot ${unlocked ? '' : 'locked'} ${unlocked && this.selectedSlot === i ? 'selected' : ''}`;

      if (unlocked) {
        const catId = this.save.equippedSquad[i];
        const def = catId ? CAT_BY_ID[catId] : null;
        if (def) {
          const own = this.save.ownedCats[def.id];
          box.innerHTML = `
            <img src="${getCatPortraitDataUrl(def.id)}" alt="${def.name}" draggable="false" />
            <span class="mini-slot-lv">${own?.level ?? 1}</span>
          `;
        } else {
          box.innerHTML = `<span class="mini-slot-plus">+</span>`;
        }
        box.onclick = () => {
          this.selectedSlot = i;
          soundEngine.play('click');
          this.forceRender();
        };
      } else {
        const nextUnlock = i === this.save.unlockedSlots;
        const cost = SLOT_UNLOCK_COSTS[i];
        box.classList.toggle('next-unlock', nextUnlock && this.save.tunaCans >= cost);
        box.innerHTML = `
          ${ico('lock', 14)}
          <span class="mini-slot-cost">${ico('tuna', 11)}${cost}</span>
        `;
        box.onclick = () => {
          if (!nextUnlock) {
            this.showToast(t('unlockSlotFirst', { n: this.save.unlockedSlots + 1 }));
            return;
          }
          if (this.save.tunaCans < cost) {
            this.showToast(t('needTuna', { n: cost }));
            return;
          }
          this.save.tunaCans -= cost;
          this.save.unlockedSlots += 1;
          this.selectedSlot = i;
          scheduleSave(this.save, true);
          this.engine.setSave(this.save);
          soundEngine.play('promote');
          platformBridge.haptic('success', this.save.hapticsEnabled);
          this.showToast(t('slotUnlocked', { n: this.save.unlockedSlots }));
        };
      }
      slotsEl.appendChild(box);
    }
    teamCard.appendChild(slotsEl);

    // Show Synergy chips ONLY when active (zero bulky tutorial box!)
    const activeSyns = computeActiveSynergies(this.save.equippedSquad, this.save.unlockedSlots);
    if (activeSyns.length > 0) {
      const synRow = document.createElement('div');
      synRow.className = 'team-syn-row';
      synRow.innerHTML = activeSyns
        .map(
          (s) =>
            `<span class="synergy-chip" style="background:${s.color};">${locSynergyName(s.tag)} ${s.tier === 2 ? 'II' : 'I'}</span>`
        )
        .join('');
      teamCard.appendChild(synRow);
    }
    body.appendChild(teamCard);

    // Clean 3-Column Visual Collectible Hero Tiles (Owned first, tap any tile to inspect!)
    const sortedRoster = [...CAT_ROSTER].sort((a, b) => {
      const aOwn = this.save.ownedCats[a.id] ? 1 : 0;
      const bOwn = this.save.ownedCats[b.id] ? 1 : 0;
      if (aOwn !== bOwn) return bOwn - aOwn;
      return 0;
    });

    const grid = document.createElement('div');
    grid.className = 'roster-tiles';

    for (const def of sortedRoster) {
      const owned = this.save.ownedCats[def.id];
      const equippedIdx = this.save.equippedSquad.slice(0, this.save.unlockedSlots).indexOf(def.id);
      const stars = owned?.stars ?? 1;
      const needShards = owned ? getShardsForNextStar(stars) : 0;
      const canAscend = Boolean(owned && needShards > 0 && owned.shards >= needShards);

      const tile = document.createElement('button');
      tile.className = `cat-tile cat-tile--${def.rarity} ${owned ? 'owned' : 'unowned'} ${equippedIdx >= 0 ? 'equipped' : ''}`;
      tile.innerHTML = `
        <div class="cat-tile-top">
          ${
            canAscend
              ? `<span class="cat-tile-badge cat-tile-badge--asc">★!</span>`
              : equippedIdx >= 0
                ? `<span class="cat-tile-badge cat-tile-badge--eq">✓</span>`
                : `<span></span>`
          }
          ${
            owned
              ? `<span class="cat-tile-lv">Lv.${owned.level}</span>`
              : `<span class="cat-tile-lock">${ico('lock', 12)}</span>`
          }
        </div>
        <div class="cat-tile-art">
          <img src="${getCatPortraitDataUrl(def.id)}" alt="${def.name}" draggable="false" />
        </div>
        <div class="cat-tile-foot">
          <div class="cat-tile-name">${def.name}</div>
          ${owned ? `<div class="cat-tile-stars">${'★'.repeat(stars)}</div>` : `<div class="cat-tile-rar">${locRarity(def.rarity)}</div>`}
        </div>
      `;
      tile.onclick = () => {
        soundEngine.play('click');
        this.inspectedCatId = def.id;
        this.forceRender();
      };
      grid.appendChild(tile);
    }

    body.appendChild(grid);
  }

  private fillSquadLeadersTab(body: HTMLElement): void {
    const list = document.createElement('div');
    list.className = 'leader-list';

    for (const cmd of COMMANDERS) {
      const unlocked = this.save.unlockedCommanders.includes(cmd.id);
      const selected = this.save.selectedCommander === cmd.id;
      const lc = locCommander(cmd.id);
      const row = document.createElement('div');
      row.className = `leader-card ${selected ? 'selected' : ''}`;
      row.innerHTML = `
        <img class="leader-portrait" src="${getCommanderPortraitDataUrl(cmd.id)}" alt="${lc.name}" draggable="false" />
        <div class="leader-info">
          <div class="leader-name">${lc.name}</div>
          <div class="leader-title">${lc.title}</div>
          <div class="leader-desc">${lc.desc}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'leader-btn';
      if (selected) {
        btn.className = 'btn-muted leader-btn';
        btn.textContent = t('active');
        btn.disabled = true;
      } else if (unlocked) {
        btn.className = 'btn-primary leader-btn';
        btn.textContent = t('equip');
        btn.onclick = () => {
          this.save.selectedCommander = cmd.id;
          scheduleSave(this.save, true);
          this.engine.setSave(this.save);
          soundEngine.play('rally');
          this.forceRender();
        };
      } else {
        const canBuy = this.save.tunaCans >= cmd.unlockTunaCost;
        btn.className = `${canBuy ? 'btn-gold' : 'btn-muted'} leader-btn`;
        btn.innerHTML = `${ico('tuna', 14)} ${cmd.unlockTunaCost}`;
        btn.onclick = () => {
          if (this.save.tunaCans < cmd.unlockTunaCost) {
            this.showToast(t('cmdUnlockHint', { w: cmd.unlockWaveMilestone, c: cmd.unlockTunaCost }));
            return;
          }
          this.save.tunaCans -= cmd.unlockTunaCost;
          this.save.unlockedCommanders.push(cmd.id);
          this.save.selectedCommander = cmd.id;
          scheduleSave(this.save, true);
          this.engine.setSave(this.save);
          soundEngine.play('adopt');
          platformBridge.haptic('success', this.save.hapticsEnabled);
          this.showToast(t('unlockedBang', { name: lc.name }));
        };
      }
      row.appendChild(btn);
      list.appendChild(row);
    }

    body.appendChild(list);
  }

  private fillSquadAdoptTab(body: HTMLElement): void {
    const adoptCost = getAdoptionCost(this.save.adoptedCount);
    const canAdopt = this.save.tunaCans >= adoptCost;
    const pityRem = PITY_GUARANTEE_THRESHOLD - this.save.pityCounter;
    const pityPct = Math.round((this.save.pityCounter / PITY_GUARANTEE_THRESHOLD) * 100);

    const showcase = document.createElement('div');
    showcase.className = 'adopt-showcase';
    showcase.innerHTML = `
      <div class="adopt-crate-stage">
        <div class="adopt-burst"></div>
        ${ico('patrol', 76, 'adopt-crate-img')}
      </div>
      <div class="adopt-title">${t('adoptTitle')}</div>
      <div class="adopt-pity-lbl">
        ${pityRem <= 1 ? t('pityNext') : t('pityCount', { cur: this.save.pityCounter, max: PITY_GUARANTEE_THRESHOLD })}
      </div>
      <div class="pity-bar adopt-pity-bar"><div class="pity-bar-fill" style="width:${pityPct}%"></div></div>
    `;

    const adoptBtn = document.createElement('button');
    adoptBtn.className = `${canAdopt ? 'btn-primary' : 'btn-muted'} btn-full adopt-cta`;
    adoptBtn.innerHTML = `${t('adoptBtn')} · ${ico('tuna', 18)} ${adoptCost}`;
    adoptBtn.disabled = !canAdopt;
    adoptBtn.onclick = () => this.performAdoption();
    showcase.appendChild(adoptBtn);

    if (!canAdopt) {
      const getTunaBtn = document.createElement('button');
      getTunaBtn.className = 'btn-gold btn-full';
      getTunaBtn.innerHTML = `${ico('tuna', 16)} ${t('getTuna')}`;
      getTunaBtn.onclick = () => {
        soundEngine.play('click');
        this.activeHubTab = 'shop';
        this.forceRender();
      };
      showcase.appendChild(getTunaBtn);
    }

    body.appendChild(showcase);

    const activeAuraPills = Object.values(this.save.ownedCats)
      .map((s) => {
        const d = CAT_BY_ID[s.id];
        if (!d) return '';
        const lt = locCatTrait(d.id, d.traitDesc, d.auraLabel);
        return `<span class="aura-pill">+${d.auraPerStar * s.stars}% ${lt.aura}</span>`;
      })
      .filter(Boolean);
    if (activeAuraPills.length > 0) {
      const auraBox = document.createElement('div');
      auraBox.className = 'aura-summary';
      auraBox.innerHTML = `<strong style="width:100%;">${ico('star', 13)} ${t('passiveAuras')}</strong>${activeAuraPills.join('')}`;
      body.appendChild(auraBox);
    }
  }

  private renderCatInspectorOverlay(parentBackdrop: HTMLElement, catId: string): void {
    const def = CAT_BY_ID[catId];
    if (!def) return;
    const owned = this.save.ownedCats[def.id];
    const rar = RARITY_META[def.rarity];
    const synMeta = SYNERGY_INFO[def.synergyTag];
    const tagLabel = locSynergyTag(def.synergyTag);
    const lt = locCatTrait(def.id, def.traitDesc, def.auraLabel);
    const equippedIdx = this.save.equippedSquad.slice(0, this.save.unlockedSlots).indexOf(def.id);
    const stars = owned?.stars ?? 1;
    const needShards = owned ? getShardsForNextStar(stars) : 0;
    const canAscend = Boolean(owned && needShards > 0 && owned.shards >= needShards);

    const sheetBackdrop = document.createElement('div');
    sheetBackdrop.className = 'cat-sheet-backdrop';
    sheetBackdrop.onclick = (e) => {
      if (e.target === sheetBackdrop) {
        soundEngine.play('click');
        this.inspectedCatId = null;
        this.forceRender();
      }
    };

    const sheet = document.createElement('div');
    sheet.className = `cat-sheet cat-sheet--${def.rarity}`;
    sheet.innerHTML = `
      <div class="cat-sheet-head" style="background:${rar.color};">
        <div class="cat-sheet-tags">
          <span class="rarity-tag" style="background:rgba(42,22,8,0.34);">${locRarity(def.rarity)}</span>
          <span class="rarity-tag" style="background:${synMeta.color};">${tagLabel}</span>
        </div>
        <button class="icon-btn modal-close-btn cat-sheet-x" type="button">${ico('close', 15)}</button>
      </div>
      <div class="cat-sheet-body">
        <div class="cat-sheet-hero">
          <div class="cat-sheet-portrait">
            <img src="${getCatPortraitDataUrl(def.id)}" alt="${def.name}" draggable="false" />
          </div>
          <div class="cat-sheet-meta">
            <div class="cat-sheet-name">${def.name} ${owned ? `<span class="cat-sheet-lv">Lv.${owned.level}</span>` : ''}</div>
            ${
              owned
                ? `<div class="star-row" style="font-size:15px;">${'★'.repeat(stars)}${'☆'.repeat(MAX_CAT_STARS - stars)}</div>`
                : `<div style="font-size:12px;font-weight:700;color:#7a5634;">${t('adoptHint')}</div>`
            }
            <div class="cat-sheet-desc">${lt.desc}</div>
          </div>
        </div>
        <div class="cat-sheet-stats" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px;">
          <div class="stat-box" style="padding:5px 4px;"><div class="stat-val" style="font-size:13px;">${ico('heart', 14)} ${Math.round(def.baseHp * (1 + ((owned?.level ?? 1) - 1) * 0.18) * (1 + (stars - 1) * 0.18))}</div><div class="stat-lbl">HP</div></div>
          <div class="stat-box" style="padding:5px 4px;"><div class="stat-val" style="font-size:13px;">${ico('sword', 14)} ${Math.round(def.baseDamage * (1 + ((owned?.level ?? 1) - 1) * 0.18) * (1 + (stars - 1) * 0.18))}</div><div class="stat-lbl">ATK</div></div>
          <div class="stat-box" style="padding:5px 4px;"><div class="stat-val" style="font-size:13px;">${ico('target', 14)} ${def.attackRange}</div><div class="stat-lbl">RNG</div></div>
        </div>
        <div class="cat-sheet-aura">
          ${ico('star', 14)} <span><strong>+${def.auraPerStar * stars}%</strong> ${lt.aura}</span>
        </div>
        ${
          owned && needShards > 0
            ? `<div class="cat-sheet-shards">
                <div class="cat-sheet-shard-lbl"><span>${t('starShards')}</span><span>${owned.shards} / ${needShards}</span></div>
                <div class="mission-bar"><div class="mission-bar-fill" style="width:${Math.min(100, Math.round((owned.shards / needShards) * 100))}%"></div></div>
              </div>`
            : ''
        }
      </div>
    `;

    const closeX = sheet.querySelector('.cat-sheet-x') as HTMLButtonElement;
    closeX.onclick = () => {
      soundEngine.play('click');
      this.inspectedCatId = null;
      this.forceRender();
    };

    const sheetBody = sheet.querySelector('.cat-sheet-body')!;

    if (owned) {
      if (canAscend) {
        const ascBtn = document.createElement('button');
        ascBtn.className = 'btn-gold btn-full';
        ascBtn.textContent = t('ascendBtn', { s: stars + 1 });
        ascBtn.onclick = () => {
          if (owned.shards < needShards || owned.stars >= MAX_CAT_STARS) return;
          owned.shards -= needShards;
          owned.stars += 1;
          scheduleSave(this.save, true);
          this.engine.setSave(this.save);
          soundEngine.play('promote');
          platformBridge.haptic('success', this.save.hapticsEnabled);
          platformBridge.sendAnalytics('cat_ascended', { cat_id: def.id, stars: owned.stars });
          this.showToast(t('catNowStars', { name: def.name, s: owned.stars }));
        };
        sheetBody.appendChild(ascBtn);
      }

      const actions = document.createElement('div');
      actions.className = 'cat-sheet-actions';

      const eqBtn = document.createElement('button');
      eqBtn.style.flex = '1';
      if (equippedIdx >= 0) {
        const equippedCount = this.save.equippedSquad.slice(0, this.save.unlockedSlots).filter(Boolean).length;
        eqBtn.className = equippedCount > 1 ? 'btn-muted' : 'btn-muted';
        eqBtn.textContent =
          equippedCount > 1
            ? t('removeSlot', { n: equippedIdx + 1 })
            : t('inSlot', { n: equippedIdx + 1 });
        eqBtn.disabled = equippedCount <= 1;
        eqBtn.onclick = () => {
          if (equippedCount <= 1) return;
          this.save.equippedSquad[equippedIdx] = null;
          scheduleSave(this.save, true);
          this.engine.setSave(this.save);
          soundEngine.play('click');
          this.forceRender();
        };
      } else {
        eqBtn.className = 'btn-primary';
        eqBtn.textContent = t('equipSlot', { n: this.selectedSlot + 1 });
        eqBtn.onclick = () => {
          for (let s = 0; s < 6; s++) {
            if (this.save.equippedSquad[s] === def.id) this.save.equippedSquad[s] = null;
          }
          this.save.equippedSquad[this.selectedSlot] = def.id;
          scheduleSave(this.save, true);
          this.engine.setSave(this.save);
          soundEngine.play('rally');
          this.inspectedCatId = null;
          this.forceRender();
        };
      }
      actions.appendChild(eqBtn);

      const upgCost = getCatPermUpgradeCost(owned.level);
      const canUpg = this.save.tunaCans >= upgCost;
      const upgBtn = document.createElement('button');
      upgBtn.style.flex = '1';
      upgBtn.className = canUpg ? 'btn-gold' : 'btn-muted';
      upgBtn.innerHTML = `${t('upgrade')} · ${ico('tuna', 14)}${upgCost}`;
      upgBtn.disabled = !canUpg;
      upgBtn.onclick = () => {
        if (this.save.tunaCans < upgCost) return;
        this.save.tunaCans -= upgCost;
        owned.level += 1;
        scheduleSave(this.save, true);
        this.engine.setSave(this.save);
        soundEngine.play('upgrade');
        platformBridge.haptic('light', this.save.hapticsEnabled);
        telemetry.trackUpgrade('cat_perm', def.id, owned.level);
        this.forceRender();
      };
      actions.appendChild(upgBtn);

      sheetBody.appendChild(actions);
    } else {
      const goAdopt = document.createElement('button');
      goAdopt.className = 'btn-primary btn-full';
      goAdopt.textContent = t('goToAdopt');
      goAdopt.onclick = () => {
        soundEngine.play('click');
        this.inspectedCatId = null;
        this.squadSubTab = 'adopt';
        this.forceRender();
      };
      sheetBody.appendChild(goAdopt);
    }

    sheetBackdrop.appendChild(sheet);
    parentBackdrop.appendChild(sheetBackdrop);
  }

  private fillMissionsBody(body: HTMLElement): void {
    const tabs = document.createElement('div');
    tabs.className = 'dock-tabs';
    const claimableMs = countClaimableMilestones(this.save);
    const claimableB = countClaimableMissions(this.save) + (this.isDailyClaimable() ? 1 : 0);
    const claimableBest = countClaimableBestiary(this.save);

    const t1 = document.createElement('button');
    t1.className = `dock-tab ${this.bountySubTab === 'bounties' ? 'active' : ''}`;
    t1.innerHTML = `${ico('quests', 14)} ${t('questTabDaily')}${claimableB > 0 ? ` (${claimableB})` : ''}`;
    t1.onclick = () => {
      this.bountySubTab = 'bounties';
      soundEngine.play('tab');
      this.forceRender();
    };

    const t2 = document.createElement('button');
    t2.className = `dock-tab ${this.bountySubTab === 'milestones' ? 'active' : ''}`;
    t2.innerHTML = `${ico('trophy', 14)} ${t('questTabWaves')}${claimableMs > 0 ? ` (${claimableMs})` : ''}`;
    t2.onclick = () => {
      this.bountySubTab = 'milestones';
      soundEngine.play('tab');
      this.forceRender();
    };

    const t3 = document.createElement('button');
    t3.className = `dock-tab ${this.bountySubTab === 'bestiary' ? 'active' : ''}`;
    t3.innerHTML = `${ico('paw', 14)} ${t('questTabBestiary')}${claimableBest > 0 ? ` (${claimableBest})` : ''}`;
    t3.onclick = () => {
      this.bountySubTab = 'bestiary';
      soundEngine.play('tab');
      this.forceRender();
    };

    tabs.appendChild(t1);
    tabs.appendChild(t2);
    tabs.appendChild(t3);
    body.appendChild(tabs);

    if (this.bountySubTab === 'milestones') {
      this.fillMilestonesSubTab(body);
      return;
    }
    if (this.bountySubTab === 'bestiary') {
      this.fillBestiarySubTab(body);
      return;
    }

    const dLbl = document.createElement('div');
    dLbl.className = 'section-label';
    dLbl.textContent = t('sevenDayTreats');
    body.appendChild(dLbl);

    const claimable = this.isDailyClaimable();
    const curDay = this.save.dailyDayIndex % DAILY_REWARDS.length;
    const grid = document.createElement('div');
    grid.className = 'daily-grid';

    for (let i = 0; i < DAILY_REWARDS.length; i++) {
      const r = DAILY_REWARDS[i];
      const claimed = !claimable && curDay === 0 ? true : i < curDay;
      const isToday = i === curDay && claimable;
      const tile = document.createElement('div');
      tile.className = `daily-tile ${claimed ? 'claimed' : ''} ${isToday ? 'today' : ''}`;
      if (i === 6) tile.style.gridColumn = 'span 2';
      tile.innerHTML = `
        <div style="font-weight:700;">${t('dayNum', { n: r.day })}</div>
        <div style="display:flex;justify-content:center;gap:4px;align-items:center;">${ico('tuna', 12)}${r.tuna} ${ico('tag', 12)}${r.tags}</div>
        <div style="font-size:10px;font-weight:700;color:${claimed ? '#288a3c' : '#8a5314'};">${claimed ? t('done') : isToday ? t('ready') : i === curDay ? t('next') : t('locked')}</div>
      `;
      grid.appendChild(tile);
    }
    body.appendChild(grid);

    if (claimable) {
      const r = DAILY_REWARDS[curDay];
      const claimBtn = document.createElement('button');
      claimBtn.className = 'btn-primary btn-full';
      claimBtn.innerHTML = `${ico('gift', 17)} ${t('claimDay', { d: r.day, t: r.tuna, g: r.tags })}`;
      claimBtn.onclick = () => {
        this.save.tunaCans += r.tuna;
        this.save.dogTags += r.tags;
        this.save.lastDailyClaimDate = getTodayKey();
        this.save.dailyDayIndex = (curDay + 1) % DAILY_REWARDS.length;
        scheduleSave(this.save, true);
        soundEngine.play('adopt');
        platformBridge.haptic('success', this.save.hapticsEnabled);
        platformBridge.sendAnalytics('daily_treat_claimed', { day: r.day });
        this.showToast(t('toastClaimed', { t: r.tuna, g: r.tags }));
      };
      body.appendChild(claimBtn);
    }

    const mLbl = document.createElement('div');
    mLbl.className = 'section-label';
    mLbl.textContent = t('activeBounties');
    body.appendChild(mLbl);

    const list = document.createElement('div');
    list.className = 'perm-list';
    for (let i = 0; i < this.save.missions.length; i++) {
      const m = this.save.missions[i];
      const done = m.progress >= m.target;
      const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));

      const row = document.createElement('div');
      row.className = 'perm-row';
      row.innerHTML = `
        <div style="flex:1;min-width:0;">
          <div style="font-weight:700;font-size:13px;">${locMissionTitle(m.metric, m.target)}</div>
          <div style="font-size:11px;color:#6e5644;display:flex;align-items:center;gap:5px;">
            <span>${m.progress}/${m.target}</span>
            <span>·</span>
            <span>${ico('tuna', 12)}${m.rewardTuna}</span>
            <span>${ico('tag', 12)}${m.rewardTags}</span>
          </div>
          <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = done ? 'btn-primary' : 'btn-muted';
      btn.textContent = done ? t('claim') : `${pct}%`;
      btn.disabled = !done;
      btn.onclick = () => {
        if (!done) return;
        this.save.tunaCans += m.rewardTuna;
        this.save.dogTags += m.rewardTags;
        this.save.missionsCompleted += 1;
        const otherMetrics = this.save.missions.filter((_, idx) => idx !== i).map((x) => x.metric);
        this.save.missions[i] = generateMission(this.save.missionsCompleted + 3 + i, otherMetrics);
        scheduleSave(this.save, true);
        soundEngine.play('promote');
        platformBridge.haptic('success', this.save.hapticsEnabled);
        platformBridge.sendAnalytics('mission_claimed', { metric: m.metric, total: this.save.missionsCompleted });
        this.showToast(t('toastClaimed', { t: m.rewardTuna, g: m.rewardTags }));
      };
      row.appendChild(btn);
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  private fillMilestonesSubTab(body: HTMLElement): void {
    for (const tier of WORLD_TIERS) {
      const tierBest = this.save.tierBestWaves[tier.id] || 0;
      const lbl = document.createElement('div');
      lbl.className = 'section-label';
      lbl.style.color = tier.badgeColor;
      lbl.textContent = t('tierBestLbl', { t: tier.id, name: locTierName(tier.id), w: tierBest });
      body.appendChild(lbl);

      const list = document.createElement('div');
      list.className = 'perm-list';
      for (const ms of WAVE_MILESTONES.filter((m) => m.tierId === tier.id)) {
        const claimed = this.save.claimedMilestones.includes(ms.id);
        const reached = tierBest >= ms.wave;
        const row = document.createElement('div');
        row.className = `milestone-row ${claimed ? 'claimed' : ''}`;
        row.innerHTML = `
          <div>
            <div style="font-weight:700;font-size:13px;">
              ${t('wave', { n: ms.wave })}
              ${ms.unlocksNextTier ? `<span class="rarity-tag" style="background:#2b82d9;margin-left:4px;">${t('unlocksTier', { t: tier.id + 1 })}</span>` : ''}
            </div>
            <div style="font-size:11px;color:#6e5644;display:flex;align-items:center;gap:6px;">
              <span>${ico('tuna', 12)} ${ms.rewardTuna}</span>
              <span>${ico('tag', 12)} ${ms.rewardTags}</span>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        if (claimed) {
          btn.className = 'btn-muted';
          btn.textContent = t('done');
          btn.disabled = true;
        } else if (reached) {
          btn.className = 'btn-primary';
          btn.textContent = t('claim');
          btn.onclick = () => {
            this.save.claimedMilestones.push(ms.id);
            this.save.tunaCans += ms.rewardTuna;
            this.save.dogTags += ms.rewardTags;
            scheduleSave(this.save, true);
            soundEngine.play('adopt');
            platformBridge.haptic('success', this.save.hapticsEnabled);
            platformBridge.sendAnalytics('milestone_claimed', { milestone: ms.id });
            this.showToast(t('toastClaimed', { t: ms.rewardTuna, g: ms.rewardTags }));
          };
        } else {
          btn.className = 'btn-muted';
          btn.textContent = `${tierBest}/${ms.wave}`;
          btn.disabled = true;
        }
        row.appendChild(btn);
        list.appendChild(row);
      }
      body.appendChild(list);
    }
  }

  private fillBestiarySubTab(body: HTMLElement): void {
    const discoveredCount = this.save.discoveredDogs.length;
    const hdr = document.createElement('div');
    hdr.className = 'section-label';
    hdr.textContent = t('fieldGuide', { cur: discoveredCount, max: DOG_ORDER.length });
    body.appendChild(hdr);

    const list = document.createElement('div');
    list.className = 'bestiary-grid';

    for (const kind of DOG_ORDER) {
      const def = DOG_DEFS[kind];
      const ld = locDog(kind);
      const discovered = this.save.discoveredDogs.includes(kind);
      const claimed = this.save.claimedBestiary.includes(kind);

      const card = document.createElement('div');
      card.className = `bestiary-card ${discovered ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="bestiary-portrait">
          <img src="${getDogPortraitDataUrl(kind)}" alt="${discovered ? ld.name : '???'}" />
        </div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <span style="font-weight:700;font-size:13.5px;">${discovered ? ld.name : '???'}</span>
            ${def.isBoss ? `<span class="rarity-tag" style="background:#d93848;">${t('bossTag')}</span>` : ''}
            ${def.isTreasure ? `<span class="rarity-tag" style="background:#d68b0e;">${t('rareTag')}</span>` : ''}
          </div>
          <div style="font-size:11px;color:#664d3b;line-height:1.25;margin-top:2px;">
            ${discovered ? ld.blurb : t('encounterWave', { w: def.minWave })}
          </div>
        </div>
      `;

      const btn = document.createElement('button');
      if (discovered && !claimed) {
        btn.className = 'btn-gold';
        btn.innerHTML = `+${BESTIARY_REWARD_TUNA} ${ico('tuna', 12)}`;
        btn.onclick = () => {
          if (this.save.claimedBestiary.includes(kind)) return;
          this.save.claimedBestiary.push(kind);
          this.save.tunaCans += BESTIARY_REWARD_TUNA;
          scheduleSave(this.save, true);
          soundEngine.play('adopt');
          platformBridge.haptic('success', this.save.hapticsEnabled);
          platformBridge.sendAnalytics('bestiary_claimed', { dog: kind });
          this.showToast(t('toastBestiaryClaim', { n: BESTIARY_REWARD_TUNA, name: ld.name }));
        };
      } else if (claimed) {
        btn.className = 'btn-muted';
        btn.textContent = t('done');
        btn.disabled = true;
      } else {
        btn.className = 'btn-muted';
        btn.innerHTML = ico('lock', 13);
        btn.disabled = true;
      }
      card.appendChild(btn);
      list.appendChild(card);
    }

    body.appendChild(list);
  }

  private performAdoption(): void {
    const cost = getAdoptionCost(this.save.adoptedCount);
    if (this.save.tunaCans < cost) return;

    const isFirstAdoption = this.save.adoptedCount === 0;
    this.save.tunaCans -= cost;
    this.save.adoptedCount += 1;

    const guaranteedPity = this.save.pityCounter >= PITY_GUARANTEE_THRESHOLD - 1;
    const rolled = rollRandomCat(
      guaranteedPity,
      isFirstAdoption ? Object.keys(this.save.ownedCats) : []
    );
    const isEpicPlus =
      rolled.rarity === 'epic' ||
      rolled.rarity === 'legendary' ||
      rolled.rarity === 'mythic' ||
      rolled.rarity === 'glorious';
    this.save.pityCounter = isEpicPlus ? 0 : this.save.pityCounter + 1;

    const existing = this.save.ownedCats[rolled.id];
    const isDuplicate = Boolean(existing);
    let shardsNow = 0;
    let shardsNeeded = 0;

    if (existing) {
      existing.shards += 1;
      shardsNow = existing.shards;
      shardsNeeded = getShardsForNextStar(existing.stars);
      if (existing.stars >= MAX_CAT_STARS) existing.level += 1;
    } else {
      this.save.ownedCats[rolled.id] = { id: rolled.id, level: 1, stars: 1, shards: 0 };
      shardsNow = 0;
      shardsNeeded = getShardsForNextStar(1);
      for (let i = 0; i < this.save.unlockedSlots; i++) {
        if (!this.save.equippedSquad[i]) {
          this.save.equippedSquad[i] = rolled.id;
          break;
        }
      }
    }

    scheduleSave(this.save, true);
    this.engine.setSave(this.save);
    soundEngine.play('adopt');
    platformBridge.haptic('success', this.save.hapticsEnabled);
    telemetry.trackCatAdopted(rolled.id, rolled.rarity, isDuplicate);

    this.revealCat = { cat: rolled, isDuplicate, guaranteedPity, shardsNow, shardsNeeded };
    this.forceRender();
  }

  private renderRevealModal(): void {
    const rev = this.revealCat!;
    const rar = RARITY_META[rev.cat.rarity];
    const lt = locCatTrait(rev.cat.id, rev.cat.traitDesc, rev.cat.auraLabel);

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.innerHTML = `
      <div class="modal-header" style="background:${rar.color};">
        <h2 class="modal-title">${ico('star', 20)} ${rev.isDuplicate ? t('starShard') : t('newPawtector')}</h2>
      </div>
      <div class="modal-body">
        <div class="reveal-box">
          <span class="rarity-tag" style="background:${rar.color};font-size:11px;">${locRarity(rev.cat.rarity)}${rev.guaranteedPity ? ' · ★' : ''}</span>
          <div style="margin:8px 0;"><img src="${getCatPortraitDataUrl(rev.cat.id)}" alt="${rev.cat.name}" /></div>
          <div style="font-weight:700;font-size:23px;">${rev.cat.name}</div>
          <div style="font-size:12px;color:#544032;margin-top:3px;">${lt.desc}</div>
          <div style="font-size:11px;font-weight:700;color:#8a5314;margin-top:5px;">
            +${rev.cat.auraPerStar}% ${lt.aura} / ★
          </div>
          ${
            rev.isDuplicate
              ? `<div style="margin-top:7px;font-weight:700;color:#288a3c;">
                  ${
                    rev.shardsNeeded > 0 && rev.shardsNow >= rev.shardsNeeded
                      ? t('shardReady', { cur: rev.shardsNow, need: rev.shardsNeeded })
                      : rev.shardsNeeded > 0
                        ? t('shardCount', { cur: rev.shardsNow, need: rev.shardsNeeded })
                        : t('maxStarBonus')
                  }
                </div>`
              : ''
          }
        </div>
      </div>
    `;
    const okBtn = document.createElement('button');
    okBtn.className = 'btn-primary btn-full';
    okBtn.textContent = t('continueBtn');
    okBtn.onclick = () => {
      soundEngine.play('click');
      this.revealCat = null;
      this.forceRender();
    };
    card.querySelector('.modal-body')!.appendChild(okBtn);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  private fillShopBody(body: HTMLElement): void {
    const rewardedSupported = platformBridge.isRewardedSupported();
    if (rewardedSupported) {
      const todayKey = getTodayKey();
      const usedToday = this.save.freeTunaAdDate === todayKey ? this.save.freeTunaAdCount : 0;
      const remaining = Math.max(0, FREE_TUNA_DAILY_CAP - usedToday);

      const freeRow = document.createElement('div');
      freeRow.className = 'perm-row';
      freeRow.innerHTML = `
        <div class="perm-info">
          <div class="perm-ico">${ico('tuna', 21)}</div>
          <div>
            <div style="font-weight:700;font-size:14px;">${t('freeTunaTitle')}</div>
            <div style="font-size:11px;color:#6e5644;">${remaining > 0 ? t('freeTunaLeft', { n: remaining }) : t('dailyAdCapReached')}</div>
          </div>
        </div>
      `;
      const adBtn = document.createElement('button');
      adBtn.className = remaining > 0 ? 'btn-gold' : 'btn-muted';
      adBtn.disabled = remaining <= 0;
      adBtn.innerHTML =
        remaining > 0 ? `${ico('ad', 15)} +15 (${remaining}/${FREE_TUNA_DAILY_CAP})` : `0/${FREE_TUNA_DAILY_CAP}`;
      adBtn.onclick = async () => {
        if (this.shopActionBusy) return;
        const today = getTodayKey();
        const used = this.save.freeTunaAdDate === today ? this.save.freeTunaAdCount : 0;
        if (used >= FREE_TUNA_DAILY_CAP) {
          this.showToast(t('dailyAdCapReached'));
          this.forceRender();
          return;
        }
        this.shopActionBusy = true;
        adBtn.disabled = true;
        try {
          const ok = await platformBridge.showRewarded('free_tuna');
          if (ok) {
            this.save.freeTunaAdDate = today;
            this.save.freeTunaAdCount = used + 1;
            this.save.tunaCans += 15;
            scheduleSave(this.save, true);
            soundEngine.play('adopt');
            platformBridge.haptic('success', this.save.hapticsEnabled);
            this.showToast(t('toastFreeTuna'));
          } else {
            this.showToast(t('adNotReady'));
          }
        } finally {
          this.shopActionBusy = false;
          this.forceRender();
        }
      };
      freeRow.appendChild(adBtn);
      body.appendChild(freeRow);

      const frenzyRow = document.createElement('div');
      frenzyRow.className = 'perm-row';
      frenzyRow.innerHTML = `
        <div class="perm-info">
          <div class="perm-ico">${ico('bolt', 21)}</div>
          <div>
            <div style="font-weight:700;font-size:14px;">${t('frenzyShopTitle')}</div>
            <div style="font-size:11px;color:#6e5644;">${t('frenzyShopDesc')}</div>
          </div>
        </div>
      `;
      const frenzyBtn = document.createElement('button');
      const activeFrenzy = (this.hud?.frenzyBoostRemaining || 0) > 0;
      frenzyBtn.className = activeFrenzy ? 'btn-muted' : 'btn-blue';
      frenzyBtn.innerHTML = activeFrenzy ? t('active') : `${ico('ad', 15)} ${t('boost')}`;
      frenzyBtn.disabled = activeFrenzy;
      frenzyBtn.onclick = async () => {
        if (this.shopActionBusy) return;
        this.shopActionBusy = true;
        frenzyBtn.disabled = true;
        try {
          const ok = await this.engine.activateFrenzyBoost();
          if (ok) this.showToast(t('toastFrenzyActive'));
          else this.showToast(t('adNotReady'));
        } finally {
          this.shopActionBusy = false;
          this.forceRender();
        }
      };
      frenzyRow.appendChild(frenzyBtn);
      body.appendChild(frenzyRow);
    }

    const billingSupported = platformBridge.isBillingSupported();
    const secLbl = document.createElement('div');
    secLbl.className = 'section-label';
    secLbl.textContent = billingSupported ? t('packs') : t('mobilePacks');
    body.appendChild(secLbl);

    for (const prod of FURTIFIED_STORE_PRODUCTS) {
      const lp = locStoreProduct(prod.icon);
      const starterOwned = Boolean(this.save.starterCrownOwned || this.save.starterPackBought);
      const alreadyOwned = Boolean(
        (prod.removesAds && this.save.adsRemoved) ||
          (prod.isStarterBundle && starterOwned)
      );
      const row = document.createElement('div');
      row.className = 'perm-row';
      row.innerHTML = `
        <div class="perm-info">
          <div class="perm-ico">${ico(prod.isStarterBundle ? 'gift' : prod.removesAds ? 'crown' : 'tuna', 21)}</div>
          <div>
            <div style="font-weight:700;font-size:13px;">
              ${lp.title}
              ${
                prod.isStarterBundle && starterOwned
                  ? `<span class="rarity-tag starter-crown-chip" style="margin-left:4px;">${t('starterCrownBadge')}</span>`
                  : lp.badge
                    ? `<span class="rarity-tag" style="background:#e04f26;margin-left:4px;">${lp.badge}</span>`
                    : ''
              }
            </div>
            <div style="font-size:11px;color:#6e5644;">${lp.subtitle}</div>
          </div>
        </div>
      `;
      const buyBtn = document.createElement('button');
      buyBtn.className = alreadyOwned || !billingSupported ? 'btn-muted' : 'btn-primary';
      buyBtn.textContent = alreadyOwned ? t('owned') : platformBridge.getLocalizedPrice(prod);
      buyBtn.disabled = alreadyOwned || !billingSupported;
      buyBtn.onclick = () => void this.handlePurchase(prod);
      row.appendChild(buyBtn);
      body.appendChild(row);
    }

    if (billingSupported) {
      const restoreBtn = document.createElement('button');
      restoreBtn.className = 'btn-blue btn-full';
      restoreBtn.textContent = t('restorePurchases');
      restoreBtn.onclick = async () => {
        if (this.shopActionBusy) return;
        this.shopActionBusy = true;
        restoreBtn.disabled = true;
        try {
          const ids = await platformBridge.restorePurchases();
          let restored = false;
          if (ids.includes(IAP_ID_REMOVE_ADS)) {
            if (!this.save.adsRemoved) {
              this.save.adsRemoved = true;
            }
            restored = true;
          }
          if (ids.includes(IAP_ID_STARTER)) {
            // Restore permanent +10% Starter Crown passive cleanly without double-granting one-time currency!
            this.save.starterPackBought = true;
            this.save.starterCrownOwned = true;
            restored = true;
          }
          if (restored) {
            scheduleSave(this.save, true);
            this.showToast(t('purchasesRestored'));
            this.forceRender();
          } else {
            this.showToast(t('noPurchasesFound'));
          }
        } finally {
          this.shopActionBusy = false;
          restoreBtn.disabled = false;
        }
      };
      body.appendChild(restoreBtn);

      const privacyUrl = platformBridge.getPrivacyPolicyUrl();
      const showPrivacyOpts = platformBridge.isPrivacyOptionsRequired();
      if (privacyUrl || showPrivacyOpts) {
        const legalRow = document.createElement('div');
        legalRow.style.cssText =
          'display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;text-align:center;font-size:11px;font-weight:700;color:#6e4a2e;margin-top:2px;';
        if (privacyUrl) {
          const link = document.createElement('a');
          link.href = privacyUrl;
          link.target = '_blank';
          link.rel = 'noopener';
          link.style.cssText = 'color:#6e4a2e;text-decoration:underline;';
          link.textContent = t('privacyPolicy');
          legalRow.appendChild(link);
        }
        if (showPrivacyOpts) {
          const optsBtn = document.createElement('button');
          optsBtn.type = 'button';
          optsBtn.style.cssText =
            'background:none;border:none;padding:0;color:#6e4a2e;text-decoration:underline;font:inherit;cursor:pointer;';
          optsBtn.textContent = t('adPrivacy');
          optsBtn.onclick = () => {
            void platformBridge.showPrivacyOptionsForm().then(() => this.forceRender());
          };
          legalRow.appendChild(optsBtn);
        }
        body.appendChild(legalRow);
      }
    }
  }

  private async handlePurchase(prod: FurtifiedStoreProduct): Promise<void> {
    if (this.shopActionBusy) return;
    const starterOwned = Boolean(this.save.starterCrownOwned || this.save.starterPackBought);
    if ((prod.removesAds && this.save.adsRemoved) || (prod.isStarterBundle && starterOwned)) {
      this.showToast(t('alreadyOwned'));
      return;
    }
    this.shopActionBusy = true;
    try {
      const res = await platformBridge.purchaseProduct(prod);
      if (!res.success) {
        if (res.pending) {
          this.showToast(t('pendingPurchase'));
        } else if (res.alreadyOwned && !prod.isConsumable) {
          if (prod.removesAds) this.save.adsRemoved = true;
          if (prod.isStarterBundle) {
            this.save.starterPackBought = true;
            this.save.starterCrownOwned = true;
          }
          scheduleSave(this.save, true);
          this.showToast(t('purchasesRestored'));
          this.forceRender();
        } else if (!res.cancelled) {
          this.showToast(res.error || t('purchaseFailed'));
        }
        return;
      }
      if (res.transactionId) this.processedTxIds.add(res.transactionId);
      if (prod.removesAds) this.save.adsRemoved = true;
      if (prod.isStarterBundle || prod.grantsStarterCrown) {
        this.save.starterPackBought = true;
        this.save.starterCrownOwned = true;
      }
      if (prod.tunaGrant) this.save.tunaCans += prod.tunaGrant;
      if (prod.dogTagGrant) this.save.dogTags += prod.dogTagGrant;
      scheduleSave(this.save, true);
      soundEngine.play('adopt');
      platformBridge.haptic('success', this.save.hapticsEnabled);
      this.showToast(t('unlockedBang', { name: locStoreProduct(prod.icon).title }));
      this.forceRender();
    } finally {
      this.shopActionBusy = false;
    }
  }

  private appendSettingsControls(body: Element, includePrivacy: boolean): void {
    // 3 Playful Square Icon Toggle Tiles (Music, SFX, Haptics — Zero Wordy Sentences!)
    const toggleRow = document.createElement('div');
    toggleRow.className = 'icon-toggle-row';

    const mkToggle = (icon: IconName, on: boolean, title: string, fn: () => void) => {
      const b = document.createElement('button');
      b.className = `icon-toggle-tile ${on ? 'on' : 'off'}`;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.innerHTML = `${ico(icon, 28)}`;
      b.onclick = fn;
      toggleRow.appendChild(b);
    };

    const musicOn = !(this.save.musicMuted || this.save.muted);
    const sfxOn = !(this.save.sfxMuted || this.save.muted);

    mkToggle('music', musicOn, 'Music', () => {
      if (this.save.muted) {
        this.save.muted = false;
        this.save.musicMuted = false;
      } else {
        this.save.musicMuted = !this.save.musicMuted;
      }
      soundEngine.setUserMuted(this.save.muted);
      soundEngine.setMusicMuted(this.save.musicMuted);
      scheduleSave(this.save, true);
      this.forceRender();
    });

    mkToggle(sfxOn ? 'soundOn' : 'soundOff', sfxOn, 'SFX', () => {
      if (this.save.muted) {
        this.save.muted = false;
        this.save.sfxMuted = false;
      } else {
        this.save.sfxMuted = !this.save.sfxMuted;
      }
      soundEngine.setUserMuted(this.save.muted);
      soundEngine.setSfxMuted(this.save.sfxMuted);
      if (!this.save.sfxMuted) soundEngine.play('click');
      scheduleSave(this.save, true);
      this.forceRender();
    });

    mkToggle('vibe', this.save.hapticsEnabled, 'Haptics', () => {
      this.save.hapticsEnabled = !this.save.hapticsEnabled;
      scheduleSave(this.save, true);
      this.forceRender();
    });

    body.appendChild(toggleRow);

    // 6-Language Switcher Pills (EN · 日本語 · 한국어 · 中文 · DE · ES)
    const langGrid = document.createElement('div');
    langGrid.className = 'lang-grid';
    for (const code of LANG_ORDER) {
      const lb = document.createElement('button');
      lb.className = `lang-pill ${getLang() === code ? 'active' : ''}`;
      lb.textContent = LANG_LABELS[code];
      lb.onclick = () => {
        if (getLang() === code) return;
        setLang(code);
        this.save.language = code;
        scheduleSave(this.save, true);
        soundEngine.play('click');
        this.forceRender();
      };
      langGrid.appendChild(lb);
    }
    body.appendChild(langGrid);

    if (includePrivacy) {
      if (platformBridge.isPrivacyOptionsRequired()) {
        const privacyBtn = document.createElement('button');
        privacyBtn.className = 'btn-blue btn-full';
        privacyBtn.textContent = t('adPrivacy');
        privacyBtn.onclick = () => {
          void platformBridge.showPrivacyOptionsForm().then(() => this.forceRender());
        };
        body.appendChild(privacyBtn);
      }
      const privacyUrl = platformBridge.getPrivacyPolicyUrl();
      if (privacyUrl) {
        const link = document.createElement('a');
        link.href = privacyUrl;
        link.target = '_blank';
        link.rel = 'noopener';
        link.style.cssText =
          'text-align:center;font-size:12px;font-weight:700;color:#6e4a2e;text-decoration:underline;';
        link.textContent = t('privacyPolicy');
        body.appendChild(link);
      }
    }
  }

  private renderSettingsModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.onclick = (e) => {
      if (e.target === backdrop) {
        soundEngine.play('click');
        this.settingsOpen = false;
        this.forceRender();
      }
    };

    const card = document.createElement('div');
    card.className = 'modal-card modal-card--compact';
    card.innerHTML = `
      <div class="modal-header modal-header--upgrades">
        <h2 class="modal-title">${ico('gear', 22)} ${t('settingsTitle')}</h2>
      </div>
      <div class="modal-body"></div>
    `;
    const header = card.querySelector('.modal-header')!;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'icon-btn modal-close-btn';
    closeBtn.innerHTML = ico('close', 17);
    closeBtn.onclick = () => {
      soundEngine.play('click');
      this.settingsOpen = false;
      this.forceRender();
    };
    header.appendChild(closeBtn);

    const body = card.querySelector('.modal-body')!;
    this.appendSettingsControls(body, true);

    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  private renderPauseModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const card = document.createElement('div');
    card.className = 'modal-card modal-card--compact';
    card.innerHTML = `
      <div class="modal-header modal-header--upgrades"><h2 class="modal-title">${ico('gear', 22)} ${t('pauseTitle')}</h2></div>
      <div class="modal-body"></div>
    `;
    const body = card.querySelector('.modal-body')!;
    this.appendSettingsControls(body, false);

    // 3 Crisp Icon-First Action Buttons (Resume, Retry, Camp)
    const actionRow = document.createElement('div');
    actionRow.className = 'icon-action-row';

    const mkAct = (icon: IconName, cls: string, title: string, fn: () => void) => {
      const b = document.createElement('button');
      b.className = `${cls} icon-action-btn`;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.innerHTML = ico(icon, 28);
      b.onclick = fn;
      actionRow.appendChild(b);
    };

    mkAct('home', 'btn-blue', 'Camp', () => this.engine.returnToTitle());
    mkAct('replay', 'btn-gold', 'Restart', () => {
      soundEngine.setPaused(false);
      if (this.hud?.isDailySiege) this.engine.startDailySiege();
      else this.engine.startNewRun();
    });
    mkAct('play', 'btn-primary', 'Resume', () => this.engine.setManualPaused(false));

    body.appendChild(actionRow);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }

  private renderDefeatModal(hud: HudSnapshot): void {
    const s = hud.summary;
    if (!s) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const card = document.createElement('div');
    card.className = 'modal-card modal-card--compact';
    card.innerHTML = `
      <div class="modal-header ${s.isNewBest ? 'modal-header--best' : 'modal-header--daily'}">
        <h2 class="modal-title">${ico(s.isNewBest ? 'trophy' : 'dog', 24)} ${s.isNewBest ? t('newBest') : t('overrun')}</h2>
      </div>
      <div class="modal-body">
        ${
          s.newlyUnlockedTier
            ? `<div class="adopt-banner" style="justify-content:center;font-weight:700;">${ico('crown', 18)} T${s.newlyUnlockedTier} ${locTierName(s.newlyUnlockedTier)}!</div>`
            : ''
        }
        ${
          s.newlyUnlockedCommander
            ? `<div class="adopt-banner" style="justify-content:center;font-weight:700;">${ico('star', 18)} ${locCommander(s.newlyUnlockedCommander).name}!</div>`
            : ''
        }
        <div class="summary-stats">
          <div class="stat-box stat-box--ico">${ico('trophy', 26)}<div class="stat-val">W${s.waveReached}</div></div>
          <div class="stat-box stat-box--ico">${ico('dog', 26)}<div class="stat-val">${s.kills}</div></div>
          <div class="stat-box stat-box--ico">${ico('tag', 26)}<div class="stat-val">+${s.dogTagsEarned}</div></div>
          <div class="stat-box stat-box--ico">${ico('tuna', 26)}<div class="stat-val">+${s.tunaCansEarned}</div></div>
        </div>
      </div>
    `;
    const body = card.querySelector('.modal-body')!;

    const runDefeatAction = async (btn: HTMLButtonElement, fn: () => Promise<void>) => {
      if (this.defeatActionBusy) return;
      this.defeatActionBusy = true;
      btn.disabled = true;
      try {
        await fn();
      } finally {
        this.defeatActionBusy = false;
        btn.disabled = false;
      }
    };

    if (hud.reviveAvailable && !s.doubled && platformBridge.isRewardedSupported()) {
      const revBtn = document.createElement('button');
      revBtn.className = 'btn-gold btn-full';
      revBtn.innerHTML = `${ico('heart', 22)} +65% ${ico('ad', 20)}`;
      revBtn.onclick = () =>
        void runDefeatAction(revBtn, async () => {
          const ok = await this.engine.tryReviveWithAd();
          if (!ok) this.showToast(t('adNotReady'));
        });
      body.appendChild(revBtn);
    }

    if (!s.doubled && (s.dogTagsEarned > 0 || s.tunaCansEarned > 0) && platformBridge.isRewardedSupported()) {
      const dblBtn = document.createElement('button');
      dblBtn.className = 'btn-blue btn-full';
      dblBtn.innerHTML = `${ico('ad', 20)} 2× ${ico('tag', 18)} ${ico('tuna', 18)}`;
      dblBtn.onclick = () =>
        void runDefeatAction(dblBtn, async () => {
          const ok = await this.engine.tryDoubleRunLoot();
          if (!ok) this.showToast(t('adNotReady'));
        });
      body.appendChild(dblBtn);
    }

    const row = document.createElement('div');
    row.className = 'icon-action-row';

    const canBuyUpgradeOrAdopt =
      UPGRADE_META.some((m) => this.save.dogTags >= getPermUpgradeCost(m.key, this.save.permUpgrades[m.key])) ||
      this.save.tunaCans >= 15;
    const hubBtn = document.createElement('button');
    hubBtn.className = 'btn-gold icon-action-btn';
    hubBtn.style.position = 'relative';
    hubBtn.title = 'Camp';
    hubBtn.setAttribute('aria-label', 'Camp');
    hubBtn.innerHTML = `${ico('home', 26)}${canBuyUpgradeOrAdopt ? '<span class="badge-dot">!</span>' : ''}`;
    hubBtn.onclick = () =>
      void runDefeatAction(hubBtn, () => this.engine.finalizeDefeatAndExit('camp'));
    row.appendChild(hubBtn);

    const retryBtn = document.createElement('button');
    retryBtn.className = 'btn-primary icon-action-btn icon-action-btn--wide';
    retryBtn.title = 'Play Again';
    retryBtn.setAttribute('aria-label', 'Play Again');
    retryBtn.innerHTML = `${ico('replay', 26)}`;
    retryBtn.onclick = () =>
      void runDefeatAction(retryBtn, () => this.engine.finalizeDefeatAndExit('retry'));
    row.appendChild(retryBtn);

    body.appendChild(row);
    backdrop.appendChild(card);
    this.root.appendChild(backdrop);
  }
}
