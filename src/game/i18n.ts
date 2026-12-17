import {
  CommanderId,
  DogKind,
  MissionMetric,
  Rarity,
  RelicId,
  SkillId,
  SynergyTag,
  UpgradeKey,
  WorldTierId,
} from './types';

export type LangCode = 'en' | 'ja' | 'ko' | 'zh' | 'de' | 'es';

export const LANG_ORDER: readonly LangCode[] = ['en', 'ja', 'ko', 'zh', 'de', 'es'] as const;

export const LANG_LABELS: Record<LangCode, string> = {
  en: 'EN',
  ja: '日本語',
  ko: '한국어',
  zh: '中文',
  de: 'DE',
  es: 'ES',
};

let activeLang: LangCode = 'en';

export function normalizeLang(raw?: string | null): LangCode {
  const s = (raw || '').trim().toLowerCase();
  if (s.startsWith('ja')) return 'ja';
  if (s.startsWith('ko')) return 'ko';
  if (s.startsWith('zh')) return 'zh';
  if (s.startsWith('de')) return 'de';
  if (s.startsWith('es')) return 'es';
  return 'en';
}

export function getLang(): LangCode {
  return activeLang;
}

export function setLang(lang: LangCode): void {
  activeLang = lang;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  }
}

export function initLang(savedLang?: LangCode | null, platformLang?: string | null): LangCode {
  const urlLang =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('lang')
      : null;
  const resolved = urlLang
    ? normalizeLang(urlLang)
    : savedLang && LANG_ORDER.includes(savedLang)
      ? savedLang
      : normalizeLang(platformLang || (typeof navigator !== 'undefined' ? navigator.language : 'en'));
  setLang(resolved);
  return resolved;
}

type Loc6 = Record<LangCode, string>;

