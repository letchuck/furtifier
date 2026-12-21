import {
  CROSS_PROMO_STRINGS,
  CrossPromoGame,
  CrossPromoLang,
  normalizeCrossPromoLang,
  sortCatalogForSource,
} from './catalog';

export interface CrossPromoConfig {
  /** Game id (e.g. 'rampage', 'pirate-skip', 'unbolt') or Android package name */
  sourceAppId: string;
  /** Returns current UI language code (e.g. 'en', 'pt-BR', 'ja') */
  getLanguage?: () => string;
  /** Optional analytics callback wired into Supabase telemetry */
  onTrack?: (eventName: string, props?: Record<string, string | number | boolean>) => void;
  /** Optional callbacks to pause/resume gameplay while the shelf modal is open */
  onOpen?: () => void;
  onClose?: () => void;
  /** Optional remote JSON override URL for live re-ordering */
  remoteManifestUrl?: string;
}

export interface CrossPromoPillOptions {
  /** Returns true when the floating pill should be visible (e.g. Title / Menu / Map — NEVER active gameplay) */
  isVisible: () => boolean;
  /** Corner anchor so it never collides with existing HUD controls */
  corner?: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';
  /** Extra CSS offset from the corner (px) */
  offsetX?: number;
  offsetY?: number;
  /** Polling interval (ms) to sync visibility with game state */
  pollMs?: number;
}

const REMOTE_CACHE_KEY = 'ikemoto_xpromo_order_v1';
const REMOTE_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const DEFAULT_REMOTE_URL = 'https://www.ikemotosystems.com/cross-promo.json';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { Capacitor?: CapacitorGlobal };
  return w.Capacitor ?? null;
}

function isAutomatedCapture(): boolean {
  if (typeof window === 'undefined') return true;
  const w = window as unknown as { __vt?: unknown };
  if (w.__vt) return true;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return true;
  return false;
}

function isPlayGamaBuild(): boolean {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    if (env?.VITE_PLATFORM === 'playgama') return true;
  } catch {
    // ignore
  }
  return false;
}

function isPreviewForced(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('xpromo') === '1';
  } catch {
    return false;
  }
}

export function isCrossPromoEnabled(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (isPlayGamaBuild()) return false;
  if (isAutomatedCapture()) return false;
  if (isPreviewForced()) return true;
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.());
}

export function detectMobilePlatform(): 'android' | 'ios' | 'web' {
  const cap = getCapacitor();
  const p = cap?.getPlatform?.();
  if (p === 'android') return 'android';
  if (p === 'ios') return 'ios';
  if (typeof navigator !== 'undefined') {
    if (/android/i.test(navigator.userAgent)) return 'android';
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return 'ios';
  }
  return 'web';
}

export function buildStoreUrl(
  game: CrossPromoGame,
  sourceAppId: string,
  placement: string,
  platform: 'android' | 'ios' | 'web'
): string {
  const safeSrc = sourceAppId.replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'studio';
  const safePlace = placement.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'shelf';
  if (platform === 'ios') {
    return `https://apps.apple.com/app/id${encodeURIComponent(game.iosAppId)}?ct=xpromo_${safeSrc}_${safePlace}&mt=8`;
  }
  const referrer = `utm_source=ikemoto_xpromo&utm_medium=${safeSrc}&utm_campaign=${safePlace}`;
  return `https://play.google.com/store/apps/details?id=${encodeURIComponent(game.androidPackage)}&referrer=${encodeURIComponent(referrer)}`;
}

let activeConfig: CrossPromoConfig | null = null;
let cachedRemoteOrder: string[] | null = null;
let remoteFetched = false;
let styleInjected = false;
let modalRoot: HTMLDivElement | null = null;
let isModalOpen = false;
let floatingPillEl: HTMLButtonElement | null = null;
let floatingTimer: number | null = null;

function loadCachedRemoteOrder(): string[] | null {
  if (cachedRemoteOrder) return cachedRemoteOrder;
  try {
    const raw = window.localStorage.getItem(REMOTE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; order?: string[] };
    if (
      parsed &&
      typeof parsed.ts === 'number' &&
      Date.now() - parsed.ts < REMOTE_CACHE_TTL_MS &&
      Array.isArray(parsed.order)
    ) {
      cachedRemoteOrder = parsed.order;
      return cachedRemoteOrder;
    }
  } catch {
    // ignore
  }
  return null;
}

