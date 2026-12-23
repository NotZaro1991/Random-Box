import { DOLL_CATALOG, DOLL_SERIES, RARITY_META, getDollById } from './dollCatalog';
import { DEITY_DOLLS, DEITY_FORTUNES, drawDeityFortune } from './deityData';
import { CABINET_SKINS, getCabinetSkinById } from './cabinetSkins';
import {
  DEFAULT_STARTER_TITLE_ID,
  TITLES_CATALOG,
  TITLE_TIER_META,
  computeUnlockedTitleIds,
  evaluateTitleUnlock,
  getTitleById,
} from './titlesCatalog';
import {
  CATEGORY_LABELS,
  LEVEL_META,
  pickMissMessage,
  getFortuneSummary,
  drawFortune,
} from './fortunes';
import { ClawMachine3D } from './clawScene3d';
import { DollInspector3D } from './inspector3d';
import { startSakuraEffect } from './sakura';
import { initAdminPanel } from './adminPanel';
import { createBgmPlayer } from './bgm';
import { initLoftTicker } from './loftTicker';
import { GrabEffectsEngine } from './grabEffects';
import { dollAudio } from './dollAudio';
import type {
  BgmState,
  DollAnimState,
  DollSeriesId,
  DollSpec,
  DollVoiceEvent,
  DrawnFortune,
  FloatingEmojiEvent,
  FortuneCategory,
  FortuneSummary,
  GrabEffectDef,
  PlayerProgressStats,
  TitleTier,
  ToneNote,
} from './types';

type ToneSpec = ToneNote;

interface StoredReading extends DrawnFortune {
  dollId: string;
  dollName: string;
  emoji: string;
  time: string;
}

type ReadingPanelMode = 'empty' | 'unboxing' | 'miss' | 'result';

function $<T extends HTMLElement = HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing required element: ${selector}`);
  return el;
}

const STORAGE_HISTORY = 'lucky-claw-history-v3';
const STORAGE_COLLECTION = 'lucky-claw-collection-v3';
const STORAGE_COUNTS = 'lucky-claw-counts-v3';
const STORAGE_SKIN = 'lucky-claw-skin-v1';
const STORAGE_TITLE = 'lucky-claw-title-v1';
const STORAGE_PROGRESS = 'lucky-claw-progress-v1';
const MAX_CREDITS = 99;

// Start falling sakura petals over shrine neon background
startSakuraEffect(document.querySelector<HTMLCanvasElement>('#sakuraCanvas'));

// Initialize top neon ticker bar ("loft bar Rama 5" + 30 random blessings)
const loftTicker = initLoftTicker($('#loftTickerTrack'));

// App state
let selectedCategory: FortuneCategory = 'all';
let selectedSeries: DollSeriesId = 'all';
let selectedSkinId = CABINET_SKINS[0].id;
let selectedTitleId = DEFAULT_STARTER_TITLE_ID;
let selectedTitleTier: 'all' | 'unlocked' | TitleTier = 'all';
let selectedCodexDeityId = DEITY_DOLLS[0].id;
let busy = false;
let credits = 0;
let currentReading: StoredReading | null = null;
let currentModalDoll: DollSpec | null = null;
let history: StoredReading[] = [];
const recentFortuneIdsByCat: Partial<Record<FortuneCategory, string[]>> = {};
let recentDeityFortuneIds: string[] = [];
const collectedIds = new Set<string>();
const collectedCounts: Record<string, number> = {};
let attempts = 0;
let wins = 0;
let toastTimer: number | undefined;
let coinFlashTimer: number | undefined;
let fxBannerTimer: number | undefined;
let shakeTimer: number | undefined;
let clearConfirmArmed = false;

const progressStats: PlayerProgressStats = {
  totalCoins: 0,
  totalGrabs: 0,
  totalWins: 0,
  totalMisses: 0,
  currentWinStreak: 0,
  maxWinStreak: 0,
  specialCount: 0,
  deityWins: 0,
  restocks: 0,
  inspections: 0,
  triedSkinIds: [CABINET_SKINS[0].id],
  categoriesWon: [],
  collectedIds: [],
  collectedRareOrEpicCount: 0,
  collectedDeityCount: 0,
};

let unlockedTitleIds = new Set<string>([DEFAULT_STARTER_TITLE_ID]);

function syncDerivedProgressStats(): void {
  const ids = Array.from(collectedIds);
  progressStats.collectedIds = ids;
  let rareOrHigher = 0;
  let deityCount = 0;
  ids.forEach((id) => {
    const doll = DOLL_CATALOG.find((d) => d.id === id);
    if (!doll) return;
    if (
      doll.rarity === 'rare' ||
      doll.rarity === 'epic' ||
      doll.rarity === 'legendary' ||
      doll.rarity === 'mythical'
    ) {
      rareOrHigher += 1;
    }
    if (doll.rarity === 'mythical') {
      deityCount += 1;
    }
  });
  progressStats.collectedRareOrEpicCount = rareOrHigher;
  progressStats.collectedDeityCount = deityCount;
  if (!progressStats.triedSkinIds.includes(selectedSkinId)) {
    progressStats.triedSkinIds.push(selectedSkinId);
  }
}

// Load persisted player state
try {
  const savedHist: unknown = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || '[]');
  if (Array.isArray(savedHist)) {
    history = savedHist
      .filter(
        (h): h is StoredReading =>
          Boolean(h) &&
          typeof h === 'object' &&
          typeof (h as StoredReading).title === 'string' &&
          typeof (h as StoredReading).guidance === 'string'
      )
      .slice(0, 80);
  }
  const savedCol: unknown = JSON.parse(localStorage.getItem(STORAGE_COLLECTION) || '[]');
  if (Array.isArray(savedCol)) {
    savedCol.forEach((id) => {
      if (typeof id === 'string' && DOLL_CATALOG.some((d) => d.id === id)) {
        collectedIds.add(id);
      }
    });
  }
  const savedCounts: unknown = JSON.parse(localStorage.getItem(STORAGE_COUNTS) || '{}');
  if (savedCounts && typeof savedCounts === 'object') {
    Object.entries(savedCounts as Record<string, unknown>).forEach(([id, val]) => {
      const n = Number(val);
      if (DOLL_CATALOG.some((d) => d.id === id) && Number.isFinite(n) && n > 0) {
        collectedCounts[id] = Math.floor(n);
        collectedIds.add(id);
      }
    });
  }
  collectedIds.forEach((id) => {
    if (!collectedCounts[id]) collectedCounts[id] = 1;
  });

  const savedSkin = localStorage.getItem(STORAGE_SKIN);
  if (savedSkin && CABINET_SKINS.some((s) => s.id === savedSkin)) {
    selectedSkinId = savedSkin;
  }
  const savedTitle = localStorage.getItem(STORAGE_TITLE);
  if (savedTitle && TITLES_CATALOG.some((t) => t.id === savedTitle)) {
    selectedTitleId = savedTitle;
  }

  const savedProg: unknown = JSON.parse(localStorage.getItem(STORAGE_PROGRESS) || 'null');
  if (savedProg && typeof savedProg === 'object') {
    const p = savedProg as Partial<PlayerProgressStats>;
    progressStats.totalCoins = Math.max(0, Number(p.totalCoins) || 0);
    progressStats.totalGrabs = Math.max(0, Number(p.totalGrabs) || 0);
    progressStats.totalWins = Math.max(0, Number(p.totalWins) || 0);
    progressStats.totalMisses = Math.max(0, Number(p.totalMisses) || 0);
    progressStats.currentWinStreak = Math.max(0, Number(p.currentWinStreak) || 0);
    progressStats.maxWinStreak = Math.max(0, Number(p.maxWinStreak) || 0);
    progressStats.specialCount = Math.max(0, Number(p.specialCount) || 0);
    progressStats.deityWins = Math.max(0, Number(p.deityWins) || 0);
    progressStats.restocks = Math.max(0, Number(p.restocks) || 0);
    progressStats.inspections = Math.max(0, Number(p.inspections) || 0);
    if (Array.isArray(p.triedSkinIds)) {
      progressStats.triedSkinIds = Array.from(
        new Set(p.triedSkinIds.filter((s): s is string => typeof s === 'string' && CABINET_SKINS.some((k) => k.id === s)))
      );
    }
    if (Array.isArray(p.categoriesWon)) {
      const validCats: FortuneCategory[] = ['all', 'love', 'work', 'money', 'mind'];
      progressStats.categoriesWon = Array.from(
        new Set(p.categoriesWon.filter((c): c is FortuneCategory => validCats.includes(c as FortuneCategory)))
      );
    }
  }

  // Backfill progress from existing history/collection so returning players keep earned unlocks
  if (history.length > progressStats.totalWins) {
    progressStats.totalWins = history.length;
    progressStats.totalGrabs = Math.max(progressStats.totalGrabs, history.length);
  }
  history.forEach((h) => {
    if (h.category && !progressStats.categoriesWon.includes(h.category)) {
      progressStats.categoriesWon.push(h.category);
    }
  });
} catch {
  // Ignore storage access errors
}

syncDerivedProgressStats();
unlockedTitleIds = computeUnlockedTitleIds(progressStats);
if (!unlockedTitleIds.has(selectedTitleId)) {
  selectedTitleId = DEFAULT_STARTER_TITLE_ID;
}

// Procedural Web Audio sound effects & doll voices (routed through dollAudio engine)
function playToneSequence(notes: ToneSpec[]): void {
  dollAudio.playToneSequence(notes);
}

function spawnFloatingEmoji(
  container: HTMLElement,
  emoji: string,
  xPercent = 50,
  yPercent = 45
): void {
  const el = document.createElement('span');
  el.className = 'floating-emoji';
  el.textContent = emoji;
  el.style.left = `${xPercent}%`;
  el.style.top = `${yPercent}%`;
  el.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 34)}px`);
  container.append(el);
  window.setTimeout(() => {
    el.remove();
  }, 1400);
}