const UI_STRINGS = {
  play: { en: 'PLAY', ja: 'プレイ', ko: '플레이', zh: '开始战斗', de: 'SPIELEN', es: 'JUGAR' },
  wave: { en: 'WAVE {n}', ja: 'ウェーブ {n}', ko: '웨이브 {n}', zh: '第 {n} 波', de: 'WELLE {n}', es: 'OLEADA {n}' },
  waveCleared: { en: 'WAVE {n} CLEARED', ja: 'ウェーブ {n} クリア', ko: '웨이브 {n} 클리어', zh: '第 {n} 波通关', de: 'WELLE {n} GESCHAFFT', es: 'OLEADA {n} SUPERADA' },
  pickRelic: { en: 'PICK A RELIC!', ja: 'レリックを選択！', ko: '유물 선택!', zh: '选择遗物！', de: 'RELIKT WÄHLEN!', es: '¡ELIGE RELIQUIA!' },
  reroll: { en: 'Reroll', ja: '引き直し', ko: '다시 뽑기', zh: '刷新遗物', de: 'Neu würfeln', es: 'Cambiar' },
  tierLocked: { en: 'TIER {n}', ja: 'エリア {n}', ko: '티어 {n}', zh: '区域 {n}', de: 'STUFE {n}', es: 'NIVEL {n}' },
  bestLoot: { en: 'Best W{w} · {m}× Loot', ja: '最高W{w} · 報酬{m}倍', ko: '최고 W{w} · 전리품 {m}×', zh: '最高第{w}波 · {m}倍掉落', de: 'Rekord W{w} · {m}× Beute', es: 'Récord O{w} · {m}× Botín' },
  clearToUnlock: { en: 'Clear T{t} W{w}', ja: 'T{t} W{w}をクリアで解放', ko: 'T{t} W{w} 클리어 시 해금', zh: '通关T{t}第{w}波解锁', de: 'T{t} W{w} abschließen', es: 'Supera T{t} O{w}' },
  tabUpgrades: { en: 'Upgrades', ja: '強化', ko: '강화', zh: '升级', de: 'Upgrades', es: 'Mejoras' },
  tabSquad: { en: 'Squad', ja: 'ネコ部隊', ko: '부대', zh: '猫队', de: 'Trupp', es: 'Escuadrón' },
  tabQuests: { en: 'Quests', ja: 'クエスト', ko: '퀘스트', zh: '任务', de: 'Quests', es: 'Misiones' },
  tabShop: { en: 'Shop', ja: 'ショップ', ko: '상점', zh: '商店', de: 'Shop', es: 'Tienda' },
  tabPatrol: { en: 'Patrol Chest', ja: 'パトロール宝箱', ko: '순찰 상자', zh: '巡逻宝箱', de: 'Patrouille', es: 'Cofre Patrulla' },
  tabDaily: { en: 'Daily Siege', ja: 'デイリー防衛戦', ko: '일일 공성전', zh: '每日守城', de: 'Tages-Belagerung', es: 'Asedio Diario' },
  squadSubTeam: { en: 'Squad', ja: '編成', ko: '부대', zh: '阵容', de: 'Trupp', es: 'Equipo' },
  squadSubLeaders: { en: 'Leaders', ja: '司令官', ko: '사령관', zh: '指挥官', de: 'Anführer', es: 'Líderes' },
  squadSubAdopt: { en: 'Adopt', ja: '勧誘', ko: '영입', zh: '招募', de: 'Adoptieren', es: 'Adoptar' },
  active: { en: 'Active', ja: '出撃中', ko: '출전 중', zh: '已上阵', de: 'Aktiv', es: 'Activo' },
  equip: { en: 'Equip', ja: '編成', ko: '배치', zh: '上阵', de: 'Ausrüsten', es: 'Equipar' },
  equipSlot: { en: 'Equip Slot #{n}', ja: '枠 #{n} に編成', ko: '슬롯 #{n} 배치', zh: '放入槽位 #{n}', de: 'Platz #{n}', es: 'Ranura #{n}' },
  removeSlot: { en: 'Remove (#{n})', ja: '外す (#{n})', ko: '해제 (#{n})', zh: '移出 (#{n})', de: 'Entfernen (#{n})', es: 'Quitar (#{n})' },
  inSlot: { en: 'In Slot #{n}', ja: '枠 #{n} に配置中', ko: '슬롯 #{n} 배치됨', zh: '已在槽位 #{n}', de: 'Auf Platz #{n}', es: 'En ranura #{n}' },
  upgrade: { en: 'Upgrade', ja: '強化', ko: '강화', zh: '升级', de: 'Stufenaufstieg', es: 'Mejorar' },
  adoptTitle: { en: 'Adopt a Pawtector!', ja: 'ネコ騎士を勧誘！', ko: '고양이 영입!', zh: '招募猫咪骑士！', de: 'Katze adoptieren!', es: '¡Adopta un Gato!' },
  adoptBtn: { en: 'ADOPT', ja: '勧誘する', ko: '영입', zh: '立即招募', de: 'ADOPTIEREN', es: 'ADOPTAR' },
  getTuna: { en: 'Get Tuna +', ja: 'ツナ缶を入手 +', ko: '참치캔 얻기 +', zh: '获取金枪鱼 +', de: 'Thunfisch +', es: 'Obtener Atún +' },
  pityNext: { en: 'Next pull: Guaranteed Epic+!', ja: '次回はエピック以上確定！', ko: '다음 뽑기 에픽 이상 확정!', zh: '下次必出史诗及以上！', de: 'Nächster Zug: Episch+ sicher!', es: '¡Próximo: Épico+ garantizado!' },
  pityCount: { en: 'Epic+ Guarantee: {cur}/{max}', ja: 'エピック以上確定まで: {cur}/{max}', ko: '에픽+ 천장: {cur}/{max}', zh: '史诗保底: {cur}/{max}', de: 'Episch+-Garantie: {cur}/{max}', es: 'Garantía Épico+: {cur}/{max}' },
  passiveAuras: { en: 'Passive Star Auras', ja: 'スター常時オーラ', ko: '보유 스타 오라', zh: '全局星级光环', de: 'Passive Stern-Auren', es: 'Auras de Estrellas' },
  starShards: { en: 'Star Shards', ja: 'スターの欠片', ko: '별 조각', zh: '星级碎片', de: 'Sternsplitter', es: 'Fragmentos' },
  ascendBtn: { en: '★ Ascend to {s}★ (+25%)', ja: '★ {s}★へ覚醒 (+25%)', ko: '★ {s}★ 승급 (+25%)', zh: '★ 升至 {s}★ (+25%)', de: '★ Auf {s}★ (+25%)', es: '★ Ascender {s}★ (+25%)' },
  goToAdopt: { en: 'Go to Adopt', ja: '勧誘タブへ', ko: '영입하러 가기', zh: '前往招募', de: 'Zur Adoption', es: 'Ir a Adoptar' },
  adoptHint: { en: 'Adopt in the Adopt tab!', ja: '勧誘タブで仲間にしよう！', ko: '영입 탭에서 만나보세요!', zh: '在招募页签中解锁！', de: 'Im Adoptieren-Tab freischalten!', es: '¡Adóptalo en la pestaña Adoptar!' },
  newPawtector: { en: 'New Pawtector!', ja: '新しいネコ仲間！', ko: '새로운 고양이!', zh: '获得新猫咪！', de: 'Neue Katze!', es: '¡Nuevo Gato!' },
  starShard: { en: 'Star Shard!', ja: 'スターの欠片！', ko: '별 조각 획득!', zh: '获得星级碎片！', de: 'Sternsplitter!', es: '¡Fragmento!' },
  shardReady: { en: 'Shard {cur}/{need} — Ready to Ascend!', ja: '欠片 {cur}/{need} — 覚醒可能！', ko: '조각 {cur}/{need} — 승급 가능!', zh: '碎片 {cur}/{need} — 可以升星！', de: 'Splitter {cur}/{need} — Aufstieg bereit!', es: 'Fragmentos {cur}/{need} — ¡Listo!' },
  shardCount: { en: 'Shard {cur}/{need}', ja: '欠片 {cur}/{need}', ko: '조각 {cur}/{need}', zh: '碎片 {cur}/{need}', de: 'Splitter {cur}/{need}', es: 'Fragmentos {cur}/{need}' },
  maxStarBonus: { en: 'Max 5★ Bonus: Level +1!', ja: '最大5★ボーナス: Lv+1！', ko: '최대 5★ 보너스: 레벨 +1!', zh: '满星奖励：等级 +1！', de: 'Max 5★ Bonus: Level +1!', es: 'Bono 5★ Máx: ¡Nivel +1!' },
  continueBtn: { en: 'Continue', ja: '続ける', ko: '계속', zh: '继续', de: 'Weiter', es: 'Continuar' },
  unlockSlotFirst: { en: 'Unlock Slot {n} first', ja: '先に枠 {n} を解放してください', ko: '먼저 슬롯 {n}을 해금하세요', zh: '请先解锁槽位 {n}', de: 'Erst Platz {n} freischalten', es: 'Desbloquea la ranura {n} primero' },
  needTuna: { en: 'Need {n} Tuna Cans', ja: 'ツナ缶が {n} 個必要です', ko: '참치캔 {n}개 필요', zh: '需要 {n} 个金枪鱼罐头', de: '{n} Thunfischdosen nötig', es: 'Necesitas {n} Latas de Atún' },
  slotUnlocked: { en: 'Slot {n} unlocked!', ja: '編成枠 {n} を解放！', ko: '슬롯 {n} 해금!', zh: '已解锁槽位 {n}！', de: 'Platz {n} freigeschaltet!', es: '¡Ranura {n} desbloqueada!' },
  cmdUnlockHint: { en: 'Reach Wave {w} or spend {c} Tuna', ja: 'ウェーブ{w}到達またはツナ缶{c}個', ko: '웨이브 {w} 도달 또는 참치캔 {c}개', zh: '达到第{w}波或消耗{c}罐头', de: 'Welle {w} oder {c} Thunfisch', es: 'Oleada {w} o {c} de Atún' },
  unlockedBang: { en: '{name} unlocked!', ja: '{name} を解放しました！', ko: '{name} 해금!', zh: '已解锁 {name}！', de: '{name} freigeschaltet!', es: '¡{name} desbloqueado!' },
  catNowStars: { en: '{name} is now {s}★!', ja: '{name} が {s}★ になりました！', ko: '{name} {s}★ 달성!', zh: '{name} 已升至 {s}★！', de: '{name} ist jetzt {s}★!', es: '¡{name} ahora es {s}★!' },
  questTabDaily: { en: 'Daily', ja: 'デイリー', ko: '일일', zh: '每日', de: 'Täglich', es: 'Diarias' },
  questTabWaves: { en: 'Waves', ja: 'ウェーブ', ko: '웨이브', zh: '波次', de: 'Wellen', es: 'Oleadas' },
  questTabBestiary: { en: 'Bestiary', ja: '図鑑', ko: '도감', zh: '图鉴', de: 'Bestiarium', es: 'Bestiario' },
  sevenDayTreats: { en: '7-Day Treats', ja: '7日間ログイン報酬', ko: '7일 출석 보상', zh: '七日签到奖励', de: '7-Tage-Belohnung', es: 'Premios 7 Días' },
  dayNum: { en: 'Day {n}', ja: '{n}日目', ko: '{n}일차', zh: '第{n}天', de: 'Tag {n}', es: 'Día {n}' },
  done: { en: 'Done', ja: '完了', ko: '완료', zh: '已领', de: 'Fertig', es: 'Listo' },
  ready: { en: 'Ready', ja: '受取可', ko: '받기', zh: '可领', de: 'Bereit', es: 'Listo' },
  next: { en: 'Next', ja: '次回', ko: '다음', zh: '明日', de: 'Nächster', es: 'Sig.' },
  locked: { en: 'Locked', ja: '未解放', ko: '잠김', zh: '未解锁', de: 'Gesperrt', es: 'Bloq.' },
  claim: { en: 'Claim', ja: '受取', ko: '받기', zh: '领取', de: 'Abholen', es: 'Reclamar' },
  claimDay: { en: 'Claim Day {d} (+{t} / +{g})', ja: '{d}日目を受け取る (+{t} / +{g})', ko: '{d}일차 받기 (+{t} / +{g})', zh: '领取第{d}天 (+{t} / +{g})', de: 'Tag {d} abholen (+{t} / +{g})', es: 'Reclamar Día {d} (+{t} / +{g})' },
  activeBounties: { en: 'Active Bounties', ja: '進行中のミッション', ko: '진행 중인 의뢰', zh: '活跃悬赏', de: 'Aktive Aufträge', es: 'Misiones Activas' },
  tierBestLbl: { en: 'T{t} {name} (Best W{w})', ja: 'T{t} {name} (最高W{w})', ko: 'T{t} {name} (최고 W{w})', zh: 'T{t} {name} (最高第{w}波)', de: 'T{t} {name} (Rekord W{w})', es: 'T{t} {name} (Récord O{w})' },
  unlocksTier: { en: 'UNLOCKS T{t}', ja: 'T{t} 解放', ko: 'T{t} 해금', zh: '解锁 T{t}', de: 'SCHALTET T{t} FREI', es: 'DESBLOQUEA T{t}' },
  fieldGuide: { en: 'Canine Field Guide ({cur}/{max})', ja: 'イヌ軍団図鑑 ({cur}/{max})', ko: '강아지 도감 ({cur}/{max})', zh: '汪星敌人图鉴 ({cur}/{max})', de: 'Hunde-Bestiarium ({cur}/{max})', es: 'Guía Canina ({cur}/{max})' },
  encounterWave: { en: 'Encounter in Wave {w}+ to unlock', ja: 'ウェーブ{w}以上で遭遇すると解放', ko: '웨이브 {w}+ 조우 시 해금', zh: '第{w}波起遭遇解锁', de: 'Ab Welle {w} entdecken', es: 'Encuentra en Oleada {w}+' },
  bossTag: { en: 'BOSS', ja: 'ボス', ko: '보스', zh: '首领', de: 'BOSS', es: 'JEFE' },
  rareTag: { en: 'RARE', ja: 'レア', ko: '희귀', zh: '稀有', de: 'SELTEN', es: 'RARO' },
  todaysBest: { en: "Today's Best", ja: '本日の記録', ko: '오늘 최고', zh: '今日最佳', de: 'Heute Rekord', es: 'Mejor Hoy' },
  waveChest: { en: 'Wave {w} Chest', ja: 'W{w} 宝箱', ko: 'W{w} 보물상자', zh: '第{w}波宝箱', de: 'Welle-{w}-Truhe', es: 'Cofre Oleada {w}' },
  claimDailyChest: { en: 'Claim Daily Chest (+{t} / +{g})', ja: 'デイリー宝箱を受取 (+{t} / +{g})', ko: '일일 상자 받기 (+{t} / +{g})', zh: '领取每日宝箱 (+{t} / +{g})', de: 'Tagestruhe abholen (+{t} / +{g})', es: 'Cofre Diario (+{t} / +{g})' },
  dailyClaimedNote: { en: "Today's Wave 8 Chest claimed! Push higher for extra loot.", ja: '本日のW8宝箱は受取済み！さらに高記録を狙おう。', ko: '오늘의 8웨이브 상자 수령 완료! 더 높이 도전하세요.', zh: '今日第8波宝箱已领取！继续冲刺赢取更多奖励。', de: 'Heutige Welle-8-Truhe erhalten! Kämpfe weiter für mehr Beute.', es: '¡Cofre de Oleada 8 reclamado! Llega más lejos por más botín.' },
  playDailySiege: { en: 'PLAY DAILY SIEGE', ja: 'デイリー防衛戦へ出撃', ko: '일일 공성전 시작', zh: '开始每日守城', de: 'TAGES-BELAGERUNG', es: 'JUGAR ASEDIO DIARIO' },
  dogTags: { en: 'Dog Tags', ja: 'ドッグタグ', ko: '군번줄', zh: '狗牌', de: 'Hundemarken', es: 'Chapas' },
  tunaCans: { en: 'Tuna Cans', ja: 'ツナ缶', ko: '참치캔', zh: '金枪鱼罐头', de: 'Thunfisch', es: 'Latas Atún' },
  claimLoot: { en: 'Claim Loot', ja: '報酬を受け取る', ko: '전리품 받기', zh: '领取战利品', de: 'Beute abholen', es: 'Reclamar Botín' },
  checkBackMin: { en: 'Check back in 1 min', ja: '1分後にまた確認', ko: '1분 뒤 다시 확인', zh: '1分钟后再来领取', de: 'In 1 Min. wieder prüfen', es: 'Vuelve en 1 min' },
  doubleClaim: { en: '2× Claim (+{g} / +{t})', ja: '2倍で受取 (+{g} / +{t})', ko: '2배 받기 (+{g} / +{t})', zh: '双倍领取 (+{g} / +{t})', de: '2× Abholen (+{g} / +{t})', es: '2× Reclamar (+{g} / +{t})' },
  freeTunaTitle: { en: 'Free Tuna Drop', ja: '無料ツナ缶ドロップ', ko: '무료 참치캔 보급', zh: '免费金枪鱼补给', de: 'Gratis Thunfisch', es: 'Atún Gratis' },
  freeTunaDesc: { en: 'Short ad for +15 Tuna Cans', ja: '短い動画でツナ缶+15', ko: '짧은 광고 시청 후 +15 참치캔', zh: '观看短视频领+15罐头', de: 'Kurze Werbung für +15 Dosen', es: 'Anuncio corto por +15 Atún' },
  frenzyShopTitle: { en: '2× Fish Bones (2m)', ja: '魚の骨 2倍 (2分間)', ko: '생선뼈 2배 (2분)', zh: '双倍鱼骨 (2分钟)', de: '2× Fischgräten (2m)', es: '2× Espinas (2m)' },
  frenzyShopDesc: { en: 'Double in-run Fish Bones', ja: '戦闘中の魚の骨獲得が2倍', ko: '전투 중 생선뼈 획득 2배', zh: '局内鱼骨掉落翻倍', de: 'Doppelte Gräten im Lauf', es: 'Doble de Espinas en partida' },
  boost: { en: 'Boost', ja: '発動', ko: '부스트', zh: '加速', de: 'Boost', es: 'Impulso' },
  packs: { en: 'Packs', ja: 'パック', ko: '패키지', zh: '超值礼包', de: 'Pakete', es: 'Paquetes' },
  mobilePacks: { en: 'Mobile Packs', ja: 'モバイル限定パック', ko: '모바일 패키지', zh: '移动端礼包', de: 'Mobile Pakete', es: 'Paquetes Móviles' },
  owned: { en: 'Owned', ja: '購入済', ko: '보유 중', zh: '已拥有', de: 'Besitzt', es: 'Tuyo' },
  restorePurchases: { en: 'Restore Purchases', ja: '購入を復元', ko: '구매 복원', zh: '恢复购买', de: 'Käufe wiederherstellen', es: 'Restaurar Compras' },
  privacyPolicy: { en: 'Privacy Policy', ja: 'プライバシーポリシー', ko: '개인정보처리방침', zh: '隐私政策', de: 'Datenschutz', es: 'Política de Privacidad' },
  purchasesRestored: { en: 'Purchases restored', ja: '購入を復元しました', ko: '구매가 복원되었습니다', zh: '已恢复购买', de: 'Käufe wiederhergestellt', es: 'Compras restauradas' },
  noPurchasesFound: { en: 'No purchases found', ja: '復元可能な購入がありません', ko: '복원할 구매 내역이 없습니다', zh: '未找到可恢复的购买', de: 'Keine Käufe gefunden', es: 'No se encontraron compras' },
  alreadyOwned: { en: 'Already owned', ja: 'すでに所持しています', ko: '이미 보유 중입니다', zh: '已拥有此礼包', de: 'Bereits im Besitz', es: 'Ya lo posees' },
  purchaseFailed: { en: 'Purchase failed', ja: '購入に失敗しました', ko: '결제에 실패했습니다', zh: '购买失败', de: 'Kauf fehlgeschlagen', es: 'Compra fallida' },
  adNotReady: { en: 'Ad not ready yet', ja: '広告の準備中です', ko: '광고가 아직 준비되지 않았습니다', zh: '广告尚未准备好', de: 'Werbung noch nicht bereit', es: 'Anuncio aún no disponible' },
  pauseTitle: { en: 'PAUSE', ja: '一時停止', ko: '일시정지', zh: '暂停', de: 'PAUSE', es: 'PAUSA' },
  newBest: { en: 'NEW BEST!', ja: '新記録達成！', ko: '신기록!', zh: '新纪录！', de: 'NEUER REKORD!', es: '¡NUEVO RÉCORD!' },
  overrun: { en: 'OVERRUN!', ja: '防衛失敗！', ko: '함락!', zh: '防线失守！', de: 'ÜBERRANNT!', es: '¡DERROTA!' },
  laserShort: { en: 'LASER! ({s}s)', ja: 'レーザー！({s}秒)', ko: '레이저! ({s}초)', zh: '激光追踪！({s}秒)', de: 'LASER! ({s}s)', es: '¡LÁSER! ({s}s)' },
  laserBanner: { en: 'LASER CHASE! Drag finger! ({s}s)', ja: 'レーザー追撃！指で誘導！({s}秒)', ko: '레이저 추격! 손가락으로 유도! ({s}초)', zh: '激光追逐！拖动指引猫咪！({s}秒)', de: 'LASER-JAGD! Finger ziehen! ({s}s)', es: '¡LÁSER! ¡Arrastra el dedo! ({s}s)' },
  dailyChip: { en: 'DAILY: {name}', ja: 'デイリー: {name}', ko: '일일: {name}', zh: '每日: {name}', de: 'TAG: {name}', es: 'DIARIO: {name}' },
  toastClaimed: { en: 'Claimed +{t} Tuna & +{g} Tags!', ja: 'ツナ缶+{t}・タグ+{g}を獲得！', ko: '참치캔 +{t}, 군번줄 +{g} 획득!', zh: '获得 +{t} 罐头与 +{g} 狗牌！', de: '+{t} Thunfisch & +{g} Marken!', es: '¡+{t} Atún y +{g} Chapas!' },
  toastBountyDone: { en: 'Bounty Complete! Claim in Hub!', ja: 'ミッション達成！拠点で受け取ろう！', ko: '의뢰 완료! 기지에서 보상 받기!', zh: '悬赏完成！回营地领取奖励！', de: 'Auftrag fertig! Im Lager abholen!', es: '¡Misión lista! ¡Reclama en base!' },
  toastLaserChase: { en: 'Laser Chase! Drag finger to sic cats!', ja: 'レーザー発動！指でネコを誘導！', ko: '레이저 추격! 손가락으로 지휘!', zh: '激光追逐！拖动指引猫咪出击！', de: 'Laser-Jagd! Ziehe zum Steuern!', es: '¡Láser! ¡Guía a tus gatos!' },
  toastNewDog: { en: 'New Dog: {name}! +5 Tuna in Bestiary!', ja: '新イヌ発見: {name}！図鑑で+5ツナ缶！', ko: '새 강아지: {name}! 도감 보상 +5!', zh: '发现新敌人: {name}！图鉴领+5罐头！', de: 'Neu: {name}! +5 Thunfisch im Bestiarium!', es: '¡Nuevo: {name}! ¡+5 Atún en Guía!' },
  toastTreasureDog: { en: 'TREASURE HUSKY! Catch it for Tuna!', ja: 'お宝ハスキー出現！倒してツナ缶ゲット！', ko: '보물 허스키 출현! 잡아서 참치캔 획득!', zh: '宝藏哈士奇出现！击杀赢金枪鱼！', de: 'SCHATZ-HUSKY! Fang ihn für Thunfisch!', es: '¡HUSKY TESORO! ¡Atrápalo por Atún!' },
  toastDailyGoal: { en: 'Daily Siege Goal Reached! Claim in Hub!', ja: 'デイリー目標達成！拠点で宝箱を受取！', ko: '일일 공성 목표 달성! 기지에서 수령!', zh: '每日守城达标！回营地领宝箱！', de: 'Tagesziel erreicht! Truhe abholen!', es: '¡Meta Diaria lograda! ¡Reclama en base!' },
  toastUnlockTier: { en: 'UNLOCKED TIER {t}: {name}!', ja: 'エリア{t}「{name}」を解放！', ko: '티어 {t} {name} 해금!', zh: '解锁区域 {t}：{name}！', de: 'STUFE {t} FREIGESCHALTET: {name}!', es: '¡DESBLOQUEADO T{t}: {name}!' },
  toastMilestoneReady: { en: 'Wave {w} Milestone Ready! Claim in Hub!', ja: 'W{w}達成報酬が受取可能！', ko: '웨이브 {w} 업적 달성! 기지에서 수령!', zh: '第{w}波里程碑就绪！回营地领取！', de: 'Welle-{w}-Meilenstein bereit!', es: '¡Hito Oleada {w} listo!' },
  toastUnlockCmd: { en: 'Unlocked Commander {name}!', ja: '司令官 {name} を解放！', ko: '사령관 {name} 해금!', zh: '解锁指挥官 {name}！', de: 'Kommandant {name} freigeschaltet!', es: '¡Comandante {name} desbloqueado!' },
  toastFrenzyActive: { en: '2× Fish Bones active!', ja: '魚の骨2倍ブースト発動！', ko: '생선뼈 2배 부스트 발동!', zh: '双倍鱼骨已开启！', de: '2× Fischgräten aktiv!', es: '¡2× Espinas activo!' },
  toastFreeTuna: { en: '+15 Tuna Cans!', ja: 'ツナ缶 +15 獲得！', ko: '참치캔 +15 획득!', zh: '获得 +15 金枪鱼罐头！', de: '+15 Thunfischdosen!', es: '¡+15 Latas de Atún!' },
  toastBestiaryClaim: { en: '+{n} Tuna for discovering {name}!', ja: '{name} 発見報酬 ツナ缶+{n}！', ko: '{name} 발견 보상 참치캔 +{n}!', zh: '发现 {name} 奖励 +{n} 罐头！', de: '+{n} Thunfisch für {name}!', es: '¡+{n} Atún por descubrir a {name}!' },
  language: { en: 'Language', ja: '言語', ko: '언어', zh: '语言', de: 'Sprache', es: 'Idioma' },
  adPrivacy: { en: 'Ad Privacy', ja: '広告プライバシー', ko: '광고 개인정보', zh: '广告隐私', de: 'Werbe-Datenschutz', es: 'Privacidad de anuncios' },
  rallyHint: { en: 'TAP TO RALLY CATS!', ja: 'タップでネコを出撃！', ko: '탭하여 고양이 집결!', zh: '点击战场集结猫咪！', de: 'TIPPE ZUM SAMMELN!', es: '¡TOCA PARA REUNIR GATOS!' },
  settingsTitle: { en: 'SETTINGS', ja: '設定', ko: '설정', zh: '设置', de: 'EINSTELLUNGEN', es: 'AJUSTES' },
  dailyAdCapReached: { en: 'Daily limit reached (0/3)', ja: '本日の上限です (0/3)', ko: '일일 한도 도달 (0/3)', zh: '今日已达上限 (0/3)', de: 'Tageslimit erreicht (0/3)', es: 'Límite diario (0/3)' },
  freeTunaLeft: { en: 'Short ad for +15 Tuna ({n}/3 today)', ja: '動画でツナ缶+15（残り{n}/3）', ko: '광고 시청 +15 참치캔 ({n}/3)', zh: '看广告领+15罐头（今日{n}/3）', de: 'Werbung für +15 Dosen ({n}/3)', es: 'Anuncio por +15 Atún ({n}/3)' },
  starterCrownBadge: { en: '👑 +10% Loot', ja: '👑 報酬+10%', ko: '👑 전리품 +10%', zh: '👑 掉落+10%', de: '👑 +10% Beute', es: '👑 +10% Botín' },
  pendingPurchase: { en: 'Purchase pending approval', ja: '購入の承認待ちです', ko: '결제 승인 대기 중', zh: '购买待确认', de: 'Kauf ausstehend', es: 'Compra pendiente' },
  lblUpgrades: { en: 'Upgrades', ja: '強化', ko: '강화', zh: '升级', de: 'Upgrades', es: 'Mejoras' },
  lblSquad: { en: 'Squad', ja: '部隊', ko: '부대', zh: '猫队', de: 'Trupp', es: 'Equipo' },
  lblQuests: { en: 'Quests', ja: '任務', ko: '퀘스트', zh: '任务', de: 'Quests', es: 'Misión' },
  lblShop: { en: 'Shop', ja: '商店', ko: '상점', zh: '商店', de: 'Shop', es: 'Tienda' },
  lblSkillCatnip: { en: 'Frenzy', ja: '連射', ko: '광란', zh: '狂热', de: 'Rausch', es: 'Frenesí' },
  lblSkillBarrage: { en: 'Barrage', ja: '斉射', ko: '일제', zh: '弹幕', de: 'Salve', es: 'Ráfaga' },
  lblSkillRoar: { en: 'Roar', ja: '咆哮', ko: '포효', zh: '怒吼', de: 'Brüllen', es: 'Rugido' },
  lblUpgDmg: { en: 'ATK', ja: '攻撃', ko: '공격', zh: '攻击', de: 'ANG', es: 'ATQ' },
  lblUpgHp: { en: 'HP', ja: 'HP', ko: '체력', zh: '生命', de: 'LP', es: 'PS' },
  lblUpgSpd: { en: 'Rate', ja: '連射', ko: '연사', zh: '攻速', de: 'Tempo', es: 'Ritmo' },
  lblUpgRng: { en: 'Range', ja: '射程', ko: '사거리', zh: '射程', de: 'Weite', es: 'Rango' },
  lblUpgPaw: { en: 'Speed', ja: '俊足', ko: '이속', zh: '移速', de: 'Flitz', es: 'Veloz' },
  lblUpgNap: { en: 'Revive', ja: '復活', ko: '부활', zh: '复苏', de: 'Schlaf', es: 'Revive' },
} as const satisfies Record<string, Loc6>;

