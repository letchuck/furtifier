/**
 * Hand-painted WebP game icons (18 studio-painted 96x96 transparent assets in public/icons/)
 * plus minimal crisp geometric SVG glyphs for utility controls (play, pause, close, sound, lock, etc.).
 */

const INK = '#3b261b';

export type IconName =
  | 'fish'
  | 'tag'
  | 'tuna'
  | 'heart'
  | 'play'
  | 'pause'
  | 'gear'
  | 'home'
  | 'replay'
  | 'dog'
  | 'music'
  | 'vibe'
  | 'soundOn'
  | 'soundOff'
  | 'patrol'
  | 'daily'
  | 'upgrades'
  | 'squad'
  | 'quests'
  | 'shop'
  | 'catnip'
  | 'barrage'
  | 'roar'
  | 'sword'
  | 'bolt'
  | 'target'
  | 'paw'
  | 'zzz'
  | 'trophy'
  | 'gift'
  | 'lock'
  | 'star'
  | 'ad'
  | 'close'
  | 'crown';

const PAINTED_ICONS: Partial<Record<IconName, string>> = {
  upgrades: './icons/upgrades.webp',
  squad: './icons/squad.webp',
  quests: './icons/quests.webp',
  shop: './icons/shop.webp',
  patrol: './icons/patrol.webp',
  daily: './icons/daily.webp',
  catnip: './icons/catnip.webp',
  barrage: './icons/barrage.webp',
  roar: './icons/roar.webp',
  sword: './icons/sword.webp',
  heart: './icons/heart.webp',
  bolt: './icons/bolt.webp',
  target: './icons/target.webp',
  paw: './icons/paw.webp',
  zzz: './icons/zzz.webp',
  fish: './icons/fish.webp',
  tag: './icons/tag.webp',
  tuna: './icons/tuna.webp',
};

const SVG_PATHS: Partial<Record<IconName, string>> = {
  play: `<path d="M7.5 5.2v13.6L19.5 12 7.5 5.2z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  pause: `<rect x="6.5" y="5" width="4" height="14" rx="1.6" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.6" fill="currentColor"/>`,
  gear: `<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  home: `<path d="M4.5 11.2L12 4.8l7.5 6.4v8a1.4 1.4 0 0 1-1.4 1.4H5.9a1.4 1.4 0 0 1-1.4-1.4v-8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><rect x="10" y="13.5" width="4" height="6.8" rx="1" fill="#fffaf0"/>`,
  replay: `<path d="M18.5 12a6.5 6.5 0 1 1-1.9-4.6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M18.2 3.8l1.2 4.8-4.8-.6 3.6-4.2z" fill="currentColor"/>`,
  dog: `<ellipse cx="12" cy="13" rx="6.8" ry="5.8" fill="#d99b66" stroke="${INK}" stroke-width="1.8"/><ellipse cx="6.2" cy="11.5" rx="2.2" ry="3.5" transform="rotate(14 6.2 11.5)" fill="#9c6137" stroke="${INK}" stroke-width="1.6"/><ellipse cx="17.8" cy="11.5" rx="2.2" ry="3.5" transform="rotate(-14 17.8 11.5)" fill="#9c6137" stroke="${INK}" stroke-width="1.6"/><ellipse cx="12" cy="15.2" rx="4" ry="2.6" fill="#f7dec0"/><circle cx="9.6" cy="11.4" r="1.2" fill="${INK}"/><circle cx="14.4" cy="11.4" r="1.2" fill="${INK}"/><ellipse cx="12" cy="14" rx="1.5" ry="1" fill="${INK}"/>`,
  music: `<path d="M9 17V6.5l10-2v10.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="2.5" fill="currentColor"/><circle cx="17" cy="15.5" r="2.5" fill="currentColor"/>`,
  vibe: `<rect x="7" y="4.5" width="10" height="15" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 8.5c-.9 1.8-.9 5.2 0 7M20 8.5c.9 1.8.9 5.2 0 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`,
  soundOn: `<path d="M4.5 9.5h3.8l4.8-4v13l-4.8-4H4.5z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M16 9a4 4 0 0 1 0 6M18.6 6.5a7.2 7.2 0 0 1 0 11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
  soundOff: `<path d="M4.5 9.5h3.8l4.8-4v13l-4.8-4H4.5z" fill="currentColor" opacity="0.5"/><path d="M16 9l5 6M21 9l-5 6" stroke="#e53935" stroke-width="2.4" stroke-linecap="round"/>`,
  trophy: `<path d="M7 5h10v5a5 5 0 0 1-10 0V5z" fill="#f7b731" stroke="${INK}" stroke-width="1.8"/><path d="M7 7H4.5a2 2 0 0 0 0 4H7M17 7h2.5a2 2 0 0 1 0 4H17M12 15v4M8.5 19h7" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`,
  gift: `<rect x="4" y="9.5" width="16" height="10.5" rx="2.2" fill="#eb5757" stroke="${INK}" stroke-width="1.8"/><rect x="3" y="6.2" width="18" height="3.8" rx="1.4" fill="#f7b731" stroke="${INK}" stroke-width="1.7"/><path d="M12 6.2v13.8" stroke="#f7b731" stroke-width="2.6"/>`,
  lock: `<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" fill="#c7bba8" stroke="${INK}" stroke-width="1.8"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke="${INK}" stroke-width="2"/>`,
  star: `<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.9L12 3.5z" fill="#f7b731" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  ad: `<rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="#f7b731" stroke="${INK}" stroke-width="1.8"/><path d="M10 9l5.5 3-5.5 3V9z" fill="${INK}"/>`,
  close: `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>`,
  crown: `<path d="M4 17l1.5-9 4.5 4 2-6 2 6 4.5-4L20 17H4z" fill="#f7b731" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
};

export function ico(name: IconName, size = 18, cls = 'ui-ico'): string {
  const imgUrl = PAINTED_ICONS[name];
  if (imgUrl) {
    return `<img class="${cls} ui-ico-img" src="${imgUrl}" width="${size}" height="${size}" alt="" draggable="false" />`;
  }
  const path = SVG_PATHS[name] || '';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}
