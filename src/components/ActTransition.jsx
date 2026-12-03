import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

const ACT_THEMES = {
  2: {
    eyebrow: "ENTERING INFINITY CASTLE · 無限城",
    title: "ACT II",
    subtitle: "TWELVE KIZUKI · 十二鬼月",
    kanji: "十二鬼月",
    hanko: "鬼",
    doorBg: "#070205",
    accent: "#e11d48",
    accentBright: "#ff4d79",
    latticeColor: "rgba(225, 29, 72, 0.11)",
    borderGlow: "rgba(225, 29, 72, 0.45)",
    ambientGlow: "rgba(225, 29, 72, 0.24)",
    holdDuration: 0.72,
  },
  1: {
    eyebrow: "RETURNING TO THE CORPS · 鬼殺隊",
    title: "ACT I",
    subtitle: "DEMON SLAYER CORPS · 鬼殺隊",
    kanji: "鬼殺隊",
    hanko: "滅",
    doorBg: "#080504",
    accent: "#ff5a1f",
    accentBright: "#ffb067",
    latticeColor: "rgba(255, 130, 56, 0.10)",
    borderGlow: "rgba(255, 90, 31, 0.42)",
    ambientGlow: "rgba(255, 90, 31, 0.20)",
    holdDuration: 0.48,
  },
};

