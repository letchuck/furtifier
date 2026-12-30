/**
 * Battle-tested post-sync iOS patcher (runs in Codemagic macOS CI or locally on Windows).
 * Patches:
 *   1. Info.plist (Export compliance = false, AdMob App ID, ATT prompt, 47 SKAdNetwork IDs,
 *      Portrait lock + UIRequiresFullScreen for iPad ITMS-90474 compliance, arm64, CFBundleDisplayName)
 *   2. PrivacyInfo.xcprivacy (NSPrivacyTracking = false, UserDefaults CA92.1 — avoids ITMS-91064)
 *   3. Xcode project.pbxproj (PRODUCT_BUNDLE_IDENTIFIER, MARKETING_VERSION, PrivacyInfo.xcprivacy resource)
 *   4. Shared App.xcscheme (prevents headless xcodebuild exit code 74 on CI Macs)
 *   5. AppIcon-1024.png copy into AppIcon.appiconset
 *   6. AppDelegate.swift AVAudioSession (.playback + .mixWithOthers + foreground & interruption recovery)
 *   7. Capacitor 9 SPM capacitor-ios deduplication (prevents duplicate 'Capacitor' package target errors)
 */
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PLIST_PATH = path.join(ROOT, 'ios', 'App', 'App', 'Info.plist');
const PBXPROJ_PATH = path.join(ROOT, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const SCHEME_PATH = path.join(
  ROOT,
  'ios',
  'App',
  'App.xcodeproj',
  'xcshareddata',
  'xcschemes',
  'App.xcscheme'
);
const PRIVACY_PATH = path.join(ROOT, 'ios', 'App', 'App', 'PrivacyInfo.xcprivacy');
const ICON_SRC = path.join(ROOT, 'ios-assets', 'AppIcon-1024.png');
const ICON_DST = path.join(
  ROOT,
  'ios',
  'App',
  'App',
  'Assets.xcassets',
  'AppIcon.appiconset',
  'AppIcon-512@2x.png'
);

// Load optional .env.ios locally if env vars aren't already injected by CI (Codemagic)
const envFile = path.join(ROOT, '.env.ios');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

const ADMOB_APP_ID =
  process.env.ADMOB_IOS_APP_ID || 'ca-app-pub-1572166785119996~5791844030';
const CAP_APP_ID = process.env.CAP_APP_ID || 'com.ikesys.furtifie';
const CAP_APP_NAME = process.env.CAP_APP_NAME || 'Furtified!';
const MARKETING_VERSION = process.env.IOS_MARKETING_VERSION || '1.0.1';
const LOCK_PORTRAIT = (process.env.IOS_LOCK_PORTRAIT ?? 'true') !== 'false';
const ATT_PROMPT =
  process.env.IOS_ATT_PROMPT ||
  'This identifier will be used to deliver personalized ads that keep Furtified! free to play.';

const PRIVACY_MANIFEST_XML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>NSPrivacyTracking</key>
\t<false/>
\t<key>NSPrivacyTrackingDomains</key>
\t<array/>
\t<key>NSPrivacyCollectedDataTypes</key>
\t<array/>
\t<key>NSPrivacyAccessedAPITypes</key>
\t<array>
\t\t<dict>
\t\t\t<key>NSPrivacyAccessedAPIType</key>
\t\t\t<string>NSPrivacyAccessedAPICategoryUserDefaults</string>
\t\t\t<key>NSPrivacyAccessedAPITypeReasons</key>
\t\t\t<array>
\t\t\t\t<string>CA92.1</string>
\t\t\t</array>
\t\t</dict>
\t</array>
</dict>
</plist>
`;

const SKAD_IDS = [
  'cstr6suwn9.skadnetwork',
  '4fzdc2evr5.skadnetwork',
  '2fnua5tdw4.skadnetwork',
  'ydx93a7ass.skadnetwork',
  'p78axxw29g.skadnetwork',
  'v72qych5uu.skadnetwork',
  'ludvb6z3bs.skadnetwork',
  'cp8zw746q7.skadnetwork',
  '3sh42y64q3.skadnetwork',
  'c6k4g5qg8m.skadnetwork',
  's39g8k73mm.skadnetwork',
  '3qy4746246.skadnetwork',
  'hs6bdukanm.skadnetwork',
  'mlmmfzh3r3.skadnetwork',
  'v4nxqhlyqp.skadnetwork',
  'wzmmz9fp6w.skadnetwork',
  'su67r6k2v3.skadnetwork',
  'yclnxrl5pm.skadnetwork',
  't38b2kh725.skadnetwork',
  '7ug5zh24hu.skadnetwork',
  'gta9lk7p23.skadnetwork',
  'vutu7akeur.skadnetwork',
  'y5ghdn5j9k.skadnetwork',
  'v9wttpbfk9.skadnetwork',
  'n38lu8286q.skadnetwork',
  '47vhws6wlr.skadnetwork',
  'kbd757ywx3.skadnetwork',
  '9t245vhmpl.skadnetwork',
  'a2p9lx4jpn.skadnetwork',
  '22mmun2rn5.skadnetwork',
  '44jx6755aq.skadnetwork',
  'k674qkevps.skadnetwork',
  '4468km3ulz.skadnetwork',
  '2u9pt9hc89.skadnetwork',
  '8s468mfl3y.skadnetwork',
  'klf5c3l5u5.skadnetwork',
  'ppxm28t8ap.skadnetwork',
  'kbmxgpxpgc.skadnetwork',
  'uw77j35x4d.skadnetwork',
  '578prtvx9j.skadnetwork',
  '4dzt52r2t5.skadnetwork',
  'tl55sbb4fm.skadnetwork',
  'e5fvkxwrpn.skadnetwork',
  '8c4e2ghe7u.skadnetwork',
  '3rd42ekr43.skadnetwork',
  '97r2b46745.skadnetwork',
  '3qcr597p9d.skadnetwork',
  // Unity Ads Mediation SKAdNetwork IDs
  '238da6jt44.skadnetwork',
  '294l99pt4k.skadnetwork',
  '32z4fx6l9h.skadnetwork',
  '424m5254lk.skadnetwork',
  '488r3q3dtq.skadnetwork',
  '4pfyvq9l8r.skadnetwork',
  '4w7y6s5ca2.skadnetwork',
  '5a6flpkh64.skadnetwork',
  '5f5u5tfb26.skadnetwork',
  '5l3tpt7t6e.skadnetwork',
  '5lm9lj6jb7.skadnetwork',
  '5tjdwbrq8w.skadnetwork',
  '6yxyv74ff7.skadnetwork',
  '77y3x8wds4.skadnetwork',
  '9nlqeag3gk.skadnetwork',
  '9rd848q2bz.skadnetwork',
  'a8cz6cu7e5.skadnetwork',
  'av6w8kgt66.skadnetwork',
  'f38h382jlk.skadnetwork',
  'f73kdq92p3.skadnetwork',
  'f7s53z58qe.skadnetwork',
  'feyaarzu9v.skadnetwork',
  'g6gcrrvk4p.skadnetwork',
  'glqzh8vgby.skadnetwork',
  'k6y4y55b64.skadnetwork',
  'lr83yxwka7.skadnetwork',
  'm8dbw4sv7c.skadnetwork',
  'mj797d8u6f.skadnetwork',
  'mp6xlyr22a.skadnetwork',
  'mqn7fxpca7.skadnetwork',
  'n9x2a789qt.skadnetwork',
  'prcb7njmu6.skadnetwork',
  'pwa73g5rt2.skadnetwork',
  'v79kvwwj4g.skadnetwork',
  'vhf287vqwu.skadnetwork',
  'w9q455wk68.skadnetwork',
  'wg4vff78zm.skadnetwork',
  'x44k69ngh6.skadnetwork',
  'xga6mpmplv.skadnetwork',
  'zmvfpc5aq8.skadnetwork',
  'zq492l623r.skadnetwork',
];

function upsertPlistEntry(xml, key, valueXml) {
  const re = new RegExp(
    `(\\s*<key>${key}<\\/key>\\s*(?:<string>[\\s\\S]*?<\\/string>|<array>[\\s\\S]*?<\\/array>|<true\\/>|<false\\/>))`,
    'm'
  );
  const block = `\n\t<key>${key}</key>\n\t${valueXml}`;
  if (re.test(xml)) {
    return xml.replace(re, block);
  }
  return xml.replace(/<\/dict>\s*<\/plist>/, `${block}\n</dict>\n</plist>`);
}

function main() {
  if (!existsSync(PLIST_PATH)) {
    console.error(`Missing ${PLIST_PATH}. Run "npx cap add ios" first.`);
    process.exit(1);
  }

  let plist = readFileSync(PLIST_PATH, 'utf8');

  // 1. Export compliance flag
  plist = upsertPlistEntry(plist, 'ITSAppUsesNonExemptEncryption', '<false/>');

  // 2. AdMob App ID & ATT Tracking Prompt
  plist = upsertPlistEntry(plist, 'GADApplicationIdentifier', `<string>${ADMOB_APP_ID}</string>`);
  plist = upsertPlistEntry(plist, 'NSUserTrackingUsageDescription', `<string>${ATT_PROMPT}</string>`);

  // 3. SKAdNetwork IDs
  const skadXml =
    '<array>\n' +
    SKAD_IDS.map((id) => `\t\t<dict><key>SKAdNetworkIdentifier</key><string>${id}</string></dict>`).join('\n') +
    '\n\t</array>';
  plist = upsertPlistEntry(plist, 'SKAdNetworkItems', skadXml);

  // 4. Portrait lock + UIRequiresFullScreen (prevents Apple ITMS-90474 on iPad!)
  if (LOCK_PORTRAIT) {
    const portraitArray = '<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>';
    plist = upsertPlistEntry(plist, 'UISupportedInterfaceOrientations', portraitArray);
    plist = upsertPlistEntry(plist, 'UISupportedInterfaceOrientations~ipad', portraitArray);
    plist = upsertPlistEntry(plist, 'UIRequiresFullScreen', '<true/>');
  }

  // 4b. Modern 64-bit capability & display name
  plist = plist.replace(/<string>armv7<\/string>/g, '<string>arm64</string>');
  if (CAP_APP_NAME) {
    plist = upsertPlistEntry(plist, 'CFBundleDisplayName', `<string>${CAP_APP_NAME}</string>`);
  }

  // 5. Fullscreen status bar hidden on launch
  plist = upsertPlistEntry(plist, 'UIStatusBarHidden', '<true/>');
  plist = upsertPlistEntry(plist, 'UIViewControllerBasedStatusBarAppearance', '<false/>');

  // 5b. Declare all 6 supported localizations so App Store & iOS Settings display them
  const locXml =
    '<array>\n' +
    ['en', 'es', 'de', 'zh-Hans', 'ja', 'ko']
      .map((code) => `\t\t<string>${code}</string>`)
      .join('\n') +
    '\n\t</array>';
  plist = upsertPlistEntry(plist, 'CFBundleLocalizations', locXml);

  writeFileSync(PLIST_PATH, plist, 'utf8');
  console.log(`Patched ${PLIST_PATH} (AdMob=${ADMOB_APP_ID}, portraitLock=${LOCK_PORTRAIT})`);

  // 6. Write PrivacyInfo.xcprivacy (App Store required-reason API; avoids ITMS-91064)
  writeFileSync(PRIVACY_PATH, PRIVACY_MANIFEST_XML, 'utf8');
  console.log(`Wrote ${PRIVACY_PATH}`);

  // 7. Patch Xcode project (bundleId, version, PrivacyInfo.xcprivacy resource)
  if (existsSync(PBXPROJ_PATH)) {
    let pbx = readFileSync(PBXPROJ_PATH, 'utf8');
    if (CAP_APP_ID) {
      pbx = pbx.replace(
        /PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g,
        `PRODUCT_BUNDLE_IDENTIFIER = ${CAP_APP_ID};`
      );
    }
    if (MARKETING_VERSION) {
      pbx = pbx.replace(
        /MARKETING_VERSION = [^;]+;/g,
        `MARKETING_VERSION = ${MARKETING_VERSION};`
      );
    }
    if (!pbx.includes('PrivacyInfo.xcprivacy')) {
      const FILE_ID = 'A1B2C3D4E5F60718293A4B5C';
      const BUILD_ID = 'A1B2C3D4E5F60718293A4B5D';
      pbx = pbx.replace(
        '/* End PBXBuildFile section */',
        `\t\t${BUILD_ID} /* PrivacyInfo.xcprivacy in Resources */ = {isa = PBXBuildFile; fileRef = ${FILE_ID} /* PrivacyInfo.xcprivacy */; };\n/* End PBXBuildFile section */`
      );
      pbx = pbx.replace(
        '/* End PBXFileReference section */',
        `\t\t${FILE_ID} /* PrivacyInfo.xcprivacy */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = PrivacyInfo.xcprivacy; sourceTree = "<group>"; };\n/* End PBXFileReference section */`
      );
      pbx = pbx.replace(
        '504EC3131FED79650016851F /* Info.plist */,',
        `504EC3131FED79650016851F /* Info.plist */,\n\t\t\t\t${FILE_ID} /* PrivacyInfo.xcprivacy */,`
      );
      pbx = pbx.replace(
        '2FAD9763203C412B000D30F8 /* config.xml in Resources */,',
        `2FAD9763203C412B000D30F8 /* config.xml in Resources */,\n\t\t\t\t${BUILD_ID} /* PrivacyInfo.xcprivacy in Resources */,`
      );
    }
    writeFileSync(PBXPROJ_PATH, pbx, 'utf8');
    console.log(
      `Patched ${PBXPROJ_PATH} (bundleId=${CAP_APP_ID || 'unchanged'}, version=${MARKETING_VERSION || 'unchanged'})`
    );

    // 7b. Ensure shared App.xcscheme exists (required for headless xcodebuild on CI Macs)
    if (!existsSync(SCHEME_PATH)) {
      const targetMatch = pbx.match(/([A-F0-9]{24})\s+\/\*\s+App\s+\*\/\s*=\s*\{\s*isa = PBXNativeTarget;/);
      const targetId = targetMatch ? targetMatch[1] : '504EC3031FED79650016851F';
      mkdirSync(path.dirname(SCHEME_PATH), { recursive: true });
      writeFileSync(
        SCHEME_PATH,
        `<?xml version="1.0" encoding="UTF-8"?>
