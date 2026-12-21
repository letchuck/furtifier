import { CROSS_PROMO_ICONS } from './icons';

export type CrossPromoLang = 'en' | 'pt' | 'es' | 'ja' | 'ko' | 'zh' | 'de' | 'id';
export type CrossPromoGenre = 'action' | 'puzzle' | 'tycoon' | 'cozy' | 'defense';

export interface CrossPromoGame {
  id: string;
  androidPackage: string;
  iosAppId: string;
  genre: CrossPromoGenre;
  accent: string;
  featuredRank: number;
  icon: string;
  title: Record<CrossPromoLang, string>;
  tagline: Record<CrossPromoLang, string>;
}

export interface CrossPromoStrings {
  studioBadge: string;
  modalTitle: string;
  modalSubtitle: string;
  featuredLabel: string;
  moreLabel: string;
  ctaFree: string;
  ctaPlay: string;
  buttonLabel: string;
  closeLabel: string;
  genreLabels: Record<CrossPromoGenre, string>;
}

export const CROSS_PROMO_STRINGS: Record<CrossPromoLang, CrossPromoStrings> = {
  en: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: 'More Games',
    modalSubtitle: 'Free offline games crafted by our studio',
    featuredLabel: 'FEATURED PICK',
    moreLabel: 'FULL STUDIO CATALOG',
    ctaFree: 'GET FREE',
    ctaPlay: 'PLAY',
    buttonLabel: 'More Games',
    closeLabel: 'Close',
    genreLabels: {
      action: 'ARCADE',
      puzzle: 'PUZZLE',
      tycoon: 'TYCOON',
      cozy: 'COZY',
      defense: 'DEFENSE',
    },
  },
  pt: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: 'Mais Jogos',
    modalSubtitle: 'Jogos grátis e offline do nosso estúdio',
    featuredLabel: 'DESTAQUE',
    moreLabel: 'CATÁLOGO DO ESTÚDIO',
    ctaFree: 'BAIXAR GRÁTIS',
    ctaPlay: 'JOGAR',
    buttonLabel: 'Mais Jogos',
    closeLabel: 'Fechar',
    genreLabels: {
      action: 'ARCADE',
      puzzle: 'PUZZLE',
      tycoon: 'TYCOON',
      cozy: 'RELAX',
      defense: 'DEFESA',
    },
  },
  es: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: 'Más Juegos',
    modalSubtitle: 'Juegos gratis y sin conexión de nuestro estudio',
    featuredLabel: 'DESTACADO',
    moreLabel: 'CATÁLOGO DEL ESTUDIO',
    ctaFree: 'GRATIS',
    ctaPlay: 'JUGAR',
    buttonLabel: 'Más Juegos',
    closeLabel: 'Cerrar',
    genreLabels: {
      action: 'ARCADE',
      puzzle: 'PUZLE',
      tycoon: 'TYCOON',
      cozy: 'RELAX',
      defense: 'DEFENSA',
    },
  },
  ja: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: 'おすすめゲーム',
    modalSubtitle: 'オフラインで遊べる無料スタジオ作品',
    featuredLabel: 'イチオシ',
    moreLabel: 'スタジオ作品一覧',
    ctaFree: '無料ダウンロード',
    ctaPlay: '遊ぶ',
    buttonLabel: '他のゲーム',
    closeLabel: '閉じる',
    genreLabels: {
      action: 'アクション',
      puzzle: 'パズル',
      tycoon: '経営',
      cozy: '癒やし',
      defense: '防衛',
    },
  },
  ko: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: '추천 게임',
    modalSubtitle: '오프라인으로 즐기는 무료 스튜디오 게임',
    featuredLabel: '추천작',
    moreLabel: '스튜디오 전체 게임',
    ctaFree: '무료 받기',
    ctaPlay: '플레이',
    buttonLabel: '더 많은 게임',
    closeLabel: '닫기',
    genreLabels: {
      action: '아케이드',
      puzzle: '퍼즐',
      tycoon: '타이쿤',
      cozy: '힐링',
      defense: '디펜스',
    },
  },
  zh: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: '更多游戏',
    modalSubtitle: '工作室出品的免费离线精选游戏',
    featuredLabel: '精选推荐',
    moreLabel: '工作室游戏库',
    ctaFree: '免费获取',
    ctaPlay: '去玩',
    buttonLabel: '更多游戏',
    closeLabel: '关闭',
    genreLabels: {
      action: '街机',
      puzzle: '益智',
      tycoon: '经营',
      cozy: '治愈',
      defense: '塔防',
    },
  },
  de: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: 'Mehr Spiele',
    modalSubtitle: 'Kostenlose Offline-Spiele aus unserem Studio',
    featuredLabel: 'EMPFEHLUNG',
    moreLabel: 'STUDIO-KATALOG',
    ctaFree: 'GRATIS',
    ctaPlay: 'SPIELEN',
    buttonLabel: 'Mehr Spiele',
    closeLabel: 'Schließen',
    genreLabels: {
      action: 'ARCADE',
      puzzle: 'PUZZLE',
      tycoon: 'TYCOON',
      cozy: 'COZY',
      defense: 'DEFENSE',
    },
  },
  id: {
    studioBadge: 'IKEMOTO SYSTEMS',
    modalTitle: 'Game Lainnya',
    modalSubtitle: 'Game offline gratis buatan studio kami',
    featuredLabel: 'PILIHAN UTAMA',
    moreLabel: 'KATALOG STUDIO',
    ctaFree: 'GRATIS',
    ctaPlay: 'MAIN',
    buttonLabel: 'Game Lain',
    closeLabel: 'Tutup',
    genreLabels: {
      action: 'ARKADE',
      puzzle: 'PUZZLE',
      tycoon: 'TYCOON',
      cozy: 'SANTAI',
      defense: 'BERTAHAN',
    },
  },
};

