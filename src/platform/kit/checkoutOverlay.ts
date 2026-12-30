/**
 * Ikemoto Systems — Studio-Grade Checkout Processing Overlay
 *
 * Solves both dead-screen delays during mobile IAP checkout:
 *  1. Tap -> Native Play/App Store payment sheet (~1.5-3s): instant 0ms spinner + "Connecting to Store..."
 *  2. Sheet approval -> Play/StoreKit acknowledgment (~1.5-3s): auto-transitions on focus/resume to "Confirming Purchase..."
 *  3. Settlement: crisp green checkmark ("Purchase Complete!"), amber Pending notice (PIX/OXXO/Ask-to-Buy),
 *     friendly error, or instant dismiss on user cancel.
 *
 * Zero dependencies, GPU-composited CSS animations (stays silky smooth during native IPC),
 * 10-language auto-localization, safe-area aware, prevents double-taps behind modal.
 */

export type CheckoutOverlayMode = 'purchase' | 'restore';
export type CheckoutOutcome =
  | 'success'
  | 'pending'
  | 'cancelled'
  | 'error'
  | 'restored'
  | 'none_found';

interface CheckoutCopy {
  connectingTitle: string;
  connectingSub: string;
  connectingSlowSub: string;
  confirmingTitle: string;
  confirmingSub: string;
  restoringTitle: string;
  restoringSub: string;
  successTitle: string;
  successSub: string;
  restoredTitle: string;
  restoredSub: string;
  noneFoundTitle: string;
  noneFoundSub: string;
  pendingTitle: string;
  pendingSub: string;
  errorTitle: string;
  errorSub: string;
}

