/**
 * Reusable post-sync Android patcher (runs in Codemagic Linux/macOS CI or locally on Windows).
 * Patches:
 *   1. AndroidManifest.xml (AdMob APPLICATION_ID, AD_ID permission, optional POST_NOTIFICATIONS,
 *      MainActivity screenOrientation & hardwareAccelerated)
 *   2. android/app/build.gradle (applicationId, versionCode, versionName, release signingConfigs
 *      wired to Codemagic/env vars or local android/keystore.properties)
 *   3. android/variables.gradle (compileSdkVersion >= 36, targetSdkVersion >= 36, minSdkVersion >= 24)
 *   4. res/values/strings.xml, styles.xml, colors.xml (app name + dark #151515 splash handoff)
 *   5. MainActivity.java (edge-to-edge immersive sticky fullscreen for Android 15/16)
 *   6. Copies pre-generated android-assets/res/** (adaptive icons, mipmaps, splash, notif icon)
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ANDROID_DIR = path.join(ROOT, 'android');
const APP_DIR = path.join(ANDROID_DIR, 'app');
const MAIN_DIR = path.join(APP_DIR, 'src', 'main');
const MANIFEST_PATH = path.join(MAIN_DIR, 'AndroidManifest.xml');
const BUILD_GRADLE_PATH = path.join(APP_DIR, 'build.gradle');
const ROOT_BUILD_GRADLE_PATH = path.join(ANDROID_DIR, 'build.gradle');
const GOOGLE_SERVICES_SRC = path.join(ROOT, 'android-assets', 'google-services.json');
const GOOGLE_SERVICES_DST = path.join(APP_DIR, 'google-services.json');
const VARIABLES_GRADLE_PATH = path.join(ANDROID_DIR, 'variables.gradle');
const RES_DIR = path.join(MAIN_DIR, 'res');
const STRINGS_PATH = path.join(RES_DIR, 'values', 'strings.xml');
const STYLES_PATH = path.join(RES_DIR, 'values', 'styles.xml');
const COLORS_PATH = path.join(RES_DIR, 'values', 'colors.xml');
const ASSETS_RES_SRC = path.join(ROOT, 'android-assets', 'res');

if (!existsSync(ANDROID_DIR)) {
  console.error('[patch_android] android/ directory not found. Run `cap add android` first.');
  process.exit(1);
}

// 0. Load optional .env.android locally if env vars aren't already injected by CI
const envFile = path.join(ROOT, '.env.android');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

// Read helpful defaults from capacitor.config.ts / codemagic.yaml / package.json
function readRegexFromFile(filePath, regex) {
  if (!existsSync(filePath)) return '';
  const txt = readFileSync(filePath, 'utf8');
  const m = txt.match(regex);
  return m ? m[1].trim() : '';
}

const capCfgPath = path.join(ROOT, 'capacitor.config.ts');
const codemagicPath = path.join(ROOT, 'codemagic.yaml');
const pkgPath = path.join(ROOT, 'package.json');
const pkgTxt = existsSync(pkgPath) ? readFileSync(pkgPath, 'utf8') : '';

const defaultAppId = 'com.ikesys.furtified';

const defaultAppName =
  readRegexFromFile(capCfgPath, /appName:\s*(?:process\.env\.CAP_APP_NAME\s*\|\|\s*)?['"]([^'"]+)['"]/) ||
  readRegexFromFile(codemagicPath, /CAP_APP_NAME:\s*"([^"]+)"/) ||
  'Ikemoto Game';

const defaultVersionName =
  readRegexFromFile(codemagicPath, /ANDROID_VERSION_NAME:\s*"([^"]+)"/) ||
  readRegexFromFile(codemagicPath, /IOS_MARKETING_VERSION:\s*"([^"]+)"/) ||
  '1.0.0';

const defaultLockLandscape =
  readRegexFromFile(codemagicPath, /IOS_LOCK_LANDSCAPE:\s*"([^"]+)"/) === 'true';
const defaultLockPortraitRaw = readRegexFromFile(codemagicPath, /IOS_LOCK_PORTRAIT:\s*"([^"]+)"/);
const defaultOrientation = defaultLockLandscape
  ? 'sensorLandscape'
  : defaultLockPortraitRaw === 'false'
    ? 'unspecified'
    : 'sensorPortrait';

const defaultAdMobAppId =
  readRegexFromFile(codemagicPath, /ADMOB_ANDROID_APP_ID:\s*"([^"]+)"/) ||
  'ca-app-pub-1572166785119996~8936882127';

const CAP_APP_ID = process.env.CAP_APP_ID || defaultAppId;
const CAP_APP_NAME = process.env.CAP_APP_NAME || defaultAppName;
const VERSION_NAME = process.env.ANDROID_VERSION_NAME || defaultVersionName;
const VERSION_CODE = process.env.ANDROID_VERSION_CODE
  ? Math.max(14, Number.parseInt(process.env.ANDROID_VERSION_CODE, 10) || 14)
  : 14 + (Number.parseInt(process.env.PROJECT_BUILD_NUMBER || '0', 10) || 0);
const ORIENTATION = process.env.ANDROID_ORIENTATION || defaultOrientation;
const ADMOB_ANDROID_APP_ID = process.env.ADMOB_ANDROID_APP_ID || defaultAdMobAppId;
const USES_NOTIFICATIONS =
  process.env.ANDROID_USES_NOTIFICATIONS === 'true' ||
  pkgTxt.includes('@capacitor/local-notifications');
const USES_BILLING = pkgTxt.includes('@capgo/native-purchases');
const TARGET_SDK = Math.max(36, Number.parseInt(process.env.ANDROID_TARGET_SDK || '36', 10) || 36);
const MIN_SDK = Math.max(24, Number.parseInt(process.env.ANDROID_MIN_SDK || '24', 10) || 24);

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}

function copyDirRecursive(src, dst) {
  if (!existsSync(src)) return 0;
  let count = 0;
  mkdirSync(dst, { recursive: true });
  for (const entry of readdirSync(src)) {
    const s = path.join(src, entry);
    const d = path.join(dst, entry);
    if (statSync(s).isDirectory()) {
      count += copyDirRecursive(s, d);
    } else {
      copyFileSync(s, d);
      count += 1;
    }
  }
  return count;
}

// 1. Patch AndroidManifest.xml
if (existsSync(MANIFEST_PATH)) {
  let xml = readFileSync(MANIFEST_PATH, 'utf8');

  // Ensure AD_ID permission for AdMob on Android 13+
  if (!xml.includes('com.google.android.gms.permission.AD_ID')) {
    xml = xml.replace(
      /<uses-permission android:name="android\.permission\.INTERNET"\s*\/>/,
      `<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="com.google.android.gms.permission.AD_ID" />`
    );
  }

  // Ensure POST_NOTIFICATIONS permission if LocalNotifications is installed
  if (USES_NOTIFICATIONS && !xml.includes('android.permission.POST_NOTIFICATIONS')) {
    xml = xml.replace(
      /<uses-permission android:name="android\.permission\.INTERNET"\s*\/>/,
      `<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`
    );
  }

  // Ensure Google Play Billing permission if @capgo/native-purchases is installed
  if (USES_BILLING && !xml.includes('com.android.vending.BILLING')) {
    xml = xml.replace(
      /<uses-permission android:name="android\.permission\.INTERNET"\s*\/>/,
      `<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="com.android.vending.BILLING" />`
    );
  }

  // Inject or update AdMob APPLICATION_ID meta-data inside <application>
  const adMobMeta = `        <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="${ADMOB_ANDROID_APP_ID}" />`;
  if (xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
    xml = xml.replace(
      /<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[\s\S]*?\/>/,
      adMobMeta.trim()
    );
  } else {
    xml = xml.replace(/<\/application>/, `${adMobMeta}\n    </application>`);
  }

  // Ensure hardwareAccelerated="true", largeHeap="true" & appCategory="game" (Android 16+ large-screen orientation & Game Mode)
  if (!xml.includes('android:hardwareAccelerated=')) {
    xml = xml.replace(/<application\b/, '<application\n        android:hardwareAccelerated="true"');
  }
  if (!xml.includes('android:largeHeap=')) {
    xml = xml.replace(/<application\b/, '<application\n        android:largeHeap="true"');
  }
  if (!xml.includes('android:appCategory=')) {
    xml = xml.replace(/<application\b/, '<application\n        android:appCategory="game"');
  }

  // Set android:screenOrientation on MainActivity
  xml = xml.replace(/(<activity\b[^>]*android:name="\.MainActivity"[^>]*>)/, (tag) => {
    if (tag.includes('android:screenOrientation=')) {
      return tag.replace(/android:screenOrientation="[^"]*"/, `android:screenOrientation="${ORIENTATION}"`);
    }
    return tag.replace(/>$/, `\n            android:screenOrientation="${ORIENTATION}">`);
  });

  writeFileSync(MANIFEST_PATH, xml, 'utf8');
  console.log(`[patch_android] Patched AndroidManifest.xml (AdMob=${ADMOB_ANDROID_APP_ID}, orientation=${ORIENTATION})`);
}

// 2. Patch android/variables.gradle (preserve Capacitor 9's higher SDK e.g. 37, never downgrade below 36)
if (existsSync(VARIABLES_GRADLE_PATH)) {
  let vars = readFileSync(VARIABLES_GRADLE_PATH, 'utf8');
  vars = vars.replace(/minSdkVersion\s*=\s*(\d+)/, (_, n) => `minSdkVersion = ${Math.max(Number(n), MIN_SDK)}`);
  vars = vars.replace(/compileSdkVersion\s*=\s*(\d+)/, (_, n) => `compileSdkVersion = ${Math.max(Number(n), TARGET_SDK)}`);
  vars = vars.replace(/targetSdkVersion\s*=\s*(\d+)/, (_, n) => `targetSdkVersion = ${Math.max(Number(n), TARGET_SDK)}`);
  writeFileSync(VARIABLES_GRADLE_PATH, vars, 'utf8');
  console.log(`[patch_android] Verified variables.gradle (min>=${MIN_SDK}, compile/target>=${TARGET_SDK})`);
}

// 3. Patch android/app/build.gradle (applicationId, versionCode, versionName, release signing)
// IKEMOTO_FIREBASE_BRIDGE
if (existsSync(GOOGLE_SERVICES_SRC)) {
  copyFileSync(GOOGLE_SERVICES_SRC, GOOGLE_SERVICES_DST);
  console.log('[patch_android] Copied android-assets/google-services.json -> android/app/google-services.json');
}
const HAS_FIREBASE = existsSync(GOOGLE_SERVICES_DST);
if (HAS_FIREBASE && existsSync(ROOT_BUILD_GRADLE_PATH)) {
  let rootGradle = readFileSync(ROOT_BUILD_GRADLE_PATH, 'utf8');
  if (!rootGradle.includes('com.google.gms:google-services')) {
    rootGradle = rootGradle.replace(
      /(classpath\s+['"]com\.android\.tools\.build:gradle:[^'"]+['"])/,
      `$1\n        classpath 'com.google.gms:google-services:4.4.2'`
    );
    writeFileSync(ROOT_BUILD_GRADLE_PATH, rootGradle, 'utf8');
  }
}

if (existsSync(BUILD_GRADLE_PATH)) {
  let gradle = readFileSync(BUILD_GRADLE_PATH, 'utf8');

  gradle = gradle.replace(/applicationId\s+"[^"]+"/, `applicationId "${CAP_APP_ID}"`);
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${VERSION_CODE}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${VERSION_NAME}"`);

  // Inject idempotent signingConfigs block for Codemagic env vars or local android/keystore.properties
  const SIGNING_MARKER = '// IKEMOTO_RELEASE_SIGNING';
  if (!gradle.includes(SIGNING_MARKER)) {
    const signingSnippet = `    ${SIGNING_MARKER}
    signingConfigs {
        release {
            def ksProps = new Properties()
            def ksPropsFile = rootProject.file("keystore.properties")
            if (ksPropsFile.exists()) {
                ksPropsFile.withInputStream { ksProps.load(it) }
            }
            def ksPath = System.getenv("CM_KEYSTORE_PATH") ?: ksProps.getProperty("storeFile") ?: System.getenv("ANDROID_KEYSTORE_PATH")
            def ksPass = System.getenv("CM_KEYSTORE_PASSWORD") ?: ksProps.getProperty("storePassword") ?: System.getenv("ANDROID_KEYSTORE_PASSWORD")
            def kAlias = System.getenv("CM_KEY_ALIAS") ?: ksProps.getProperty("keyAlias") ?: System.getenv("ANDROID_KEY_ALIAS")
            def kPass  = System.getenv("CM_KEY_PASSWORD") ?: ksProps.getProperty("keyPassword") ?: System.getenv("ANDROID_KEY_PASSWORD")
            if (ksPath && ksPass && kAlias && kPass && file(ksPath).exists()) {
                storeFile file(ksPath)
                storePassword ksPass
                keyAlias kAlias
                keyPassword kPass
            }
        }
    }
    buildTypes {`;
    gradle = gradle.replace(/\bbuildTypes\s*\{/, signingSnippet.trim());

    // Disable R8 shrinking by default for Capacitor plugin reflection safety & attach signingConfig when configured
    gradle = gradle.replace(
      /(release\s*\{[\s\S]*?)minifyEnabled\s+(?:true|false)/,
      `$1minifyEnabled false\n            if (signingConfigs.release.storeFile != null) {\n                signingConfig signingConfigs.release\n            }`
    );
  }

  if (HAS_FIREBASE && !gradle.includes('com.google.firebase:firebase-analytics')) {
    gradle = gradle.replace(
      /(implementation\s+project\(':capacitor-android'\))/,
      `$1\n    implementation platform("com.google.firebase:firebase-bom:33.12.0")\n    implementation "com.google.firebase:firebase-analytics"`
    );
  }

  if (!gradle.includes('com.google.ads.mediation:unity')) {
    gradle = gradle.replace(
      /(implementation\s+project\(':capacitor-android'\))/,
      `$1\n    implementation "com.unity3d.ads:unity-ads:4.22.0"\n    implementation("com.google.ads.mediation:unity:4.22.0.0") {\n        exclude group: "com.google.android.gms", module: "play-services-ads"\n        exclude group: "com.google.android.gms", module: "play-services-ads-lite"\n    }`
    );
  }

  writeFileSync(BUILD_GRADLE_PATH, gradle, 'utf8');
  console.log(
    `[patch_android] Patched app/build.gradle (id=${CAP_APP_ID}, v=${VERSION_NAME} (${VERSION_CODE}))`
  );
}

// 4. Patch strings.xml
if (existsSync(STRINGS_PATH)) {
  const escapedName = escapeXml(CAP_APP_NAME);
  const stringsXml = `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">${escapedName}</string>
    <string name="title_activity_main">${escapedName}</string>
    <string name="package_name">${CAP_APP_ID}</string>
    <string name="custom_url_scheme">${CAP_APP_ID}</string>
</resources>
`;
  writeFileSync(STRINGS_PATH, stringsXml, 'utf8');
}

// 5. Patch styles.xml & colors.xml (dark #151515 splash handoff matching Ikemoto CRT Splash)
mkdirSync(path.join(RES_DIR, 'values'), { recursive: true });
const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#151515</color>
    <color name="colorPrimaryDark">#151515</color>
    <color name="colorAccent">#f7c566</color>
    <color name="splashBackground">#151515</color>
</resources>
`;
writeFileSync(COLORS_PATH, colorsXml, 'utf8');

if (existsSync(STYLES_PATH)) {
  let styles = readFileSync(STYLES_PATH, 'utf8');
  if (!styles.includes('windowSplashScreenBackground')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)/,
      `$1\n        <item name="android:windowBackground">@color/splashBackground</item>\n        <item name="windowSplashScreenBackground">@color/splashBackground</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>`
    );
  }
  // Remove deprecated API 35+ statusBarColor / navigationBarColor items if present
  styles = styles.replace(/^\s*<item name="android:statusBarColor">[\s\S]*?<\/item>\r?\n/gm, '');
  styles = styles.replace(/^\s*<item name="android:navigationBarColor">[\s\S]*?<\/item>\r?\n/gm, '');
  if (!styles.includes('android:windowLayoutInDisplayCutoutMode')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowBackground">@color/splashBackground</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>`
    );
  }
  writeFileSync(STYLES_PATH, styles, 'utf8');
}

// 6. Patch MainActivity.java for clean edge-to-edge immersive fullscreen + display cutout insets (Android 15/16 safe)
function findMainActivity(dir) {
  if (!existsSync(dir)) return null;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry === 'MainActivity.java') {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity(path.join(MAIN_DIR, 'java'));
if (mainActivityPath) {
  const pkgLine = readFileSync(mainActivityPath, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.trim().startsWith('package ')) || `package ${CAP_APP_ID};`;

  const firebaseBridgePath = path.join(path.dirname(mainActivityPath), 'FirebaseBridgePlugin.java');
  const firebaseBridgeJava = HAS_FIREBASE
    ? `${pkgLine}

import android.content.Context;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.firebase.analytics.FirebaseAnalytics;
import java.util.Iterator;

@CapacitorPlugin(name = "FirebaseBridge")
public class FirebaseBridgePlugin extends Plugin {
    @PluginMethod
    public void logEvent(PluginCall call) {
        String name = call.getString("name");
        if (name == null || name.isEmpty()) {
            call.resolve();
            return;
        }
        try {
            Context ctx = getContext();
            if (ctx == null) {
                call.resolve();
                return;
            }
            Bundle bundle = new Bundle();
            JSObject params = call.getObject("params");
            if (params != null) {
                Iterator<String> keys = params.keys();
                int count = 0;
                while (keys.hasNext() && count < 25) {
                    String key = keys.next();
                    Object val = params.opt(key);
                    if (val instanceof Number) {
                        double d = ((Number) val).doubleValue();
                        if (!Double.isNaN(d) && !Double.isInfinite(d)) {
                            if (val instanceof Integer || val instanceof Long) {
                                bundle.putLong(key, ((Number) val).longValue());
                            } else {
                                bundle.putDouble(key, d);
                            }
                            count++;
                        }
                    } else if (val instanceof Boolean) {
                        bundle.putLong(key, ((Boolean) val) ? 1L : 0L);
                        count++;
                    } else if (val != null) {
                        String s = String.valueOf(val);
                        if (s.length() > 100) s = s.substring(0, 100);
                        bundle.putString(key, s);
                        count++;
                    }
                }
            }
            FirebaseAnalytics.getInstance(ctx).logEvent(name, bundle);
        } catch (Throwable ignored) {
            // Never crash gameplay on analytics failure
        }
        call.resolve();
    }
}
`
    : `${pkgLine}

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FirebaseBridge")
public class FirebaseBridgePlugin extends Plugin {
    @PluginMethod
    public void logEvent(PluginCall call) {
        call.resolve();
    }
}
`;
  writeFileSync(firebaseBridgePath, firebaseBridgeJava, 'utf8');

  const mainActivityJava = `${pkgLine}

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private int lastCutoutTopDp = 0;
    private int lastCutoutBottomDp = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FirebaseBridgePlugin.class);
        super.onCreate(savedInstanceState);
        enableImmersiveFullscreen();
        optimizeWebViewForGaming();
        bindDisplayCutoutInsets();
    }

    @Override
    public void onResume() {
        super.onResume();
        optimizeWebViewForGaming();
        injectSafeAreaVars(lastCutoutTopDp, lastCutoutBottomDp);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
            injectSafeAreaVars(lastCutoutTopDp, lastCutoutBottomDp);
        }
    }

    private void optimizeWebViewForGaming() {
        try {
            if (this.bridge == null) return;
            WebView webView = this.bridge.getWebView();
            if (webView == null) return;
            webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
            }
            WebSettings settings = webView.getSettings();
            if (settings != null) {
                settings.setCacheMode(WebSettings.LOAD_DEFAULT);
                settings.setMediaPlaybackRequiresUserGesture(false);
            }
        } catch (Throwable ignored) {
            // Keep startup resilient across all Android WebView versions
        }
    }

    private void bindDisplayCutoutInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(getWindow().getDecorView(), (view, windowInsets) -> {
            Insets cutout = windowInsets.getInsets(WindowInsetsCompat.Type.displayCutout());
            Insets nav = windowInsets.getInsets(WindowInsetsCompat.Type.navigationBars() | WindowInsetsCompat.Type.systemGestures());
            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;
            lastCutoutTopDp = Math.round(cutout.top / density);
            lastCutoutBottomDp = Math.round(Math.max(cutout.bottom, nav.bottom) / density);
            injectSafeAreaVars(lastCutoutTopDp, lastCutoutBottomDp);
            return windowInsets;
        });
        ViewCompat.requestApplyInsets(getWindow().getDecorView());
    }

    private void injectSafeAreaVars(int topDp, int bottomDp) {
        if (this.bridge == null) return;
        WebView webView = this.bridge.getWebView();
        if (webView == null) return;
        final String js =
            "document.documentElement.style.setProperty('--android-safe-top','" + topDp + "px');" +
            "document.documentElement.style.setProperty('--android-safe-bottom','" + bottomDp + "px');";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
    }
}
`;
  writeFileSync(mainActivityPath, mainActivityJava, 'utf8');
  console.log(`[patch_android] Patched ${path.relative(ROOT, mainActivityPath)} (immersive fullscreen + cutout insets + gaming WebView)`);
}

// 7. Copy pre-generated Android launcher icons, adaptive icons, splash & notification icons
if (existsSync(ASSETS_RES_SRC)) {
  const copied = copyDirRecursive(ASSETS_RES_SRC, RES_DIR);
  console.log(`[patch_android] Copied ${copied} Android resource files from android-assets/res/`);
} else {
  console.warn('[patch_android] Warning: android-assets/res/ not found — using default Capacitor icons.');
}