export type UiStringKey = keyof typeof UI_STRINGS;

export function t(key: UiStringKey, vars?: Record<string, string | number>): string {
  const entry = UI_STRINGS[key];
  let out: string = entry[activeLang] || entry.en;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return out;
}

const TIER_NAMES: Record<WorldTierId, Loc6> = {
  1: { en: 'Meowdowlands', ja: 'ニャンコ草原', ko: '야옹 초원', zh: '喵喵草甸', de: 'Miau-Wiesen', es: 'Pradera Miauu' },
  2: { en: 'Sunbeam Dunes', ja: '陽だまり砂漠', ko: '햇살 사막', zh: '暖阳沙丘', de: 'Sonnendünen', es: 'Dunas del Sol' },
  3: { en: 'Frostpeak Glade', ja: '氷峰の雪原', ko: '서리봉 설원', zh: '霜峰雪原', de: 'Frostgipfel', es: 'Cumbre Helada' },
  4: { en: 'Barkwood Citadel', ja: 'ワンワン要塞', ko: '멍멍 성채', zh: '黑曜犬堡', de: 'Bell-Zitadelle', es: 'Ciudadela Canina' },
};

export function locTierName(id: WorldTierId): string {
  return TIER_NAMES[id][activeLang] || TIER_NAMES[id].en;
}

