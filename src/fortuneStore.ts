import { generateSeedFortunes, SPECIAL_TYPES } from './fortuneSeed';
import type {
  DrawnFortune,
  FortuneCategory,
  FortuneFilter,
  FortuneInput,
  FortuneLevel,
  FortuneRecord,
  FortuneSummary,
  LuckyColor,
  SpecialFortuneType,
} from './types';

const STORAGE_DB_KEY = 'lucky-claw-fortunes-db-v1';
const STORAGE_AUTH_KEY = 'lucky-claw-admin-auth-v1';

export const VALID_CATEGORIES = new Set<FortuneCategory>(['all', 'love', 'work', 'money', 'mind']);
export const VALID_LEVELS = new Set<FortuneLevel>(['good', 'neutral', 'caution', 'special']);
export const VALID_SPECIALS = new Set<SpecialFortuneType>(SPECIAL_TYPES);

export const LUCKY_COLORS: LuckyColor[] = [
  { name: 'ชมพูซากุระ', hex: '#f48fb1' },
  { name: 'ม่วงลาเวนเดอร์', hex: '#b388eb' },
  { name: 'ฟ้าพาสเทล', hex: '#7cc6fe' },
  { name: 'เขียวมิ้นต์', hex: '#74d3ae' },
  { name: 'เหลืองทองประกาย', hex: '#ffd166' },
  { name: 'ส้มพีชละมุน', hex: '#ff9f76' },
  { name: 'ครีมไข่มุก', hex: '#f2e0c4' },
  { name: 'แดงโคมญี่ปุ่น', hex: '#ef5b78' },
];

export const LUCKY_TIMES: string[] = [
  '08:00 – 10:30 น. (เช้าเปิดรับพลังใหม่)',
  '10:30 – 12:30 น. (สายงานลื่นไหล)',
  '13:30 – 15:30 น. (บ่ายไอเดียแล่น)',
  '16:00 – 18:00 น. (เย็นรับข่าวดี)',
  '18:30 – 20:30 น. (ค่ำอบอุ่นสบายใจ)',
  '20:30 – 22:00 น. (ดึกสงบ เหมาะทบทวน)',
];

export const LUCKY_ITEMS: string[] = [
  'สมุดโน้ตเล่มโปรด',
  'เครื่องดื่มอุ่น ๆ สักแก้ว',
  'พวงกุญแจโทนพาสเทล',
  'ปากกาหมึกสีน้ำเงิน',
  'ผ้าเช็ดหน้าหรือกระเป๋าใบเล็ก',
  'หูฟังเพลงจังหวะสบาย',
  'ต้นไม้จิ๋วหรือดอกไม้บนโต๊ะ',
  'แก้วน้ำใสสะอาด',
  'นาฬิกาข้อมือคู่ใจ',
  'ขนมหวานชิ้นเล็กเติมพลัง',
];

