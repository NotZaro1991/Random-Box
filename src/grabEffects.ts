import type { GrabEffectDef, GrabEffectPhase } from './types';

export const DURING_GRAB_EFFECTS: GrabEffectDef[] = [
  {
    id: 'grab-laser-lock',
    phase: 'during',
    name: 'เลเซอร์ล็อกเป้าหมาย',
    icon: '🎯',
    primaryColor: '#48f5ff',
    secondaryColor: '#ff52b8',
    hex3d: 0x48f5ff,
    sfx: [
      [880, 0, 0.08, 'sine', 0.045],
      [1174, 0.07, 0.09, 'triangle', 0.045],
    ],
  },
  {
    id: 'grab-neon-pulse',
    phase: 'during',
    name: 'คลื่นพลังนีออน',
    icon: '🟣',
    primaryColor: '#d96bff',
    secondaryColor: '#5cf2ff',
    hex3d: 0xd96bff,
    sfx: [
      [440, 0, 0.14, 'sine', 0.05],
      [660, 0.1, 0.16, 'sine', 0.05],
    ],
  },
  {
    id: 'grab-spotlight',
    phase: 'during',
    name: 'สปอตไลต์เวทีโชค',
    icon: '🔦',
    primaryColor: '#ffe27a',
    secondaryColor: '#fff6cc',
    hex3d: 0xffe27a,
    sfx: [
      [523, 0, 0.14, 'triangle', 0.05],
      [784, 0.09, 0.16, 'sine', 0.045],
    ],
  },
  {
    id: 'grab-stardust-trail',
    phase: 'during',
    name: 'ละอองดาวนำทาง',
    icon: '✨',
    primaryColor: '#ff9ae0',
    secondaryColor: '#ffe780',
    hex3d: 0xff9ae0,
    sfx: [
      [987, 0, 0.08, 'sine', 0.04],
      [1318, 0.07, 0.1, 'sine', 0.04],
      [1567, 0.14, 0.12, 'sine', 0.035],
    ],
  },
  {
    id: 'grab-electric-charge',
    phase: 'during',
    name: 'ชาร์จไฟกรงเล็บ',
    icon: '⚡',
    primaryColor: '#54e8ff',
    secondaryColor: '#ffe04d',
    hex3d: 0x54e8ff,
    sfx: [
      [360, 0, 0.07, 'sawtooth', 0.03],
      [540, 0.06, 0.07, 'sawtooth', 0.03],
      [810, 0.12, 0.09, 'triangle', 0.04],
    ],
  },
  {
    id: 'grab-sakura-breeze',
    phase: 'during',
    name: 'สายลมซากุระพัดผ่าน',
    icon: '🌸',
    primaryColor: '#ff96cc',
    secondaryColor: '#ffd4eb',
    hex3d: 0xff96cc,
    sfx: [
      [659, 0, 0.12, 'sine', 0.045],
      [784, 0.1, 0.14, 'sine', 0.045],
    ],
  },
  {
    id: 'grab-aurora-veil',
    phase: 'during',
    name: 'ม่านแสงออโรรา',
    icon: '🌌',
    primaryColor: '#48ffc8',
    secondaryColor: '#9b7dff',
    hex3d: 0x48ffc8,
    sfx: [
      [493, 0, 0.16, 'sine', 0.045],
      [740, 0.12, 0.18, 'sine', 0.045],
    ],
  },
  {
    id: 'grab-radar-scan',
    phase: 'during',
    name: 'เรดาร์จับพิกัดดวง',
    icon: '📡',
    primaryColor: '#66ff9e',
    secondaryColor: '#52e8ff',
    hex3d: 0x66ff9e,
    sfx: [
      [1046, 0, 0.08, 'sine', 0.045],
      [1046, 0.16, 0.08, 'sine', 0.04],
    ],
  },
  {
    id: 'grab-prism-shimmer',
    phase: 'during',
    name: 'ประกายรุ้งวิบวับ',
    icon: '🌈',
    primaryColor: '#ff78c8',
    secondaryColor: '#75f2ff',
    hex3d: 0xffb8e0,
    sfx: [
      [587, 0, 0.09, 'sine', 0.04],
      [740, 0.08, 0.09, 'sine', 0.04],
      [880, 0.16, 0.11, 'sine', 0.04],
    ],
  },
  {
    id: 'grab-gold-aura',
    phase: 'during',
    name: 'ออร่าทองคำเสริมมือ',
    icon: '👑',
    primaryColor: '#ffd44d',
    secondaryColor: '#ff8a4c',
    hex3d: 0xffd44d,
    sfx: [
      [523, 0, 0.12, 'triangle', 0.05],
      [659, 0.09, 0.12, 'triangle', 0.05],
      [784, 0.18, 0.14, 'sine', 0.045],
    ],
  },
];