const RARITY_NAMES: Record<Rarity, Loc6> = {
  common: { en: 'Common', ja: 'コモン', ko: '일반', zh: '普通', de: 'Gewöhnlich', es: 'Común' },
  rare: { en: 'Rare', ja: 'レア', ko: '희귀', zh: '稀有', de: 'Selten', es: 'Raro' },
  epic: { en: 'Epic', ja: 'エピック', ko: '영웅', zh: '史诗', de: 'Episch', es: 'Épico' },
  legendary: { en: 'Legendary', ja: 'レジェンド', ko: '전설', zh: '传说', de: 'Legendär', es: 'Legendario' },
  mythic: { en: 'Mythic', ja: 'ミシック', ko: '신화', zh: '神话', de: 'Mythisch', es: 'Mítico' },
  glorious: { en: 'Glorious', ja: 'グロリアス', ko: '초월', zh: '荣耀', de: 'Glorreich', es: 'Glorioso' },
};

export function locRarity(r: Rarity): string {
  return RARITY_NAMES[r][activeLang] || RARITY_NAMES[r].en;
}

const SYNERGY_TAG_LABELS: Record<SynergyTag, Loc6> = {
  ranged: { en: 'Ranged', ja: '遠距離', ko: '원거리', zh: '远程', de: 'Fernkampf', es: 'Distancia' },
  swift: { en: 'Swift', ja: '俊足', ko: '신속', zh: '迅捷', de: 'Flink', es: 'Veloz' },
  tank: { en: 'Tank', ja: '重装', ko: '탱커', zh: '重装', de: 'Tank', es: 'Tanque' },
};

const SYNERGY_NAMES: Record<SynergyTag, Loc6> = {
  ranged: { en: 'Yarn Artillery', ja: '毛糸砲兵団', ko: '털실 포병대', zh: '毛线炮兵', de: 'Woll-Artillerie', es: 'Artillería Ovillo' },
  swift: { en: 'Zoomie Pack', ja: '爆走ズーミー団', ko: '질주 특공대', zh: '疾风猫团', de: 'Flitz-Rudel', es: 'Manada Veloz' },
  tank: { en: 'Fur Wall', ja: 'もふもふ鉄壁', ko: '복슬 방벽', zh: '毛绒铁壁', de: 'Fell-Mauer', es: 'Muro Peludo' },
};

export function locSynergyTag(tag: SynergyTag): string {
  return SYNERGY_TAG_LABELS[tag][activeLang] || SYNERGY_TAG_LABELS[tag].en;
}

export function locSynergyName(tag: SynergyTag): string {
  return SYNERGY_NAMES[tag][activeLang] || SYNERGY_NAMES[tag].en;
}

const UPGRADE_LOC: Record<UpgradeKey, Record<LangCode, { label: string; desc: string }>> = {
  damage: {
    en: { label: 'Keep Damage', desc: '+3 Commander ATK' },
    ja: { label: '砦の攻撃力', desc: '司令官攻撃 +3' },
    ko: { label: '성채 공격력', desc: '사령관 공격 +3' },
    zh: { label: '城堡火力', desc: '指挥官攻击 +3' },
    de: { label: 'Burg-Schaden', desc: '+3 Kommandant-ANG' },
    es: { label: 'Daño Bastión', desc: '+3 ATQ Comandante' },
  },
  health: {
    en: { label: 'Keep Health', desc: '+10 Keep HP & Heal' },
    ja: { label: '砦の最大HP', desc: '砦HP+10 & 回復' },
    ko: { label: '성채 체력', desc: '성채 HP +10 & 회복' },
    zh: { label: '城堡生命', desc: '城堡血量+10并回复' },
    de: { label: 'Burg-Leben', desc: '+10 Burg-LP & Heilung' },
    es: { label: 'Salud Bastión', desc: '+10 PS y curación' },
  },
  attackSpeed: {
    en: { label: 'Fire Rate', desc: '+9% Attack Speed' },
    ja: { label: '連射速度', desc: '攻撃速度 +9%' },
    ko: { label: '연사 속도', desc: '공격 속도 +9%' },
    zh: { label: '攻击速度', desc: '射击速度 +9%' },
    de: { label: 'Feuerrate', desc: '+9% Angriffstempo' },
    es: { label: 'Cadencia', desc: '+9% Vel. de ataque' },
  },
  attackRange: {
    en: { label: 'Watch Range', desc: '+6% Perimeter Ring' },
    ja: { label: '射程距離', desc: '防衛範囲 +6%' },
    ko: { label: '감시 사거리', desc: '방어 범위 +6%' },
    zh: { label: '警戒射程', desc: '警戒范围 +6%' },
    de: { label: 'Reichweite', desc: '+6% Wachradius' },
    es: { label: 'Alcance', desc: '+6% Radio defensa' },
  },
  squadSpeed: {
    en: { label: 'Zoomie Paws', desc: '+8% Squad Move Speed' },
    ja: { label: '韋駄天肉球', desc: '部隊移動速度 +8%' },
    ko: { label: '질주 발바닥', desc: '부대 이동속도 +8%' },
    zh: { label: '疾风猫爪', desc: '猫队移速 +8%' },
    de: { label: 'Flitz-Pfoten', desc: '+8% Trupp-Tempo' },
    es: { label: 'Patas Veloces', desc: '+8% Vel. escuadrón' },
  },
  squadRespawn: {
    en: { label: 'Catnap Recovery', desc: '-8% Cat KO Respawn' },
    ja: { label: 'お昼寝回復', desc: 'ネコ復活時間 -8%' },
    ko: { label: '낮잠 회복', desc: '고양이 부활 -8%' },
    zh: { label: '打盹复苏', desc: '猫咪复活时间 -8%' },
    de: { label: 'Katzen-Schlaf', desc: '-8% Wiederbelebung' },
    es: { label: 'Siesta Felina', desc: '-8% Revivir gatos' },
  },
  bonusFish: {
    en: { label: 'Fish Bone Loot', desc: '+1 Fish Bone / Dog' },
    ja: { label: '魚の骨ボーナス', desc: '撃破時 魚の骨 +1' },
    ko: { label: '생선뼈 약탈', desc: '처치당 생선뼈 +1' },
    zh: { label: '鱼骨丰收', desc: '每击杀额外 +1 鱼骨' },
    de: { label: 'Fischgräten+', desc: '+1 Gräte pro Hund' },
    es: { label: 'Botín Espinas', desc: '+1 Espina por perro' },
  },
  bonusTags: {
    en: { label: 'Dog Tag Bounty', desc: '+15% Dog Tag Drops' },
    ja: { label: 'タグ獲得UP', desc: 'ドッグタグ獲得 +15%' },
    ko: { label: '군번줄 현상금', desc: '군번줄 드롭 +15%' },
    zh: { label: '狗牌赏金', desc: '狗牌掉落 +15%' },
    de: { label: 'Marken-Beute', desc: '+15% Hundemarken' },
    es: { label: 'Bono Chapas', desc: '+15% Chapas caninas' },
  },
  bonusTuna: {
    en: { label: 'Tuna Forager', desc: '+12% Tuna Can Drops' },
    ja: { label: 'ツナ缶探索', desc: 'ツナ缶ドロップ +12%' },
    ko: { label: '참치캔 수집가', desc: '참치캔 드롭 +12%' },
    zh: { label: '金枪鱼寻宝', desc: '金枪鱼罐头掉落 +12%' },
    de: { label: 'Thunfisch-Spür', desc: '+12% Thunfisch-Funde' },
    es: { label: 'Buscador Atún', desc: '+12% Latas de Atún' },
  },
};

export function locUpgrade(key: UpgradeKey): { label: string; desc: string } {
  return UPGRADE_LOC[key][activeLang] || UPGRADE_LOC[key].en;
}

const COMMANDER_LOC: Record<CommanderId, Record<LangCode, { name: string; title: string; desc: string }>> = {
  smoky: {
    en: { name: 'Smoky', title: 'Bow Captain', desc: 'Rapid accurate bow shots.' },
    ja: { name: 'スモーキー', title: 'ボウガン隊長', desc: '正確で素早い連続射撃。' },
    ko: { name: '스모키', title: '석궁 대장', desc: '빠르고 정확한 연사 공격.' },
    zh: { name: '烟灰队长', title: '连弩队长', desc: '精准快速的连发弩箭。' },
    de: { name: 'Smoky', title: 'Bogen-Käptn', desc: 'Schnelle, präzise Pfeilschüsse.' },
    es: { name: 'Smoky', title: 'Capitán Arco', desc: 'Disparos rápidos y precisos.' },
  },
  frostwhisker: {
    en: { name: 'Frostwhisker', title: 'Frost Mage', desc: 'Chilling frost bolts slow dogs.' },
    ja: { name: 'フロストウィスカー', title: '氷の魔導士', desc: '敵を鈍足にする氷結弾。' },
    ko: { name: '프로스트위스커', title: '서리 마법사', desc: '적의 이동을 늦추는 얼음 마법.' },
    zh: { name: '霜须法师', title: '寒冰法师', desc: '发射减速敌人的寒冰法球。' },
    de: { name: 'Frostbart', title: 'Frostmagier', desc: 'Eisblitze verlangsamen Hunde.' },
    es: { name: 'Bigote Frío', title: 'Mago Helado', desc: 'Rayos gélidos que frenan perros.' },
  },
  boomer: {
    en: { name: 'Capt. Boomer', title: 'Mortar Cat', desc: 'Explosive Yarn Bombs with big AoE splash.' },
    ja: { name: 'ブーマー船長', title: '迫撃砲ネコ', desc: '広範囲に爆発する毛糸爆弾。' },
    ko: { name: '캡틴 부머', title: '박격포 냥이', desc: '광역 폭발 털실 폭탄 발사.' },
    zh: { name: '轰鸣船长', title: '迫击炮猫', desc: '发射大范围爆炸毛线炸弹。' },
    de: { name: 'Käptn Bumm', title: 'Mörser-Katze', desc: 'Explosive Wollbomben mit Flächenschaden.' },
    es: { name: 'Cap. Boomer', title: 'Gato Mortero', desc: 'Bombas de ovillo con gran explosión.' },
  },
};

export function locCommander(id: CommanderId): { name: string; title: string; desc: string } {
  return COMMANDER_LOC[id][activeLang] || COMMANDER_LOC[id].en;
}

