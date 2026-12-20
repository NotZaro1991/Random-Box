import { generateSeedFortunes, SPECIAL_TYPES } from './fortuneSeed.js';

const STORAGE_DB_KEY = 'lucky-claw-fortunes-db-v1';
const STORAGE_AUTH_KEY = 'lucky-claw-admin-auth-v1';

export const VALID_CATEGORIES = new Set(['all', 'love', 'work', 'money', 'mind']);
export const VALID_LEVELS = new Set(['good', 'neutral', 'caution', 'special']);
export const VALID_SPECIALS = new Set(SPECIAL_TYPES);

export const LUCKY_COLORS = [
  { name: 'ชมพูซากุระ', hex: '#f48fb1' },
  { name: 'ม่วงลาเวนเดอร์', hex: '#b388eb' },
  { name: 'ฟ้าพาสเทล', hex: '#7cc6fe' },
  { name: 'เขียวมิ้นต์', hex: '#74d3ae' },
  { name: 'เหลืองทองประกาย', hex: '#ffd166' },
  { name: 'ส้มพีชละมุน', hex: '#ff9f76' },
  { name: 'ครีมไข่มุก', hex: '#f2e0c4' },
  { name: 'แดงโคมญี่ปุ่น', hex: '#ef5b78' },
];

function randomHex(byteLength = 4) {
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(byteLength);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < byteLength * 2; i++) {
    out += Math.floor(Math.random() * 16).toString(16);
  }
  return out;
}