function animStateToVoiceEvent(state: DollAnimState): DollVoiceEvent {
  if (state === 'happy') return 'happy';
  if (state === 'shy') return 'shy';
  if (state === 'surprise') return 'surprise';
  if (state === 'grab') return 'grab';
  return 'greet';
}

function toast(msg: string): void {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2600);
}

function updateSummaryBadges(summary: FortuneSummary | null | undefined): void {
  if (!summary) return;
  const activeCount = summary.enabled ?? summary.total ?? 700;
  $('#fortuneCountLabel').textContent = `เลือก 1 หมวด · ${activeCount} + ระดับเทพ 30 คำทำนาย`;
}

function updateCollectionProgressUi(): void {
  const count = collectedIds.size;
  const total = DOLL_CATALOG.length;
  const pct = Math.round((count / Math.max(1, total)) * 100);
  $('#collectionCount').textContent = `${count}/${total}`;
  $('#catalogProgress').textContent = `สะสมแล้ว ${count} / ${total} แบบ`;
  $('#catalogProgressPct').textContent = `${pct}%`;
  $('#catalogProgressBar').style.width = `${pct}%`;

  const completedSeries = DOLL_SERIES.filter((s) => s.id !== 'all').filter((s) => {
    const items = DOLL_CATALOG.filter((d) => d.series === s.id);
    return items.length > 0 && items.every((d) => collectedIds.has(d.id));
  });

  const banner = $('#collectionCompleteBanner');
  if (count === total) {
    banner.textContent =
      '🏆 สุดยอดตำนาน! คุณสะสมตุ๊กตา 3D ครบทั้งหมด 35 / 35 แบบ (100%) ครบทั้ง 5 คอลเลกชันแล้ว!';
    banner.classList.remove('hidden');
  } else if (completedSeries.length > 0) {
    const names = completedSeries.map((s) => s.en).join(' · ');
    banner.textContent = `🎉 สะสมครบคอลเลกชันแล้ว (${completedSeries.length}/5): ${names}`;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function saveState(): void {
  syncDerivedProgressStats();
  try {
    localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history));
    localStorage.setItem(STORAGE_COLLECTION, JSON.stringify(Array.from(collectedIds)));
    localStorage.setItem(STORAGE_COUNTS, JSON.stringify(collectedCounts));
    localStorage.setItem(STORAGE_SKIN, selectedSkinId);
    localStorage.setItem(STORAGE_TITLE, selectedTitleId);
    localStorage.setItem(STORAGE_PROGRESS, JSON.stringify(progressStats));
  } catch {
    // Ignore storage quota errors
  }
  updateCollectionProgressUi();
}

function updateTitleUnlockSummary(): void {
  const el = document.querySelector<HTMLElement>('#titleUnlockSummary');
  if (!el) return;
  el.textContent = `ปลดล็อกแล้ว ${unlockedTitleIds.size} / ${TITLES_CATALOG.length} ฉายา · ทำตามเงื่อนไขเพื่อปลดล็อกและติดป้ายบนตู้คีบได้ทันที`;
}

function checkTitleUnlocks(announce = true): void {
  syncDerivedProgressStats();
  const nextUnlocked = computeUnlockedTitleIds(progressStats);
  const newlyUnlocked: string[] = [];
  nextUnlocked.forEach((id) => {
    if (!unlockedTitleIds.has(id)) {
      newlyUnlocked.push(id);
    }
  });
  unlockedTitleIds = nextUnlocked;
  saveState();
  updateTitleUnlockSummary();

  if (announce && newlyUnlocked.length > 0) {
    const first = getTitleById(newlyUnlocked[0]);
    playToneSequence([
      [659, 0, 0.1, 'triangle', 0.06],
      [880, 0.08, 0.12, 'sine', 0.065],
      [1174, 0.16, 0.16, 'triangle', 0.07],
      [1318, 0.24, 0.24, 'sine', 0.065],
    ]);
    const extra = newlyUnlocked.length > 1 ? ` (+ อีก ${newlyUnlocked.length - 1} ฉายา)` : '';
    toast(`🏆 ปลดล็อกฉายาใหม่: "${first.icon} ${first.name}"${extra}! คลิกป้ายฉายาเพื่อสวมใส่`);
  }

  const dlg = document.querySelector<HTMLDialogElement>('#titleDialog');
  if (dlg && dlg.open) {
    renderTitleTierTabs();
    renderTitleDialogGrid();
  }
}

function updateSessionStats(): void {
  $('#sessionStats').textContent = `คีบได้ ${wins} / ${attempts} ครั้ง`;
}

function updateTargetOddsLabel(dollSpec: DollSpec | null): void {
  if (dollSpec) {
    const rarityLabel = RARITY_META[dollSpec.rarity].label;
    $('#targetOddsLabel').textContent =
      `เล็งอยู่: ${dollSpec.name} · โอกาส ${dollSpec.catchRate}% (${rarityLabel})`;
  } else {
    $('#targetOddsLabel').textContent = 'โอกาสคีบเฉพาะตัว 5%–70%';
  }
}

function updateCoinUi(): void {
  const coinBtn = $<HTMLButtonElement>('#insertCoin');
  const grabBtn = $<HTMLButtonElement>('#grab');
  $('#coinCredits').textContent = `เครดิต ${credits}`;
  coinBtn.classList.toggle('has-credits', credits > 0);
  grabBtn.classList.toggle('needs-coin', credits < 1);
  if (!busy) {
    $('#grabLabel').textContent = credits > 0 ? 'คีบตุ๊กตา' : 'หยอดเหรียญก่อนคีบ';
  }
}

function insertCoin(): void {
  if (credits >= MAX_CREDITS) {
    toast(`เครดิตเต็มสูงสุด ${MAX_CREDITS} เหรียญแล้ว กดคีบตุ๊กตาได้เลย!`);
    return;
  }
  credits += 1;
  updateCoinUi();

  const coinBtn = $<HTMLButtonElement>('#insertCoin');
  coinBtn.classList.remove('coin-nudge');
  coinBtn.classList.add('is-inserted');
  window.clearTimeout(coinFlashTimer);
  coinFlashTimer = window.setTimeout(() => coinBtn.classList.remove('is-inserted'), 320);

  playToneSequence([
    [1318, 0, 0.08, 'triangle', 0.06],
    [1760, 0.06, 0.14, 'sine', 0.065],
    [2093, 0.12, 0.18, 'sine', 0.05],
  ]);

  if (!busy) {
    const selected = clawMachine.getSelectedDoll();
    $('#machineStatus').textContent = selected
      ? `หยอดเหรียญแล้ว (${credits} เครดิต) · พร้อมคีบ ${selected.name}!`
      : `หยอดเหรียญแล้ว (${credits} เครดิต) · พร้อมคีบตุ๊กตา!`;
  }
  toast(`หยอดเหรียญสำเร็จ! มีเครดิต ${credits} เหรียญ พร้อมคีบแล้ว`);
  progressStats.totalCoins += 1;
  checkTitleUnlocks(true);
}

function nudgeInsertCoin(): void {
  const coinBtn = $<HTMLButtonElement>('#insertCoin');
  coinBtn.classList.remove('coin-nudge');
  void coinBtn.offsetWidth;
  coinBtn.classList.add('coin-nudge');
  playToneSequence([
    [392, 0, 0.1, 'triangle', 0.05],
    [330, 0.09, 0.14, 'triangle', 0.05],
  ]);
  $('#machineStatus').textContent = 'กรุณากดปุ่มหยอดเหรียญ (ฟรี) ก่อนเริ่มคีบ!';
  toast('กรุณากดปุ่ม "หยอดเหรียญ" ที่หน้าตู้ก่อนคีบตุ๊กตา (หยอดฟรีไม่จำกัด)');
  coinBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  coinBtn.focus({ preventScroll: true });
}

function updateSoundButton(): void {
  const on = dollAudio.isEnabled();
  const volPct = Math.round(dollAudio.getVolume() * 100);
  const btn = $<HTMLButtonElement>('#sound');
  btn.setAttribute('aria-pressed', String(on));
  btn.title = on ? 'ปิดเสียงตุ๊กตาและเอฟเฟกต์' : 'เปิดเสียงตุ๊กตาและเอฟเฟกต์';
  btn.setAttribute('aria-label', btn.title);
  const waves = btn.querySelector('.soundwaves');
  if (waves) {
    waves.setAttribute('d', on ? 'M17 9q3 3 0 6M20 6q6 6 0 12' : 'm17 9 4 6m0-6-4 6');
  }
  const volInput = document.querySelector<HTMLInputElement>('#sfxVolume');
  const volVal = document.querySelector<HTMLElement>('#sfxVolValue');
  const statusEl = document.querySelector<HTMLElement>('#sfxStatusText');
  if (volInput) volInput.value = String(volPct);
  if (volVal) volVal.textContent = `${volPct}%`;
  if (statusEl) statusEl.textContent = on ? 'เปิดเสียงอยู่' : 'ปิดเสียงชั่วคราว';
}

const emojiOverlay = $('#emojiOverlay');
const inlineEmojiOverlay = $('#inlineEmojiOverlay');
const modalEmojiOverlay = $('#modalEmojiOverlay');

// Initialize 3D Claw Machine
const clawMachine = new ClawMachine3D($('#clawCanvasMount'), {
  onSelectDoll: (dollSpec, _index, emojiEvent) => {
    const rarityLabel = RARITY_META[dollSpec.rarity].label;
    $('#aimBanner').textContent =
      `กำลังเล็ง: ${dollSpec.emoji} ${dollSpec.name} · โอกาสคีบ ${dollSpec.catchRate}% (${rarityLabel}) · "${dollSpec.voice.catchphrase}"`;
    updateTargetOddsLabel(dollSpec);
    dollAudio.playDollVoice(
      dollSpec,
      emojiEvent?.mood === 'shy' ? 'shy' : 'happy'
    );
  },
  onHoverDoll: (dollSpec, emojiEvent: FloatingEmojiEvent) => {
    const voiceEv: DollVoiceEvent =
      emojiEvent.mood === 'shy'
        ? 'shy'
        : emojiEvent.mood === 'surprise'
          ? 'surprise'
          : 'greet';
    dollAudio.playDollVoice(dollSpec, voiceEv);
  },
  onEmojiEvent: (ev: FloatingEmojiEvent) => {
    spawnFloatingEmoji(emojiOverlay, ev.emoji, ev.xPercent, ev.yPercent);
  },
});

