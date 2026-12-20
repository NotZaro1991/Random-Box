import { DOLL_CATALOG, DOLL_SERIES, getDollById } from './dollCatalog.js';
import {
  CATEGORY_LABELS,
  LEVEL_META,
  pickMissMessage,
  getFortuneSummary,
  drawFortune,
} from './fortunes.js';
import { ClawMachine3D } from './clawScene3d.js';
import { DollInspector3D } from './inspector3d.js';
import { startSakuraEffect } from './sakura.js';
import { initAdminPanel } from './adminPanel.js';
import { createBgmPlayer } from './bgm.js';

const $ = (s) => document.querySelector(s);

const STORAGE_HISTORY = 'lucky-claw-history-v3';
const STORAGE_COLLECTION = 'lucky-claw-collection-v2';
const STORAGE_SOUND = 'lucky-claw-sound';

// Start falling sakura petals over shrine neon background
startSakuraEffect($('#sakuraCanvas'));

// App state
let selectedCategory = 'all';
let selectedSeries = 'all';
let busy = false;
let soundEnabled = false;
let currentReading = null;
let currentModalDoll = null;
let history = [];
let recentFortuneIdsByCat = {};
let collectedIds = new Set();
let attempts = 0;
let wins = 0;
let toastTimer = null;
let clearConfirmArmed = false;

// Load persisted player state
try {
  const savedHist = JSON.parse(localStorage.getItem(STORAGE_HISTORY) || '[]');
  if (Array.isArray(savedHist)) {
    history = savedHist
      .filter((h) => h && typeof h.title === 'string' && typeof h.guidance === 'string')
      .slice(0, 80);
  }
  const savedCol = JSON.parse(localStorage.getItem(STORAGE_COLLECTION) || '[]');
  if (Array.isArray(savedCol)) {
    savedCol.forEach((id) => {
      if (DOLL_CATALOG.some((d) => d.id === id)) collectedIds.add(id);
    });
  }
  soundEnabled = localStorage.getItem(STORAGE_SOUND) === 'on';
} catch {
  // Ignore storage access errors
}

// Procedural Web Audio sound effects
let audioCtx = null;
function playToneSequence(notes) {
  if (!soundEnabled) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume().catch(() => {});
    notes.forEach(([freq, delaySec, durSec, type = 'sine', gainVal = 0.055]) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const t = audioCtx.currentTime + delaySec;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainVal, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + durSec);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + durSec + 0.02);
    });
  } catch {
    // Audio unavailable
  }
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function updateSummaryBadges(summary) {
  if (!summary) return;
  const activeCount = summary.enabled ?? summary.total ?? 700;
  $('#fortuneCountLabel').textContent = `เลือก 1 หมวด · ${activeCount} คำทำนาย`;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_HISTORY, JSON.stringify(history));
    localStorage.setItem(STORAGE_COLLECTION, JSON.stringify(Array.from(collectedIds)));
    localStorage.setItem(STORAGE_SOUND, soundEnabled ? 'on' : 'off');
  } catch {
    // Ignore storage quota errors
  }
  $('#collectionCount').textContent = `${collectedIds.size}/${DOLL_CATALOG.length}`;
  $('#catalogProgress').textContent = `สะสมแล้ว ${collectedIds.size} / ${DOLL_CATALOG.length} แบบ`;
}

function updateSessionStats() {
  $('#sessionStats').textContent = `คีบได้ ${wins} / ${attempts} ครั้ง`;
}

function updateSoundButton() {
  const btn = $('#sound');
  btn.setAttribute('aria-pressed', String(soundEnabled));
  btn.title = soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์';
  btn.setAttribute('aria-label', btn.title);
  btn
    .querySelector('.soundwaves')
    .setAttribute('d', soundEnabled ? 'M17 9q3 3 0 6M20 6q6 6 0 12' : 'm17 9 4 6m0-6-4 6');
}

// Initialize 3D Claw Machine
const clawMachine = new ClawMachine3D($('#clawCanvasMount'), {
  onSelectDoll: (dollSpec) => {
    $('#aimBanner').textContent = `กำลังเล็ง: ${dollSpec.emoji} ${dollSpec.name} — กดปุ่มคีบได้เลย!`;
    playToneSequence([[587, 0, 0.12]]);
  },
});