const COPY_BY_LANG: Record<string, CheckoutCopy> = {
  en: {
    connectingTitle: 'Connecting to Store…',
    connectingSub: 'Opening secure checkout',
    connectingSlowSub: 'Still connecting, please wait…',
    confirmingTitle: 'Confirming Purchase…',
    confirmingSub: 'Unlocking your items',
    restoringTitle: 'Restoring Purchases…',
    restoringSub: 'Checking your store account',
    successTitle: 'Purchase Complete!',
    successSub: 'Your items have been unlocked',
    restoredTitle: 'Purchases Restored!',
    restoredSub: 'Your items are active',
    noneFoundTitle: 'No Purchases Found',
    noneFoundSub: 'No previous items on this account',
    pendingTitle: 'Purchase Pending',
    pendingSub: 'Unlocks automatically once confirmed',
    errorTitle: 'Purchase Not Completed',
    errorSub: 'Please try again in a moment',
  },
  pt: {
    connectingTitle: 'Conectando à Loja…',
    connectingSub: 'Abrindo pagamento seguro',
    connectingSlowSub: 'Ainda conectando, aguarde…',
    confirmingTitle: 'Confirmando Compra…',
    confirmingSub: 'Desbloqueando seus itens',
    restoringTitle: 'Restaurando Compras…',
    restoringSub: 'Verificando sua conta',
    successTitle: 'Compra Concluída!',
    successSub: 'Seus itens foram desbloqueados',
    restoredTitle: 'Compras Restauradas!',
    restoredSub: 'Seus itens estão ativos',
    noneFoundTitle: 'Nenhuma Compra Encontrada',
    noneFoundSub: 'Nenhum item anterior nesta conta',
    pendingTitle: 'Compra Pendente',
    pendingSub: 'Libera automaticamente após confirmação',
    errorTitle: 'Compra Não Concluída',
    errorSub: 'Tente novamente em instantes',
  },
  es: {
    connectingTitle: 'Conectando con la Tienda…',
    connectingSub: 'Abriendo pago seguro',
    connectingSlowSub: 'Conectando, espera un momento…',
    confirmingTitle: 'Confirmando Compra…',
    confirmingSub: 'Desbloqueando tus artículos',
    restoringTitle: 'Restaurando Compras…',
    restoringSub: 'Comprobando tu cuenta',
    successTitle: '¡Compra Completada!',
    successSub: 'Tus artículos están desbloqueados',
    restoredTitle: '¡Compras Restauradas!',
    restoredSub: 'Tus artículos están activos',
    noneFoundTitle: 'Sin Compras Previas',
    noneFoundSub: 'No se encontraron compras en esta cuenta',
    pendingTitle: 'Compra Pendiente',
    pendingSub: 'Se desbloqueará automáticamente al confirmarse',
    errorTitle: 'Compra No Completada',
    errorSub: 'Inténtalo de nuevo en un momento',
  },
  id: {
    connectingTitle: 'Menghubungkan ke Toko…',
    connectingSub: 'Membuka pembayaran aman',
    connectingSlowSub: 'Masih menghubungkan, mohon tunggu…',
    confirmingTitle: 'Mengonfirmasi Pembelian…',
    confirmingSub: 'Membuka item Anda',
    restoringTitle: 'Memulihkan Pembelian…',
    restoringSub: 'Memeriksa akun toko Anda',
    successTitle: 'Pembelian Berhasil!',
    successSub: 'Item Anda telah terbuka',
    restoredTitle: 'Pembelian Dipulihkan!',
    restoredSub: 'Item Anda sudah aktif',
    noneFoundTitle: 'Pembelian Tidak Ditemukan',
    noneFoundSub: 'Belum ada item sebelumnya di akun ini',
    pendingTitle: 'Pembelian Tertunda',
    pendingSub: 'Otomatis terbuka setelah dikonfirmasi',
    errorTitle: 'Pembelian Belum Selesai',
    errorSub: 'Silakan coba lagi sebentar lagi',
  },
  ja: {
    connectingTitle: 'ストアに接続中…',
    connectingSub: '安全な決済画面を開いています',
    connectingSlowSub: '接続しています。少々お待ちください…',
    confirmingTitle: '購入を確認中…',
    confirmingSub: 'アイテムを解放しています',
    restoringTitle: '購入を復元中…',
    restoringSub: 'アカウントを確認しています',
    successTitle: '購入が完了しました！',
    successSub: 'アイテムが解放されました',
    restoredTitle: '購入を復元しました！',
    restoredSub: 'アイテムが有効になりました',
    noneFoundTitle: '購入履歴がありません',
    noneFoundSub: '復元できるアイテムが見つかりませんでした',
    pendingTitle: '購入を保留中',
    pendingSub: '承認され次第、自動で反映されます',
    errorTitle: '購入を完了できませんでした',
    errorSub: 'しばらくしてからもう一度お試しください',
  },
  ko: {
    connectingTitle: '스토어에 연결 중…',
    connectingSub: '안전한 결제 화면을 여는 중',
    connectingSlowSub: '연결 중입니다. 잠시만 기다려 주세요…',
    confirmingTitle: '구매 확인 중…',
    confirmingSub: '아이템을 잠금 해제하는 중',
    restoringTitle: '구매 내역 복원 중…',
    restoringSub: '계정을 확인하고 있습니다',
    successTitle: '구매 완료!',
    successSub: '아이템이 잠금 해제되었습니다',
    restoredTitle: '구매 복원 완료!',
    restoredSub: '아이템이 활성화되었습니다',
    noneFoundTitle: '구매 내역 없음',
    noneFoundSub: '복원할 이전 구매가 없습니다',
    pendingTitle: '구매 대기 중',
    pendingSub: '승인되면 자동으로 지급됩니다',
    errorTitle: '구매를 완료할 수 없습니다',
    errorSub: '잠시 후 다시 시도해 주세요',
  },
  zh: {
    connectingTitle: '正在连接商店…',
    connectingSub: '正在打开安全结账',
    connectingSlowSub: '正在连接，请稍候…',
    confirmingTitle: '正在确认购买…',
    confirmingSub: '正在解锁您的物品',
    restoringTitle: '正在恢复购买…',
    restoringSub: '正在检查您的账户',
    successTitle: '购买成功！',
    successSub: '物品已解锁',
    restoredTitle: '已恢复购买！',
    restoredSub: '您的物品已激活',
    noneFoundTitle: '未找到购买记录',
    noneFoundSub: '此账户暂无可恢复的物品',
    pendingTitle: '购买待确认',
    pendingSub: '确认后将自动解锁',
    errorTitle: '未能完成购买',
    errorSub: '请稍后再试',
  },
  de: {
    connectingTitle: 'Verbinde mit Store…',
    connectingSub: 'Sicherer Checkout wird geöffnet',
    connectingSlowSub: 'Verbindung läuft, bitte warten…',
    confirmingTitle: 'Kauf wird bestätigt…',
    confirmingSub: 'Deine Inhalte werden freigeschaltet',
    restoringTitle: 'Käufe wiederherstellen…',
    restoringSub: 'Konto wird überprüft',
    successTitle: 'Kauf abgeschlossen!',
    successSub: 'Deine Inhalte wurden freigeschaltet',
    restoredTitle: 'Käufe wiederhergestellt!',
    restoredSub: 'Deine Inhalte sind aktiv',
    noneFoundTitle: 'Keine Käufe gefunden',
    noneFoundSub: 'Keine früheren Käufe auf diesem Konto',
    pendingTitle: 'Kauf ausstehend',
    pendingSub: 'Wird nach Bestätigung automatisch freigeschaltet',
    errorTitle: 'Kauf nicht abgeschlossen',
    errorSub: 'Bitte versuche es gleich erneut',
  },
  fr: {
    connectingTitle: 'Connexion à la boutique…',
    connectingSub: 'Ouverture du paiement sécurisé',
    connectingSlowSub: 'Connexion en cours, veuillez patienter…',
    confirmingTitle: 'Confirmation de l’achat…',
    confirmingSub: 'Déblocage de vos articles',
    restoringTitle: 'Restauration des achats…',
    restoringSub: 'Vérification de votre compte',
    successTitle: 'Achat confirmé !',
    successSub: 'Vos articles sont débloqués',
    restoredTitle: 'Achats restaurés !',
    restoredSub: 'Vos articles sont actifs',
    noneFoundTitle: 'Aucun achat trouvé',
    noneFoundSub: 'Aucun achat précédent sur ce compte',
    pendingTitle: 'Achat en attente',
    pendingSub: 'Débloqué automatiquement après confirmation',
    errorTitle: 'Achat non finalisé',
    errorSub: 'Veuillez réessayer dans un instant',
  },
  ru: {
    connectingTitle: 'Подключение к магазину…',
    connectingSub: 'Открытие безопасной оплаты',
    connectingSlowSub: 'Подключение, подождите…',
    confirmingTitle: 'Подтверждение покупки…',
    confirmingSub: 'Активация ваших предметов',
    restoringTitle: 'Восстановление покупок…',
    restoringSub: 'Проверка вашей учетной записи',
    successTitle: 'Покупка завершена!',
    successSub: 'Ваши предметы разблокированы',
    restoredTitle: 'Покупки восстановлены!',
    restoredSub: 'Ваши предметы активны',
    noneFoundTitle: 'Покупки не найдены',
    noneFoundSub: 'Предыдущих покупок на аккаунте нет',
    pendingTitle: 'Покупка в обработке',
    pendingSub: 'Предметы откроются автоматически после подтверждения',
    errorTitle: 'Покупка не завершена',
    errorSub: 'Попробуйте снова через минуту',
  },
};