// Initialize 30 Randomized Grab Effects Engine (10 during / 10 win / 10 miss)
const grabFx = new GrabEffectsEngine($<HTMLCanvasElement>('#grabFxCanvas'));

function showGrabEffectBanner(fx: GrabEffectDef): void {
  const banner = $('#grabFxBanner');
  const phaseLabel =
    fx.phase === 'during'
      ? 'เอฟเฟกต์ระหว่างคีบ'
      : fx.phase === 'win'
        ? 'เอฟเฟกต์คีบติด'
        : 'เอฟเฟกต์คีบไม่ติด';
  banner.textContent = `${fx.icon} ${phaseLabel}: ${fx.name}`;
  banner.style.setProperty('--fx-c1', fx.primaryColor);
  banner.style.setProperty('--fx-c2', fx.secondaryColor);
  banner.classList.remove('hidden');
  window.clearTimeout(fxBannerTimer);
  fxBannerTimer = window.setTimeout(() => {
    banner.classList.add('hidden');
  }, 1750);
}

function triggerCabinetShake(): void {
  const cab = $('#machineCabinet');
  cab.classList.remove('is-shaking');
  void cab.offsetWidth;
  cab.classList.add('is-shaking');
  window.clearTimeout(shakeTimer);
  shakeTimer = window.setTimeout(() => cab.classList.remove('is-shaking'), 460);
}

// Lazy-initialized 3D Doll Inspectors
let inlineInspector: DollInspector3D | null = null;
let modalInspector: DollInspector3D | null = null;

function ensureInlineInspector(): DollInspector3D {
  if (!inlineInspector) {
    inlineInspector = new DollInspector3D($('#inlineViewerMount'), {
      background: '#faf3ff',
      initialDistance: 3.15,
      onPokeDoll: (spec, mood, emoji) => {
        dollAudio.playDollVoice(spec, animStateToVoiceEvent(mood));
        spawnFloatingEmoji(inlineEmojiOverlay, emoji, 50 + (Math.random() - 0.5) * 24, 34);
      },
    });
    $('#inlineAutoRotate').setAttribute('aria-pressed', String(inlineInspector.autoRotateEnabled));
  }
  return inlineInspector;
}

function openModalViewer(dollSpec: DollSpec): void {
  currentModalDoll = dollSpec;
  const dlg = $<HTMLDialogElement>('#viewerDialog');
  const ownedCount = collectedCounts[dollSpec.id] || 0;
  const rarityLabel = RARITY_META[dollSpec.rarity].label;
  $('#modalDollName').textContent = `${dollSpec.emoji} ${dollSpec.name}`;
  $('#modalDollSub').textContent =
    `${rarityLabel} · โอกาสคีบ ${dollSpec.catchRate}% · ${dollSpec.tagline}${ownedCount > 0 ? ` · จับได้แล้ว ${ownedCount} ตัว` : ''}`;

  const loreBox = $('#modalDollLore');
  if (dollSpec.lore) {
    loreBox.classList.remove('hidden');
    $('#modalDollLoreHead').textContent = `🌟 ตำนานระดับสูง · ${dollSpec.deityDomain || dollSpec.name}`;
    $('#modalDollLoreText').textContent =
      `${dollSpec.lore} · บุคลิก: ${dollSpec.personality} · เสียงประจำตัว: "${dollSpec.voice.catchphrase}"`;
  } else {
    loreBox.classList.remove('hidden');
    $('#modalDollLoreHead').textContent = `✦ บุคลิก & พลังนำโชค · "${dollSpec.voice.catchphrase}"`;
    $('#modalDollLoreText').textContent = `${dollSpec.personality} — ${dollSpec.luckyTrait}`;
  }

  dlg.showModal();
  dollAudio.playDollVoice(dollSpec, 'greet');
  progressStats.inspections += 1;
  checkTitleUnlocks(true);

  requestAnimationFrame(() => {
    if (!modalInspector) {
      modalInspector = new DollInspector3D($('#modalViewerMount'), {
        background: '#f9f2ff',
        initialDistance: 2.95,
        onPokeDoll: (spec, mood, emoji) => {
          dollAudio.playDollVoice(spec, animStateToVoiceEvent(mood));
          spawnFloatingEmoji(modalEmojiOverlay, emoji, 50 + (Math.random() - 0.5) * 24, 34);
        },
      });
      $('#modalAutoRotate').setAttribute('aria-pressed', String(modalInspector.autoRotateEnabled));
    }
    modalInspector.resize();
    modalInspector.setDoll(dollSpec, { animatePop: true });
    spawnFloatingEmoji(modalEmojiOverlay, dollSpec.hoverEmojis[0] || '✨', 50, 32);
  });
}

function setBusy(on: boolean): void {
  busy = on;
  $<HTMLButtonElement>('#grab').disabled = on;
  $<HTMLButtonElement>('#restock').disabled = on;
  $<HTMLButtonElement>('#missTryAgain').disabled = on;
  $<HTMLButtonElement>('#missRestock').disabled = on;
  $<HTMLButtonElement>('#grabAgainBtn').disabled = on;
  document.querySelectorAll<HTMLButtonElement>('.category, .dpad-btn').forEach((b) => {
    b.disabled = on;
  });
  $('#joystick').classList.toggle('active', on);
  if (on) {
    $('#grabLabel').textContent = 'กำลังคีบ...';
  } else {
    updateCoinUi();
  }
}

function showReadingPanel(mode: ReadingPanelMode): void {
  $('#readingEmpty').classList.toggle('hidden', mode !== 'empty');
  $('#readingUnboxing').classList.toggle('hidden', mode !== 'unboxing');
  $('#readingMiss').classList.toggle('hidden', mode !== 'miss');
  $('#readingResult').classList.toggle('hidden', mode !== 'result');
}

function playGiftBoxRevealAnimation(fortune: DrawnFortune): Promise<void> {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDeity = Boolean(fortune.isDeityOracle);
  const isSpecial = fortune.level === 'special';
  $('#readingHeader').textContent = isDeity
    ? `ช่องรับของขวัญ · พรศักดิ์สิทธิ์แห่ง${fortune.deityName || 'เทพเจ้า'}!`
    : isSpecial
      ? `ช่องรับของขวัญ · พบข้อความพิเศษ ${fortune.specialType}!`
      : 'ช่องรับของขวัญ · กำลังเปิดกล่อง...';
  $('#unboxTitle').textContent = isDeity
    ? `⛩️ ปาฏิหาริย์ 5%! อัญเชิญ${fortune.deityName || 'เทพเจ้า'}สำเร็จ!`
    : isSpecial
      ? `★ ${fortune.specialType} กำลังเปิดออก!`
      : 'กำลังเปิดกล่องของขวัญ...';
  $('#unboxSub').textContent = isDeity
    ? 'แสงรัศมีแห่งเทพเจ้าและคำทำนายศักดิ์สิทธิ์กำลังปรากฏ'
    : 'ประกายแสงแห่งคำทำนายประจำวันกำลังส่องสว่าง';

  const burst = $('#sparkleBurst');
  burst.querySelectorAll<HTMLElement>('span').forEach((sp) => {
    sp.style.animation = 'none';
    void sp.offsetWidth;
    sp.style.animation = '';
  });

  $('#prizeDoor').classList.add('is-glowing');
  $('#machineCabinet').classList.add('is-celebrating');
  showReadingPanel('unboxing');

  return new Promise<void>((resolve) => {
    window.setTimeout(
      () => {
        $('#prizeDoor').classList.remove('is-glowing');
        $('#machineCabinet').classList.remove('is-celebrating');
        resolve();
      },
      reduced ? 80 : 880
    );
  });
}

function renderMissResult(dollSpec: DollSpec): void {
  const miss = pickMissMessage();
  const rarityLabel = RARITY_META[dollSpec.rarity].label;
  $('#reading').classList.remove('is-special', 'is-deity');
  $('#readingHeader').textContent = 'ช่องรับของขวัญ · ผลการคีบรอบนี้';
  $('#missEmoji').textContent = dollSpec.emoji;
  $('#missDollName').textContent =
    `${dollSpec.name} · โอกาสคีบ ${dollSpec.catchRate}% (${rarityLabel}) · หลุดมือกลางทาง`;
  $('#missTitle').textContent = miss.title;
  $('#missMessage').textContent = miss.message;
  $('#missTip').textContent = miss.tip;
  showReadingPanel('miss');
}

function getLevelDisplayLabel(fortune: DrawnFortune): string {
  if (fortune.isDeityOracle) {
    return `⛩️ คำทำนายเทพเจ้า 5% · ${fortune.deityName || 'Deity Oracle'}`;
  }
  if (fortune.level === 'special' && fortune.specialType) {
    return `★ ข้อความพิเศษ · ${fortune.specialType}`;
  }
  const meta = LEVEL_META[fortune.level] || LEVEL_META.good;
  return `${meta.icon} ระดับคำทำนาย: ${meta.label}`;
}

