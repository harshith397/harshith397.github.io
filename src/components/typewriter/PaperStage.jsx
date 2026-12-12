/**
 * Paper stage sitting directly behind the platen & rail bar:
 * - Loading phase: blank paper / decoded resume progressively feeds up as keys are pressed
 * - Reduced motion: clean minimal loading card, then instant reveal
 * - Error phase: failsafe error message with Retry and Download PDF
 * - Revealed: full resume image sits emerged above the platen & rail bar
 */
export function PaperStage({
  phase,
  feedProgress = 0,
  resumeReady = false,
  resumeSrc,
  resumeAlt,
  pdfHref,
  errorMessage,
  reducedMotion,
  onRetry,
}) {
  const showSheet = phase === 'loading' || phase === 'revealing' || phase === 'revealed'
  const translatePercent =
    reducedMotion || phase === 'revealed'
      ? 0
      : Math.max(0, Math.min(90, (1 - feedProgress) * 88))

  return (
    <div className="relative w-[86%] max-w-[245px] mx-auto -mb-1 z-10 overflow-hidden">
      {/* Reduced-motion simple loading state */}
      {reducedMotion && phase === 'loading' && (
        <div className="relative mx-auto w-full h-[180px] rounded-t-md paper-grain shadow-[0_12px_32px_rgba(0,0,0,0.08)] border-x border-t border-black/[0.08] flex flex-col items-center justify-center px-6 text-center">
          <p className="font-mono text-sm text-zinc-800 tracking-wide">
            Preparing resume...
          </p>
          <p className="mt-1.5 text-xs text-zinc-500">
            Reduced motion is enabled
          </p>
        </div>
      )}

      {/* Failsafe error state */}
      {phase === 'error' && (
        <div className="relative mx-auto w-full min-h-[180px] rounded-t-md paper-grain shadow-[0_12px_32px_rgba(0,0,0,0.08)] border-x border-t border-black/[0.08] flex flex-col items-center justify-center px-6 py-6 text-center">
          <p className="font-mono text-sm text-zinc-900 font-semibold">
            Unable to load resume preview
          </p>
          <p className="mt-1.5 text-xs text-zinc-600 max-w-[280px]">
            {errorMessage || 'The resume image took too long to respond.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-1.5 rounded-full bg-zinc-900 hover:bg-black text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Retry
            </button>
            {pdfHref && (
              <a
                href={pdfHref}
                download
                className="px-4 py-1.5 rounded-full bg-zinc-100 hover:bg-[#ffd84d] text-zinc-900 text-xs font-medium border border-black/[0.08] transition-colors"
              >
                Download PDF
              </a>
            )}
          </div>
        </div>
      )}

      {/* Progressive paper/resume sheet feeding upward as keys are pressed */}
      {showSheet && !(reducedMotion && phase === 'loading') && (
        <div
          className={[
            'relative z-10 w-full aspect-[1600/2071] rounded-t-md overflow-hidden bg-[#fdfcf9] paper-grain',
            'shadow-[0_16px_40px_rgba(0,0,0,0.12)] border-x border-t border-black/[0.08]',
            reducedMotion
              ? 'translate-y-0'
              : phase === 'revealing' || phase === 'revealed'
                ? 'transition-transform duration-300 ease-out will-change-transform'
                : 'transition-transform duration-150 ease-out will-change-transform',
          ].join(' ')}
          style={{ transform: `translateY(${translatePercent}%)` }}
          aria-live="polite"
        >
          {resumeReady && resumeSrc && (
            <img
              src={resumeSrc}
              alt={resumeAlt || 'Resume'}
              className="w-full h-full object-contain object-top block select-none bg-white"
              draggable={false}
            />
          )}

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.08)_100%)]"
            aria-hidden="true"
          />
        </div>
      )}
    </div>
  )
}
