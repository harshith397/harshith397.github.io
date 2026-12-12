/**
 * Data-driven mechanical typewriter keyboard styled to match the portfolio theme:
 * light studio keybed bezel with metal-ringed 3D keycaps and #ffd84d RETURN accent.
 */
export function TypewriterKeyboard({ layout, activeKeys, onKeyPress, interactive }) {
  return (
    <div
      className="w-full px-1.5 sm:px-2 pt-2 pb-2.5 rounded-lg bg-[linear-gradient(180deg,#18181b_0%,#09090b_100%)] border border-black/15 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)] select-none"
      role="group"
      aria-label="Typewriter keyboard"
    >
      <div className="flex flex-col items-center gap-1">
        {layout.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="flex items-center justify-center gap-[2.5px] sm:gap-[3px] w-full"
          >
            {row.map((keyDef) => {
              const isPressed = activeKeys.has(keyDef.code)
              const isWide = keyDef.width > 1.1
              const isSpace = keyDef.code === 'Space'
              const isReturn = keyDef.code === 'Enter'

              return (
                <button
                  key={keyDef.code}
                  type="button"
                  disabled={!interactive}
                  onPointerDown={(e) => {
                    if (!interactive) return
                    e.preventDefault()
                    onKeyPress(keyDef.code)
                  }}
                  style={{
                    flexGrow: keyDef.width,
                    flexBasis: isWide ? 'auto' : 0,
                    maxWidth: isSpace ? '175px' : `${Math.round(keyDef.width * 24)}px`,
                  }}
                  aria-label={keyDef.label || 'Space'}
                  className={[
                    'relative h-[21px] sm:h-[22px] flex items-center justify-center transition-transform duration-75 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd84d]',
                    isWide
                      ? isSpace
                        ? 'rounded-full shrink-0 min-w-[105px] sm:min-w-[135px]'
                        : 'rounded-full shrink-0 min-w-[33px] sm:min-w-[40px]'
                      : 'rounded-full aspect-square max-w-[21px]',
                    // Brushed chrome/zinc outer ring
                    'bg-[linear-gradient(145deg,#f4f4f5_0%,#a1a1aa_48%,#52525b_100%)] p-[1.5px]',
                    interactive ? 'cursor-pointer' : 'cursor-default',
                    isPressed
                      ? 'translate-y-[2px] shadow-[0_1px_0_#09090b,0_1px_2px_rgba(0,0,0,0.55)]'
                      : 'translate-y-0 shadow-[0_2.5px_0_#09090b,0_3px_5px_rgba(0,0,0,0.5)] hover:brightness-105',
                  ].join(' ')}
                >
                  {/* Inner dished keycap */}
                  <span
                    className={[
                      'w-full h-full flex items-center justify-center rounded-full font-mono tracking-wide whitespace-nowrap',
                      isReturn
                        ? 'bg-[radial-gradient(circle_at_35%_28%,#fef08a_0%,#ffd84d_55%,#eab308_100%)] text-zinc-950 font-bold'
                        : 'bg-[radial-gradient(circle_at_35%_28%,#3f3f46_0%,#27272a_62%,#141416_100%)] text-zinc-100',
                      'shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),inset_0_-1.5px_2px_rgba(0,0,0,0.55)]',
                      isWide ? 'px-1.5 text-[6.5px] sm:text-[7px] font-semibold' : 'text-[8px] sm:text-[9px] font-bold',
                    ].join(' ')}
                  >
                    {keyDef.label}
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