export const WIN_GRAB_EFFECTS: GrabEffectDef[] = [
  {
    id: 'win-sakura-storm',
    phase: 'win',
    name: 'พายุซากุระโปรยปราย',
    icon: '🌸',
    primaryColor: '#ff7ec4',
    secondaryColor: '#ffe0f2',
    hex3d: 0xff8ed0,
    sfx: [
      [587, 0, 0.14, 'sine', 0.055],
      [740, 0.09, 0.14, 'sine', 0.055],
      [880, 0.18, 0.16, 'sine', 0.06],
      [1174, 0.27, 0.28, 'triangle', 0.06],
    ],
  },
  {
    id: 'win-gold-fireworks',
    phase: 'win',
    name: 'พลุทองคำเฉลิมฉลอง',
    icon: '🎆',
    primaryColor: '#ffd94d',
    secondaryColor: '#ff7b47',
    hex3d: 0xffd94d,
    sfx: [
      [523, 0, 0.12, 'triangle', 0.06],
      [659, 0.08, 0.14, 'triangle', 0.06],
      [784, 0.16, 0.16, 'sine', 0.065],
      [1046, 0.24, 0.3, 'triangle', 0.07],
    ],
  },
  {
    id: 'win-rainbow-prism',
    phase: 'win',
    name: 'ลำแสงปริซึมเจ็ดสี',
    icon: '🌈',
    primaryColor: '#ff66c4',
    secondaryColor: '#4df5ff',
    hex3d: 0x70f5ff,
    sfx: [
      [523, 0, 0.09, 'sine', 0.05],
      [659, 0.07, 0.09, 'sine', 0.05],
      [784, 0.14, 0.09, 'sine', 0.05],
      [987, 0.21, 0.1, 'sine', 0.055],
      [1318, 0.28, 0.26, 'sine', 0.06],
    ],
  },
  {
    id: 'win-starfall',
    phase: 'win',
    name: 'ฝนดาวตกขอพร',
    icon: '🌠',
    primaryColor: '#a8d8ff',
    secondaryColor: '#ffe77a',
    hex3d: 0xffe77a,
    sfx: [
      [1046, 0, 0.1, 'sine', 0.05],
      [1318, 0.08, 0.12, 'sine', 0.055],
      [1567, 0.16, 0.14, 'sine', 0.055],
      [2093, 0.25, 0.24, 'sine', 0.05],
    ],
  },
  {
    id: 'win-cyber-lightning',
    phase: 'win',
    name: 'สายฟ้านีออนช็อตดวง',
    icon: '⚡',
    primaryColor: '#00f5ff',
    secondaryColor: '#ff36a3',
    hex3d: 0x00f5ff,
    sfx: [
      [440, 0, 0.08, 'sawtooth', 0.038],
      [880, 0.07, 0.1, 'triangle', 0.055],
      [1174, 0.15, 0.12, 'triangle', 0.06],
      [1760, 0.23, 0.24, 'sine', 0.055],
    ],
  },
  {
    id: 'win-heart-fountain',
    phase: 'win',
    name: 'น้ำพุหัวใจสีชมพู',
    icon: '💖',
    primaryColor: '#ff66a8',
    secondaryColor: '#ffb8df',
    hex3d: 0xff66a8,
    sfx: [
      [659, 0, 0.13, 'sine', 0.055],
      [784, 0.1, 0.13, 'sine', 0.055],
      [987, 0.2, 0.16, 'sine', 0.06],
      [1318, 0.3, 0.26, 'sine', 0.06],
    ],
  },
  {
    id: 'win-coin-jackpot',
    phase: 'win',
    name: 'ฝนเหรียญทองแจ็กพอต',
    icon: '🪙',
    primaryColor: '#ffe04d',
    secondaryColor: '#ffae2e',
    hex3d: 0xffd038,
    sfx: [
      [1318, 0, 0.08, 'triangle', 0.06],
      [1760, 0.07, 0.1, 'sine', 0.06],
      [1318, 0.15, 0.08, 'triangle', 0.06],
      [2093, 0.22, 0.26, 'sine', 0.065],
    ],
  },
  {
    id: 'win-aurora-wave',
    phase: 'win',
    name: 'คลื่นแสงเหนือออโรรา',
    icon: '🌌',
    primaryColor: '#3effc4',
    secondaryColor: '#8d75ff',
    hex3d: 0x3effc4,
    sfx: [
      [523, 0, 0.16, 'sine', 0.055],
      [698, 0.11, 0.16, 'sine', 0.055],
      [880, 0.22, 0.18, 'sine', 0.06],
      [1174, 0.32, 0.28, 'sine', 0.06],
    ],
  },
  {
    id: 'win-crystal-shatter',
    phase: 'win',
    name: 'ประกายคริสตัลเพชรแตกตัว',
    icon: '💎',
    primaryColor: '#8cf7ff',
    secondaryColor: '#e6f9ff',
    hex3d: 0x8cf7ff,
    sfx: [
      [1174, 0, 0.09, 'sine', 0.05],
      [1480, 0.08, 0.1, 'sine', 0.055],
      [1760, 0.16, 0.12, 'sine', 0.055],
      [2349, 0.24, 0.24, 'sine', 0.05],
    ],
  },
  {
    id: 'win-divine-halo',
    phase: 'win',
    name: 'รัศมีเทวาสวรรค์',
    icon: '☀️',
    primaryColor: '#ffea75',
    secondaryColor: '#ff85d4',
    hex3d: 0xffea75,
    sfx: [
      [523, 0, 0.18, 'triangle', 0.06],
      [659, 0.09, 0.18, 'sine', 0.06],
      [784, 0.18, 0.2, 'sine', 0.065],
      [1046, 0.27, 0.3, 'triangle', 0.07],
    ],
  },
];