function refreshRemoteOrderInBackground(url: string): void {
  if (remoteFetched || typeof fetch !== 'function') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  remoteFetched = true;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tid = controller ? window.setTimeout(() => controller.abort(), 2500) : null;
  void fetch(url, { signal: controller?.signal, cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data: { featuredOrder?: unknown } | null) => {
      if (data && Array.isArray(data.featuredOrder)) {
        const order = data.featuredOrder.filter((x): x is string => typeof x === 'string');
        if (order.length > 0) {
          cachedRemoteOrder = order;
          try {
            window.localStorage.setItem(
              REMOTE_CACHE_KEY,
              JSON.stringify({ ts: Date.now(), order })
            );
          } catch {
            // ignore
          }
        }
      }
    })
    .catch(() => {
      // Silent fallback to bundled catalog
    })
    .finally(() => {
      if (tid !== null) window.clearTimeout(tid);
    });
}

function getLang(): CrossPromoLang {
  const raw =
    activeConfig?.getLanguage?.() ||
    (typeof navigator !== 'undefined' ? navigator.language : 'en');
  return normalizeCrossPromoLang(raw);
}

function ensureStyles(): void {
  if (styleInjected || typeof document === 'undefined') return;
  styleInjected = true;
  const style = document.createElement('style');
  style.id = 'ikemoto-xpromo-styles';
  style.textContent = `
    #ikemoto-xpromo-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: max(14px, env(safe-area-inset-top, 14px)) max(12px, env(safe-area-inset-right, 12px)) max(14px, env(safe-area-inset-bottom, 14px)) max(12px, env(safe-area-inset-left, 12px));
      background: rgba(7, 10, 18, 0.82);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #f8fafc;
      box-sizing: border-box;
      opacity: 0;
      transition: opacity 180ms ease-out;
      touch-action: manipulation;
    }
    #ikemoto-xpromo-backdrop.ixp-open {
      opacity: 1;
    }
    #ikemoto-xpromo-backdrop * {
      box-sizing: border-box;
    }
    .ixp-sheet {
      width: min(560px, 100%);
      max-height: min(86vh, 720px);
      display: flex;
      flex-direction: column;
      background: linear-gradient(165deg, #141c2f 0%, #0d1322 100%);
      border: 1px solid rgba(250, 204, 21, 0.28);
      border-radius: 22px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.05) inset;
      overflow: hidden;
      transform: translateY(14px) scale(0.97);
      transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    #ikemoto-xpromo-backdrop.ixp-open .ixp-sheet {
      transform: translateY(0) scale(1);
    }
    .ixp-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 16px 18px 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: linear-gradient(180deg, rgba(250, 204, 21, 0.08) 0%, rgba(250, 204, 21, 0) 100%);
      flex-shrink: 0;
    }
    .ixp-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.14em;
      color: #facc15;
      background: rgba(250, 204, 21, 0.14);
      border: 1px solid rgba(250, 204, 21, 0.32);
      border-radius: 999px;
      padding: 3px 9px;
      margin-bottom: 4px;
    }
    .ixp-title {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      line-height: 1.15;
      color: #ffffff;
    }
    .ixp-subtitle {
      margin: 2px 0 0;
      font-size: 12px;
      color: #94a3b8;
    }
    .ixp-close {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.08);
      color: #f8fafc;
      font-size: 20px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }
    .ixp-close:active {
      transform: scale(0.92);
      background: rgba(255, 255, 255, 0.16);
    }
    .ixp-body {
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: 14px 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .ixp-section-label {
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.12em;
      color: #94a3b8;
      margin: 0 0 8px 2px;
    }
    .ixp-hero {
      display: flex;
      align-items: center;
      gap: 13px;
      padding: 13px;
      border-radius: 16px;
      background: linear-gradient(135deg, rgba(250, 204, 21, 0.16) 0%, rgba(30, 41, 59, 0.9) 62%);
      border: 1px solid rgba(250, 204, 21, 0.42);
      cursor: pointer;
      text-align: left;
      width: 100%;
      color: inherit;
      transition: transform 140ms ease, border-color 140ms ease;
      -webkit-tap-highlight-color: transparent;
    }
    .ixp-hero:active {
      transform: scale(0.985);
    }
    .ixp-hero-icon {
      width: 64px;
      height: 64px;
      border-radius: 15px;
      object-fit: cover;
      flex-shrink: 0;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.42);
      border: 1px solid rgba(255, 255, 255, 0.18);
    }
    .ixp-hero-meta {
      flex: 1;
      min-width: 0;
    }
    .ixp-hero-pill {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.1em;
      color: #111827;
      background: #facc15;
      border-radius: 999px;
      padding: 2px 7px;
      margin-bottom: 4px;
    }
    .ixp-game-title {
      margin: 0;
      font-size: 14.5px;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.22;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ixp-game-desc {
      margin: 3px 0 0;
      font-size: 11.5px;
      line-height: 1.32;
      color: #cbd5e1;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .ixp-cta {
      flex-shrink: 0;
      padding: 8px 12px;
      border-radius: 999px;
      background: linear-gradient(180deg, #facc15 0%, #eab308 100%);
      color: #0f172a;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.04em;
      box-shadow: 0 4px 12px rgba(234, 179, 8, 0.35);
      white-space: nowrap;
    }
    .ixp-grid {
      display: grid;
      grid-template-columns: repeat(1, minmax(0, 1fr));
      gap: 9px;
    }
    @media (min-width: 480px) {
      .ixp-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .ixp-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      border-radius: 14px;
      background: rgba(30, 41, 59, 0.68);
      border: 1px solid rgba(255, 255, 255, 0.09);
      cursor: pointer;
      text-align: left;
      width: 100%;
      color: inherit;
      transition: transform 120ms ease, background 120ms ease;
      -webkit-tap-highlight-color: transparent;
    }
    .ixp-card:active {
      transform: scale(0.98);
      background: rgba(51, 65, 85, 0.82);
    }
    .ixp-card-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid rgba(255, 255, 255, 0.14);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.32);
    }
    .ixp-card-meta {
      flex: 1;
      min-width: 0;
    }
    .ixp-card-genre {
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.08em;
      opacity: 0.9;
      margin-bottom: 1px;
    }
    .ixp-card-title {
      margin: 0;
      font-size: 13px;
      font-weight: 700;
      color: #f8fafc;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ixp-card-desc {
      margin: 2px 0 0;
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ixp-card-cta {
      flex-shrink: 0;
      padding: 6px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.18);
      color: #f8fafc;
      font-size: 10.5px;
      font-weight: 800;
      white-space: nowrap;
    }
    .ixp-floating-pill {
      position: fixed;
      z-index: 2147482000;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 11px 5px 5px;
      border-radius: 999px;
      border: 1.5px solid rgba(250, 204, 21, 0.55);
      background: linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(30, 41, 59, 0.92));
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
      color: #fef08a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.02em;
      cursor: pointer;
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      -webkit-tap-highlight-color: transparent;
      transition: transform 140ms ease, opacity 180ms ease;
    }
    .ixp-floating-pill:active {
      transform: scale(0.94);
    }
    .ixp-floating-pill img {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      object-fit: cover;
      border: 1px solid rgba(255, 255, 255, 0.25);
    }
    .ixp-menu-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1px solid rgba(250, 204, 21, 0.45);
      background: linear-gradient(135deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%);
      color: #fef08a;
      font-weight: 800;
      font-size: 13px;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    .ixp-menu-btn img {
      width: 22px;
      height: 22px;
      border-radius: 5px;
      object-fit: cover;
    }
  `;
  document.head.appendChild(style);
}

