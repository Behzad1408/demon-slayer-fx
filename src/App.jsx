import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { charactersData } from "./data/characters";
import FireCanvas from "./components/FireCanvas";
import CharacterStage from "./components/CharacterStage";
import StatsPanel from "./components/StatsPanel";
import IntroFireReveal from "./components/IntroFireReveal";
import ActTransition from "./components/ActTransition";

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [transitionDir, setTransitionDir] = useState(0);
  const [exiting, setExiting] = useState(null);
  const [actTransition, setActTransition] = useState(null);
  const [actRevealHold, setActRevealHold] = useState(false);
  const [revealStarted, setRevealStarted] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [introMounted, setIntroMounted] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [showHUD, setShowHUD] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState(null);

  const containerRef = useRef(null);
  const scrollLockRef = useRef(false);
  const touchStartYRef = useRef(null);

  const { act1FirstIndex, act2FirstIndex, hasAct2 } = useMemo(() => {
    const firstAct1 = charactersData.findIndex((c) => (c.act ?? 1) === 1);
    const firstAct2 = charactersData.findIndex((c) => (c.act ?? 1) === 2);
    return {
      act1FirstIndex: firstAct1 >= 0 ? firstAct1 : 0,
      act2FirstIndex: firstAct2,
      hasAct2: firstAct2 !== -1,
    };
  }, []);

  // حافظه‌ی آخرین کاراکتر مشاهده‌شده در هر پرده برای بازگشت روان بین پرده‌ها
  const lastIndexByActRef = useRef({
    1: act1FirstIndex,
    2: act2FirstIndex,
  });

  const currentCharacter = charactersData[activeIndex];
  const currentAct = currentCharacter.act ?? 1;
  const prevCharacter = activeIndex > 0 ? charactersData[activeIndex - 1] : null;
  const nextCharacter =
    activeIndex < charactersData.length - 1
      ? charactersData[activeIndex + 1]
      : null;
  const isNextActBoundary =
    nextCharacter !== null && (nextCharacter.act ?? 1) !== currentAct;
  const isPrevActBoundary =
    prevCharacter !== null && (prevCharacter.act ?? 1) !== currentAct;

  useEffect(() => {
    lastIndexByActRef.current[currentAct] = activeIndex;
  }, [activeIndex, currentAct]);

  // صحنه فقط وقتی فعال است که هم اینترو رد شده باشد و هم پشت درهای بسته نباشد
  const stageRevealActive = revealStarted && !actRevealHold;

  // حداکثر ۳ کاراکتر بعدی از همان پرده برای دالان عمق (شیاطین پرده دوم لو نمی‌روند)
  const upcomingCharacters = charactersData
    .slice(activeIndex + 1)
    .filter((c) => (c.act ?? 1) === currentAct)
    .slice(0, 3);

  // جابه‌جایی ایستگاهی بین کاراکترها (محور Z در یک پرده / درهای قلعه‌ی بی‌نهایت در مرز پرده‌ها)
  const navigateToIndex = useCallback(
    (targetIndex) => {
      if (
        scrollLockRef.current ||
        targetIndex < 0 ||
        targetIndex >= charactersData.length ||
        targetIndex === activeIndex
      ) {
        return;
      }

      const direction = targetIndex > activeIndex ? 1 : -1;
      const fromAct = charactersData[activeIndex].act ?? 1;
      const toAct = charactersData[targetIndex].act ?? 1;

      scrollLockRef.current = true;
      setActiveHotspotId(null);
      setShowHUD(false);

      // عبور از مرز پرده اول و پرده دوم: اجرای پرده انتقال سینمایی ACT II / ACT I
      if (fromAct !== toAct) {
        setExiting(null);
        setActRevealHold(true);
        setActTransition({
          key: `act-${toAct}-${Date.now()}`,
          toAct,
          targetIndex,
          direction,
        });
        return;
      }

      // جابه‌جایی عادی داخل همان پرده روی محور Z
      setExiting({
        character: charactersData[activeIndex],
        direction,
        key: `${charactersData[activeIndex].id}-${Date.now()}`,
      });
      setTransitionDir(direction);
      setActiveIndex(targetIndex);

      window.setTimeout(() => {
        scrollLockRef.current = false;
      }, 780);
    },
    [activeIndex]
  );

  // سوییچ مستقیم بین پرده اول (سپاه شیطان‌کش) و پرده دوم (شیاطین) با درهای قلعه‌ی بی‌نهایت
  const handleSwitchAct = useCallback(
    (targetAct) => {
      if (scrollLockRef.current || targetAct === currentAct) return;
      if (targetAct === 2 && !hasAct2) return;

      const remembered = lastIndexByActRef.current[targetAct];
      const fallback = targetAct === 2 ? act2FirstIndex : act1FirstIndex;
      const isValidRemembered =
        typeof remembered === "number" &&
        remembered >= 0 &&
        remembered < charactersData.length &&
        (charactersData[remembered].act ?? 1) === targetAct;

      const targetIndex = isValidRemembered ? remembered : fallback;
      if (targetIndex >= 0) {
        navigateToIndex(targetIndex);
      }
    },
    [currentAct, hasAct2, act1FirstIndex, act2FirstIndex, navigateToIndex]
  );

  // تعویض بی‌سروصدای کاراکتر درست وقتی درهای قلعه‌ی بی‌نهایت کاملاً بسته شده‌اند
  const handleActMidpoint = useCallback((targetIndex) => {
    if (typeof targetIndex === "number") {
      setTransitionDir(0);
      setActiveIndex(targetIndex);
    }
  }, []);

  // هم‌زمان با باز شدن درها، انیمیشن ورود کاراکتر جدید آغاز می‌شود
  const handleActDoorsOpen = useCallback(() => {
    setActRevealHold(false);
  }, []);

  // پایان کامل انیمیشن پرده و آزاد شدن قفل اسکرول
  const handleActComplete = useCallback(() => {
    setActTransition(null);
    scrollLockRef.current = false;
  }, []);

  // ظاهر شدن پنل و پین‌ها پس از ورود کاراکتر فعال
  useEffect(() => {
    if (!stageRevealActive) return;
    const delay = transitionDir === 0 ? 420 : 320;
    const timer = setTimeout(() => {
      setShowHUD(true);
    }, delay);
    return () => clearTimeout(timer);
  }, [activeIndex, stageRevealActive, transitionDir]);

  // اسکرول ایستگاهی با چرخ ماوس و تاچ‌پد
  useEffect(() => {
    if (!revealStarted) return;

    const handleWheel = (e) => {
      if (scrollLockRef.current) return;
      if (Math.abs(e.deltaY) < 24) return;

      if (e.deltaY > 0) {
        navigateToIndex(activeIndex + 1);
      } else {
        navigateToIndex(activeIndex - 1);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    return () => window.removeEventListener("wheel", handleWheel);
  }, [activeIndex, revealStarted, navigateToIndex]);

  // کنترل کیبورد: Esc برای بستن Inspect، کلیدهای جهت‌نما برای حرکت و Shift+A برای تست پرده در Dev
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setActiveHotspotId(null);
        return;
      }
      if (!revealStarted) return;

      // میان‌بر تست سریع پرده ACT II در محیط توسعه (در بیلد نهایی حذف می‌شود)
      if (
        import.meta.env.DEV &&
        e.shiftKey &&
        (e.key === "A" || e.key === "a") &&
        !scrollLockRef.current
      ) {
        scrollLockRef.current = true;
        setActiveHotspotId(null);
        setShowHUD(false);
        setActRevealHold(true);
        setActTransition({
          key: `dev-preview-${Date.now()}`,
          toAct: 2,
          targetIndex: null,
          direction: 1,
        });
        return;
      }

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        navigateToIndex(activeIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        navigateToIndex(activeIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, revealStarted, navigateToIndex]);

  // زوم سینمایی خیلی نرم هنگام Inspect روی یک آیتم
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = containerRef.current;
    if (!root) return;

    const inspectLayer = root.querySelector(".hero-inspect-layer");
    if (!inspectLayer) return;

    gsap.to(inspectLayer, {
      scale: activeHotspotId ? 1.06 : 1,
      duration: 0.75,
      ease: "power3.out",
      overwrite: "auto",
    });

    return () => {
      gsap.killTweensOf(inspectLayer);
    };
  }, [activeHotspotId, activeIndex]);

  // پارالاکس چندلایه روی دستگاه‌های دارای ماوس (کاراکتر + ۳ لایه سایه عمق + کانجی)
  useEffect(() => {
    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (isReduced || !hasFinePointer) return;

    const root = containerRef.current;
    if (!root) return;

    const heroEl = root.querySelector(".parallax-hero");
    const kanjiEl = root.querySelector(".parallax-kanji");
    const fireEl = root.querySelector(".parallax-fire");

    const heroX = heroEl
      ? gsap.quickTo(heroEl, "x", { duration: 0.85, ease: "power3.out" })
      : null;
    const heroY = heroEl
      ? gsap.quickTo(heroEl, "y", { duration: 0.85, ease: "power3.out" })
      : null;

    const kanjiX = kanjiEl
      ? gsap.quickTo(kanjiEl, "x", { duration: 1.1, ease: "power3.out" })
      : null;
    const kanjiY = kanjiEl
      ? gsap.quickTo(kanjiEl, "y", { duration: 1.1, ease: "power3.out" })
      : null;

    const fireX = fireEl
      ? gsap.quickTo(fireEl, "x", { duration: 1.0, ease: "power3.out" })
      : null;

    const silLayers = [
      { el: root.querySelector(".parallax-sil-0"), mx: -14, my: -7, dur: 1.15 },
      {
        el: root.querySelector(".parallax-sil-1"),
        mx: -22,
        my: -11,
        dur: 1.28,
      },
      { el: root.querySelector(".parallax-sil-2"), mx: -30, my: -15, dur: 1.4 },
    ]
      .filter((item) => item.el)
      .map((item) => ({
        el: item.el,
        mx: item.mx,
        my: item.my,
        qx: gsap.quickTo(item.el, "x", {
          duration: item.dur,
          ease: "power3.out",
        }),
        qy: gsap.quickTo(item.el, "y", {
          duration: item.dur,
          ease: "power3.out",
        }),
      }));

    const handleMouseMove = (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;

      heroX?.(nx * 18);
      heroY?.(ny * 10);
      kanjiX?.(nx * -34);
      kanjiY?.(ny * -18);
      fireX?.(nx * 24);
      silLayers.forEach((s) => {
        s.qx(nx * s.mx);
        s.qy(ny * s.my);
      });
    };

    const handleMouseLeave = () => {
      heroX?.(0);
      heroY?.(0);
      kanjiX?.(0);
      kanjiY?.(0);
      fireX?.(0);
      silLayers.forEach((s) => {
        s.qx(0);
        s.qy(0);
      });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      gsap.killTweensOf(
        [heroEl, kanjiEl, fireEl, ...silLayers.map((s) => s.el)].filter(Boolean)
      );
    };
  }, [activeIndex, stageRevealActive]);

  // سوایپ عمودی روی صحنه کاراکتر برای موبایل (بدون تداخل با لمس کارت)
  const handleStageTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleStageTouchEnd = (e) => {
    if (touchStartYRef.current === null || !revealStarted) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const deltaY = touchStartYRef.current - endY;
    touchStartYRef.current = null;

    if (Math.abs(deltaY) < 46) return;
    if (deltaY > 0) {
      navigateToIndex(activeIndex + 1);
    } else {
      navigateToIndex(activeIndex - 1);
    }
  };

  const handleSelectHotspot = (id) => {
    setActiveHotspotId((prev) => (prev === id ? null : id));
  };

  const handleExitComplete = useCallback(() => {
    setExiting(null);
  }, []);

  return (
    <div
      ref={containerRef}
      onClick={() => activeHotspotId && setActiveHotspotId(null)}
      className="relative w-screen h-[100dvh] overflow-hidden flex flex-col lg:block transition-colors duration-1000"
      style={{ backgroundColor: currentCharacter.themeBg }}
    >
      {/* لایه ۰: ورودی سینمایی برش کاتانا */}
      {introMounted && (
        <IntroFireReveal
          onRevealStart={() => setRevealStarted(true)}
          onComplete={() => setIntroMounted(false)}
        />
      )}

      {/* پرده انتقال سینمایی بین پرده اول (سپاه) و پرده دوم (شیاطین) */}
      <ActTransition
        transition={actTransition}
        onMidpoint={handleActMidpoint}
        onDoorsOpen={handleActDoorsOpen}
        onComplete={handleActComplete}
      />

      {/* لایه ۱: هاله نور محیطی کف صفحه (تغییر رنگ پویا متناسب با هر کاراکتر) */}
      <div className="parallax-fire fixed inset-0 pointer-events-none z-0">
        <div
          className="absolute -bottom-[18vh] left-1/2 -translate-x-1/2 w-[130vw] lg:w-[95vw] h-[56vh] transition-all duration-1000"
          style={{
            background: `radial-gradient(ellipse closest-side at 46% 68%, ${currentCharacter.glow.primary} 0%, ${currentCharacter.glow.secondary} 45%, rgba(0, 0, 0, 0) 100%)`,
          }}
          aria-hidden="true"
        />
      </div>

      {/* لایه ۲: موتور ذرات پویا روی Canvas 2D */}
      <FireCanvas atmosphere={currentCharacter.atmosphere} />

      {/* لایه ۳: صحنه سه‌بعدی کاراکتر + دالان ۳ نفره سایه‌های ابهام */}
      <main
        onTouchStart={handleStageTouchStart}
        onTouchEnd={handleStageTouchEnd}
        className="scene-3d relative z-20 flex-1 min-h-0 w-full lg:fixed lg:inset-0"
      >
        <div className="camera-3d w-full h-full">
          <CharacterStage
            character={currentCharacter}
            upcomingCharacters={upcomingCharacters}
            exiting={exiting}
            transitionDir={transitionDir}
            revealStarted={stageRevealActive}
            pinsVisible={showHUD}
            activeHotspotId={activeHotspotId}
            onSelectHotspot={handleSelectHotspot}
            onExitComplete={handleExitComplete}
          />
        </div>

        {/* هاله نرم روی مرز بین کاراکتر و کارت در موبایل */}
        <div
          className="lg:hidden pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-[120vw] h-32 z-10 transition-all duration-1000"
          style={{
            background: `radial-gradient(ellipse closest-side at 50% 50%, ${currentCharacter.glow.core} 0%, ${currentCharacter.glow.primary} 50%, rgba(0, 0, 0, 0) 100%)`,
          }}
          aria-hidden="true"
        />

        {/* دکمه‌های مینیمال جابه‌جایی روی صحنه برای موبایل */}
        {revealStarted && (
          <div className="lg:hidden absolute bottom-3 left-4 z-30 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigateToIndex(activeIndex - 1);
              }}
              disabled={activeIndex === 0}
              aria-label="Previous character"
              className="w-7 h-7 flex items-center justify-center border border-white/15 bg-black/45 text-white/75 text-xs disabled:opacity-25 transition-opacity"
            >
              ↑
            </button>
            <span className="text-[10px] font-mono tracking-[0.2em] text-white/60">
              {currentCharacter.indexLabel}/
              {String(charactersData.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigateToIndex(activeIndex + 1);
              }}
              disabled={activeIndex === charactersData.length - 1}
              aria-label="Next character"
              className="w-7 h-7 flex items-center justify-center border border-white/15 bg-black/45 text-white/75 text-xs disabled:opacity-25 transition-opacity"
            >
              ↓
            </button>
          </div>
        )}
      </main>

      {/* لایه ۴: هسته درخشان کف صفحه برای دسکتاپ */}
      <div
        className="hidden lg:block fixed -bottom-14 left-[41%] -translate-x-1/2 w-[48vw] h-36 pointer-events-none z-20 transition-all duration-1000"
        style={{
          background: `radial-gradient(ellipse closest-side at 50% 55%, ${currentCharacter.glow.core} 0%, ${currentCharacter.glow.primary} 48%, rgba(0, 0, 0, 0) 100%)`,
        }}
        aria-hidden="true"
      />

      {/* لایه ۵: پنل HUD تایشویی */}
      <StatsPanel
        character={currentCharacter}
        visible={showHUD}
        activeHotspotId={activeHotspotId}
        onSelectHotspot={handleSelectHotspot}
        onClearHotspot={() => setActiveHotspotId(null)}
      />

      {/* هدر مینیمال بالا + سوییچر مستقیم بین پرده اول (سپاه) و پرده دوم (شیاطین) */}
      <header className="fixed top-4 lg:top-6 inset-x-4 lg:inset-x-auto lg:left-10 z-30 flex items-center justify-between lg:justify-start gap-3 lg:gap-5 pointer-events-none">
        <div className="flex items-center gap-2.5 lg:gap-3 text-[10px] lg:text-[11px] uppercase tracking-[0.22em] lg:tracking-[0.24em] text-white/45">
          <span
            className="inline-block w-4 lg:w-6 h-px transition-colors duration-700"
            style={{ backgroundColor: currentCharacter.accentHex }}
          />
          <span>Kimetsu Archive</span>
          {!hasAct2 && (
            <>
              <span className="hidden sm:inline text-white/25">·</span>
              <span className="hidden sm:inline text-white/35">
                {currentCharacter.actLabel}
              </span>
            </>
          )}
        </div>

        {/* دکمه‌های سوییچ مستقیم پرده اول و پرده دوم (دسکتاپ و موبایل) */}
        {revealStarted && hasAct2 && (
          <div
            role="tablist"
            aria-label="Switch between Demon Slayer Corps and Demons"
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto inline-flex items-center bg-[#090608]/80 backdrop-blur-md border border-white/12 p-0.5 shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={currentAct === 1}
              onClick={() => handleSwitchAct(1)}
              className={`relative flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-[9.5px] lg:text-[10px] uppercase tracking-[0.18em] lg:tracking-[0.2em] transition-all duration-300 cursor-pointer ${
                currentAct === 1
                  ? "bg-white/[0.09] text-white font-semibold"
                  : "text-white/45 hover:text-white/85 hover:bg-white/[0.04]"
              }`}
            >
              <span
                className="font-jp text-[10px] lg:text-[11px] leading-none font-bold transition-colors duration-300"
                style={{
                  color:
                    currentAct === 1
                      ? currentCharacter.accentHex
                      : "rgba(255,255,255,0.4)",
                }}
                aria-hidden="true"
              >
                滅
              </span>
              <span className="sm:hidden">I · Corps</span>
              <span className="hidden sm:inline">Act I · Corps</span>
              {currentAct === 1 && (
                <span
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]"
                  style={{ backgroundColor: currentCharacter.accentHex }}
                  aria-hidden="true"
                />
              )}
            </button>

            <span className="w-px h-3.5 bg-white/12 shrink-0" aria-hidden="true" />

            <button
              type="button"
              role="tab"
              aria-selected={currentAct === 2}
              onClick={() => handleSwitchAct(2)}
              className={`relative flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 text-[9.5px] lg:text-[10px] uppercase tracking-[0.18em] lg:tracking-[0.2em] transition-all duration-300 cursor-pointer ${
                currentAct === 2
                  ? "bg-rose-950/35 text-white font-semibold"
                  : "text-white/45 hover:text-rose-200 hover:bg-rose-500/[0.08]"
              }`}
            >
              <span
                className="font-jp text-[10px] lg:text-[11px] leading-none font-bold transition-colors duration-300"
                style={{
                  color: currentAct === 2 ? "#fb3858" : "rgba(251,56,88,0.58)",
                }}
                aria-hidden="true"
              >
                鬼
              </span>
              <span className="sm:hidden">II · Demons</span>
              <span className="hidden sm:inline">Act II · Demons</span>
              {currentAct === 2 && (
                <span
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]"
                  style={{
                    background: `linear-gradient(90deg, #fb3858, ${currentCharacter.accentHex})`,
                  }}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        )}
      </header>

      {/* ناوبری ایستگاهی محور Z (پایین-چپ دسکتاپ) */}
      {revealStarted && (
        <nav
          aria-label="Character depth navigation"
          onClick={(e) => e.stopPropagation()}
          className="hidden lg:flex fixed bottom-7 left-10 z-30 items-center gap-4 select-none"
        >
          <div className="flex items-center gap-2">
            {charactersData.map((char, idx) => {
              const isCurrent = idx === activeIndex;
              const prevAct = idx > 0 ? charactersData[idx - 1].act ?? 1 : null;
              const thisAct = char.act ?? 1;
              const showActDivider = prevAct !== null && prevAct !== thisAct;

              return (
                <div key={char.id} className="flex items-center gap-2">
                  {showActDivider && (
                    <span
                      className="w-px h-3 bg-rose-500/55 mx-1"
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => navigateToIndex(idx)}
                    title={`${char.indexLabel} · ${char.name}`}
                    aria-label={`View ${char.name}`}
                    className="group py-2 px-1 cursor-pointer focus:outline-none"
                  >
                    <span
                      className="block h-[2px] transition-all duration-500"
                      style={{
                        width: isCurrent ? "28px" : "10px",
                        backgroundColor: isCurrent
                          ? char.accentHex
                          : thisAct === 2
                          ? "rgba(244,63,94,0.38)"
                          : "rgba(255,255,255,0.25)",
                      }}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <span className="text-[11px] font-mono tracking-[0.2em] text-white/55">
            {currentCharacter.indexLabel} /{" "}
            {String(charactersData.length).padStart(2, "0")}
          </span>

          {nextCharacter ? (
            <button
              type="button"
              onClick={() => navigateToIndex(activeIndex + 1)}
              className="flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-white/40 hover:text-white/80 transition-colors cursor-pointer"
            >
              <span className="w-3 h-px bg-white/25" />
              <span>
                {isNextActBoundary
                  ? `Enter Act II · ${nextCharacter.name.split(" ")[0]}`
                  : `Scroll · ${nextCharacter.name.split(" ")[0]}`}
              </span>
              <span style={{ color: nextCharacter.accentHex }}>↓</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigateToIndex(activeIndex - 1)}
              className="flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-white/40 hover:text-white/80 transition-colors cursor-pointer"
            >
              <span className="w-3 h-px bg-white/25" />
              <span>
                {isPrevActBoundary && prevCharacter
                  ? `Return Act I · ${prevCharacter.name.split(" ")[0]}`
                  : "Return"}
              </span>
              <span
                style={{
                  color: prevCharacter?.accentHex || "rgba(255,255,255,0.7)",
                }}
              >
                ↑
              </span>
            </button>
          )}
        </nav>
      )}
    </div>
  );
}