import { createAdapter } from '@platform-adapter';
import { PlatformAdapter, PlatformKitConfig } from './types';

export * from './types';

/**
 * Build-time isolated platform factory.
 * Vite resolves `@platform-adapter` to ONLY the active target's entry file:
 * - PlayGama (`npm run build`): zero Capacitor/AdMob code ever enters `dist/`
 * - iOS (`npm run build:ios`): zero PlayGama code ever enters `dist-ios/`
 */
export function createPlatformAdapter(config: PlatformKitConfig): PlatformAdapter {
  return createAdapter(config);
}