async function sha256Hex(text) {
  if (globalThis.crypto && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Pure JS fallback hash when SubtleCrypto is unavailable on insecure contexts
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

async function hashPasscode(passcode, salt) {
  // Iterative salted SHA-256 stretching in pure browser JavaScript
  let digest = await sha256Hex(`${salt}:${passcode}`);
  for (let i = 0; i < 64; i++) {
    digest = await sha256Hex(`${digest}:${salt}:${i}`);
  }
  return digest;
}

class ClientFortuneStore {
  constructor() {
    this.fortunes = [];
    this.decks = new Map();
    this.authenticated = false;
    this.loadOrSeed();
  }

  loadOrSeed() {
    try {
      const saved = localStorage.getItem(STORAGE_DB_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.fortunes = parsed;
          return;
        }
      }
    } catch {
      // Fall back to fresh seed if localStorage is corrupt or unavailable
    }
    this.fortunes = generateSeedFortunes();
  }

  persist() {
    this.decks.clear();
    try {
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(this.fortunes));
    } catch {
      // Ignore storage quota errors while keeping in-memory state updated
    }
  }

  resetToDefault() {
    this.fortunes = generateSeedFortunes();
    this.decks.clear();
    try {
      localStorage.removeItem(STORAGE_DB_KEY);
    } catch {
      // Ignore storage errors
    }
    return this.getSummary();
  }

  getSummary() {
    const byCategory = { all: 0, love: 0, work: 0, money: 0, mind: 0 };
    const byLevel = { good: 0, neutral: 0, caution: 0, special: 0 };
    let enabledCount = 0;
    for (const f of this.fortunes) {
      if (f.enabled) enabledCount += 1;
      if (byCategory[f.category] !== undefined) byCategory[f.category] += 1;
      if (byLevel[f.level] !== undefined) byLevel[f.level] += 1;
    }
    return {
      total: this.fortunes.length,
      enabled: enabledCount,
      disabled: this.fortunes.length - enabledCount,
      byCategory,
      byLevel,
    };
  }

  list({ category, level, specialType, status, q } = {}) {
    const query = typeof q === 'string' ? q.trim().toLowerCase() : '';
    return this.fortunes.filter((f) => {
      if (category && category !== 'any' && f.category !== category) return false;
      if (level && level !== 'any' && f.level !== level) return false;
      if (specialType && specialType !== 'any' && f.specialType !== specialType) return false;
      if (status === 'enabled' && !f.enabled) return false;
      if (status === 'disabled' && f.enabled) return false;
      if (query) {
        const hay = `${f.title} ${f.message} ${f.guidance} ${f.specialType || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  validatePayload(input, isPartial = false) {
    const errors = [];
    const out = {};

    if (!isPartial || input.category !== undefined) {
      if (!VALID_CATEGORIES.has(input.category)) {
        errors.push('หมวดหมู่ไม่ถูกต้อง');
      } else {
        out.category = input.category;
      }
    }

    if (!isPartial || input.level !== undefined) {
      if (!VALID_LEVELS.has(input.level)) {
        errors.push('ระดับคำทำนายไม่ถูกต้อง');
      } else {
        out.level = input.level;
      }
    }

    const effectiveLevel = out.level ?? input._existingLevel;
    if (effectiveLevel === 'special') {
      const sp = input.specialType;
      if (!isPartial || input.specialType !== undefined || out.level === 'special') {
        if (!VALID_SPECIALS.has(sp)) {
          errors.push('กรุณาเลือกประเภทข้อความพิเศษให้ถูกต้อง');
        } else {
          out.specialType = sp;
        }
      }
    } else if (out.level && out.level !== 'special') {
      out.specialType = null;
    }

    const checkText = (field, label, maxLen) => {
      if (!isPartial || input[field] !== undefined) {
        const val = typeof input[field] === 'string' ? input[field].trim() : '';
        if (!val) errors.push(`กรุณากรอก${label}`);
        else if (val.length > maxLen) errors.push(`${label}ยาวเกิน ${maxLen} ตัวอักษร`);
        else out[field] = val;
      }
    };

    checkText('title', 'หัวข้อคำทำนาย', 120);
    checkText('message', 'ข้อความคำทำนาย', 360);
    checkText('guidance', 'แนวทางประจำวัน', 280);

    if (input.enabled !== undefined) {
      out.enabled = Boolean(input.enabled);
    } else if (!isPartial) {
      out.enabled = true;
    }

    return { ok: errors.length === 0, errors, data: out };
  }

  create(input) {
    const v = this.validatePayload(input, false);
    if (!v.ok) return { ok: false, errors: v.errors };
    const record = {
      id: `f-${v.data.category}-${randomHex(4)}`,
      ...v.data,
      specialType: v.data.level === 'special' ? v.data.specialType : null,
      createdAt: new Date().toISOString(),
    };
    this.fortunes.unshift(record);
    this.persist();
    return { ok: true, fortune: record };
  }

  update(id, input) {
    const idx = this.fortunes.findIndex((f) => f.id === id);
    if (idx < 0) return { ok: false, notFound: true, errors: ['ไม่พบคำทำนายที่ระบุ'] };
    const existing = this.fortunes[idx];
    const v = this.validatePayload(
      {
        ...input,
        _existingLevel: existing.level,
        specialType: input.specialType ?? existing.specialType,
      },
      true
    );
    if (!v.ok) return { ok: false, errors: v.errors };
    const next = {
      ...existing,
      ...v.data,
      updatedAt: new Date().toISOString(),
    };
    if (next.level !== 'special') next.specialType = null;
    this.fortunes[idx] = next;
    this.persist();
    return { ok: true, fortune: next };
  }

  delete(id) {
    const idx = this.fortunes.findIndex((f) => f.id === id);
    if (idx < 0) return { ok: false, notFound: true };
    const [removed] = this.fortunes.splice(idx, 1);
    this.persist();
    return { ok: true, removed };
  }

  bulkImport(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return {
        ok: false,
        errors: ['รูปแบบข้อมูลนำเข้าต้องเป็นรายการคำทำนายอย่างน้อย 1 รายการ'],
      };
    }
    if (items.length > 500) {
      return { ok: false, errors: ['นำเข้าได้สูงสุดครั้งละ 500 รายการ'] };
    }
    const added = [];
    const skipped = [];
    for (let i = 0; i < items.length; i++) {
      const v = this.validatePayload(items[i], false);
      if (!v.ok) {
        skipped.push({ index: i, errors: v.errors });
        continue;
      }
      added.push({
        id: `f-${v.data.category}-${randomHex(4)}`,
        ...v.data,
        specialType: v.data.level === 'special' ? v.data.specialType : null,
        createdAt: new Date().toISOString(),
      });
    }
    if (added.length > 0) {
      this.fortunes.unshift(...added);
      this.persist();
    }
    return { ok: true, addedCount: added.length, skippedCount: skipped.length, skipped };
  }

  exportPayload() {
    return {
      exportedAt: new Date().toISOString(),
      count: this.fortunes.length,
      fortunes: this.fortunes,
    };
  }

  /**
   * Balanced, non-repeating random draw across Good / Neutral / Caution / Special tiers
   */
  draw(category = 'all', recentIds = []) {
    const safeCat = VALID_CATEGORIES.has(category) ? category : 'all';
    const recentSet = new Set(Array.isArray(recentIds) ? recentIds.slice(0, 60) : []);

    let pool = this.fortunes.filter((f) => f.enabled && f.category === safeCat);
    if (pool.length === 0) {
      pool = this.fortunes.filter((f) => f.enabled);
    }
    if (pool.length === 0) {
      return null;
    }

    // Balanced tier roll: 42% good, 30% neutral, 18% caution, 10% special
    const r = Math.random();
    const preferredOrder =
      r < 0.42
        ? ['good', 'neutral', 'special', 'caution']
        : r < 0.72
          ? ['neutral', 'good', 'caution', 'special']
          : r < 0.90
            ? ['caution', 'neutral', 'good', 'special']
            : ['special', 'good', 'neutral', 'caution'];

    let chosen = null;
    for (const tier of preferredOrder) {
      const tierAll = pool.filter((f) => f.level === tier);
      if (!tierAll.length) continue;

      const deckKey = `${safeCat}:${tier}`;
      let deck = this.decks.get(deckKey);
      if (!deck || deck.length === 0) {
        deck = tierAll.map((f) => f.id);
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = deck[i];
          deck[i] = deck[j];
          deck[j] = tmp;
        }
        this.decks.set(deckKey, deck);
      }

      const pickIdx = deck.findIndex((id) => !recentSet.has(id));
      let pickedId = null;
      if (pickIdx >= 0) {
        pickedId = deck.splice(pickIdx, 1)[0];
      } else {
        const lastId = Array.isArray(recentIds) && recentIds.length ? recentIds[0] : null;
        const alt = tierAll.filter((f) => f.id !== lastId);
        const pickFrom = alt.length ? alt : tierAll;
        pickedId = pickFrom[Math.floor(Math.random() * pickFrom.length)].id;
      }

      const found = tierAll.find((f) => f.id === pickedId);
      if (found) {
        chosen = found;
        break;
      }
    }

    if (!chosen) {
      chosen = pool[Math.floor(Math.random() * pool.length)];
    }

    const luckyColor = LUCKY_COLORS[Math.floor(Math.random() * LUCKY_COLORS.length)];
    const luckyNumber = String(Math.floor(Math.random() * 99) + 1).padStart(2, '0');

    return {
      ...chosen,
      luckyColor,
      luckyNumber,
    };
  }

  // ---------------- CLIENT-SIDE ADMIN AUTH (LOCAL STORAGE + SHA-256) ----------------
  _readSavedAuth() {
    try {
      const raw = localStorage.getItem(STORAGE_AUTH_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  getAuthStatus() {
    const saved = this._readSavedAuth();
    return {
      needsSetup: !saved,
      authenticated: this.authenticated,
    };
  }

  async setupFirstAdmin(password) {
    if (this._readSavedAuth()) {
      return { ok: false, error: 'ตั้งค่ารหัสผ่านผู้ดูแลระบบไว้แล้ว กรุณาเข้าสู่ระบบ' };
    }
    const clean = typeof password === 'string' ? password.trim() : '';
    if (clean.length < 6) {
      return { ok: false, error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' };
    }
    const salt = randomHex(16);
    const hash = await hashPasscode(clean, salt);
    try {
      localStorage.setItem(
        STORAGE_AUTH_KEY,
        JSON.stringify({ salt, hash, createdAt: new Date().toISOString() })
      );
    } catch {
      return { ok: false, error: 'ไม่สามารถบันทึกรหัสผ่านในเบราว์เซอร์ได้' };
    }
    this.authenticated = true;
    return { ok: true };
  }

  async loginAdmin(password) {
    const clean = typeof password === 'string' ? password.trim() : '';
    if (!clean) {
      return { ok: false, error: 'กรุณากรอกรหัสผ่าน' };
    }
    const saved = this._readSavedAuth();
    if (!saved) {
      return { ok: false, error: 'ยังไม่ได้ตั้งค่ารหัสผ่านผู้ดูแลระบบ' };
    }
    const candidateHash = await hashPasscode(clean, saved.salt);
    if (candidateHash !== saved.hash) {
      return { ok: false, error: 'รหัสผ่านไม่ถูกต้อง' };
    }
    this.authenticated = true;
    return { ok: true };
  }

  logoutAdmin() {
    this.authenticated = false;
  }
}

export const fortuneStore = new ClientFortuneStore();
export { SPECIAL_TYPES };
