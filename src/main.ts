import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/titan-one/400.css';
import './styles.css';

import { soundEngine } from './game/audio';
import { FurtifiedEngine } from './game/engine';
import { initLang } from './game/i18n';
import { flushSave, loadSaveData } from './game/save';
import { FurtifiedUI } from './game/ui';
import { platformBridge } from './platform/bridge';
import { telemetry } from './platform/telemetry';

async function bootstrap(): Promise<void> {
  await platformBridge.init();
  platformBridge.setLoadingProgress(40);

  const save = await loadSaveData();
  initLang(save.language, platformBridge.getLanguage());
  soundEngine.init();
  soundEngine.setUserMuted(save.muted);
  soundEngine.setMusicMuted(save.musicMuted);
  soundEngine.setSfxMuted(save.sfxMuted);
  soundEngine.setMusicMode('hub');
  soundEngine.setPaused(platformBridge.isPlatformPaused());
  soundEngine.setPlatformMuted(!platformBridge.isPlatformAudioEnabled());

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) {
    throw new Error('Missing #game-canvas or #ui-root');
  }

  let ui: FurtifiedUI | null = null;
  const engine = new FurtifiedEngine(canvas, save, (hud) => {
    ui?.updateHud(hud);
  });
  ui = new FurtifiedUI(uiRoot, engine, save);

  platformBridge.setBackButtonHandler(() => ui?.handleBackButton() ?? false);
  platformBridge.onTransactionUpdated((productId, transactionId) => {
    ui?.handleTransactionUpdated(productId, transactionId);
  });

  platformBridge.onPauseStateChange((paused) => {
    engine.setPlatformPaused(paused);
    soundEngine.setPaused(paused);
    if (paused) flushSave();
  });

  platformBridge.onAudioStateChange((enabled) => {
    soundEngine.setPlatformMuted(!enabled);
  });

  window.addEventListener('resize', () => engine.resize());
  window.addEventListener('pagehide', () => flushSave());

  engine.startLoop();
  engine.pushHud();

  platformBridge.setLoadingProgress(100);
  platformBridge.gameReady();
  telemetry.markGameReady();
  soundEngine.ensureBgmStarted();

  if (import.meta.env.DEV) {
    const mode = new URLSearchParams(window.location.search).get('iosPreview');
    if (mode === 'iphone' || mode === 'ipad') {
      const isPhone = mode === 'iphone';
      document.documentElement.style.setProperty('--safe-top', isPhone ? '59px' : '24px');
      document.documentElement.style.setProperty('--safe-bottom', isPhone ? '34px' : '20px');
      const chrome = document.createElement('div');
      chrome.setAttribute('aria-hidden', 'true');
      chrome.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;';
      const statusSvg = `<svg width="68" height="13" viewBox="0 0 68 13" fill="#fff"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="6" width="3" height="6" rx="1"/><rect x="9" y="3.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="1" width="3" height="11" rx="1"/><path d="M23 4.5a8.2 8.2 0 0 1 11 0l-1.4 1.4a6.2 6.2 0 0 0-8.2 0L23 4.5zm2.4 2.5a4.8 4.8 0 0 1 6.2 0l-1.4 1.4a2.8 2.8 0 0 0-3.4 0L25.4 7zm2.2 2.4a1.5 1.5 0 0 1 1.8 0l-.9 1.2-.9-1.2z"/><rect x="40" y="1.5" width="23" height="10" rx="2.6" fill="none" stroke="#fff" stroke-width="1.3"/><rect x="42" y="3.3" width="18" height="6.4" rx="1.2"/><rect x="64.2" y="4.5" width="2" height="4" rx="1" opacity="0.65"/></svg>`;
      chrome.innerHTML = isPhone
        ? `<div style="position:absolute;top:11px;left:50%;transform:translateX(-50%);width:122px;height:35px;border-radius:999px;background:#0a0a0c;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.08);"></div>
           <div style="position:absolute;top:19px;left:28px;font:700 15px/1 -apple-system,BlinkMacSystemFont,sans-serif;color:#fff;letter-spacing:-0.2px;text-shadow:0 1px 2px rgba(0,0,0,0.4);">9:41</div>
           <div style="position:absolute;top:20px;right:24px;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.4));">${statusSvg}</div>
           <div style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);width:136px;height:5px;border-radius:999px;background:rgba(255,255,255,0.92);box-shadow:0 1px 4px rgba(0,0,0,0.45);"></div>`
        : `<div style="position:absolute;top:7px;left:18px;font:600 12px/1 -apple-system,BlinkMacSystemFont,sans-serif;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,0.4);">9:41  Thu Dec 17</div>
           <div style="position:absolute;top:6px;right:18px;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.4));">${statusSvg}</div>
           <div style="position:absolute;bottom:7px;left:50%;transform:translateX(-50%);width:220px;height:5px;border-radius:999px;background:rgba(255,255,255,0.9);box-shadow:0 1px 4px rgba(0,0,0,0.45);"></div>`;
      document.body.appendChild(chrome);
    }
  }
}

void bootstrap();
