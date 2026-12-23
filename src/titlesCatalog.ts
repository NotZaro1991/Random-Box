import type {
  PlayerProgressStats,
  PlayerTitle,
  TitleTier,
  TitleUnlockStatus,
} from './types';

export const DEFAULT_STARTER_TITLE_ID = 'title-shrine-legend';

export const TITLE_TIER_META: Record<TitleTier, { label: string; color: string }> = {
  mythic: { label: 'ตำนานเทพ', color: '#ffd966' },
  rare: { label: 'หายากสุดขีด', color: '#70f8ff' },
  cool: { label: 'เท่บาดใจ', color: '#ff82d6' },
  quirky: { label: 'แปลกแหวกแนว', color: '#8cff9e' },
};

export const TITLES_CATALOG: PlayerTitle[] = [
  // Mythic / God-tier (8)
  {
    id: 'title-destiny-lord',
    name: 'เจ้าแห่งโชคชะตาเหนือมิติ',
    en: 'Overlord of Fate',
    tier: 'mythic',
    icon: '👑',
    desc: 'ผู้กุมเส้นด้ายแห่งความโชคดีและจังหวะจักรวาล',
    unlockCondition: 'ปลดล็อกฉายาอื่นครบ 15 ฉายา หรือสะสมเทพเจ้าครบ 3 องค์',
    rule: { metric: 'unlockedOrDeities', target: 15, altTarget: 3 },
    c1: '#ffe66d',
    c2: '#ff70b8',
    glow: '#ffd24c',
    bg: 'rgba(42, 16, 62, 0.92)',
    effect: 'neon-prism',
  },
  {
    id: 'title-deity-slayer',
    name: 'ผู้พิชิตเทพเจ้า 5%',
    en: '5% Deity Conqueror',
    tier: 'mythic',
    icon: '☀️',
    desc: 'ปาฏิหาริย์ 5% ก็ไม่อาจหยุดมือคีบระดับสวรรค์ได้',
    unlockCondition: 'คีบตุ๊กตาระดับ Mythical (โอกาส 5%) ติดมืออย่างน้อย 1 ตัว',
    rule: { metric: 'deityWins', target: 1 },
    c1: '#fff280',
    c2: '#ff6b35',
    glow: '#ffae33',
    bg: 'rgba(48, 16, 18, 0.92)',
    effect: 'neon-flare',
  },
  {
    id: 'title-starlight-claw',
    name: 'ราชันย์กรงเล็บแสงดาว',
    en: 'Starlight Claw Monarch',
    tier: 'mythic',
    icon: '🌟',
    desc: 'ทุกครั้งที่ขาคีบเคลื่อนไหว ราวกับแสงดาวนำทาง',
    unlockCondition: 'คีบตุ๊กตาติดมือสะสมครบ 20 ครั้ง',
    rule: { metric: 'totalWins', target: 20 },
    c1: '#a6e3ff',
    c2: '#d59bff',
    glow: '#7ec8ff',
    bg: 'rgba(18, 20, 62, 0.92)',
    effect: 'neon-starlight',
  },
  {
    id: 'title-lunar-oracle',
    name: 'นักพยากรณ์แห่งจันทราสีคราม',
    en: 'Indigo Moon Prophet',
    tier: 'mythic',
    icon: '🌙',
    desc: 'อ่านนิมิตแห่งดวงดาวได้แม่นยำใต้แสงจันทร์',
    unlockCondition: 'คีบได้ กระต่ายดาวนิรันดร์ หรือสะสมตุ๊กตา 3D ครบ 12 แบบ',
    rule: { metric: 'dollOrCollected', target: 12, altDollId: 'eternal-star-rabbit' },
    c1: '#85c8ff',
    c2: '#8f7cff',
    glow: '#6ea8ff',
    bg: 'rgba(14, 18, 54, 0.94)',
    effect: 'neon-frost',
  },
  {
    id: 'title-jade-dragon',
    name: 'มังกรหยกผู้ครองตู้คีบ',
    en: 'Jade Dragon Sovereign',
    tier: 'mythic',
    icon: '🐲',
    desc: 'บารมีแห่งพญามังกรสมุทรที่สะกดทุกสายตา',
    unlockCondition: 'คีบได้ มังกรคริสตัล หรือคีบติดมือต่อเนื่อง 4 ครั้งติด',
    rule: { metric: 'dollOrStreak', target: 4, altDollId: 'crystal-dragon' },
    c1: '#4dffcf',
    c2: '#ffe066',
    glow: '#38f5be',
    bg: 'rgba(10, 42, 38, 0.94)',
    effect: 'neon-aurora',
  },
  {
    id: 'title-sakura-empress',
    name: 'จักรพรรดินีซากุระนิรันดร์',
    en: 'Eternal Sakura Empress',
    tier: 'mythic',
    icon: '🌸',
    desc: 'กลีบซากุระโปรยปรายรับทุกคำทำนายอันงดงาม',
    unlockCondition: 'สะสมตุ๊กตา 3D ไม่ซ้ำแบบครบ 15 แบบ',
    rule: { metric: 'collectedCount', target: 15 },
    c1: '#ff96d5',
    c2: '#ffe5a3',
    glow: '#ff6ec4',
    bg: 'rgba(54, 16, 48, 0.92)',
    effect: 'neon-sakura',
  },
  {
    id: 'title-celestial-envoy',
    name: 'ทูตสวรรค์ผู้เปิดกล่องชะตา',
    en: 'Celestial Box Envoy',
    tier: 'mythic',
    icon: '🪷',
    desc: 'ทุกกล่องของขวัญที่เปิดออกล้วนเปี่ยมด้วยพรศักดิ์สิทธิ์',
    unlockCondition: 'ได้รับข้อความพิเศษหรือคำทำนายเทพเจ้ารวมกันครบ 3 ครั้ง',
    rule: { metric: 'specialOrDeity', target: 3 },
    c1: '#ffd4f8',
    c2: '#ffd97a',
    glow: '#f59eff',
    bg: 'rgba(46, 18, 58, 0.92)',
    effect: 'neon-royal',
  },
  {
    id: 'title-cosmic-architect',
    name: 'ผู้ไขรหัสจักรวาลแห่งดวง',
    en: 'Cosmic Fortune Architect',
    tier: 'mythic',
    icon: '🌌',
    desc: 'มองเห็นความเชื่อมโยงของโชคลาภเหนือทุกความเป็นไปได้',
    unlockCondition: 'สะสมตุ๊กตา 3D ไม่ซ้ำแบบครบ 25 แบบ',
    rule: { metric: 'collectedCount', target: 25 },
    c1: '#64f4ff',
    c2: '#c07aff',
    glow: '#7b8cff',
    bg: 'rgba(16, 14, 48, 0.94)',
    effect: 'neon-plasma',
  },

  // Ultra Rare (8)
  {
    id: 'title-golden-touch',
    name: 'มือทองไม่เคยพลาดเป้า',
    en: 'Midas Golden Grip',
    tier: 'rare',
    icon: '✨',
    desc: 'จับตัวไหนก็ราวกับมีมนต์สะกดให้ติดมือขึ้นมา',
    unlockCondition: 'คีบตุ๊กตาติดมือต่อเนื่อง 3 ครั้งติดกัน',
    rule: { metric: 'maxWinStreak', target: 3 },
    c1: '#fff08a',
    c2: '#ffb336',
    glow: '#ffc940',
    bg: 'rgba(44, 28, 10, 0.92)',
    effect: 'neon-royal',
  },
  {
    id: 'title-aurora-keeper',
    name: 'ผู้ครอบครองแสงออโรรา',
    en: 'Aurora Light Keeper',
    tier: 'rare',
    icon: '💎',
    desc: 'ออร่าเรืองแสงเหนือจินตนาการในทุกค่ำคืน',
    unlockCondition: 'ลองเปลี่ยนสกินตู้คีบไม่ซ้ำกันครบ 5 แบบ',
    rule: { metric: 'triedSkinsCount', target: 5 },
    c1: '#59ffd8',
    c2: '#75b5ff',
    glow: '#42f5d1',
    bg: 'rgba(12, 34, 52, 0.94)',
    effect: 'neon-aurora',
  },
  {
    id: 'title-neon-shogun',
    name: 'โชกุนนีออนแห่งโตเกียว',
    en: 'Neon Shogun of Tokyo',
    tier: 'rare',
    icon: '⚡',
    desc: 'เจ้าสำนักอาร์เคดผู้เปล่งแสงนีออนแรงที่สุดในย่าน',
    unlockCondition: 'ลองเปลี่ยนสกินตู้คีบไม่ซ้ำกันครบ 10 แบบ',
    rule: { metric: 'triedSkinsCount', target: 10 },
    c1: '#00f7ff',
    c2: '#ff369b',
    glow: '#00e5ff',
    bg: 'rgba(12, 16, 44, 0.94)',
    effect: 'neon-cyber',
  },
  {
    id: 'title-cursed-lucky',
    name: 'ผู้ต้องคำสาปความโชคดี',
    en: 'Cursed With Pure Luck',
    tier: 'rare',
    icon: '🍀',
    desc: 'ไม่ว่าจะหันไปทางไหน ความโชคดีก็ตามติดไม่ยอมปล่อย',
    unlockCondition: 'เปิดกล่องเจอข้อความพิเศษ (Lucky Day / Golden Moment ฯลฯ) 1 ครั้ง',
    rule: { metric: 'specialCount', target: 1 },
    c1: '#7dff8e',
    c2: '#42f5d4',
    glow: '#52ff89',
    bg: 'rgba(12, 42, 28, 0.94)',
    effect: 'neon-plasma',
  },
  {
    id: 'title-infinite-coin',
    name: 'จอมเวทย์แห่งเหรียญนิรันดร์',
    en: 'Archmage of Endless Coins',
    tier: 'rare',
    icon: '🪙',
    desc: 'เสกเหรียญทองไม่รู้จบเพื่อไขว่คว้าตุ๊กตาในฝัน',
    unlockCondition: 'กดหยอดเหรียญสะสมครบ 20 เหรียญ',
    rule: { metric: 'totalCoins', target: 20 },
    c1: '#ffe680',
    c2: '#ff9654',
    glow: '#ffb845',
    bg: 'rgba(46, 22, 12, 0.92)',
    effect: 'neon-flare',
  },
  {
    id: 'title-shadow-collector',
    name: 'นักล่าตุ๊กตาแรร์เงาจันทร์',
    en: 'Moonshadow Rare Hunter',
    tier: 'rare',
    icon: '🦊',
    desc: 'เงียบกริบ เฉียบคม และเล็งเฉพาะตัวหายากเท่านั้น',
    unlockCondition: 'สะสมตุ๊กตาระดับ Epic / Legendary / Mythical อย่างน้อย 3 แบบ',
    rule: { metric: 'rareOrEpicCollected', target: 3 },
    c1: '#ff6987',
    c2: '#ffd46b',
    glow: '#ff4d73',
    bg: 'rgba(48, 12, 24, 0.94)',
    effect: 'neon-blaze',
  },
  {
    id: 'title-star-whisperer',
    name: 'ผู้ฟังเสียงกระซิบแห่งดวงดาว',
    en: 'Whisperer of the Stars',
    tier: 'rare',
    icon: '🌠',
    desc: 'รับรู้ข้อความลับจากฟากฟ้าก่อนใครเสมอ',
    unlockCondition: 'คีบรับคำทำนายครบทั้ง 5 หมวด (ทั่วไป รัก งาน เงิน กำลังใจ)',
    rule: { metric: 'categoriesWonCount', target: 5 },
    c1: '#c4b0ff',
    c2: '#7ce8ff',
    glow: '#a896ff',
    bg: 'rgba(24, 16, 58, 0.94)',
    effect: 'neon-starlight',
  },
  {
    id: 'title-phoenix-flame',
    name: 'หงส์เพลิงผู้จุดประกายฝัน',
    en: 'Crimson Phoenix Spark',
    tier: 'rare',
    icon: '🔥',
    desc: 'ต่อให้หลุดมือร้อยครั้งก็ลุกขึ้นมาคว้าชัยได้อย่างสง่างาม',
    unlockCondition: 'คีบพลาดหลุดมือสะสมครบ 10 ครั้งแต่ยังคงสู้ต่อ',
    rule: { metric: 'totalMisses', target: 10 },
    c1: '#ff6b4a',
    c2: '#ffe052',
    glow: '#ff5233',
    bg: 'rgba(52, 14, 12, 0.94)',
    effect: 'neon-blaze',
  },

  // Cool & Stylish (7)
  {
    id: 'title-thunder-sniper',
    name: 'สไนเปอร์ขาคีบสายฟ้า',
    en: 'Thunder Claw Sniper',
    tier: 'cool',
    icon: '🎯',
    desc: 'เล็งปุ๊บ ยิงปั๊บ แม่นยำระดับมิลลิเมตร',
    unlockCondition: 'กดคีบตุ๊กตาสะสมครบ 3 ครั้ง',
    rule: { metric: 'totalGrabs', target: 3 },
    c1: '#5cf2ff',
    c2: '#548aff',
    glow: '#38d8ff',
    bg: 'rgba(12, 24, 54, 0.92)',
    effect: 'neon-cyber',
  },
  {
    id: 'title-phantom-claw',
    name: 'นักคีบไร้เงา',
    en: 'Phantom Claw Master',
    tier: 'cool',
    icon: '🕶️',
    desc: 'มาเงียบ ๆ กวาดตุ๊กตาเข้าคลังแล้วหายไปในแสงนีออน',
    unlockCondition: 'กดสุ่มเปลี่ยนตุ๊กตาในตู้ใหม่ครบ 3 ครั้ง',
    rule: { metric: 'restocks', target: 3 },
    c1: '#d98cff',
    c2: '#66d9ff',
    glow: '#c266ff',
    bg: 'rgba(26, 12, 48, 0.94)',
    effect: 'neon-plasma',
  },
  {
    id: 'title-midnight-prince',
    name: 'เจ้าชายนีออนยามค่ำคืน',
    en: 'Midnight Neon Prince',
    tier: 'cool',
    icon: '🌃',
    desc: 'แสงไฟศาลเจ้ายามดึกคือเวทีส่วนตัวของคุณ',
    unlockCondition: 'ลองเปลี่ยนสกินตู้คีบอย่างน้อย 2 แบบ',
    rule: { metric: 'triedSkinsCount', target: 2 },
    c1: '#ff70cc',
    c2: '#7d8eff',
    glow: '#ff52be',
    bg: 'rgba(34, 12, 56, 0.94)',
    effect: 'neon-sakura',
  },
  {
    id: 'title-gift-agent',
    name: 'สายลับแห่งกล่องของขวัญ',
    en: 'Secret Gift Agent',
    tier: 'cool',
    icon: '🎁',
    desc: 'เชี่ยวชาญการไขความลับในกล่องคำทำนายทุกใบ',
    unlockCondition: 'เปิดกล่องของขวัญรับคำทำนายสะสมครบ 3 ครั้ง',
    rule: { metric: 'totalWins', target: 3 },
    c1: '#ff8fb8',
    c2: '#ffe480',
    glow: '#ff75a8',
    bg: 'rgba(50, 18, 42, 0.92)',
    effect: 'neon-royal',
  },
  {
    id: 'title-cuteness-thief',
    name: 'จอมโจรขโมยความน่ารัก',
    en: 'Phantom Thief of Cuteness',
    tier: 'cool',
    icon: '💘',
    desc: 'ไม่ว่าตุ๊กตาจะน่ารักแค่ไหนก็ไม่รอดพ้นสายตา',
    unlockCondition: 'สะสมตุ๊กตา 3D ไม่ซ้ำแบบครบ 5 แบบ',
    rule: { metric: 'collectedCount', target: 5 },
    c1: '#ff85d8',
    c2: '#ff6685',
    glow: '#ff5eb8',
    bg: 'rgba(54, 14, 40, 0.92)',
    effect: 'neon-prism',
  },
  {
    id: 'title-arcade-boss',
    name: 'บอสใหญ่แห่งเกมเซนเตอร์',
    en: 'Arcade Center Boss',
    tier: 'cool',
    icon: '🕹️',
    desc: 'เจ้าของสถิติสูงสุดประจำตู้ Lucky Claw 3D',
    unlockCondition: 'กดคีบตุ๊กตาสะสมครบ 15 ครั้ง',
    rule: { metric: 'totalGrabs', target: 15 },
    c1: '#70ffea',
    c2: '#ff82e2',
    glow: '#52ffe5',
    bg: 'rgba(18, 22, 52, 0.94)',
    effect: 'neon-cyber',
  },
  {
    id: 'title-frost-blade',
    name: 'คมกรงเล็บน้ำแข็งนิรันดร์',
    en: 'Glacier Grip Virtuoso',
    tier: 'cool',
    icon: '❄️',
    desc: 'ใจนิ่งเยือกเย็นดุจหิมะ แม้ในจังหวะลุ้นระทึก',
    unlockCondition: 'คีบตุ๊กตาติดมือต่อเนื่อง 2 ครั้งติดกัน',
    rule: { metric: 'maxWinStreak', target: 2 },
    c1: '#bdf7ff',
    c2: '#7ab8ff',
    glow: '#8ceeff',
    bg: 'rgba(14, 34, 58, 0.94)',
    effect: 'neon-frost',
  },

  // Quirky & Unforgettable (7)
  {
    id: 'title-shrine-legend',
    name: 'ตัวตึงศาลเจ้าซากุระ',
    en: 'Sakura Shrine Legend',
    tier: 'quirky',
    icon: '⛩️',
    desc: 'ใครเดินผ่านหน้าตู้เป็นต้องหันมามองความตึง',
    unlockCondition: 'ปลดล็อกเริ่มต้นทันทีเมื่อเข้าเล่น Lucky Claw 3D',
    rule: { metric: 'starter', target: 1 },
    c1: '#ff6680',
    c2: '#ffe169',
    glow: '#ff4d6d',
    bg: 'rgba(52, 12, 26, 0.94)',
    effect: 'neon-starlight',
  },
  {
    id: 'title-plush-whisperer',
    name: 'มนุษย์ผู้คุยกับตุ๊กตารู้เรื่อง',
    en: 'Certified Plush Whisperer',
    tier: 'quirky',
    icon: '🧸',
    desc: 'ตุ๊กตาในตู้กระซิบบอกเองว่าอยากกลับบ้านด้วย',
    unlockCondition: 'คีบตุ๊กตา 3D ติดมือครั้งแรก (1 ครั้ง)',
    rule: { metric: 'totalWins', target: 1 },
    c1: '#ffd485',
    c2: '#ff96c2',
    glow: '#ffba6b',
    bg: 'rgba(48, 22, 42, 0.92)',
    effect: 'neon-sakura',
  },
  {
    id: 'title-coin-maniac',
    name: 'เจ้าพ่อหยอดเหรียญไม่หยุด',
    en: 'Unstoppable Coin Dropper',
    tier: 'quirky',
    icon: '🎰',
    desc: 'เสียงกริ๊งของเหรียญคือดนตรีที่ไพเราะที่สุดในโลก',
    unlockCondition: 'กดหยอดเหรียญสะสมครบ 5 เหรียญ',
    rule: { metric: 'totalCoins', target: 5 },
    c1: '#ffe866',
    c2: '#7dff9e',
    glow: '#ffd942',
    bg: 'rgba(34, 34, 12, 0.92)',
    effect: 'neon-flare',
  },
  {
    id: 'title-typhoon-luck',
    name: 'นักดูดดวงระดับพายุไต้ฝุ่น',
    en: 'Typhoon-Class Luck Vacuum',
    tier: 'quirky',
    icon: '🌪️',
    desc: 'ดูดความโชคดีทั้งตำบลมารวมไว้ที่ปลายนิ้วเดียว',
    unlockCondition: 'คีบตุ๊กตาติดมือสะสมครบ 8 ครั้ง',
    rule: { metric: 'totalWins', target: 8 },
    c1: '#73ffcf',
    c2: '#a68cff',
    glow: '#57ffba',
    bg: 'rgba(16, 36, 46, 0.94)',
    effect: 'neon-aurora',
  },
  {
    id: 'title-slip-survivor',
    name: 'ผู้รอดชีวิตจากขาคีบหลุดมือ',
    en: 'Claw Slip Survivor',
    tier: 'quirky',
    icon: '💫',
    desc: 'หัวใจแกร่งดุจเพชร เคยเห็นน้องหล่นต่อหน้ามาแล้วแต่ไม่เคยท้อ',
    unlockCondition: 'คีบพลาดหลุดมือสะสมครบ 3 ครั้ง',
    rule: { metric: 'totalMisses', target: 3 },
    c1: '#ff9466',
    c2: '#ff70c8',
    glow: '#ff7d5c',
    bg: 'rgba(50, 18, 28, 0.92)',
    effect: 'neon-blaze',
  },
  {
    id: 'title-3d-devotee',
    name: 'ทาสตุ๊กตา 3D ตลอดกาล',
    en: 'Forever 3D Plush Devotee',
    tier: 'quirky',
    icon: '🩷',
    desc: 'หมุนซูมน้องครบ 360° วันละสามเวลาหลังอาหาร',
    unlockCondition: 'เปิดดูโมเดลตุ๊กตา 3D แบบเต็มจอครบ 3 ครั้ง',
    rule: { metric: 'inspections', target: 3 },
    c1: '#ff9ee6',
    c2: '#99ecff',
    glow: '#ff80dc',
    bg: 'rgba(46, 18, 56, 0.92)',
    effect: 'neon-prism',
  },
  {
    id: 'title-cyber-mystic',
    name: 'กูรูสายมูแห่งโลกไซเบอร์',
    en: 'Cyber Mystic Guru',
    tier: 'quirky',
    icon: '🔮',
    desc: 'เช็กสีมงคล เลขนำโชค และคำทำนายครบก่อนออกจากบ้าน',
    unlockCondition: 'คีบรับคำทำนายไม่ซ้ำหมวดครบ 3 หมวด',
    rule: { metric: 'categoriesWonCount', target: 3 },
    c1: '#c285ff',
    c2: '#5effb8',
    glow: '#b06eff',
    bg: 'rgba(28, 12, 54, 0.94)',
    effect: 'neon-plasma',
  },
];

