import { BillingProductInput } from '../platform/kit';

export interface FurtifiedStoreProduct extends BillingProductInput {
  title: string;
  subtitle: string;
  badge?: string;
  tunaGrant?: number;
  dogTagGrant?: number;
  removesAds?: boolean;
  isStarterBundle?: boolean;
  grantsStarterCrown?: boolean;
  icon: 'starter' | 'noads' | 'tuna_small' | 'tuna_mega';
}

const STORE_PREFIX =
  import.meta.env.MODE === 'ios' ? 'com.ikesys.furtifie' : 'com.ikesys.furtified';

export const IAP_ID_STARTER = `${STORE_PREFIX}.starter_bundle`;
export const IAP_ID_REMOVE_ADS = `${STORE_PREFIX}.remove_ads`;
export const IAP_ID_TUNA_SMALL = `${STORE_PREFIX}.tuna_pack_small`;
export const IAP_ID_TUNA_MEGA = `${STORE_PREFIX}.tuna_pack_mega`;

export const FURTIFIED_STORE_PRODUCTS: readonly FurtifiedStoreProduct[] = [
  {
    id: IAP_ID_STARTER,
    isConsumable: false,
    fallbackPrice: '$1.99',
    title: 'Meowarrior Starter Bundle',
    subtitle: '150 Tuna + 400 Tags + Permanent +10% Loot Crown!',
    badge: '4× VALUE',
    tunaGrant: 150,
    dogTagGrant: 400,
    isStarterBundle: true,
    grantsStarterCrown: true,
    icon: 'starter',
  },
  {
    id: IAP_ID_REMOVE_ADS,
    isConsumable: false,
    fallbackPrice: '$2.99',
    title: 'Remove Interstitial Ads',
    subtitle: 'Zero forced ads forever + 35 Bonus Tuna Cans!',
    badge: 'BEST VALUE',
    tunaGrant: 35,
    removesAds: true,
    icon: 'noads',
  },
  {
    id: IAP_ID_TUNA_SMALL,
    isConsumable: true,
    fallbackPrice: '$1.99',
    title: 'Pantry Tuna Crate',
    subtitle: '120 Tuna Cans + 250 Dog Tags to recruit & upgrade.',
    tunaGrant: 120,
    dogTagGrant: 250,
    icon: 'tuna_small',
  },
  {
    id: IAP_ID_TUNA_MEGA,
    isConsumable: true,
    fallbackPrice: '$4.99',
    title: 'Royal Catnip Vault',
    subtitle: '400 Tuna Cans + 900 Dog Tags for elite Pawtectors.',
    badge: 'POPULAR',
    tunaGrant: 400,
    dogTagGrant: 900,
    icon: 'tuna_mega',
  },
] as const;
