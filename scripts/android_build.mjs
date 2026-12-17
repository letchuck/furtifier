/**
 * Cross-platform Android build helper for Ikemoto Systems Capacitor 9 apps.
 * Usage:
 *   node scripts/android_build.mjs sync    -> builds web bundle (if needed), cap sync android, patch_android.mjs
 *   node scripts/android_build.mjs aab     -> sync + Gradle bundleRelease (.aab)
 *   node scripts/android_build.mjs apk     -> sync + Gradle assembleRelease (.apk)
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const action = process.argv[2] || 'sync';
const isWin = process.platform === 'win32';

const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const hasBuildAndroid = Boolean(pkg.scripts && pkg.scripts['build:android']);
const webDir = hasBuildAndroid ? 'dist-android' : 'dist';

// Auto-detect JDK 21 on Windows if JAVA_HOME is missing or older
const env = {
  ...process.env,
  CAP_WEB_DIR: webDir,
  CAP_APP_ID: process.env.CAP_APP_ID || 'com.ikesys.furtified',
};

// Inherit Android AdMob & Telemetry vars from codemagic.yaml if not explicitly set in env / .env.android
const cmPath = path.join(ROOT, 'codemagic.yaml');
if (existsSync(cmPath)) {
  const cmTxt = readFileSync(cmPath, 'utf8');
  for (const key of [
    'ADMOB_ANDROID_APP_ID',
    'VITE_ADMOB_ANDROID_INTERSTITIAL_ID',
    'VITE_ADMOB_ANDROID_REWARDED_ID',
    'VITE_TELEMETRY_SUPABASE_URL',
    'VITE_TELEMETRY_SUPABASE_KEY',
  ]) {
    if (!env[key]) {
      const m = cmTxt.match(new RegExp(`${key}:\\s*"([^"]+)"`));
      if (m) env[key] = m[1].trim();
    }
  }
}
if (isWin) {
  const portableJdk21 = path.join(process.env.LOCALAPPDATA || '', 'jdk-21');
  if (existsSync(path.join(portableJdk21, 'bin', 'java.exe'))) {
    if (!env.JAVA_HOME || !env.JAVA_HOME.includes('21')) {
      env.JAVA_HOME = portableJdk21;
      env.PATH = `${path.join(portableJdk21, 'bin')};${env.PATH || ''}`;
    }
  }
  const localSdk = path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
  if (!env.ANDROID_HOME && existsSync(localSdk)) {
    env.ANDROID_HOME = localSdk;
    env.ANDROID_SDK_ROOT = localSdk;
  }
  // Hydrate Windows User env signing vars in case the current shell/IDE predates `setx`
  const signKeys = [
    'ANDROID_KEYSTORE_PATH',
    'ANDROID_KEYSTORE_PASSWORD',
    'ANDROID_KEY_ALIAS',
    'ANDROID_KEY_PASSWORD',
  ];
  if (signKeys.some((k) => !env[k]) && !env.CM_KEYSTORE_PATH) {
    try {
      const psOut = execFileSync(
        'powershell.exe',
        [
          '-NoProfile',
          '-Command',
          'ConvertTo-Json -Compress @{ANDROID_KEYSTORE_PATH=[Environment]::GetEnvironmentVariable("ANDROID_KEYSTORE_PATH","User");ANDROID_KEYSTORE_PASSWORD=[Environment]::GetEnvironmentVariable("ANDROID_KEYSTORE_PASSWORD","User");ANDROID_KEY_ALIAS=[Environment]::GetEnvironmentVariable("ANDROID_KEY_ALIAS","User");ANDROID_KEY_PASSWORD=[Environment]::GetEnvironmentVariable("ANDROID_KEY_PASSWORD","User")}',
        ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
      ).trim();
      if (psOut) {
        const parsed = JSON.parse(psOut);
        for (const k of signKeys) {
          if (!env[k] && parsed[k]) env[k] = String(parsed[k]);
        }
      }
    } catch {
      // ignore if registry env lookup fails
    }
  }
}

function run(cmd, args, cwd = ROOT) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const needsShell = isWin && /\.(cmd|bat)$/i.test(cmd) || (isWin && (cmd === 'npm' || cmd === 'npx'));
  const res = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: 'inherit',
    shell: needsShell,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

// 1. Build web bundle
if (hasBuildAndroid) {
  run('npm', ['run', 'build:android']);
} else {
  run('npm', ['run', 'build']);
}

// 2. Ensure android/ project exists & sync Capacitor
const capBin = path.join(ROOT, 'node_modules', '.bin', isWin ? 'cap.cmd' : 'cap');
if (!existsSync(path.join(ROOT, 'android'))) {
  run(capBin, ['add', 'android']);
}
run(capBin, ['sync', 'android']);

// 3. Patch AndroidManifest, build.gradle, variables.gradle, MainActivity, icons & splash
run(process.execPath, [path.join(ROOT, 'scripts', 'patch_android.mjs')]);

// 4. Write android/local.properties if SDK path is known
const sdkDir = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
const localPropsPath = path.join(ROOT, 'android', 'local.properties');
if (sdkDir && existsSync(sdkDir)) {
  const escapedSdk = sdkDir.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
  writeFileSync(localPropsPath, `sdk.dir=${escapedSdk}${os.EOL}`, 'utf8');
}

// 5. Build AAB or APK if requested
if (action === 'aab' || action === 'apk') {
  const gradlew = isWin ? 'gradlew.bat' : './gradlew';
  const task = action === 'aab' ? 'bundleRelease' : 'assembleRelease';
  run(gradlew, [task, '--no-daemon'], path.join(ROOT, 'android'));

  const outRel =
    action === 'aab'
      ? path.join('android', 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab')
      : path.join('android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk');
  console.log(`\n[android_build] Done! Output: ${path.join(ROOT, outRel)}`);
}
