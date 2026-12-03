export default function HotspotPin({
  hotspot,
  accentHex,
  isActive,
  visible,
  onSelect,
}) {
  const isLeftTag = hotspot.tagSide === "left";

  const triggerSparkBurst = (e, count) => {
    const rect = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent("ember-burst", {
        detail: {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          count,
        },
      })
    );
  };

  return (
    <div
      className={`hidden lg:block absolute z-30 transition-all duration-500 ease-out ${
        visible
          ? "opacity-100 scale-100 pointer-events-auto"
          : "opacity-0 scale-75 pointer-events-none"
      }`}
      style={{ left: hotspot.x, top: hotspot.y }}
    >
      <button
        type="button"
        onMouseEnter={(e) => triggerSparkBurst(e, 8)}
        onClick={(e) => {
          e.stopPropagation();
          triggerSparkBurst(e, 16);
          onSelect(hotspot.id);
        }}
        aria-label={`Inspect ${hotspot.title}`}
        aria-pressed={isActive}
        className="group relative flex items-center justify-center w-12 h-12 -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none"
      >
        {/* حلقه نبض‌زن پرنور بیرونی برای جلب توجه فوری چشم */}
        <span
          className="hotspot-pulse absolute w-10 h-10 rounded-full border-2"
          style={{ borderColor: isActive ? "#ffffff" : accentHex }}
        />

        {/* حلقه شکسته چرخان با کنتراست بالا */}
        <svg
          viewBox="0 0 48 48"
          className={`pin-orbit absolute w-11 h-11 transition-transform duration-300 ${
            isActive ? "scale-120" : "group-hover:scale-110"
          }`}
          style={{ filter: "drop-shadow(0 0 6px rgba(0, 0, 0, 0.95))" }}
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke={isActive ? "#ffffff" : accentHex}
            strokeWidth="2"
            strokeDasharray="28 12 10 12"
            strokeLinecap="square"
          />
        </svg>

        {/* هسته اصلی با سایه مشکی عمیق + درخشش دور لبه (روی هر رنگی دیده می‌شود) */}
        <span
          className={`relative flex items-center justify-center w-8 h-8 rounded-full border-2 text-xs font-jp font-extrabold transition-all duration-300 ${
            isActive
              ? "bg-white text-[#080403] border-white scale-110"
              : "bg-[#0c0706]/95 text-white group-hover:scale-110"
          }`}
          style={{
            borderColor: isActive ? "#ffffff" : accentHex,
            boxShadow: isActive
              ? `0 0 18px rgba(255,255,255,0.7), 0 0 12px rgba(0,0,0,0.95)`
              : `0 0 14px ${accentHex}99, 0 0 10px rgba(0,0,0,0.98)`,
          }}
        >
          {hotspot.kanji}
        </span>

        {/* تگ راهنمای ظریف و همیشه خوانا (به سمت فضای خالی بدون پوشش صورت) */}
        <span
          className={`pointer-events-none absolute flex items-center gap-1.5 whitespace-nowrap transition-all duration-300 ${
            isLeftTag ? "right-12 flex-row-reverse" : "left-12 flex-row"
          }`}
        >
          {/* خط اتصال کوتاه */}
          <span
            className="w-3.5 h-px shrink-0 transition-all duration-300 group-hover:w-5"
            style={{ backgroundColor: isActive ? "#ffffff" : accentHex }}
          />

          <span
            className={`px-2 py-0.5 bg-[#0c0706]/90 border text-[10px] font-medium uppercase tracking-[0.18em] shadow-lg transition-all duration-300 ${
              isActive
                ? "text-white border-white/60 opacity-100"
                : "text-white/80 border-white/20 opacity-85 group-hover:opacity-100 group-hover:text-white group-hover:border-white/45"
            }`}
            style={{
              borderLeftColor: !isLeftTag ? accentHex : undefined,
              borderLeftWidth: !isLeftTag ? "2px" : "1px",
              borderRightColor: isLeftTag ? accentHex : undefined,
              borderRightWidth: isLeftTag ? "2px" : "1px",
            }}
          >
            {hotspot.shortLabel || hotspot.title}
          </span>
        </span>
      </button>
    </div>
  );
}