import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import HotspotPin from "./HotspotPin";

// پیکربندی ۳ پله دالان عمق (چیدمان V شکل برای دسکتاپ و موبایل)
const CORRIDOR_SLOTS = [
  {
    // +1: نزدیک‌ترین سایه (بالا-راست، فضای خالی بین کاراکتر و کارت)
    zClass: "z-[8]",
    parallaxClass: "parallax-sil-0",
    slotClass:
      "h-[72%] lg:h-[73vh] max-w-[78vw] lg:max-w-[52vw] translate-x-[17vw] -translate-y-[5vh] lg:translate-x-[8vw] lg:-translate-y-[6vh]",
    opacityClass: "opacity-[0.30] lg:opacity-[0.38]",
    blurPx: 1.8,
    brightness: 0.055,
    glowPx: 26,
    glowAlpha: "80",
  },
  {
    // +2: سایه میانی (بالا-چپ، فضای تاریک کنار کانجی)
    zClass: "z-[6]",
    parallaxClass: "parallax-sil-1",
    slotClass:
      "h-[62%] lg:h-[63vh] max-w-[68vw] lg:max-w-[44vw] -translate-x-[18vw] -translate-y-[10vh] lg:-translate-x-[25vw] lg:-translate-y-[11vh]",
    opacityClass: "opacity-[0.20] lg:opacity-[0.26]",
    blurPx: 3,
    brightness: 0.045,
    glowPx: 18,
    glowAlpha: "5c",
  },
  {
    // +3: دورترین شبح در عمق مه (بالا-وسط)
    zClass: "z-[4]",
    parallaxClass: "parallax-sil-2",
    slotClass:
      "h-[52%] lg:h-[53vh] max-w-[58vw] lg:max-w-[36vw] translate-x-[2vw] -translate-y-[15vh] lg:-translate-x-[7vw] lg:-translate-y-[18vh]",
    opacityClass: "opacity-[0.12] lg:opacity-[0.16]",
    blurPx: 4.5,
    brightness: 0.035,
    glowPx: 12,
    glowAlpha: "40",
  },
];