export const CROSS_PROMO_CATALOG: readonly CrossPromoGame[] = [
  {
    id: 'pirate-skip',
    androidPackage: 'com.ikesys.pirateskip',
    iosAppId: '6846922756',
    genre: 'action',
    accent: '#f59e0b',
    featuredRank: 1,
    icon: CROSS_PROMO_ICONS['pirate-skip'] || '',
    title: {
      en: 'Pirate Skip: Cannon Ship War',
      pt: 'Pirate Skip: Guerra de Canhão',
      es: 'Pirate Skip: Guerra Naval',
      ja: 'パイレーツスキップ：水切り大砲',
      ko: '파이럿 스킵: 해적 대포전',
      zh: '海盗弹跳：战舰炮战',
      de: 'Pirate Skip: Kanonenkrieg',
      id: 'Pirate Skip: Perang Meriam',
    },
    tagline: {
      en: 'Skip flaming cannonballs across waves & chain-sink fleets!',
      pt: 'Quique balas de canhão nas ondas e exploda frotas!',
      es: '¡Rebota balas ardientes en las olas y hunde flotas!',
      ja: '砲弾を波に水切りバウンド！敵艦隊を一撃大連鎖撃沈！',
      ko: '파도 위로 포탄을 튕겨 해적 함대를 연쇄 격침!',
      zh: '炮弹水面弹跳，一炮连锁击沉整支海盗舰队！',
      de: 'Lass Kanonenkugeln übers Wasser springen & versenke Flotten!',
      id: 'Pantulkan bola meriam di ombak & tenggelamkan armada!',
    },
  },
  {
    id: 'rampage',
    androidPackage: 'com.ikesys.rampager',
    iosAppId: '6846717666',
    genre: 'action',
    accent: '#4ade80',
    featuredRank: 2,
    icon: CROSS_PROMO_ICONS['rampage'] || '',
    title: {
      en: 'Eat The City: Monster Smash',
      pt: 'Eat The City: Monstro Gigante',
      es: 'Eat The City: Monstruo Gigante',
      ja: 'イート・ザ・シティ：巨大怪獣',
      ko: '잇 더 시티: 거대 괴수 스매시',
      zh: '吞噬城市：巨兽狂潮',
      de: 'Eat The City: Monster Smash',
      id: 'Eat The City: Monster Raksasa',
    },
    tagline: {
      en: 'Start tiny, chomp cars, grow 10x bigger & crush skyscrapers!',
      pt: 'Comece pequeno, cresça 10x e esmague arranha-céus!',
      es: '¡Crece 10 veces más grande y aplasta rascacielos!',
      ja: '小さく始めて10倍に巨大化！ビル街を丸ごと食べ尽くせ！',
      ko: '차를 먹고 10배 거대해져 마천루를 부숴버리세요!',
      zh: '从小怪兽吞噬成长10倍，一口推平整座摩天大楼！',
      de: 'Wachse 10x größer und mach ganze Wolkenkratzer platt!',
      id: 'Makan mobil, tumbuh 10x lebih besar & hancurkan kota!',
    },
  },
  {
    id: 'unbolt',
    androidPackage: 'com.ikesys.unbolt',
    iosAppId: '6846285908',
    genre: 'puzzle',
    accent: '#38bdf8',
    featuredRank: 3,
    icon: CROSS_PROMO_ICONS['unbolt'] || '',
    title: {
      en: 'Unbolt! Screw & Rebuild',
      pt: 'Unbolt! Parafusos & Puzzle',
      es: 'Unbolt! Tornillos y Puzle',
      ja: 'アンボルト！ネジ外しパズル',
      ko: '언볼트! 나사 퍼즐',
      zh: '拧螺丝大师：拆解重组',
      de: 'Unbolt! Schrauben-Puzzle',
      id: 'Unbolt! Puzzle Baut',
    },
    tagline: {
      en: 'Satisfying 3D screw-sorting puzzles & workshop rebuilds.',
      pt: 'Puzzles viciantes de parafusos 3D para relaxar offline.',
      es: 'Satisfactorios puzles 3D de tornillos sin conexión.',
      ja: '爽快3Dネジ外しパズル＆ワークショップ修復！',
      ko: '속이 뻥 뚫리는 3D 나사 풀기 퍼즐!',
      zh: '超解压3D拧螺丝分类与工坊重建益智游戏。',
      de: 'Befriedigende 3D-Schrauben-Puzzles für zwischendurch.',
      id: 'Puzzle lepas baut 3D yang seru & memuaskan.',
    },
  },
  {
    id: 'switchyard',
    androidPackage: 'com.ikesys.switchyard',
    iosAppId: '6845958188',
    genre: 'puzzle',
    accent: '#fb923c',
    featuredRank: 4,
    icon: CROSS_PROMO_ICONS['switchyard'] || '',
    title: {
      en: 'Switchyard: Train Sort Puzzle',
      pt: 'Switchyard: Puzzle de Trens',
      es: 'Switchyard: Puzle de Trenes',
      ja: 'スイッチヤード：列車仕分けパズル',
      ko: '스위치야드: 기차 정렬 퍼즐',
      zh: '编组站：火车分拣谜题',
      de: 'Switchyard: Zug-Sortierpuzzle',
      id: 'Switchyard: Puzzle Kereta',
    },
    tagline: {
      en: 'Route colorful trains through tricky switches without crashing.',
      pt: 'Organize trens coloridos nos trilhos sem colidir!',
      es: 'Dirige trenes coloridos por desvíos sin chocar.',
      ja: 'ポイントを切り替えて列車を仕分ける爽快パズル！',
      ko: '선로를 전환해 기차들을 충돌 없이 정렬하세요!',
      zh: '巧控道岔调度列车，体验烧脑又解压的铁道谜题。',
      de: 'Leite bunte Züge über knifflige Weichen ins Ziel.',
      id: 'Arahkan kereta warna-warni di rel tanpa tabrakan.',
    },
  },
  {
    id: 'shark-cove',
    androidPackage: 'com.ikesys.sharkcove',
    iosAppId: '6846443363',
    genre: 'tycoon',
    accent: '#22d3ee',
    featuredRank: 5,
    icon: CROSS_PROMO_ICONS['shark-cove'] || '',
    title: {
      en: 'Shark Cove: Aquarium Tycoon',
      pt: 'Shark Cove: Aquário Tycoon',
      es: 'Shark Cove: Acuario Tycoon',
      ja: 'シャークコーブ：水族館経営',
      ko: '샤크 코브: 아쿠아리움 타이쿤',
      zh: '鲨鱼湾：海洋馆大亨',
      de: 'Shark Cove: Aquarium-Tycoon',
      id: 'Shark Cove: Taipan Akuarium',
    },
    tagline: {
      en: 'Raise rare sharks, build reef tanks & grow a dream aquarium.',
      pt: 'Crie tubarões raros e construa o aquário dos sonhos.',
      es: 'Cría tiburones raros y expande tu propio acuario.',
      ja: '珍しいサメを育てて夢の巨大水族館をつくろう！',
      ko: '희귀 상어를 키우고 나만의 아쿠아리움을 건설하세요!',
      zh: '培育稀有鲨鱼，打造人气爆棚的海底水族馆。',
      de: 'Züchte seltene Haie und baue dein Traumaquarium.',
      id: 'Pelihara hiu langka & bangun akuarium impianmu.',
    },
  },
  {
    id: 'claw-forge',
    androidPackage: 'com.ikesys.clawforge',
    iosAppId: '6846997525',
    genre: 'defense',
    accent: '#c084fc',
    featuredRank: 6,
    icon: CROSS_PROMO_ICONS['claw-forge'] || '',
    title: {
      en: 'Claw Forge: Tower Defense',
      pt: 'Claw Forge: Defesa de Torres',
      es: 'Claw Forge: Tower Defense',
      ja: 'クロウフォージ：クレーン防衛戦',
      ko: '클로 포지: 타워 디펜스',
      zh: '神爪锻造：抓娃娃塔防',
      de: 'Claw Forge: Tower Defense',
      id: 'Claw Forge: Tower Defense',
    },
    tagline: {
      en: 'Drop a claw machine for mythic weapons & crush monster waves!',
      pt: 'Pesque armas míticas na garra e destrua hordas!',
      es: '¡Atrapa armas míticas con la garra y defiende tu torre!',
      ja: 'クレーンで神器を掴み、迫るモンスターの大群を迎撃！',
      ko: '인형뽑기 집게로 신화 무기를 뽑아 적을 막아내세요!',
      zh: '用抓娃娃机抓取神话武器，击溃无尽怪物浪潮！',
      de: 'Greif mythische Waffen & zerschmettere Monsterwellen!',
      id: 'Ambil senjata mitos dengan capit & hancurkan monster!',
    },
  },
  {
    id: 'furtified',
    androidPackage: 'com.ikesys.furtified',
    iosAppId: '6848459503',
    genre: 'defense',
    accent: '#fb7185',
    featuredRank: 7,
    icon: CROSS_PROMO_ICONS['furtified'] || '',
    title: {
      en: 'Furtified: Cat Defense',
      pt: 'Furtified: Defesa dos Gatos',
      es: 'Furtified: Defensa Felina',
      ja: 'ファーティファイド：ねこ城防衛',
      ko: '퍼티파이드: 고양이 디펜스',
      zh: '喵星防线：猫咪守城',
      de: 'Furtified: Katzen-Verteidigung',
      id: 'Furtified: Pertahanan Kucing',
    },
    tagline: {
      en: 'Command quirky cat heroes to defend your cozy fortress!',
      pt: 'Comande gatos heróis para defender sua fortaleza!',
      es: '¡Lidera gatos héroes para defender tu fortaleza!',
      ja: '個性豊かなネコ英雄たちで砦を守り抜こう！',
      ko: '개성 넘치는 고양이 영웅들과 성을 지켜내세요!',
      zh: '率领萌系猫咪英雄守卫温馨城堡！',
      de: 'Verteidige deine Festung mit mutigen Katzenhelden!',
      id: 'Pimpin pahlawan kucing menjaga bentengmu!',
    },
  },
  {
    id: 'abyssal-grapple',
    androidPackage: 'com.ikesys.abyssal',
    iosAppId: '6846393038',
    genre: 'action',
    accent: '#60a5fa',
    featuredRank: 8,
    icon: CROSS_PROMO_ICONS['abyssal-grapple'] || '',
    title: {
      en: 'Abyssal Grapple: Deep-Sea Claw',
      pt: 'Abyssal Grapple: Garra Abissal',
      es: 'Abyssal Grapple: Garra Marina',
      ja: 'アビサルグラップル：深海クレーン',
      ko: '어비설 그래플: 심해 클로',
      zh: '深渊巨爪：海底探宝',
      de: 'Abyssal Grapple: Tiefsee-Greifer',
      id: 'Abyssal Grapple: Capit Laut Dalam',
    },
    tagline: {
      en: 'Dive deep, snag sunken treasure & outsmart sea leviathans.',
      pt: 'Mergulhe fundo, pesque tesouros e escape de monstros!',
      es: 'Sumérgete por tesoros hundidos y esquiva leviatanes.',
      ja: '深海の財宝をフックで釣り上げ巨大怪物をかわそう！',
      ko: '심해 보물을 끌어올리고 거대 괴수를 피하세요!',
      zh: '操控深海巨爪打捞沉船宝藏，智斗海底巨兽。',
      de: 'Schnapp dir Tiefsee-Schätze & weiche Seeungeheuern aus.',
      id: 'Selami laut dalam, ambil harta karun & hindari monster.',
    },
  },
  {
    id: 'bento-box',
    androidPackage: 'com.ikesys.bentobox',
    iosAppId: '6848146200',
    genre: 'cozy',
    accent: '#f472b6',
    featuredRank: 9,
    icon: CROSS_PROMO_ICONS['bento-box'] || '',
    title: {
      en: 'Bento Box: Cozy Pack',
      pt: 'Bento Box: Marmita Relax',
      es: 'Bento Box: Empaque Relax',
      ja: 'ベントウボックス：癒やしのお弁当',
      ko: '벤또 박스: 힐링 도시락',
      zh: '便当盒：治愈收纳',
      de: 'Bento Box: Gemütliches Packen',
      id: 'Bento Box: Susun Bekal Santai',
    },
    tagline: {
      en: 'Pack adorable Japanese bento boxes with soothing ASMR clicks.',
      pt: 'Monte marmitas japonesas fofas com sons relaxantes.',
      es: 'Prepara adorables cajas bento con sonidos ASMR.',
      ja: '心地よいASMR音でかわいいお弁当を詰める癒やしパズル。',
      ko: '포근한 ASMR과 함께 예쁜 도시락을 차곡차곡!',
      zh: '伴随舒缓ASMR音效，整齐摆盘精致日式便当。',
      de: 'Packe niedliche Bento-Boxen mit entspannendem ASMR.',
      id: 'Susun kotak bento lucu dengan suara ASMR yang tenang.',
    },
  },
  {
    id: 'matcha-tycoon',
    androidPackage: 'com.ikesys.matchatycoon',
    iosAppId: '6847400260',
    genre: 'tycoon',
    accent: '#84cc16',
    featuredRank: 10,
    icon: CROSS_PROMO_ICONS['matcha-tycoon'] || '',
    title: {
      en: 'Matcha Tycoon: Idle Tea House',
      pt: 'Matcha Tycoon: Casa de Chá',
      es: 'Matcha Tycoon: Casa de Té',
      ja: '抹茶タイクーン：癒やしの茶屋経営',
      ko: '말차 타이쿤: 찻집 경영',
      zh: '抹茶大亨：治愈茶屋',
      de: 'Matcha Tycoon: Teehaus-Idle',
      id: 'Matcha Tycoon: Kedai Teh',
    },
    tagline: {
      en: 'Whisk ceremonial matcha & grow a peaceful Kyoto tea sanctuary.',
      pt: 'Sirva chá matcha artesanal e expanda sua casa de chá.',
      es: 'Prepara matcha artesanal y haz crecer tu casa de té.',
      ja: '極上の抹茶を点てて京都の隠れ家茶屋を大きくしよう。',
      ko: '향긋한 말차를 우려 교토 감성 찻집을 키워보세요.',
      zh: '手打京都抹茶，经营静谧治愈的日式茶屋。',
      de: 'Bereite Matcha zu & baue dein ruhiges Teehaus aus.',
      id: 'Seduh matcha lezat & kembangkan kedai teh tenangmu.',
    },
  },
  {
    id: 'onsen-tycoon',
    androidPackage: 'com.ikesys.onsentycoon',
    iosAppId: '6847400169',
    genre: 'tycoon',
    accent: '#fb923c',
    featuredRank: 11,
    icon: CROSS_PROMO_ICONS['onsen-tycoon'] || '',
    title: {
      en: 'Onsen Tycoon: Idle Bathhouse',
      pt: 'Onsen Tycoon: Termas Relax',
      es: 'Onsen Tycoon: Baños Termales',
      ja: '温泉タイクーン：癒やしの湯宿経営',
      ko: '온천 타이쿤: 료칸 경영',
      zh: '温泉大亨：治愈汤屋',
      de: 'Onsen Tycoon: Thermalbad-Idle',
      id: 'Onsen Tycoon: Pemandian Air Panas',
    },
    tagline: {
      en: 'Run a steamy mountain hot-spring ryokan & delight cozy guests.',
      pt: 'Administre uma pousada termal japonesa nas montanhas.',
      es: 'Gestiona unas relajantes aguas termales en la montaña.',
      ja: '湯けむり漂う山の温泉旅館を経営する癒やしタイクーン。',
      ko: '따뜻한 산속 온천 료칸을 운영하며 손님을 맞이하세요.',
      zh: '经营热气腾腾的山间温泉旅馆，招待四方来客。',
      de: 'Leite ein gemütliches Thermalbad in den Bergen.',
      id: 'Kelola penginapan air panas gunung yang hangat & santai.',
    },
  },
  {
    id: 'night-express',
    androidPackage: 'com.ikesys.nightexpress',
    iosAppId: '6849519485',
    genre: 'cozy',
    accent: '#818cf8',
    featuredRank: 12,
    icon: CROSS_PROMO_ICONS['night-express'] || '',
    title: {
      en: 'Night Express: Mystery Train',
      pt: 'Night Express: Trem Misterioso',
      es: 'Night Express: Tren Misterioso',
      ja: 'ナイトエクスプレス：夜行列車',
      ko: '나이트 익스프레스: 미스터리 열차',
      zh: '夜行特快：神秘列车',
      de: 'Night Express: Rätselzug',
      id: 'Night Express: Kereta Misteri',
    },
    tagline: {
      en: 'Serve cozy cabins & uncover charming sleeper-train secrets.',
      pt: 'Atenda passageiros e desvende segredos no trem noturno.',
      es: 'Atiende cabinas y descubre secretos en el tren nocturno.',
      ja: '星降る夜行列車の乗客をもてなし秘密を解き明かそう。',
      ko: '밤기차 승객들을 돌보며 비밀 이야기를 풀어보세요.',
      zh: '穿梭星夜卧铺列车，款待乘客并揭开温馨谜团。',
      de: 'Löse charmante Geheimnisse an Bord des Nachtzugs.',
      id: 'Layani penumpang & ungkap misteri kereta malam.',
    },
  },
  {
    id: 'stem-and-seal',
    androidPackage: 'com.ikesys.stem',
    iosAppId: '6847462948',
    genre: 'cozy',
    accent: '#f43f5e',
    featuredRank: 13,
    icon: CROSS_PROMO_ICONS['stem-and-seal'] || '',
    title: {
      en: 'Stem & Seal: Cozy Florist',
      pt: 'Stem & Seal: Floricultura',
      es: 'Stem & Seal: Floristería',
      ja: 'ステム＆シール：癒やしの花屋',
      ko: '스템 앤 씰: 힐링 꽃집',
      zh: '花茎与封蜡：治愈花店',
      de: 'Stem & Seal: Gemütlicher Florist',
      id: 'Stem & Seal: Toko Bunga Santai',
    },
    tagline: {
      en: 'Arrange artisan bouquets & wax-seal notes in your flower shop.',
      pt: 'Crie buquês artesanais e sele cartas com cera!',
      es: 'Crea ramos artesanales y sella notas con lacre.',
      ja: '花束を束ねてシーリングワックスで彩る癒やしの花屋。',
      ko: '예쁜 꽃다발을 만들고 왁스 씰로 편지를 봉인하세요.',
      zh: '亲手搭配花束、加盖火漆印章，经营温馨小花店。',
      de: 'Binde Blumensträuße & siegle Karten in deinem Laden.',
      id: 'Rangkai buket bunga cantik & segel surat dengan lilin.',
    },
  },
  {
    id: 'varnish-and-gold',
    androidPackage: 'com.ikesys.gesso',
    iosAppId: '6849421085',
    genre: 'cozy',
    accent: '#eab308',
    featuredRank: 14,
    icon: CROSS_PROMO_ICONS['varnish-and-gold'] || '',
    title: {
      en: 'Gesso: Art Restoration ASMR',
      pt: 'Gesso: Restauração de Arte',
      es: 'Gesso: Restauración de Arte',
      ja: 'ジェッソ：名画修復ASMR',
      ko: '젯소: 명화 복원 ASMR',
      zh: '石膏画室：名画修复ASMR',
      de: 'Gesso: Kunst-Restaurierung',
      id: 'Gesso: Restorasi Lukisan ASMR',
    },
    tagline: {
      en: 'Clean old varnish, gild frames & restore masterpieces calmly.',
      pt: 'Limpe verniz antigo e restaure obras-primas com ASMR.',
      es: 'Limpia barniz antiguo y restaura obras maestras.',
      ja: '古いニスを落とし金箔で名画を蘇らせる極上ASMR。',
      ko: '오래된 바니시를 닦아내고 명화를 복원하는 ASMR.',
      zh: '轻柔去除旧清漆、贴金修复，沉浸名画复原ASMR。',
      de: 'Entferne alten Firnis & restauriere Meisterwerke.',
      id: 'Bersihkan pernis lama & pulihkan mahakarya dengan ASMR.',
    },
  },
];