<Scheme
   LastUpgradeVersion = "1600"
   version = "1.7">
   <BuildAction
      parallelizeBuildables = "YES"
      buildImplicitDependencies = "YES"
      buildArchitectures = "Automatic">
      <BuildActionEntries>
         <BuildActionEntry
            buildForTesting = "YES"
            buildForRunning = "YES"
            buildForProfiling = "YES"
            buildForArchiving = "YES"
            buildForAnalyzing = "YES">
            <BuildableReference
               BuildableIdentifier = "primary"
               BlueprintIdentifier = "${targetId}"
               BuildableName = "App.app"
               BlueprintName = "App"
               ReferencedContainer = "container:App.xcodeproj">
            </BuildableReference>
         </BuildActionEntry>
      </BuildActionEntries>
   </BuildAction>
   <TestAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      shouldUseLaunchSchemeArgsEnv = "YES"
      shouldAutocreateTestPlan = "YES">
   </TestAction>
   <LaunchAction
      buildConfiguration = "Debug"
      selectedDebuggerIdentifier = "Xcode.DebuggerFoundation.Debugger.LLDB"
      selectedLauncherIdentifier = "Xcode.DebuggerFoundation.Launcher.LLDB"
      launchStyle = "0"
      useCustomWorkingDirectory = "NO"
      ignoresPersistentStateOnLaunch = "NO"
      debugDocumentVersioning = "YES"
      debugServiceExtension = "internal"
      allowLocationSimulation = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "${targetId}"
            BuildableName = "App.app"
            BlueprintName = "App"
            ReferencedContainer = "container:App.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </LaunchAction>
   <ProfileAction
      buildConfiguration = "Release"
      shouldUseLaunchSchemeArgsEnv = "YES"
      savedToolIdentifier = ""
      useCustomWorkingDirectory = "NO"
      debugDocumentVersioning = "YES">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
         <BuildableReference
            BuildableIdentifier = "primary"
            BlueprintIdentifier = "${targetId}"
            BuildableName = "App.app"
            BlueprintName = "App"
            ReferencedContainer = "container:App.xcodeproj">
         </BuildableReference>
      </BuildableProductRunnable>
   </ProfileAction>
   <AnalyzeAction
      buildConfiguration = "Debug">
   </AnalyzeAction>
   <ArchiveAction
      buildConfiguration = "Release"
      revealArchiveInOrganizer = "YES">
   </ArchiveAction>