async function renderWinResult(dollSpec: DollSpec, fortune: DrawnFortune): Promise<void> {
  const isNew = !collectedIds.has(dollSpec.id);
  const seriesItems = DOLL_CATALOG.filter((d) => d.series === dollSpec.series);
  const wasSeriesComplete = seriesItems.every((d) => collectedIds.has(d.id));

  collectedIds.add(dollSpec.id);
  collectedCounts[dollSpec.id] = (collectedCounts[dollSpec.id] || 0) + 1;

  const isSeriesJustCompleted =
    !wasSeriesComplete && seriesItems.every((d) => collectedIds.has(d.id));

  if (fortune.isDeityOracle) {
    recentDeityFortuneIds.unshift(fortune.id);
    recentDeityFortuneIds = recentDeityFortuneIds.slice(0, 24);
  } else {
    const list = recentFortuneIdsByCat[selectedCategory] || [];
    list.unshift(fortune.id);
    recentFortuneIdsByCat[selectedCategory] = list.slice(0, 50);
  }

  await playGiftBoxRevealAnimation(fortune);

  const isDeity = Boolean(fortune.isDeityOracle || dollSpec.rarity === 'mythical');
  const isSpecial = fortune.level === 'special';
  $('#reading').classList.toggle('is-special', isSpecial);
  $('#reading').classList.toggle('is-deity', isDeity);

  currentReading = {
    ...fortune,
    dollId: dollSpec.id,
    dollName: dollSpec.name,
    emoji: dollSpec.emoji,
    time: new Date().toISOString(),
  };

  history.unshift(currentReading);
  history = history.slice(0, 80);
  saveState();
  renderSeriesTabs();
  renderCatalogGrid();

  if (isSeriesJustCompleted) {
    const seriesMeta = DOLL_SERIES.find((s) => s.id === dollSpec.series);
    playToneSequence([
      [523, 0, 0.1, 'triangle', 0.06],
      [659, 0.08, 0.1, 'triangle', 0.06],
      [784, 0.16, 0.12, 'triangle', 0.07],
      [1046, 0.24, 0.28, 'sine', 0.075],
    ]);
    toast(`🎊 ยินดีด้วย! สะสมครบคอลเลกชัน ${seriesMeta?.en || ''} (7/7) แล้ว!`);
  }

  const rarityLabel = RARITY_META[dollSpec.rarity].label;
  $('#readingHeader').textContent = isDeity
    ? `ช่องรับของขวัญ · ปาฏิหาริย์เทพเจ้า 5% (${dollSpec.name})`
    : isSpecial
      ? `ช่องรับของขวัญ · ${fortune.specialType}!`
      : isNew
        ? 'ช่องรับของขวัญ · ปลดล็อกตุ๊กตา 3D ตัวใหม่!'
        : 'ช่องรับของขวัญ · คำทำนายประจำวันของคุณ';

  const levelLine = $('#resultLevelLine');
  levelLine.className = `fortune-level-line ${isDeity ? 'level-deity' : LEVEL_META[fortune.level]?.tone || 'level-good'}`;
  $('#resultCategoryText').textContent = `หมวด${CATEGORY_LABELS[fortune.category] || 'ดวงทั่วไป'}`;
  $('#resultLevelText').textContent = getLevelDisplayLabel(fortune);

  $('#resultMeta').textContent =
    `${dollSpec.emoji} ${dollSpec.name} · ${rarityLabel} (${dollSpec.catchRate}%) · คลัง ${collectedIds.size}/${DOLL_CATALOG.length}`;
  $('#resultTitle').textContent = fortune.title;
  $('#resultMessage').textContent = fortune.message;
  $('#luckyColorDot').style.backgroundColor = fortune.luckyColor.hex;
  $('#luckyColorName').textContent = fortune.luckyColor.name;
  $('#luckyNumber').textContent = fortune.luckyNumber;
  $('#luckyTime').textContent = fortune.luckyTime;
  $('#luckyItem').textContent = fortune.luckyItem;

  const deityLoreBlock = $('#resultDeityLoreBlock');
  if (dollSpec.lore) {
    deityLoreBlock.classList.remove('hidden');
    $('#resultDeityDomain').textContent = `⛩️ ประวัติเทพเจ้า · ${dollSpec.deityDomain || dollSpec.name}`;
    $('#resultDeityLoreText').textContent = dollSpec.lore;
  } else {
    deityLoreBlock.classList.add('hidden');
  }

  $('#resultDeepInsight').textContent = fortune.deepInsight;
  $('#resultDollTrait').textContent = `${dollSpec.name}: ${dollSpec.luckyTrait}`;
  $('#resultGuidance').textContent = fortune.guidance;

  showReadingPanel('result');

  requestAnimationFrame(() => {
    const inspector = ensureInlineInspector();
    inspector.resize();
    inspector.setDoll(dollSpec, { animatePop: true });
  });

  if (isDeity) {
    toast(`ปาฏิหาริย์ 5%! อัญเชิญ ${dollSpec.name} พร้อมคำทำนายเทพเจ้าสำเร็จ!`);
  } else if (isSpecial) {
    toast(`ยินดีด้วย! ได้รับข้อความพิเศษ ${fortune.specialType}!`);
  } else if (isNew) {
    toast(`ปลดล็อก ${dollSpec.name} เข้าคลัง 3D แล้ว!`);
  }
}

async function handleGrab(): Promise<void> {
  if (busy) return;
  if (credits < 1) {
    nudgeInsertCoin();
    return;
  }

  const targetIndex = clawMachine.pickTargetSlotIndex();
  const targetDoll = clawMachine.getDollAtSlot(targetIndex);
  if (!targetDoll) return;

  credits -= 1;
  updateCoinUi();
  setBusy(true);

  const willCatch = Math.random() * 100 < targetDoll.catchRate;
  progressStats.totalGrabs += 1;

  let drawRes: { fortune?: DrawnFortune; summary?: FortuneSummary; error?: string } | null = null;
  if (willCatch) {
    try {
      if (targetDoll.rarity === 'mythical' || DEITY_DOLLS.some((d) => d.id === targetDoll.id)) {
        drawRes = {
          fortune: drawDeityFortune(targetDoll, recentDeityFortuneIds),
          summary: getFortuneSummary(),
        };
      } else {
        drawRes = drawFortune(selectedCategory, recentFortuneIdsByCat[selectedCategory] || []);
      }
    } catch (err: unknown) {
      drawRes = { error: err instanceof Error ? err.message : 'ไม่สามารถสุ่มคำทำนายได้' };
    }
  }

  const outcome = await clawMachine.playGrab({
    targetIndex,
    willCatch,
    onPhase: (phase, doll) => {
      if (phase === 'move') {
        const fx = grabFx.trigger('during');
        showGrabEffectBanner(fx);
        playToneSequence(fx.sfx);
        clawMachine.trigger3dBurst(fx.hex3d, 'claw');
        $('#machineStatus').textContent = `กำลังเลื่อนขาคีบไปหา ${doll.name}... (${fx.icon} ${fx.name})`;
        updateTargetOddsLabel(doll);
      } else if (phase === 'descend') {
        $('#machineStatus').textContent = 'กำลังหย่อนขาคีบลงไป...';
        dollAudio.playDollVoice(doll, 'surprise');
      } else if (phase === 'grip') {
        $('#machineStatus').textContent = `หนีบ ${doll.name} แล้ว! "${doll.voice.catchphrase}"`;
        dollAudio.playDollVoice(doll, 'grab');
      } else if (phase === 'lift') {
        $('#machineStatus').textContent = `กำลังยก ${doll.name} ขึ้น... (โอกาสติดมือ ${doll.catchRate}%)`;
      } else if (phase === 'carry') {
        $('#machineStatus').textContent =
          doll.rarity === 'mythical'
            ? `ปาฏิหาริย์ 5%! คีบระดับเทพ ${doll.name} ติดมือแล้ว!`
            : 'คีบติดแน่น! กำลังส่งลงช่องรับของขวัญ';
      } else if (phase === 'win') {
        const fx = grabFx.trigger('win');
        showGrabEffectBanner(fx);
        clawMachine.trigger3dBurst(fx.hex3d, 'chute');
        $('#machineStatus').textContent = `คีบได้ ${doll.name} แล้ว! (${fx.icon} ${fx.name})`;
        $('#prizeDoorLabel').textContent = `ได้รับ ${doll.emoji} ${doll.name}!`;
        dollAudio.playDollVoice(doll, 'win');
        if (doll.rarity === 'mythical') {
          playToneSequence([
            ...fx.sfx,
            [1318, 0.32, 0.34, 'sine', 0.07],
            [1568, 0.42, 0.38, 'triangle', 0.075],
          ]);
        } else {
          playToneSequence(fx.sfx);
        }
      } else if (phase === 'slip') {
        const fx = grabFx.trigger('miss');
        showGrabEffectBanner(fx);
        playToneSequence(fx.sfx);
        dollAudio.playDollVoice(doll, 'miss');
        clawMachine.trigger3dBurst(fx.hex3d, 'claw');
        if (fx.cabinetShake) {
          triggerCabinetShake();
        }
        $('#machineStatus').textContent = `อุ๊ย! ${doll.name} ลื่นหลุดมือ! (${fx.icon} ${fx.name})`;
      }
    },
  });

  if (!outcome) {
    setBusy(false);
    return;
  }

  attempts += 1;
  if (outcome.caught) {
    if (!drawRes || drawRes.error || !drawRes.fortune) {
      toast(drawRes?.error || 'ไม่สามารถสุ่มคำทำนายจากฐานข้อมูลได้');
    } else {
      wins += 1;
      progressStats.totalWins += 1;
      progressStats.currentWinStreak += 1;
      progressStats.maxWinStreak = Math.max(
        progressStats.maxWinStreak,
        progressStats.currentWinStreak
      );
      if (drawRes.fortune.isDeityOracle || outcome.doll.rarity === 'mythical') {
        progressStats.deityWins += 1;
      } else if (drawRes.fortune.level === 'special') {
        progressStats.specialCount += 1;
      }
      if (!progressStats.categoriesWon.includes(drawRes.fortune.category)) {
        progressStats.categoriesWon.push(drawRes.fortune.category);
      }
      if (drawRes.summary) updateSummaryBadges(drawRes.summary);
      await renderWinResult(outcome.doll, drawRes.fortune);
      checkTitleUnlocks(true);
    }
  } else {
    progressStats.totalMisses += 1;
    progressStats.currentWinStreak = 0;
    renderMissResult(outcome.doll);
    checkTitleUnlocks(true);
  }

  updateSessionStats();
  setBusy(false);

  if (credits < 1) {
    $('#machineStatus').textContent = 'หยอดเหรียญเพิ่มเพื่อคีบรอบถัดไปได้เลย!';
  }

  if (window.innerWidth <= 960) {
    $('#reading').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function handleRestock(pinnedId: string | null = null): void {
  if (busy) return;
  clawMachine.restockDolls(pinnedId);
  playToneSequence([
    [520, 0, 0.1],
    [660, 0.08, 0.12],
  ]);
  if (pinnedId) {
    const doll = getDollById(pinnedId);
    const rarityLabel = RARITY_META[doll.rarity].label;
    $('#aimBanner').textContent =
      `เล็ง ${doll.emoji} ${doll.name} · โอกาสคีบ ${doll.catchRate}% (${rarityLabel})`;
    updateTargetOddsLabel(doll);
    $('#machineStatus').textContent =
      credits > 0
        ? `พร้อมคีบ ${doll.name} แล้ว!`
        : `ส่ง ${doll.name} ลงตู้แล้ว หยอดเหรียญเพื่อเริ่มคีบได้เลย!`;
    toast(`ส่ง ${doll.name} (โอกาสคีบ ${doll.catchRate}%) ลงตู้แล้ว!`);
  } else {
    $('#aimBanner').textContent = 'สุ่มตุ๊กตาชุดใหม่ 14 ตัวลงตู้แล้ว — ชี้/คลิกโต้ตอบ หรือใช้ลูกศรบังคับขาคีบ';
    updateTargetOddsLabel(null);
    $('#machineStatus').textContent =
      credits > 0 ? 'เติมตุ๊กตาชุดใหม่เรียบร้อย พร้อมคีบ!' : 'เติมตุ๊กตาชุดใหม่แล้ว หยอดเหรียญเพื่อเริ่มคีบ!';
    toast(`สุ่มตุ๊กตาใหม่ 14 ตัวจาก ${DOLL_CATALOG.length} แบบ (รวม Mythical 5%) ลงตู้แล้ว`);
  }
  progressStats.restocks += 1;
  checkTitleUnlocks(true);
}

function formatReadingText(r: StoredReading): string {
  const doll = getDollById(r.dollId);
  const lv =
    r.level === 'special' && r.specialType
      ? `★ ข้อความพิเศษ: ${r.specialType}`
      : LEVEL_META[r.level]?.label || 'ด้านดี';
  return [
    '✦ ตู้คีบดวง 3D | LUCKY CLAW ✦',
    `${r.emoji} ${r.dollName} (${RARITY_META[doll.rarity].label} · โอกาสคีบ ${doll.catchRate}%)`,
    `หมวด: ${CATEGORY_LABELS[r.category] || 'ดวงทั่วไป'} (${lv})`,
    `คำทำนาย: ${r.title}`,
    r.message,
    r.deepInsight ? `คำอธิบายเชิงลึก: ${r.deepInsight}` : '',
    `สัญลักษณ์ตุ๊กตา: ${doll.luckyTrait}`,
    `สีมงคล: ${r.luckyColor?.name || '-'} | เลขนำโชค: ${r.luckyNumber || '-'}`,
    r.luckyTime ? `ช่วงเวลานำโชค: ${r.luckyTime}` : '',
    r.luckyItem ? `ไอเทมเสริมดวง: ${r.luckyItem}` : '',
    `แนวทางวันนี้: ${r.guidance}`,
    'คำทำนายเพื่อความบันเทิงและกำลังใจ',
  ]
    .filter(Boolean)
    .join('\n');
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } finally {
      ta.remove();
    }
    return ok;
  }
}