export const MISS_GRAB_EFFECTS: GrabEffectDef[] = [
  {
    id: 'miss-smoke-puff',
    phase: 'miss',
    name: 'ควันปุ๋งล่องหน',
    icon: '💨',
    primaryColor: '#e2d4f5',
    secondaryColor: '#b99ce0',
    hex3d: 0xd4c2eb,
    cabinetShake: true,
    sfx: [
      [380, 0, 0.12, 'triangle', 0.05],
      [270, 0.1, 0.16, 'sine', 0.045],
    ],
  },
  {
    id: 'miss-teardrop-rain',
    phase: 'miss',
    name: 'หยดน้ำตาเมฆฝน',
    icon: '🌧️',
    primaryColor: '#75cfff',
    secondaryColor: '#b3e6ff',
    hex3d: 0x75cfff,
    sfx: [
      [493, 0, 0.12, 'sine', 0.045],
      [415, 0.11, 0.14, 'sine', 0.045],
      [330, 0.22, 0.18, 'sine', 0.04],
    ],
  },
  {
    id: 'miss-dizzy-stars',
    phase: 'miss',
    name: 'ดาววิงเวียนหมุนติ้ว',
    icon: '💫',
    primaryColor: '#ffe066',
    secondaryColor: '#ff9ed2',
    hex3d: 0xffe066,
    cabinetShake: true,
    sfx: [
      [520, 0, 0.09, 'triangle', 0.05],
      [440, 0.09, 0.09, 'triangle', 0.05],
      [360, 0.18, 0.14, 'sine', 0.045],
    ],
  },
  {
    id: 'miss-wind-gust',
    phase: 'miss',
    name: 'ลมกรรโชกพัดปลิว',
    icon: '🌪️',
    primaryColor: '#9ef5e8',
    secondaryColor: '#d9c4ff',
    hex3d: 0x9ef5e8,
    sfx: [
      [620, 0, 0.1, 'sine', 0.04],
      [460, 0.09, 0.12, 'sine', 0.04],
      [310, 0.19, 0.18, 'sine', 0.04],
    ],
  },
  {
    id: 'miss-glitch-static',
    phase: 'miss',
    name: 'สัญญาณนีออนสะดุด',
    icon: '📺',
    primaryColor: '#ff4da6',
    secondaryColor: '#48f5ff',
    hex3d: 0xff4da6,
    cabinetShake: true,
    sfx: [
      [300, 0, 0.06, 'sawtooth', 0.035],
      [210, 0.07, 0.08, 'sawtooth', 0.035],
      [165, 0.16, 0.12, 'triangle', 0.04],
    ],
  },
  {
    id: 'miss-bubble-pop',
    phase: 'miss',
    name: 'ฟองสบู่แตกเป๊าะ',
    icon: '🫧',
    primaryColor: '#a6f4ff',
    secondaryColor: '#ffc2ec',
    hex3d: 0xa6f4ff,
    sfx: [
      [680, 0, 0.06, 'sine', 0.045],
      [540, 0.09, 0.06, 'sine', 0.045],
      [420, 0.18, 0.08, 'sine', 0.04],
    ],
  },
  {
    id: 'miss-ice-freeze',
    phase: 'miss',
    name: 'เกล็ดน้ำแข็งลื่นปรื๊ด',
    icon: '❄️',
    primaryColor: '#9ceeff',
    secondaryColor: '#e6fcff',
    hex3d: 0x9ceeff,
    sfx: [
      [987, 0, 0.08, 'sine', 0.04],
      [740, 0.08, 0.1, 'sine', 0.04],
      [554, 0.17, 0.14, 'sine', 0.04],
    ],
  },
  {
    id: 'miss-leaf-tumble',
    phase: 'miss',
    name: 'ใบไม้ร่วงปลิวว่อน',
    icon: '🍂',
    primaryColor: '#ffaa66',
    secondaryColor: '#ff8fb8',
    hex3d: 0xffaa66,
    sfx: [
      [440, 0, 0.12, 'triangle', 0.045],
      [392, 0.12, 0.12, 'triangle', 0.04],
      [329, 0.24, 0.18, 'sine', 0.04],
    ],
  },
  {
    id: 'miss-comic-shock',
    phase: 'miss',
    name: 'ช็อกนิด ๆ หลุดมือกึก',
    icon: '💥',
    primaryColor: '#ff7070',
    secondaryColor: '#ffe073',
    hex3d: 0xff7070,
    cabinetShake: true,
    sfx: [
      [480, 0, 0.07, 'triangle', 0.055],
      [340, 0.07, 0.09, 'triangle', 0.05],
      [220, 0.16, 0.16, 'sine', 0.05],
    ],
  },
  {
    id: 'miss-ghost-wisp',
    phase: 'miss',
    name: 'วิญญาณจิ๋วแอบแกล้ง',
    icon: '👻',
    primaryColor: '#c9a6ff',
    secondaryColor: '#8cf2ff',
    hex3d: 0xc9a6ff,
    sfx: [
      [587, 0, 0.11, 'sine', 0.045],
      [523, 0.11, 0.11, 'sine', 0.045],
      [440, 0.22, 0.18, 'sine', 0.04],
    ],
  },
];

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  color: string;
  shape: 'circle' | 'star' | 'petal' | 'heart' | 'coin' | 'shard' | 'drop' | 'smoke' | 'bubble' | 'ghost' | 'leaf';
}

