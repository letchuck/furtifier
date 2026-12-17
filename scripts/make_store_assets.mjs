/**
 * Generates ALL App Store Connect (2026 specs) & Google Play Store graphical assets
 * for Furtified! (opaque RGB PNGs, zero alpha channel):
 *
 * App Store Connect (ios-assets/):
 *   - screenshots/iphone-dynamic-island/01..05.png  (1206 x 2622)
 *   - screenshots/iphone-duo/01..05.png             (2007 x 2853)
 *   - screenshots/ipad-13/01..05.png                (2048 x 2732)
 *   - screenshots/iap-review/01..04.png             (1290 x 2796)
 *   - marketing/header-5244x2950.png                (5244 x 2950)
 *   - marketing/search-1920x1280.png                (1920 x 1280)
 *
 * Google Play Store (android-assets/play-store/):
 *   - icon-512x512.png                              (512 x 512)
 *   - feature-graphic-1024x500.png                  (1024 x 500)
 *   - phone/01..05.png                              (1080 x 1920)
 *   - tablet-10/01..05.png                          (1600 x 2560)
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = process.cwd();
const DIST_IOS = path.join(ROOT, 'dist-ios');

const IOS_OUT = path.join(ROOT, 'ios-assets');
const RAW_DIR = path.join(IOS_OUT, 'screenshots', 'raw');
const FINAL_IPHONE = path.join(IOS_OUT, 'screenshots', 'iphone-dynamic-island');
const FINAL_DUO = path.join(IOS_OUT, 'screenshots', 'iphone-duo');
const FINAL_IPAD = path.join(IOS_OUT, 'screenshots', 'ipad-13');
const FINAL_IAP = path.join(IOS_OUT, 'screenshots', 'iap-review');
const MARKETING_DIR = path.join(IOS_OUT, 'marketing');

const PLAY_OUT = path.join(ROOT, 'android-assets', 'play-store');
const PLAY_PHONE = path.join(PLAY_OUT, 'phone');
const PLAY_TAB = path.join(PLAY_OUT, 'tablet-10');

for (const d of [
  RAW_DIR,
  FINAL_IPHONE,
  FINAL_DUO,
  FINAL_IPAD,
  FINAL_IAP,
  MARKETING_DIR,
  PLAY_OUT,
  PLAY_PHONE,
  PLAY_TAB,
]) {
  mkdirSync(d, { recursive: true });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function startStaticServer(dir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      let full = path.join(dir, rel);
      if (!existsSync(full) || statSync(full).isDirectory()) {
        full = path.join(dir, 'index.html');
      }
      try {
        const data = readFileSync(full);
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve);
      this.ws.addEventListener('error', reject);
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Eval failed');
    }
    return res.result?.value;
  }
  async capturePng(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  close() {
    this.ws.close();
  }
}

async function launchChrome() {
  const userDataDir = path.join(os.tmpdir(), `furtified-store-assets-${Date.now()}`);
  mkdirSync(userDataDir, { recursive: true });
  const port = 9420 + Math.floor(Math.random() * 60);
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu-sandbox',
      '--autoplay-policy=no-user-gesture-required',
      '--hide-scrollbars',
      '--mute-audio',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) {
        wsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch {
      // retry
    }
    await sleep(250);
  }
  if (!wsUrl) {
    proc.kill();
    throw new Error('Chrome DevTools failed to start');
  }
  const cdp = new CdpClient(wsUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  return { proc, cdp, userDataDir };
}

function makeRichShowcaseSave() {
  return {
    version: 5,
    dogTags: 420,
    tunaCans: 85,
    bestWave: 14,
    selectedTier: 1,
    unlockedTier: 3,
    tierBestWaves: { 1: 14, 2: 11, 3: 5, 4: 0 },
    claimedMilestones: [3, 5, 10],
    discoveredDogs: ['grunt', 'chihuahua', 'dasher', 'poodle', 'raider', 'medic', 'boss_barkus'],
    claimedBestiary: ['grunt', 'chihuahua', 'dasher'],
    dailySiegeDate: '',
    dailySiegeBestWave: 0,
    dailySiegeClaimedDate: '',
    totalRuns: 6,
    totalKills: 340,
    unlockedSlots: 4,
    equippedSquad: ['zapper', 'marmalade', 'snowclaw', 'azure', null, null],
    ownedCats: {
      zapper: { id: 'zapper', level: 4, stars: 2, shards: 1 },
      marmalade: { id: 'marmalade', level: 4, stars: 2, shards: 0 },
      skye: { id: 'skye', level: 2, stars: 1, shards: 1 },
      snowclaw: { id: 'snowclaw', level: 3, stars: 2, shards: 0 },
      pinky: { id: 'pinky', level: 2, stars: 1, shards: 0 },
      azure: { id: 'azure', level: 3, stars: 1, shards: 0 },
      inky: { id: 'inky', level: 2, stars: 1, shards: 0 },
    },
    selectedCommander: 'smoky',
    unlockedCommanders: ['smoky', 'frostwhisker'],
    permUpgrades: {
      damage: 4,
      health: 3,
      attackSpeed: 3,
      attackRange: 2,
      squadSpeed: 2,
      squadRespawn: 2,
      bonusFish: 2,
      bonusTags: 2,
      bonusTuna: 1,
    },
    adsRemoved: false,
    starterPackBought: false,
    muted: true,
    musicMuted: true,
    sfxMuted: true,
    hapticsEnabled: true,
    adoptedCount: 5,
    pityCounter: 3,
    missions: [],
    missionsCompleted: 4,
    dailyDayIndex: 2,
    lastDailyClaimDate: '2026-12-17',
    lastPatrolClaimAt: Date.now() - 45 * 60 * 1000,
  };
}

async function captureDeviceSet(cdp, gameUrl, label, width, height, dpr, safeTop, safeBottom) {
  console.log(`\n[Capture] ${label} (${width}x${height} @ ${dpr}x)`);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile: true,
  });

  const seedJson = JSON.stringify(makeRichShowcaseSave());

  async function bootFresh(tier = 1, commander = 'smoky') {
    const save = JSON.parse(seedJson);
    save.selectedTier = tier;
    save.selectedCommander = commander;
    await cdp.send('Page.navigate', { url: gameUrl });
    await sleep(600);
    await cdp.eval(`(() => {
      localStorage.clear();
      localStorage.setItem('CapacitorStorage.furtified_save_v1', ${JSON.stringify(JSON.stringify(save))});
    })()`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(1100);
    await cdp.eval(`(() => {
      document.documentElement.style.setProperty('--safe-top', '${safeTop}px');
      document.documentElement.style.setProperty('--safe-bottom', '${safeBottom}px');
    })()`);
    await sleep(350);
  }

  const out = {};

  // 1. Hub Screen (Tier 3 Frostpeak Glade + Frostwhisker Commander — distinct snowy winter biome!)
  await bootFresh(3, 'frostwhisker');
  out.hub = path.join(RAW_DIR, `${label}_01_hub.png`);
  await cdp.capturePng(out.hub);
  console.log('  + hub (T3 Frostpeak Glade)');

  if (process.argv.includes('--slide5-only')) {
    return out;
  }

  // 2. Squad Screen (Colorful 3-tab collection with 7 owned cats)
  await bootFresh(1, 'smoky');
  await cdp.eval(`document.querySelector('[aria-label="Squad"]')?.click()`);
  await sleep(450);
  out.squad = path.join(RAW_DIR, `${label}_02_squad.png`);
  await cdp.capturePng(out.squad);
  console.log('  + squad');

  // 3. Shop Screen (for iPhone IAP Review Screenshots)
  if (label === 'iphone_iap') {
    await cdp.eval(`document.querySelector('.modal-close-btn')?.click()`);
    await sleep(250);
    await cdp.eval(`document.querySelector('[aria-label="Shop"]')?.click()`);
    await sleep(450);
    out.shop = path.join(RAW_DIR, `${label}_shop.png`);
    await cdp.capturePng(out.shop);
    console.log('  + shop (IAP review base)');
    return out;
  }

  // 4. Active Wave 1 Combat (Catnip Frenzy + Yarn Barrage flying!)
  await bootFresh(1);
  await cdp.eval(`document.querySelector('.play-cta')?.click()`);
  await sleep(3200);
  await cdp.eval(`(() => {
    const b1 = document.querySelector('.skill-btn--catnip');
    const b2 = document.querySelector('.skill-btn--barrage');
    if (b1) b1.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    if (b2) b2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  })()`);
  await sleep(320);
  out.combat = path.join(RAW_DIR, `${label}_03_combat.png`);
  await cdp.capturePng(out.combat);
  console.log('  + combat (Meadow action)');

  // 5. Desert Biome (Tier 2) Combat Action!
  await bootFresh(2);
  await cdp.eval(`document.querySelector('.play-cta')?.click()`);
  await sleep(3400);
  await cdp.eval(`(() => {
    const spd = document.querySelector('.banner-ctrl-btn');
    if (spd && spd.textContent?.includes('1')) spd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  })()`);
  await sleep(2200);
  await cdp.eval(`(() => {
    const b2 = document.querySelector('.skill-btn--barrage');
    if (b2) b2.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  })()`);
  await sleep(260);
  out.desert = path.join(RAW_DIR, `${label}_04_desert.png`);
  await cdp.capturePng(out.desert);
  console.log('  + desert (T2 biome action)');

  // 6. Relic Draft ("PICK A RELIC!" 3 tilted cards) — clear Waves 1-3 on T1 at 2x speed
  await bootFresh(1);
  await cdp.eval(`document.querySelector('.play-cta')?.click()`);
  await sleep(500);
  await cdp.eval(`(() => {
    const spd = document.querySelector('.banner-ctrl-btn');
    if (spd && spd.textContent?.includes('1')) spd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  })()`);

  let relicVisible = false;
  for (let tick = 0; tick < 65; tick++) {
    await sleep(600);
    const state = await cdp.eval(`(() => {
      if (document.querySelector('.relic-draft-stage')) return 'relic';
      const skills = ['.skill-btn--catnip', '.skill-btn--barrage', '.skill-btn--roar'];
      for (const s of skills) {
        const el = document.querySelector(s);
        if (el && el.classList.contains('ready')) {
          el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        }
      }
      const upg = document.querySelector('.play-rail--left .rail-upg-btn:not(.disabled)');
      if (upg) upg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      return 'playing';
    })()`);
    if (state === 'relic') {
      relicVisible = true;
      await sleep(550);
      break;
    }
  }
  if (!relicVisible) {
    throw new Error(`Relic draft did not appear for ${label}`);
  }
  out.relic = path.join(RAW_DIR, `${label}_05_relic.png`);
  await cdp.capturePng(out.relic);
  console.log('  + relic draft');

  return out;
}

function getFontDataUrls() {
  const titanPath = path.join(
    ROOT,
    'node_modules',
    '@fontsource',
    'titan-one',
    'files',
    'titan-one-latin-400-normal.woff2'
  );
  const fredokaPath = path.join(
    ROOT,
    'node_modules',
    '@fontsource',
    'fredoka',
    'files',
    'fredoka-latin-700-normal.woff2'
  );
  const titan = `data:font/woff2;base64,${readFileSync(titanPath).toString('base64')}`;
  const fredoka = `data:font/woff2;base64,${readFileSync(fredokaPath).toString('base64')}`;
  return { titan, fredoka };
}

function fileToDataUrl(p) {
  const ext = path.extname(p).toLowerCase();
  const mime = ext === '.webp' ? 'image/webp' : ext === '.jpg' ? 'image/jpeg' : 'image/png';
  return `data:${mime};base64,${readFileSync(p).toString('base64')}`;
}

async function renderHtmlCanvas(cdp, html, width, height, outPath) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send('Page.setDocumentContent', {
    frameId: (await cdp.send('Page.getFrameTree')).frameTree.frame.id,
    html,
  });
  await cdp.eval(`document.fonts.ready`);
  await sleep(160);
  await cdp.capturePng(outPath);
}

const SLIDES = [
  {
    key: 'combat',
    file: '01_defend_keep.png',
    kicker: 'ACTIVE SQUAD DEFENSE',
    title: 'DEFEND THE\nCAT KEEP!',
    bg: 'radial-gradient(circle at 50% 18%, #9ad95d 0%, #5ea83a 48%, #2e6622 100%)',
    accent: '#ffe375',
  },
  {
    key: 'relic',
    file: '02_epic_relics.png',
    kicker: 'ROGUELITE POWER-UPS',
    title: 'DRAFT WILD\nRELIC COMBOS',
    bg: 'radial-gradient(circle at 50% 16%, #b26eff 0%, #6d2fb8 52%, #361361 100%)',
    accent: '#ffd866',
  },
  {
    key: 'squad',
    file: '03_recruit_cats.png',
    kicker: '11 UNIQUE PAWTECTORS',
    title: 'BUILD YOUR\nPURRFECT SQUAD',
    bg: 'radial-gradient(circle at 50% 18%, #63c5ff 0%, #267cd1 52%, #133c78 100%)',
    accent: '#ffe57f',
  },
  {
    key: 'desert',
    file: '04_biomes_bosses.png',
    kicker: '4 HAND-PAINTED BIOMES',
    title: 'CONQUER NEW\nBATTLEFIELDS',
    bg: 'radial-gradient(circle at 50% 18%, #ffbe5c 0%, #d47422 52%, #75340d 100%)',
    accent: '#fff1a8',
  },
  {
    key: 'hub',
    file: '05_play_anywhere.png',
    kicker: 'FROSTPEAK GLADE & MORE',
    title: 'PLAY FREE\nANYWHERE!',
    bg: 'radial-gradient(circle at 50% 18%, #7be8ff 0%, #2b9bc2 52%, #134a6b 100%)',
    accent: '#ffe375',
  },
];

function buildShowcaseHtml({ width, height, slide, imgUrl, fonts, isTablet = false, isDuo = false }) {
  const titleSize = isTablet ? 116 : isDuo ? 124 : 92;
  const kickerSize = isTablet ? 40 : isDuo ? 44 : 33;
  const bezel = isTablet ? 26 : isDuo ? 28 : 22;
  const radius = isTablet ? 52 : isDuo ? 96 : 86;
  const phoneW = isTablet ? Math.round(width * 0.78) : isDuo ? Math.round(width * 0.56) : Math.round(width * 0.80);
  const topPad = isTablet ? 92 : isDuo ? 105 : 88;
  const islandHtml = isTablet
    ? ''
    : `<div style="position:absolute;top:${Math.round(phoneW * 0.028)}px;left:50%;transform:translateX(-50%);width:${Math.round(phoneW * 0.30)}px;height:${Math.round(phoneW * 0.085)}px;border-radius:999px;background:#09090b;z-index:5;"></div>`;

  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family:'Titan One'; src:url('${fonts.titan}') format('woff2'); font-weight:400; }
    @font-face { font-family:'Fredoka'; src:url('${fonts.fredoka}') format('woff2'); font-weight:700; }
    * { box-sizing:border-box; margin:0; padding:0; }
    html,body { width:${width}px; height:${height}px; overflow:hidden; background:${slide.bg}; font-family:'Fredoka',sans-serif; }
    .stage {
      width:100%; height:100%; position:relative;
      display:flex; flex-direction:column; align-items:center;
      padding-top:${topPad}px;
    }
    .burst {
      position:absolute; inset:0; pointer-events:none;
      background:repeating-conic-gradient(from 0deg at 50% 42%, rgba(255,255,255,0.06) 0deg 10deg, transparent 10deg 20deg);
    }
    .kicker {
      position:relative; z-index:2;
      padding:10px 30px; border-radius:999px;
      border:5px solid #3d2212;
      background:linear-gradient(180deg,#ffe680,#f5ae24);
      color:#361e10; font-size:${kickerSize}px; font-weight:700; letter-spacing:1.5px;
      box-shadow:0 7px 0 #3d2212, 0 14px 26px rgba(0,0,0,0.28);
      margin-bottom:26px;
    }
    .headline {
      position:relative; z-index:2;
      font-family:'Titan One',cursive; font-weight:400;
      font-size:${titleSize}px; line-height:1.03; text-align:center;
      white-space:pre-line;
      color:#fff9e0;
      text-shadow:
        -5px -5px 0 #3d2212, 5px -5px 0 #3d2212,
        -5px 5px 0 #3d2212, 5px 5px 0 #3d2212,
        0 10px 0 #3d2212, 0 22px 34px rgba(0,0,0,0.42);
      margin-bottom:${isTablet ? 52 : 56}px;
    }
    .device-wrap {
      position:relative; z-index:2;
      width:${phoneW + bezel * 2}px;
      padding:${bezel}px;
      border-radius:${radius + bezel}px;
      background:linear-gradient(160deg,#4a4d55,#18191d 55%,#34373e);
      box-shadow:
        inset 0 0 0 4px rgba(255,255,255,0.22),
        0 32px 68px rgba(10,6,2,0.58);
    }
    .screen {
      position:relative;
      width:${phoneW}px;
      border-radius:${radius}px;
      overflow:hidden;
      background:#2c4d24;
    }
    .screen img { display:block; width:100%; height:auto; }
  </style></head><body>
    <div class="stage">
      <div class="burst"></div>
      <div class="kicker">${slide.kicker}</div>
      <div class="headline">${slide.title}</div>
      <div class="device-wrap">
        <div class="screen">
          ${islandHtml}
          <img src="${imgUrl}" />
        </div>
      </div>
    </div>
  </body></html>`;
}

function buildIapReviewHtml({ shopUrl, fonts, badge, title, price, subtitle }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family:'Titan One'; src:url('${fonts.titan}') format('woff2'); font-weight:400; }
    @font-face { font-family:'Fredoka'; src:url('${fonts.fredoka}') format('woff2'); font-weight:700; }
    * { box-sizing:border-box; margin:0; padding:0; }
    html,body { width:1290px; height:2796px; overflow:hidden; background:#1c1610; font-family:'Fredoka',sans-serif; position:relative; }
    .bg { width:1290px; height:2796px; object-fit:cover; display:block; }
    .banner {
      position:absolute; left:54px; right:54px; bottom:96px;
      padding:28px 34px; border-radius:36px;
      border:6px solid #3d2212;
      background:linear-gradient(180deg,#fcefd2,#e2c58e);
      box-shadow:0 12px 0 #3d2212, 0 24px 48px rgba(0,0,0,0.55);
      display:flex; align-items:center; justify-content:space-between; gap:24px;
    }
    .tag { display:inline-block; padding:5px 18px; border-radius:999px; background:#e64246; color:#fff; font-size:24px; font-weight:700; margin-bottom:8px; }
    .ttl { font-family:'Titan One',cursive; font-size:44px; color:#361e10; line-height:1.08; }
    .sub { font-size:28px; color:#5e3c1f; margin-top:6px; }
    .price {
      flex-shrink:0; padding:20px 34px; border-radius:26px;
      border:5px solid #3d2212;
      background:linear-gradient(180deg,#76eb7f,#32c252 60%,#1d9638);
      color:#fff; font-family:'Titan One',cursive; font-size:46px;
      text-shadow:0 4px 0 #126123;
      box-shadow:0 8px 0 #3d2212;
    }
  </style></head><body>
    <img class="bg" src="${shopUrl}" />
    <div class="banner">
      <div>
        <div class="tag">${badge}</div>
        <div class="ttl">${title}</div>
        <div class="sub">${subtitle}</div>
      </div>
      <div class="price">${price}</div>
    </div>
  </body></html>`;
}

function buildFeatureBannerHtml({ width, height, keyArtUrl, logoUrl, fonts, compact = false }) {
  const logoW = compact ? 345 : Math.round(width * 0.34);
  const padL = compact ? 26 : Math.round(width * 0.032);
  const padT = compact ? 38 : Math.round(height * 0.07);
  const subSize = compact ? 20 : Math.round(height * 0.036);
  const borderW = compact ? 3.5 : Math.max(4, Math.round(height * 0.005));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family:'Titan One'; src:url('${fonts.titan}') format('woff2'); font-weight:400; }
    @font-face { font-family:'Fredoka'; src:url('${fonts.fredoka}') format('woff2'); font-weight:700; }
    * { box-sizing:border-box; margin:0; padding:0; }
    html,body { width:${width}px; height:${height}px; overflow:hidden; position:relative; font-family:'Fredoka',sans-serif; background:#5ea83a; }
    .art {
      position:absolute; inset:0; width:100%; height:100%;
      object-fit:cover;
      object-position:62% 46%;
    }
    .scrim {
      position:absolute; inset:0;
      background:
        radial-gradient(ellipse 46% 78% at 18% 42%, rgba(255,248,214,0.34) 0%, rgba(255,248,214,0) 72%),
        linear-gradient(90deg, rgba(24,42,14,0.22) 0%, rgba(24,42,14,0) 42%);
    }
    .brand {
      position:absolute; z-index:2;
      left:${padL}px; top:${padT}px;
      display:flex; flex-direction:column; align-items:center;
      gap:${compact ? 8 : Math.round(height * 0.018)}px;
    }
    .logo {
      width:${logoW}px; height:auto;
      filter:drop-shadow(0 ${compact ? 7 : Math.round(height * 0.014)}px ${compact ? 14 : Math.round(height * 0.026)}px rgba(32,18,6,0.52));
    }
    .pill {
      padding:${compact ? '6px 18px' : `${Math.round(height * 0.012)}px ${Math.round(width * 0.018)}px`};
      border-radius:999px;
      border:${borderW}px solid #3d2212;
      background:linear-gradient(180deg,#ffe680 0%,#f5ae24 100%);
      color:#361e10; font-size:${subSize}px; font-weight:700; letter-spacing:0.9px;
      box-shadow:0 ${compact ? 4 : Math.round(height * 0.007)}px 0 #3d2212, 0 ${compact ? 8 : Math.round(height * 0.016)}px ${compact ? 16 : Math.round(height * 0.03)}px rgba(24,14,6,0.38);
    }
  </style></head><body>
    <img class="art" src="${keyArtUrl}" />
    <div class="scrim"></div>
    <div class="brand">
      <img class="logo" src="${logoUrl}" />
      <div class="pill">CAT SQUAD DEFENSE</div>
    </div>
  </body></html>`;
}

async function main() {
  if (!existsSync(DIST_IOS)) {
    throw new Error('Missing dist-ios/. Run `npm run build:ios` first.');
  }

  const composeOnly = process.argv.includes('--compose-only');
  const slide5Only = process.argv.includes('--slide5-only');
  const { server, url } = await startStaticServer(DIST_IOS);
  const { proc, cdp, userDataDir } = await launchChrome();

  try {
    // 1. Capture live Retina raw screenshots from dist-ios (or reuse cached raw PNGs)
    const iphoneRaw = composeOnly
      ? {
          hub: path.join(RAW_DIR, 'iphone_01_hub.png'),
          squad: path.join(RAW_DIR, 'iphone_02_squad.png'),
          combat: path.join(RAW_DIR, 'iphone_03_combat.png'),
          desert: path.join(RAW_DIR, 'iphone_04_desert.png'),
          relic: path.join(RAW_DIR, 'iphone_05_relic.png'),
        }
      : slide5Only
        ? {
            ...(await captureDeviceSet(cdp, url, 'iphone', 402, 874, 3, 59, 34)),
            squad: path.join(RAW_DIR, 'iphone_02_squad.png'),
            combat: path.join(RAW_DIR, 'iphone_03_combat.png'),
            desert: path.join(RAW_DIR, 'iphone_04_desert.png'),
            relic: path.join(RAW_DIR, 'iphone_05_relic.png'),
          }
        : await captureDeviceSet(cdp, url, 'iphone', 402, 874, 3, 59, 34);
    const ipadRaw = composeOnly
      ? {
          hub: path.join(RAW_DIR, 'ipad_01_hub.png'),
          squad: path.join(RAW_DIR, 'ipad_02_squad.png'),
          combat: path.join(RAW_DIR, 'ipad_03_combat.png'),
          desert: path.join(RAW_DIR, 'ipad_04_desert.png'),
          relic: path.join(RAW_DIR, 'ipad_05_relic.png'),
        }
      : slide5Only
        ? {
            ...(await captureDeviceSet(cdp, url, 'ipad', 1024, 1366, 2, 24, 20)),
            squad: path.join(RAW_DIR, 'ipad_02_squad.png'),
            combat: path.join(RAW_DIR, 'ipad_03_combat.png'),
            desert: path.join(RAW_DIR, 'ipad_04_desert.png'),
            relic: path.join(RAW_DIR, 'ipad_05_relic.png'),
          }
        : await captureDeviceSet(cdp, url, 'ipad', 1024, 1366, 2, 24, 20);
    const iapRaw =
      composeOnly || slide5Only
        ? { shop: path.join(RAW_DIR, 'iphone_iap_shop.png') }
        : await captureDeviceSet(cdp, url, 'iphone_iap', 430, 932, 3, 59, 34);

    const fonts = getFontDataUrls();
    const logoUrl = fileToDataUrl(path.join(ROOT, 'public', 'furtified_logo.webp'));
    const keyArtPath = path.join(MARKETING_DIR, 'key_art_master.jpg');
    const keyArtUrl = fileToDataUrl(
      existsSync(keyArtPath) ? keyArtPath : path.join(ROOT, 'public', 'maps', 'bg_meadow.webp')
    );

    const iphoneUrls = Object.fromEntries(
      Object.entries(iphoneRaw).map(([k, v]) => [k, fileToDataUrl(v)])
    );
    const ipadUrls = Object.fromEntries(
      Object.entries(ipadRaw).map(([k, v]) => [k, fileToDataUrl(v)])
    );
    const shopUrl = fileToDataUrl(iapRaw.shop);

    // 2. Render App Store Connect Showcase Sets + Google Play Sets
    console.log('\n[Compose] Rendering App Store & Google Play showcase sets...');
    for (const slide of SLIDES) {
      // App Store iPhone 6.9" Dynamic Island (1206 x 2622)
      await renderHtmlCanvas(
        cdp,
        buildShowcaseHtml({ width: 1206, height: 2622, slide, imgUrl: iphoneUrls[slide.key], fonts }),
        1206,
        2622,
        path.join(FINAL_IPHONE, slide.file)
      );
      // App Store iPhone Duo (2007 x 2853)
      await renderHtmlCanvas(
        cdp,
        buildShowcaseHtml({
          width: 2007,
          height: 2853,
          slide,
          imgUrl: iphoneUrls[slide.key],
          fonts,
          isDuo: true,
        }),
        2007,
        2853,
        path.join(FINAL_DUO, slide.file)
      );
      // App Store iPad 13" (2048 x 2732)
      await renderHtmlCanvas(
        cdp,
        buildShowcaseHtml({
          width: 2048,
          height: 2732,
          slide,
          imgUrl: ipadUrls[slide.key],
          fonts,
          isTablet: true,
        }),
        2048,
        2732,
        path.join(FINAL_IPAD, slide.file)
      );
      // Google Play Phone (1080 x 1920)
      await renderHtmlCanvas(
        cdp,
        buildShowcaseHtml({ width: 1080, height: 1920, slide, imgUrl: iphoneUrls[slide.key], fonts }),
        1080,
        1920,
        path.join(PLAY_PHONE, slide.file)
      );
      // Google Play 10" Tablet (1600 x 2560)
      await renderHtmlCanvas(
        cdp,
        buildShowcaseHtml({
          width: 1600,
          height: 2560,
          slide,
          imgUrl: ipadUrls[slide.key],
          fonts,
          isTablet: true,
        }),
        1600,
        2560,
        path.join(PLAY_TAB, slide.file)
      );
      console.log(`  + ${slide.file} (5 store targets)`);
    }

    // 3. Render 4 App Store IAP Review Screenshots (1290 x 2796)
    console.log('\n[Compose] Rendering 4 IAP Review screenshots (1290x2796)...');
    const iapCards = [
      {
        file: '01_starter_bundle.png',
        badge: 'NON-CONSUMABLE · 4X VALUE',
        title: 'Meowarrior Starter Bundle',
        price: '$1.99',
        subtitle: '150 Tuna + 400 Tags + Permanent +10% Loot Crown',
      },
      {
        file: '02_remove_ads.png',
        badge: 'NON-CONSUMABLE · BEST VALUE',
        title: 'Remove Interstitial Ads',
        price: '$2.99',
        subtitle: 'Zero forced ads forever + 35 Bonus Tuna Cans',
      },
      {
        file: '03_tuna_pack_small.png',
        badge: 'CONSUMABLE PACK',
        title: 'Pantry Tuna Crate',
        price: '$1.99',
        subtitle: '120 Tuna Cans + 250 Dog Tags to recruit & upgrade',
      },
      {
        file: '04_tuna_pack_mega.png',
        badge: 'CONSUMABLE · POPULAR',
        title: 'Royal Catnip Vault',
        price: '$4.99',
        subtitle: '400 Tuna Cans + 900 Dog Tags for elite Pawtectors',
      },
    ];
    for (const c of iapCards) {
      await renderHtmlCanvas(
        cdp,
        buildIapReviewHtml({ shopUrl, fonts, ...c }),
        1290,
        2796,
        path.join(FINAL_IAP, c.file)
      );
      console.log(`  + ${c.file}`);
    }

    // 4. Render Google Play Feature Graphic (1024x500) + App Store Marketing Banners (1920x1280 & 5244x2950)
    console.log('\n[Compose] Rendering Feature Graphic & App Store Marketing Art...');
    await renderHtmlCanvas(
      cdp,
      buildFeatureBannerHtml({
        width: 1024,
        height: 500,
        keyArtUrl,
        logoUrl,
        fonts,
        compact: true,
      }),
      1024,
      500,
      path.join(PLAY_OUT, 'feature-graphic-1024x500.png')
    );
    await renderHtmlCanvas(
      cdp,
      buildFeatureBannerHtml({
        width: 1920,
        height: 1280,
        keyArtUrl,
        logoUrl,
        fonts,
      }),
      1920,
      1280,
      path.join(MARKETING_DIR, 'search-1920x1280.png')
    );
    // Render crisp 16:9 header at 2622x1475 then upscale cleanly with Lanczos to 5244x2950
    const headerHalf = path.join(RAW_DIR, 'header_half.png');
    await renderHtmlCanvas(
      cdp,
      buildFeatureBannerHtml({
        width: 2622,
        height: 1475,
        keyArtUrl,
        logoUrl,
        fonts,
      }),
      2622,
      1475,
      headerHalf
    );
    console.log('  + feature-graphic-1024x500.png, search-1920x1280.png, header-5244x2950.png');

    // 5. Strip alpha channels to strict opaque RGB PNG + export Play 512x512 icon + 5244x2950 header
    console.log('\n[Finalize] Converting all PNGs to strict opaque RGB + generating Play 512x512 icon...');
    const pyScript = `
import os
from PIL import Image

root = r"${ROOT}"
targets = [
    r"${FINAL_IPHONE}",
    r"${FINAL_DUO}",
    r"${FINAL_IPAD}",
    r"${FINAL_IAP}",
    r"${MARKETING_DIR}",
    r"${PLAY_OUT}",
    r"${PLAY_PHONE}",
    r"${PLAY_TAB}",
]

# Upscale header to exact 5244x2950 opaque RGB
hdr = Image.open(r"${headerHalf}").convert("RGB").resize((5244, 2950), Image.LANCZOS)
hdr.save(os.path.join(r"${MARKETING_DIR}", "header-5244x2950.png"), "PNG", optimize=True)

# Export Google Play 512x512 opaque RGB icon from AppIcon-1024.png
icon = Image.open(os.path.join(root, "ios-assets", "AppIcon-1024.png")).convert("RGB").resize((512, 512), Image.LANCZOS)
icon.save(os.path.join(r"${PLAY_OUT}", "icon-512x512.png"), "PNG", optimize=True)

count = 0
for folder in targets:
    for fn in os.listdir(folder):
        if not fn.lower().endswith(".png"):
            continue
        p = os.path.join(folder, fn)
        im = Image.open(p)
        if im.mode != "RGB":
            im = im.convert("RGB")
            im.save(p, "PNG", optimize=True)
        count += 1
        print(f"  OK {os.path.relpath(p, root):64s} {im.size[0]}x{im.size[1]} {im.mode}")
print(f"Verified {count} opaque RGB store PNGs.")
`;
    const pyRes = spawnSync('python', ['-c', pyScript], { stdio: 'inherit' });
    if (pyRes.status !== 0) {
      throw new Error('Python RGB conversion failed');
    }
  } finally {
    try {
      cdp.close();
    } catch {}
    try {
      proc.kill();
    } catch {}
    try {
      server.close();
    } catch {}
    await sleep(300);
    try {
      rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