async function copyCurrentReading(): Promise<void> {
  if (!currentReading) return;
  const ok = await copyTextSafe(formatReadingText(currentReading));
  toast(ok ? 'คัดลอกคำทำนายเรียบร้อยแล้ว!' : 'ไม่สามารถคัดลอกได้ในเบราว์เซอร์นี้');
}

// 35-Doll Collection Filter Tabs & Upgraded Grid
function renderSeriesTabs(): void {
  const container = $('#seriesTabs');
  container.replaceChildren();
  DOLL_SERIES.forEach((s) => {
    const items =
      s.id === 'all' ? DOLL_CATALOG : DOLL_CATALOG.filter((d) => d.series === s.id);
    const ownedInSeries = items.filter((d) => collectedIds.has(d.id)).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `series-tab${selectedSeries === s.id ? ' active' : ''}`;
    btn.textContent =
      s.id === 'all'
        ? `ทั้งหมด (${ownedInSeries}/${items.length})`
        : `${s.en} (${ownedInSeries}/${items.length})`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(selectedSeries === s.id));
    btn.addEventListener('click', () => {
      selectedSeries = s.id;
      renderSeriesTabs();
      renderCatalogGrid();
    });
    container.append(btn);
  });
}

function renderCatalogGrid(): void {
  const grid = $('#catalogGrid');
  grid.replaceChildren();
  const list =
    selectedSeries === 'all'
      ? DOLL_CATALOG
      : DOLL_CATALOG.filter((d) => d.series === selectedSeries);

  list.forEach((doll) => {
    const ownedCount = collectedCounts[doll.id] || 0;
    const owned = ownedCount > 0;
    const rarityMeta = RARITY_META[doll.rarity];
    const card = document.createElement('article');
    card.className = `doll-card is-${doll.rarity}${owned ? ' collected' : ''}`;

    const top = document.createElement('div');
    top.className = 'doll-card-top';

    const avatar = document.createElement('div');
    avatar.className = 'doll-avatar';
    avatar.style.background = `linear-gradient(145deg, ${doll.palette.belly}, ${doll.palette.primary})`;
    avatar.textContent = doll.emoji;

    const info = document.createElement('div');
    info.className = 'doll-card-info';
    const title = document.createElement('h3');
    title.textContent = doll.name;

    const oddsLine = document.createElement('div');
    oddsLine.className = `doll-odds-line tabular ${rarityMeta.tone}`;
    oddsLine.textContent =
      doll.rarity === 'mythical'
        ? `🌟 ${rarityMeta.en} · ${doll.catchRate}%`
        : `${rarityMeta.en} · โอกาสคีบ ${doll.catchRate}%`;

    const meta = document.createElement('div');
    meta.className = `doll-card-meta${owned ? ' is-owned' : ''}`;
    meta.textContent = owned ? doll.en : `${doll.en} · ยังไม่สะสม`;
    if (owned) {
      const badge = document.createElement('span');
      badge.className = 'doll-count-badge tabular';
      badge.textContent = `จับได้ ${ownedCount} ตัว`;
      meta.append(badge);
    }

    info.append(title, oddsLine, meta);
    top.append(avatar, info);

    const tagline = document.createElement('p');
    tagline.className = 'doll-tagline';
    tagline.textContent = doll.tagline;

    const personality = document.createElement('p');
    personality.className = 'doll-personality';
    personality.textContent = `บุคลิก: ${doll.personality}`;

    const voiceQuote = document.createElement('div');
    voiceQuote.className = 'doll-voice-quote';
    voiceQuote.textContent = `💬 "${doll.voice.catchphrase}"`;

    const actions = document.createElement('div');
    actions.className = 'doll-card-actions';

    const voiceBtn = document.createElement('button');
    voiceBtn.type = 'button';
    voiceBtn.className = 'secondary doll-voice-mini';
    voiceBtn.title = `ฟังเสียง ${doll.name}`;
    voiceBtn.setAttribute('aria-label', `ฟังเสียง ${doll.name}`);
    voiceBtn.textContent = '🔊';
    voiceBtn.addEventListener('click', () => {
      if (!dollAudio.isEnabled()) {
        dollAudio.setEnabled(true);
        updateSoundButton();
      }
      dollAudio.playDollVoice(doll, 'happy');
      toast(`${doll.emoji} ${doll.name}: "${doll.voice.catchphrase}"`);
    });

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'secondary';
    viewBtn.textContent = 'ดู 3D & ท่าทาง';
    viewBtn.addEventListener('click', () => openModalViewer(doll));

    const putBtn = document.createElement('button');
    putBtn.type = 'button';
    putBtn.className = 'primary';
    putBtn.textContent = 'ใส่ตู้ & เล็ง';
    putBtn.addEventListener('click', () => {
      handleRestock(doll.id);
      $('#machineSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    actions.append(voiceBtn, viewBtn, putBtn);
    card.append(top, tagline, personality, voiceQuote, actions);
    grid.append(card);
  });
}

// =========================================================================
// 15 CABINET SKINS, 30 NEON TITLES & DEITY CODEX (5 DEITIES + 30 FORTUNES)
// =========================================================================
const ALL_NEON_EFFECT_CLASSES = [
  'neon-prism',
  'neon-flare',
  'neon-cyber',
  'neon-starlight',
  'neon-aurora',
  'neon-blaze',
  'neon-frost',
  'neon-royal',
  'neon-plasma',
  'neon-sakura',
];

function applyCabinetSkin(skinId: string, announce = false): void {
  const skin = getCabinetSkinById(skinId);
  selectedSkinId = skin.id;
  const cab = $('#machineCabinet');
  cab.style.setProperty('--skin-top-bg', skin.css.topBg);
  cab.style.setProperty('--skin-body-bg', skin.css.bodyBg);
  cab.style.setProperty('--skin-panel-bg', skin.css.panelBg);
  cab.style.setProperty('--skin-border', skin.css.borderColor);
  cab.style.setProperty('--skin-inset-light', skin.css.insetLight);
  cab.style.setProperty('--skin-inset-dark', skin.css.insetDark);
  cab.style.setProperty('--skin-marquee-bg', skin.css.marqueeBg);
  cab.style.setProperty('--skin-marquee-border', skin.css.marqueeBorder);
  cab.style.setProperty('--skin-marquee-text', skin.css.marqueeText);
  cab.style.setProperty('--skin-marquee-glow', skin.css.marqueeGlow);
  cab.style.setProperty('--skin-glass-border', skin.css.glassBorder);
  cab.style.setProperty('--skin-door-bg', skin.css.doorBg);
  cab.style.setProperty('--skin-door-border', skin.css.doorBorder);
  cab.style.setProperty('--skin-feet', skin.css.feetColor);
  cab.style.setProperty('--skin-glow', skin.css.cabinetGlow);

  clawMachine.applySkin(skin);
  $('#activeSkinLabel').textContent = skin.name;
  if (!progressStats.triedSkinIds.includes(skin.id)) {
    progressStats.triedSkinIds.push(skin.id);
  }
  saveState();

  if (announce) {
    playToneSequence([
      [587, 0, 0.09],
      [784, 0.08, 0.14],
    ]);
    toast(`เปลี่ยนสกินตู้คีบเป็น "${skin.name}" แล้ว!`);
    checkTitleUnlocks(true);
  }
}

function applyPlayerTitle(titleId: string, announce = false): void {
  const candidate = getTitleById(titleId);
  if (!unlockedTitleIds.has(candidate.id)) {
    if (announce) {
      playToneSequence([
        [330, 0, 0.09, 'triangle', 0.05],
        [262, 0.08, 0.13, 'triangle', 0.05],
      ]);
      toast(`ยังล็อกอยู่ — เงื่อนไขปลดล็อก: ${candidate.unlockCondition}`);
      return;
    }
    selectedTitleId = DEFAULT_STARTER_TITLE_ID;
  } else {
    selectedTitleId = candidate.id;
  }

  const title = getTitleById(selectedTitleId);
  const plate = $('#cabinetTitlePlate');
  ALL_NEON_EFFECT_CLASSES.forEach((cls) => plate.classList.remove(cls));
  plate.classList.add(title.effect);
  plate.style.setProperty('--t-c1', title.c1);
  plate.style.setProperty('--t-c2', title.c2);
  plate.style.setProperty('--t-glow', title.glow);
  plate.style.setProperty('--t-bg', title.bg);

  $('#cabinetTitleIcon').textContent = title.icon;
  $('#cabinetTitleText').textContent = title.name;
  $('#activeTitleLabel').textContent = title.name;
  saveState();

  if (announce) {
    playToneSequence([
      [659, 0, 0.08],
      [880, 0.07, 0.14],
      [1046, 0.14, 0.16],
    ]);
    toast(`ติดป้ายฉายา "${title.icon} ${title.name}" บนตู้แล้ว!`);
  }
}

function renderSkinDialogGrid(): void {
  const grid = $('#skinGrid');
  grid.replaceChildren();
  CABINET_SKINS.forEach((skin) => {
    const isActive = skin.id === selectedSkinId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `skin-card${isActive ? ' active' : ''}`;

    const strip = document.createElement('div');
    strip.className = 'skin-swatch-strip';
    skin.swatch.forEach((hex) => {
      const seg = document.createElement('span');
      seg.style.background = hex;
      strip.append(seg);
    });

    const head = document.createElement('div');
    head.className = 'skin-card-head';
    const nameEl = document.createElement('strong');
    nameEl.textContent = skin.name;
    const statusEl = document.createElement('span');
    statusEl.className = 'skin-card-status';
    statusEl.textContent = isActive ? 'กำลังใช้งาน' : 'เลือกใช้';
    head.append(nameEl, statusEl);

    const enEl = document.createElement('div');
    enEl.className = 'skin-card-en';
    enEl.textContent = skin.en;

    const desc = document.createElement('p');
    desc.textContent = skin.tagline;

    btn.append(strip, head, enEl, desc);
    btn.addEventListener('click', () => {
      applyCabinetSkin(skin.id, true);
      renderSkinDialogGrid();
    });
    grid.append(btn);
  });
}

function renderTitleTierTabs(): void {
  updateTitleUnlockSummary();
  const container = $('#titleTierTabs');
  container.replaceChildren();
  const tiers: Array<{ id: 'all' | 'unlocked' | TitleTier; label: string }> = [
    { id: 'all', label: `ทั้งหมด (${TITLES_CATALOG.length})` },
    { id: 'unlocked', label: `ปลดล็อกแล้ว (${unlockedTitleIds.size})` },
    { id: 'mythic', label: `${TITLE_TIER_META.mythic.label} (8)` },
    { id: 'rare', label: `${TITLE_TIER_META.rare.label} (8)` },
    { id: 'cool', label: `${TITLE_TIER_META.cool.label} (7)` },
    { id: 'quirky', label: `${TITLE_TIER_META.quirky.label} (7)` },
  ];
  tiers.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `title-tier-tab${selectedTitleTier === t.id ? ' active' : ''}`;
    btn.textContent = t.label;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(selectedTitleTier === t.id));
    btn.addEventListener('click', () => {
      selectedTitleTier = t.id;
      renderTitleTierTabs();
      renderTitleDialogGrid();
    });
    container.append(btn);
  });
}