const CAT_TRAIT_LOC: Record<string, Record<LangCode, { desc: string; aura: string }>> = {
  zapper: {
    en: { desc: 'Ultra-fast sprint & snappy claw swipes', aura: 'Squad Speed' },
    ja: { desc: '超高速ダッシュ＆素早い爪撃', aura: '部隊移動速度' },
    ko: { desc: '초고속 질주와 날렵한 발톱 연타', aura: '부대 이동속도' },
    zh: { desc: '超快冲刺与迅捷猫爪连击', aura: '猫队移动速度' },
    de: { desc: 'Ultraschneller Sprint & flinke Klauen', aura: 'Trupp-Tempo' },
    es: { desc: 'Carrera veloz y zarpazos rápidos', aura: 'Vel. Escuadrón' },
  },
  marmalade: {
    en: { desc: 'Lobs snappy orange yarnballs from afar', aura: 'Keep Damage' },
    ja: { desc: '遠距離からオレンジ毛糸玉を連投', aura: '砦攻撃力' },
    ko: { desc: '원거리에서 주황 털실 뭉치 투척', aura: '성채 공격력' },
    zh: { desc: '远程投掷活力橙色毛线球', aura: '城堡伤害' },
    de: { desc: 'Wirft orange Wollknäuel aus der Ferne', aura: 'Burg-Schaden' },
    es: { desc: 'Lanza ovillos naranjas a distancia', aura: 'Daño Bastión' },
  },
  skye: {
    en: { desc: 'Extended blade reach & sturdy chainmail', aura: 'Keep HP' },
    ja: { desc: '長い剣のリーチ＆頑丈な鎖帷子', aura: '砦最大HP' },
    ko: { desc: '긴 대검 사거리와 튼튼한 사슬갑옷', aura: '성채 체력' },
    zh: { desc: '长距离重剑与坚固锁子甲', aura: '城堡生命' },
    de: { desc: 'Lange Klingenreichweite & Kettenhemd', aura: 'Burg-LP' },
    es: { desc: 'Espada larga y resistente cota de malla', aura: 'Salud Bastión' },
  },
  snowclaw: {
    en: { desc: 'Blazing twin-claw flurry shreds swarms', aura: 'Squad Atk Spd' },
    ja: { desc: '双剣の高速連撃で群れを切り裂く', aura: '部隊攻撃速度' },
    ko: { desc: '눈보라 쌍검 연타로 무리 분쇄', aura: '부대 공격속도' },
    zh: { desc: '冰霜双刃疾风连斩撕裂敌群', aura: '猫队攻速' },
    de: { desc: 'Rasante Doppelklingen zerfetzen Schwärme', aura: 'Trupp-Tempo' },
    es: { desc: 'Ráfaga de garras gemelas contra hordas', aura: 'Vel. Ataque' },
  },
  pinky: {
    en: { desc: 'Crushing heavy blows against tough hounds', aura: 'Squad Damage' },
    ja: { desc: '硬い敵も粉砕する重量ハンマー', aura: '部隊攻撃力' },
    ko: { desc: '단단한 적을 부수는 묵직한 망치', aura: '부대 공격력' },
    zh: { desc: '沉重巨锤重击高护甲汪星人', aura: '猫队伤害' },
    de: { desc: 'Wuchtige Hammerschläge gegen zähe Hunde', aura: 'Trupp-Schaden' },
    es: { desc: 'Golpes pesados contra perros blindados', aura: 'Daño Escuadrón' },
  },
  choco: {
    en: { desc: 'Sniper shots with super-long reach', aura: 'Keep Range' },
    ja: { desc: '超長射程で狙い撃つスナイパー', aura: '砦射程' },
    ko: { desc: '초장거리 정밀 저격 사격', aura: '성채 사거리' },
    zh: { desc: '超远距离精准狙击火力', aura: '城堡射程' },
    de: { desc: 'Scharfschütze mit enormer Reichweite', aura: 'Burg-Reichweite' },
    es: { desc: 'Disparos francotirador de largo alcance', aura: 'Alcance Bastión' },
  },
  azure: {
    en: { desc: 'Sturdy vanguard that absorbs boss hits', aura: 'Squad HP' },
    ja: { desc: 'ボスの強打も受け止める鉄壁の前衛', aura: '部隊最大HP' },
    ko: { desc: '보스 공격도 버텨내는 든든한 선봉장', aura: '부대 체력' },
    zh: { desc: '硬扛首领猛击的坚实前排肉盾', aura: '猫队生命' },
    de: { desc: 'Robuste Vorhut gegen Boss-Treffer', aura: 'Trupp-LP' },
    es: { desc: 'Vanguardia firme que resiste jefes', aura: 'PS Escuadrón' },
  },
  inky: {
    en: { desc: 'High critical chance & lethal shadow strikes', aura: 'Crit Chance' },
    ja: { desc: '高会心率の必殺シャドウ斬撃', aura: '会心率' },
    ko: { desc: '높은 치명타율의 치명적 그림자 일격', aura: '치명타율' },
    zh: { desc: '超高暴击率的暗影致命突袭', aura: '暴击率' },
    de: { desc: 'Hohe Krit-Chance & tödliche Schattenhiebe', aura: 'Krit-Chance' },
    es: { desc: 'Alto crítico y ataques sombríos letales', aura: 'Prob. Crítico' },
  },
  ichigo: {
    en: { desc: 'Explosive berry bursts damage nearby dogs', aura: 'Skill Power' },
    ja: { desc: '周囲の犬を巻き込む爆発ベリー弾', aura: 'スキル威力' },
    ko: { desc: '주변 적을 날리는 폭발 딸기탄', aura: '스킬 위력' },
    zh: { desc: '范围爆炸草莓炮弹轰击敌群', aura: '技能威力' },
    de: { desc: 'Explosive Beeren treffen nahe Hunde', aura: 'Skill-Kraft' },
    es: { desc: 'Bayas explosivas que dañan en área', aura: 'Poder Habilidad' },
  },
  tangy: {
    en: { desc: 'Blazing melee cleave hits multiple hounds', aura: 'Tag Drops' },
    ja: { desc: '複数の犬を薙ぎ払う灼熱の範囲斬撃', aura: 'タグ獲得量' },
    ko: { desc: '여러 적을 베어내는 불꽃 광역 베기', aura: '군번줄 획득' },
    zh: { desc: '炽热横扫同时劈斩多名敌人', aura: '狗牌掉落' },
    de: { desc: 'Feuriger Rundumschlag trifft mehrere Hunde', aura: 'Marken-Beute' },
    es: { desc: 'Tajo ardiente que golpea varios perros', aura: 'Botín Chapas' },
  },
  latte: {
    en: { desc: 'Royal titan blade with massive cleave & aura', aura: 'Tuna Drops' },
    ja: { desc: '圧倒的な範囲斬撃を放つ王家の巨剣', aura: 'ツナ缶獲得量' },
    ko: { desc: '압도적인 광역 베기의 왕실 거대검', aura: '참치캔 획득' },
    zh: { desc: '皇家圣剑释放毁天灭地的范围斩击', aura: '金枪鱼掉落' },
    de: { desc: 'Königliche Riesenklinge mit Mega-Spalt', aura: 'Thunfisch-Beute' },
    es: { desc: 'Espada real gigante de gran barrido', aura: 'Botín Atún' },
  },
};

export function locCatTrait(id: string, fallbackDesc: string, fallbackAura: string): { desc: string; aura: string } {
  const rec = CAT_TRAIT_LOC[id];
  if (!rec) return { desc: fallbackDesc, aura: fallbackAura.replace('Global ', '') };
  return rec[activeLang] || rec.en;
}