// Lazy-initialized 3D Doll Inspectors
let inlineInspector = null;
let modalInspector = null;

function ensureInlineInspector() {
  if (!inlineInspector) {
    inlineInspector = new DollInspector3D($('#inlineViewerMount'), {
      background: '#faf3ff',
      initialDistance: 3.15,
    });
    $('#inlineAutoRotate').setAttribute('aria-pressed', String(inlineInspector.autoRotateEnabled));
  }
  return inlineInspector;
}

function openModalViewer(dollSpec) {
  currentModalDoll = dollSpec;
  const dlg = $('#viewerDialog');
  const owned = collectedIds.has(dollSpec.id);
  $('#modalDollName').textContent = `${dollSpec.emoji} ${dollSpec.name}`;
  $('#modalDollSub').textContent = `${dollSpec.en} · ${dollSpec.tagline} ${owned ? '· เก็บเข้าคลังแล้ว' : ''}`;
  dlg.showModal();

  requestAnimationFrame(() => {
    if (!modalInspector) {
      modalInspector = new DollInspector3D($('#modalViewerMount'), {
        background: '#f9f2ff',
        initialDistance: 2.95,
      });
      $('#modalAutoRotate').setAttribute('aria-pressed', String(modalInspector.autoRotateEnabled));
    }
    modalInspector.resize();
    modalInspector.setDoll(dollSpec, { animatePop: true });
  });
}

function setBusy(on) {
  busy = on;
  $('#grab').disabled = on;
  $('#restock').disabled = on;
  $('#missTryAgain').disabled = on;
  $('#missRestock').disabled = on;
  $('#grabAgainBtn').disabled = on;
  document.querySelectorAll('.category').forEach((b) => {
    b.disabled = on;
  });
  $('#joystick').classList.toggle('active', on);
  $('#grabLabel').textContent = on ? 'กำลังคีบ...' : 'คีบตุ๊กตา';
}

function showReadingPanel(mode) {
  $('#readingEmpty').classList.toggle('hidden', mode !== 'empty');
  $('#readingUnboxing').classList.toggle('hidden', mode !== 'unboxing');
  $('#readingMiss').classList.toggle('hidden', mode !== 'miss');
  $('#readingResult').classList.toggle('hidden', mode !== 'result');
}

function playGiftBoxRevealAnimation(fortune) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSpecial = fortune.level === 'special';
  $('#readingHeader').textContent = isSpecial
    ? `ช่องรับของขวัญ · พบข้อความพิเศษ ${fortune.specialType}!`
    : 'ช่องรับของขวัญ · กำลังเปิดกล่อง...';
  $('#unboxTitle').textContent = isSpecial
    ? `★ ${fortune.specialType} กำลังเปิดออก!`
    : 'กำลังเปิดกล่องของขวัญ...';
  $('#unboxSub').textContent = 'ประกายแสงแห่งคำทำนายประจำวันกำลังส่องสว่าง';

  // Retrigger CSS sparkle burst animation
  const burst = $('#sparkleBurst');
  burst.querySelectorAll('span').forEach((sp) => {
    sp.style.animation = 'none';
    void sp.offsetWidth;
    sp.style.animation = '';
  });

  $('#prizeDoor').classList.add('is-glowing');
  $('#machineCabinet').classList.add('is-celebrating');
  showReadingPanel('unboxing');

  return new Promise((resolve) => {
    window.setTimeout(() => {
      $('#prizeDoor').classList.remove('is-glowing');
      $('#machineCabinet').classList.remove('is-celebrating');
      resolve();
    }, reduced ? 80 : 880);
  });
}

function renderMissResult(dollSpec) {
  const miss = pickMissMessage();
  $('#reading').classList.remove('is-special');
  $('#readingHeader').textContent = 'ช่องรับของขวัญ · ผลการคีบรอบนี้ (50/50)';
  $('#missEmoji').textContent = dollSpec.emoji;
  $('#missDollName').textContent = `${dollSpec.name} · หลุดมือกลางทาง`;
  $('#missTitle').textContent = miss.title;
  $('#missMessage').textContent = miss.message;
  $('#missTip').textContent = miss.tip;
  showReadingPanel('miss');
}