export default function CharacterStage({
  character,
  upcomingCharacters = [],
  exiting,
  transitionDir,
  revealStarted,
  pinsVisible,
  activeHotspotId,
  onSelectHotspot,
  onExitComplete,
}) {
  const stageRef = useRef(null);
  const onExitCompleteRef = useRef(onExitComplete);
  const [devToast, setDevToast] = useState(null);

  useEffect(() => {
    onExitCompleteRef.current = onExitComplete;
  }, [onExitComplete]);

  // انیمیشن ورود کاراکتر فعال (هم برای شروع اولیه و هم خروج از دالان عمق محور Z)
  useGSAP(
    () => {
      const hero = stageRef.current?.querySelector(".hero-character");
      if (!hero) return;

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (!revealStarted) {
        gsap.set(hero, { opacity: 0, scale: 0.9, y: 38 });
        return;
      }

      if (prefersReduced) {
        gsap.set(hero, {
          opacity: 1,
          scale: 1,
          x: 0,
          y: 0,
          clearProps: "filter",
        });
        return;
      }

      if (transitionDir === 0) {
        // ورود اولیه بعد از برش کاتانا
        gsap.fromTo(
          hero,
          { opacity: 0, scale: 0.9, y: 38 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 1.15,
            ease: "power3.out",
            clearProps: "filter",
          }
        );
      } else if (transitionDir > 0) {
        // اسکرول به جلو: خروج مستقیم از موقعیت سایه +1 به پیش‌زمینه
        gsap.fromTo(
          hero,
          {
            opacity: 0.2,
            scale: 0.72,
            x: 84,
            y: -42,
            filter: "brightness(0.1) blur(5px)",
          },
          {
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            filter: "brightness(1) blur(0px)",
            duration: 0.88,
            ease: "power3.out",
            clearProps: "filter",
          }
        );
      } else {
        // اسکرول به عقب: برگشتن کاراکتر قبلی از نزدیک دوربین به مرکز صحنه
        gsap.fromTo(
          hero,
          {
            opacity: 0,
            scale: 1.24,
            x: -28,
            y: 42,
            filter: "blur(8px)",
          },
          {
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            filter: "blur(0px)",
            duration: 0.82,
            ease: "power3.out",
            clearProps: "filter",
          }
        );
      }
    },
    {
      scope: stageRef,
      dependencies: [character.id, revealStarted, transitionDir],
    }
  );

  // انیمیشن خروج کاراکتر قبلی روی محور Z (پرواز به سمت دوربین یا عقب‌نشینی به سایه +1)
  useGSAP(
    () => {
      if (!exiting) return;
      const exitEl = stageRef.current?.querySelector(".exiting-character");
      if (!exitEl) return;

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReduced) {
        onExitCompleteRef.current?.();
        return;
      }

      if (exiting.direction > 0) {
        // اسکرول به جلو: کاراکتر قبلی از کنار دوربین رد می‌شود و محو می‌شود
        gsap.fromTo(
          exitEl,
          { opacity: 1, scale: 1, x: 0, y: 0, filter: "blur(0px)" },
          {
            opacity: 0,
            scale: 1.32,
            x: -36,
            y: 48,
            filter: "blur(9px)",
            duration: 0.56,
            ease: "power2.in",
            onComplete: () => onExitCompleteRef.current?.(),
          }
        );
      } else {
        // اسکرول به عقب: عقب‌نشینی به سمت سایه ابهام +1
        gsap.fromTo(
          exitEl,
          {
            opacity: 1,
            scale: 1,
            x: 0,
            y: 0,
            filter: "brightness(1) blur(0px)",
          },
          {
            opacity: 0,
            scale: 0.72,
            x: 84,
            y: -42,
            filter: "brightness(0.1) blur(5px)",
            duration: 0.54,
            ease: "power2.inOut",
            onComplete: () => onExitCompleteRef.current?.(),
          }
        );
      }
    },
    { scope: stageRef, dependencies: [exiting] }
  );

  // ابزارک مختصات‌گیر فقط برای محیط توسعه (Alt + Click روی عکس)
  const handleDevCoordinatePick = (e) => {
    if (!import.meta.env.DEV || !e.altKey) return;
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    const x = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const y = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
    const snippet = `x: "${x}%", y: "${y}%"`;

    navigator.clipboard?.writeText(snippet).catch(() => {});
    setDevToast(`Copied → ${snippet}`);
    setTimeout(() => setDevToast(null), 2600);
  };

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full flex items-end justify-center pointer-events-none"
    >
      {/* اعلان موقت ابزار مختصات‌گیر در حالت Dev */}
      {import.meta.env.DEV && devToast && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#0c0706]/95 border text-xs font-mono text-white shadow-2xl"
          style={{ borderColor: character.accentHex }}
        >
          {devToast}
        </div>
      )}

      {/* تایپوگرافی پوستری کانجی + مُهر هانکو فقط برای موبایل (بالا-راست) */}
      <div
        className="lg:hidden fixed top-5 right-5 z-10 flex flex-col items-center gap-2 select-none pointer-events-none"
        aria-hidden="true"
      >
        <span
          className="font-jp text-[1.65rem] sm:text-[1.85rem] leading-none tracking-[0.22em] text-white/18 transition-all duration-500"
          style={{
            writingMode: "vertical-rl",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 55%, rgba(0,0,0,0.25) 100%)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 55%, rgba(0,0,0,0.25) 100%)",
          }}
        >
          {character.nameJa}
        </span>

        <span
          className="w-5 h-5 border flex items-center justify-center font-jp text-[10px] font-bold rotate-[-4deg] transition-colors duration-500"
          style={{
            borderColor: `${character.accentHex}88`,
            color: character.accentHex,
            backgroundColor: `${character.accentHex}16`,
          }}
        >
          {character.hankoKanji || "滅"}
        </span>
      </div>

      {/* لایه دور: تایپوگرافی عمودی کانجی برای دسکتاپ */}
      <div
        className="hidden lg:flex fixed inset-y-0 left-6 xl:left-10 z-[2] items-center pointer-events-none select-none"
        aria-hidden="true"
      >
        <div
          className={`parallax-kanji font-jp text-[5.2rem] xl:text-[6.4rem] leading-none tracking-[0.16em] whitespace-nowrap will-change-transform transition-opacity duration-500 ${
            activeHotspotId ? "text-white/[0.02]" : "text-white/[0.05]"
          }`}
          style={{ writingMode: "vertical-rl" }}
        >
          {character.nameJa}
        </div>
      </div>

      {/* دالان عمق ۳ نفره (سایه ابهام کاراکترهای بعدی همان پرده در محور Z) */}
      {revealStarted &&
        upcomingCharacters.slice(0, 3).map((char, idx) => {
          const slot = CORRIDOR_SLOTS[idx];
          return (
            <div
              key={char.id}
              className={`absolute inset-0 flex items-end justify-center pointer-events-none select-none ${
                slot.zClass
              } transition-opacity duration-700 ${
                activeHotspotId ? "opacity-0" : "opacity-100"
              }`}
              aria-hidden="true"
            >
              {/* لایه جایگذاری در دالان: با تغییر کاراکتر نرم یک پله جلو می‌آید */}
              <div
                className={`relative pt-10 lg:pt-0 w-full lg:w-auto flex items-end justify-center transition-[transform,height,max-width] duration-700 ease-out ${slot.slotClass}`}
              >
                {/* لایه پارالاکس مجزا برای GSAP بدون تداخل با CSS transition */}
                <div
                  className={`${slot.parallaxClass} relative h-full max-w-full flex items-end justify-center will-change-transform`}
                >
                  <img
                    src={char.image}
                    alt=""
                    width={900}
                    height={1100}
                    draggable={false}
                    decoding="async"
                    fetchPriority="low"
                    className={`hero-bottom-fade max-h-full max-w-full w-auto h-auto lg:h-full lg:w-auto object-contain object-bottom transition-[opacity,filter] duration-700 ease-out ${slot.opacityClass}`}
                    style={{
                      filter: `brightness(${slot.brightness}) contrast(1.12) blur(${slot.blurPx}px) drop-shadow(0 0 ${slot.glowPx}px ${char.accentHex}${slot.glowAlpha})`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}

      {/* لایه جایگذاری کاراکتر خروجی (فقط در ۵۵۰ میلی‌ثانیه جابه‌جایی محور Z) */}
      {exiting && (
        <div
          key={exiting.key}
          className="absolute inset-0 flex items-end justify-center pointer-events-none z-30"
          aria-hidden="true"
        >
          <div className="relative pt-11 lg:pt-0 h-full lg:h-[90vh] w-full lg:w-auto lg:max-w-[68vw] flex items-end justify-center lg:-translate-x-[9vw] lg:translate-y-[4vh]">
            <div className="exiting-character relative w-full lg:w-auto h-full flex items-end justify-center will-change-transform">
              <img
                src={exiting.character.image}
                alt=""
                width={900}
                height={1100}
                draggable={false}
                decoding="async"
                className="hero-bottom-fade max-h-full max-w-[98vw] w-auto h-auto lg:h-full lg:w-auto lg:max-w-full lg:max-h-none object-contain object-bottom select-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* لایه جایگذاری کاراکتر فعال: موبایل بالای کارت | دسکتاپ بدون تغییر */}
      <div className="relative z-20 pt-11 lg:pt-0 h-full lg:h-[90vh] w-full lg:w-auto lg:max-w-[68vw] flex items-end justify-center lg:-translate-x-[9vw] lg:translate-y-[4vh]">
        {/* لایه انیمیشن ورود محور Z */}
        <div
          key={character.id}
          className="hero-character relative w-full lg:w-auto h-full flex items-end justify-center will-change-transform"
        >
          {/* لایه زوم سینمایی هنگام Inspect */}
          <div className="hero-inspect-layer relative w-full lg:w-auto h-full flex items-end justify-center will-change-transform">
            {/* لایه پارالاکس ماوس (کاراکتر + نقاط حساس با هم حرکت می‌کنند) */}
            <div
              onClick={handleDevCoordinatePick}
              className="parallax-hero relative h-full max-w-full inline-flex items-end justify-center will-change-transform pointer-events-auto"
            >
              <img
                src={character.image}
                alt={character.name}
                width={900}
                height={1100}
                draggable={false}
                decoding="async"
                fetchPriority="high"
                className="hero-bottom-fade max-h-full max-w-[98vw] w-auto h-auto lg:h-full lg:w-auto lg:max-w-full lg:max-h-none object-contain object-bottom select-none"
              />

              {/* نقاط حساس قفل‌شده روی تصویر (فقط دسکتاپ) */}
              {character.hotspots?.map((hotspot) => (
                <HotspotPin
                  key={hotspot.id}
                  hotspot={hotspot}
                  accentHex={character.accentHex}
                  isActive={activeHotspotId === hotspot.id}
                  visible={pinsVisible}
                  onSelect={onSelectHotspot}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}