const RELIC_LOC: Record<RelicId, Record<LangCode, { name: string; stat: string; short: string }>> = {
  twin_quiver: {
    en: { name: 'Twin Volley', stat: '+1 SHOT', short: 'Extra shot per volley' },
    ja: { name: 'ツイン連射', stat: '弾数 +1', short: '司令官の射撃+1発' },
    ko: { name: '쌍발 사격', stat: '발사 +1', short: '사령관 투사체 +1' },
    zh: { name: '双发齐射', stat: '弹矢 +1', short: '每次射击额外+1箭' },
    de: { name: 'Doppelsalve', stat: '+1 SCHUSS', short: 'Extra-Schuss pro Salve' },
    es: { name: 'Doble Ráfaga', stat: '+1 TIRO', short: 'Disparo extra por salva' },
  },
  ricochet_yarn: {
    en: { name: 'Ricochet Yarn', stat: 'BOUNCE +1', short: 'Shots ricochet to dogs' },
    ja: { name: '跳弾毛糸玉', stat: '跳弾 +1', short: '弾が近くの犬に跳ねる' },
    ko: { name: '도탄 털실', stat: '튕김 +1', short: '투사체가 주변 적에 도탄' },
    zh: { name: '弹射毛线', stat: '弹射 +1', short: '所有弹矢弹射邻近敌人' },
    de: { name: 'Abprall-Garn', stat: 'PRALL +1', short: 'Schüsse prallen weiter' },
    es: { name: 'Ovillo Rebote', stat: 'REBOTE +1', short: 'Tiros rebotan a perros' },
  },
  static_collar: {
    en: { name: 'Static Collar', stat: '3× ZAP', short: 'Chain zap every 3rd hit' },
    ja: { name: '雷撃の首輪', stat: '3連雷撃', short: '3発ごとに連鎖電撃' },
    ko: { name: '번개 목걸이', stat: '3연 번개', short: '3타마다 연쇄 번개' },
    zh: { name: '静电项圈', stat: '3连闪电', short: '每3次命中触发连锁闪电' },
    de: { name: 'Blitz-Halsband', stat: '3× BLITZ', short: 'Kettenblitz alle 3 Hits' },
    es: { name: 'Collar Rayo', stat: '3× RAYO', short: 'Rayo cadena cada 3 tiros' },
  },
  vampiric_purr: {
    en: { name: 'Vampiric Purr', stat: '+5% HEAL', short: 'Heal Keep every 6 kills' },
    ja: { name: '癒しのゴロゴロ', stat: 'HP +5%', short: '6撃破ごとに砦を回復' },
    ko: { name: '흡혈 그르렁', stat: '회복 +5%', short: '6처치마다 성채 회복' },
    zh: { name: '吸血呼噜', stat: '回血 +5%', short: '每6次击杀回复城堡血量' },
    de: { name: 'Heil-Schnurren', stat: '+5% HEIL', short: 'Heilt Burg alle 6 Kills' },
    es: { name: 'Ronroneo Vital', stat: '+5% CURA', short: 'Cura Bastión cada 6 KO' },
  },
  golden_fishbowl: {
    en: { name: 'Golden Fishbowl', stat: '+35% LOOT', short: 'More Fish & Dog Tags' },
    ja: { name: '黄金の金魚鉢', stat: '報酬 +35%', short: '魚の骨とタグが増加' },
    ko: { name: '황금 어항', stat: '전리품 +35%', short: '생선뼈·군번줄 증가' },
    zh: { name: '黄金鱼缸', stat: '掉落 +35%', short: '鱼骨与狗牌掉落增加' },
    de: { name: 'Gold-Fischglas', stat: '+35% BEUTE', short: 'Mehr Gräten & Marken' },
    es: { name: 'Pecera Dorada', stat: '+35% BOTÍN', short: 'Más Espinas y Chapas' },
  },
  catnip_overdose: {
    en: { name: 'Catnip Overdose', stat: '-22% CD', short: 'Faster skill recharge' },
    ja: { name: 'マタタビ過多', stat: 'CD -22%', short: '全スキルの回復加速' },
    ko: { name: '캣닢 과다복용', stat: '쿨감 -22%', short: '모든 스킬 쿨타임 단축' },
    zh: { name: '超量猫薄荷', stat: '冷却 -22%', short: '所有技能更快冷却' },
    de: { name: 'Katzenminze+', stat: '-22% CD', short: 'Skills schneller bereit' },
    es: { name: 'Hierba Extra', stat: '-22% CD', short: 'Habilidades más rápidas' },
  },
  iron_bastion: {
    en: { name: 'Thorny Bastion', stat: 'THORNS', short: '-22% dmg & thorns' },
    ja: { name: '茨の砦壁', stat: '反射トゲ', short: '被ダメ-22%＆反撃' },
    ko: { name: '가시 요새', stat: '가시 반사', short: '피해 -22% 및 반사' },
    zh: { name: '荆棘堡垒', stat: '反伤荆棘', short: '减伤22%并反弹伤害' },
    de: { name: 'Dornen-Burg', stat: 'DORNEN', short: '-22% Schaden & Dornen' },
    es: { name: 'Bastión Espina', stat: 'ESPINAS', short: '-22% daño y espinas' },
  },
  pack_alpha: {
    en: { name: 'Pack Alpha', stat: '+30% CATS', short: 'Squad DMG & +25% HP' },
    ja: { name: '群れのリーダー', stat: '部隊 +30%', short: 'ネコ攻撃+30%＆HP+25%' },
    ko: { name: '무리의 우두머리', stat: '부대 +30%', short: '고양이 공+30% 체+25%' },
    zh: { name: '猫群领袖', stat: '猫队 +30%', short: '猫咪攻击+30%血量+25%' },
    de: { name: 'Rudelführer', stat: '+30% TRUPP', short: 'Katzen +30% ANG & +25% LP' },
    es: { name: 'Líder Manada', stat: '+30% GATOS', short: 'Gatos +30% ATQ y +25% PS' },
  },
  bouncing_bell: {
    en: { name: 'Rally Shockbell', stat: 'FLAG +35%', short: 'Rally blasts & buffs' },
    ja: { name: '衝撃の鈴旗', stat: '旗バフ+35%', short: '旗で吹き飛ばし＆強化' },
    ko: { name: '충격 방울 깃발', stat: '깃발 +35%', short: '집결 시 충격파와 강화' },
    zh: { name: '震荡铃旗', stat: '旗帜 +35%', short: '插旗击退并强化猫咪' },
    de: { name: 'Schock-Glocke', stat: 'FLAGGE +35%', short: 'Flagge stößt & stärkt' },
    es: { name: 'Campana Bandera', stat: 'BAND. +35%', short: 'Bandera empuja y bufa' },
  },
  yarn_saws: {
    en: { name: 'Orbiting Yarn Saws', stat: '2 SAWS', short: 'Spinning Keep blades' },
    ja: { name: '回転毛糸ノコ', stat: '回転刃 ×2', short: '砦の周囲を刃が回転' },
    ko: { name: '회전 털실 톱날', stat: '톱날 ×2', short: '성채 주위 회전 톱날' },
    zh: { name: '环绕毛线锯', stat: '双锯环绕', short: '旋转锯刃围绕城堡切敌' },
    de: { name: 'Garn-Sägen', stat: '2 SÄGEN', short: 'Kreissägen um die Burg' },
    es: { name: 'Sierras Ovillo', stat: '2 SIERRAS', short: 'Sierras orbitan Bastión' },
  },
  rally_thunder: {
    en: { name: 'Thunder Flag', stat: 'ZAP FLAG', short: 'Rally calls lightning' },
    ja: { name: '落雷フラッグ', stat: '落雷召喚', short: '旗設置で雷撃が落下' },
    ko: { name: '번개 깃발', stat: '낙뢰 호출', short: '깃발 설치 시 번개 타격' },
    zh: { name: '雷霆集结旗', stat: '插旗落雷', short: '插下集结旗召唤落雷' },
    de: { name: 'Donner-Flagge', stat: 'BLITZ-FLAG', short: 'Flagge ruft Blitzschlag' },
    es: { name: 'Bandera Trueno', stat: 'RAYO BAND.', short: 'Bandera invoca rayo' },
  },
  frost_nova: {
    en: { name: 'Frostbite Collar', stat: 'FROST', short: 'Chill blast every 5 kills' },
    ja: { name: '氷結の首輪', stat: '氷結爆発', short: '5撃破ごとに冷気爆発' },
    ko: { name: '서리 목걸이', stat: '서리 폭발', short: '5처치마다 냉기 폭발' },
    zh: { name: '霜冻项圈', stat: '冰霜新星', short: '每5击杀释放冰霜冲击' },
    de: { name: 'Frost-Halsband', stat: 'FROST', short: 'Eiswelle alle 5 Kills' },
    es: { name: 'Collar Escarcha', stat: 'ESCARCHA', short: 'Onda fría cada 5 KO' },
  },
  explosive_yarn: {
    en: { name: 'Pyro Yarn', stat: '35% BOOM', short: 'Dogs explode on KO' },
    ja: { name: '爆裂毛糸', stat: '連鎖爆発', short: '倒した犬が爆発する' },
    ko: { name: '화염 털실', stat: '연쇄 폭발', short: '처치된 적 35% 자폭' },
    zh: { name: '烈焰毛线', stat: '35% 爆裂', short: '敌人阵亡时引发连环爆炸' },
    de: { name: 'Pyro-Garn', stat: '35% BOOM', short: 'Hunde explodieren bei KO' },
    es: { name: 'Ovillo Piro', stat: '35% BOOM', short: 'Perros explotan al caer' },
  },
  mega_cat: {
    en: { name: 'Titan Catnip', stat: '+40% GIANT', short: 'Huge cats & shockwaves' },
    ja: { name: '巨大化マタタビ', stat: '巨大化+40%', short: 'ネコ巨大化＆衝撃波' },
    ko: { name: '거대화 캣닢', stat: '거대화 +40%', short: '고양이 거대화·충격파' },
    zh: { name: '泰坦猫薄荷', stat: '巨猫 +40%', short: '猫咪变大并打出冲击波' },
    de: { name: 'Titan-Minze', stat: '+40% RIESE', short: 'Riesen-Katzen & Schock' },
    es: { name: 'Hierba Titán', stat: '+40% GIGANTE', short: 'Gatos enormes con ondas' },
  },
  laser_drone: {
    en: { name: 'Auto-Laser Turret', stat: 'LASER 7s', short: 'Keep sweeps laser beam' },
    ja: { name: '自動レーザー砲', stat: 'レーザー7秒', short: '7秒ごとに灼熱ビーム' },
    ko: { name: '자동 레이저 포탑', stat: '레이저 7초', short: '7초마다 레이저 빔 발사' },
    zh: { name: '自动激光塔', stat: '激光 7秒', short: '每7秒扫射灼热激光束' },
    de: { name: 'Auto-Laser', stat: 'LASER 7s', short: 'Burg feuert Laserstrahl' },
    es: { name: 'Torreta Láser', stat: 'LÁSER 7s', short: 'Bastión barre con láser' },
  },
  bounty_magnet: {
    en: { name: 'Lucky Cat Bell', stat: '5× LOOT', short: '+40% Fish at 5× combo' },
    ja: { name: '招き猫の鈴', stat: '5連ボーナス', short: '5コンボ以上で報酬+40%' },
    ko: { name: '복고양이 방울', stat: '5콤보 보너스', short: '5콤보 시 보상+40%' },
    zh: { name: '招财猫铃铛', stat: '5连丰收', short: '5连击以上鱼骨+40%' },
    de: { name: 'Glücks-Glocke', stat: '5× BEUTE', short: '+40% Gräten ab 5× Kombo' },
    es: { name: 'Campana Suerte', stat: '5× BOTÍN', short: '+40% Espinas en 5× combo' },
  },
};

export function locRelic(id: RelicId): { name: string; stat: string; short: string } {
  return RELIC_LOC[id][activeLang] || RELIC_LOC[id].en;
}

const SKILL_LOC: Record<SkillId, Record<LangCode, { name: string; desc: string }>> = {
  catnip: {
    en: { name: 'Catnip Frenzy', desc: '6s Zoomies: +75% Atk Spd & +50% Move Spd' },
    ja: { name: 'マタタビ連射', desc: '6秒間 攻撃速度+75%＆移動速度+50%' },
    ko: { name: '캣닢 광란', desc: '6초간 공속 +75%, 이속 +50%' },
    zh: { name: '猫薄荷狂热', desc: '6秒狂飙：攻速+75%、移速+50%' },
    de: { name: 'Katzenminze-Rausch', desc: '6s Zoomies: +75% ANG-Tempo & +50% Lauf' },
    es: { name: 'Frenesí Gatuno', desc: '6s Zoomies: +75% Vel. Ataque y +50% Vel.' },
  },
  barrage: {
    en: { name: 'Yarn Barrage', desc: 'Radial volley of 10 piercing golden furballs' },
    ja: { name: '毛糸玉一斉射撃', desc: '貫通する黄金毛糸玉を全方位に10連射' },
    ko: { name: '털실 일제사격', desc: '관통 황금 털실 10발 전방위 발사' },
    zh: { name: '毛线球齐射', desc: '向四周齐射10颗穿透黄金毛线球' },
    de: { name: 'Woll-Salve', desc: '10 durchbohrende goldene Wollknäuel rundum' },
    es: { name: 'Ráfaga Ovillos', desc: '10 ovillos dorados perforantes en círculo' },
  },
  roar: {
    en: { name: 'Rally Roar', desc: 'Heal 35% HP, revive KO cats & shove dogs back' },
    ja: { name: '回復の咆哮', desc: 'HP35%回復・ネコ即復活＆敵を吹き飛ばし' },
    ko: { name: '집결의 포효', desc: 'HP 35% 회복, 기절 고양이 부활 및 넉백' },
    zh: { name: '集结怒吼', desc: '回复35%血量、复活猫咪并击退敌人' },
    de: { name: 'Sammel-Brüllen', desc: 'Heilt 35% LP, belebt Katzen & stößt Hunde weg' },
    es: { name: 'Rugido Curativo', desc: 'Cura 35% PS, revive gatos y empuja perros' },
  },
};

