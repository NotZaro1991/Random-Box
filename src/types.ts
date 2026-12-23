export type FortuneCategory = 'all' | 'love' | 'work' | 'money' | 'mind';
export type FortuneLevel = 'good' | 'neutral' | 'caution' | 'special';
export type SpecialFortuneType =
  | 'Lucky Day'
  | 'Golden Moment'
  | 'Mystery Message'
  | 'Secret Wish'
  | 'Deity Oracle';

export interface LuckyColor {
  name: string;
  hex: string;
}

export interface FortuneRecord {
  id: string;
  category: FortuneCategory;
  level: FortuneLevel;
  specialType: SpecialFortuneType | null;
  title: string;
  message: string;
  guidance: string;
  enabled: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface DrawnFortune extends FortuneRecord {
  luckyColor: LuckyColor;
  luckyNumber: string;
  luckyTime: string;
  luckyItem: string;
  deepInsight: string;
  isDeityOracle?: boolean;
  deityName?: string;
}

export interface DeityFortuneRecord {
  id: string;
  deityId: string;
  category: FortuneCategory;
  title: string;
  message: string;
  deepInsight: string;
  guidance: string;
  luckyColor: LuckyColor;
  luckyTime: string;
  luckyItem: string;
}

export interface FortuneSummary {
  total: number;
  enabled: number;
  disabled: number;
  byCategory: Record<FortuneCategory, number>;
  byLevel: Record<FortuneLevel, number>;
}

export interface FortuneFilter {
  category?: string;
  level?: string;
  specialType?: string;
  status?: string;
  q?: string;
}

export interface FortuneInput {
  category?: string;
  level?: string;
  specialType?: string | null;
  title?: string;
  message?: string;
  guidance?: string;
  enabled?: boolean;
  _existingLevel?: FortuneLevel;
}

export interface FortuneLevelMeta {
  label: string;
  desc: string;
  tone: string;
  icon: string;
}

export interface MissMessage {
  title: string;
  message: string;
  tip: string;
}

export type DollSeriesId =
  | 'all'
  | 'cute-fantasy'
  | 'magical-mythical'
  | 'animal-friends'
  | 'sweet-food'
  | 'rare-legendary';

export type DollRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythical';

export type DollAnimState = 'idle' | 'happy' | 'shy' | 'surprise' | 'grab';

export type DollVoiceEvent =
  | 'greet'
  | 'happy'
  | 'laugh'
  | 'shy'
  | 'surprise'
  | 'grab'
  | 'win'
  | 'miss';

export type DollVoiceTimbre =
  | 'bunny'
  | 'cat'
  | 'bear'
  | 'puppy'
  | 'fox'
  | 'angel'
  | 'dragon'
  | 'phoenix'
  | 'wizard'
  | 'mermaid'
  | 'monster'
  | 'griffin'
  | 'fairy'
  | 'tiger'
  | 'penguin'
  | 'elephant'
  | 'koala'
  | 'sweet'
  | 'ghost'
  | 'unicorn'
  | 'whale'
  | 'cosmic';

export interface DollVoiceProfile {
  timbre: DollVoiceTimbre;
  basePitch: number;
  energy: number;
  catchphrase: string;
}

export interface DollRarityMeta {
  label: string;
  en: string;
  desc: string;
  tone: string;
  color: string;
  glow: string;
}

export interface DollSeries {
  id: DollSeriesId;
  label: string;
  en: string;
}

export interface DollPalette {
  primary: string;
  secondary: string;
  belly: string;
  innerEar: string;
  cheek: string;
  nose: string;
  eye: string;
  accent: string;
  accent2: string;
  crystal?: boolean;
  metallic?: boolean;
  emissive?: string;
}

export interface DollSpec {
  id: string;
  name: string;
  en: string;
  series: Exclude<DollSeriesId, 'all'>;
  emoji: string;
  tagline: string;
  personality: string;
  luckyTrait: string;
  lore?: string;
  deityDomain?: string;
  auraColor?: string;
  rarity: DollRarity;
  catchRate: number;
  sizeScale: number;
  archetype: string;
  voice: DollVoiceProfile;
  hoverEmojis: string[];
  palette: DollPalette;
  glbUrl?: string;
}

export interface FloatingEmojiEvent {
  emoji: string;
  xPercent: number;
  yPercent: number;
  doll: DollSpec;
  mood: DollAnimState | 'miss' | 'win';
}

export interface CabinetSkin {
  id: string;
  name: string;
  en: string;
  tagline: string;
  swatch: [string, string, string];
  css: {
    topBg: string;
    bodyBg: string;
    panelBg: string;
    borderColor: string;
    insetLight: string;
    insetDark: string;
    marqueeBg: string;
    marqueeBorder: string;
    marqueeText: string;
    marqueeGlow: string;
    glassBorder: string;
    doorBg: string;
    doorBorder: string;
    feetColor: string;
    cabinetGlow: string;
  };
  scene3d: {
    ledPrimary: number;
    ledSecondary: number;
    shelfColor: number;
    trimColor: number;
    lanternColor: number;
    chuteColor: number;
    floorA: string;
    floorB: string;
  };
}

export type TitleTier = 'mythic' | 'rare' | 'cool' | 'quirky';

export type TitleNeonEffect =
  | 'neon-prism'
  | 'neon-flare'
  | 'neon-cyber'
  | 'neon-starlight'
  | 'neon-aurora'
  | 'neon-blaze'
  | 'neon-frost'
  | 'neon-royal'
  | 'neon-plasma'
  | 'neon-sakura';

export type TitleUnlockMetric =
  | 'starter'
  | 'totalCoins'
  | 'totalGrabs'
  | 'totalWins'
  | 'totalMisses'
  | 'maxWinStreak'
  | 'specialCount'
  | 'deityWins'
  | 'specialOrDeity'
  | 'collectedCount'
  | 'rareOrEpicCollected'
  | 'collectedDeityCount'
  | 'triedSkinsCount'
  | 'restocks'
  | 'inspections'
  | 'categoriesWonCount'
  | 'dollOrCollected'
  | 'dollOrStreak'
  | 'unlockedOrDeities';

export interface TitleUnlockRule {
  metric: TitleUnlockMetric;
  target: number;
  altDollId?: string;
  altTarget?: number;
}

export interface PlayerProgressStats {
  totalCoins: number;
  totalGrabs: number;
  totalWins: number;
  totalMisses: number;
  currentWinStreak: number;
  maxWinStreak: number;
  specialCount: number;
  deityWins: number;
  restocks: number;
  inspections: number;
  triedSkinIds: string[];
  categoriesWon: FortuneCategory[];
  collectedIds: string[];
  collectedRareOrEpicCount: number;
  collectedDeityCount: number;
}

export interface TitleUnlockStatus {
  unlocked: boolean;
  current: number;
  target: number;
  progressText: string;
}

export interface PlayerTitle {
  id: string;
  name: string;
  en: string;
  tier: TitleTier;
  icon: string;
  desc: string;
  unlockCondition: string;
  rule: TitleUnlockRule;
  c1: string;
  c2: string;
  glow: string;
  bg: string;
  effect: TitleNeonEffect;
}

export type GrabEffectPhase = 'during' | 'win' | 'miss';

export type ToneNote = [number, number, number, OscillatorType?, number?];

export interface GrabEffectDef {
  id: string;
  phase: GrabEffectPhase;
  name: string;
  icon: string;
  primaryColor: string;
  secondaryColor: string;
  hex3d: number;
  cabinetShake?: boolean;
  sfx: ToneNote[];
}

export interface ReadingHistoryEntry {
  id: string;
  fortuneId: string;
  date: string;
  category: FortuneCategory;
  level: FortuneLevel;
  specialType: SpecialFortuneType | null;
  dollId: string;
  dollName: string;
  dollEmoji: string;
  title: string;
  message: string;
  guidance: string;
  luckyColor: LuckyColor;
  luckyNumber: string;
  luckyTime?: string;
  luckyItem?: string;
  deepInsight?: string;
}

export interface BgmState {
  playing: boolean;
  enabled: boolean;
  awaitingGesture: boolean;
  volume: number;
}

export interface BgmController {
  init: () => void;
  play: () => Promise<boolean>;
  pause: () => void;
  toggle: () => Promise<boolean>;
  setVolume: (nextVol: number) => void;
  getState: () => BgmState;
}

export type GrabPhase = 'move' | 'descend' | 'grip' | 'lift' | 'carry' | 'win' | 'slip';

export interface GrabOutcome {
  caught: boolean;
  doll: DollSpec;
}
