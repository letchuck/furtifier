import { BillingProductInput } from '../platform/kit';

export interface FurtifiedStoreProduct extends BillingProductInput {
  title: string;
  subtitle: string;
  badge?: string;
  tunaGrant?: number;
  dogTagGrant?: number;
  removesAds?: boolean;
  isStarterBundle?: boolean;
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
    subtitle: 'One-time 4× value: 55 Tuna Cans + 150 Dog Tags!',
    badge: '4× VALUE',
    tunaGrant: 55,
    dogTagGrant: 150,
    isStarterBundle: true,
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
    subtitle: '60 Tuna Cans + 120 Dog Tags to recruit & upgrade.',
    tunaGrant: 60,
    dogTagGrant: 120,
    icon: 'tuna_small',
  },
  {
    id: IAP_ID_TUNA_MEGA,
    isConsumable: true,
    fallbackPrice: '$4.99',
    title: 'Royal Catnip Vault',
    subtitle: '180 Tuna Cans + 400 Dog Tags for elite Pawtectors.',
    badge: 'POPULAR',
    tunaGrant: 180,
    dogTagGrant: 400,
    icon: 'tuna_mega',
  },
] as const;
