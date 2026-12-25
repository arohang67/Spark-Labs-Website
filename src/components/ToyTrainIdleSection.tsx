import { useEffect, useRef, useState } from 'react';
import { useSpark } from '../context/SparkContext';

interface TrackLego {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  kind: 'lego2x4' | 'lego2x2';
  color: string;
  size: number;
  alpha: number;
  bounces: number;
}

interface Puff {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

const SPARK_COLORS = ['#f26419', '#2563eb', '#db2777', '#169c4b', '#7c3aed', '#facc15'];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawLegoPiece(ctx: CanvasRenderingContext2D, lego: TrackLego) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, lego.alpha));
  ctx.translate(lego.x, lego.y);
  ctx.rotate(lego.rot);
  ctx.fillStyle = lego.color;

  const s = lego.size;
  if (lego.kind === 'lego2x4') {
    const w = s * 1.8;
    const h = s * 0.85;
    for (let i = 0; i < 4; i++) {
      const sx = -w / 2 + 3 + i * ((w - 11) / 3);
      drawRoundedRect(ctx, sx, -h / 2 - 4, 5.5, 4.5, 1.5);
      ctx.fill();
    }
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 2, w - 6, 3);
  } else {
    const w = s * 1.1;
    const h = s * 0.85;
    for (let i = 0; i < 2; i++) {
      const sx = -w / 2 + 4 + i * (w - 13);
      drawRoundedRect(ctx, sx, -h / 2 - 4, 5.5, 4.5, 1.5);
      ctx.fill();
    }
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-w / 2 + 3, -h / 2 + 2, w - 6, 3);
  }
  ctx.restore();
}

function drawSoftWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, angle: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#27314a';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#faf7f0';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#f26419';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r * 0.52, 0);
  ctx.lineTo(r * 0.52, 0);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawOutlineFreeTrain(
  ctx: CanvasRenderingContext2D,
  frontX: number,
  trackY: number,
  wheelAngle: number,
  bob: number,
) {
  ctx.save();
  ctx.translate(0, bob);

  const carW = 86;
  const carH = 56;
  const gap = 11;

  const engineX = frontX - 110;
  const blueX = engineX - gap - carW;
  const pinkX = blueX - (carW + gap);
  const greenX = pinkX - (carW + gap);
  const purpleX = greenX - (carW + gap);

  const carConfigs = [
    { x: purpleX, color: '#7c3aed', shade: '#6d28d9', windowColor: '#ede9fe' },
    { x: greenX, color: '#169c4b', shade: '#15803d', windowColor: '#dcfce7' },
    { x: pinkX, color: '#db2777', shade: '#be185d', windowColor: '#fce7f3' },
    { x: blueX, color: '#2563eb', shade: '#1d4ed8', windowColor: '#dbeafe' },
  ];

  // Soft couplers (no bold black outline)
  ctx.fillStyle = '#475569';
  for (let i = 0; i < carConfigs.length; i++) {
    const cx = carConfigs[i].x + carW;
    drawRoundedRect(ctx, cx - 2, trackY - 22, gap + 4, 5, 2);
    ctx.fill();
  }

  for (const car of carConfigs) {
    const topY = trackY - 14 - carH;

    // Subtle Lego studs on roof
    ctx.fillStyle = car.shade;
    drawRoundedRect(ctx, car.x + 12, topY - 5, 13, 6, 2);
    ctx.fill();
    drawRoundedRect(ctx, car.x + 36, topY - 5, 13, 6, 2);
    ctx.fill();
    drawRoundedRect(ctx, car.x + 60, topY - 5, 13, 6, 2);
    ctx.fill();

    // Car body (clean flat-cartoon shape without black outlines)
    drawRoundedRect(ctx, car.x, topY, carW, carH, 11);
    ctx.fillStyle = car.color;
    ctx.fill();

    // Soft bottom trim strip
    drawRoundedRect(ctx, car.x + 3, topY + carH - 9, carW - 6, 6, 3);
    ctx.fillStyle = car.shade;
    ctx.fill();

    // Twin rounded windows
    drawRoundedRect(ctx, car.x + 10, topY + 11, 28, 24, 6);
    ctx.fillStyle = car.windowColor;
    ctx.fill();

    drawRoundedRect(ctx, car.x + 48, topY + 11, 28, 24, 6);
    ctx.fillStyle = car.windowColor;
    ctx.fill();

    // Wheels + yellow connecting rod
    drawSoftWheel(ctx, car.x + 22, trackY - 12, 12, wheelAngle);
    drawSoftWheel(ctx, car.x + 64, trackY - 12, 12, wheelAngle);

    const rodOffset = Math.sin(wheelAngle) * 2.5;
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, car.x + 20, trackY - 14.5 + rodOffset, 46, 5, 2.5);
    ctx.fill();
  }

  // Locomotive Engine (SPARK Orange #f26419, outline-free flat cartoon)
  const engBaseY = trackY - 14;
  drawRoundedRect(ctx, engineX, engBaseY - 76, 54, 74, 8);
  ctx.fillStyle = '#f26419';
  ctx.fill();

  // Soft roof overhang
  drawRoundedRect(ctx, engineX - 5, engBaseY - 82, 64, 9, 4);
  ctx.fillStyle = '#334155';
  ctx.fill();

  // Cabin window with warm yellow frame
  drawRoundedRect(ctx, engineX + 9, engBaseY - 66, 36, 32, 7);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  drawRoundedRect(ctx, engineX + 12, engBaseY - 63, 30, 26, 5);
  ctx.fillStyle = '#7dd3fc';
  ctx.fill();

  // Boiler barrel
  drawRoundedRect(ctx, engineX + 48, engBaseY - 46, 62, 42, 14);
  ctx.fillStyle = '#f26419';
  ctx.fill();

  // Boiler highlight stripe
  drawRoundedRect(ctx, engineX + 54, engBaseY - 38, 46, 6, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fill();

  // Smokestack
  drawRoundedRect(ctx, engineX + 76, engBaseY - 66, 20, 24, 4);
  ctx.fillStyle = '#ea580c';
  ctx.fill();
  drawRoundedRect(ctx, engineX + 73, engBaseY - 71, 26, 7, 3.5);
  ctx.fillStyle = '#334155';
  ctx.fill();

  // Blue chassis bar
  drawRoundedRect(ctx, engineX - 2, engBaseY - 9, 114, 8, 4);
  ctx.fillStyle = '#2563eb';
  ctx.fill();

  // Drive wheel & front wheels
  drawSoftWheel(ctx, engineX + 26, trackY - 17, 17, wheelAngle);
  drawSoftWheel(ctx, engineX + 62, trackY - 12, 12, wheelAngle);
  drawSoftWheel(ctx, engineX + 94, trackY - 12, 12, wheelAngle);

  const engRodY = Math.sin(wheelAngle) * 2.8;
  ctx.fillStyle = '#facc15';
  drawRoundedRect(ctx, engineX + 60, trackY - 14.5 + engRodY, 36, 5, 2.5);
  ctx.fill();

  ctx.restore();
}

