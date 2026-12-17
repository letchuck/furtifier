import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';

const pkg = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as {
  version?: string;
};
const gameVersion = pkg.version || '1.0.0';

function platformHtmlPlugin(isMobile: boolean, outDir: string): Plugin {
  return {
    name: 'furtified-platform-html',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (isMobile) {
          return html.replace(
            /\s*<script[^>]+bridge\.playgama\.com[^>]*><\/script>\s*/gi,
            '\n'
          );
        }
        let out = html.replace(
          /(<script[^>]+bridge\.playgama\.com[^>]*><\/script>)/i,
          `$1\n    <script>if (window.bridge) { window.bridge.gameVersion = ${JSON.stringify(gameVersion)}; }</script>`
        );
        const bundleKeys = ctx.bundle ? Object.keys(ctx.bundle) : [];
        const mainChunk = bundleKeys.find((k) => /^assets\/main-.*\.js$/.test(k));
        if (mainChunk && !out.includes(mainChunk)) {
          out = out.replace(
            /<\/head>/i,
            `    <link rel="modulepreload" crossorigin href="./${mainChunk}" />\n  </head>`
          );
        }
        return out;
      },
    },
    closeBundle() {
      if (!isMobile) return;
      const cfg = path.resolve(outDir, 'playgama-bridge-config.json');
      if (existsSync(cfg)) {
        rmSync(cfg, { force: true });
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const isAndroid = mode === 'android' || process.env.VITE_PLATFORM === 'android';
  const isIos = mode === 'ios' || process.env.VITE_PLATFORM === 'ios';
  const isMobile = isIos || isAndroid;
  const outDir = isAndroid ? 'dist-android' : isIos ? 'dist-ios' : 'dist';
  // Read Android versionName from codemagic.yaml so Android telemetry matches Play Console (2.0.2)
  let androidVersion = gameVersion;
  const cmPath = path.resolve(__dirname, 'codemagic.yaml');
  if (isAndroid && existsSync(cmPath)) {
    const m = readFileSync(cmPath, 'utf8').match(/ANDROID_VERSION_NAME:\s*"([^"]+)"/);
    if (m) androidVersion = m[1].trim();
  }
  const resolvedVersion = isAndroid ? androidVersion : gameVersion;

  return {
    base: './',
    resolve: {
      alias: {
        '@platform-adapter': path.resolve(
          __dirname,
          isMobile ? 'src/platform/kit/entry.ios.ts' : 'src/platform/kit/entry.playgama.ts'
        ),
      },
    },
    define: {
      'import.meta.env.VITE_PLATFORM': JSON.stringify(isMobile ? 'ios' : 'playgama'),
      'import.meta.env.VITE_GAME_VERSION': JSON.stringify(resolvedVersion),
    },
    plugins: [platformHtmlPlugin(isMobile, outDir)],
    server: {
      port: 5185,
      strictPort: false,
    },
    build: {
      outDir,
      target: 'es2020',
      assetsInlineLimit: 4096,
    },
  };
});