function getLevelDisplayLabel(fortune) {
  if (fortune.level === 'special' && fortune.specialType) {
    return `★ ข้อความพิเศษ · ${fortune.specialType}`;
  }
  const meta = LEVEL_META[fortune.level] || LEVEL_META.good;
  return `${meta.icon} ระดับคำทำนาย: ${meta.label}`;
}

async function renderWinResult(dollSpec, fortune) {
  const isNew = !collectedIds.has(dollSpec.id);
  collectedIds.add(dollSpec.id);

  // Track recent fortune IDs per category to avoid consecutive repeats
  const list = recentFortuneIdsByCat[selectedCategory] || [];
  list.unshift(fortune.id);
  recentFortuneIdsByCat[selectedCategory] = list.slice(0, 50);

  await playGiftBoxRevealAnimation(fortune);

  const isSpecial = fortune.level === 'special';
  $('#reading').classList.toggle('is-special', isSpecial);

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
  renderCatalogGrid();

  $('#readingHeader').textContent = isSpecial
    ? `ช่องรับของขวัญ · ${fortune.specialType}!`
    : isNew
      ? 'ช่องรับของขวัญ · ปลดล็อกตุ๊กตา 3D ตัวใหม่!'
      : 'ช่องรับของขวัญ · คำทำนายประจำวันของคุณ';

  const levelLine = $('#resultLevelLine');
  levelLine.className = `fortune-level-line ${LEVEL_META[fortune.level]?.tone || 'level-good'}`;
  $('#resultCategoryText').textContent = `หมวด${CATEGORY_LABELS[fortune.category] || 'ดวงทั่วไป'}`;
  $('#resultLevelText').textContent = getLevelDisplayLabel(fortune);

  $('#resultMeta').textContent = `${dollSpec.emoji} ${dollSpec.name} · คลังตุ๊กตา ${collectedIds.size}/${DOLL_CATALOG.length}`;
  $('#resultTitle').textContent = fortune.title;
  $('#resultMessage').textContent = fortune.message;
  $('#luckyColorDot').style.backgroundColor = fortune.luckyColor.hex;
  $('#luckyColorName').textContent = fortune.luckyColor.name;
  $('#luckyNumber').textContent = fortune.luckyNumber;
  $('#resultGuidance').textContent = fortune.guidance;

  showReadingPanel('result');

  requestAnimationFrame(() => {
    const inspector = ensureInlineInspector();
    inspector.resize();
    inspector.setDoll(dollSpec, { animatePop: true });
  });

  if (isSpecial) {
    toast(`ยินดีด้วย! ได้รับข้อความพิเศษ ${fortune.specialType}!`);
  } else if (isNew) {
    toast(`ปลดล็อก ${dollSpec.name} เข้าคลัง 3D แล้ว!`);
  }
}