interface ActiveFxRun {
  def: GrabEffectDef;
  elapsed: number;
  duration: number;
  particles: FxParticle[];
  bolts: Array<Array<{ x: number; y: number }>>;
}

function createShuffledDeck<T>(items: T[], lastId?: string): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  if (lastId && copy.length > 1 && (copy[0] as unknown as { id: string }).id === lastId) {
    const first = copy.shift()!;
    copy.push(first);
  }
  return copy;
}

function drawStar(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.35);
  ctx.bezierCurveTo(-r, -r * 0.45, -r * 0.55, -r * 1.15, 0, -r * 0.4);
  ctx.bezierCurveTo(r * 0.55, -r * 1.15, r, -r * 0.45, 0, r * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawPetal(ctx: CanvasRenderingContext2D, r: number): void {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.9, -r * 0.25, 0, r);
  ctx.quadraticCurveTo(-r * 0.9, -r * 0.25, 0, -r);
  ctx.closePath();
  ctx.fill();
}

export class GrabEffectsEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private resizeObserver: ResizeObserver;
  private activeRun: ActiveFxRun | null = null;
  private frameId = 0;
  private lastTime = 0;
  private width = 560;
  private height = 445;

  private decks: Record<GrabEffectPhase, GrabEffectDef[]> = {
    during: [],
    win: [],
    miss: [],
  };
  private lastPicked: Partial<Record<GrabEffectPhase, string>> = {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const w = Math.max(200, parent?.clientWidth || 560);
    const h = Math.max(200, parent?.clientHeight || 445);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public pickNextEffect(phase: GrabEffectPhase): GrabEffectDef {
    const source =
      phase === 'during'
        ? DURING_GRAB_EFFECTS
        : phase === 'win'
          ? WIN_GRAB_EFFECTS
          : MISS_GRAB_EFFECTS;
    if (!this.decks[phase].length) {
      this.decks[phase] = createShuffledDeck(source, this.lastPicked[phase]);
    }
    const picked = this.decks[phase].shift()!;
    this.lastPicked[phase] = picked.id;
    return picked;
  }

  public trigger(phase: GrabEffectPhase): GrabEffectDef {
    const def = this.pickNextEffect(phase);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = phase === 'during' ? 1.8 : 1.55;
    const particles = reduced ? [] : this._spawnParticles(def);
    const bolts =
      !reduced && (def.id === 'win-cyber-lightning' || def.id === 'grab-electric-charge')
        ? this._buildBolts(def.id === 'win-cyber-lightning' ? 4 : 2)
        : [];

    this.activeRun = {
      def,
      elapsed: 0,
      duration,
      particles,
      bolts,
    };

    if (!this.frameId && !reduced) {
      this.lastTime = performance.now();
      this.frameId = requestAnimationFrame((now) => this._tick(now));
    }
    return def;
  }

  public clear(): void {
    this.activeRun = null;
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
  }

  private _buildBolts(count: number): Array<Array<{ x: number; y: number }>> {
    const list: Array<Array<{ x: number; y: number }>> = [];
    for (let b = 0; b < count; b++) {
      const pts: Array<{ x: number; y: number }> = [];
      let cx = this.width * (0.2 + Math.random() * 0.6);
      const steps = 9;
      for (let s = 0; s <= steps; s++) {
        pts.push({
          x: cx,
          y: (s / steps) * this.height * 0.9,
        });
        cx += (Math.random() - 0.5) * 62;
      }
      list.push(pts);
    }
    return list;
  }

  private _spawnParticles(def: GrabEffectDef): FxParticle[] {
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.48;
    const out: FxParticle[] = [];

    const rainbow = ['#ff6ec4', '#ffd94d', '#5cffb0', '#4df5ff', '#a87dff', '#ff8266'];

    if (def.phase === 'during') {
      const count = 24;
      for (let i = 0; i < count; i++) {
        const shape: FxParticle['shape'] =
          def.id === 'grab-sakura-breeze'
            ? 'petal'
            : def.id === 'grab-prism-shimmer'
              ? 'shard'
              : 'star';
        out.push({
          x: Math.random() * w,
          y: def.id === 'grab-gold-aura' ? h * (0.65 + Math.random() * 0.35) : Math.random() * h * 0.65,
          vx: def.id === 'grab-sakura-breeze' ? 70 + Math.random() * 75 : (Math.random() - 0.5) * 38,
          vy: def.id === 'grab-gold-aura' ? -(55 + Math.random() * 65) : 24 + Math.random() * 48,
          size: 4 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 4,
          alpha: 0.9,
          color:
            def.id === 'grab-prism-shimmer'
              ? rainbow[i % rainbow.length]
              : i % 2 === 0
                ? def.primaryColor
                : def.secondaryColor,
          shape,
        });
      }
      return out;
    }

    if (def.phase === 'win') {
      const count = 42;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const speed = 95 + Math.random() * 210;
        let shape: FxParticle['shape'] = 'star';
        if (def.id === 'win-sakura-storm') shape = 'petal';
        else if (def.id === 'win-heart-fountain') shape = 'heart';
        else if (def.id === 'win-coin-jackpot') shape = 'coin';
        else if (def.id === 'win-crystal-shatter' || def.id === 'win-rainbow-prism') shape = 'shard';
        else if (def.id === 'win-gold-fireworks' || def.id === 'win-divine-halo') shape = 'star';

        const isRainStyle = def.id === 'win-coin-jackpot' || def.id === 'win-starfall';
        const isFountain = def.id === 'win-heart-fountain';
        out.push({
          x: isRainStyle ? Math.random() * w : isFountain ? cx + (Math.random() - 0.5) * 90 : cx,
          y: isRainStyle ? -10 - Math.random() * 80 : isFountain ? h * 0.85 : cy,
          vx: isRainStyle
            ? def.id === 'win-starfall'
              ? 135 + Math.random() * 80
              : (Math.random() - 0.5) * 40
            : isFountain
              ? (Math.random() - 0.5) * 145
              : Math.cos(angle) * speed,
          vy: isRainStyle
            ? 150 + Math.random() * 140
            : isFountain
              ? -(185 + Math.random() * 140)
              : Math.sin(angle) * speed - 40,
          size: shape === 'coin' ? 9 + Math.random() * 5 : 6 + Math.random() * 8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 7,
          alpha: 1,
          color:
            def.id === 'win-rainbow-prism'
              ? rainbow[i % rainbow.length]
              : i % 2 === 0
                ? def.primaryColor
                : def.secondaryColor,
          shape,
        });
      }
      return out;
    }

    // MISS EFFECTS (10 distinct behaviors)
    const count = def.id === 'miss-smoke-puff' ? 22 : 30;
    for (let i = 0; i < count; i++) {
      let shape: FxParticle['shape'] = 'circle';
      if (def.id === 'miss-smoke-puff') shape = 'smoke';
      else if (def.id === 'miss-teardrop-rain') shape = 'drop';
      else if (def.id === 'miss-dizzy-stars' || def.id === 'miss-comic-shock') shape = 'star';
      else if (def.id === 'miss-bubble-pop') shape = 'bubble';
      else if (def.id === 'miss-ice-freeze') shape = 'shard';
      else if (def.id === 'miss-leaf-tumble' || def.id === 'miss-wind-gust') shape = 'leaf';
      else if (def.id === 'miss-ghost-wisp') shape = 'ghost';

      const angle = (i / count) * Math.PI * 2;
      const isWind = def.id === 'miss-wind-gust';
      const isRain = def.id === 'miss-teardrop-rain' || def.id === 'miss-leaf-tumble';
      const isRise = def.id === 'miss-bubble-pop' || def.id === 'miss-ghost-wisp';

      out.push({
        x: isWind ? -20 - Math.random() * 80 : isRain || isRise ? Math.random() * w : cx,
        y: isRain ? -10 - Math.random() * 60 : isRise ? h * (0.55 + Math.random() * 0.4) : cy,
        vx: isWind
          ? 240 + Math.random() * 140
          : isRain
            ? (Math.random() - 0.5) * 40
            : isRise
              ? (Math.random() - 0.5) * 45
              : Math.cos(angle) * (65 + Math.random() * 115),
        vy: isWind
          ? (Math.random() - 0.5) * 45
          : isRain
            ? 145 + Math.random() * 110
            : isRise
              ? -(65 + Math.random() * 80)
              : Math.sin(angle) * (65 + Math.random() * 115),
        size:
          shape === 'smoke'
            ? 18 + Math.random() * 20
            : shape === 'bubble' || shape === 'ghost'
              ? 10 + Math.random() * 10
              : 6 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        alpha: 0.95,
        color: i % 2 === 0 ? def.primaryColor : def.secondaryColor,
        shape,
      });
    }
    return out;
  }

  private _tick(now: number): void {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    const ctx = this.ctx;
    if (!ctx || !this.activeRun) {
      this.frameId = 0;
      return;
    }

    const run = this.activeRun;
    run.elapsed += dt;
    const progress = Math.min(1, run.elapsed / run.duration);
    const fade = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.45) / 0.55);

    ctx.clearRect(0, 0, this.width, this.height);
    this._drawSpecialBackdrop(ctx, run, progress, fade);

    const gravity =
      run.def.id === 'win-coin-jackpot' ||
      run.def.id === 'win-gold-fireworks' ||
      run.def.id === 'win-heart-fountain'
        ? 190
        : run.def.id === 'miss-teardrop-rain'
          ? 120
          : 0;

    for (const p of run.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += gravity * dt;
      p.rot += p.vrot * dt;
      if (run.def.id === 'miss-dizzy-stars') {
        const orbitAngle = run.elapsed * 5 + p.rot;
        p.x += Math.cos(orbitAngle) * 1.4;
        p.y += Math.sin(orbitAngle) * 1.4;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * fade));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;

      if (p.shape === 'star') {
        drawStar(ctx, p.size);
      } else if (p.shape === 'petal' || p.shape === 'leaf') {
        drawPetal(ctx, p.size);
      } else if (p.shape === 'heart') {
        drawHeart(ctx, p.size);
      } else if (p.shape === 'coin') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * Math.abs(Math.cos(p.rot)), p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff9d6';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (p.shape === 'shard') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.55, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.55, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'drop') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.7, p.size * 0.4, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.7, p.size * 0.4, 0, -p.size);
        ctx.fill();
      } else if (p.shape === 'smoke') {
        ctx.globalAlpha *= 0.42;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1 + progress * 0.7), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'bubble') {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(-p.size * 0.3, -p.size * 0.3, p.size * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ghost') {
        ctx.beginPath();
        ctx.arc(0, -p.size * 0.2, p.size * 0.7, Math.PI, 0);
        ctx.lineTo(p.size * 0.7, p.size * 0.75);
        ctx.lineTo(0, p.size * 0.45);
        ctx.lineTo(-p.size * 0.7, p.size * 0.75);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (progress >= 1) {
      this.activeRun = null;
      ctx.clearRect(0, 0, this.width, this.height);
      this.frameId = 0;
      return;
    }
    this.frameId = requestAnimationFrame((t) => this._tick(t));
  }

  private _drawSpecialBackdrop(
    ctx: CanvasRenderingContext2D,
    run: ActiveFxRun,
    progress: number,
    fade: number
  ): void {
    const w = this.width;
    const h = this.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const id = run.def.id;

    ctx.save();

    if (id === 'grab-laser-lock') {
      const scanY = progress * h;
      ctx.strokeStyle = run.def.primaryColor;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = fade * 0.85;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(w, scanY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 38 + Math.sin(progress * Math.PI * 6) * 8, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'grab-neon-pulse' || id === 'win-divine-halo' || id === 'win-gold-fireworks') {
      const rings = id === 'win-divine-halo' ? 3 : 2;
      for (let r = 0; r < rings; r++) {
        const u = (progress + r * 0.22) % 1;
        ctx.strokeStyle = r % 2 === 0 ? run.def.primaryColor : run.def.secondaryColor;
        ctx.lineWidth = id === 'win-divine-halo' ? 4 : 2.5;
        ctx.globalAlpha = Math.max(0, (1 - u) * fade * 0.75);
        ctx.beginPath();
        ctx.arc(cx, cy, 24 + u * Math.min(w, h) * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (id === 'grab-spotlight') {
      const grad = ctx.createRadialGradient(cx, 20, 12, cx, h * 0.65, w * 0.55);
      grad.addColorStop(0, 'rgba(255, 240, 165, 0.36)');
      grad.addColorStop(1, 'rgba(255, 240, 165, 0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = fade;
      ctx.fillRect(0, 0, w, h);
    } else if (id === 'grab-radar-scan') {
      const rad = Math.min(w, h) * 0.42;
      ctx.strokeStyle = run.def.primaryColor;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = fade * 0.65;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      const ang = progress * Math.PI * 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      ctx.stroke();
    } else if (id === 'grab-aurora-veil' || id === 'win-aurora-wave') {
      const grad = ctx.createLinearGradient(0, 0, w, h * 0.6);
      grad.addColorStop(0, 'rgba(62, 255, 196, 0.24)');
      grad.addColorStop(0.5, 'rgba(141, 117, 255, 0.26)');
      grad.addColorStop(1, 'rgba(255, 118, 206, 0.2)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.28);
      for (let x = 0; x <= w; x += 28) {
        const y = h * 0.32 + Math.sin(x * 0.015 + progress * 10) * 34;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'win-rainbow-prism') {
      const cols = ['#ff66c4', '#ffd94d', '#5cffb0', '#4df5ff', '#a87dff'];
      cols.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.globalAlpha = fade * 0.16;
        const bx = ((progress * 1.4 + idx * 0.18) % 1.2 - 0.1) * w;
        ctx.fillRect(bx, 0, 34, h);
      });
    } else if (id === 'win-cyber-lightning' || id === 'grab-electric-charge') {
      ctx.lineWidth = id === 'win-cyber-lightning' ? 3 : 2;
      ctx.globalAlpha = fade * (0.55 + Math.sin(progress * 42) * 0.35);
      run.bolts.forEach((pts, idx) => {
        ctx.strokeStyle = idx % 2 === 0 ? run.def.primaryColor : run.def.secondaryColor;
        ctx.beginPath();
        pts.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
      });
    } else if (id === 'miss-glitch-static') {
      ctx.globalAlpha = fade * 0.45;
      for (let i = 0; i < 8; i++) {
        const y = ((i * 59 + Math.floor(progress * 420)) % h);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 77, 166, 0.38)' : 'rgba(72, 245, 255, 0.38)';
        ctx.fillRect(0, y, w, 4 + (i % 3) * 3);
      }
    } else if (id === 'miss-ice-freeze') {
      const grad = ctx.createRadialGradient(cx, cy, w * 0.15, cx, cy, w * 0.65);
      grad.addColorStop(0, 'rgba(156, 238, 255, 0)');
      grad.addColorStop(1, 'rgba(156, 238, 255, 0.38)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = fade;
      ctx.fillRect(0, 0, w, h);
    } else if (id === 'miss-comic-shock') {
      ctx.strokeStyle = run.def.secondaryColor;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = fade * 0.72;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r1 = 56 + progress * 48;
        const r2 = r1 + 38;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  public dispose(): void {
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
  }
}