const STYLE_ID = 'ikemoto-checkout-overlay-css';

function ensureStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
@keyframes ikc-spin {
  to { transform: rotate(360deg); }
}
@keyframes ikc-card-in {
  from { opacity: 0; transform: scale(0.92) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes ikc-badge-pop {
  0% { transform: scale(0.5); opacity: 0; }
  70% { transform: scale(1.1); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
.ikc-overlay {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(7, 11, 20, 0.64);
  -webkit-backdrop-filter: blur(7px);
  backdrop-filter: blur(7px);
  pointer-events: auto;
  touch-action: none;
  opacity: 1;
  transition: opacity 0.18s ease;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
.ikc-overlay.ikc-leaving {
  opacity: 0;
  pointer-events: none;
}
.ikc-card {
  width: min(300px, 86vw);
  padding: 24px 22px 22px;
  border-radius: 22px;
  background: linear-gradient(165deg, rgba(24, 32, 52, 0.96), rgba(14, 19, 34, 0.98));
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
  animation: ikc-card-in 0.16s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ikc-icon-wrap {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.ikc-spinner {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 3.5px solid rgba(255, 255, 255, 0.16);
  border-top-color: #fbbf24;
  border-right-color: #34d399;
  animation: ikc-spin 0.78s linear infinite;
  box-sizing: border-box;
}
.ikc-spinner.ikc-confirming {
  border-top-color: #34d399;
  border-right-color: #60a5fa;
  animation-duration: 0.62s;
}
.ikc-badge {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
  font-weight: 800;
  line-height: 1;
  animation: ikc-badge-pop 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ikc-badge-success {
  background: rgba(16, 185, 129, 0.2);
  border: 2px solid #34d399;
  color: #6ee7b7;
}
.ikc-badge-pending {
  background: rgba(245, 158, 11, 0.2);
  border: 2px solid #fbbf24;
  color: #fde68a;
}
.ikc-badge-error {
  background: rgba(244, 63, 94, 0.2);
  border: 2px solid #fb7185;
  color: #fecdd3;
}
.ikc-badge-info {
  background: rgba(59, 130, 246, 0.2);
  border: 2px solid #60a5fa;
  color: #bfdbfe;
}
.ikc-title {
  margin: 0;
  color: #f8fafc;
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.25;
}
.ikc-sub {
  margin: 0;
  color: rgba(226, 232, 240, 0.78);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.35;
}
`;
  document.head.appendChild(style);
}

function resolveCopy(locale?: string): CheckoutCopy {
  const raw =
    locale ||
    (typeof document !== 'undefined' ? document.documentElement.lang : '') ||
    (typeof navigator !== 'undefined' ? navigator.language : '') ||
    'en';
  const code = raw.toLowerCase().split(/[-_]/)[0];
  return COPY_BY_LANG[code] || COPY_BY_LANG.en;
}

export class CheckoutOverlayController {
  private rootEl: HTMLDivElement | null = null;
  private iconWrapEl: HTMLDivElement | null = null;
  private titleEl: HTMLParagraphElement | null = null;
  private subEl: HTMLParagraphElement | null = null;

  private activeMode: CheckoutOverlayMode = 'purchase';
  private activeCopy: CheckoutCopy = COPY_BY_LANG.en;
  private sawSystemSheet = false;
  private inConfirmingPhase = false;
  private slowTimer: number | null = null;
  private dismissTimer: number | null = null;
  private unmountTimer: number | null = null;

  private readonly onWindowBlur = (): void => {
    this.sawSystemSheet = true;
  };

  private readonly onWindowFocus = (): void => {
    if (this.sawSystemSheet && this.activeMode === 'purchase') {
      this.markConfirming();
    }
  };

  private readonly onVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      this.sawSystemSheet = true;
    } else if (
      document.visibilityState === 'visible' &&
      this.sawSystemSheet &&
      this.activeMode === 'purchase'
    ) {
      this.markConfirming();
    }
  };

  private clearTimersAndListeners(): void {
    if (this.slowTimer !== null) {
      window.clearTimeout(this.slowTimer);
      this.slowTimer = null;
    }
    if (this.dismissTimer !== null) {
      window.clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
    if (this.unmountTimer !== null) {
      window.clearTimeout(this.unmountTimer);
      this.unmountTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', this.onWindowBlur);
      window.removeEventListener('focus', this.onWindowFocus);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  private removeRootImmediate(): void {
    if (this.rootEl && this.rootEl.parentNode) {
      this.rootEl.parentNode.removeChild(this.rootEl);
    }
    this.rootEl = null;
    this.iconWrapEl = null;
    this.titleEl = null;
    this.subEl = null;
  }

  show(mode: CheckoutOverlayMode, locale?: string): void {
    if (typeof document === 'undefined' || !document.body) return;
    ensureStyles();
    this.clearTimersAndListeners();
    this.removeRootImmediate();

    this.activeMode = mode;
    this.activeCopy = resolveCopy(locale);
    this.sawSystemSheet = false;
    this.inConfirmingPhase = false;

    const overlay = document.createElement('div');
    overlay.className = 'ikc-overlay';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');

    const card = document.createElement('div');
    card.className = 'ikc-card';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'ikc-icon-wrap';
    const spinner = document.createElement('div');
    spinner.className = 'ikc-spinner';
    iconWrap.appendChild(spinner);

    const title = document.createElement('p');
    title.className = 'ikc-title';
    title.textContent =
      mode === 'restore' ? this.activeCopy.restoringTitle : this.activeCopy.connectingTitle;

    const sub = document.createElement('p');
    sub.className = 'ikc-sub';
    sub.textContent =
      mode === 'restore' ? this.activeCopy.restoringSub : this.activeCopy.connectingSub;

    card.append(iconWrap, title, sub);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    this.rootEl = overlay;
    this.iconWrapEl = iconWrap;
    this.titleEl = title;
    this.subEl = sub;

    if (mode === 'purchase') {
      window.addEventListener('blur', this.onWindowBlur);
      window.addEventListener('focus', this.onWindowFocus);
      document.addEventListener('visibilitychange', this.onVisibilityChange);
      this.slowTimer = window.setTimeout(() => {
        this.slowTimer = null;
        if (this.subEl && !this.inConfirmingPhase) {
          this.subEl.textContent = this.activeCopy.connectingSlowSub;
        }
      }, 4_000);
    }
  }

  markConfirming(): void {
    if (!this.rootEl || this.inConfirmingPhase || this.activeMode !== 'purchase') return;
    this.inConfirmingPhase = true;
    if (this.slowTimer !== null) {
      window.clearTimeout(this.slowTimer);
      this.slowTimer = null;
    }
    const spinner = this.iconWrapEl?.querySelector('.ikc-spinner');
    if (spinner) spinner.classList.add('ikc-confirming');
    if (this.titleEl) this.titleEl.textContent = this.activeCopy.confirmingTitle;
    if (this.subEl) this.subEl.textContent = this.activeCopy.confirmingSub;
  }

  finish(outcome: CheckoutOutcome): void {
    if (!this.rootEl) return;
    this.clearTimersAndListeners();

    if (outcome === 'cancelled') {
      this.fadeOutAndRemove(0);
      return;
    }

    let badgeClass = 'ikc-badge-success';
    let badgeChar = '✓';
    let titleText = this.activeCopy.successTitle;
    let subText = this.activeCopy.successSub;
    let holdMs = 850;

    if (outcome === 'restored') {
      badgeClass = 'ikc-badge-success';
      badgeChar = '✓';
      titleText = this.activeCopy.restoredTitle;
      subText = this.activeCopy.restoredSub;
      holdMs = 950;
    } else if (outcome === 'none_found') {
      badgeClass = 'ikc-badge-info';
      badgeChar = 'i';
      titleText = this.activeCopy.noneFoundTitle;
      subText = this.activeCopy.noneFoundSub;
      holdMs = 1_350;
    } else if (outcome === 'pending') {
      badgeClass = 'ikc-badge-pending';
      badgeChar = '⏳';
      titleText = this.activeCopy.pendingTitle;
      subText = this.activeCopy.pendingSub;
      holdMs = 2_100;
    } else if (outcome === 'error') {
      badgeClass = 'ikc-badge-error';
      badgeChar = '!';
      titleText = this.activeCopy.errorTitle;
      subText = this.activeCopy.errorSub;
      holdMs = 1_800;
    }

    if (this.iconWrapEl) {
      this.iconWrapEl.innerHTML = '';
      const badge = document.createElement('div');
      badge.className = `ikc-badge ${badgeClass}`;
      badge.textContent = badgeChar;
      this.iconWrapEl.appendChild(badge);
    }
    if (this.titleEl) this.titleEl.textContent = titleText;
    if (this.subEl) this.subEl.textContent = subText;

    this.fadeOutAndRemove(holdMs);
  }

  hideImmediate(): void {
    this.clearTimersAndListeners();
    this.removeRootImmediate();
  }

  private fadeOutAndRemove(delayMs: number): void {
    const startFade = () => {
      this.dismissTimer = null;
      if (!this.rootEl) return;
      this.rootEl.classList.add('ikc-leaving');
      this.unmountTimer = window.setTimeout(() => {
        this.unmountTimer = null;
        this.removeRootImmediate();
      }, 200);
    };
    if (delayMs <= 0) {
      startFade();
    } else {
      this.dismissTimer = window.setTimeout(startFade, delayMs);
    }
  }
}

export const checkoutOverlay = new CheckoutOverlayController();
