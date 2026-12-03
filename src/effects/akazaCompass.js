// موتور اختصاصی آکازا: قطب‌نمای برف‌دانه‌ای (Compass Needle) + موج‌های ضربه‌ای Air Type
export function createAkazaCompassEngine(initialIsMobile) {
  const MAX_SHOCKWAVES = initialIsMobile ? 5 : 9;
  const PILLAR_COUNT = initialIsMobile ? 8 : 14;

  const shockwaves = [];
  const pillars = Array.from({ length: PILLAR_COUNT }, (_, i) => ({
    angle: (i / PILLAR_COUNT) * Math.PI * 2 + Math.random() * 0.25,
    radiusRatio: 0.42 + Math.random() * 0.52,
    height: (initialIsMobile ? 95 : 155) + Math.random() * 110,
    width: (initialIsMobile ? 2.2 : 3.2) + Math.random() * 2.5,
    phase: Math.random() * Math.PI * 2,
    speed: 0.045 + Math.random() * 0.04,
  }));

  let deployProgress = 0;
  let fadeAlpha = 0;
  let rotation = 0;
  let outerRotation = 0;
  let radarPhase = 0;
  let shockCooldown = 28;

  // کش مختصات صحنه کاراکتر (.scene-3d) برای هم‌ترازی دقیق در موبایل بدون فشار روی layout
  let cachedStageTop = 0;
  let cachedStageBottom = 0;
  let lastMeasuredW = 0;
  let lastMeasuredH = 0;
  let measureTick = 0;

  const getStageBounds = (width, height, force = false) => {
    const mobileView = width < 1024;
    if (!mobileView) {
      return {
        mobileView: false,
        stageTop: 0,
        stageBottom: height,
        stageHeight: height,
      };
    }

    if (
      force ||
      width !== lastMeasuredW ||
      height !== lastMeasuredH ||
      measureTick <= 0 ||
      cachedStageBottom <= 0
    ) {
      lastMeasuredW = width;
      lastMeasuredH = height;
      measureTick = 20;

      const stageEl = document.querySelector(".scene-3d");
      if (stageEl) {
        const rect = stageEl.getBoundingClientRect();
        if (rect.height > 80) {
          cachedStageTop = rect.top;
          cachedStageBottom = rect.bottom;
        } else {
          cachedStageTop = 0;
          cachedStageBottom = height * 0.58;
        }
      } else {
        cachedStageTop = 0;
        cachedStageBottom = height * 0.58;
      }
    } else {
      measureTick -= 1;
    }

    const stageHeight = Math.max(120, cachedStageBottom - cachedStageTop);
    return {
      mobileView: true,
      stageTop: cachedStageTop,
      stageBottom: cachedStageBottom,
      stageHeight,
    };
  };

  const drawSnowflakeGeometry = (ctx, radius, detail = true) => {
    const spokes = 12;

    // ۶ شاخه اصلی کریستالی با دندانه‌های برف‌دانه + ۶ سوزن فرعی
    for (let i = 0; i < spokes; i++) {
      const a = (i * Math.PI * 2) / spokes;
      const isPrimary = i % 2 === 0;
      const len = isPrimary ? radius : radius * 0.72;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const innerStart = radius * 0.22;

      ctx.moveTo(cos * innerStart, sin * innerStart);
      ctx.lineTo(cos * len, sin * len);

      if (detail && isPrimary) {
        // جفت پره‌های زاویه‌دار برف‌دانه روی دو ارتفاع مختلف
        const barbPositions = [0.56, 0.78];
        for (let b = 0; b < barbPositions.length; b++) {
          const bp = barbPositions[b];
          const bx = cos * (radius * bp);
          const by = sin * (radius * bp);
          const barbLen = radius * (b === 0 ? 0.19 : 0.13);

          const leftA = a - 0.58;
          const rightA = a + 0.58;
          ctx.moveTo(bx, by);
          ctx.lineTo(
            bx + Math.cos(leftA) * barbLen,
            by + Math.sin(leftA) * barbLen
          );
          ctx.moveTo(bx, by);
          ctx.lineTo(
            bx + Math.cos(rightA) * barbLen,
            by + Math.sin(rightA) * barbLen
          );
        }

        // لوزی نوک شاخه اصلی
        const tipX = cos * len;
        const tipY = sin * len;
        const tipSize = radius * 0.055;
        const nx = -sin * tipSize;
        const ny = cos * tipSize;
        ctx.moveTo(tipX + cos * tipSize * 1.4, tipY + sin * tipSize * 1.4);
        ctx.lineTo(tipX + nx, tipY + ny);
        ctx.lineTo(tipX - cos * tipSize * 1.1, tipY - sin * tipSize * 1.1);
        ctx.lineTo(tipX - nx, tipY - ny);
        ctx.closePath();
      }
    }

    // هسته‌ی شش‌ضلعی میانی
    const hexR = radius * 0.34;
    for (let i = 0; i <= 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * hexR;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
  };

  const spawnAirType = (x, y, scale = 1, pushBurstParticle, isHero = false) => {
    const mobileView = window.innerWidth < 1024;
    if (shockwaves.length >= MAX_SHOCKWAVES) {
      shockwaves.shift();
    }

    const streakCount = isHero ? (mobileView ? 8 : 12) : mobileView ? 5 : 8;
    const streaks = Array.from({ length: streakCount }, (_, idx) => {
      const baseAngle =
        (idx / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      return {
        angle: baseAngle,
        len: (24 + Math.random() * 34) * scale,
        speed: (0.75 + Math.random() * 0.45) * scale,
      };
    });

    shockwaves.push({
      x,
      y,
      radius: 10 * scale,
      maxRadius:
        ((isHero ? (mobileView ? 98 : 175) : mobileView ? 58 : 108) +
          Math.random() * 28) *
        scale,
      life: 0,
      maxLife: (isHero ? 34 : 24) + Math.random() * 10,
      angle: Math.random() * Math.PI,
      hasCrimsonEcho: isHero || Math.random() < 0.35,
      streaks,
    });

    if (pushBurstParticle) {
      const shardCount = isHero ? (mobileView ? 10 : 16) : mobileView ? 5 : 9;
      for (let i = 0; i < shardCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (2.4 + Math.random() * 4.8) * scale;
        pushBurstParticle({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          isSecondary: i % 2 === 0,
          life: 0,
          maxLife: 20 + Math.random() * 18,
          size:
            i % 2 === 0
              ? 4.4 + Math.random() * 3.8
              : 1.2 + Math.random() * 1.1,
        });
      }
    }
  };

  const onEnter = (width, height, pushBurstParticle) => {
    deployProgress = 0.04;
    radarPhase = 0;
    shockCooldown = 36;
    const { mobileView, stageTop, stageHeight } = getStageBounds(
      width,
      height,
      true
    );
    const cx = width * (mobileView ? 0.5 : 0.41);
    const cy = mobileView
      ? stageTop + stageHeight * 0.84
      : height * 0.76;
    spawnAirType(cx, cy, mobileView ? 1.1 : 1.28, pushBurstParticle, true);
  };

  const updateAndRender = (
    ctx,
    {
      width,
      height,
      dt,
      isCompassMode,
      prefersReduced,
      windCurrentX,
      pushBurstParticle,
    }
  ) => {
    if (isCompassMode) {
      fadeAlpha = Math.min(1, fadeAlpha + 0.055 * dt);
      deployProgress = Math.min(1, deployProgress + 0.038 * dt);
    } else {
      fadeAlpha = Math.max(0, fadeAlpha - 0.06 * dt);
      if (fadeAlpha <= 0.005) {
        deployProgress = 0;
      }
    }

    // اگر افکت کاملاً محو شده و موج فعالی نمانده، هزینه‌ی CPU صفر می‌ماند
    if (fadeAlpha <= 0.005 && shockwaves.length === 0) return;

    rotation += (prefersReduced ? 0.0012 : 0.0048) * dt;
    outerRotation -= (prefersReduced ? 0.0008 : 0.0032) * dt;
    radarPhase = (radarPhase + (prefersReduced ? 0.004 : 0.014) * dt) % 1;

    const { mobileView, stageTop, stageBottom, stageHeight } = getStageBounds(
      width,
      height
    );
    const span = Math.min(width, height);
    const cx = width * (mobileView ? 0.5 : 0.41) + windCurrentX * 7;
    const cy = mobileView
      ? stageTop + stageHeight * 0.84
      : height * 0.78;
    const easeDeploy = 1 - Math.pow(1 - deployProgress, 3);
    const baseRadius = mobileView
      ? Math.min(width * 0.52, stageHeight * 0.46)
      : span * 0.39;
    const compassRadius = baseRadius * (0.28 + 0.72 * easeDeploy);
    const aspectY = mobileView ? 0.31 : 0.27;

    ctx.save();

    // در موبایل محدوده‌ی رسم قطب‌نما به صحنه‌ی بالای کارت StatsPanel برش می‌خورد
    if (mobileView) {
      ctx.beginPath();
      ctx.rect(0, 0, width, stageBottom);
      ctx.clip();
    }

    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // ۱) قطب‌نمای برف‌دانه‌ای کف صحنه
    if (fadeAlpha > 0.005 && compassRadius > 10) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, aspectY);

      // هاله‌ی کف قطب‌نما
      const floorGlow = ctx.createRadialGradient(
        0,
        0,
        compassRadius * 0.08,
        0,
        0,
        compassRadius * 1.15
      );
      floorGlow.addColorStop(0, `rgba(0, 229, 255, ${0.34 * fadeAlpha})`);
      floorGlow.addColorStop(0.55, `rgba(0, 102, 255, ${0.15 * fadeAlpha})`);
      floorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = floorGlow;
      ctx.beginPath();
      ctx.arc(0, 0, compassRadius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // حلقه‌ی بیرونی چرخانِ معکوس
      ctx.save();
      ctx.rotate(outerRotation);
      ctx.setLineDash([compassRadius * 0.14, compassRadius * 0.06]);
      ctx.globalAlpha = fadeAlpha * 0.52;
      ctx.strokeStyle = "rgba(0, 196, 255, 1)";
      ctx.lineWidth = mobileView ? 3 : 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, compassRadius * 1.03, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.globalAlpha = fadeAlpha * 0.76;
      ctx.strokeStyle = "rgba(186, 248, 255, 1)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, compassRadius * 0.94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // هندسه‌ی اصلی برف‌دانه‌ی ۱۲-پر (سه‌پاس برای درخشش نئونی بدون shadowBlur)
      ctx.save();
      ctx.rotate(rotation);

      ctx.beginPath();
      drawSnowflakeGeometry(ctx, compassRadius * 0.92, true);

      ctx.globalAlpha = fadeAlpha * 0.3;
      ctx.strokeStyle = "rgba(0, 136, 255, 1)";
      ctx.lineWidth = mobileView ? 8 : 11;
      ctx.stroke();

      ctx.globalAlpha = fadeAlpha * 0.68;
      ctx.strokeStyle = "rgba(0, 229, 255, 1)";
      ctx.lineWidth = mobileView ? 3 : 4;
      ctx.stroke();

      ctx.globalAlpha = fadeAlpha * 0.95;
      ctx.strokeStyle = "rgba(226, 254, 255, 1)";
      ctx.lineWidth = mobileView ? 1.2 : 1.6;
      ctx.stroke();

      // حلقه‌ی هسته مرکزی
      ctx.globalAlpha = fadeAlpha * 0.85;
      ctx.strokeStyle = "rgba(196, 250, 255, 1)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, compassRadius * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // پالس راداری تشخیص روحیه نبرد (از مرکز به لبه)
      const pulseR = compassRadius * (0.2 + radarPhase * 0.85);
      const pulseAlpha = Math.sin(radarPhase * Math.PI) * fadeAlpha;
      ctx.globalAlpha = pulseAlpha * 0.45;
      ctx.strokeStyle = "rgba(0, 229, 255, 1)";
      ctx.lineWidth = 4.5 * (1 - radarPhase * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();

      // ۲) پرتوهای عمودی هاله‌ی آبی صعودی از روی قطب‌نما
      const pillarScale = mobileView ? Math.min(1, stageHeight / 460) : 1;
      for (let i = 0; i < pillars.length; i++) {
        const pl = pillars[i];
        pl.phase += pl.speed * dt;
        const worldAngle = pl.angle + rotation * 0.6;
        const px = cx + Math.cos(worldAngle) * compassRadius * pl.radiusRatio;
        const py =
          cy + Math.sin(worldAngle) * compassRadius * pl.radiusRatio * aspectY;
        const flicker = 0.45 + 0.55 * Math.sin(pl.phase);
        const h =
          pl.height * pillarScale * (0.75 + 0.35 * flicker) * easeDeploy;

        const grad = ctx.createLinearGradient(px, py, px, py - h);
        grad.addColorStop(0, `rgba(0, 229, 255, ${0.42 * fadeAlpha * flicker})`);
        grad.addColorStop(
          0.55,
          `rgba(0, 140, 255, ${0.18 * fadeAlpha * flicker})`
        );
        grad.addColorStop(1, "rgba(0, 140, 255, 0)");

        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = pl.width;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + windCurrentX * 5, py - h);
        ctx.stroke();
      }
    }

    // ۳) تولید خودکار موج‌های ضربه‌ای Air Type (در محدوده‌ی دید صحنه‌ی کاراکتر)
    if (isCompassMode && !prefersReduced) {
      shockCooldown -= dt;
      if (shockCooldown <= 0) {
        const stageMaxX = mobileView ? 0.78 : 0.58;
        const sx = width * (0.11 + Math.random() * stageMaxX);
        const sy = mobileView
          ? stageTop + stageHeight * (0.2 + Math.random() * 0.58)
          : height * (0.18 + Math.random() * 0.52);
        spawnAirType(
          sx,
          sy,
          (mobileView ? 0.72 : 0.78) + Math.random() * 0.32,
          pushBurstParticle,
          false
        );
        shockCooldown = (mobileView ? 54 : 38) + Math.random() * 34;
      }
    }

    // ۴) رندر موج‌های ضربه‌ای Air Type
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life += dt;
      const ratio = sw.life / sw.maxLife;
      if (ratio >= 1) {
        shockwaves.splice(i, 1);
        continue;
      }

      const ease = 1 - Math.pow(1 - ratio, 3);
      const curR = sw.radius + (sw.maxRadius - sw.radius) * ease;
      const alpha = (1 - ratio) * 0.92;

      // حلقه بیرونی فیروزه‌ای نئونی
      ctx.globalAlpha = alpha * 0.34;
      ctx.strokeStyle = "rgba(0, 174, 255, 1)";
      ctx.lineWidth = (1 - ratio) * 9 + 1.4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
      ctx.stroke();

      // حلقه تیز سفید-آبی موج فشار هوا
      ctx.globalAlpha = alpha * 0.96;
      ctx.strokeStyle = "rgba(225, 253, 255, 1)";
      ctx.lineWidth = (1 - ratio) * 2.4 + 0.6;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, curR, 0, Math.PI * 2);
      ctx.stroke();

      // پژواک ظریف زرشکی (هماهنگ با شعله‌های قرمز اطراف تصویر آکازا)
      if (sw.hasCrimsonEcho && curR > 16) {
        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = "rgba(255, 52, 68, 1)";
        ctx.lineWidth = (1 - ratio) * 2.6 + 0.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, curR * 0.74, 0, Math.PI * 2);
        ctx.stroke();
      }

      // مهر برف‌دانه‌ی لحظه‌ای در نقطه‌ی ضربه
      if (ratio < 0.55) {
        const sealAlpha = (1 - ratio / 0.55) * 0.75;
        ctx.save();
        ctx.translate(sw.x, sw.y);
        ctx.rotate(sw.angle + ratio * 0.4);
        ctx.globalAlpha = sealAlpha;
        ctx.strokeStyle = "rgba(186, 250, 255, 1)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        drawSnowflakeGeometry(ctx, curR * 0.42, false);
        ctx.stroke();
        ctx.restore();
      }

      // ترکش‌های خطی فشار هوا به سمت بیرون
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = "rgba(180, 248, 255, 1)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let s = 0; s < sw.streaks.length; s++) {
        const st = sw.streaks[s];
        const dist = curR * (0.72 + 0.45 * st.speed);
        const tailLen = st.len * (1 - ratio * 0.65);
        const cos = Math.cos(st.angle);
        const sin = Math.sin(st.angle);
        ctx.moveTo(sw.x + cos * dist, sw.y + sin * dist);
        ctx.lineTo(
          sw.x + cos * (dist - tailLen),
          sw.y + sin * (dist - tailLen)
        );
      }
      ctx.stroke();
    }

    ctx.restore();
  };

  return {
    onEnter,
    spawnAirType,
    updateAndRender,
  };
}