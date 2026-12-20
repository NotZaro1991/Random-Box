import { fortuneStore, SPECIAL_TYPES } from './fortuneStore.js';

export const CATEGORY_LABELS = {
  all: 'ดวงทั่วไป',
  love: 'ความรัก',
  work: 'การงาน',
  money: 'การเงิน',
  mind: 'กำลังใจ',
};

export const LEVEL_META = {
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

export const MISS_MESSAGES = [
  {
    title: 'อุ๊ย! น้องหลุดมือนิดเดียว',
    message: 'ขาคีบจับได้แล้ว แต่น้องดิ้นดุ๊กดิ๊กกลิ้งกลับลงตู้ไปซะก่อน',
    tip: 'โอกาสคีบได้-ไม่ได้คือ 50/50 ลองกดคีบใหม่อีกครั้ง น้องรออยู่!',
  },
  {
    title: 'เกือบได้แล้ว! อีกรอบต้องติดมือ',
    message: 'ตุ๊กตาตัวอ้วนกลมไปหน่อย เลยลื่นหลุดออกจากขาคีบกลางทาง',
    tip: 'ลองคลิกเล็งตุ๊กตาตัวที่ชอบในตู้ หรือกดคีบอีกครั้งได้เลย',
  },
  {
    title: 'น้องแอบกลิ้งหนีไปซ่อนตัว!',
    message: 'ขาคีบยกขึ้นมาได้ครึ่งทางแล้ว น้องกระโดดตุ้บกลับลงกองตุ๊กตา',
    tip: 'ไม่เสียเหรียญ เล่นฟรีไม่จำกัด ลองลุ้นรอบถัดไปกันเถอะ!',
  },
  {
    title: 'หวุดหวิดมาก! ขาคีบสะบัดหลุด',
    message: 'เหมือนน้องยังอยากเล่นซ่อนแอบกับคุณอีกสักรอบนะ',
    tip: 'สูดหายใจลึก ๆ แล้วกดคีบใหม่ รอบนี้อาจจะแม่นเป๊ะเลยก็ได้!',
  },
  {
    title: 'ตุ้บ! ตุ๊กตาหล่นกลับลงพื้นนุ่ม ๆ',
    message: 'ดวง 50/50 รอบนี้ขอพักหายใจนิดหนึ่ง แต่ความโชคดียังรออยู่ในตู้',
    tip: 'กดปุ่มสุ่มตุ๊กตาในตู้ หรือลองคีบตัวเดิมซ้ำอีกครั้งได้เลย!',
  },
];

export function pickMissMessage() {
  return MISS_MESSAGES[Math.floor(Math.random() * MISS_MESSAGES.length)];
}

export function getFortuneSummary() {
  return fortuneStore.getSummary();
}

export function drawFortune(category, recentIds = []) {
  const fortune = fortuneStore.draw(category, recentIds);
  if (!fortune) {
    throw new Error('ไม่พบคำทำนายที่เปิดใช้งานอยู่ในระบบ');
  }
  return {
    fortune,
    summary: fortuneStore.getSummary(),
  };
}