const DEEP_INSIGHTS: Record<FortuneCategory, Record<FortuneLevel, string[]>> = {
  all: {
    good: [
      'จังหวะภาพรวมของคุณกำลังเปิดรับกระแสบวก สิ่งที่เคยค้างคาหรือรอดูท่าทีมีแนวโน้มขยับไปข้างหน้าอย่างเป็นธรรมชาติ ลองเริ่มจากเรื่องที่ทำได้ทันทีโดยไม่ต้องรอให้สมบูรณ์แบบทุกอย่าง',
      'พลังงานรอบตัวช่วงนี้ค่อนข้างเอื้อต่อการเริ่มต้นและการพูดคุยกับผู้คน หากมีไอเดียหรือคำขอเล็ก ๆ ที่เก็บไว้มานาน วันนี้เหมาะจะส่งสัญญาณออกไปแล้วปล่อยให้จังหวะพาไป',
    ],
    neutral: [
      'วันนี้เป็นจังหวะแห่งความสมดุล ไม่หวือหวาแต่มีความมั่นคงซ่อนอยู่ การจัดระเบียบสิ่งรอบตัว เคลียร์เรื่องเล็ก ๆ ให้โล่ง และรักษาจังหวะของตัวเองจะช่วยให้ปลายวันเบาสบายกว่าที่คิด',
      'แม้ยังไม่เห็นความเปลี่ยนแปลงใหญ่ในทันที แต่รายละเอียดที่คุณดูแลอย่างใจเย็นในวันนี้กำลังปูทางให้ก้าวถัดไปราบรื่นขึ้นอย่างเงียบ ๆ',
    ],
    caution: [
      'คำทำนายเตือนสติไม่ได้แปลว่าจะมีเรื่องร้าย แต่ชวนให้คุณชะลอจังหวะลงเล็กน้อยก่อนรับปากหรือรีบตัดสินใจ การตรวจสอบรายละเอียดซ้ำอีกหนึ่งรอบจะช่วยตัดความกังวลได้มาก',
      'ช่วงนี้อาจมีเรื่องจุกจิกหรืออารมณ์เหนื่อยล้าแทรกเข้ามาได้ง่าย ลองแยกเรื่องสำคัญออกจากเรื่องเร่งด่วน แล้วให้พื้นที่ตัวเองได้พักหายใจก่อนตอบสนอง',
    ],
    special: [
      'ข้อความพิเศษนี้ปรากฏขึ้นเพื่อย้ำว่าจังหวะเล็ก ๆ ที่ดูเหมือนเรื่องบังเอิญอาจมีนัยสำคัญกว่าที่ตาเห็น ลองสังเกตบทสนทนา โอกาส หรือแรงบันดาลใจที่ผ่านเข้ามาวันนี้ให้ดี',
      'พลังแห่งความโชคดีในรอบนี้เด่นเป็นพิเศษ เหมาะแก่การตั้งความตั้งใจดี ๆ ให้ตัวเองและเปิดใจรับความสุขรูปแบบใหม่ที่อาจมาเคาะประตูแบบไม่ทันตั้งตัว',
    ],
  },
  love: {
    good: [
      'บรรยากาศด้านความสัมพันธ์อบอุ่นและเปิดกว้างเป็นพิเศษ คำพูดที่จริงใจและท่าทีที่อ่อนโยนจะช่วยเชื่อมความเข้าใจให้ลึกซึ้งขึ้น ทั้งคนมีคู่และคนโสดมีเกณฑ์ได้รอยยิ้มจากคนใกล้ตัว',
      'ความเอาใจใส่ในเรื่องเล็กน้อย เช่น การถามไถ่หรือการรับฟังอย่างตั้งใจ จะกลายเป็นเสน่ห์สำคัญที่ทำให้ความสัมพันธ์ช่วงนี้เบาสบายและน่าจดจำ',
    ],
    neutral: [
      'เรื่องหัวใจอยู่ในช่วงนิ่งสงบและค่อยเป็นค่อยไป เป็นเวลาที่ดีในการเรียนรู้จังหวะของกันและกัน หรือกลับมาดูแลความสุขของตัวเองให้เต็มก่อนจะคาดหวังจากใคร',
      'ความสัมพันธ์ที่ดีไม่จำเป็นต้องหวือหวาทุกวัน การรักษาความสม่ำเสมอและการให้พื้นที่ส่วนตัวแก่กันอย่างพอดีคือรากฐานที่มั่นคงที่สุดในเวลานี้',
    ],
    caution: [
      'ช่วงนี้อาจเกิดความเข้าใจคลาดเคลื่อนได้ง่ายจากการตีความคำพูดหรือข้อความสั้น ๆ ลองถามกันตรง ๆ ด้วยน้ำเสียงนุ่มนวลแทนการเก็บไปคิดคนเดียว จะช่วยให้คลี่คลายได้ไวมาก',
      'ระวังความเหนื่อยล้าจากเรื่องอื่นที่เผลอพกมาลงกับคนใกล้ตัว หากรู้สึกตึง ๆ ลองพักใจสักครู่ก่อนคุยเรื่องสำคัญ แล้วบรรยากาศจะกลับมาอ่อนโยนขึ้น',
    ],
    special: [
      'สัญญาณพิเศษแห่งความรักกำลังส่องประกาย ไม่ว่าจะเป็นความประทับใจใหม่หรือช่วงเวลาหวาน ๆ กับคนเดิม การเปิดใจและซื่อสัตย์กับความรู้สึกตัวเองจะนำพาโมเมนต์ดี ๆ มาให้',
      'ช่วงเวลาทองของหัวใจมักเริ่มจากความกล้าเล็ก ๆ ที่จะยิ้มให้ก่อนหรือเอ่ยคำขอบคุณอย่างจริงใจ ลองส่งต่อความอบอุ่นนั้นออกไปในวันนี้',
    ],
  },
  work: {
    good: [
      'จังหวะการงานและการเรียนรู้กำลังไหลลื่น ความตั้งใจที่คุณสะสมมาเริ่มส่งผลชัดเจนและมีเกณฑ์ได้รับคำชื่นชมหรือแรงสนับสนุนจากเพื่อนร่วมงานและผู้ใหญ่',
      'สมองปลอดโปร่งเหมาะกับการวางแผน แก้โจทย์ยาก หรือนำเสนอแนวคิดใหม่ ลองจัดเวลาช่วงที่สมาธิดีที่สุดให้กับงานชิ้นสำคัญแล้วผลลัพธ์จะน่าพอใจมาก',
    ],
    neutral: [
      'งานวันนี้เดินหน้าไปตามจังหวะปกติ เหมาะกับการเก็บรายละเอียด สะสางงานค้าง และปรับระบบการทำงานให้คล่องตัวขึ้นเพื่อรองรับงานใหญ่ในอนาคต',
      'แม้ยังไม่ใช่วันที่ต้องเร่งสปีดเต็มกำลัง แต่การสื่อสารให้ชัดเจนและจดบันทึกขอบเขตงานไว้ครบถ้วนจะช่วยให้ทุกอย่างจบได้อย่างเรียบร้อย',
    ],
    caution: [
      'ระวังการรับงานหลายอย่างพร้อมกันจนพลังงานกระจาย ลองเรียงลำดับความสำคัญแค่ 2–3 เรื่องหลัก และตรวจทานไฟล์หรือกำหนดส่งอีกครั้งก่อนกดส่ง',
      'หากพบความเห็นต่างในทีม ลองฟังเหตุผลของอีกฝ่ายให้จบก่อนเสนอทางออก การรักษาความนิ่งและใช้ข้อมูลคุยกันจะช่วยลดแรงเสียดทานได้ดี',
    ],
    special: [
      'โอกาสพิเศษด้านการงานกำลังเคลื่อนเข้ามา อาจมาในรูปของโปรเจกต์ท้าทาย คนชวนร่วมมือ หรือไอเดียที่ต่อยอดได้ไกลกว่าที่คาดไว้ จงเชื่อมั่นในฝีมือของตัวเอง',
      'จังหวะนี้เหมาะแก่การก้าวออกจากกรอบเดิมทีละนิด ความกล้าทดลองวิธีใหม่จะเปิดประตูไปสู่ความก้าวหน้าที่น่าภูมิใจ',
    ],
  },
  money: {
    good: [
      'กระแสการเงินมีความคล่องตัวและมีเกณฑ์ได้รับข่าวดีเรื่องรายได้ ผลตอบแทน หรือจังหวะซื้อของที่คุ้มค่า เป็นช่วงที่ดีในการแบ่งส่วนหนึ่งเก็บออมต่อยอดความมั่นคง',
      'การวางแผนและวินัยที่คุณดูแลมาเริ่มเห็นผลชัดเจน มีโอกาสพบช่องทางเสริมรายได้หรือจัดการค่าใช้จ่ายได้ลงตัวกว่าที่คิด',
    ],
    neutral: [
      'การเงินอยู่ในระดับประคองตัวได้ดี ไม่มีเหตุฉุกเฉินให้กังวล การจดบันทึกรายรับรายจ่ายสั้น ๆ และแยกงบของจำเป็นกับของอยากได้จะช่วยให้สบายใจตลอดสัปดาห์',
      'ช่วงนี้เหมาะกับการทบทวนแผนออมระยะกลางและเช็กค่าใช้จ่ายประจำที่อาจปรับลดได้โดยไม่กระทบคุณภาพชีวิต',
    ],
    caution: [
      'ระวังการใช้จ่ายตามอารมณ์หรือโปรโมชันเร่งด่วน ลองตั้งกฎพักตัดสินใจ 24 ชั่วโมงก่อนซื้อของชิ้นที่ไม่จำเป็น แล้วคุณจะภูมิใจกับการคุมงบของตัวเอง',
      'หากมีเรื่องต้องตกลงเกี่ยวกับเงิน สัญญา หรือการโอน ควรตรวจเช็กตัวเลขและเงื่อนไขให้ถี่ถ้วนทุกครั้งเพื่อป้องกันความผิดพลาดเล็กน้อย',
    ],
    special: [
      'สัญญาณดีด้านโชคลาภและโอกาสทางการเงินกำลังเปิดทาง ความรอบคอบควบคู่กับความกล้าคว้าจังหวะที่เหมาะสมจะนำพาความมั่งคั่งเล็ก ๆ น้อย ๆ มาเติมรอยยิ้ม',
      'ช่วงเวลานี้มีเกณฑ์ได้ของถูกใจหรือผลตอบแทนเกินคาด อย่าลืมแบ่งส่วนหนึ่งไว้ดูแลตัวเองและส่วนหนึ่งไว้เป็นทุนสำรองแห่งความสบายใจ',
    ],
  },
  mind: {
    good: [
      'หัวใจของคุณกำลังกลับมามีพลังและความโปร่งเบา สิ่งที่เคยหนักอกเริ่มคลี่คลายลงทีละเปลาะ เป็นจังหวะดีที่จะชื่นชมตัวเองที่ผ่านเรื่องราวต่าง ๆ มาได้อย่างเข้มแข็ง',
      'อารมณ์สดใสและเปิดรับความสุขจากเรื่องธรรมดารอบตัวได้ดี การได้ทำสิ่งที่ชอบแม้เพียง 15 นาทีจะยิ่งเติมไฟให้วันทั้งวันงดงามขึ้น',
    ],
    neutral: [
      'ใจของคุณกำลังค่อย ๆ ปรับจังหวะเข้าสู่ความสงบ ไม่ต้องเร่งรีบให้ตัวเองเก่งหรือร่าเริงตลอดเวลา แค่ปล่อยให้วันนี้ไหลไปอย่างเป็นธรรมชาติก็เพียงพอแล้ว',
      'การพักสายตาจากหน้าจอ เดินรับลม หรือดื่มน้ำสะอาดช้า ๆ จะช่วยให้ความคิดที่พันกันค่อย ๆ คลายตัวลงอย่างนุ่มนวล',
    ],
    caution: [
      'ช่วงนี้คุณอาจเผลอกดดันตัวเองหรือแบกความคาดหวังของคนอื่นไว้มากเกินไป ลองอนุญาตให้ตัวเองพักโดยไม่รู้สึกผิด และใจดีกับตัวเองเหมือนที่ใจดีกับเพื่อนสนิท',
      'หากรู้สึกว้าวุ่นใจ ลองเขียนสิ่งที่กังวลลงกระดาษแล้วแยกออกเป็นสิ่งที่ควบคุมได้กับควบคุมไม่ได้ ภาระในใจจะเบาลงอย่างเห็นได้ชัด',
    ],
    special: [
      'ข้อความพิเศษนี้ส่งมากอดใจคุณอย่างอ่อนโยน เพื่อบอกว่าความพยายามเงียบ ๆ ที่คุณทำมาไม่ได้สูญเปล่าเลย เรื่องดี ๆ ที่คู่ควรกับคุณกำลังค่อย ๆ เดินทางมาถึง',
      'วันนี้คือจังหวะมหัศจรรย์ของการคืนดีกับตัวเอง วางอดีตที่ผ่านไปแล้วลงเบา ๆ แล้วเปิดพื้นที่ให้รอยยิ้มและความหวังใหม่เข้ามาแทนที่',
    ],
  },
};

