import { useCallback, useEffect, useRef } from "react";

// مُهر مرکزی «滅» بیرون از کامپوننت اصلی تعریف می‌شود تا در هر رندر از نو ساخته نشود
function CenterEmblem() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none">
      <div className="relative flex items-center justify-center">
        <div
          className="w-24 h-24 sm:w-28 sm:h-28 border-2 flex items-center justify-center rotate-[-4deg]"
          style={{
            borderColor: "rgba(210, 48, 30, 0.55)",
            backgroundColor: "rgba(180, 30, 14, 0.07)",
            boxShadow: "0 0 55px rgba(255, 78, 18, 0.18)",
          }}
        >
          <span className="font-jp text-5xl sm:text-6xl font-extrabold text-[#ff5a1f]/85">
            滅
          </span>
        </div>
      </div>
      <span className="mt-5 text-[10px] uppercase tracking-[0.38em] text-white/35">
        Hinokami Kagura
      </span>
    </div>
  );
}

export default function IntroFireReveal({ onRevealStart, onComplete }) {
  const canvasRef = useRef(null);
  const backdropRef = useRef(null);
  const curtainTopRef = useRef(null);
  const curtainBottomRef = useRef(null);

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);

  const revealedRef = useRef(false);
  const finishedRef = useRef(false);
  const rafRef = useRef(null);

  // همگام‌سازی refهای کالبک داخل effect (خارج از فاز render)
  useEffect(() => {
    onRevealStartRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onRevealStart, onComplete]);

  const triggerReveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    onRevealStartRef.current?.();
  }, []);

  const triggerComplete = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    triggerReveal();
    onCompleteRef.current?.();
  }, [triggerReveal]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced) {
      triggerComplete();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    // اسپرایت ازپیش‌رندر شده برای موج حرارت و دود گداخته (بدون shadowBlur سنگین)
    const createGlowSprite = (size, stops) => {
      const off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      const octx = off.getContext("2d");
      const mid = size / 2;
      const g = octx.createRadialGradient(mid, mid, 1, mid, mid, mid);
      stops.forEach(([pos, color]) => g.addColorStop(pos, color));
      octx.fillStyle = g;
      octx.fillRect(0, 0, size, size);
      return off;
    };

    const fireCloudSprite = createGlowSprite(128, [
      [0, "rgba(255, 224, 145, 0.88)"],
      [0.26, "rgba(255, 108, 22, 0.56)"],
      [0.58, "rgba(185, 26, 6, 0.2)"],
      [1, "rgba(0, 0, 0, 0)"],
    ]);

    const hotCoreSprite = createGlowSprite(96, [
      [0, "rgba(255, 252, 235, 1)"],
      [0.28, "rgba(255, 180, 68, 0.72)"],
      [0.65, "rgba(255, 72, 12, 0.18)"],
      [1, "rgba(0, 0, 0, 0)"],
    ]);

    // مختصات دقیق خط برش (دقیقاً هم‌خط با clip-path و عبوری از مرکز ۵۰٪،۵۰٪)
    const getSlashPoint = (t) => ({
      x: t * width,
      y: height * (0.72 - 0.44 * t),
    });

    const isMobile = width < 1024;
    const sparks = [];
    const firePuffs = [];

    const spawnSlashParticles = (tStart, tEnd, countMultiplier = 1) => {
      const dx = width;
      const dy = -0.44 * height;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      const nx = dy / len; // عمود به سمت بالا-چپ
      const ny = -dx / len;

      const sparkCount = Math.max(
        2,
        Math.round((isMobile ? 5 : 9) * countMultiplier)
      );
      for (let i = 0; i < sparkCount; i++) {
        const t = tStart + Math.random() * (tEnd - tStart);
        const pt = getSlashPoint(t);
        const side = Math.random() < 0.5 ? 1 : -1;
        const speedForward = 2.5 + Math.random() * 7.5;
        const speedNormal = (1.5 + Math.random() * 5.2) * side;

        sparks.push({
          x: pt.x + (Math.random() - 0.5) * 8,
          y: pt.y + (Math.random() - 0.5) * 8,
          vx: tx * speedForward + nx * speedNormal,
          vy: ty * speedForward + ny * speedNormal - 0.7,
          life: 0,
          maxLife: 24 + Math.random() * 34,
          size: 1.0 + Math.random() * 1.8,
          tail: 2.2 + Math.random() * 3.5,
          isGold: Math.random() < 0.45,
        });
      }

      const puffCount = Math.max(
        1,
        Math.round((isMobile ? 2 : 3) * countMultiplier)
      );
      for (let i = 0; i < puffCount; i++) {
        const t = tStart + Math.random() * (tEnd - tStart);
        const pt = getSlashPoint(t);
        const side = Math.random() < 0.5 ? 1 : -1;
        firePuffs.push({
          x: pt.x + (Math.random() - 0.5) * 18,
          y: pt.y + (Math.random() - 0.5) * 18,
          vx: nx * side * (0.6 + Math.random() * 2.2) + tx * 0.8,
          vy:
            ny * side * (0.6 + Math.random() * 2.2) -
            (0.6 + Math.random() * 1.2),
          size: (isMobile ? 70 : 110) + Math.random() * (isMobile ? 95 : 150),
          grow: 1.4 + Math.random() * 2.2,
          life: 0,
          maxLife: 32 + Math.random() * 28,
          alpha: 0.32 + Math.random() * 0.34,
        });
      }
    };

    const spawnSplitInferno = () => {
      const steps = isMobile ? 16 : 26;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        spawnSlashParticles(t, Math.min(1, t + 0.04), 0.75);
      }
    };

    // تایم‌لاین کل انیمیشن (میلی‌ثانیه)
    const T_SLASH_START = 230;
    const T_SLASH_END = 510;
    const T_REVEAL_TRIGGER = 620;
    const T_SPLIT_START = 670;
    const T_SPLIT_END = 1360;
    const T_DONE = 1650;

    const easeOutQuart = (x) => 1 - Math.pow(1 - x, 4);
    const easeOutExpo = (x) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));

    let startTime = null;
    let lastTime = null;
    let prevSlashProgress = 0;
    let splitBurstSpawned = false;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        triggerComplete();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("keydown", handleKeyDown);

    const render = (now) => {
      if (finishedRef.current) return;
      if (startTime === null) {
        startTime = now;
        lastTime = now;
      }

      const elapsed = now - startTime;
      const dt = Math.min((now - lastTime) / 16.667, 2.2);
      lastTime = now;

      if (elapsed >= T_REVEAL_TRIGGER) {
        triggerReveal();
      }

      if (elapsed >= T_DONE) {
        triggerComplete();
        return;
      }

      rafRef.current = requestAnimationFrame(render);

      ctx.clearRect(0, 0, width, height);

      // ۱. فاز انتظار کوتاه و جرقه اولیه در مبدا (۰ تا ۲۳۰ms)
      if (elapsed < T_SLASH_START) {
        const p = elapsed / T_SLASH_START;
        const origin = getSlashPoint(0.02);
        const glowSize = 40 + p * 85;
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.sin(p * Math.PI * 0.85) * 0.9;
        ctx.drawImage(
          hotCoreSprite,
          origin.x - glowSize / 2,
          origin.y - glowSize / 2,
          glowSize,
          glowSize
        );
        ctx.globalAlpha = 1;
        return;
      }

      // ۲. محاسبه پیشروی خط برش کاتانا
      const slashRaw = Math.min(
        1,
        Math.max(0, (elapsed - T_SLASH_START) / (T_SLASH_END - T_SLASH_START))
      );
      const slashProgress = easeOutQuart(slashRaw);

      if (slashProgress > prevSlashProgress) {
        spawnSlashParticles(prevSlashProgress, slashProgress, 1.05);
        prevSlashProgress = slashProgress;
      }

      // ۳. فاز شکافته شدن دو نیمه تاریکی و کانجی
      if (elapsed >= T_SPLIT_START) {
        if (!splitBurstSpawned) {
          splitBurstSpawned = true;
          spawnSplitInferno();
          if (backdropRef.current) {
            backdropRef.current.style.opacity = "0";
          }
        }

        const splitRaw = Math.min(
          1,
          (elapsed - T_SPLIT_START) / (T_SPLIT_END - T_SPLIT_START)
        );
        const splitEase = easeOutExpo(splitRaw);

        const dx = width;
        const dy = -0.44 * height;
        const len = Math.hypot(dx, dy) || 1;
        const nx = dy / len;
        const ny = -dx / len;

        const maxShift = Math.hypot(width, height) * 0.56;
        const shift = splitEase * maxShift;
        const curtainOpacity = Math.max(0, 1 - Math.pow(splitRaw, 1.35));

        if (curtainTopRef.current) {
          curtainTopRef.current.style.transform = `translate3d(${(
            nx * shift
          ).toFixed(1)}px, ${(ny * shift).toFixed(1)}px, 0)`;
          curtainTopRef.current.style.opacity = curtainOpacity.toFixed(3);
        }
        if (curtainBottomRef.current) {
          curtainBottomRef.current.style.transform = `translate3d(${(
            -nx * shift
          ).toFixed(1)}px, ${(-ny * shift).toFixed(1)}px, 0)`;
          curtainBottomRef.current.style.opacity = curtainOpacity.toFixed(3);
        }
      }

      // ۴. رسم موج دود گداخته و آتش روی Canvas
      ctx.globalCompositeOperation = "lighter";
      for (let i = firePuffs.length - 1; i >= 0; i--) {
        const pf = firePuffs[i];
        pf.life += dt;
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.vx *= Math.pow(0.965, dt);
        pf.vy = pf.vy * Math.pow(0.965, dt) - 0.045 * dt;
        pf.size += pf.grow * dt;

        const ratio = pf.life / pf.maxLife;
        if (ratio >= 1) {
          firePuffs.splice(i, 1);
          continue;
        }

        const a = pf.alpha * Math.sin(ratio * Math.PI) * (1 - ratio * 0.35);
        ctx.globalAlpha = Math.max(0, a);
        ctx.drawImage(
          fireCloudSprite,
          pf.x - pf.size / 2,
          pf.y - pf.size / 2,
          pf.size,
          pf.size
        );
      }

      // ۵. رسم خود خط برش درخشان هینوکامی کاگورا
      const bladeFade =
        elapsed < T_SPLIT_START
          ? 1
          : Math.max(0, 1 - (elapsed - T_SPLIT_START) / 290);

      if (bladeFade > 0.01) {
        const pStart = getSlashPoint(-0.04);
        const pHead = getSlashPoint(-0.04 + slashProgress * 1.08);
        const inHitStop = elapsed >= T_SLASH_END && elapsed < T_SPLIT_START;
        const pulse = inHitStop
          ? 1.15 + Math.sin(elapsed * 0.06) * 0.16
          : 1;

        ctx.lineCap = "round";

        // لایه بیرونی: هاله زرشکی-نارنجی داغ
        ctx.globalAlpha = bladeFade * 0.52;
        ctx.strokeStyle = "rgba(235, 52, 10, 1)";
        ctx.lineWidth = (isMobile ? 26 : 40) * pulse * bladeFade;
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pHead.x, pHead.y);
        ctx.stroke();

        // لایه میانی: شعله نارنجی-طلایی
        ctx.globalAlpha = bladeFade * 0.85;
        ctx.strokeStyle = "rgba(255, 138, 36, 1)";
        ctx.lineWidth = (isMobile ? 9 : 14) * pulse * bladeFade;
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pHead.x, pHead.y);
        ctx.stroke();

        // هسته تیغه: سفید-طلاییِ برّنده
        ctx.globalAlpha = bladeFade;
        ctx.strokeStyle = "rgba(255, 250, 232, 1)";
        ctx.lineWidth = (isMobile ? 2.4 : 3.6) * pulse * bladeFade;
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pHead.x, pHead.y);
        ctx.stroke();

        // درخشش نوک تیغه هنگام حرکت سریع
        if (slashRaw < 1) {
          const tipSize = isMobile ? 115 : 165;
          ctx.globalAlpha = 0.95;
          ctx.drawImage(
            hotCoreSprite,
            pHead.x - tipSize / 2,
            pHead.y - tipSize / 2,
            tipSize,
            tipSize
          );
        }
      }

      // ۶. فلش گرمای کنترل‌شده دقیقاً در لحظه شکافتن صفحه
      if (elapsed >= T_SPLIT_START - 45 && elapsed < T_SPLIT_START + 220) {
        const fp = (elapsed - (T_SPLIT_START - 45)) / 265;
        const flashAlpha = Math.sin(fp * Math.PI) * 0.24;
        ctx.globalAlpha = Math.max(0, flashAlpha);
        ctx.fillStyle = "rgba(255, 130, 42, 1)";
        ctx.fillRect(0, 0, width, height);
      }

      // ۷. رسم جرقه‌های تیز و پرتابی
      ctx.lineCap = "round";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.pow(0.955, dt);
        s.vy = s.vy * Math.pow(0.955, dt) - 0.03 * dt;

        const ratio = s.life / s.maxLife;
        if (ratio >= 1) {
          sparks.splice(i, 1);
          continue;
        }

        const alpha = (1 - ratio) * 0.95;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = s.size * (1 - ratio * 0.4);
        ctx.strokeStyle = s.isGold
          ? "rgba(255, 232, 165, 1)"
          : "rgba(255, 104, 24, 1)";

        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * s.tail, s.y - s.vy * s.tail);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [triggerReveal, triggerComplete]);

  return (
    <div
      onClick={triggerComplete}
      className="fixed inset-0 z-50 overflow-hidden cursor-pointer select-none"
      aria-hidden="true"
    >
      {/* پس‌زمینه پشت پرده‌ها برای جلوگیری از درز نیم‌پیکسلی قبل از لحظه برش */}
      <div ref={backdropRef} className="absolute inset-0 bg-[#060302]" />

      {/* نیمه بالا-چپ تاریکی */}
      <div
        ref={curtainTopRef}
        className="absolute inset-0 bg-[#060302] will-change-transform"
        style={{
          clipPath: "polygon(0% 0%, 100% 0%, 100% 28%, 0% 72%)",
        }}
      >
        <CenterEmblem />
      </div>

      {/* نیمه پایین-راست تاریکی */}
      <div
        ref={curtainBottomRef}
        className="absolute inset-0 bg-[#060302] will-change-transform"
        style={{
          clipPath: "polygon(0% 72%, 100% 28%, 100% 100%, 0% 100%)",
        }}
      >
        <CenterEmblem />
      </div>

      {/* بوم آتش، خط برش و انفجار جرقه‌ها روی پرده‌ها */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
    </div>
  );
}