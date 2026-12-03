import { useEffect, useRef } from "react";
import { createAkazaCompassEngine } from "../effects/akazaCompass";

function createSprite(size, drawFn) {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  drawFn(octx, size);
  return off;
}

function buildSpritesForAtmosphere(atmosphere) {
  const bokeh = createSprite(64, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
    atmosphere.bokehStops.forEach(([pos, col]) => g.addColorStop(pos, col));
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });

  const secondary = createSprite(32, (c, s) => {
    const mid = s / 2;
    const halo = c.createRadialGradient(mid, mid, 1, mid, mid, mid);
    atmosphere.secondaryStops.forEach(([pos, col]) =>
      halo.addColorStop(pos, col)
    );
    c.fillStyle = halo;
    c.fillRect(0, 0, s, s);

    c.beginPath();
    c.arc(mid - 2, mid - 2, 2.1, 0, Math.PI * 2);
    c.fillStyle = "rgba(255, 255, 255, 0.94)";
    c.fill();
  });

  const mist = createSprite(128, (c, s) => {
    const mid = s / 2;
    const g = c.createRadialGradient(mid, mid, 4, mid, mid, mid);
    atmosphere.mistStops.forEach(([pos, col]) => g.addColorStop(pos, col));
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });

  return { bokeh, secondary, mist };
}

// اسپرایت ازپیش‌رندر شده برای قطره خون یاقوتی نزوکو (مخصوص حالت blood-pink)
function buildBloodDropSprite() {
  return createSprite(48, (c, s) => {
    const mid = s / 2;

    const halo = c.createRadialGradient(mid, mid, 4, mid, mid, mid);
    halo.addColorStop(0, "rgba(255, 42, 122, 0.55)");
    halo.addColorStop(0.55, "rgba(165, 10, 52, 0.22)");
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = halo;
    c.fillRect(0, 0, s, s);

    const core = c.createRadialGradient(
      mid - 3,
      mid - 3,
      1,
      mid,
      mid,
      s * 0.24
    );
    core.addColorStop(0, "rgba(255, 130, 175, 0.98)");
    core.addColorStop(0.42, "rgba(205, 16, 68, 0.96)");
    core.addColorStop(1, "rgba(92, 4, 28, 0.92)");
    c.beginPath();
    c.arc(mid, mid, s * 0.23, 0, Math.PI * 2);
    c.fillStyle = core;
    c.fill();

    c.beginPath();
    c.arc(mid - 3.6, mid - 3.6, 2.2, 0, Math.PI * 2);
    c.fillStyle = "rgba(255, 240, 248, 0.95)";
    c.fill();
  });
}