export function normalizeCrossPromoLang(raw?: string | null): CrossPromoLang {
  const s = (raw || 'en').trim().toLowerCase();
  if (s.startsWith('pt')) return 'pt';
  if (s.startsWith('es')) return 'es';
  if (s.startsWith('ja')) return 'ja';
  if (s.startsWith('ko')) return 'ko';
  if (s.startsWith('zh')) return 'zh';
  if (s.startsWith('de')) return 'de';
  if (s.startsWith('id') || s.startsWith('in')) return 'id';
  return 'en';
}

export function sortCatalogForSource(
  sourceAppId: string,
  remoteOrder?: string[] | null
): CrossPromoGame[] {
  const norm = sourceAppId.trim().toLowerCase();
  const source = CROSS_PROMO_CATALOG.find(
    (g) => g.id === norm || g.androidPackage.toLowerCase() === norm
  );
  const others = CROSS_PROMO_CATALOG.filter(
    (g) => g.id !== norm && g.androidPackage.toLowerCase() !== norm
  );

  const remoteMap = new Map<string, number>();
  if (Array.isArray(remoteOrder)) {
    remoteOrder.forEach((id, idx) => remoteMap.set(String(id).toLowerCase(), idx));
  }

  return [...others].sort((a, b) => {
    const ra = remoteMap.has(a.id) ? remoteMap.get(a.id)! : 999;
    const rb = remoteMap.has(b.id) ? remoteMap.get(b.id)! : 999;
    if (ra !== rb) return ra - rb;

    // Keep top 2 studio front-runners (Pirate Skip & Eat The City) at the top
    const aTop = a.featuredRank <= 2 ? 0 : 1;
    const bTop = b.featuredRank <= 2 ? 0 : 1;
    if (aTop !== bTop) return aTop - bTop;

    // Next, prioritize same-genre sibling titles for maximum affinity
    if (source) {
      const aMatch = a.genre === source.genre ? 0 : 1;
      const bMatch = b.genre === source.genre ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }

    return a.featuredRank - b.featuredRank;
  });
}