export function getTitleById(id: string): PlayerTitle {
  return TITLES_CATALOG.find((t) => t.id === id) || getTitleByIdFallback();
}

function getTitleByIdFallback(): PlayerTitle {
  return (
    TITLES_CATALOG.find((t) => t.id === DEFAULT_STARTER_TITLE_ID) || TITLES_CATALOG[0]
  );
}

export function evaluateTitleUnlock(
  title: PlayerTitle,
  stats: PlayerProgressStats,
  unlockedOtherCount = 0
): TitleUnlockStatus {
  const { metric, target, altDollId, altTarget } = title.rule;
  let current = 0;
  let unlocked = false;

  switch (metric) {
    case 'starter':
      current = 1;
      unlocked = true;
      break;
    case 'totalCoins':
      current = stats.totalCoins;
      unlocked = current >= target;
      break;
    case 'totalGrabs':
      current = stats.totalGrabs;
      unlocked = current >= target;
      break;
    case 'totalWins':
      current = stats.totalWins;
      unlocked = current >= target;
      break;
    case 'totalMisses':
      current = stats.totalMisses;
      unlocked = current >= target;
      break;
    case 'maxWinStreak':
      current = stats.maxWinStreak;
      unlocked = current >= target;
      break;
    case 'specialCount':
      current = stats.specialCount;
      unlocked = current >= target;
      break;
    case 'deityWins':
      current = stats.deityWins;
      unlocked = current >= target;
      break;
    case 'specialOrDeity':
      current = stats.specialCount + stats.deityWins;
      unlocked = current >= target;
      break;
    case 'collectedCount':
      current = stats.collectedIds.length;
      unlocked = current >= target;
      break;
    case 'rareOrEpicCollected':
      current = stats.collectedRareOrEpicCount;
      unlocked = current >= target;
      break;
    case 'collectedDeityCount':
      current = stats.collectedDeityCount;
      unlocked = current >= target;
      break;
    case 'triedSkinsCount':
      current = stats.triedSkinIds.length;
      unlocked = current >= target;
      break;
    case 'restocks':
      current = stats.restocks;
      unlocked = current >= target;
      break;
    case 'inspections':
      current = stats.inspections;
      unlocked = current >= target;
      break;
    case 'categoriesWonCount':
      current = stats.categoriesWon.length;
      unlocked = current >= target;
      break;
    case 'dollOrCollected': {
      const hasDoll = Boolean(altDollId && stats.collectedIds.includes(altDollId));
      current = hasDoll ? target : stats.collectedIds.length;
      unlocked = hasDoll || stats.collectedIds.length >= target;
      break;
    }
    case 'dollOrStreak': {
      const hasDoll = Boolean(altDollId && stats.collectedIds.includes(altDollId));
      current = hasDoll ? target : stats.maxWinStreak;
      unlocked = hasDoll || stats.maxWinStreak >= target;
      break;
    }
    case 'unlockedOrDeities': {
      const byDeities = Boolean(altTarget && stats.collectedDeityCount >= altTarget);
      current = byDeities ? target : unlockedOtherCount;
      unlocked = byDeities || unlockedOtherCount >= target;
      break;
    }
  }

  const clamped = Math.min(current, target);
  return {
    unlocked,
    current: clamped,
    target,
    progressText: unlocked ? 'ปลดล็อกแล้ว ✓' : `ความคืบหน้า ${clamped} / ${target}`,
  };
}

export function computeUnlockedTitleIds(stats: PlayerProgressStats): Set<string> {
  const unlocked = new Set<string>();
  // Pass 1: evaluate all non-meta titles
  TITLES_CATALOG.forEach((t) => {
    if (t.rule.metric !== 'unlockedOrDeities') {
      if (evaluateTitleUnlock(t, stats, 0).unlocked) {
        unlocked.add(t.id);
      }
    }
  });
  // Pass 2: evaluate meta titles (e.g. unlockedOrDeities)
  const otherCount = unlocked.size;
  TITLES_CATALOG.forEach((t) => {
    if (t.rule.metric === 'unlockedOrDeities') {
      if (evaluateTitleUnlock(t, stats, otherCount).unlocked) {
        unlocked.add(t.id);
      }
    }
  });
  return unlocked;
}