export default function ActTransition({
  transition,
  onMidpoint,
  onDoorsOpen,
  onComplete,
}) {
  const overlayRef = useRef(null);
  const onMidpointRef = useRef(onMidpoint);
  const onDoorsOpenRef = useRef(onDoorsOpen);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onMidpointRef.current = onMidpoint;
    onDoorsOpenRef.current = onDoorsOpen;
    onCompleteRef.current = onComplete;
  }, [onMidpoint, onDoorsOpen, onComplete]);

  const theme = ACT_THEMES[transition?.toAct] ?? ACT_THEMES[2];

  useGSAP(
    () => {
      if (!transition) return;

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReduced) {
        gsap.delayedCall(0.05, () => {
          onMidpointRef.current?.(transition.targetIndex);
          onDoorsOpenRef.current?.();
          onCompleteRef.current?.();
        });
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => onCompleteRef.current?.(),
      });

      // حالت اولیه لایه‌ها
      gsap.set(".act-door-left", { xPercent: -102 });
      gsap.set(".act-door-right", { xPercent: 102 });
      gsap.set(".act-biwa-string", { scaleX: 0, opacity: 0 });
      gsap.set(".act-center-glow", { scale: 0.65, opacity: 0 });
      gsap.set(".act-title-block", { opacity: 0, y: 14, scale: 0.96 });
      gsap.set(".act-main-title", { letterSpacing: "0.42em" });
      gsap.set(".act-hanko", { opacity: 0, scale: 1.8, rotate: -14 });
      gsap.set(".act-bg-kanji", { opacity: 0, scale: 1.08 });

      // ۱. کوبیده شدن درهای مشبک قلعه‌ی بی‌نهایت
      tl.to(
        [".act-door-left", ".act-door-right"],
        {
          xPercent: 0,
          duration: 0.38,
          ease: "expo.inOut",
        },
        0
      )
        // ۲. جرقه‌ی افقی تارِ بیوا دقیقاً در لحظه‌ی برخورد دو در
        .to(
          ".act-biwa-string",
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.16,
            ease: "power4.out",
          },
          0.32
        )
        .to(
          ".act-biwa-string",
          {
            opacity: 0,
            duration: 0.34,
            ease: "power2.out",
          },
          0.48
        )
        // ۳. تعویض بی‌سروصدای کاراکتر و اتمسفر پشت درهای بسته
        .add(() => {
          onMidpointRef.current?.(transition.targetIndex);
        }, 0.38)
        // ۴. نمایان شدن تیتر ACT II + هاله‌ی مرکزی + مُهر هانکو
        .to(
          ".act-center-glow",
          {
            scale: 1,
            opacity: 1,
            duration: 0.42,
            ease: "power3.out",
          },
          0.38
        )
        .to(
          ".act-bg-kanji",
          {
            opacity: 1,
            scale: 1,
            duration: 0.5,
            ease: "power3.out",
          },
          0.4
        )
        .to(
          ".act-title-block",
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            ease: "power3.out",
          },
          0.42
        )
        .to(
          ".act-main-title",
          {
            letterSpacing: "0.26em",
            duration: 0.56,
            ease: "power3.out",
          },
          0.42
        )
        .to(
          ".act-hanko",
          {
            opacity: 1,
            scale: 1,
            rotate: -6,
            duration: 0.26,
            ease: "back.out(2.2)",
          },
          0.56
        )
        // ۵. مکث سینمایی کوتاه و سپس محو شدن تایپوگرافی
        .to(
          [".act-title-block", ".act-center-glow", ".act-bg-kanji"],
          {
            opacity: 0,
            scale: 1.04,
            duration: 0.26,
            ease: "power2.in",
          },
          `+=${theme.holdDuration}`
        )
        // ۶. هم‌زمان با باز شدن درها، انیمیشن ورود کاراکتر جدید آغاز می‌شود
        .add(() => {
          onDoorsOpenRef.current?.();
        }, "-=0.06")
        .to(
          ".act-door-left",
          {
            xPercent: -104,
            duration: 0.46,
            ease: "expo.inOut",
          },
          "<"
        )
        .to(
          ".act-door-right",
          {
            xPercent: 104,
            duration: 0.46,
            ease: "expo.inOut",
          },
          "<"
        );
    },
    { scope: overlayRef, dependencies: [transition?.key] }
  );

  if (!transition) return null;

  // الگوی مشبک چوبی شوجی (سبک و تماماً با CSS بدون افت فریم روی موبایل)
  const latticeStyle = {
    backgroundColor: theme.doorBg,
    backgroundImage: `
      repeating-linear-gradient(90deg, ${theme.latticeColor} 0px, ${theme.latticeColor} 1px, transparent 1px, transparent 68px),
      repeating-linear-gradient(0deg, ${theme.latticeColor} 0px, ${theme.latticeColor} 1px, transparent 1px, transparent 48px)
    `,
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[60] pointer-events-auto overflow-hidden select-none"
      aria-live="polite"
    >
      {/* درِ چپ قلعه‌ی بی‌نهایت */}
      <div
        className="act-door-left absolute top-0 left-0 w-1/2 h-full will-change-transform"
        style={{
          ...latticeStyle,
          borderRight: `1px solid ${theme.borderGlow}`,
        }}
      >
        <div
          className="absolute inset-y-0 right-0 w-24 pointer-events-none"
          style={{
            background: `linear-gradient(to left, ${theme.ambientGlow}, transparent)`,
          }}
        />
      </div>

      {/* درِ راست قلعه‌ی بی‌نهایت */}
      <div
        className="act-door-right absolute top-0 right-0 w-1/2 h-full will-change-transform"
        style={{
          ...latticeStyle,
          borderLeft: `1px solid ${theme.borderGlow}`,
        }}
      >
        <div
          className="absolute inset-y-0 left-0 w-24 pointer-events-none"
          style={{
            background: `linear-gradient(to right, ${theme.ambientGlow}, transparent)`,
          }}
        />
      </div>

      {/* تارِ افقی بیوا در لحظه‌ی کوبیده شدن درها */}
      <div
        className="act-biwa-string absolute top-1/2 left-0 w-full h-[2px] -translate-y-1/2 pointer-events-none will-change-transform"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${theme.accent} 20%, #ffffff 50%, ${theme.accent} 80%, transparent 100%)`,
          boxShadow: `0 0 18px ${theme.accentBright}`,
        }}
      />

      {/* هاله‌ی نور مرکزی پشت تایپوگرافی */}
      <div
        className="act-center-glow absolute inset-0 flex items-center justify-center pointer-events-none will-change-transform"
        aria-hidden="true"
      >
        <div
          className="w-[75vw] max-w-[680px] h-[340px] rounded-full"
          style={{
            background: `radial-gradient(ellipse closest-side, ${theme.ambientGlow} 0%, transparent 100%)`,
          }}
        />
      </div>

      {/* کانجی عظیم و محو پس‌زمینه */}
      <div
        className="act-bg-kanji absolute inset-0 flex items-center justify-center pointer-events-none will-change-transform"
        aria-hidden="true"
      >
        <span className="font-jp text-[18vw] lg:text-[13rem] leading-none tracking-[0.18em] text-white/[0.04] whitespace-nowrap">
          {theme.kanji}
        </span>
      </div>

      {/* بلوک تایپوگرافی مرکزی ACT II / ACT I */}
      <div className="act-title-block relative z-10 w-full h-full flex flex-col items-center justify-center px-6 text-center will-change-transform">
        <div className="flex items-center gap-3 text-[10px] sm:text-[11px] uppercase tracking-[0.34em] text-white/55 mb-4">
          <span
            className="inline-block w-7 h-px"
            style={{ backgroundColor: theme.accent }}
          />
          <span>{theme.eyebrow}</span>
          <span
            className="inline-block w-7 h-px"
            style={{ backgroundColor: theme.accent }}
          />
        </div>

        <div className="relative inline-flex items-center justify-center">
          <h2 className="act-main-title font-serif text-5xl sm:text-7xl lg:text-8xl font-semibold text-white pl-[0.26em] will-change-[letter-spacing]">
            {theme.title}
          </h2>

          {/* مُهر هانکوی کوبیده‌شده کنار تیتر */}
          <span
            className="act-hanko ml-2 sm:ml-4 w-8 h-8 sm:w-10 sm:h-10 border-2 flex items-center justify-center font-jp text-sm sm:text-base font-bold will-change-transform"
            style={{
              borderColor: theme.accent,
              color: theme.accentBright,
              backgroundColor: `${theme.accent}1f`,
            }}
          >
            {theme.hanko}
          </span>
        </div>

        <p
          className="mt-4 text-xs sm:text-sm uppercase tracking-[0.38em] font-medium"
          style={{ color: theme.accentBright }}
        >
          {theme.subtitle}
        </p>
      </div>
    </div>
  );
}