export function locSkill(id: SkillId): { name: string; desc: string } {
  return SKILL_LOC[id][activeLang] || SKILL_LOC[id].en;
}

const DOG_LOC: Record<DogKind, Record<LangCode, { name: string; blurb: string }>> = {
  grunt: {
    en: { name: 'Bulldog Grunt', blurb: 'Sturdy frontline brawler marching straight for the Keep.' },
    ja: { name: 'ブルドッグ兵', blurb: '砦めがけて真っすぐ進軍する頑丈な前衛犬。' },
    ko: { name: '불독 보병', blurb: '성채를 향해 곧장 진격하는 튼튼한 전위병.' },
    zh: { name: '斗牛犬步兵', blurb: '直扑城堡的结实前排近战汪星人。' },
    de: { name: 'Bulldog-Soldat', blurb: 'Robuster Kämpfer auf direktem Weg zur Burg.' },
    es: { name: 'Bulldog Soldado', blurb: 'Luchador robusto que marcha directo al Bastión.' },
  },
  chihuahua: {
    en: { name: 'Chihuahua Swarm', blurb: 'Tiny yappy raiders that rush in fast packs.' },
    ja: { name: 'チワワ突撃群', blurb: '小さな体で群れをなして素早く突撃！' },
    ko: { name: '치와와 무리', blurb: '작은 체구로 떼 지어 빠르게 돌진합니다.' },
    zh: { name: '吉娃娃蜂群', blurb: '成群结队高速冲锋的小型犬群。' },
    de: { name: 'Chihuahua-Schwarm', blurb: 'Winzige schnelle Angreifer in großen Rudeln.' },
    es: { name: 'Enjambre Chihuahua', blurb: 'Pequeños invasores que atacan en manada.' },
  },
  dasher: {
    en: { name: 'Greyhound Dasher', blurb: 'Lightning-fast flanker darting down the lanes.' },
    ja: { name: '疾走グレーハウンド', blurb: '電光石火のスピードで戦線を駆け抜ける。' },
    ko: { name: '질주 그레이하운드', blurb: '번개 같은 속도로 돌격하는 측면 공격수.' },
    zh: { name: '闪电灵缇', blurb: '如闪电般沿路飞奔的突袭犬。' },
    de: { name: 'Windhund-Flitzer', blurb: 'Blitzschneller Flankierer auf allen Wegen.' },
    es: { name: 'Galgo Relámpago', blurb: 'Flanqueador ultrarrápido por los caminos.' },
  },
  poodle: {
    en: { name: 'Poodle Lobber', blurb: 'Keeps its distance and hurls spinning Dog Bones at your Keep.' },
    ja: { name: 'プードル投擲兵', blurb: '遠距離から回転ボーンを砦に投げつける。' },
    ko: { name: '푸들 투척수', blurb: '거리를 유지하며 회전 뼈다귀를 던집니다.' },
    zh: { name: '贵宾投骨手', blurb: '保持距离向城堡投掷旋转骨头。' },
    de: { name: 'Pudel-Werfer', blurb: 'Hält Abstand und wirft wirbelnde Knochen.' },
    es: { name: 'Caniche Lanzador', blurb: 'Mantiene distancia y lanza huesos giratorios.' },
  },
  raider: {
    en: { name: 'Hound Raider', blurb: 'Armored skirmisher with tough hide and heavy swings.' },
    ja: { name: '重装ハウンド兵', blurb: '硬い鎧と重い一撃を持つ熟練の襲撃兵。' },
    ko: { name: '하운드 약탈자', blurb: '단단한 갑옷과 묵직한 공격을 갖춘 전사.' },
    zh: { name: '重甲猎犬', blurb: '身披厚甲挥舞重斧的精锐强袭手。' },
    de: { name: 'Hund-Plünderer', blurb: 'Gepanzerter Kämpfer mit schweren Hieben.' },
    es: { name: 'Sabueso Asaltante', blurb: 'Guerrero acorazado de golpes potentes.' },
  },
  medic: {
    en: { name: 'St. Bernard Medic', blurb: 'Pulses healing rings to nearby dogs. Focus first!' },
    ja: { name: 'セントバーナード衛生兵', blurb: '周囲の犬を回復する樽持ち。最優先で撃破！' },
    ko: { name: '세인트버나드 의무병', blurb: '주변 아군을 치유합니다. 최우선 처치!' },
    zh: { name: '圣伯纳医疗犬', blurb: '释放治疗光环回复周围敌人，优先集火！' },
    de: { name: 'Bernhardiner-Sanitäter', blurb: 'Heilt nahe Hunde mit Ringen. Zuerst besiegen!' },
    es: { name: 'San Bernardo Médico', blurb: 'Cura a perros cercanos. ¡Elimínalo primero!' },
  },
  drummer: {
    en: { name: 'Pug War-Drummer', blurb: 'Bangs a war drum giving nearby hounds +45% speed!' },
    ja: { name: 'パグ戦鼓兵', blurb: '戦太鼓で周囲の犬の移動速度を+45%強化！' },
    ko: { name: '퍼그 전투북수', blurb: '북을 울려 주변 적 이동속도를 +45% 가속!' },
    zh: { name: '巴哥战鼓手', blurb: '敲响战鼓为周围敌人提供+45%移速！' },
    de: { name: 'Mops-Trommler', blurb: 'Gibt nahen Hunden +45% Lauftempo!' },
    es: { name: 'Carlino Tamborilero', blurb: 'Acelera un +45% a perros cercanos.' },
  },
  shield: {
    en: { name: 'Mastiff Shield', blurb: 'Heavy tower-shield tank that resists knockback.' },
    ja: { name: 'マスティフ重盾兵', blurb: 'ノックバックに強い大盾の重装タンク。' },
    ko: { name: '마스티프 방패병', blurb: '넉백에 저항하는 거대 방패 탱커.' },
    zh: { name: '獒犬巨盾兵', blurb: '抗击退的重型塔盾坦克。' },
    de: { name: 'Mastiff-Schild', blurb: 'Schwerer Turmschild-Tank mit Rückstoß-Resistenz.' },
    es: { name: 'Mastín Escudo', blurb: 'Tanque con gran escudo resistente al empuje.' },
  },
  sapper: {
    en: { name: 'Corgi Sapper', blurb: 'Carries a lit keg! Defeat before the blast ring fills.' },
    ja: { name: 'コーギー爆破兵', blurb: '爆弾樽を運ぶ危険犬！爆発前に急いで撃破！' },
    ko: { name: '코기 폭파병', blurb: '폭탄통 돌격! 붉은 원이 차기 전에 처치!' },
    zh: { name: '柯基爆破手', blurb: '抱着点燃火药桶！在红圈蓄满前消灭！' },
    de: { name: 'Corgi-Sprenger', blurb: 'Trägt ein brennendes Fass! Vor Explosion stoppen!' },
    es: { name: 'Corgi Zapador', blurb: '¡Lleva un barril explosivo! Derrótalo a tiempo.' },
  },
  burrower: {
    en: { name: 'Dachshund Burrower', blurb: 'Tunnels underground and pops up right near the Keep!' },
    ja: { name: 'ダックス穴掘り兵', blurb: '地中を潜って砦のすぐ近くに出現する！' },
    ko: { name: '닥스훈트 땅굴병', blurb: '땅속으로 파고들어 성채 코앞에 나타납니다!' },
    zh: { name: '腊肠掘地犬', blurb: '钻地潜行并直接在城堡脚下冒出！' },
    de: { name: 'Dackel-Buddler', blurb: 'Gräbt Tunnel und taucht direkt an der Burg auf!' },
    es: { name: 'Salchicha Excavador', blurb: 'Cava túneles y surge junto al Bastión.' },
  },
  treasure: {
    en: { name: 'Treasure Husky', blurb: 'Golden pack mule bursting with bonus Tuna Cans!' },
    ja: { name: 'お宝ハスキー', blurb: 'ツナ缶がぎっしり詰まった幸運の黄金ハスキー！' },
    ko: { name: '보물 허스키', blurb: '보너스 참치캔이 가득한 황금 허스키!' },
    zh: { name: '宝藏哈士奇', blurb: '背满金枪鱼罐头的黄金宝藏犬！' },
    de: { name: 'Schatz-Husky', blurb: 'Goldener Beuteträger voller Bonus-Thunfisch!' },
    es: { name: 'Husky Tesoro', blurb: 'Cargado de Latas de Atún de bonificación.' },
  },
  boss_barkus: {
    en: { name: 'Chieftain Barkus', blurb: 'Massive armored warlord leading the canine siege.' },
    ja: { name: '族長バーカス', blurb: 'イヌ軍団を率いる巨大な重装ボス。' },
    ko: { name: '족장 바커스', blurb: '강아지 군단을 이끄는 거대 갑옷 보스.' },
    zh: { name: '巴库斯酋长', blurb: '率领汪星围城大军的巨型重甲首领。' },
    de: { name: 'Häuptling Barkus', blurb: 'Mächtiger gepanzerter Anführer der Belagerung.' },
    es: { name: 'Jefe Barkus', blurb: 'Enorme caudillo acorazado del asedio canino.' },
  },
  boss_poodle: {
    en: { name: 'Duchess Poodle', blurb: 'Royal artillery boss raining bone volleys from afar.' },
    ja: { name: 'プードル公爵夫人', blurb: '遠距離からボーンの雨を降らせる王家ボス。' },
    ko: { name: '푸들 공작부인', blurb: '멀리서 뼈다귀 폭격을 퍼붓는 왕실 보스.' },
    zh: { name: '贵宾公爵夫人', blurb: '远程倾泻漫天骨头弹幕的皇家首领。' },
    de: { name: 'Herzogin Pudel', blurb: 'Königlicher Artillerie-Boss mit Knochenhagel.' },
    es: { name: 'Duquesa Caniche', blurb: 'Jefa real que lanza lluvias de huesos.' },
  },
  boss_rex: {
    en: { name: 'Emperor Rex', blurb: 'Colossal dread sovereign of the Obsidian Citadel.' },
    ja: { name: '皇帝レックス', blurb: '黒曜要塞を統べる圧倒的なイヌ皇帝。' },
    ko: { name: '황제 렉스', blurb: '성채를 지배하는 최강의 강아지 황제.' },
    zh: { name: '雷克斯大帝', blurb: '黑曜犬堡的终极巨无霸霸主。' },
    de: { name: 'Kaiser Rex', blurb: 'Kolossaler Herrscher der Bell-Zitadelle.' },
    es: { name: 'Emperador Rex', blurb: 'Colosal soberano de la Ciudadela Canina.' },
  },
};

export function locDog(kind: DogKind): { name: string; blurb: string } {
  return DOG_LOC[kind][activeLang] || DOG_LOC[kind].en;
}

