export default function StatsPanel({
  character,
  visible,
  activeHotspotId,
  onSelectHotspot,
  onClearHotspot,
}) {
  const activeHotspot =
    character.hotspots?.find((h) => h.id === activeHotspotId) || null;
  const isDemon = character.act === 2;
  const isBloodArt =
    isDemon ||
    character.details?.breathing?.toLowerCase().includes("blood demon art");

  return (
    <aside
      onClick={(e) => e.stopPropagation()}
      className={`relative z-30 shrink-0 w-full pointer-events-auto transition-all duration-700 ease-out
        lg:fixed lg:inset-x-auto lg:bottom-auto lg:right-10 xl:right-12 lg:top-1/2 lg:-translate-y-1/2 lg:w-[400px]
        ${
          visible
            ? "opacity-100 translate-y-0 lg:translate-x-0"
            : "opacity-0 translate-y-6 lg:translate-y-0 lg:translate-x-8 pointer-events-none"
        }`}
    >
      <div
        className={`relative overflow-hidden border-t lg:border p-4 sm:p-5 lg:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.85)] max-h-[50dvh] lg:max-h-none overflow-y-auto no-scrollbar ${
          isDemon
            ? "bg-[#060811]/95 lg:bg-[#060811]/90 border-white/15"
            : "bg-[#0b0605]/95 lg:bg-[#0b0605]/90 border-white/12"
        }`}
      >
        {/* لایه بافت سنتی ایچیماتسو در پس‌زمینه کارت */}
        <div
          className="wagara-ichimatsu pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        {/* خط نوری خیلی ملایم بالا-چپ کارت متناسب با رنگ عنصر کاراکتر */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background: `linear-gradient(90deg, ${character.accentHex}, ${character.accentHex}55 45%, transparent 100%)`,
          }}
          aria-hidden="true"
        />

        {/* قاب داخلی خیلی ظریف (حس پرونده رسمی / طومار دوره تایشو) */}
        <div
          className="hidden lg:block pointer-events-none absolute inset-[6px] border border-white/[0.045]"
          aria-hidden="true"
        />

        {/* گوشه‌گیرهای تیز ژاپنی (فقط دسکتاپ) */}
        <span
          className="hidden lg:block pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2"
          style={{ borderColor: character.accentHex }}
          aria-hidden="true"
        />
        <span
          className="hidden lg:block pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t border-r border-white/35"
          aria-hidden="true"
        />
        <span
          className="hidden lg:block pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2"
          style={{ borderColor: character.accentHex }}
          aria-hidden="true"
        />
        <span
          className="hidden lg:block pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r border-white/35"
          aria-hidden="true"
        />

        {/* محتوای اصلی کارت */}
        <div className="relative z-10">
          {activeHotspot ? (
            /* ================= حالت HUD TAKEOVER (پرونده آیتم) ================= */
            <div>
              <div className="flex items-center justify-between mb-3 lg:mb-4">
                <button
                  type="button"
                  onClick={onClearHotspot}
                  className="group flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="transition-transform duration-200 group-hover:-translate-x-0.5">
                    ←
                  </span>
                  <span>Back to Profile</span>
                </button>
                <span
                  className="font-mono text-[10px] tracking-[0.2em] px-2 py-0.5 border border-white/10 bg-white/[0.03]"
                  style={{ color: character.accentHex }}
                >
                  {activeHotspot.code}
                </span>
              </div>

              {/* هدر آیتم + مُهر سنتی ژاپنی (Hanko Stamp) */}
              <div className="flex items-start justify-between gap-4 mb-3 lg:mb-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-white/45 mb-1">
                    {activeHotspot.category}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl lg:text-[1.45rem] font-extrabold tracking-wide text-white leading-tight">
                    {activeHotspot.title}
                  </h2>
                </div>

                <div
                  className="shrink-0 w-10 h-10 border-2 flex items-center justify-center font-jp text-lg font-extrabold select-none rotate-[-4deg] shadow-[inset_0_0_8px_rgba(200,40,30,0.22)]"
                  style={{
                    borderColor: "#c8281e",
                    color: "#e03a2f",
                    backgroundColor: "rgba(200, 40, 30, 0.09)",
                  }}
                  aria-hidden="true"
                >
                  {activeHotspot.kanji}
                </div>
              </div>

              {/* خط جداکننده با لوزی سنتی */}
              <div className="flex items-center gap-2 mb-3.5 lg:mb-4">
                <span
                  className="w-1.5 h-1.5 rotate-45 shrink-0"
                  style={{ backgroundColor: character.accentHex }}
                />
                <div
                  className="h-px flex-1"
                  style={{
                    background: `linear-gradient(to right, ${character.accentHex}75, rgba(255,255,255,0.08), transparent)`,
                  }}
                />
              </div>

              <p className="text-xs leading-relaxed text-white/75 mb-4 lg:mb-5">
                {activeHotspot.description}
              </p>

              {activeHotspot.specs?.length > 0 && (
                <div className="space-y-2 lg:space-y-2.5 text-xs border-t border-white/10 pt-3.5 lg:pt-4 mb-4 lg:mb-5">
                  {activeHotspot.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex justify-between items-baseline gap-4"
                    >
                      <span className="text-[10px] text-white/40 uppercase tracking-[0.18em] shrink-0">
                        {spec.label}
                      </span>
                      <span className="text-white/90 text-right font-medium">
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ================= حالت پیش‌فرض (پرونده کاراکتر) ================= */
            <div>
              {/* نوار فراداده بالای پرونده */}
              <div className="flex items-center justify-between text-[10px] tracking-[0.24em] uppercase text-white/45 mb-2.5 lg:mb-3.5">
                <span className="flex items-center gap-2">
                  <span
                    className="w-1.5 h-1.5 rotate-45"
                    style={{ backgroundColor: character.accentHex }}
                  />
                  <span>{character.faction}</span>
                </span>
                <span
                  className="font-mono tracking-[0.2em]"
                  style={{ color: character.accentHex }}
                >
                  {isDemon ? "DEMON" : "FILE"} // {character.indexLabel}
                </span>
              </div>

              {/* نام کاراکتر + کانجی + مُهر هانکو */}
              <div className="flex items-start justify-between gap-3 mb-1.5">
                <div>
                  <h1 className="font-display text-xl sm:text-2xl lg:text-[1.72rem] font-extrabold tracking-wide text-white leading-[1.12]">
                    {character.name}
                  </h1>
                  <p
                    className="text-[10px] lg:text-[11px] uppercase tracking-[0.22em] mt-1.5 font-medium"
                    style={{ color: character.accentHex }}
                  >
                    {character.title}
                  </p>
                </div>

                {/* ستون کوچک کانجی + مُهر قرمز سنتی */}
                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  <span className="font-jp text-xs lg:text-sm text-white/35 tracking-widest">
                    {character.nameJa}
                  </span>
                  <span
                    className="w-6 h-6 lg:w-7 lg:h-7 border flex items-center justify-center font-jp text-[11px] lg:text-xs font-extrabold select-none rotate-[-5deg]"
                    style={{
                      borderColor: isDemon
                        ? "rgba(225, 29, 72, 0.85)"
                        : "rgba(200, 40, 30, 0.75)",
                      color: isDemon ? "#fb3858" : "#e03a2f",
                      backgroundColor: isDemon
                        ? "rgba(190, 18, 60, 0.16)"
                        : "rgba(200, 40, 30, 0.1)",
                    }}
                    aria-hidden="true"
                  >
                    {character.hankoKanji || "滅"}
                  </span>
                </div>
              </div>

              {/* جداکننده تایشویی */}
              <div className="flex items-center gap-2 my-3.5 lg:my-5">
                <span
                  className="w-1.5 h-1.5 rotate-45 shrink-0"
                  style={{ backgroundColor: character.accentHex }}
                />
                <div
                  className="h-px flex-1"
                  style={{
                    background: `linear-gradient(to right, ${character.accentHex}80, rgba(255,255,255,0.1) 55%, transparent)`,
                  }}
                />
              </div>

              {/* نوارهای قدرت با گرادیانت هماهنگ با پرده اول (سپاه) و پرده دوم (شیاطین) */}
              <div className="space-y-2.5 lg:space-y-3 mb-4 lg:mb-5">
                {character.stats.map((stat, idx) => (
                  <div
                    key={stat.label}
                    className="grid grid-cols-[68px_1fr_28px] items-center gap-3"
                  >
                    <span className="text-[10px] lg:text-[11px] uppercase tracking-[0.18em] text-white/55 font-medium">
                      {stat.label}
                    </span>

                    <div className="relative h-[7px] w-full bg-white/[0.07] border border-white/[0.06] overflow-hidden">
                      <div
                        className="h-full origin-left transition-transform duration-700 ease-out"
                        style={{
                          background: isDemon
                            ? `linear-gradient(90deg, #1a0b24 0%, ${character.accentHex} 76%, #e6fcff 100%)`
                            : `linear-gradient(90deg, #8c1d13 0%, ${character.accentHex} 76%, #ffd27d 100%)`,
                          transform: visible
                            ? `scaleX(${stat.value / 100})`
                            : "scaleX(0)",
                          transitionDelay: `${180 + idx * 90}ms`,
                        }}
                      />
                      {/* خط‌کش روی نوار برای حس HUD کنسولی */}
                      <div
                        className="stat-ticks pointer-events-none absolute inset-0"
                        aria-hidden="true"
                      />
                    </div>

                    <span className="text-xs font-mono font-bold tabular-nums text-right text-white/95">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* جزئیات مبارزه با سلسله‌مراتب تایپوگرافی دقیق‌تر */}
              <div className="space-y-2 lg:space-y-2.5 text-[11px] lg:text-xs border-t border-white/10 pt-3.5 lg:pt-4 mb-3.5 lg:mb-4">
                <div className="flex justify-between items-baseline gap-4">
                  <span className="text-[10px] text-white/40 uppercase tracking-[0.18em] shrink-0">
                    {isBloodArt ? "Blood Art" : "Breathing"}
                  </span>
                  <span className="text-white/90 text-right font-medium">
                    {character.details.breathing}
                  </span>
                </div>
                <div className="flex justify-between items-baseline gap-4">
                  <span className="text-[10px] text-white/40 uppercase tracking-[0.18em] shrink-0">
                    Rank
                  </span>
                  <span className="text-white/90 text-right font-medium">
                    {character.details.rank}
                  </span>
                </div>
                <div className="flex justify-between items-baseline gap-4">
                  <span className="text-[10px] text-white/40 uppercase tracking-[0.18em] shrink-0">
                    Signature
                  </span>
                  <span className="text-white/90 text-right font-medium">
                    {character.details.signature}
                  </span>
                </div>
              </div>

              {/* نقل‌قول سینمایی با پس‌زمینه خیلی محو */}
              <blockquote
                className="hidden lg:block text-[11px] italic text-white/55 border-l-2 pl-3 py-1 bg-white/[0.02] leading-relaxed mb-5"
                style={{ borderLeftColor: `${character.accentHex}88` }}
              >
                “{character.quote}”
              </blockquote>
            </div>
          )}

          {/* نوار دسترسی سریع به آیتم‌ها با طراحی تگ تاکتیکی */}
          {character.hotspots?.length > 0 && (
            <div className="border-t border-white/10 pt-3 lg:pt-3.5">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-white/40 mb-2">
                <span>Inspect Artifacts</span>
                <span className="hidden lg:inline font-mono text-white/25">
                  0{character.hotspots.length} ITEMS
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {character.hotspots.map((item) => {
                  const selected = activeHotspotId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectHotspot(item.id)}
                      className={`group flex items-center justify-between gap-2 pr-2.5 border transition-all duration-200 cursor-pointer text-left ${
                        selected
                          ? "bg-white/12 text-white border-white/45"
                          : "bg-white/[0.025] text-white/75 border-white/12 hover:bg-white/[0.06] hover:border-white/30 hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="shrink-0 w-7 h-7 flex items-center justify-center font-jp text-xs font-extrabold border-r border-white/10"
                          style={{
                            color: selected ? "#0b0605" : character.accentHex,
                            backgroundColor: selected
                              ? character.accentHex
                              : `${character.accentHex}18`,
                          }}
                        >
                          {item.kanji}
                        </span>
                        <span className="text-[10.5px] lg:text-[11px] font-medium truncate">
                          {item.shortLabel || item.title}
                        </span>
                      </span>

                      <span className="text-white/35 text-xs transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-white/80 shrink-0">
                        ›
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}