interface SakuraPetal {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  swayAmp: number;
  swaySpeed: number;
  swayPhase: number;
  rot: number;
  rotSpeed: number;
  flip: number;
  flipSpeed: number;
  color: string;
}

/**
 * Dreamy Falling Sakura Petal Canvas Overlay
 * Lightweight, reduced-motion-aware, pointer-events: none
 */
export function startSakuraEffect(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let rafId = 0;
  let running = true;

  const PETAL_COLORS: string[] = [
    'rgba(255, 198, 224, 0.88)',
    'rgba(255, 170, 210, 0.84)',
    'rgba(255, 224, 238, 0.90)',
    'rgba(247, 146, 198, 0.78)',
    'rgba(255, 206, 228, 0.82)',
  ];

  function resize(): void {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();

  const count = width < 700 ? 22 : 36;
  const petals: SakuraPetal[] = [];

  function spawnPetal(randomY = false): SakuraPetal {
    const size = 6 + Math.random() * 9;
    return {
      x: Math.random() * (width + 120) - 60,
      y: randomY ? Math.random() * height : -20 - Math.random() * 140,
      size,
      vx: -0.35 - Math.random() * 0.75,
      vy: 0.75 + Math.random() * 1.15,
      swayAmp: 0.4 + Math.random() * 0.9,
      swaySpeed: 0.012 + Math.random() * 0.02,
      swayPhase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.035,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 0.02 + Math.random() * 0.035,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    };
  }

  for (let i = 0; i < count; i++) {
    petals.push(spawnPetal(true));
  }

  function drawPetal(p: SakuraPetal): void {
    if (!ctx) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    const scaleY = 0.45 + Math.abs(Math.cos(p.flip)) * 0.55;
    ctx.scale(1, scaleY);

    const s = p.size;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.bezierCurveTo(s * 0.85, -s * 0.65, s * 0.95, s * 0.4, 0, s);
    ctx.bezierCurveTo(-s * 0.95, s * 0.4, -s * 0.85, -s * 0.65, 0, -s * 0.85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 245, 250, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.28, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function renderFrame(): void {
    if (!running || !ctx) return;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      p.swayPhase += p.swaySpeed;
      p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
      p.y += p.vy;
      p.rot += p.rotSpeed;
      p.flip += p.flipSpeed;

      if (p.y > height + 30 || p.x < -80 || p.x > width + 80) {
        petals[i] = spawnPetal(false);
      }
      drawPetal(petals[i]);
    }
    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener('resize', resize);
  renderFrame();

  return () => {
    running = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  };
}
