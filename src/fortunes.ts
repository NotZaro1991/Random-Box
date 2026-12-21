import { fortuneStore, SPECIAL_TYPES } from './fortuneStore';
import type {
  DrawnFortune,
  FortuneCategory,
  FortuneLevel,
  FortuneLevelMeta,
  FortuneSummary,
  MissMessage,
} from './types';

export const CATEGORY_LABELS: Record<FortuneCategory, string> = {
  all: 'ดวงทั่วไป',
  love: 'ความรัก',
  work: 'การงาน',
  money: 'การเงิน',
  mind: 'กำลังใจ',
};

export const LEVEL_META: Record<FortuneLevel, FortuneLevelMeta> = {
  good: {
    label: 'ด้านดี',
    desc: 'พลังงานบวกและโอกาสสดใส',
    tone: 'level-good',
    icon: '✦',
  },
  neutral: {
    label: 'ปานกลาง',
    desc: 'สมดุลและค่อยเป็นค่อยไป',
    tone: 'level-neutral',
    icon: '◇',
  },
  caution: {
    label: 'ควรระวัง',
    desc: 'คำแนะนำเตือนสติอย่างอ่อนโยน',
    tone: 'level-caution',
    icon: '✧',
  },
  special: {
    label: 'ข้อความพิเศษ',
    desc: 'ข้อความหายากประจำวัน',
    tone: 'level-special',
    icon: '★',
  },
};

export { SPECIAL_TYPES };

export const MISS_MESSAGES: MissMessage[] = [
  {
    title: 'อุ๊ย! น้องหลุดมือนิดเดียว',
    message: 'ขาคีบจับได้แล้ว แต่น้องดิ้นดุ๊กดิ๊กกลิ้งกลับลงตู้ไปซะก่อน',
    tip: 'ตุ๊กตาแต่ละตัวมีโอกาสติดมือไม่เท่ากัน หยอดเหรียญฟรีแล้วลองคีบใหม่อีกครั้งได้เลย!',
  },
  {
    title: 'เกือบได้แล้ว! อีกรอบต้องติดมือ',
    message: 'ตุ๊กตาตัวอ้วนกลมไปหน่อย เลยลื่นหลุดออกจากขาคีบกลางทาง',
    tip: 'ลองคลิกเล็งตุ๊กตาที่โอกาสคีบสูงในตู้ หรือหยอดเหรียญลุ้นตัวแรร์ต่อได้เลย',
  },
  {
    title: 'น้องแอบกลิ้งหนีไปซ่อนตัว!',
    message: 'ขาคีบยกขึ้นมาได้ครึ่งทางแล้ว น้องกระโดดตุ้บกลับลงกองตุ๊กตา',
    tip: 'หยอดเหรียญหน้าตู้ได้ฟรีไม่จำกัด ลองลุ้นรอบถัดไปกันเถอะ!',
  },
  {
    title: 'หวุดหวิดมาก! ขาคีบสะบัดหลุด',
    message: 'เหมือนน้องยังอยากเล่นซ่อนแอบกับคุณอีกสักรอบนะ',
    tip: 'สูดหายใจลึก ๆ หยอดเหรียญแล้วกดคีบใหม่ รอบนี้อาจจะแม่นเป๊ะเลยก็ได้!',
  },
  {
    title: 'ตุ้บ! ตุ๊กตาหล่นกลับลงพื้นนุ่ม ๆ',
    message: 'จังหวะรอบนี้ขอพักหายใจนิดหนึ่ง แต่ความโชคดียังรออยู่ในตู้เสมอ',
    tip: 'กดสุ่มตุ๊กตาในตู้ หรือหยอดเหรียญเพื่อลองคีบตัวเดิมซ้ำอีกครั้งได้เลย!',
  },
];

export function pickMissMessage(): MissMessage {
  return MISS_MESSAGES[Math.floor(Math.random() * MISS_MESSAGES.length)];
}

export function getFortuneSummary(): FortuneSummary {
  return fortuneStore.getSummary();
}

export function drawFortune(
  category: FortuneCategory,
  recentIds: string[] = []
): { fortune: DrawnFortune; summary: FortuneSummary } {
  const fortune = fortuneStore.draw(category, recentIds);
  if (!fortune) {
    throw new Error('ไม่พบคำทำนายที่เปิดใช้งานอยู่ในระบบ');
  }
  return {
    fortune,
    summary: fortuneStore.getSummary(),
  };
}