async function handleGrab() {
  if (busy) return;
  setBusy(true);

  const willCatch = Math.random() < 0.5;
  playToneSequence([
    [440, 0, 0.14],
    [554, 0.11, 0.15],
  ]);

  // Draw fortune directly in client-side JavaScript when catching
  let drawRes = null;
  if (willCatch) {
    try {
      drawRes = drawFortune(selectedCategory, recentFortuneIdsByCat[selectedCategory] || []);
    } catch (err) {
      drawRes = { error: err.message };
    }
  }

  const outcome = await clawMachine.playGrab({
    willCatch,
    onPhase: (phase, doll) => {
      if (phase === 'move') {
        $('#machineStatus').textContent = `กำลังเลื่อนขาคีบไปหา ${doll.name}...`;
      } else if (phase === 'descend') {
        $('#machineStatus').textContent = 'กำลังหย่อนขาคีบลงไป...';
      } else if (phase === 'grip') {
        $('#machineStatus').textContent = 'หนีบตุ๊กตาแล้ว!';
        playToneSequence([[640, 0, 0.12]]);
      } else if (phase === 'lift') {
        $('#machineStatus').textContent = 'กำลังยกขึ้น... ลุ้น 50/50!';
      } else if (phase === 'carry') {
        $('#machineStatus').textContent = 'คีบติดแน่น! กำลังส่งลงช่องรับของขวัญ';
      } else if (phase === 'win') {
        $('#machineStatus').textContent = `คีบได้ ${doll.name} แล้ว! กำลังเปิดกล่องของขวัญ`;
        $('#prizeDoorLabel').textContent = `ได้รับ ${doll.emoji} ${doll.name}!`;
        playToneSequence([
          [523, 0, 0.16],
          [659, 0.1, 0.16],
          [784, 0.2, 0.18],
          [1046, 0.3, 0.28],
        ]);
      } else if (phase === 'slip') {
        $('#machineStatus').textContent = `อุ๊ย! ${doll.name} ลื่นหลุดมือ!`;
        playToneSequence([
          [420, 0, 0.15, 'triangle'],
          [320, 0.12, 0.18, 'triangle'],
          [240, 0.24, 0.22, 'sine'],
        ]);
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
      if (drawRes.summary) updateSummaryBadges(drawRes.summary);
      await renderWinResult(outcome.doll, drawRes.fortune);
    }
  } else {
    renderMissResult(outcome.doll);
  }

  updateSessionStats();
  setBusy(false);

  if (window.innerWidth <= 960) {
    $('#reading').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function handleRestock(pinnedId = null) {
  if (busy) return;
  clawMachine.restockDolls(pinnedId);
  playToneSequence([
    [520, 0, 0.1],
    [660, 0.08, 0.12],
  ]);
  if (pinnedId) {
    const doll = getDollById(pinnedId);
    $('#aimBanner').textContent = `ส่ง ${doll.emoji} ${doll.name} ลงตู้และเล็งให้แล้ว กดคีบได้เลย!`;
    $('#machineStatus').textContent = `พร้อมคีบ ${doll.name} แล้ว!`;
    toast(`ส่ง ${doll.name} ลงตู้คีบแล้ว!`);
  } else {
    $('#aimBanner').textContent = 'สุ่มตุ๊กตาชุดใหม่ 12 ตัวลงตู้แล้ว — คลิกเล็งหรือกดคีบได้เลย';
    $('#machineStatus').textContent = 'เติมตุ๊กตาชุดใหม่เรียบร้อย!';
    toast('สุ่มตุ๊กตาใหม่ 12 ตัวจาก 30 แบบลงตู้แล้ว');
  }
}

function formatReadingText(r) {
  const lv =
    r.level === 'special' && r.specialType
      ? `★ ข้อความพิเศษ: ${r.specialType}`
      : LEVEL_META[r.level]?.label || 'ด้านดี';
  return [
    '✦ ตู้คีบดวง 3D | LUCKY CLAW ✦',
    `${r.emoji} ${r.dollName}`,
    `หมวด: ${CATEGORY_LABELS[r.category] || 'ดวงทั่วไป'} (${lv})`,
    `คำทำนาย: ${r.title}`,
    r.message,
    `สีมงคล: ${r.luckyColor?.name || '-'} | เลขนำโชค: ${r.luckyNumber || '-'}`,
    `แนวทางวันนี้: ${r.guidance}`,
    'คำทำนายเพื่อความบันเทิงและกำลังใจ',
  ].join('\n');
}

async function copyTextSafe(text) {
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

async function copyCurrentReading() {
  if (!currentReading) return;
  const ok = await copyTextSafe(formatReadingText(currentReading));
  toast(ok ? 'คัดลอกคำทำนายเรียบร้อยแล้ว!' : 'ไม่สามารถคัดลอกได้ในเบราว์เซอร์นี้');
}

// 30-Doll Series Filter Tabs & Grid
function renderSeriesTabs() {
  const container = $('#seriesTabs');
  container.replaceChildren();
  DOLL_SERIES.forEach((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `series-tab${selectedSeries === s.id ? ' active' : ''}`;
    btn.textContent = s.label;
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

function renderCatalogGrid() {
  const grid = $('#catalogGrid');
  grid.replaceChildren();
  const list =
    selectedSeries === 'all'
      ? DOLL_CATALOG
      : DOLL_CATALOG.filter((d) => d.series === selectedSeries);

  list.forEach((doll) => {
    const owned = collectedIds.has(doll.id);
    const card = document.createElement('article');
    card.className = `doll-card${owned ? ' collected' : ''}`;

    const top = document.createElement('div');
    top.className = 'doll-card-top';

    const avatar = document.createElement('div');
    avatar.className = 'doll-avatar';
    avatar.style.background = `linear-gradient(145deg, ${doll.palette.belly}, ${doll.palette.fur})`;
    avatar.textContent = doll.emoji;

    const info = document.createElement('div');
    info.className = 'doll-card-info';
    const title = document.createElement('h3');
    title.textContent = doll.name;
    const meta = document.createElement('div');
    meta.className = `doll-card-meta${owned ? ' is-owned' : ''}`;
    meta.textContent = owned ? 'เก็บเข้าคลังแล้ว' : doll.en;
    info.append(title, meta);
    top.append(avatar, info);

    const tagline = document.createElement('p');
    tagline.className = 'doll-tagline';
    tagline.textContent = doll.tagline;

    const actions = document.createElement('div');
    actions.className = 'doll-card-actions';

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'secondary';
    viewBtn.textContent = 'ดู 3D';
    viewBtn.addEventListener('click', () => openModalViewer(doll));

    const putBtn = document.createElement('button');
    putBtn.type = 'button';
    putBtn.className = 'primary';
    putBtn.textContent = 'ใส่ตู้ & เล็ง';
    putBtn.addEventListener('click', () => {
      handleRestock(doll.id);
      $('#machineSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    actions.append(viewBtn, putBtn);
    card.append(top, tagline, actions);
    grid.append(card);
  });
}

// History Dialog
function renderHistory() {
  const list = $('#historyList');
  list.replaceChildren();
  clearConfirmArmed = false;
  $('#clearHistory').textContent = 'ล้างประวัติ';
  $('#clearHistory').disabled = history.length === 0;

  if (!history.length) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.textContent = 'ยังไม่มีประวัติการคีบ ลองคีบตุ๊กตา 3D ตัวแรกกันเลย!';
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
      $('#historyDialog').close();
      openModalViewer(getDollById(h.dollId));
    });

    entry.append(icon, body, inspectBtn);
    list.append(entry);
  });
}

// Initialize Admin Management Dashboard
const adminDialog = $('#adminDialog');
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

// Wire UI events
const bgmControl = document.querySelector('[data-bgm-control]');
const bgmToggleBtn = $('#bgmToggle');
const bgmLabelEl = $('#bgmLabel');
const bgmVolToggleBtn = $('#bgmVolToggle');
const bgmVolPopover = $('#bgmVolPopover');
const bgmVolumeInput = $('#bgmVolume');
const bgmVolValue = $('#bgmVolValue');
const bgmStatusText = $('#bgmStatusText');

function renderBgmUi({ playing, awaitingGesture, volume }) {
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

function setBgmPopoverOpen(open) {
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
  const pct = Number(e.target.value);
  bgmPlayer.setVolume(pct / 100);
});

document.addEventListener('click', (e) => {
  if (!bgmVolPopover.classList.contains('hidden') && !bgmControl.contains(e.target)) {
    setBgmPopoverOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !bgmVolPopover.classList.contains('hidden')) {
    setBgmPopoverOpen(false);
  }
});

$('#sound').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  saveState();
  playToneSequence([
    [660, 0, 0.12],
    [880, 0.1, 0.16],
  ]);
  toast(soundEnabled ? 'เปิดเสียงเอฟเฟกต์แล้ว' : 'ปิดเสียงเอฟเฟกต์แล้ว');
});

document.querySelectorAll('.category').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (busy) return;
    selectedCategory = btn.dataset.cat;
    document.querySelectorAll('.category').forEach((x) => {
      const active = x === btn;
      x.classList.toggle('active', active);
      x.setAttribute('aria-pressed', String(active));
    });
    playToneSequence([[540, 0, 0.1]]);
  });
});

$('#grab').addEventListener('click', handleGrab);
$('#grabAgainBtn').addEventListener('click', handleGrab);
$('#missTryAgain').addEventListener('click', handleGrab);
$('#restock').addEventListener('click', () => handleRestock(null));
$('#missRestock').addEventListener('click', () => handleRestock(null));
$('#copyReadingBtn').addEventListener('click', copyCurrentReading);

// Inline 3D viewer controls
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

// Full-screen 3D viewer dialog controls
const viewerDialog = $('#viewerDialog');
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

// History dialog controls
const historyDialog = $('#historyDialog');
const openHistory = () => {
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

// Initial UI sync & live database summary
bgmPlayer.init();
updateSoundButton();
updateSessionStats();
saveState();
renderSeriesTabs();
renderCatalogGrid();
updateSummaryBadges(getFortuneSummary());

if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
