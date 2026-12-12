/**
 * Combined platen paper-feed roller and Inkrail-inspired horizontal rail bar
 * with a sliding carriage shuttle and vertical T-bar cursor.
 */
export function CarriageRail({
  cursorCol = 0,
  platenTicks = 0,
  isStriking = false,
  isReturning = false,
  reducedMotion = false,
  showCursor = true,
}) {
  const ridgeOffset = reducedMotion ? 0 : (platenTicks * 6) % 1200

  return (
    <div className="relative z-20 w-full select-none">
      {/* Cylindrical platen paper-feed roller sitting directly behind the paper slot */}
      <div className="relative w-[94%] mx-auto flex items-center justify-center mb-[-2px]">
        {/* Left platen knob */}
        <div
          className="w-2.5 h-4 rounded-l bg-[linear-gradient(180deg,#3f3f46_0%,#18181b_50%,#09090b_100%)] border border-zinc-700/80 shadow-sm shrink-0"
          aria-hidden="true"
        />

        {/* Platen dark rubber cylinder */}
        <div className="relative flex-1 h-3.5 rounded-[2px] overflow-hidden border-y border-zinc-900 bg-[linear-gradient(180deg,#09090b_0%,#27272a_20%,#52525b_32%,#27272a_52%,#18181b_80%,#09090b_100%)] shadow-[0_2px_8px_rgba(0,0,0,0.22)]">
          {/* Rotating ridge texture (transform-only) */}
          <div
            className="absolute inset-x-0 top-0 h-[1400px] pointer-events-none opacity-55 transition-transform duration-150 ease-out bg-[repeating-linear-gradient(180deg,rgba(255,255,255,0.1)_0px,rgba(255,255,255,0.1)_1px,transparent_1px,transparent_6px)]"
            style={{ transform: `translateY(-${ridgeOffset}px)` }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-x-0 top-[24%] h-[1.5px] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.24),transparent)] pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {/* Right platen knob */}
        <div
          className="w-2.5 h-4 rounded-r bg-[linear-gradient(180deg,#3f3f46_0%,#18181b_50%,#09090b_100%)] border border-zinc-700/80 shadow-sm shrink-0"
          aria-hidden="true"
        />
      </div>

      {/* Horizontal metallic carriage rail bar + sliding shuttle + T-bar cursor */}
      <div className="relative w-full h-6 flex items-center">
        {/* Left rubber bumper stop */}
        <div
          className="relative z-20 w-1.5 sm:w-2 h-4 rounded-[2px] bg-[linear-gradient(180deg,#27272a_0%,#09090b_100%)] border border-zinc-700/70 shadow-sm shrink-0"
          aria-hidden="true"
        />

        {/* Brushed steel horizontal rail rod */}
        <div className="relative flex-1 h-1.5 sm:h-2 bg-[linear-gradient(180deg,#a1a1aa_0%,#f4f4f5_28%,#a1a1aa_58%,#52525b_88%,#27272a_100%)] shadow-[0_2px_5px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.65)]">
          {/* Right margin collar ring */}
          <div
            className="absolute right-[10%] -top-[1px] -bottom-[1px] w-1 rounded-[1px] bg-[linear-gradient(180deg,#fde68a_0%,#eab308_55%,#854d0e_100%)] border-x border-black/25 opacity-85"
            aria-hidden="true"
          />
        </div>

        {/* Right rubber bumper stop */}
        <div
          className="relative z-20 w-1.5 sm:w-2 h-4 rounded-[2px] bg-[linear-gradient(180deg,#27272a_0%,#09090b_100%)] border border-zinc-700/70 shadow-sm shrink-0"
          aria-hidden="true"
        />

        {/* Shuttle & T-bar track aligned above the keyboard */}
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-center">
          <div className="relative w-[86%] max-w-[245px] h-full">
            <div
              className={[
                'absolute top-1/2 left-3 sm:left-4 -translate-y-1/2 font-typewriter text-[8.5px] sm:text-[9px]',
                'will-change-transform',
                isReturning
                  ? 'transition-transform duration-200 ease-out'
                  : 'transition-transform duration-75 ease-out',
              ].join(' ')}
              style={{
                transform: `translateX(${reducedMotion ? 0 : cursorCol}ch)`,
              }}
            >
              {/* Vertical T-bar strike cursor rising from shuttle up to the writing line */}
              {showCursor && (
                <div
                  className={[
                    'absolute -top-[13px] left-0 -translate-x-1/2 flex flex-col items-center transition-transform duration-75',
                    isStriking ? '-translate-y-[2px]' : 'translate-y-0',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  {/* T-cap head */}
                  <div
                    className={[
                      'w-2 h-[2.5px] rounded-[1px] bg-[linear-gradient(180deg,#52525b_0%,#18181b_100%)] border border-zinc-400/50 shadow-[0_1px_2px_rgba(0,0,0,0.35)]',
                      !isStriking && !reducedMotion ? 'animate-cursor-pulse' : '',
                    ].join(' ')}
                  >
                    <div className="w-full h-[1px] bg-[#ffd84d]/80 rounded-full" />
                  </div>
                  {/* Vertical stem */}
                  <div className="w-[2px] h-[11px] bg-[linear-gradient(90deg,#3f3f46_0%,#e4e4e7_45%,#27272a_100%)] shadow-[0_1px_2px_rgba(0,0,0,0.3)]" />
                </div>
              )}

              {/* Sliding carriage shuttle block */}
              <div className="-translate-x-1/2 w-[38px] sm:w-[46px] h-[16px] sm:h-[18px] rounded bg-[linear-gradient(180deg,#3f3f46_0%,#27272a_48%,#09090b_100%)] border border-zinc-600/60 shadow-[0_4px_10px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.22)] flex items-center justify-between px-1">
                {/* Left metallic rivet */}
                <span className="w-[3px] h-[3px] rounded-full bg-zinc-400/80 shadow-inner" />

                {/* Clean machined center bar (no name text) */}
                <span className="w-4 sm:w-5 h-1.5 rounded-[1px] bg-[linear-gradient(180deg,#fef08a_0%,#ffd84d_55%,#eab308_100%)] border border-amber-700/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_1px_2px_rgba(0,0,0,0.45)]" />

                {/* Right metallic rivet */}
                <span className="w-[3px] h-[3px] rounded-full bg-zinc-400/80 shadow-inner" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