interface SavedAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface ValidationResult {
  ok: boolean;
  errors: string[];
  data: Partial<FortuneRecord>;
}

export interface StoreMutationResult {
  ok: boolean;
  notFound?: boolean;
  errors?: string[];
  fortune?: FortuneRecord;
  removed?: FortuneRecord;
}

export interface BulkImportResult {
  ok: boolean;
  errors?: string[];
  addedCount?: number;
  skippedCount?: number;
  skipped?: Array<{ index: number; errors: string[] }>;
}

export interface AdminAuthResult {
  ok: boolean;
  error?: string;
}

export interface AdminAuthStatus {
  needsSetup: boolean;
  authenticated: boolean;
}

function isFortuneCategory(val: unknown): val is FortuneCategory {
  return typeof val === 'string' && VALID_CATEGORIES.has(val as FortuneCategory);
}

function isFortuneLevel(val: unknown): val is FortuneLevel {
  return typeof val === 'string' && VALID_LEVELS.has(val as FortuneLevel);
}

function isSpecialType(val: unknown): val is SpecialFortuneType {
  return typeof val === 'string' && VALID_SPECIALS.has(val as SpecialFortuneType);
}

function randomHex(byteLength = 4): string {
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

async function sha256Hex(text: string): Promise<string> {
  if (globalThis.crypto && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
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

async function hashPasscode(passcode: string, salt: string): Promise<string> {
  let digest = await sha256Hex(`${salt}:${passcode}`);
  for (let i = 0; i < 64; i++) {
    digest = await sha256Hex(`${digest}:${salt}:${i}`);
  }
  return digest;
}

export class ClientFortuneStore {
  public fortunes: FortuneRecord[] = [];
  private decks = new Map<string, string[]>();
  private authenticated = false;

  constructor() {
    this.loadOrSeed();
  }

  public loadOrSeed(): void {
    try {
      const saved = localStorage.getItem(STORAGE_DB_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.fortunes = parsed as FortuneRecord[];
          return;
        }
      }
    } catch {
      // Fall back to fresh seed if localStorage is corrupt or unavailable
    }
    this.fortunes = generateSeedFortunes();
  }

  public persist(): void {
    this.decks.clear();
    try {
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(this.fortunes));
    } catch {
      // Ignore storage quota errors while keeping in-memory state updated
    }
  }

  public resetToDefault(): FortuneSummary {
    this.fortunes = generateSeedFortunes();
    this.decks.clear();
    try {
      localStorage.removeItem(STORAGE_DB_KEY);
    } catch {
      // Ignore storage errors
    }
    return this.getSummary();
  }

  public getSummary(): FortuneSummary {
    const byCategory: Record<FortuneCategory, number> = {
      all: 0,
      love: 0,
      work: 0,
      money: 0,
      mind: 0,
    };
    const byLevel: Record<FortuneLevel, number> = {
      good: 0,
      neutral: 0,
      caution: 0,
      special: 0,
    };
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

  public list({ category, level, specialType, status, q }: FortuneFilter = {}): FortuneRecord[] {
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

  public validatePayload(input: FortuneInput, isPartial = false): ValidationResult {
    const errors: string[] = [];
    const out: Partial<FortuneRecord> = {};

    if (!isPartial || input.category !== undefined) {
      if (!isFortuneCategory(input.category)) {
        errors.push('หมวดหมู่ไม่ถูกต้อง');
      } else {
        out.category = input.category;
      }
    }

    if (!isPartial || input.level !== undefined) {
      if (!isFortuneLevel(input.level)) {
        errors.push('ระดับคำทำนายไม่ถูกต้อง');
      } else {
        out.level = input.level;
      }
    }

    const effectiveLevel = out.level ?? input._existingLevel;
    if (effectiveLevel === 'special') {
      const sp = input.specialType;
      if (!isPartial || input.specialType !== undefined || out.level === 'special') {
        if (!isSpecialType(sp)) {
          errors.push('กรุณาเลือกประเภทข้อความพิเศษให้ถูกต้อง');
        } else {
          out.specialType = sp;
        }
      }
    } else if (out.level && out.level !== 'special') {
      out.specialType = null;
    }

    const checkText = (
      field: 'title' | 'message' | 'guidance',
      label: string,
      maxLen: number
    ): void => {
      if (!isPartial || input[field] !== undefined) {
        const val = typeof input[field] === 'string' ? input[field]!.trim() : '';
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

  public create(input: FortuneInput): StoreMutationResult {
    const v = this.validatePayload(input, false);
    if (!v.ok) return { ok: false, errors: v.errors };
    const category = v.data.category as FortuneCategory;
    const level = v.data.level as FortuneLevel;
    const record: FortuneRecord = {
      id: `f-${category}-${randomHex(4)}`,
      category,
      level,
      specialType: level === 'special' ? (v.data.specialType ?? null) : null,
      title: v.data.title as string,
      message: v.data.message as string,
      guidance: v.data.guidance as string,
      enabled: v.data.enabled ?? true,
      createdAt: new Date().toISOString(),
    };
    this.fortunes.unshift(record);
    this.persist();
    return { ok: true, fortune: record };
  }

  public update(id: string, input: FortuneInput): StoreMutationResult {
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
    const next: FortuneRecord = {
      ...existing,
      ...v.data,
      updatedAt: new Date().toISOString(),
    };
    if (next.level !== 'special') next.specialType = null;
    this.fortunes[idx] = next;
    this.persist();
    return { ok: true, fortune: next };
  }

  public delete(id: string): StoreMutationResult {
    const idx = this.fortunes.findIndex((f) => f.id === id);
    if (idx < 0) return { ok: false, notFound: true };
    const [removed] = this.fortunes.splice(idx, 1);
    this.persist();
    return { ok: true, removed };
  }

  public bulkImport(items: unknown): BulkImportResult {
    if (!Array.isArray(items) || items.length === 0) {
      return {
        ok: false,
        errors: ['รูปแบบข้อมูลนำเข้าต้องเป็นรายการคำทำนายอย่างน้อย 1 รายการ'],
      };
    }
    if (items.length > 500) {
      return { ok: false, errors: ['นำเข้าได้สูงสุดครั้งละ 500 รายการ'] };
    }
    const added: FortuneRecord[] = [];
    const skipped: Array<{ index: number; errors: string[] }> = [];
    for (let i = 0; i < items.length; i++) {
      const candidate = (items[i] ?? {}) as FortuneInput;
      const v = this.validatePayload(candidate, false);
      if (!v.ok) {
        skipped.push({ index: i, errors: v.errors });
        continue;
      }
      const category = v.data.category as FortuneCategory;
      const level = v.data.level as FortuneLevel;
      added.push({
        id: `f-${category}-${randomHex(4)}`,
        category,
        level,
        specialType: level === 'special' ? (v.data.specialType ?? null) : null,
        title: v.data.title as string,
        message: v.data.message as string,
        guidance: v.data.guidance as string,
        enabled: v.data.enabled ?? true,
        createdAt: new Date().toISOString(),
      });
    }
    if (added.length > 0) {
      this.fortunes.unshift(...added);
      this.persist();
    }
    return { ok: true, addedCount: added.length, skippedCount: skipped.length, skipped };
  }

  public exportPayload(): { exportedAt: string; count: number; fortunes: FortuneRecord[] } {
    return {
      exportedAt: new Date().toISOString(),
      count: this.fortunes.length,
      fortunes: this.fortunes,
    };
  }

  public draw(category: string = 'all', recentIds: string[] = []): DrawnFortune | null {
    const safeCat: FortuneCategory = isFortuneCategory(category) ? category : 'all';
    const recentSet = new Set<string>(Array.isArray(recentIds) ? recentIds.slice(0, 60) : []);

    let pool = this.fortunes.filter((f) => f.enabled && f.category === safeCat);
    if (pool.length === 0) {
      pool = this.fortunes.filter((f) => f.enabled);
    }
    if (pool.length === 0) {
      return null;
    }

    const r = Math.random();
    const preferredOrder: FortuneLevel[] =
      r < 0.42
        ? ['good', 'neutral', 'special', 'caution']
        : r < 0.72
          ? ['neutral', 'good', 'caution', 'special']
          : r < 0.90
            ? ['caution', 'neutral', 'good', 'special']
            : ['special', 'good', 'neutral', 'caution'];

    let chosen: FortuneRecord | null = null;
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
      let pickedId: string;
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
    const luckyTime = LUCKY_TIMES[Math.floor(Math.random() * LUCKY_TIMES.length)];
    const luckyItem = LUCKY_ITEMS[Math.floor(Math.random() * LUCKY_ITEMS.length)];
    const insightPool =
      DEEP_INSIGHTS[chosen.category]?.[chosen.level] || DEEP_INSIGHTS.all.good;
    const deepInsight = insightPool[Math.floor(Math.random() * insightPool.length)];

    return {
      ...chosen,
      luckyColor,
      luckyNumber,
      luckyTime,
      luckyItem,
      deepInsight,
    };
  }

  private _readSavedAuth(): SavedAuthRecord | null {
    try {
      const raw = localStorage.getItem(STORAGE_AUTH_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof (parsed as SavedAuthRecord).salt === 'string' &&
        typeof (parsed as SavedAuthRecord).hash === 'string'
      ) {
        return parsed as SavedAuthRecord;
      }
    } catch {
      return null;
    }
    return null;
  }

  public getAuthStatus(): AdminAuthStatus {
    const saved = this._readSavedAuth();
    return {
      needsSetup: !saved,
      authenticated: this.authenticated,
    };
  }

  public async setupFirstAdmin(password: string): Promise<AdminAuthResult> {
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
      const rec: SavedAuthRecord = { salt, hash, createdAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(rec));
    } catch {
      return { ok: false, error: 'ไม่สามารถบันทึกรหัสผ่านในเบราว์เซอร์ได้' };
    }
    this.authenticated = true;
    return { ok: true };
  }

  public async loginAdmin(password: string): Promise<AdminAuthResult> {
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

  public logoutAdmin(): void {
    this.authenticated = false;
  }
}

export const fortuneStore = new ClientFortuneStore();
export { SPECIAL_TYPES };
