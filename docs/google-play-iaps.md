# Google Play In-App Products & Store Assets — Furtified!

- **Android Package Name:** `com.ikesys.furtified`
- **App Display Name:** `Furtified!`
- **AdMob App ID:** `ca-app-pub-1572166785119996~8936882127`
- **AdMob Interstitial:** `ca-app-pub-1572166785119996/7958931663`
- **AdMob Rewarded:** `ca-app-pub-1572166785119996/3169639412`

## Google Play One-Time Products (Play Console → Monetize → Products → In-app products)

Create these 4 exact product IDs (must match `src/game/store.ts` for `dist-android`):

| Product ID | Type | Price (USD) | Name | Description |
| :--- | :--- | :--- | :--- | :--- |
| `com.ikesys.furtified.starter_bundle` | One-time (Non-consumable) | `$1.99` | Meowarrior Starter Bundle | 150 Tuna Cans, 400 Dog Tags, and permanent +10% Loot Starter Crown! |
| `com.ikesys.furtified.remove_ads` | One-time (Non-consumable) | `$2.99` | Remove Interstitial Ads | Zero forced ads forever plus 35 Bonus Tuna Cans. |
| `com.ikesys.furtified.tuna_pack_small` | One-time (Consumable / Multi-quantity) | `$1.99` | Pantry Tuna Crate | 120 Tuna Cans and 250 Dog Tags to recruit and upgrade. |
| `com.ikesys.furtified.tuna_pack_mega` | One-time (Consumable / Multi-quantity) | `$4.99` | Royal Catnip Vault | 400 Tuna Cans and 900 Dog Tags for elite Pawtectors. |

> **Note on Consumption:** `@capgo/native-purchases` automatically calls `consumePurchase` for `tuna_pack_small` & `tuna_pack_mega` (`isConsumable: true`) and `acknowledgePurchase` for `starter_bundle` & `remove_ads` (`autoAcknowledgePurchases: true`) so Google Play never auto-refunds purchases after 3 days.

## Generated Google Play Store Graphics (`android-assets/play-store/`)
- **App Icon (`512×512`):** `android-assets/play-store/icon-512x512.png`
- **Feature Graphic (`1024×500`):** `android-assets/play-store/feature-graphic-1024x500.png`
- **Phone Screenshots (`1080×1920`, 5 slides):** `android-assets/play-store/phone/01..05.png`
- **10-inch Tablet Screenshots (`1600×2560`, 5 slides):** `android-assets/play-store/tablet-10/01..05.png`