function openExternalStore(url: string): void {
  try {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(() => a.remove(), 250);
    }
  } catch {
    window.location.href = url;
  }
}

export function initCrossPromo(config: CrossPromoConfig): void {
  activeConfig = config;
  if (!isCrossPromoEnabled()) return;
  loadCachedRemoteOrder();
  refreshRemoteOrderInBackground(config.remoteManifestUrl || DEFAULT_REMOTE_URL);
}

export function isCrossPromoModalOpen(): boolean {
  return isModalOpen;
}

export function closeCrossPromoShelf(): void {
  if (!isModalOpen) return;
  isModalOpen = false;
  const el = modalRoot;
  modalRoot = null;
  if (el) {
    el.classList.remove('ixp-open');
    window.setTimeout(() => el.remove(), 190);
  }
  activeConfig?.onClose?.();
}

export function getCrossPromoLabel(): string {
  return CROSS_PROMO_STRINGS[getLang()].buttonLabel;
}

export function getFeaturedCrossPromoGame(): CrossPromoGame | null {
  if (!activeConfig) return null;
  const list = sortCatalogForSource(activeConfig.sourceAppId, loadCachedRemoteOrder());
  return list[0] ?? null;
}

export function openCrossPromoShelf(placement = 'menu'): boolean {
  if (!isCrossPromoEnabled() || !activeConfig) return false;
  if (isModalOpen) return true;
  ensureStyles();

  const cfg = activeConfig;
  const lang = getLang();
  const str = CROSS_PROMO_STRINGS[lang];
  const platform = detectMobilePlatform();
  const games = sortCatalogForSource(cfg.sourceAppId, loadCachedRemoteOrder());
  if (games.length === 0) return false;

  const hero = games[0];
  const rest = games.slice(1);

  isModalOpen = true;
  cfg.onOpen?.();
  cfg.onTrack?.('cross_promo_opened', {
    source_app: cfg.sourceAppId,
    placement,
    platform,
    featured_app: hero.id,
  });

  const backdrop = document.createElement('div');
  backdrop.id = 'ikemoto-xpromo-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', str.modalTitle);

  const sheet = document.createElement('div');
  sheet.className = 'ixp-sheet';

  const header = document.createElement('div');
  header.className = 'ixp-header';

  const headerText = document.createElement('div');
  const badge = document.createElement('span');
  badge.className = 'ixp-badge';
  badge.textContent = str.studioBadge;
  const title = document.createElement('h2');
  title.className = 'ixp-title';
  title.textContent = str.modalTitle;
  const sub = document.createElement('p');
  sub.className = 'ixp-subtitle';
  sub.textContent = str.modalSubtitle;
  headerText.append(badge, title, sub);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ixp-close';
  closeBtn.setAttribute('aria-label', str.closeLabel);
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', () => closeCrossPromoShelf());

  header.append(headerText, closeBtn);

  const body = document.createElement('div');
  body.className = 'ixp-body';

  const handleSelect = (game: CrossPromoGame, rank: number) => {
    const url = buildStoreUrl(game, cfg.sourceAppId, placement, platform);
    cfg.onTrack?.('cross_promo_click', {
      source_app: cfg.sourceAppId,
      target_app: game.id,
      target_pkg: game.androidPackage,
      placement,
      rank,
      platform,
    });
    openExternalStore(url);
  };

  // Featured Hero section
  const heroWrap = document.createElement('div');
  const heroBtn = document.createElement('button');
  heroBtn.type = 'button';
  heroBtn.className = 'ixp-hero';

  const heroIcon = document.createElement('img');
  heroIcon.className = 'ixp-hero-icon';
  heroIcon.src = hero.icon;
  heroIcon.alt = hero.title[lang];

  const heroMeta = document.createElement('div');
  heroMeta.className = 'ixp-hero-meta';
  const heroPill = document.createElement('span');
  heroPill.className = 'ixp-hero-pill';
  heroPill.textContent = `★ ${str.featuredLabel}`;
  const heroTitle = document.createElement('div');
  heroTitle.className = 'ixp-game-title';
  heroTitle.textContent = hero.title[lang];
  const heroDesc = document.createElement('div');
  heroDesc.className = 'ixp-game-desc';
  heroDesc.textContent = hero.tagline[lang];
  heroMeta.append(heroPill, heroTitle, heroDesc);

  const heroCta = document.createElement('span');
  heroCta.className = 'ixp-cta';
  heroCta.textContent = str.ctaFree;

  heroBtn.append(heroIcon, heroMeta, heroCta);
  heroBtn.addEventListener('click', () => handleSelect(hero, 1));
  heroWrap.appendChild(heroBtn);
  body.appendChild(heroWrap);

  // Full studio catalog grid
  const listWrap = document.createElement('div');
  const secLabel = document.createElement('div');
  secLabel.className = 'ixp-section-label';
  secLabel.textContent = str.moreLabel;
  listWrap.appendChild(secLabel);

  const grid = document.createElement('div');
  grid.className = 'ixp-grid';

  rest.forEach((game, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'ixp-card';

    const icon = document.createElement('img');
    icon.className = 'ixp-card-icon';
    icon.src = game.icon;
    icon.alt = game.title[lang];

    const meta = document.createElement('div');
    meta.className = 'ixp-card-meta';
    const genre = document.createElement('div');
    genre.className = 'ixp-card-genre';
    genre.style.color = game.accent;
    genre.textContent = str.genreLabels[game.genre];
    const gTitle = document.createElement('div');
    gTitle.className = 'ixp-card-title';
    gTitle.textContent = game.title[lang];
    const gDesc = document.createElement('div');
    gDesc.className = 'ixp-card-desc';
    gDesc.textContent = game.tagline[lang];
    meta.append(genre, gTitle, gDesc);

    const cta = document.createElement('span');
    cta.className = 'ixp-card-cta';
    cta.textContent = str.ctaPlay;

    card.append(icon, meta, cta);
    card.addEventListener('click', () => handleSelect(game, idx + 2));
    grid.appendChild(card);
  });

  listWrap.appendChild(grid);
  body.appendChild(listWrap);

  sheet.append(header, body);
  backdrop.appendChild(sheet);

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeCrossPromoShelf();
  });

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      closeCrossPromoShelf();
      window.removeEventListener('keydown', onKeyDown);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  document.body.appendChild(backdrop);
  modalRoot = backdrop;
  requestAnimationFrame(() => backdrop.classList.add('ixp-open'));
  return true;
}