function renderTitleDialogGrid(): void {
  const grid = $('#titleGrid');
  grid.replaceChildren();
  const list =
    selectedTitleTier === 'all'
      ? TITLES_CATALOG
      : selectedTitleTier === 'unlocked'
        ? TITLES_CATALOG.filter((t) => unlockedTitleIds.has(t.id))
        : TITLES_CATALOG.filter((t) => t.tier === selectedTitleTier);

  const otherUnlockedCount = TITLES_CATALOG.filter(
    (t) => t.rule.metric !== 'unlockedOrDeities' && unlockedTitleIds.has(t.id)
  ).length;

  list.forEach((t) => {
    const status = evaluateTitleUnlock(t, progressStats, otherUnlockedCount);
    const isUnlocked = unlockedTitleIds.has(t.id) || status.unlocked;
    const isActive = isUnlocked && t.id === selectedTitleId;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `title-option-card${isActive ? ' active' : ''}${!isUnlocked ? ' is-locked' : ''}`;

    const preview = document.createElement('div');
    preview.className = `title-preview-plate ${t.effect}`;
    preview.style.setProperty('--t-c1', t.c1);
    preview.style.setProperty('--t-c2', t.c2);
    preview.style.setProperty('--t-glow', t.glow);
    preview.style.setProperty('--t-bg', t.bg);

    const icon = document.createElement('span');
    icon.className = 'title-plate-icon';
    icon.textContent = isUnlocked ? t.icon : '🔒';
    const txt = document.createElement('span');
    txt.className = 'title-plate-text';
    txt.textContent = t.name;
    preview.append(icon, txt);

    const meta = document.createElement('div');
    meta.className = 'title-option-meta';
    const tierSpan = document.createElement('span');
    tierSpan.textContent = `${TITLE_TIER_META[t.tier].label} · ${t.en}`;
    const stateSpan = document.createElement('span');
    if (isActive) {
      stateSpan.className = 'title-state-equipped';
      stateSpan.textContent = 'ติดบนตู้แล้ว';
    } else if (isUnlocked) {
      stateSpan.className = 'title-state-unlocked';
      stateSpan.textContent = 'ปลดล็อกแล้ว · คลิกติดป้าย';
    } else {
      stateSpan.className = 'title-state-locked';
      stateSpan.textContent = '🔒 ล็อกอยู่';
    }
    meta.append(tierSpan, stateSpan);

    const desc = document.createElement('p');
    desc.textContent = t.desc;

    const condBox = document.createElement('div');
    condBox.className = 'title-condition-box';

    const condText = document.createElement('div');
    condText.className = 'title-condition-text';
    condText.textContent = `เงื่อนไข: ${t.unlockCondition}`;

    const track = document.createElement('div');
    track.className = 'title-progress-track';
    const fill = document.createElement('div');
    fill.className = 'title-progress-fill';
    const pct = isUnlocked ? 100 : Math.min(100, Math.round((status.current / Math.max(1, status.target)) * 100));
    fill.style.width = `${pct}%`;
    track.append(fill);

    const progLabel = document.createElement('div');
    progLabel.className = 'title-progress-label';
    progLabel.textContent = status.progressText;

    condBox.append(condText, track, progLabel);

    card.append(preview, meta, desc, condBox);
    card.addEventListener('click', () => {
      if (!isUnlocked) {
        playToneSequence([
          [330, 0, 0.09, 'triangle', 0.05],
          [262, 0.08, 0.13, 'triangle', 0.05],
        ]);
        toast(`ยังล็อกอยู่ — เงื่อนไข: ${t.unlockCondition} (${status.progressText})`);
        return;
      }
      applyPlayerTitle(t.id, true);
      renderTitleDialogGrid();
    });
    grid.append(card);
  });
}