// اسپرایت بخار سفید برای نقطه برخورد و جوشش آب و آتش تانجیرو
function buildSteamPuffSprite() {
  return createSprite(96, (c, s) => {
    const mid = s / 2;
    const g = c.createRadialGradient(mid, mid, 2, mid, mid, mid);
    g.addColorStop(0, "rgba(255, 253, 248, 0.94)");
    g.addColorStop(0.34, "rgba(220, 242, 255, 0.56)");
    g.addColorStop(0.68, "rgba(255, 206, 160, 0.16)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
}

// اسپرایت دود تیره زغالی-زرشکی زیر شعله هینوکامی (برای حجم واقعی و حذف حس نئونی)
function buildHinokamiSmokeSprite() {
  return createSprite(96, (c, s) => {
    const mid = s / 2;
    const g = c.createRadialGradient(mid, mid, 4, mid, mid, mid);
    g.addColorStop(0, "rgba(24, 6, 5, 0.86)");
    g.addColorStop(0.42, "rgba(74, 14, 8, 0.54)");
    g.addColorStop(0.75, "rgba(128, 22, 8, 0.18)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
}

// اسپرایت قطره آب شفاف برای پاشش از تاج موج اوکیوئه
function buildWaterDropSprite() {
  return createSprite(24, (c, s) => {
    const mid = s / 2;
    const g = c.createRadialGradient(mid - 2, mid - 2, 1, mid, mid, mid * 0.72);
    g.addColorStop(0, "rgba(245, 253, 255, 0.98)");
    g.addColorStop(0.42, "rgba(78, 206, 255, 0.92)");
    g.addColorStop(0.82, "rgba(12, 92, 168, 0.72)");
    g.addColorStop(1, "rgba(6, 36, 78, 0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(mid, mid, mid * 0.72, 0, Math.PI * 2);
    c.fill();
  });
}

// تولید مسیر شکسته و تیز برای رگه صاعقه (بدون نیاز به shadowBlur)
function createLightningPath(x1, y1, x2, y2, segments, jitter) {
  const pts = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const spread = Math.sin(t * Math.PI) * jitter;
    const offset = (Math.random() - 0.5) * 2 * spread;
    pts.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

// محاسبه نقطه روی منحنی درجه دوم (برای قوس‌های برش باد اینوسکه و زبانه‌های شعله رنگوکو)
function evalQuad(p0, p1, p2, t) {
  const inv = 1 - t;
  return {
    x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
    y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y,
  };
}

// محاسبه نقطه روی محور کمان آب و آتش تانجیرو (با موج ارگانیک و پرسپکتیو)
function evalHinokamiPoint(arc, t) {
  const theta = arc.startAngle + arc.sweep * t;
  const env = Math.sin(t * Math.PI);
  const isFire = t >= arc.splitT;
  const wave = isFire
    ? Math.sin(t * 15 - arc.phase * 1.45) * arc.waveAmp * 1.1 * env
    : Math.sin(t * 7.5 - arc.phase * 0.85) * arc.waveAmp * 0.85 * env;
  const r = arc.radius + wave;

  const lx = Math.cos(theta) * r * arc.scaleX;
  const ly = Math.sin(theta) * r * arc.scaleY;

  return {
    x: arc.cx + lx * arc.cosTilt - ly * arc.sinTilt,
    y: arc.cy + lx * arc.sinTilt + ly * arc.cosTilt,
  };
}

// نمونه‌برداری نقطه + بردار عمود (برای ساخت نوار پرشده‌ی موج اوکیوئه و بدنه‌ی دندانه‌دار شعله)
function sampleHinokamiRibbon(arc, tStart, tEnd, steps) {
  const samples = [];
  for (let s = 0; s <= steps; s++) {
    const u = s / steps;
    const t = tStart + (tEnd - tStart) * u;
    const p = evalHinokamiPoint(arc, t);
    const pPrev = evalHinokamiPoint(arc, Math.max(0, t - 0.012));
    const pNext = evalHinokamiPoint(arc, Math.min(1, t + 0.012));
    const dx = pNext.x - pPrev.x;
    const dy = pNext.y - pPrev.y;
    const len = Math.hypot(dx, dy) || 1;
    // بردار عمود به سمت بیرون کمان
    const sign = arc.sweep >= 0 ? 1 : -1;
    const nx = (dy / len) * sign;
    const ny = (-dx / len) * sign;
    samples.push({ x: p.x, y: p.y, nx, ny, t, u });
  }
  return samples;
}

// رسم چندضلعی نواری با پهنای متغیر (برای موج آب و لایه‌های شعله)
function fillTaperedRibbon(ctx, samples, outerWidthFn, innerWidthFn) {
  if (samples.length < 2) return;
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const pt = samples[i];
    const wOut = outerWidthFn(pt, i);
    const px = pt.x + pt.nx * wOut;
    const py = pt.y + pt.ny * wOut;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  for (let i = samples.length - 1; i >= 0; i--) {
    const pt = samples[i];
    const wIn = innerWidthFn(pt, i);
    const px = pt.x - pt.nx * wIn;
    const py = pt.y - pt.ny * wIn;
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export default function FireCanvas({ atmosphere }) {
  const canvasRef = useRef(null);
  const atmosphereRef = useRef(atmosphere);
  const spritesRef = useRef(null);
  const transitionBurstFnRef = useRef(null);

  // همگام‌سازی نرم پروفایل عنصری هنگام تغییر کاراکتر بدون ری‌ماونت Canvas
  useEffect(() => {
    const prevMode = atmosphereRef.current?.mode;
    atmosphereRef.current = atmosphere;
    spritesRef.current = buildSpritesForAtmosphere(atmosphere);
    if (prevMode && prevMode !== atmosphere.mode) {
      transitionBurstFnRef.current?.();
    }
  }, [atmosphere]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!spritesRef.current) {
      spritesRef.current = buildSpritesForAtmosphere(atmosphereRef.current);
    }

    const bloodDropSprite = buildBloodDropSprite();
    const steamPuffSprite = buildSteamPuffSprite();
    const hinokamiSmokeSprite = buildHinokamiSmokeSprite();
    const waterDropSprite = buildWaterDropSprite();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let animationId = null;
    let isPaused = document.visibilityState === "hidden";

    let windTargetX = 0;
    let windCurrentX = 0;
    let lastMouseX = null;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const isMobile = width < 1024;
    const MAX_BURST = isMobile ? 60 : 120;
    const MAX_BOLTS = isMobile ? 5 : 9;
    const MAX_BLOOD_DROPS = isMobile ? 6 : 11;
    const MAX_BLOOD_RINGS = isMobile ? 6 : 12;
    const MAX_BLOOD_FLARES = isMobile ? 12 : 24;
    const MAX_SLASHES = isMobile ? 5 : 9;
    const MAX_CALM_RIPPLES = isMobile ? 7 : 13;
    const MAX_CALM_DROPS = isMobile ? 6 : 11;
    const MAX_FLAME_RIBBONS = isMobile ? 5 : 9;
    const MAX_HEAT_RINGS = isMobile ? 4 : 8;
    const MAX_HINOKAMI_ARCS = isMobile ? 2 : 3;
    const MAX_STEAM_PUFFS = isMobile ? 8 : 14;
    const MAX_FLAME_SMOKES = isMobile ? 14 : 26;
    const MAX_WATER_DROPLETS = isMobile ? 20 : 40;

    const createAsh = (initial = false) => {
      const size = 2.2 + Math.random() * 4.2;
      return {
        x: width * (0.04 + Math.random() * 0.92),
        y: initial ? Math.random() * height : height + 15 + Math.random() * 60,
        vx: (Math.random() - 0.42) * 0.65,
        vy: -(0.55 + Math.random() * 1.15),
        size,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.055,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 0.04 + Math.random() * 0.07,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.015 + Math.random() * 0.02,
        swayAmp: 0.25 + Math.random() * 0.55,
        heat: 0.35 + Math.random() * 0.65,
        shape: [
          { x: -size, y: -size * 0.35 },
          { x: size * 0.2, y: -size * 0.7 },
          { x: size * 0.95, y: size * 0.2 },
          { x: -size * 0.3, y: size * 0.6 },
        ],
      };
    };

    const createSpark = (initial = false) => ({
      x: width * (0.1 + Math.random() * 0.75),
      y: initial ? Math.random() * height : height + Math.random() * 40,
      vx: (Math.random() - 0.35) * 1.2,
      vy: -(1.8 + Math.random() * 2.6),
      life: initial ? Math.random() * 90 : 0,
      maxLife: 65 + Math.random() * 75,
      thickness: 0.9 + Math.random() * 1.1,
      tail: 3.5 + Math.random() * 4.5,
      wobble: Math.random() * Math.PI * 2,
    });

    const createSecondaryOrb = (initial = false) => {
      const mode = atmosphereRef.current?.mode;

      if (mode === "compass-needle") {
        return {
          x: width * (0.14 + Math.random() * (isMobile ? 0.72 : 0.56)),
          y: initial
            ? height * (0.18 + Math.random() * 0.72)
            : height * (0.72 + Math.random() * 0.16),
          vx: (Math.random() - 0.5) * 0.75,
          vy: -(1.25 + Math.random() * 2.1),
          gravity: -0.004,
          size: 3.8 + Math.random() * 6.8,
          alpha: 0.35 + Math.random() * 0.58,
          phase: Math.random() * Math.PI * 2,
          life: initial ? Math.random() * 80 : 0,
          maxLife: 76 + Math.random() * 72,
        };
      }

      if (mode === "blood-pink") {
        return {
          x: width * (0.14 + Math.random() * 0.72),
          y: initial
            ? height * (0.15 + Math.random() * 0.8)
            : height + 10 + Math.random() * 50,
          vx: (Math.random() - 0.5) * 0.95,
          vy: -(0.75 + Math.random() * 1.45),
          gravity: -0.0025,
          size: 4.5 + Math.random() * 8.5,
          alpha: 0.28 + Math.random() * 0.56,
          phase: Math.random() * Math.PI * 2,
          life: initial ? Math.random() * 110 : 0,
          maxLife: 110 + Math.random() * 100,
        };
      }

      if (mode === "flame-purgatory") {
        return {
          x: width * (0.08 + Math.random() * (isMobile ? 0.84 : 0.66)),
          y: initial
            ? height * (0.15 + Math.random() * 0.85)
            : height + 10 + Math.random() * 45,
          vx: (Math.random() - 0.45) * 1.3,
          vy: -(1.6 + Math.random() * 2.4),
          gravity: -0.006,
          size: 4.5 + Math.random() * 8,
          alpha: 0.38 + Math.random() * 0.56,
          phase: Math.random() * Math.PI * 2,
          life: initial ? Math.random() * 70 : 0,
          maxLife: 72 + Math.random() * 68,
        };
      }

      if (mode === "thunder") {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 3.0;
        return {
          x: initial
            ? width * (0.08 + Math.random() * 0.84)
            : width * (0.12 + Math.random() * 0.65),
          y: initial
            ? height * (0.1 + Math.random() * 0.8)
            : height * (0.15 + Math.random() * 0.7),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.45,
          gravity: 0,
          size: 3.5 + Math.random() * 5.8,
          alpha: 0.34 + Math.random() * 0.62,
          phase: Math.random() * Math.PI * 2,
          life: initial ? Math.random() * 50 : 0,
          maxLife: 40 + Math.random() * 46,
        };
      }

      if (mode === "beast-slash") {
        const fromLeft = Math.random() < 0.55;
        return {
          x: initial ? width * Math.random() : fromLeft ? -20 : width + 20,
          y: height * (0.12 + Math.random() * 0.76),
          vx: (fromLeft ? 1 : -1) * (1.8 + Math.random() * 2.4),
          vy: -(0.2 + Math.random() * 0.75),
          gravity: 0,
          size: 3.2 + Math.random() * 5.2,
          alpha: 0.25 + Math.random() * 0.48,
          phase: Math.random() * Math.PI * 2,
          life: initial ? Math.random() * 70 : 0,
          maxLife: 70 + Math.random() * 65,
        };
      }

      if (mode === "dead-calm") {
        return {
          x: width * (0.06 + Math.random() * (isMobile ? 0.88 : 0.64)),
          y: initial
            ? height * (0.12 + Math.random() * 0.78)
            : height * (0.2 + Math.random() * 0.68),
          vx: (Math.random() - 0.5) * 0.22,
          vy: -(0.12 + Math.random() * 0.26),
          gravity: 0,
          size: 3 + Math.random() * 5.2,
          alpha: 0.22 + Math.random() * 0.46,
          phase: Math.random() * Math.PI * 2,
          life: initial ? Math.random() * 140 : 0,
          maxLife: 150 + Math.random() * 120,
        };
      }

      const fromLeft = Math.random() < 0.72;
      return {
        x: initial
          ? width * (Math.random() * 0.72)
          : fromLeft
          ? -15 - Math.random() * 40
          : width * (0.05 + Math.random() * 0.45),
        y: initial
          ? height * (0.12 + Math.random() * 0.72)
          : fromLeft
          ? height * (0.18 + Math.random() * 0.58)
          : height * (0.62 + Math.random() * 0.22),
        vx: 0.75 + Math.random() * 1.35,
        vy: -(0.18 + Math.random() * 0.55),
        gravity: 0.0045 + Math.random() * 0.005,
        size: 3 + Math.random() * 5.5,
        alpha: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        life: initial ? Math.random() * 120 : 0,
        maxLife: 130 + Math.random() * 110,
      };
    };

    const createBokeh = () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -(0.22 + Math.random() * 0.42),
      size: 16 + Math.random() * 34,
      alpha: 0.12 + Math.random() * 0.22,
      pulse: Math.random() * Math.PI * 2,
    });

    const createMist = () => ({
      x: width * (0.04 + Math.random() * 0.55),
      y: height * (0.24 + Math.random() * 0.44),
      vx: 0.14 + Math.random() * 0.22,
      vy: -(0.04 + Math.random() * 0.12),
      size: (isMobile ? 160 : 240) + Math.random() * 180,
      alpha: 0.08 + Math.random() * 0.1,
      phase: Math.random() * Math.PI * 2,
    });

    const ashes = Array.from({ length: isMobile ? 18 : 32 }, () =>
      createAsh(true)
    );
    const sparks = Array.from({ length: isMobile ? 10 : 20 }, () =>
      createSpark(true)
    );
    const secondaryOrbs = Array.from({ length: isMobile ? 14 : 26 }, () =>
      createSecondaryOrb(true)
    );
    const bokehs = Array.from({ length: isMobile ? 5 : 9 }, createBokeh);
    const mists = Array.from({ length: isMobile ? 3 : 5 }, createMist);

    const burstParticles = [];
    const lightningBolts = [];
    const bloodDrops = [];
    const bloodRings = [];
    const bloodFlares = [];
    const beastSlashes = [];
    const calmDrops = [];
    const calmRipples = [];
    const flameRibbons = [];
    const heatRings = [];
    const hinokamiArcs = [];
    const steamPuffs = [];
    const flameSmokes = [];
    const waterDroplets = [];

    const akazaCompass = createAkazaCompassEngine(isMobile);

    // مکث اولیه ~۲ ثانیه برای شروع موج تانجیرو تا روی تایمر LCP لایت‌هاوس اثر نذاره
    let hinokamiCooldown = 125;
    let boltCooldown = 14;
    let bloodDropCooldown = 18;
    let slashCooldown = 18;
    let calmDropCooldown = 22;
    let flameRibbonCooldown = 14;
    let thunderFlash = 0;

    const pushBurstParticle = (particle) => {
      if (burstParticles.length >= MAX_BURST) {
        burstParticles.shift();
      }
      burstParticles.push(particle);
    };

    const pushSteamPuff = (x, y, scale = 1) => {
      if (steamPuffs.length >= MAX_STEAM_PUFFS) {
        steamPuffs.shift();
      }
      steamPuffs.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 0.95,
        vy: -(0.75 + Math.random() * 1.25),
        size: (42 + Math.random() * 34) * scale,
        grow: (1.15 + Math.random() * 0.95) * scale,
        life: 0,
        maxLife: 30 + Math.random() * 18,
        alpha: 0.66 + Math.random() * 0.24,
      });
    };

    const pushFlameSmoke = (x, y, scale = 1) => {
      if (flameSmokes.length >= MAX_FLAME_SMOKES) {
        flameSmokes.shift();
      }
      flameSmokes.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 0.85,
        vy: -(0.8 + Math.random() * 1.3),
        size: (38 + Math.random() * 32) * scale,
        grow: (0.95 + Math.random() * 0.85) * scale,
        life: 0,
        maxLife: 34 + Math.random() * 20,
        alpha: 0.65 + Math.random() * 0.25,
      });
    };

    const pushWaterDroplet = (x, y, vx, vy, size = 7) => {
      if (waterDroplets.length >= MAX_WATER_DROPLETS) {
        waterDroplets.shift();
      }
      waterDroplets.push({
        x,
        y,
        vx,
        vy,
        size,
        life: 0,
        maxLife: 24 + Math.random() * 20,
      });
    };

    // --- موتور موج واقعی اوکیوئه و شعله‌ی دوددار هینوکامی کاگورا (تانجیرو) ---
    const spawnHinokamiArc = (originX, originY, scale = 1) => {
      if (prefersReduced) return;
      if (hinokamiArcs.length >= MAX_HINOKAMI_ARCS) {
        hinokamiArcs.shift();
      }

      const span = Math.min(width, height);
      const isCustom = originX != null && originY != null;
      const cx = isCustom
        ? originX
        : width * (isMobile ? 0.5 : 0.41) + (Math.random() - 0.5) * width * 0.1;
      const cy = isCustom
        ? originY
        : height * (isMobile ? 0.45 : 0.53) +
          (Math.random() - 0.5) * height * 0.08;

      const radius =
        span *
        (isCustom ? 0.17 + Math.random() * 0.08 : 0.29 + Math.random() * 0.11) *
        scale;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const sweep =
        dir * (Math.PI * (isCustom ? 1.05 : 1.28 + Math.random() * 0.4));
      const startAngle =
        dir > 0
          ? Math.PI * (0.68 + Math.random() * 0.4)
          : Math.PI * (-0.32 + Math.random() * 0.4);
      const tilt = (Math.random() - 0.5) * 0.68;

      hinokamiArcs.push({
        cx,
        cy,
        radius,
        scaleX: 1.06 + Math.random() * 0.22,
        scaleY: 0.62 + Math.random() * 0.24,
        cosTilt: Math.cos(tilt),
        sinTilt: Math.sin(tilt),
        startAngle,
        sweep,
        splitT: 0.46 + Math.random() * 0.08,
        ignited: false,
        life: 0,
        maxLife: (isCustom ? 38 : 56) + Math.random() * 14,
        thickness: (isMobile ? 13 : 19) * scale,
        phase: Math.random() * Math.PI * 2,
        waveAmp: (isMobile ? 9 : 14) * scale,
        sprayCooldown: 0,
        smokeCooldown: 0,
      });
    };

    // --- موتور فرم نهم رنگوکو: برزخ (Flame Purgatory) ---
    const spawnFlameRibbon = (originX, originY, scale = 1) => {
      if (prefersReduced) return;
      if (flameRibbons.length >= MAX_FLAME_RIBBONS) {
        flameRibbons.shift();
      }

      const stageMaxX = isMobile ? 0.84 : 0.62;
      const sx = originX ?? width * (0.08 + Math.random() * stageMaxX);
      const sy = originY ?? height * (0.76 + Math.random() * 0.28);
      const rise = height * (0.42 + Math.random() * 0.34) * scale;
      const curveDir = Math.random() < 0.5 ? 1 : -1;
      const swing =
        width *
        (isMobile ? 0.24 : 0.16) *
        (0.6 + Math.random() * 0.7) *
        curveDir;

      const p0 = { x: sx, y: sy };
      const p1 = {
        x: sx + swing,
        y: sy - rise * (0.42 + Math.random() * 0.18),
      };
      const p2 = {
        x: sx + swing * (0.25 + Math.random() * 0.45),
        y: sy - rise,
      };

      flameRibbons.push({
        p0,
        p1,
        p2,
        life: 0,
        maxLife: 34 + Math.random() * 18,
        width: (isMobile ? 2.4 : 3.4) * scale + Math.random() * 1.1,
        wavePhase: Math.random() * Math.PI * 2,
        waveAmp: (isMobile ? 10 : 15) * scale,
      });

      const emberCount = isMobile ? 3 : 5;
      for (let i = 0; i < emberCount; i++) {
        pushBurstParticle({
          x: sx + (Math.random() - 0.5) * 28,
          y: sy - Math.random() * 35,
          vx: (Math.random() - 0.5) * 2.2 + curveDir * 0.8,
          vy: -(2.6 + Math.random() * 3.6),
          isSecondary: i % 2 === 0,
          life: 0,
          maxLife: 24 + Math.random() * 18,
          size:
            i % 2 === 0
              ? 4.2 + Math.random() * 3.5
              : 1.2 + Math.random() * 1.1,
        });
      }
    };

    const triggerPurgatoryWave = (cx, cy, scale = 1) => {
      if (prefersReduced) return;
      if (heatRings.length >= MAX_HEAT_RINGS) {
        heatRings.shift();
      }
      heatRings.push({
        x: cx,
        y: cy,
        radius: 10 * scale,
        maxRadius: ((isMobile ? 74 : 118) + Math.random() * 36) * scale,
        life: 0,
        maxLife: 26 + Math.random() * 10,
      });

      const sparkCount = isMobile ? 8 : 14;
      for (let i = 0; i < sparkCount; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const speed = (2.4 + Math.random() * 4.8) * scale;
        pushBurstParticle({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          isSecondary: i % 3 === 0,
          life: 0,
          maxLife: 24 + Math.random() * 20,
          size:
            i % 3 === 0
              ? 4.8 + Math.random() * 4
              : 1.3 + Math.random() * 1.2,
        });
      }

      spawnFlameRibbon(cx, cy + 20, 0.78 * scale);
    };

    // --- موتور فرم یازدهم گیو: آرامش مرگبار (Dead Calm / Nagi) ---
    const spawnCalmRipple = (cx, cy, scale = 1, isHero = false) => {
      if (prefersReduced) return;
      if (calmRipples.length >= MAX_CALM_RIPPLES) {
        calmRipples.shift();
      }
      calmRipples.push({
        x: cx,
        y: cy,
        radius: 6 * scale,
        maxRadius:
          ((isHero ? (isMobile ? 150 : 240) : isMobile ? 68 : 115) +
            Math.random() * 44) *
          scale,
        aspect: isHero ? 0.28 : 0.34,
        life: 0,
        maxLife: (isHero ? 92 : 62) + Math.random() * 24,
        doubleRing: isHero || Math.random() < 0.7,
        lineWidth: isHero ? 1.8 : 1.25,
      });
    };

    const spawnCalmDrop = () => {
      if (prefersReduced || calmDrops.length >= MAX_CALM_DROPS) return;
      const stageMaxX = isMobile ? 0.86 : 0.62;
      const targetY = height * (0.56 + Math.random() * 0.34);
      calmDrops.push({
        x: width * (0.06 + Math.random() * stageMaxX),
        y: targetY - height * (0.28 + Math.random() * 0.32),
        targetY,
        vy: 3.4 + Math.random() * 2.4,
        tail: 12 + Math.random() * 14,
        scale: 0.78 + Math.random() * 0.52,
      });
    };

    // --- موتور قوس‌های برش باد اینوسکه (Beast Slash) ---
    const pushSingleSlash = (cx, cy, angle, length, curve, thickness) => {
      if (beastSlashes.length >= MAX_SLASHES) {
        beastSlashes.shift();
      }

      const half = length * 0.5;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const nx = -sin;
      const ny = cos;

      const p0 = { x: cx - cos * half, y: cy - sin * half };
      const p2 = { x: cx + cos * half, y: cy + sin * half };
      const p1 = { x: cx + nx * curve, y: cy + ny * curve };

      beastSlashes.push({
        p0,
        p1,
        p2,
        life: 0,
        maxLife: 18 + Math.random() * 9,
        width: thickness,
        isSilver: Math.random() < 0.35,
      });

      const shardCount = isMobile ? 3 : 5;
      for (let i = 0; i < shardCount; i++) {
        const t = 0.2 + Math.random() * 0.65;
        const pt = evalQuad(p0, p1, p2, t);
        const speed = 2.4 + Math.random() * 4.2;
        pushBurstParticle({
          x: pt.x,
          y: pt.y,
          vx: cos * speed + (Math.random() - 0.5) * 1.4,
          vy: sin * speed + (Math.random() - 0.5) * 1.4,
          isSecondary: i % 2 === 0,
          life: 0,
          maxLife: 16 + Math.random() * 14,
          size: i % 2 === 0 ? 3.5 + Math.random() * 3 : 1.2 + Math.random() * 1,
        });
      }
    };

    const spawnBeastSlash = (originX, originY, crossFang = false) => {
      if (prefersReduced) return;
      const stageMaxX = isMobile ? 0.84 : 0.62;
      const cx = originX ?? width * (0.1 + Math.random() * stageMaxX);
      const cy = originY ?? height * (0.16 + Math.random() * 0.66);
      const span = Math.min(width, height);
      const baseLen = span * (crossFang ? 0.34 : 0.38 + Math.random() * 0.34);
      const baseAngle =
        (Math.random() < 0.5 ? -0.55 : 0.55) + (Math.random() - 0.5) * 0.65;
      const curveDir = Math.random() < 0.5 ? 1 : -1;
      const curve = baseLen * (0.16 + Math.random() * 0.14) * curveDir;
      const thickness = (isMobile ? 2.2 : 3.1) + Math.random() * 1.1;

      if (crossFang) {
        pushSingleSlash(cx, cy, -0.52, baseLen, baseLen * 0.16, thickness);
        pushSingleSlash(cx, cy, 0.52, baseLen, -baseLen * 0.16, thickness);
        return;
      }

      pushSingleSlash(cx, cy, baseAngle, baseLen, curve, thickness);

      if (Math.random() < 0.55) {
        const offset = (isMobile ? 16 : 24) * curveDir;
        pushSingleSlash(
          cx - Math.sin(baseAngle) * offset,
          cy + Math.cos(baseAngle) * offset,
          baseAngle + (Math.random() - 0.5) * 0.12,
          baseLen * 0.82,
          curve * 0.9,
          thickness * 0.78
        );
      }
    };

    // --- موتور انفجار خون نزوکو (Bakketsu) ---
    const triggerBakketsuPop = (cx, cy, scale = 1) => {
      if (prefersReduced) return;

      if (bloodRings.length >= MAX_BLOOD_RINGS) {
        bloodRings.shift();
      }
      bloodRings.push({
        x: cx,
        y: cy,
        radius: 6 * scale,
        maxRadius: ((isMobile ? 42 : 64) + Math.random() * 28) * scale,
        life: 0,
        maxLife: 22 + Math.random() * 10,
      });

      const flareCount = isMobile ? 2 : 3;
      for (let i = 0; i < flareCount; i++) {
        if (bloodFlares.length >= MAX_BLOOD_FLARES) {
          bloodFlares.shift();
        }
        bloodFlares.push({
          x: cx + (Math.random() - 0.5) * 14 * scale,
          y: cy + (Math.random() - 0.5) * 10 * scale,
          vx: (Math.random() - 0.5) * 1.1,
          vy: -(1.2 + Math.random() * 1.8),
          size: (22 + Math.random() * 24) * scale,
          grow: 0.75 + Math.random() * 0.85,
          life: 0,
          maxLife: 24 + Math.random() * 18,
          alpha: 0.58 + Math.random() * 0.25,
        });
      }

      const sparkCount = isMobile ? 6 : 10;
      for (let i = 0; i < sparkCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.6 + Math.random() * 3.8) * scale;
        pushBurstParticle({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          isSecondary: i % 3 === 0,
          life: 0,
          maxLife: 20 + Math.random() * 18,
          size: i % 3 === 0 ? 4 + Math.random() * 3.5 : 1.1 + Math.random() * 1,
        });
      }
    };

    const spawnBloodDrop = () => {
      if (prefersReduced || bloodDrops.length >= MAX_BLOOD_DROPS) return;
      const stageMaxX = isMobile ? 0.86 : 0.62;
      bloodDrops.push({
        x: width * (0.07 + Math.random() * stageMaxX),
        y: height * (0.18 + Math.random() * 0.68),
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.25 + Math.random() * 0.55),
        wobblePhase: Math.random() * Math.PI * 2,
        size: (isMobile ? 16 : 20) + Math.random() * 10,
        life: 0,
        maxLife: 62 + Math.random() * 58,
      });
    };

    // --- موتور صاعقه‌های زنیتسو ---
    const spawnLightningBolt = (
      originX,
      originY,
      lengthScale = 1,
      forceHero = false
    ) => {
      if (prefersReduced) return;
      if (lightningBolts.length >= MAX_BOLTS) {
        lightningBolts.shift();
      }

      const isHero = forceHero || (originX == null && Math.random() < 0.48);
      const maxSpan = Math.min(width, height);

      let sx;
      let sy;
      let ex;
      let ey;

      if (originX != null && originY != null) {
        sx = originX;
        sy = originY;
        const angle = Math.random() * Math.PI * 2;
        const dist = maxSpan * (0.26 + Math.random() * 0.28) * lengthScale;
        ex = sx + Math.cos(angle) * dist;
        ey = sy + Math.sin(angle) * dist;
      } else if (isHero) {
        const stageMaxX = isMobile ? 0.92 : 0.66;
        sx = width * (0.04 + Math.random() * stageMaxX);
        sy = -height * 0.04 + Math.random() * height * 0.22;
        const slant = (Math.random() - 0.5) * width * (isMobile ? 0.55 : 0.36);
        const drop = height * (0.48 + Math.random() * 0.38) * lengthScale;
        ex = sx + slant;
        ey = sy + drop;
      } else {
        const stageMaxX = isMobile ? 0.88 : 0.64;
        sx = width * (0.06 + Math.random() * stageMaxX);
        sy = height * (0.1 + Math.random() * 0.72);
        const angle = Math.random() * Math.PI * 2;
        const dist = maxSpan * (0.24 + Math.random() * 0.26) * lengthScale;
        ex = sx + Math.cos(angle) * dist;
        ey = sy + Math.sin(angle) * dist;
      }

      const mainSegments = isHero ? (isMobile ? 9 : 12) : isMobile ? 7 : 9;
      const jitter = (isHero ? 56 : 34) * lengthScale;
      const mainPath = createLightningPath(sx, sy, ex, ey, mainSegments, jitter);

      const branchCount = isHero
        ? isMobile
          ? 2
          : 3
        : Math.random() < 0.75
        ? 2
        : 1;
      const branches = [];
      const baseAngle = Math.atan2(ey - sy, ex - sx);
      const baseDist = Math.hypot(ex - sx, ey - sy);

      for (let b = 0; b < branchCount; b++) {
        const pivotIndex = Math.min(
          mainPath.length - 2,
          Math.max(
            1,
            Math.floor(
              mainPath.length * (0.22 + b * 0.25 + Math.random() * 0.12)
            )
          )
        );
        const pivot = mainPath[pivotIndex];
        const side = b % 2 === 0 ? 1 : -1;
        const bAngle = baseAngle + side * (0.38 + Math.random() * 0.55);
        const bDist = baseDist * (0.26 + Math.random() * 0.24);
        branches.push(
          createLightningPath(
            pivot.x,
            pivot.y,
            pivot.x + Math.cos(bAngle) * bDist,
            pivot.y + Math.sin(bAngle) * bDist,
            4,
            18 * lengthScale
          )
        );
      }

      const isGold = Math.random() < 0.34;
      lightningBolts.push({
        mainPath,
        branches,
        life: 0,
        maxLife: (isHero ? 16 : 12) + Math.random() * 9,
        isGold,
        width: (isHero ? 2.4 : 1.7) + Math.random() * 1.1,
      });

      if (isHero) {
        thunderFlash = Math.min(0.075, thunderFlash + 0.055);
      }
    };

    const spawnBurst = (cx, cy, count = 10) => {
      if (prefersReduced) return;
      const mode = atmosphereRef.current?.mode;

      if (mode === "fire-water") {
        spawnHinokamiArc(cx, cy, 0.92);
        pushSteamPuff(cx, cy, 0.9);
        pushFlameSmoke(cx, cy, 0.85);
        for (let i = 0; i < (isMobile ? 5 : 8); i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 1.8 + Math.random() * 3.4;
          pushWaterDroplet(
            cx,
            cy,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 1.4,
            5 + Math.random() * 5
          );
        }
        for (let i = 0; i < (isMobile ? 6 : 10); i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * 3.8;
          pushBurstParticle({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            isSecondary: false,
            life: 0,
            maxLife: 24 + Math.random() * 20,
            size: 1.2 + Math.random() * 1.1,
          });
        }
        return;
      }

      if (mode === "blood-pink") {
        triggerBakketsuPop(cx, cy, 1.15);
        return;
      }

      if (mode === "beast-slash") {
        spawnBeastSlash(cx, cy, true);
        return;
      }

      if (mode === "flame-purgatory") {
        triggerPurgatoryWave(cx, cy, 1.05);
        return;
      }

      if (mode === "dead-calm") {
        spawnCalmRipple(cx, cy, 1.15, true);
        for (let i = 0; i < (isMobile ? 5 : 8); i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
          const speed = 1.1 + Math.random() * 2.1;
          pushBurstParticle({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            isSecondary: true,
            life: 0,
            maxLife: 24 + Math.random() * 18,
            size: 3.5 + Math.random() * 4,
          });
        }
        return;
      }

      if (mode === "compass-needle") {
        akazaCompass.spawnAirType(cx, cy, 1.05, pushBurstParticle, true);
        return;
      }

      for (let i = 0; i < count; i++) {
        const isSecondary = i % 3 === 0;
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
        const speed = 1.8 + Math.random() * 4.2;
        pushBurstParticle({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          isSecondary,
          life: 0,
          maxLife: 28 + Math.random() * 26,
          size: isSecondary
            ? 4.5 + Math.random() * 4.5
            : 1.1 + Math.random() * 1.1,
        });
      }

      if (mode === "thunder") {
        spawnLightningBolt(cx, cy, 0.85, false);
        spawnLightningBolt(cx, cy, 0.62, false);
      }
    };

    // موج انرژی هنگام جابه‌جایی بین کاراکترها روی محور Z
    transitionBurstFnRef.current = () => {
      const mode = atmosphereRef.current?.mode;
      if (mode === "fire-water") {
        spawnHinokamiArc(null, null, 1.08);
        hinokamiCooldown = isMobile ? 95 : 70;
      } else if (mode === "blood-pink") {
        triggerBakketsuPop(width * 0.38, height * 0.46, 1.25);
        triggerBakketsuPop(width * 0.52, height * 0.6, 1.0);
        for (let i = 0; i < (isMobile ? 3 : 5); i++) {
          spawnBloodDrop();
        }
      } else if (mode === "beast-slash") {
        spawnBeastSlash(width * 0.4, height * 0.48, true);
        spawnBeastSlash(null, null, false);
      } else if (mode === "flame-purgatory") {
        triggerPurgatoryWave(
          width * (isMobile ? 0.5 : 0.4),
          height * 0.62,
          1.28
        );
        spawnFlameRibbon(width * (isMobile ? 0.28 : 0.24), height * 0.92, 1.12);
        spawnFlameRibbon(width * (isMobile ? 0.72 : 0.54), height * 0.94, 1.05);
      } else if (mode === "dead-calm") {
        spawnCalmRipple(
          width * (isMobile ? 0.5 : 0.41),
          height * 0.78,
          1.35,
          true
        );
        spawnCalmRipple(
          width * (isMobile ? 0.3 : 0.25),
          height * 0.68,
          0.9,
          false
        );
        for (let i = 0; i < (isMobile ? 3 : 5); i++) {
          spawnCalmDrop();
        }
      } else if (mode === "compass-needle") {
        akazaCompass.onEnter(width, height, pushBurstParticle);
      } else {
        spawnBurst(width * 0.42, height * 0.55, isMobile ? 12 : 20);
        if (mode === "thunder") {
          spawnLightningBolt(null, null, 1.1, true);
          spawnLightningBolt(null, null, 0.95, true);
          spawnLightningBolt(width * 0.42, height * 0.5, 0.9, false);
        }
      }

      for (let i = 0; i < secondaryOrbs.length; i++) {
        if (i % 2 === 0) {
          Object.assign(secondaryOrbs[i], createSecondaryOrb(true));
        }
      }
    };

    const handleMouseMove = (e) => {
      if (lastMouseX !== null) {
        const dx = e.clientX - lastMouseX;
        windTargetX = Math.max(-2.2, Math.min(2.2, windTargetX + dx * 0.012));
      }
      lastMouseX = e.clientX;
    };

    const handlePointerDown = (e) => {
      spawnBurst(e.clientX, e.clientY, 10);
    };

    const handleVisibility = () => {
      isPaused = document.visibilityState === "hidden";
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    document.addEventListener("visibilitychange", handleVisibility);

    let lastTime = performance.now();

    const tracePath = (pts) => {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < pts.length; j++) {
        ctx.lineTo(pts[j].x, pts[j].y);
      }
    };

    const render = (now) => {
      animationId = requestAnimationFrame(render);
      if (isPaused) {
        lastTime = now;
        return;
      }

      const rawDt = Math.min((now - lastTime) / 16.667, 2.2);
      lastTime = now;
      const dt = prefersReduced ? rawDt * 0.25 : rawDt;

      const atm = atmosphereRef.current;
      const sprites = spritesRef.current;
      if (!atm || !sprites) return;

      windTargetX *= Math.pow(0.94, dt);
      windCurrentX += (windTargetX - windCurrentX) * 0.08 * dt;

      ctx.clearRect(0, 0, width, height);

      const isFireWater = atm.mode === "fire-water";
      const isThunder = atm.mode === "thunder";
      const isBlood = atm.mode === "blood-pink";
      const isBeast = atm.mode === "beast-slash";
      const isDeadCalm = atm.mode === "dead-calm";
      const isPurgatory = atm.mode === "flame-purgatory";
      const isCompass = atm.mode === "compass-needle";

      // ۱. لایه مِه و بخار عنصری در پس‌زمینه
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < mists.length; i++) {
        const m = mists[i];
        m.phase += (isDeadCalm ? 0.005 : 0.008) * dt;
        m.x += (m.vx * (isDeadCalm ? 0.5 : 1) + windCurrentX * 0.15) * dt;
        m.y += m.vy * (isDeadCalm ? 0.4 : isPurgatory ? 1.8 : 1) * dt;

        if (m.x > width * 0.8 || m.y < -m.size * 0.5) {
          m.x = -m.size * 0.35;
          m.y = height * (0.28 + Math.random() * 0.42);
        }

        const breath = 0.65 + 0.35 * Math.sin(m.phase);
        ctx.globalAlpha =
          m.alpha * breath * (isDeadCalm || isPurgatory ? 1.25 : 1);
        ctx.drawImage(
          sprites.mist,
          m.x - m.size / 2,
          m.y - m.size / 2,
          m.size,
          m.size
        );
      }

      // ۲. لایه بوکه عمق میدان
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < bokehs.length; i++) {
        const b = bokehs[i];
        b.pulse += 0.02 * dt;
        b.x += (b.vx + windCurrentX * 0.22) * (isDeadCalm ? 0.45 : 1) * dt;
        b.y += b.vy * (isDeadCalm ? 0.35 : isPurgatory ? 1.45 : 1) * dt;

        if (b.y < -b.size) {
          b.y = height + b.size;
          b.x = Math.random() * width;
        }
        if (b.x < -b.size) b.x = width + b.size;
        if (b.x > width + b.size) b.x = -b.size;

        ctx.globalAlpha =
          b.alpha * (0.7 + 0.3 * Math.sin(b.pulse)) * (isPurgatory ? 1.2 : 1);
        ctx.drawImage(
          sprites.bokeh,
          b.x - b.size / 2,
          b.y - b.size / 2,
          b.size,
          b.size
        );
      }

      // ۳. لایه خاکسترهای چرخان
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      const [br, bg, bb] = atm.ashBase;
      const [hr, hg, hb] = atm.ashHot;

      for (let i = 0; i < ashes.length; i++) {
        const a = ashes[i];
        a.swayPhase += a.swayFreq * dt;
        a.angle += a.spin * (isDeadCalm ? 0.35 : 1) * dt;
        a.tumble += a.tumbleSpeed * (isDeadCalm ? 0.4 : 1) * dt;

        a.x +=
          (a.vx + Math.sin(a.swayPhase) * a.swayAmp + windCurrentX * 0.55) *
          (isDeadCalm ? 0.35 : 1) *
          dt;
        a.y +=
          a.vy *
          (isPurgatory
            ? 1.5
            : isThunder || isBeast
            ? 1.35
            : isDeadCalm
            ? 0.32
            : 1) *
          dt;

        if (a.y < -25 || a.x < -40 || a.x > width + 40) {
          Object.assign(a, createAsh(false));
          continue;
        }

        const facing = Math.abs(Math.cos(a.tumble));
        const glint = facing * a.heat;

        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle);
        const scaleFactor = isThunder || isDeadCalm ? 0.68 : 1;
        ctx.scale(scaleFactor, (0.22 + facing * 0.78) * scaleFactor);

        ctx.beginPath();
        ctx.moveTo(a.shape[0].x, a.shape[0].y);
        ctx.lineTo(a.shape[1].x, a.shape[1].y);
        ctx.lineTo(a.shape[2].x, a.shape[2].y);
        ctx.lineTo(a.shape[3].x, a.shape[3].y);
        ctx.closePath();

        const r = Math.min(255, Math.floor(br + glint * hr));
        const g = Math.min(255, Math.floor(bg + glint * hg));
        const b = Math.min(255, Math.floor(bb + Math.max(0, glint - 0.35) * hb));
        const alpha =
          (0.42 + glint * 0.52) *
          (isDeadCalm ? 0.38 : isThunder || isBeast ? 0.65 : 1);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fill();
        ctx.restore();
      }

      // ۴. لایه ذرات عنصر دوم
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < secondaryOrbs.length; i++) {
        const w = secondaryOrbs[i];
        w.life += dt;
        w.phase += (isDeadCalm ? 0.035 : isPurgatory ? 0.08 : 0.06) * dt;
        w.vy += w.gravity * dt;
        w.x +=
          (w.vx +
            Math.sin(w.phase * 0.6) * (isPurgatory ? 0.55 : 0.22) +
            windCurrentX * (isDeadCalm ? 0.18 : 0.45)) *
          dt;
        w.y += w.vy * dt;

        const lifeRatio = w.life / w.maxLife;
        if (
          lifeRatio >= 1 ||
          w.x > width * 0.96 ||
          w.x < -40 ||
          w.y < -30 ||
          w.y > height + 30
        ) {
          Object.assign(w, createSecondaryOrb(false));
          continue;
        }

        const fade = Math.sin(lifeRatio * Math.PI);
        const twinkle = 0.65 + 0.35 * Math.sin(w.phase);
        ctx.globalAlpha = w.alpha * fade * twinkle;
        ctx.drawImage(
          sprites.secondary,
          w.x - w.size / 2,
          w.y - w.size / 2,
          w.size,
          w.size
        );
      }

      // ۴.۲. لایه اختصاصی آکازا: قطب‌نمای برف‌دانه‌ای + موج‌های ضربه‌ای Air Type
      akazaCompass.updateAndRender(ctx, {
        width,
        height,
        dt,
        isCompassMode: isCompass,
        prefersReduced,
        windCurrentX,
        pushBurstParticle,
      });

      // ۴.۵. لایه اختصاصی تانجیرو: موج واقعی اوکیوئه + شعله‌ی دوددار هینوکامی کاگورا
      if (isFireWater && !prefersReduced) {
        hinokamiCooldown -= dt;
        if (hinokamiCooldown <= 0) {
          spawnHinokamiArc();
          hinokamiCooldown = (isMobile ? 120 : 88) + Math.random() * 52;
        }
      }

      // توده‌های دود تیره زیر شعله‌های هینوکامی (روی source-over برای عمق واقعی)
      ctx.globalCompositeOperation = "source-over";
      for (let i = flameSmokes.length - 1; i >= 0; i--) {
        const sm = flameSmokes[i];
        sm.life += dt;
        sm.x += (sm.vx + windCurrentX * 0.35) * dt;
        sm.y += sm.vy * dt;
        sm.size += sm.grow * dt;

        const ratio = sm.life / sm.maxLife;
        if (ratio >= 1) {
          flameSmokes.splice(i, 1);
          continue;
        }

        ctx.globalAlpha =
          sm.alpha * Math.sin(ratio * Math.PI) * (1 - ratio * 0.2);
        ctx.drawImage(
          hinokamiSmokeSprite,
          sm.x - sm.size / 2,
          sm.y - sm.size / 2,
          sm.size,
          sm.size
        );
      }

      // رندر کمان‌های موج اوکیوئه و شعله‌ی دندانه‌دار هینوکامی
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = hinokamiArcs.length - 1; i >= 0; i--) {
        const arc = hinokamiArcs[i];
        arc.life += dt;
        arc.phase += 0.14 * dt;
        arc.sprayCooldown -= dt;
        arc.smokeCooldown -= dt;

        const ratio = arc.life / arc.maxLife;
        if (ratio >= 1) {
          hinokamiArcs.splice(i, 1);
          continue;
        }

        const headT = Math.min(1, ratio * 1.62);
        const tailT = Math.max(0, (ratio - 0.25) / 0.75);
        if (headT <= tailT) continue;

        const alpha = Math.sin(ratio * Math.PI);

        // پاشش قطره‌های آب با گرانش از تاج موج اوکیوئه
        if (headT < arc.splitT && arc.sprayCooldown <= 0) {
          const pNow = evalHinokamiPoint(arc, headT);
          const pPrev = evalHinokamiPoint(arc, Math.max(0, headT - 0.03));
          const tx = pNow.x - pPrev.x;
          const ty = pNow.y - pPrev.y;
          const tLen = Math.hypot(tx, ty) || 1;
          const spd = 1.8 + Math.random() * 2.6;
          pushWaterDroplet(
            pNow.x + (Math.random() - 0.5) * 14,
            pNow.y + (Math.random() - 0.5) * 14,
            (tx / tLen) * spd + (Math.random() - 0.5) * 1.6,
            (ty / tLen) * spd - 0.9,
            5 + Math.random() * 5.5
          );
          arc.sprayCooldown = isMobile ? 3.2 : 1.9;
        }

        // لحظه‌ی شکستن موج آب به آتش هینوکامی: فواره‌ی بخار سفید + دود + جرقه‌ها
        if (!arc.ignited && headT >= arc.splitT) {
          arc.ignited = true;
          const sp = evalHinokamiPoint(arc, arc.splitT);
          pushSteamPuff(sp.x, sp.y, 1.25);
          pushSteamPuff(
            sp.x + (Math.random() - 0.5) * 28,
            sp.y + (Math.random() - 0.5) * 22,
            0.88
          );
          pushFlameSmoke(sp.x, sp.y, 1.1);

          const sparkBurst = isMobile ? 6 : 10;
          for (let k = 0; k < sparkBurst; k++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1.6 + Math.random() * 4.0;
            pushBurstParticle({
              x: sp.x,
              y: sp.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 0.7,
              isSecondary: k % 3 === 0,
              life: 0,
              maxLife: 22 + Math.random() * 18,
              size:
                k % 3 === 0
                  ? 4.4 + Math.random() * 3.2
                  : 1.2 + Math.random() * 1.1,
            });
          }
        }

        // تولید دود تیره و اخگرهای داغ در مسیر شعله‌ی هینوکامی
        if (headT > arc.splitT && headT < 0.96 && arc.smokeCooldown <= 0) {
          const pNow = evalHinokamiPoint(arc, headT);
          const pPrev = evalHinokamiPoint(arc, Math.max(0, headT - 0.03));
          const tx = pNow.x - pPrev.x;
          const ty = pNow.y - pPrev.y;
          const tLen = Math.hypot(tx, ty) || 1;
          pushFlameSmoke(
            pNow.x + (Math.random() - 0.5) * 14,
            pNow.y + (Math.random() - 0.5) * 14,
            0.85
          );
          pushBurstParticle({
            x: pNow.x + (Math.random() - 0.5) * 10,
            y: pNow.y + (Math.random() - 0.5) * 10,
            vx:
              (tx / tLen) * (2.0 + Math.random() * 2.2) +
              (Math.random() - 0.5) * 1.4,
            vy: (ty / tLen) * (2.0 + Math.random() * 2.2) - 0.9,
            isSecondary: false,
            life: 0,
            maxLife: 18 + Math.random() * 15,
            size: 1.2 + Math.random() * 1.1,
          });
          arc.smokeCooldown = isMobile ? 3.8 : 2.3;
        }

        // === نیمه‌ی اول: موج نقاشی‌شده‌ی اوکیوئه (تنفس آب) ===
        const waterEnd = Math.min(headT, arc.splitT);
        if (waterEnd > tailT + 0.015) {
          const wSteps = isMobile ? 11 : 16;
          const wSamples = sampleHinokamiRibbon(arc, tailT, waterEnd, wSteps);
          const baseW = arc.thickness;

          const waveProfile = (pt) => {
            const taper = Math.sin(pt.u * Math.PI);
            const swell = 0.72 + 0.28 * Math.sin(pt.t * 16 - arc.phase);
            return baseW * taper * swell;
          };

          ctx.globalCompositeOperation = "source-over";

          // ۱) خط‌دور جوهری سرمه‌ای عمیق (حس چاپی اوکیوئه)
          ctx.globalAlpha = alpha * 0.88;
          ctx.fillStyle = "rgba(6, 34, 74, 1)";
          fillTaperedRibbon(
            ctx,
            wSamples,
            (pt) => waveProfile(pt) * 1.22 + 2.2,
            (pt) => waveProfile(pt) * 0.92 + 2.0
          );

          // ۲) بدنه‌ی اصلی موج با آبی پروس
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = "rgba(16, 108, 186, 1)";
          fillTaperedRibbon(
            ctx,
            wSamples,
            (pt) => waveProfile(pt) * 1.0,
            (pt) => waveProfile(pt) * 0.72
          );

          // ۳) نوار میانی فیروزه‌ای زنده (جریان پرشتاب آب)
          ctx.globalAlpha = alpha * 0.84;
          ctx.fillStyle = "rgba(56, 198, 246, 1)";
          fillTaperedRibbon(
            ctx,
            wSamples,
            (pt) => waveProfile(pt) * 0.62,
            (pt) => waveProfile(pt) * 0.16
          );

          // ۴) خطوط داخلی سبک نقاشی ژاپنی روی تنه‌ی موج
          ctx.globalAlpha = alpha * 0.68;
          ctx.strokeStyle = "rgba(194, 242, 255, 1)";
          ctx.lineWidth = isMobile ? 1.2 : 1.5;
          ctx.beginPath();
          for (let s = 0; s < wSamples.length; s++) {
            const pt = wSamples[s];
            const off = waveProfile(pt) * 0.22;
            const px = pt.x + pt.nx * off;
            const py = pt.y + pt.ny * off;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // ۵) پیچک‌های کف سفید (Foam Curls) روی تاج بیرونی موج
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = "rgba(242, 252, 255, 1)";
          for (let s = 1; s < wSamples.length - 1; s++) {
            const pt = wSamples[s];
            const wp = waveProfile(pt);
            if (wp < 2.5) continue;
            const crestR =
              wp * (0.26 + 0.16 * Math.abs(Math.sin(pt.t * 22 - arc.phase)));
            const fx = pt.x + pt.nx * (wp * 0.94);
            const fy = pt.y + pt.ny * (wp * 0.94);
            ctx.beginPath();
            ctx.arc(fx, fy, crestR, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // === نیمه‌ی دوم: شعله‌ی حجیم، دندانه‌دار و دوددار هینوکامی کاگورا ===
        const fireStart = Math.max(tailT, arc.splitT);
        if (headT > fireStart + 0.015) {
          const fSteps = isMobile ? 12 : 18;
          const fSamples = sampleHinokamiRibbon(arc, fireStart, headT, fSteps);
          const baseF = arc.thickness * 1.15;

          const flameTooth = (pt, i) => {
            const taper = Math.sin(pt.u * Math.PI);
            // دندانه‌های نامتقارن زبانه شعله (تیز به سمت بیرون)
            const lick =
              0.7 +
              0.52 * Math.abs(Math.sin(pt.t * 28 - arc.phase * 1.9 + i * 0.6));
            return baseF * taper * lick;
          };

          // ۱) بستر دود زغالی-زرشکی پشت شعله (راز حجم‌دار شدن آتش انیمه)
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = alpha * 0.72;
          ctx.fillStyle = "rgba(42, 7, 5, 1)";
          fillTaperedRibbon(
            ctx,
            fSamples,
            (pt, idx) => flameTooth(pt, idx) * 1.32 + 4,
            (pt, idx) => flameTooth(pt, idx) * 0.85 + 3
          );

          // ۲) بدنه‌ی بیرونی شعله زرشکی سوزان
          ctx.globalAlpha = alpha * 0.92;
          ctx.fillStyle = "rgba(218, 34, 10, 1)";
          fillTaperedRibbon(
            ctx,
            fSamples,
            (pt, idx) => flameTooth(pt, idx) * 1.05,
            (pt, idx) => flameTooth(pt, idx) * 0.56
          );

          // ۳) لایه‌ی میانی نارنجی مذاب (با ترکیب lighter برای حرارت زنده)
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = alpha * 0.82;
          ctx.fillStyle = "rgba(255, 128, 18, 1)";
          fillTaperedRibbon(
            ctx,
            fSamples,
            (pt, idx) => flameTooth(pt, idx) * 0.64,
            (pt, idx) => flameTooth(pt, idx) * 0.34
          );

          // ۴) هسته‌ی داغ طلایی-سفید در قلب شعله
          ctx.globalAlpha = alpha * 0.95;
          ctx.fillStyle = "rgba(255, 242, 186, 1)";
          fillTaperedRibbon(
            ctx,
            fSamples,
            (pt, idx) => flameTooth(pt, idx) * 0.28,
            (pt, idx) => flameTooth(pt, idx) * 0.16
          );
        }
      }

      // قطره‌های آب پاشیده‌شده از تاج موج اوکیوئه (با گرانش واقعی)
      ctx.globalCompositeOperation = "source-over";
      for (let i = waterDroplets.length - 1; i >= 0; i--) {
        const wd = waterDroplets[i];
        wd.life += dt;
        wd.vx *= Math.pow(0.97, dt);
        wd.vy += 0.11 * dt;
        wd.x += (wd.vx + windCurrentX * 0.25) * dt;
        wd.y += wd.vy * dt;

        const ratio = wd.life / wd.maxLife;
        if (ratio >= 1) {
          waterDroplets.splice(i, 1);
          continue;
        }

        const drawSize = wd.size * (1 - ratio * 0.35);
        ctx.globalAlpha = (1 - ratio) * 0.92;
        ctx.drawImage(
          waterDropSprite,
          wd.x - drawSize / 2,
          wd.y - drawSize / 2,
          drawSize,
          drawSize
        );
      }

      // ابرک‌های بخار سفید در مرز برخورد آب و آتش
      ctx.globalCompositeOperation = "screen";
      for (let i = steamPuffs.length - 1; i >= 0; i--) {
        const sp = steamPuffs[i];
        sp.life += dt;
        sp.x += (sp.vx + windCurrentX * 0.35) * dt;
        sp.y += sp.vy * dt;
        sp.size += sp.grow * dt;

        const ratio = sp.life / sp.maxLife;
        if (ratio >= 1) {
          steamPuffs.splice(i, 1);
          continue;
        }

        ctx.globalAlpha =
          sp.alpha * Math.sin(ratio * Math.PI) * (1 - ratio * 0.22);
        ctx.drawImage(
          steamPuffSprite,
          sp.x - sp.size / 2,
          sp.y - sp.size / 2,
          sp.size,
          sp.size
        );
      }

      // بازگردانی حالت ترکیب نورانی برای موتورهای بعدی
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // ۵. لایه اختصاصی فرم نهم رنگوکو: زبانه‌های صعودی برزخ + موج حرارت
      if (isPurgatory && !prefersReduced) {
        flameRibbonCooldown -= dt;
        if (flameRibbonCooldown <= 0) {
          spawnFlameRibbon();
          if (Math.random() < 0.35) {
            spawnFlameRibbon(null, null, 0.78);
          }
          flameRibbonCooldown = (isMobile ? 22 : 14) + Math.random() * 18;
        }
      }

      for (let i = flameRibbons.length - 1; i >= 0; i--) {
        const fl = flameRibbons[i];
        fl.life += dt;
        fl.wavePhase += 0.16 * dt;
        const ratio = fl.life / fl.maxLife;
        if (ratio >= 1) {
          flameRibbons.splice(i, 1);
          continue;
        }

        const headT = Math.min(1, ratio * 1.75);
        const tailT = Math.max(0, (ratio - 0.22) / 0.78);
        if (headT <= tailT) continue;

        const alpha = Math.sin(ratio * Math.PI);
        const steps = 12;

        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const t = tailT + ((headT - tailT) * s) / steps;
          const pt = evalQuad(fl.p0, fl.p1, fl.p2, t);
          const dance =
            Math.sin(t * 9 - fl.wavePhase) * fl.waveAmp * Math.sin(t * Math.PI);
          const px = pt.x + dance + windCurrentX * 14 * t;
          const py = pt.y;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }

        ctx.globalAlpha = alpha * 0.24;
        ctx.strokeStyle = "rgba(230, 42, 12, 1)";
        ctx.lineWidth = fl.width * 7.4;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.62;
        ctx.strokeStyle = "rgba(255, 146, 20, 1)";
        ctx.lineWidth = fl.width * 3.1;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.94;
        ctx.strokeStyle = "rgba(255, 246, 198, 1)";
        ctx.lineWidth = fl.width * 0.95;
        ctx.stroke();
      }

      for (let i = heatRings.length - 1; i >= 0; i--) {
        const ring = heatRings[i];
        ring.life += dt;
        const ratio = ring.life / ring.maxLife;
        if (ratio >= 1) {
          heatRings.splice(i, 1);
          continue;
        }

        const ease = 1 - Math.pow(1 - ratio, 3);
        const curRadius =
          ring.radius + (ring.maxRadius - ring.radius) * ease;
        const alpha = (1 - ratio) * 0.85;

        ctx.globalAlpha = alpha * 0.34;
        ctx.strokeStyle = "rgba(235, 58, 14, 1)";
        ctx.lineWidth = (1 - ratio) * 7.5 + 1.2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, curRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = "rgba(255, 224, 128, 1)";
        ctx.lineWidth = (1 - ratio) * 2.1 + 0.5;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, curRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // ۶. لایه اختصاصی آرامش مرگبار گیو (قطرات آب + حلقه‌های پرسپکتیو هم‌مرکز)
      if (isDeadCalm && !prefersReduced) {
        calmDropCooldown -= dt;
        if (calmDropCooldown <= 0) {
          spawnCalmDrop();
          calmDropCooldown = (isMobile ? 28 : 17) + Math.random() * 24;
        }
      }

      for (let i = calmDrops.length - 1; i >= 0; i--) {
        const d = calmDrops[i];
        d.y += d.vy * dt;

        if (d.y >= d.targetY) {
          if (isDeadCalm) {
            spawnCalmRipple(d.x, d.targetY, d.scale, false);
          }
          calmDrops.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = "rgba(43, 140, 255, 1)";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y - d.tail);
        ctx.stroke();

        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = "rgba(224, 245, 255, 1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y - d.tail * 0.55);
        ctx.stroke();
      }

      for (let i = calmRipples.length - 1; i >= 0; i--) {
        const rp = calmRipples[i];
        rp.life += dt;
        const ratio = rp.life / rp.maxLife;
        if (ratio >= 1) {
          calmRipples.splice(i, 1);
          continue;
        }

        const ease = 1 - Math.pow(1 - ratio, 2.6);
        const rx = rp.radius + (rp.maxRadius - rp.radius) * ease;
        const ry = rx * rp.aspect;
        const alpha = Math.sin(ratio * Math.PI) * (1 - ratio * 0.35);

        ctx.globalAlpha = alpha * 0.36;
        ctx.strokeStyle = "rgba(43, 140, 255, 1)";
        ctx.lineWidth = rp.lineWidth * 3.2 * (1 - ratio * 0.45);
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.86;
        ctx.strokeStyle = "rgba(216, 242, 255, 1)";
        ctx.lineWidth = rp.lineWidth * (1 - ratio * 0.4);
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (rp.doubleRing && rx > 18) {
          const innerRx = rx * 0.66;
          const innerRy = innerRx * rp.aspect;
          ctx.globalAlpha = alpha * 0.48;
          ctx.strokeStyle = "rgba(125, 200, 255, 1)";
          ctx.lineWidth = rp.lineWidth * 0.75;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, innerRx, innerRy, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // ۷. لایه اختصاصی هنر خون نزوکو (قطرات خون معلق + انفجار Bakketsu)
      if (isBlood && !prefersReduced) {
        bloodDropCooldown -= dt;
        if (bloodDropCooldown <= 0) {
          spawnBloodDrop();
          bloodDropCooldown = (isMobile ? 28 : 18) + Math.random() * 24;
        }
      }

      ctx.globalCompositeOperation = "source-over";
      for (let i = bloodDrops.length - 1; i >= 0; i--) {
        const d = bloodDrops[i];
        d.life += dt;
        d.wobblePhase += 0.05 * dt;
        d.x += (d.vx + Math.sin(d.wobblePhase) * 0.25 + windCurrentX * 0.3) * dt;
        d.y += d.vy * dt;

        const ratio = d.life / d.maxLife;
        if (ratio >= 1) {
          if (isBlood) {
            triggerBakketsuPop(d.x, d.y, d.size / 22);
          }
          bloodDrops.splice(i, 1);
          continue;
        }

        const prePop = ratio > 0.78 ? (ratio - 0.78) / 0.22 : 0;
        const pulseScale = 1 + prePop * 0.35 + Math.sin(d.wobblePhase * 3) * 0.05;
        const drawSize = d.size * pulseScale;
        const entryFade = Math.min(1, ratio * 5);

        ctx.globalAlpha = 0.92 * entryFade;
        ctx.drawImage(
          bloodDropSprite,
          d.x - drawSize / 2,
          d.y - drawSize / 2,
          drawSize,
          drawSize
        );

        if (prePop > 0) {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = prePop * 0.85;
          const glowSize = drawSize * (1.2 + prePop * 0.9);
          ctx.drawImage(
            sprites.secondary,
            d.x - glowSize / 2,
            d.y - glowSize / 2,
            glowSize,
            glowSize
          );
          ctx.globalCompositeOperation = "source-over";
        }
      }

      ctx.globalCompositeOperation = "lighter";
      for (let i = bloodFlares.length - 1; i >= 0; i--) {
        const f = bloodFlares[i];
        f.life += dt;
        f.x += (f.vx + windCurrentX * 0.25) * dt;
        f.y += f.vy * dt;
        f.size += f.grow * dt;

        const ratio = f.life / f.maxLife;
        if (ratio >= 1) {
          bloodFlares.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = f.alpha * Math.sin(ratio * Math.PI);
        ctx.drawImage(
          sprites.bokeh,
          f.x - f.size / 2,
          f.y - f.size / 2,
          f.size,
          f.size
        );
      }

      for (let i = bloodRings.length - 1; i >= 0; i--) {
        const ring = bloodRings[i];
        ring.life += dt;
        const ratio = ring.life / ring.maxLife;
        if (ratio >= 1) {
          bloodRings.splice(i, 1);
          continue;
        }

        const ease = 1 - Math.pow(1 - ratio, 3);
        const curRadius =
          ring.radius + (ring.maxRadius - ring.radius) * ease;
        const alpha = (1 - ratio) * 0.82;

        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = "rgba(255, 42, 132, 1)";
        ctx.lineWidth = (1 - ratio) * 4.2 + 0.8;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, curRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.92;
        ctx.strokeStyle = "rgba(255, 224, 240, 1)";
        ctx.lineWidth = (1 - ratio) * 1.4 + 0.4;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, curRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // ۸. لایه قوس‌های برش باد اینوسکه (حالت beast-slash)
      if (isBeast && !prefersReduced) {
        slashCooldown -= dt;
        if (slashCooldown <= 0) {
          spawnBeastSlash();
          slashCooldown = (isMobile ? 24 : 15) + Math.random() * 24;
        }
      }

      for (let i = beastSlashes.length - 1; i >= 0; i--) {
        const sl = beastSlashes[i];
        sl.life += dt;
        const ratio = sl.life / sl.maxLife;
        if (ratio >= 1) {
          beastSlashes.splice(i, 1);
          continue;
        }

        const headT = Math.min(1, ratio * 2.1);
        const tailT = Math.max(0, (ratio - 0.28) / 0.72);
        if (headT <= tailT) continue;

        const alpha = Math.sin(ratio * Math.PI);
        const steps = 10;

        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const t = tailT + ((headT - tailT) * s) / steps;
          const pt = evalQuad(sl.p0, sl.p1, sl.p2, t);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }

        ctx.globalAlpha = alpha * 0.28;
        ctx.strokeStyle = sl.isSilver
          ? "rgba(186, 230, 253, 1)"
          : "rgba(56, 189, 248, 1)";
        ctx.lineWidth = sl.width * 5.4;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.68;
        ctx.strokeStyle = "rgba(186, 230, 253, 1)";
        ctx.lineWidth = sl.width * 2.1;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.96;
        ctx.strokeStyle = "rgba(255, 255, 255, 1)";
        ctx.lineWidth = sl.width * 0.85;
        ctx.stroke();
      }

      // ۹. لایه جرقه‌های تیز
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.life += dt * (isDeadCalm ? 0.55 : 1);
        s.wobble += 0.14 * dt;

        const curVx = s.vx + Math.sin(s.wobble) * 0.45 + windCurrentX * 0.7;
        const speedMult = isPurgatory
          ? 1.6
          : isThunder || isBeast
          ? 1.5
          : isDeadCalm
          ? 0.35
          : 1;
        s.x += curVx * speedMult * dt;
        s.y += s.vy * speedMult * dt;

        const lifeRatio = s.life / s.maxLife;
        if (lifeRatio >= 1 || s.y < -30) {
          Object.assign(s, createSpark(false));
          continue;
        }

        const alpha =
          Math.sin(lifeRatio * Math.PI) *
          (isDeadCalm ? 0.35 : isPurgatory ? 0.96 : 0.85);
        ctx.globalAlpha = alpha;
        ctx.lineWidth = s.thickness * (isPurgatory ? 1.2 : 1);
        ctx.strokeStyle = lifeRatio < 0.35 ? atm.sparkHot : atm.sparkCool;

        const tailScale = isDeadCalm ? 0.5 : isPurgatory ? 1.25 : 1;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(
          s.x - curVx * s.tail * tailScale,
          s.y - s.vy * s.tail * tailScale
        );
        ctx.stroke();
      }

      // ۱۰. رگه‌های بزرگ و چندشاخه صاعقه (حالت thunder)
      if (isThunder && !prefersReduced) {
        boltCooldown -= dt;
        if (boltCooldown <= 0) {
          spawnLightningBolt();
          if (Math.random() < 0.38) {
            spawnLightningBolt(null, null, 0.82, false);
          }
          boltCooldown =
            (isMobile ? 18 : 11) + Math.random() * (isMobile ? 22 : 16);
        }
      }

      if (thunderFlash > 0.002) {
        ctx.globalAlpha = thunderFlash;
        ctx.fillStyle = "rgba(120, 226, 255, 1)";
        ctx.fillRect(0, 0, width, height);
        thunderFlash *= Math.pow(0.78, dt);
      } else {
        thunderFlash = 0;
      }

      for (let i = lightningBolts.length - 1; i >= 0; i--) {
        const bolt = lightningBolts[i];
        bolt.life += dt;
        const ratio = bolt.life / bolt.maxLife;
        if (ratio >= 1) {
          lightningBolts.splice(i, 1);
          continue;
        }

        const flicker = Math.sin(bolt.life * 2.5) > -0.35 ? 1 : 0.35;
        const alpha = (1 - ratio) * flicker;
        const glowColor = bolt.isGold
          ? "rgba(250, 204, 21, 1)"
          : "rgba(38, 224, 255, 1)";

        ctx.beginPath();
        tracePath(bolt.mainPath);

        ctx.globalAlpha = alpha * 0.22;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = bolt.width * 7.2;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.62;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = bolt.width * 2.8;
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.98;
        ctx.strokeStyle = "rgba(246, 254, 255, 1)";
        ctx.lineWidth = bolt.width;
        ctx.stroke();

        if (bolt.branches.length > 0) {
          ctx.beginPath();
          for (let b = 0; b < bolt.branches.length; b++) {
            tracePath(bolt.branches[b]);
          }

          ctx.globalAlpha = alpha * 0.45;
          ctx.strokeStyle = glowColor;
          ctx.lineWidth = bolt.width * 2.4;
          ctx.stroke();

          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = "rgba(246, 254, 255, 1)";
          ctx.lineWidth = bolt.width * 0.6;
          ctx.stroke();
        }
      }

      // ۱۱. ذرات پاشش لحظه‌ای روی کلیک یا تغییر کاراکتر
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.life += dt;
        p.vx *= Math.pow(0.95, dt);
        p.vy =
          p.vy * Math.pow(0.95, dt) + (p.isSecondary ? 0.03 : -0.04) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const ratio = p.life / p.maxLife;
        if (ratio >= 1) {
          burstParticles.splice(i, 1);
          continue;
        }

        const alpha = 1 - ratio;
        if (p.isSecondary) {
          ctx.globalAlpha = alpha * 0.88;
          ctx.drawImage(
            sprites.secondary,
            p.x - p.size / 2,
            p.y - p.size / 2,
            p.size,
            p.size
          );
        } else {
          ctx.globalAlpha = alpha;
          ctx.lineWidth = p.size;
          ctx.strokeStyle = atm.sparkHot;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      transitionBurstFnRef.current = null;
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-10"
      aria-hidden="true"
    />
  );
}