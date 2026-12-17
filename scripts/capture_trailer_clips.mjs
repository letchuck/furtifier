/**
 * Films crisp 30fps deterministic live-HUD gameplay clips of Furtified! across all 4 biomes
 * + Relic Draft + Cat Squad from dist-android/ for both:
 *   - ios-assets/previews/furtified-preview-iphone-886x1920.mp4
 *   - ios-assets/previews/furtified-preview-ipad-1200x1600.mp4
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT = path.resolve('d:\\Projects\\money\\furtified');
const DIST = path.join(ROOT, 'dist-android');
const BGM_PATH = path.join(ROOT, 'src', 'platform', 'kit', 'furtified_bgm_mobile.mp3');
const VCLOCK_SRC = readFileSync(
  'C:\\Users\\gusma\\.gemini\\config\\plugins\\playgama\\skills\\playgama-game-video\\scripts\\vclock.js',
  'utf8'
);
const OUT_DIR = path.join(ROOT, 'ios-assets', 'previews');
const TMP_DIR = path.join(OUT_DIR, '_tmp');
for (const d of [OUT_DIR, TMP_DIR]) mkdirSync(d, { recursive: true });

const FPS = 30;
const FRAME_MS = 1000 / FPS;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

function startStaticServer(dir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      let full = path.join(dir, rel);
      if (!existsSync(full) || statSync(full).isDirectory()) full = path.join(dir, 'index.html');
      try {
        const ext = path.extname(full).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(readFileSync(full));
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}/` });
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
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'Eval failed');
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function launchChrome() {
  const userDataDir = path.join(os.tmpdir(), `furtified-cap-${Date.now()}`);
  mkdirSync(userDataDir, { recursive: true });
  const port = 9480 + Math.floor(Math.random() * 60);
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
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await sleep(250);
  }
  if (!wsUrl) { proc.kill(); throw new Error('Chrome failed to start'); }
  const cdp = new CdpClient(wsUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  return { proc, cdp, userDataDir };
}

function makeShowcaseSave(tier, commander) {
  return {
    version: 5,
    dogTags: 680,
    tunaCans: 140,
    bestWave: 24,
    selectedTier: tier,
    unlockedTier: 4,
    tierBestWaves: { 1: 24, 2: 18, 3: 15, 4: 10 },
    claimedMilestones: [3, 5, 10, 15],
    discoveredDogs: ['grunt', 'chihuahua', 'dasher', 'poodle', 'raider', 'medic', 'boss_barkus', 'boss_poodle'],
    claimedBestiary: ['grunt', 'chihuahua', 'dasher'],
    dailySiegeDate: '',
    dailySiegeBestWave: 0,
    dailySiegeClaimedDate: '',
    totalRuns: 12,
    totalKills: 920,
    unlockedSlots: 6,
    equippedSquad: ['zapper', 'marmalade', 'snowclaw', 'azure', 'pinky', 'inky'],
    ownedCats: {
      zapper: { id: 'zapper', level: 6, stars: 3, shards: 2 },
      marmalade: { id: 'marmalade', level: 6, stars: 3, shards: 1 },
      skye: { id: 'skye', level: 4, stars: 2, shards: 1 },
      snowclaw: { id: 'snowclaw', level: 5, stars: 3, shards: 0 },
      pinky: { id: 'pinky', level: 5, stars: 2, shards: 0 },
      azure: { id: 'azure', level: 5, stars: 2, shards: 0 },
      inky: { id: 'inky', level: 5, stars: 2, shards: 0 },
      ichigo: { id: 'ichigo', level: 4, stars: 2, shards: 0 },
      tangy: { id: 'tangy', level: 4, stars: 2, shards: 0 },
    },
    selectedCommander: commander,
    unlockedCommanders: ['smoky', 'frostwhisker', 'boomer'],
    permUpgrades: {
      damage: 7,
      health: 6,
      attackSpeed: 6,
      attackRange: 4,
      squadSpeed: 4,
      squadRespawn: 4,
      bonusFish: 4,
      bonusTags: 3,
      bonusTuna: 2,
    },
    adsRemoved: true,
    starterPackBought: true,
    muted: true,
    musicMuted: true,
    sfxMuted: true,
    hapticsEnabled: false,
    adoptedCount: 9,
    pityCounter: 4,
    missions: [],
    missionsCompleted: 8,
    dailyDayIndex: 4,
    lastDailyClaimDate: '2026-12-17',
    lastPatrolClaimAt: Date.now() - 45 * 60 * 1000,
  };
}

function startPipe(outMp4, width, height) {
  return spawn(
    'ffmpeg',
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'png', '-r', String(FPS), '-i', 'pipe:0',
      '-vf', `scale=${width}:${height}:flags=lanczos,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-r', String(FPS),
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] }
  );
}

async function writeFrame(ff, buf) {
  if (!ff.stdin.write(buf)) {
    await new Promise((r) => ff.stdin.once('drain', r));
  }
}

async function captureFrames(cdp, ff, count, onFrame = null) {
  for (let i = 0; i < count; i++) {
    if (onFrame) await onFrame(i);
    await cdp.eval(`window.__vt && window.__vt.step(${FRAME_MS})`);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    await writeFrame(ff, Buffer.from(data, 'base64'));
  }
}

async function advanceSilent(cdp, count, onFrame = null) {
  for (let i = 0; i < count; i++) {
    if (onFrame) await onFrame(i);
    await cdp.eval(`window.__vt && window.__vt.step(${FRAME_MS})`);
  }
}

async function filmProfile(cdp, url, label, cssW, cssH, dpr, outW, outH, outMp4) {
  console.log(`\n=== Filming Furtified ${label} (${outW}x${outH}) ===`);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: cssW,
    height: cssH,
    deviceScaleFactor: dpr,
    mobile: true,
  });

  // Inject virtual clock on every page load
  const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: VCLOCK_SRC });

  const rawMp4 = path.join(TMP_DIR, `${label}_raw.mp4`);
  const ff = startPipe(rawMp4, outW, outH);

  async function bootTier(tier, commander) {
    const save = makeShowcaseSave(tier, commander);
    await cdp.send('Page.navigate', { url });
    await sleep(450);
    await cdp.eval(`(() => {
      localStorage.clear();
      localStorage.setItem('CapacitorStorage.furtified_save_v1', ${JSON.stringify(JSON.stringify(save))});
    })()`);
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(650);
    // Advance past studio splash (~2.6s) silently
    await advanceSilent(cdp, 90);
    await cdp.eval(`(() => {
      document.documentElement.style.setProperty('--safe-top', '12px');
      document.documentElement.style.setProperty('--safe-bottom', '12px');
    })()`);
  }

  async function startBattle2x() {
    await cdp.eval(`document.querySelector('.play-cta')?.click()`);
    await advanceSilent(cdp, 15);
    await cdp.eval(`(() => {
      const spd = document.querySelector('.banner-ctrl-btn');
      if (spd && spd.textContent?.includes('1')) spd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    })()`);
  }

  async function fireSkills() {
    await cdp.eval(`(() => {
      for (const s of ['.skill-btn--catnip', '.skill-btn--barrage', '.skill-btn--roar']) {
        const el = document.querySelector(s);
        if (el && el.classList.contains('ready')) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      }
      const upg = document.querySelector('.play-rail--left .rail-upg-btn:not(.disabled)');
      if (upg) upg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    })()`);
  }

  // TAKE 1 (0.0 - 5.0s = 150f): Tier 1 Meadowlands active battle + Yarn Barrage + Catnip!
  console.log('  Take 1: Meadowlands action (5.0s)');
  await bootTier(1, 'smoky');
  await startBattle2x();
  await advanceSilent(cdp, 85); // let waves march right into range!
  await captureFrames(cdp, ff, 150, async (f) => {
    if (f === 18 || f === 80) await fireSkills();
    if (f === 50) {
      // Plant rally flag in upper-right quadrant
      await cdp.eval(`(() => {
        const cv = document.querySelector('canvas');
        if (cv) {
          const r = cv.getBoundingClientRect();
          cv.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width * 0.62, clientY: r.top + r.height * 0.36 }));
        }
      })()`);
    }
  });

  // TAKE 2 (5.0 - 9.0s = 120f): Tier 2 Sunbaked Desert + Capt. Boomer mortar blasts!
  console.log('  Take 2: Sunbaked Desert action (4.0s)');
  await bootTier(2, 'boomer');
  await startBattle2x();
  await advanceSilent(cdp, 90);
  await captureFrames(cdp, ff, 120, async (f) => {
    if (f === 15 || f === 70) await fireSkills();
  });

  // TAKE 3 (9.0 - 13.0s = 120f): Tier 3 Frostpeak Glade + Frostwhisker ice waves!
  console.log('  Take 3: Frostpeak Glade action (4.0s)');
  await bootTier(3, 'frostwhisker');
  await startBattle2x();
  await advanceSilent(cdp, 90);
  await captureFrames(cdp, ff, 120, async (f) => {
    if (f === 15 || f === 65) await fireSkills();
  });

  // TAKE 4 (13.0 - 17.5s = 135f): Tier 4 Obsidian Dog Citadel + Relic Draft!
  console.log('  Take 4: Obsidian Citadel + Relic Draft (4.5s)');
  await bootTier(4, 'boomer');
  await startBattle2x();
  await advanceSilent(cdp, 95);
  await captureFrames(cdp, ff, 95, async (f) => {
    if (f === 12 || f === 55) await fireSkills();
  });

  // Fast-forward on Tier 1 until Relic Draft ("PICK A RELIC!") pops, then capture 40f (1.33s)
  console.log('  Take 4b: Triggering live Relic Draft...');
  await bootTier(1, 'smoky');
  await startBattle2x();
  let gotRelic = false;
  for (let step = 0; step < 180; step++) {
    await advanceSilent(cdp, 15);
    const hasRelic = await cdp.eval(`(() => {
      if (document.querySelector('.relic-draft-stage')) return true;
      for (const s of ['.skill-btn--catnip', '.skill-btn--barrage', '.skill-btn--roar']) {
        const el = document.querySelector(s);
        if (el && el.classList.contains('ready')) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      }
      const upg = document.querySelector('.play-rail--left .rail-upg-btn:not(.disabled)');
      if (upg) upg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      return false;
    })()`);
    if (hasRelic) { gotRelic = true; break; }
  }
  console.log(`    Relic draft captured: ${gotRelic}`);
  await captureFrames(cdp, ff, 55);

  // TAKE 5 (18.0 - 21.0s = 90f): Cat Squad Collection Showcase!
  console.log('  Take 5: Cat Squad Collection (3.0s)');
  await bootTier(1, 'smoky');
  await cdp.eval(`document.querySelector('[aria-label="Squad"]')?.click()`);
  await advanceSilent(cdp, 10);
  await captureFrames(cdp, ff, 90);

  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg ${code}`)))));
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });

  // Mux Furtified native BGM so Remotion has clean AAC audio track
  const mux = spawnSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', rawMp4,
    '-stream_loop', '-1', '-i', BGM_PATH,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '2',
    '-shortest', '-movflags', '+faststart',
    outMp4,
  ]);
  if (mux.status !== 0) throw new Error('Audio mux failed');
  console.log(`  Wrote ${outMp4}`);
}

async function main() {
  const { server, url } = await startStaticServer(DIST);
  const { proc, cdp, userDataDir } = await launchChrome();
  try {
    await filmProfile(cdp, url, 'iphone', 443, 960, 2, 886, 1920, path.join(OUT_DIR, 'furtified-preview-iphone-886x1920.mp4'));
    await filmProfile(cdp, url, 'ipad', 600, 800, 2, 1200, 1600, path.join(OUT_DIR, 'furtified-preview-ipad-1200x1600.mp4'));
  } finally {
    cdp.close();
    proc.kill();
    server.close();
    try { rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    try { rmSync(TMP_DIR, { recursive: true, force: true }); } catch {}
  }
  console.log('\nFurtified live gameplay captures COMPLETE!');
}

main().catch((e) => { console.error(e); process.exit(1); });
