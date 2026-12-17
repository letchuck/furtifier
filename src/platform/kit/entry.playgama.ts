import { PlaygamaPlatformAdapter } from './playgamaAdapter';
import { PlatformAdapter, PlatformKitConfig } from './types';

export function createAdapter(config: PlatformKitConfig): PlatformAdapter {
  return new PlaygamaPlatformAdapter(config);
}