function renderDeityCodex(): void {
  const tabsEl = $('#deityTabs');
  tabsEl.replaceChildren();
  DEITY_DOLLS.forEach((deity) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `deity-tab${selectedCodexDeityId === deity.id ? ' active' : ''}`;
    btn.textContent = `${deity.emoji} ${deity.name}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(selectedCodexDeityId === deity.id));
    btn.addEventListener('click', () => {
      selectedCodexDeityId = deity.id;
      renderDeityCodex();
    });
    tabsEl.append(btn);
  });

  const stage = $('#deityDetailStage');
  stage.replaceChildren();
  const deity = DEITY_DOLLS.find((d) => d.id === selectedCodexDeityId) || DEITY_DOLLS[0];
  const fortunes = DEITY_FORTUNES.filter((f) => f.deityId === deity.id);

  const hero = document.createElement('div');
  hero.className = 'deity-hero-card';

  const heroMain = document.createElement('div');
  heroMain.className = 'deity-hero-main';

  const avatar = document.createElement('div');
  avatar.className = 'deity-hero-avatar';
  avatar.style.background = `linear-gradient(145deg, ${deity.palette.belly}, ${deity.palette.primary})`;
  avatar.textContent = deity.emoji;

  const info = document.createElement('div');
  info.className = 'deity-hero-info';
  const h3 = document.createElement('h3');
  h3.textContent = `${deity.name} (${deity.en})`;
  const domain = document.createElement('div');
  domain.className = 'deity-hero-domain';
  domain.textContent = `${deity.deityDomain || ''} · โอกาสคีบติด ${deity.catchRate}%`;
  const lore = document.createElement('p');
  lore.className = 'deity-hero-lore';
  lore.textContent = deity.lore || '';
  const trait = document.createElement('p');
  trait.className = 'deity-hero-trait';
  trait.textContent = `✦ พลังพรศักดิ์สิทธิ์: ${deity.luckyTrait}`;
  info.append(h3, domain, lore, trait);
  heroMain.append(avatar, info);

  const heroActions = document.createElement('div');
  heroActions.className = 'deity-hero-actions';

  const view3dBtn = document.createElement('button');
  view3dBtn.type = 'button';
  view3dBtn.className = 'secondary';
  view3dBtn.textContent = 'หมุนดู 3D 360°';
  view3dBtn.addEventListener('click', () => {
    $<HTMLDialogElement>('#deityCodexDialog').close();
    openModalViewer(deity);
  });

  const putBtn = document.createElement('button');
  putBtn.type = 'button';
  putBtn.className = 'primary';
  putBtn.textContent = 'ใส่ตู้ & เล็ง (5%)';
  putBtn.addEventListener('click', () => {
    $<HTMLDialogElement>('#deityCodexDialog').close();
    handleRestock(deity.id);
    $('#machineSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  heroActions.append(view3dBtn, putBtn);
  hero.append(heroMain, heroActions);

  const heading = document.createElement('h4');
  heading.className = 'deity-prophecy-heading';
  heading.textContent = `คำทำนายศักดิ์สิทธิ์ประจำองค์ (${fortunes.length} แบบ จากคลังเทพเจ้าทั้งหมด ${DEITY_FORTUNES.length} แบบ)`;

  const grid = document.createElement('div');
  grid.className = 'deity-prophecy-grid';
  fortunes.forEach((f, idx) => {
    const card = document.createElement('article');
    card.className = 'deity-prophecy-card';
    const meta = document.createElement('div');
    meta.className = 'deity-prophecy-meta';
    meta.textContent = `คำทำนายที่ ${idx + 1} · หมวด${CATEGORY_LABELS[f.category] || 'ดวงทั่วไป'}`;
    const title = document.createElement('strong');
    title.textContent = f.title;
    const msg = document.createElement('p');
    msg.textContent = f.message;
    const guide = document.createElement('div');
    guide.className = 'deity-prophecy-guide';
    guide.textContent = `แนวทาง: ${f.guidance}`;
    card.append(meta, title, msg, guide);
    grid.append(card);
  });

  stage.append(hero, heading, grid);
}

// History Dialog
function renderHistory(): void {
  const list = $('#historyList');
  list.replaceChildren();
  clearConfirmArmed = false;
  const clearBtn = $<HTMLButtonElement>('#clearHistory');
  clearBtn.textContent = 'ล้างประวัติ';
  clearBtn.disabled = history.length === 0;

  if (!history.length) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.textContent = 'ยังไม่มีประวัติการคีบ ลองหยอดเหรียญแล้วคีบตุ๊กตา 3D ตัวแรกกันเลย!';
    list.append(empty);
    return;
  }

  history.forEach((h) => {
    const entry = document.createElement('div');
    entry.className = 'history-entry';

    const icon = document.createElement('div');
    icon.className = 'mini';
    icon.textContent = h.emoji || '🧸';

    const body = document.createElement('div');
    body.className = 'h-body';
    const b = document.createElement('b');
    b.textContent = h.title;

    const sub = document.createElement('div');
    sub.className = 'h-sub';
    const lvText =
      h.level === 'special' && h.specialType
        ? `★ ${h.specialType}`
        : LEVEL_META[h.level]?.label || 'ด้านดี';
    sub.textContent = `${CATEGORY_LABELS[h.category] || 'ดวงทั่วไป'} · ${lvText} · ${h.dollName || 'ตุ๊กตา 3D'}`;

    const p = document.createElement('p');
    p.textContent = h.guidance;
    const t = document.createElement('time');
    t.textContent = new Date(h.time).toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    body.append(b, sub, p, t);

    const inspectBtn = document.createElement('button');
    inspectBtn.type = 'button';
    inspectBtn.className = 'secondary';
    inspectBtn.textContent = 'ดู 3D';
    inspectBtn.addEventListener('click', () => {
      $<HTMLDialogElement>('#historyDialog').close();
      openModalViewer(getDollById(h.dollId));
    });

    entry.append(icon, body, inspectBtn);
    list.append(entry);
  });
}

// Initialize Admin Management Dashboard
const adminDialog = $<HTMLDialogElement>('#adminDialog');
const adminPanel = initAdminPanel({
  dialogEl: adminDialog,
  onDatabaseUpdated: (summary) => updateSummaryBadges(summary),
  onToast: toast,
});

$('#adminBtn').addEventListener('click', () => adminPanel.open());
$('#mobileAdminBtn').addEventListener('click', () => adminPanel.open());
$('#closeAdmin').addEventListener('click', () => adminDialog.close());
adminDialog.addEventListener('click', (e) => {
  if (e.target === adminDialog) adminDialog.close();
});

// Wire BGM controls
const bgmControl = $('[data-bgm-control]');
const bgmToggleBtn = $<HTMLButtonElement>('#bgmToggle');
const bgmLabelEl = $('#bgmLabel');
const bgmVolToggleBtn = $<HTMLButtonElement>('#bgmVolToggle');
const bgmVolPopover = $('#bgmVolPopover');
const bgmVolumeInput = $<HTMLInputElement>('#bgmVolume');
const bgmVolValue = $('#bgmVolValue');
const bgmStatusText = $('#bgmStatusText');

function renderBgmUi({ playing, awaitingGesture, volume }: BgmState): void {
  const pct = Math.round(volume * 100);
  bgmControl.classList.toggle('is-playing', playing);
  bgmToggleBtn.setAttribute('aria-pressed', String(playing));
  bgmToggleBtn.title = playing
    ? 'หยุดเพลงพื้นหลังชั่วคราว'
    : 'เล่นเพลงพื้นหลัง (วนลูป)';
  bgmToggleBtn.setAttribute('aria-label', bgmToggleBtn.title);
  bgmLabelEl.textContent = playing ? 'กำลังเล่น' : 'เพลง';
  bgmVolumeInput.value = String(pct);
  bgmVolValue.textContent = `${pct}%`;
  if (playing) {
    bgmStatusText.textContent = 'กำลังเล่นวนลูป';
  } else if (awaitingGesture) {
    bgmStatusText.textContent = 'แตะเพื่อเริ่มเพลง';
  } else {
    bgmStatusText.textContent = 'หยุดชั่วคราว';
  }
}

const bgmPlayer = createBgmPlayer({
  src: '/assets/aistudio/7__1__2a44ba6e.mp3',
  onChange: renderBgmUi,
  onError: (msg) => toast(msg),
});

function setBgmPopoverOpen(open: boolean): void {
  bgmVolPopover.classList.toggle('hidden', !open);
  bgmVolToggleBtn.setAttribute('aria-expanded', String(open));
}

bgmToggleBtn.addEventListener('click', async () => {
  const wasPlaying = bgmPlayer.getState().playing;
  const nowPlaying = await bgmPlayer.toggle();
  if (wasPlaying && !nowPlaying) {
    toast('หยุดเพลงพื้นหลังแล้ว');
  } else if (!wasPlaying && nowPlaying) {
    toast('เปิดเพลงพื้นหลัง (วนลูป) แล้ว');
  }
});

bgmVolToggleBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = !bgmVolPopover.classList.contains('hidden');
  setBgmPopoverOpen(!isOpen);
});

bgmVolumeInput.addEventListener('input', (e) => {
  const target = e.target as HTMLInputElement;
  const pct = Number(target.value);
  bgmPlayer.setVolume(pct / 100);
});

document.addEventListener('click', (e) => {
  if (
    !bgmVolPopover.classList.contains('hidden') &&
    e.target instanceof Node &&
    !bgmControl.contains(e.target)
  ) {
    setBgmPopoverOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !bgmVolPopover.classList.contains('hidden')) {
    setBgmPopoverOpen(false);
  }
});

// Wire SFX mute & volume popover controls
const sfxControl = $('[data-sfx-control]');
const sfxVolToggleBtn = $<HTMLButtonElement>('#sfxVolToggle');
const sfxVolPopover = $('#sfxVolPopover');
const sfxVolumeInput = $<HTMLInputElement>('#sfxVolume');

function setSfxPopoverOpen(open: boolean): void {
  sfxVolPopover.classList.toggle('hidden', !open);
  sfxVolToggleBtn.setAttribute('aria-expanded', String(open));
}

sfxVolToggleBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setBgmPopoverOpen(false);
  const isOpen = !sfxVolPopover.classList.contains('hidden');
  setSfxPopoverOpen(!isOpen);
});

sfxVolumeInput.addEventListener('input', (e) => {
  const target = e.target as HTMLInputElement;
  const pct = Number(target.value);
  dollAudio.setVolume(pct / 100);
  if (pct > 0 && !dollAudio.isEnabled()) {
    dollAudio.setEnabled(true);
  }
  updateSoundButton();
});

document.addEventListener('click', (e) => {
  if (
    !sfxVolPopover.classList.contains('hidden') &&
    e.target instanceof Node &&
    !sfxControl.contains(e.target)
  ) {
    setSfxPopoverOpen(false);
  }
});

$('#sound').addEventListener('click', () => {
  const next = !dollAudio.isEnabled();
  dollAudio.setEnabled(next);
  updateSoundButton();
  playToneSequence([
    [660, 0, 0.12],
    [880, 0.1, 0.16],
  ]);
  toast(next ? 'เปิดเสียงตุ๊กตาและเอฟเฟกต์แล้ว' : 'ปิดเสียงตุ๊กตาและเอฟเฟกต์แล้ว');
});

// Wire Manual Claw Steering (Arcade D-pad + Keyboard Arrow / WASD + Space/Enter)
function steerClawDirection(dir: 'left' | 'right' | 'up' | 'down'): void {
  if (busy) return;
  const step = 0.24;
  const dx = dir === 'left' ? -step : dir === 'right' ? step : 0;
  const dz = dir === 'up' ? -step : dir === 'down' ? step : 0;
  const nearest = clawMachine.moveClawBy(dx, dz);
  if (nearest) {
    const rarityLabel = RARITY_META[nearest.rarity].label;
    $('#aimBanner').textContent =
      `บังคับขาคีบเล็ง: ${nearest.emoji} ${nearest.name} · โอกาสคีบ ${nearest.catchRate}% (${rarityLabel})`;
    updateTargetOddsLabel(nearest);
  }
}

let dpadHoldTimer: number | undefined;
document.querySelectorAll<HTMLButtonElement>('[data-steer]').forEach((btn) => {
  const dir = btn.dataset.steer as 'left' | 'right' | 'up' | 'down' | undefined;
  if (!dir) return;
  const stopHold = (): void => {
    window.clearInterval(dpadHoldTimer);
    dpadHoldTimer = undefined;
  };
  btn.addEventListener('pointerdown', () => {
    steerClawDirection(dir);
    stopHold();
    dpadHoldTimer = window.setInterval(() => steerClawDirection(dir), 85);
  });
  btn.addEventListener('pointerup', stopHold);
  btn.addEventListener('pointerleave', stopHold);
  btn.addEventListener('pointercancel', stopHold);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sfxVolPopover.classList.contains('hidden')) {
    setSfxPopoverOpen(false);
    return;
  }
  const target = e.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  ) {
    return;
  }
  const anyDialogOpen = Boolean(document.querySelector('dialog[open]'));
  if (anyDialogOpen || busy) return;

  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    e.preventDefault();
    steerClawDirection('left');
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    e.preventDefault();
    steerClawDirection('right');
  } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    e.preventDefault();
    steerClawDirection('up');
  } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    e.preventDefault();
    steerClawDirection('down');
  } else if (e.key === ' ' && target === document.body) {
    e.preventDefault();
    void handleGrab();
  }
});

document.querySelectorAll<HTMLButtonElement>('.category').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (busy) return;
    const cat = btn.dataset.cat as FortuneCategory | undefined;
    if (!cat) return;
    selectedCategory = cat;
    document.querySelectorAll<HTMLButtonElement>('.category').forEach((x) => {
      const active = x === btn;
      x.classList.toggle('active', active);
      x.setAttribute('aria-pressed', String(active));
    });
    playToneSequence([[540, 0, 0.1]]);
  });
});

$('#insertCoin').addEventListener('click', () => insertCoin());
$('#grab').addEventListener('click', () => void handleGrab());
$('#grabAgainBtn').addEventListener('click', () => void handleGrab());
$('#missTryAgain').addEventListener('click', () => void handleGrab());
$('#restock').addEventListener('click', () => handleRestock(null));
$('#missRestock').addEventListener('click', () => handleRestock(null));
$('#copyReadingBtn').addEventListener('click', () => void copyCurrentReading());

// Inline 3D viewer controls + 5 Animations & Voice
$('#inlineZoomIn').addEventListener('click', () => inlineInspector?.zoomBy(0.8));
$('#inlineZoomOut').addEventListener('click', () => inlineInspector?.zoomBy(1.25));
$('#inlineReset').addEventListener('click', () => inlineInspector?.resetView(true));
$('#inlineAutoRotate').addEventListener('click', () => {
  if (!inlineInspector) return;
  const next = inlineInspector.setAutoRotate(!inlineInspector.autoRotateEnabled);
  $('#inlineAutoRotate').setAttribute('aria-pressed', String(next));
});
$('#openFullViewer').addEventListener('click', () => {
  if (currentReading) openModalViewer(getDollById(currentReading.dollId));
});

document.querySelectorAll<HTMLButtonElement>('[data-inline-anim]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const state = btn.dataset.inlineAnim as DollAnimState | undefined;
    if (!state || !currentReading) return;
    const doll = getDollById(currentReading.dollId);
    inlineInspector?.playAnimation(state, state === 'idle' ? 0 : 2.8);
    dollAudio.playDollVoice(doll, animStateToVoiceEvent(state));
    const em =
      state === 'shy'
        ? '😳'
        : state === 'surprise' || state === 'grab'
          ? '😮'
          : state === 'happy'
            ? '😍'
            : '✨';
    spawnFloatingEmoji(inlineEmojiOverlay, em, 50, 35);
    document.querySelectorAll<HTMLButtonElement>('[data-inline-anim]').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
    });
  });
});

$('#inlineVoiceBtn').addEventListener('click', () => {
  if (!currentReading) return;
  const doll = getDollById(currentReading.dollId);
  if (!dollAudio.isEnabled()) {
    dollAudio.setEnabled(true);
    updateSoundButton();
  }
  dollAudio.playDollVoice(doll, 'laugh');
  inlineInspector?.playAnimation('happy', 2.2);
  spawnFloatingEmoji(inlineEmojiOverlay, '🎵', 50, 32);
});

// Full-screen 3D viewer dialog controls + 5 Animations & Voice
const viewerDialog = $<HTMLDialogElement>('#viewerDialog');
$('#closeViewer').addEventListener('click', () => viewerDialog.close());
viewerDialog.addEventListener('click', (e) => {
  if (e.target === viewerDialog) viewerDialog.close();
});
$('#modalZoomIn').addEventListener('click', () => modalInspector?.zoomBy(0.8));
$('#modalZoomOut').addEventListener('click', () => modalInspector?.zoomBy(1.25));
$('#modalReset').addEventListener('click', () => modalInspector?.resetView(true));
$('#modalAutoRotate').addEventListener('click', () => {
  if (!modalInspector) return;
  const next = modalInspector.setAutoRotate(!modalInspector.autoRotateEnabled);
  $('#modalAutoRotate').setAttribute('aria-pressed', String(next));
});
$('#modalPutInMachine').addEventListener('click', () => {
  if (!currentModalDoll) return;
  viewerDialog.close();
  handleRestock(currentModalDoll.id);
  $('#machineSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.querySelectorAll<HTMLButtonElement>('[data-modal-anim]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const state = btn.dataset.modalAnim as DollAnimState | undefined;
    if (!state || !currentModalDoll) return;
    modalInspector?.playAnimation(state, state === 'idle' ? 0 : 2.8);
    dollAudio.playDollVoice(currentModalDoll, animStateToVoiceEvent(state));
    const em =
      state === 'shy'
        ? '😳'
        : state === 'surprise' || state === 'grab'
          ? '😮'
          : state === 'happy'
            ? '😍'
            : '✨';
    spawnFloatingEmoji(modalEmojiOverlay, em, 50, 34);
    document.querySelectorAll<HTMLButtonElement>('[data-modal-anim]').forEach((b) => {
      b.classList.toggle('is-active', b === btn);
    });
  });
});

$('#modalVoiceBtn').addEventListener('click', () => {
  if (!currentModalDoll) return;
  if (!dollAudio.isEnabled()) {
    dollAudio.setEnabled(true);
    updateSoundButton();
  }
  dollAudio.playDollVoice(currentModalDoll, 'laugh');
  modalInspector?.playAnimation('happy', 2.2);
  spawnFloatingEmoji(modalEmojiOverlay, '🎵', 50, 30);
});

// History dialog controls
const historyDialog = $<HTMLDialogElement>('#historyDialog');
const openHistory = (): void => {
  renderHistory();
  historyDialog.showModal();
};
$('#historyBtn').addEventListener('click', openHistory);
$('#mobileHistoryBtn').addEventListener('click', openHistory);
$('#closeHistory').addEventListener('click', () => historyDialog.close());
$('#doneHistory').addEventListener('click', () => historyDialog.close());
historyDialog.addEventListener('click', (e) => {
  if (e.target === historyDialog) historyDialog.close();
});
$('#clearHistory').addEventListener('click', () => {
  if (!clearConfirmArmed) {
    clearConfirmArmed = true;
    $('#clearHistory').textContent = 'กดอีกครั้งเพื่อยืนยันลบ';
    return;
  }
  history = [];
  clearConfirmArmed = false;
  saveState();
  renderHistory();
  toast('ล้างประวัติคำทำนายแล้ว');
});

// Skin, Title & Deity Codex dialog controls
const skinDialog = $<HTMLDialogElement>('#skinDialog');
const openSkinPicker = (): void => {
  renderSkinDialogGrid();
  skinDialog.showModal();
};
$('#openSkinDialog').addEventListener('click', openSkinPicker);
$('#closeSkinDialog').addEventListener('click', () => skinDialog.close());
skinDialog.addEventListener('click', (e) => {
  if (e.target === skinDialog) skinDialog.close();
});

const titleDialog = $<HTMLDialogElement>('#titleDialog');
const openTitlePicker = (): void => {
  renderTitleTierTabs();
  renderTitleDialogGrid();
  titleDialog.showModal();
};
$('#openTitleDialog').addEventListener('click', openTitlePicker);
$('#cabinetTitlePlate').addEventListener('click', openTitlePicker);
$('#closeTitleDialog').addEventListener('click', () => titleDialog.close());
titleDialog.addEventListener('click', (e) => {
  if (e.target === titleDialog) titleDialog.close();
});

const deityCodexDialog = $<HTMLDialogElement>('#deityCodexDialog');
$('#openDeityCodexBtn').addEventListener('click', () => {
  renderDeityCodex();
  deityCodexDialog.showModal();
});
$('#closeDeityCodex').addEventListener('click', () => deityCodexDialog.close());
deityCodexDialog.addEventListener('click', (e) => {
  if (e.target === deityCodexDialog) deityCodexDialog.close();
});

$('#loftTickerBar').addEventListener('click', () => {
  loftTicker.reshuffle();
  playToneSequence([
    [660, 0, 0.08, 'sine', 0.05],
    [880, 0.06, 0.12, 'sine', 0.05],
  ]);
  toast('สุ่มคำอวยพร loft bar Rama 5 ชุดใหม่ทั้ง 30 ข้อความแล้ว!');
});

// Initial UI sync & live database summary
bgmPlayer.init();
applyCabinetSkin(selectedSkinId, false);
applyPlayerTitle(selectedTitleId, false);
updateTitleUnlockSummary();
updateSoundButton();
updateCoinUi();
updateTargetOddsLabel(null);
updateSessionStats();
saveState();
renderSeriesTabs();
renderCatalogGrid();
updateSummaryBadges(getFortuneSummary());