const MUTATOR_LOC: Record<string, Record<LangCode, { name: string; desc: string }>> = {
  chihuahua_stampede: {
    en: { name: 'Chihuahua Stampede', desc: 'Double Chihuahua swarms from Wave 1 · +60% Loot' },
    ja: { name: 'チワワ大暴走', desc: 'W1からチワワ2倍出現 · 報酬+60%' },
    ko: { name: '치와와 대폭주', desc: '1웨이브부터 치와와 2배 · 전리품 +60%' },
    zh: { name: '吉娃娃狂潮', desc: '第1波起吉娃娃翻倍 · 掉落+60%' },
    de: { name: 'Chihuahua-Ansturm', desc: 'Doppelte Chihuahuas ab W1 · +60% Beute' },
    es: { name: 'Estampida Chihuahua', desc: 'Doble Chihuahuas desde O1 · +60% Botín' },
  },
  turbo_zoomies: {
    en: { name: 'Turbo Zoomies', desc: 'All cats & dogs move +40% faster · +50% Loot' },
    ja: { name: 'ターボ爆走戦', desc: '全ネコ＆イヌ移動速度+40% · 報酬+50%' },
    ko: { name: '터보 질주전', desc: '모든 유닛 이동속도 +40% · 전리품 +50%' },
    zh: { name: '极速狂飙', desc: '全体猫狗移速+40% · 掉落+50%' },
    de: { name: 'Turbo-Zoomies', desc: 'Alle Einheiten +40% schneller · +50% Beute' },
    es: { name: 'Turbo Zoomies', desc: 'Todos +40% más rápidos · +50% Botín' },
  },
  boss_rush: {
    en: { name: 'Boss Rush', desc: 'Canine Bosses arrive every 3 Waves · +80% Loot' },
    ja: { name: 'ボスラッシュ', desc: '3ウェーブごとにボス出現 · 報酬+80%' },
    ko: { name: '보스 러시', desc: '3웨이브마다 보스 등장 · 전리품 +80%' },
    zh: { name: '首领车轮战', desc: '每3波出现强力首领 · 掉落+80%' },
    de: { name: 'Boss-Ansturm', desc: 'Alle 3 Wellen ein Boss · +80% Beute' },
    es: { name: 'Lluvia de Jefes', desc: 'Jefes cada 3 Oleadas · +80% Botín' },
  },
  glass_cannon: {
    en: { name: 'Glass Cannon', desc: 'Cats, Keep & Dogs all deal 2× Damage · +60% Loot' },
    ja: { name: 'ガラスの大砲', desc: '敵味方すべてダメージ2倍 · 報酬+60%' },
    ko: { name: '유리 대포', desc: '피아 모두 피해량 2배 · 전리품 +60%' },
    zh: { name: '玻璃大炮', desc: '敌我全员伤害翻倍 · 掉落+60%' },
    de: { name: 'Glaskanone', desc: 'Alle teilen 2× Schaden aus · +60% Beute' },
    es: { name: 'Cañón de Cristal', desc: 'Todos infligen 2× daño · +60% Botín' },
  },
  relic_rain: {
    en: { name: 'Relic Rain', desc: 'Relic Draft every 2 Waves · +45% Loot' },
    ja: { name: 'レリックの雨', desc: '2ウェーブごとにレリック選択 · 報酬+45%' },
    ko: { name: '유물 폭우', desc: '2웨이브마다 유물 선택 · 전리품 +45%' },
    zh: { name: '遗物狂雨', desc: '每2波抽取一次遗物 · 掉落+45%' },
    de: { name: 'Relikt-Regen', desc: 'Relikt-Wahl alle 2 Wellen · +45% Beute' },
    es: { name: 'Lluvia de Reliquias', desc: 'Reliquia cada 2 Oleadas · +45% Botín' },
  },
};

export function locMutator(id: string, fallbackName: string, fallbackDesc: string): { name: string; desc: string } {
  const rec = MUTATOR_LOC[id];
  if (!rec) return { name: fallbackName, desc: fallbackDesc };
  return rec[activeLang] || rec.en;
}

export function locMissionTitle(metric: MissionMetric, target: number): string {
  const map: Record<MissionMetric, Loc6> = {
    kills: {
      en: `Defeat ${target} Canine Invaders`,
      ja: `イヌ軍団を ${target} 匹撃破`,
      ko: `강아지 침략군 ${target}마리 처치`,
      zh: `击败 ${target} 名汪星敌人`,
      de: `Besiege ${target} Hunde-Invasoren`,
      es: `Derrota a ${target} invasores caninos`,
    },
    waves: {
      en: `Clear ${target} Battle Waves`,
      ja: `ウェーブを ${target} 回クリア`,
      ko: `전투 웨이브 ${target}회 클리어`,
      zh: `通关 ${target} 个战斗波次`,
      de: `Schaffe ${target} Wellen`,
      es: `Supera ${target} oleadas`,
    },
    rally: {
      en: `Plant the Rally Flag ${target}×`,
      ja: `ラリーフラッグを ${target} 回設置`,
      ko: `랠리 깃발 ${target}회 배치`,
      zh: `插下集结旗 ${target} 次`,
      de: `Setze die Sammelflagge ${target}×`,
      es: `Planta la Bandera ${target}×`,
    },
    skills: {
      en: `Activate Hero Skills ${target}×`,
      ja: `スキルを ${target} 回発動`,
      ko: `영웅 스킬 ${target}회 발동`,
      zh: `释放主动技能 ${target} 次`,
      de: `Aktiviere Skills ${target}×`,
      es: `Activa habilidades ${target}×`,
    },
    promotes: {
      en: `Promote a Pawtector ★ ${target}×`,
      ja: `ネコを ${target} 回強化/昇格`,
      ko: `고양이 강화/승급 ${target}회`,
      zh: `强化猫咪 ${target} 次`,
      de: `Befördere Katzen ${target}×`,
      es: `Mejora un gato ${target}×`,
    },
    bosses: {
      en: `Defeat ${target} Canine Boss${target > 1 ? 'es' : ''}`,
      ja: `ボスを ${target} 匹撃破`,
      ko: `강아지 보스 ${target}마리 처치`,
      zh: `击败 ${target} 位犬族首领`,
      de: `Besiege ${target} Hunde-Bosse`,
      es: `Derrota a ${target} Jefe${target > 1 ? 's' : ''}`,
    },
    adopts: {
      en: `Adopt ${target} Pawtector${target > 1 ? 's' : ''}`,
      ja: `ネコを ${target} 匹勧誘`,
      ko: `고양이 ${target}마리 영입`,
      zh: `招募 ${target} 只猫咪骑士`,
      de: `Adoptiere ${target} Katze${target > 1 ? 'n' : ''}`,
      es: `Adopta ${target} gato${target > 1 ? 's' : ''}`,
    },
  };
  return map[metric][activeLang] || map[metric].en;
}

const STORE_LOC: Record<'starter' | 'noads' | 'tuna_small' | 'tuna_mega', Record<LangCode, { title: string; subtitle: string; badge?: string }>> = {
  starter: {
    en: { title: 'Meowarrior Starter Bundle', subtitle: '150 Tuna + 400 Tags + Permanent +10% Loot Crown!', badge: '4× VALUE' },
    ja: { title: 'ニャンコ騎士スターターパック', subtitle: 'ツナ缶150＋タグ400＋永久報酬+10%王冠！', badge: '4倍お得' },
    ko: { title: '냥기사 스타터 번들', subtitle: '참치캔 150 + 군번줄 400 + 영구 전리품 +10% 왕관!', badge: '4배 가치' },
    zh: { title: '猫骑士新手超值礼包', subtitle: '150金枪鱼 + 400狗牌 + 永久+10%掉落王冠！', badge: '4倍超值' },
    de: { title: 'Miaukrieger-Starterpaket', subtitle: '150 Thunfisch + 400 Marken + +10% Beute-Krone!', badge: '4× WERT' },
    es: { title: 'Pack Inicial Miauguerrero', subtitle: '150 Atún + 400 Chapas + Corona +10% Botín.', badge: '4× VALOR' },
  },
  noads: {
    en: { title: 'Remove Interstitial Ads', subtitle: 'Zero forced ads forever + 35 Bonus Tuna Cans!', badge: 'BEST VALUE' },
    ja: { title: '強制広告を削除', subtitle: '強制広告を永久に非表示＋ツナ缶35個！', badge: 'おすすめ' },
    ko: { title: '전면 광고 제거', subtitle: '강제 전면 광고 영구 제거 + 참치캔 35개!', badge: '최고 가치' },
    zh: { title: '永久移除插屏广告', subtitle: '永久免强制广告 + 额外赠送35金枪鱼罐头！', badge: '超值推荐' },
    de: { title: 'Keine Zwangswerbung', subtitle: 'Keine Zwangswerbung + 35 Bonus-Thunfisch!', badge: 'TOP-WERT' },
    es: { title: 'Quitar Anuncios Forzados', subtitle: 'Sin anuncios forzados + 35 Latas extra.', badge: 'MEJOR' },
  },
  tuna_small: {
    en: { title: 'Pantry Tuna Crate', subtitle: '120 Tuna Cans + 250 Dog Tags to recruit & upgrade.' },
    ja: { title: 'ツナ缶の木箱', subtitle: 'ツナ缶120個＋タグ250枚でネコを勧誘・強化。' },
    ko: { title: '참치캔 보급 상자', subtitle: '참치캔 120개 + 군번줄 250개로 영입 및 강화.' },
    zh: { title: '金枪鱼补给箱', subtitle: '120个金枪鱼罐头 + 250枚狗牌用于招募升级。' },
    de: { title: 'Vorrats-Thunfischkiste', subtitle: '120 Thunfisch + 250 Marken zum Rekrutieren.' },
    es: { title: 'Caja de Atún de Despensa', subtitle: '120 Latas de Atún + 250 Chapas para mejorar.' },
  },
  tuna_mega: {
    en: { title: 'Royal Catnip Vault', subtitle: '400 Tuna Cans + 900 Dog Tags for elite Pawtectors.', badge: 'POPULAR' },
    ja: { title: '王室マタタビ金庫', subtitle: 'ツナ缶400個＋タグ900枚で精鋭部隊を育成！', badge: '人気' },
    ko: { title: '왕실 캣닢 금고', subtitle: '참치캔 400개 + 군번줄 900개로 정예 부대 육성!', badge: '인기' },
    zh: { title: '皇家猫薄荷金库', subtitle: '400个金枪鱼罐头 + 900枚狗牌培养精英猫队！', badge: '热销' },
    de: { title: 'Königlicher Katzen-Tresor', subtitle: '400 Thunfisch + 900 Marken für Elite-Katzen.', badge: 'BELIEBT' },
    es: { title: 'Bóveda Real Catnip', subtitle: '400 Latas de Atún + 900 Chapas de élite.', badge: 'POPULAR' },
  },
};

export function locStoreProduct(icon: 'starter' | 'noads' | 'tuna_small' | 'tuna_mega'): {
  title: string;
  subtitle: string;
  badge?: string;
} {
  return STORE_LOC[icon][activeLang] || STORE_LOC[icon].en;
}