/**
 * Builds a clean, localized "More Games" button for native Settings / Menu / Hub modals.
 * Returns null on PlayGama Web so web builds remain 100% external-link free.
 */
export function createCrossPromoMenuButton(placement = 'settings'): HTMLButtonElement | null {
  if (!isCrossPromoEnabled() || !activeConfig) return null;
  ensureStyles();
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ixp-menu-btn';
  const featured = getFeaturedCrossPromoGame();
  if (featured?.icon) {
    const img = document.createElement('img');
    img.src = featured.icon;
    img.alt = '';
    btn.appendChild(img);
  }
  const span = document.createElement('span');
  span.textContent = `${getCrossPromoLabel()} · Ikemoto Systems`;
  btn.appendChild(span);
  btn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    openCrossPromoShelf(placement);
  });
  return btn;
}

/**
 * Mounts a compact safe-area-aware floating pill button that ONLY renders when
 * `opts.isVisible()` returns true (Title / Lobby / Pause / Game Over — hidden during active play).
 * No-op on PlayGama Web.
 */
export function mountFloatingCrossPromoPill(opts: CrossPromoPillOptions): () => void {
  if (!isCrossPromoEnabled() || !activeConfig) return () => {};
  ensureStyles();
  unmountFloatingCrossPromoPill();

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ixp-floating-pill';
  btn.style.display = 'none';

  const corner = opts.corner ?? 'bottom-left';
  const ox = opts.offsetX ?? 12;
  const oy = opts.offsetY ?? 12;
  if (corner.includes('bottom')) {
    btn.style.bottom = `calc(env(safe-area-inset-bottom, 0px) + ${oy}px)`;
  } else {
    btn.style.top = `calc(env(safe-area-inset-top, 0px) + ${oy}px)`;
  }
  if (corner.includes('left')) {
    btn.style.left = `calc(env(safe-area-inset-left, 0px) + ${ox}px)`;
  } else {
    btn.style.right = `calc(env(safe-area-inset-right, 0px) + ${ox}px)`;
  }

  const featured = getFeaturedCrossPromoGame();
  if (featured?.icon) {
    const img = document.createElement('img');
    img.src = featured.icon;
    img.alt = '';
    btn.appendChild(img);
  }
  const label = document.createElement('span');
  label.textContent = getCrossPromoLabel();
  btn.appendChild(label);

  btn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    openCrossPromoShelf('floating_lobby');
  });

  document.body.appendChild(btn);
  floatingPillEl = btn;

  const sync = () => {
    if (!floatingPillEl) return;
    const show = !isModalOpen && Boolean(opts.isVisible());
    floatingPillEl.style.display = show ? 'inline-flex' : 'none';
    label.textContent = getCrossPromoLabel();
  };
  sync();
  floatingTimer = window.setInterval(sync, opts.pollMs ?? 250);

  return () => unmountFloatingCrossPromoPill();
}

export function unmountFloatingCrossPromoPill(): void {
  if (floatingTimer !== null) {
    window.clearInterval(floatingTimer);
    floatingTimer = null;
  }
  if (floatingPillEl) {
    floatingPillEl.remove();
    floatingPillEl = null;
  }
}