export function ToyTrainIdleSection() {
  const { resolvedTheme } = useSpark();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(resolvedTheme);
  themeRef.current = resolvedTheme;
  const [phase, setPhase] = useState<'train' | 'idle'>('train');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 1200;
    let height = 175;

    const legos: TrackLego[] = [];
    const puffs: Puff[] = [];

    let trainX = -100;
    let idleTimer = 0;
    let currentPhase: 'train' | 'idle' = 'train';
    let wheelAngle = 0;
    let lastTime = performance.now();
    let legoDropAccumulator = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(150, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnTrainLego = (spawnX: number, spawnY: number) => {
      legos.push({
        x: spawnX,
        y: spawnY,
        vx: -50 - Math.random() * 90,
        vy: -115 - Math.random() * 85,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 4.2,
        kind: Math.random() > 0.45 ? 'lego2x4' : 'lego2x2',
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        size: 13 + Math.random() * 6,
        alpha: 1,
        bounces: 0,
      });
      if (legos.length > 14) legos.shift();
    };

    const drawBackdrop = (trackY: number) => {
      const isDark = themeRef.current === 'dark';
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      if (isDark) {
        grad.addColorStop(0, '#101524');
        grad.addColorStop(1, '#182038');
      } else {
        grad.addColorStop(0, '#fdf2f8');
        grad.addColorStop(1, '#faf7f0');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Gentle rolling hills (no stars!)
      ctx.fillStyle = isDark ? '#1c2542' : '#fce7f3';
      ctx.beginPath();
      ctx.moveTo(0, trackY);
      ctx.quadraticCurveTo(width * 0.24, trackY - 46, width * 0.48, trackY);
      ctx.quadraticCurveTo(width * 0.76, trackY - 54, width, trackY - 8);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Track bed
      ctx.fillStyle = isDark ? '#0d111c' : '#e2e8f0';
      ctx.fillRect(0, trackY, width, height - trackY);

      const tieSpacing = 32;
      for (let x = 6; x < width + tieSpacing; x += tieSpacing) {
        ctx.fillStyle = isDark ? '#2b3658' : '#cbd5e1';
        drawRoundedRect(ctx, x, trackY + 3, 16, 7, 2);
        ctx.fill();
      }
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.fillRect(0, trackY - 1, width, 3.5);
      ctx.fillStyle = '#db2777';
      ctx.fillRect(0, trackY + 11, width, 3);
    };

    if (prefersReduced) {
      const trackY = height - 28;
      drawBackdrop(trackY);
      drawOutlineFreeTrain(ctx, width * 0.68, trackY, 0.3, 0);
      return () => window.removeEventListener('resize', resize);
    }

    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: '120px' },
    );
    observer.observe(canvas);

    let lastDrawTime = 0;
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!isVisible) {
        lastTime = now;
        return;
      }
      if (now - lastDrawTime < 32) return;
      lastDrawTime = now;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const tSec = now / 1000;
      const trackY = height - 28;

      drawBackdrop(trackY);

      const totalTrainLength = 520;

      if (currentPhase === 'train') {
        const speed = Math.max(210, width * 0.24);
        trainX += speed * dt;
        wheelAngle += (speed * dt) / 14;

        if (Math.random() < dt * 9) {
          puffs.push({
            x: trainX - 24,
            y: trackY - 88,
            r: 5 + Math.random() * 4,
            vx: -26 - Math.random() * 18,
            vy: -28 - Math.random() * 18,
            alpha: 0.78,
          });
        }

        // Only Lego pieces gently tumbling out from trailing cars (NO toys falling from the sky!)
        legoDropAccumulator += dt;
        if (legoDropAccumulator > 0.45 && trainX > 120 && trainX < width + 220) {
          legoDropAccumulator = 0;
          const dropX = Math.max(40, Math.min(width - 40, trainX - 160 - Math.random() * 260));
          spawnTrainLego(dropX, trackY - 68);
        }

        const bob = Math.sin(tSec * 12) * 1.6;
        drawOutlineFreeTrain(ctx, trainX, trackY, wheelAngle, bob);

        if (trainX - totalTrainLength > width + 60) {
          currentPhase = 'idle';
          idleTimer = 0;
          setPhase('idle');
        }
      } else {
        // Calm idle window while tumbled Lego bricks rest & fade out before the next train arrives
        idleTimer += dt;
        if (idleTimer > 2.4) {
          for (const lego of legos) {
            lego.alpha -= dt * 0.9;
          }
        }
        if (idleTimer >= 3.8) {
          legos.length = 0;
          trainX = -90;
          currentPhase = 'train';
          setPhase('train');
        }
      }

      // Steam puffs
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += 11 * dt;
        p.alpha -= 0.85 * dt;
        if (p.alpha <= 0) {
          puffs.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = themeRef.current === 'dark' ? '#e2e8f0' : '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Settling Lego pieces from the train
      const floorY = trackY - 9;
      for (let i = legos.length - 1; i >= 0; i--) {
        const lego = legos[i];
        lego.vy += 640 * dt;
        lego.x += lego.vx * dt;
        lego.y += lego.vy * dt;
        lego.rot += lego.vrot * dt;

        if (lego.y >= floorY) {
          lego.y = floorY;
          if (Math.abs(lego.vy) > 75 && lego.bounces < 2) {
            lego.vy = -lego.vy * 0.42;
            lego.vx *= 0.72;
            lego.vrot *= 0.55;
            lego.bounces += 1;
          } else {
            lego.vy = 0;
            lego.vx *= 0.84;
            lego.vrot *= 0.8;
          }
        }

        if (lego.alpha <= 0.02) {
          legos.splice(i, 1);
          continue;
        }
        drawLegoPiece(ctx, lego);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <section
      id="train-idle"
      data-testid="toy-train-stage"
      data-train-phase={phase}
      aria-label="Animated toy train with Lego pieces"
      className="relative w-full overflow-hidden border-y-[2.5px] border-[#111524] dark:border-[#344061]"
    >
      <canvas ref={canvasRef} className="block h-[155px] w-full sm:h-[175px]" />
    </section>
  );
}