</Scheme>
`,
        'utf8'
      );
      console.log(`Created shared scheme -> ${SCHEME_PATH} (target=${targetId})`);
    }
  }

  // 8. Install 1024x1024 opaque AppIcon if present
  if (existsSync(ICON_SRC) && existsSync(path.dirname(ICON_DST))) {
    copyFileSync(ICON_SRC, ICON_DST);
    console.log(`Copied App Store Icon -> ${ICON_DST}`);
  }

  // 8a. Replace default Capacitor blue Splash.imageset with Ikemoto Systems CRT scanline backdrop
  const splashSrc = path.join(ROOT, 'ios-assets', 'Splash-2732.png');
  const splashDir = path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset');
  if (existsSync(splashSrc) && existsSync(splashDir)) {
    for (const fn of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
      copyFileSync(splashSrc, path.join(splashDir, fn));
    }
    console.log(`Installed Ikemoto CRT LaunchScreen backdrop -> ${splashDir}`);
  }
  const storyboardPath = path.join(ROOT, 'ios', 'App', 'App', 'Base.lproj', 'LaunchScreen.storyboard');
  if (existsSync(storyboardPath)) {
    let sb = readFileSync(storyboardPath, 'utf8');
    if (sb.includes('systemBackgroundColor')) {
      sb = sb.replace(
        /<color key="backgroundColor" systemColor="systemBackgroundColor"\/>/g,
        '<color key="backgroundColor" red="0.082" green="0.082" blue="0.082" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>'
      );
      writeFileSync(storyboardPath, sb, 'utf8');
      console.log(`Patched ${storyboardPath} with dark CRT background color`);
    }
  }

  // 8b. Patch AppDelegate.swift with full AVAudioSession (.playback + .mixWithOthers + active & interruption recovery)
  const appDelegatePath = path.join(ROOT, 'ios', 'App', 'App', 'AppDelegate.swift');
  if (existsSync(appDelegatePath)) {
    const delegateSrc = readFileSync(appDelegatePath, 'utf8');
    if (!delegateSrc.includes('handleAudioInterruption')) {
      let patched = delegateSrc;
      if (!patched.includes('import AVFoundation')) {
        patched = patched.replace('import UIKit', 'import AVFoundation\nimport UIKit');
      }
      patched = patched.replace(
        /return true/,
        `configureAudioSession()
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleAudioRestore),
            name: UIApplication.didBecomeActiveNotification,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleAudioInterruption(_:)),
            name: AVAudioSession.interruptionNotification,
            object: nil
        )
        return true`
      );
      const helpers = `
    private func configureAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
        } catch {
            print("AVAudioSession configuration failed: \\(error)")
        }
    }

    @objc private func handleAudioRestore() {
        configureAudioSession()
    }

    @objc private func handleAudioInterruption(_ notification: Notification) {
        guard
            let info = notification.userInfo,
            let rawType = info[AVAudioSessionInterruptionTypeKey] as? UInt,
            let type = AVAudioSession.InterruptionType(rawValue: rawType)
        else { return }
        if type == .ended {
            configureAudioSession()
        }
    }
