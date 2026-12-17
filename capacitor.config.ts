import type { CapacitorConfig } from '@capacitor/cli';

const isAndroidTarget = process.env.CAP_WEB_DIR === 'dist-android';
const defaultAppId = isAndroidTarget ? 'com.ikesys.furtified' : 'com.ikesys.furtifie';

const config: CapacitorConfig = {
  appId: process.env.CAP_APP_ID || defaultAppId,
  appName: process.env.CAP_APP_NAME || 'Furtified!',
  webDir: process.env.CAP_WEB_DIR || 'dist-ios',
  backgroundColor: '#2d4a26',
  android: {
    backgroundColor: '#151515',
  },
  ios: {
    contentInset: 'never',
    scrollEnabled: false,
    allowsLinkPreview: false,
    limitsNavigationsToAppBoundDomains: false,
    preferredContentMode: 'mobile',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#151515',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
    },
  },
};

export default config;