`;
      const lastBrace = patched.lastIndexOf('}');
      if (lastBrace !== -1) {
        patched = patched.slice(0, lastBrace) + helpers + patched.slice(lastBrace);
      }
      writeFileSync(appDelegatePath, patched, 'utf8');
      console.log(`Patched ${appDelegatePath} with AVAudioSession playback + interruption recovery`);
    }
  }

  // 9. Guarantee Capacitor 9 SPM deduplication
  const spmDir = path.join(ROOT, 'ios', 'App', 'CapApp-SPM');
  const capSymlink = path.join(spmDir, 'symlinks', 'capacitor-ios');
  const capIosDir = path.join(ROOT, 'node_modules', '@capacitor', 'ios');
  if (existsSync(spmDir) && existsSync(capIosDir)) {
    mkdirSync(path.dirname(capSymlink), { recursive: true });
    let linkOk = false;
    try {
      linkOk = lstatSync(capSymlink).isSymbolicLink() && existsSync(path.join(capSymlink, 'Package.swift'));
    } catch {
      linkOk = false;
    }
    if (!linkOk) {
      rmSync(capSymlink, { recursive: true, force: true });
      const relTarget = path.relative(path.dirname(capSymlink), capIosDir).replace(/\\/g, '/');
      symlinkSync(relTarget, capSymlink, 'dir');
      console.log(`Recreated SPM symlink -> ${capSymlink} -> ${relTarget}`);
    }

    const pluginRoots = [];
    const nmDir = path.join(ROOT, 'node_modules');
    if (existsSync(nmDir)) {
      for (const entry of readdirSync(nmDir)) {
        const full = path.join(nmDir, entry);
        if (entry.startsWith('@')) {
          try {
            for (const sub of readdirSync(full)) {
              pluginRoots.push(path.join(full, sub));
            }
          } catch {
            // ignore
          }
        } else {
          pluginRoots.push(full);
        }
      }
    }

    let fixedCount = 0;
    for (const pkgDir of pluginRoots) {
      const swiftPkg = path.join(pkgDir, 'Package.swift');
      if (!existsSync(swiftPkg)) continue;
      let content = readFileSync(swiftPkg, 'utf8');
      if (!/ionic-team\/capacitor(?:\.git)?/i.test(content)) continue;

      const relToSymlink = path.relative(pkgDir, capSymlink).replace(/\\/g, '/');
      content = content.replace(
        /\.package\(\s*url:\s*"https:\/\/github\.com\/ionic-team\/capacitor(?:\.git)?\/?"[^)]*\)/gi,
        `.package(name: "capacitor-ios", path: "${relToSymlink}")`
      );
      content = content.replace(/(package:\s*)"capacitor"/gi, '$1"capacitor-ios"');
      writeFileSync(swiftPkg, content, 'utf8');
      fixedCount++;
      console.log(`Deduplicated SPM Capacitor ref in ${path.relative(ROOT, swiftPkg)} -> ${relToSymlink}`);
    }
    console.log(`SPM Capacitor deduplication check complete (rewrote ${fixedCount} Package.swift file(s)).`);

    // 9b. Attach Google AdMob Unity Ads Mediation Adapter to CapApp-SPM
    const capAppPkgPath = path.join(spmDir, 'Package.swift');
    if (existsSync(capAppPkgPath)) {
      let capPkg = readFileSync(capAppPkgPath, 'utf8');
      if (!capPkg.includes('googleads-mobile-ios-mediation-unity')) {
        capPkg = capPkg.replace(
          /(\.package\(name:\s*"CapacitorCommunityAdmob"[^)]*\))/,
          `$1,\n        .package(url: "https://github.com/googleads/googleads-mobile-ios-mediation-unity.git", exact: "4.22.000")`
        );
        capPkg = capPkg.replace(
          /(\.product\(name:\s*"CapacitorCommunityAdmob",\s*package:\s*"CapacitorCommunityAdmob"\))/,
          `$1,\n                .product(name: "UnityAdapterTarget", package: "googleads-mobile-ios-mediation-unity")`
        );
        writeFileSync(capAppPkgPath, capPkg, 'utf8');
        console.log('Attached UnityAdapterTarget (4.22.000) to CapApp-SPM/Package.swift');
      }
    }
  }
}

main();
