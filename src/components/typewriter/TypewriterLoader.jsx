import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { CarriageRail } from './CarriageRail'
import { preloadImage } from './imageLoader'
import {
  buildKeyboardLayout,
  charToKeyCode,
  indexKeysByCode,
} from './keyboardLayout'
import { PaperStage } from './PaperStage'
import {
  createAudioContext,
  loadSounds,
  playSound as playAudioBuffer,
} from './soundEngine'
import { TypewriterKeyboard } from './TypewriterKeyboard'

const MAX_COLS = 26

function getPrefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const TypewriterLoader = forwardRef(function TypewriterLoader(
  {
    trigger = false,
    resumeSrc,
    resumeAlt = 'Resume',
    pdfHref,
    name = 'HARSHITH',
    soundEnabled = true,
    minLoadingMs = 1200,
    maxLoadingMs = 8000,
    showControls = true,
    onComplete,
  },
  ref,
) {
  const layout = useMemo(() => buildKeyboardLayout(), [])
  const keyMap = useMemo(() => indexKeysByCode(layout), [layout])

  const [reducedMotion, setReducedMotion] = useState(getPrefersReducedMotion)
  const [phase, setPhase] = useState('idle') // 'idle' | 'loading' | 'revealing' | 'revealed' | 'error'
  const [cursorCol, setCursorCol] = useState(0)
  const [platenTicks, setPlatenTicks] = useState(0)
  const [activeKeys, setActiveKeys] = useState(() => new Set())
  const [isStriking, setIsStriking] = useState(false)
  const [isReturning, setIsReturning] = useState(false)
  const [feedProgress, setFeedProgress] = useState(0)
  const [resumeReady, setResumeReady] = useState(false)
  const [resolvedResumeSrc, setResolvedResumeSrc] = useState(resumeSrc || pdfHref || '')
  const [errorMessage, setErrorMessage] = useState(null)
  const [localMuted, setLocalMuted] = useState(false)

  const effectiveMuted = reducedMotion || !soundEnabled || localMuted

  const audioCtxRef = useRef(null)
  const soundBankRef = useRef(null)
  const soundsLoadingRef = useRef(false)

  const rafRef = useRef(null)
  const revealTimerRef = useRef(null)
  const strikeTimerRef = useRef(null)
  const returnTimerRef = useRef(null)
  const keyTimersRef = useRef(new Map())

  const runIdRef = useRef(0)
  const imageLoadedRef = useRef(false)
  const imageErrorRef = useRef(null)
  const skippedRef = useRef(false)
  const mutedRef = useRef(effectiveMuted)
  const prevTriggerRef = useRef(false)
  const postRevealColRef = useRef(0)

  useEffect(() => {
    mutedRef.current = effectiveMuted
  }, [effectiveMuted])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  const clearAllTimers = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current)
      revealTimerRef.current = null
    }
    if (strikeTimerRef.current) {
      clearTimeout(strikeTimerRef.current)
      strikeTimerRef.current = null
    }
    if (returnTimerRef.current) {
      clearTimeout(returnTimerRef.current)
      returnTimerRef.current = null
    }
    for (const timer of keyTimersRef.current.values()) {
      clearTimeout(timer)
    }
    keyTimersRef.current.clear()
  }, [])

  useEffect(() => clearAllTimers, [clearAllTimers])

  const ensureAudioReady = useCallback(() => {
    if (reducedMotion) return
    if (!audioCtxRef.current) {
      audioCtxRef.current = createAudioContext()
    } else if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }

    if (audioCtxRef.current && !soundBankRef.current && !soundsLoadingRef.current) {
      soundsLoadingRef.current = true
      loadSounds(audioCtxRef.current)
        .then((bank) => {
          soundBankRef.current = bank
        })
        .catch(() => {})
        .finally(() => {
          soundsLoadingRef.current = false
        })
    }
  }, [reducedMotion])

  const playSound = useCallback(
    (type) => {
      if (reducedMotion) return
      playAudioBuffer(audioCtxRef.current, soundBankRef.current, type, mutedRef.current)
    },
    [reducedMotion],
  )

  const triggerCarriageReturn = useCallback(() => {
    setIsReturning(true)
    setCursorCol(0)
    setPlatenTicks((t) => t + 1)
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current)
    returnTimerRef.current = setTimeout(() => setIsReturning(false), 220)
  }, [])

  const animateKeyPress = useCallback((code) => {
    if (!code) return
    setActiveKeys((prev) => {
      const next = new Set(prev)
      next.add(code)
      return next
    })

    const existing = keyTimersRef.current.get(code)
    if (existing) clearTimeout(existing)

    const timer = setTimeout(() => {
      setActiveKeys((prev) => {
        if (!prev.has(code)) return prev
        const next = new Set(prev)
        next.delete(code)
        return next
      })
      keyTimersRef.current.delete(code)
    }, 110)

    keyTimersRef.current.set(code, timer)

    setIsStriking(true)
    if (strikeTimerRef.current) clearTimeout(strikeTimerRef.current)
    strikeTimerRef.current = setTimeout(() => setIsStriking(false), 150)
  }, [])

  /**
   * Handles interactive key presses after reveal (pointer click or physical keyboard).
   * Plays sound, animates the key, and slides the shuttle along the rail bar without printing text.
   */
  const pressKey = useCallback(
    (code) => {
      const keyDef = keyMap.get(code)
      if (!keyDef) return

      ensureAudioReady()
      animateKeyPress(code)

      if (keyDef.code === 'Enter') {
        playSound('return')
        postRevealColRef.current = 0
        triggerCarriageReturn()
        return
      }

      if (keyDef.code === 'Backspace') {
        playSound(keyDef.soundType)
        postRevealColRef.current = Math.max(0, postRevealColRef.current - 1)
        setCursorCol(postRevealColRef.current)
        return
      }

      if (keyDef.soundType === 'thunk') {
        playSound('thunk')
        return
      }

      playSound(keyDef.soundType)
      if (postRevealColRef.current + 1 >= MAX_COLS) {
        playSound('return')
        postRevealColRef.current = 0
        triggerCarriageReturn()
      } else {
        postRevealColRef.current += 1
        setCursorCol(postRevealColRef.current)
      }
    },
    [animateKeyPress, ensureAudioReady, keyMap, playSound, triggerCarriageReturn],
  )

  const finishAndReveal = useCallback(
    (runId) => {
      if (runId !== runIdRef.current) return
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }

      postRevealColRef.current = 0
      setCursorCol(0)
      setFeedProgress(1)

      if (reducedMotion) {
        setPhase('revealed')
        onComplete?.()
        return
      }

      setPhase('revealing')
      setPlatenTicks((t) => t + 4)

      revealTimerRef.current = setTimeout(() => {
        if (runId !== runIdRef.current) return
        setPhase('revealed')
        onComplete?.()
      }, 320)
    },
    [onComplete, reducedMotion],
  )

  const runTypingLoop = useCallback(
    (runId, startTime) => {
      const word = (name || 'HARSHITH').trim() || 'HARSHITH'
      let col = 0
      let charIndex = 0
      let pendingSpace = false
      let nextStepAt = startTime + 110

      const tick = (now) => {
        if (runId !== runIdRef.current) return
        const elapsed = now - startTime

        if (imageErrorRef.current) {
          setPhase('error')
          setErrorMessage(imageErrorRef.current)
          return
        }

        if (elapsed >= maxLoadingMs && !imageLoadedRef.current) {
          setPhase('error')
          setErrorMessage('Resume image took too long to load.')
          return
        }

        if (reducedMotion) {
          if (imageLoadedRef.current && (elapsed >= minLoadingMs || skippedRef.current)) {
            finishAndReveal(runId)
            return
          }
          rafRef.current = requestAnimationFrame(tick)
          return
        }

        if (skippedRef.current) {
          if (imageLoadedRef.current) {
            finishAndReveal(runId)
            return
          }
          rafRef.current = requestAnimationFrame(tick)
          return
        }

        if (now >= nextStepAt) {
          if (pendingSpace) {
            if (imageLoadedRef.current && elapsed >= minLoadingMs) {
              animateKeyPress('Enter')
              playSound('return')
              col = 0
              triggerCarriageReturn()
              finishAndReveal(runId)
              return
            }

            if (col + 1 + word.length <= MAX_COLS) {
              animateKeyPress('Space')
              playSound('space')
              col += 1
              setCursorCol(col)
              pendingSpace = false
              charIndex = 0
              nextStepAt = now + 80 + Math.random() * 20
            } else {
              animateKeyPress('Enter')
              playSound('return')
              col = 0
              triggerCarriageReturn()
              pendingSpace = false
              charIndex = 0
              nextStepAt = now + 150
            }
          } else {
            if (charIndex === 0 && col + word.length > MAX_COLS) {
              animateKeyPress('Enter')
              playSound('return')
              col = 0
              triggerCarriageReturn()
              nextStepAt = now + 140
            } else {
              const ch = word[charIndex]
              const code = charToKeyCode(ch)
              const keyDef = code ? keyMap.get(code) : null

              if (code) animateKeyPress(code)
              playSound(keyDef?.soundType || 'strike')

              col += 1
              setCursorCol(col)
              const nextFeed = Math.min(0.92, 0.08 + (elapsed / Math.max(1, minLoadingMs)) * 0.84)
              setFeedProgress(nextFeed)
              setPlatenTicks((t) => t + 1)

              charIndex += 1
              if (charIndex >= word.length) {
                pendingSpace = true
              }
              nextStepAt = now + 80 + Math.random() * 20
            }
          }
        }

        rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
    },
    [
      animateKeyPress,
      finishAndReveal,
      keyMap,
      maxLoadingMs,
      minLoadingMs,
      name,
      playSound,
      reducedMotion,
      triggerCarriageReturn,
    ],
  )

  const start = useCallback(() => {
    clearAllTimers()
    const runId = runIdRef.current + 1
    runIdRef.current = runId

    ensureAudioReady()

    imageLoadedRef.current = false
    imageErrorRef.current = null
    skippedRef.current = false
    postRevealColRef.current = 0

    const sourceToLoad = resumeSrc || pdfHref

    setPhase('loading')
    setCursorCol(0)
    setPlatenTicks(0)
    setIsReturning(false)
    setFeedProgress(0.08)
    setResumeReady(false)
    setResolvedResumeSrc(sourceToLoad || '')
    setErrorMessage(null)

    preloadImage(sourceToLoad)
      .then((img) => {
        if (runId !== runIdRef.current) return
        if (img?.src) {
          setResolvedResumeSrc(img.src)
        }
        setResumeReady(true)
        imageLoadedRef.current = true
        if (skippedRef.current) {
          finishAndReveal(runId)
        }
      })
      .catch((err) => {
        if (runId !== runIdRef.current) return
        imageErrorRef.current = err?.message || 'Failed to load resume image.'
      })

    runTypingLoop(runId, performance.now())
  }, [clearAllTimers, ensureAudioReady, finishAndReveal, pdfHref, resumeSrc, runTypingLoop])

  useImperativeHandle(ref, () => ({ start }), [start])

  useEffect(() => {
    if (!trigger || trigger === prevTriggerRef.current) return undefined
    const frame = requestAnimationFrame(() => {
      prevTriggerRef.current = trigger
      start()
    })
    return () => cancelAnimationFrame(frame)
  }, [trigger, start])

  useEffect(() => {
    if (phase !== 'revealed') return undefined

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (!keyMap.has(e.code)) return
      if (e.code === 'Space' || e.code === 'Slash') {
        e.preventDefault()
      }
      pressKey(e.code)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [keyMap, phase, pressKey])

  const handleSkip = () => {
    if (phase !== 'loading') return
    skippedRef.current = true
    if (imageLoadedRef.current) {
      finishAndReveal(runIdRef.current)
    }
  }

  const handleToggleMute = () => {
    ensureAudioReady()
    setLocalMuted((m) => !m)
  }

  if (phase === 'idle') {
    return null
  }

  return (
    <section
      className="relative w-full max-w-[380px] mx-auto pt-1 pb-2 flex flex-col items-center"
      aria-label="Resume typewriter viewer"
    >
      {showControls && (
        <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1 py-1 mb-2.5">
          <div className="flex items-center gap-2">
            {phase === 'error' && (
              <span className="font-mono text-xs text-zinc-500 font-medium tracking-wide uppercase">
                Error
              </span>
            )}

            {phase === 'loading' && (
              <button
                type="button"
                onClick={handleSkip}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors cursor-pointer"
              >
                Skip
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            {pdfHref && (
              <a
                href={pdfHref}
                download="Harshith-Medichelme-Resume.pdf"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-zinc-900 hover:bg-black text-white text-xs font-medium shadow-xs transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                Download PDF
              </a>
            )}

            {!reducedMotion && (
              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={effectiveMuted}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer"
              >
                {effectiveMuted ? 'Sound: Off' : 'Sound: On'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Typewriter stage */}
      <div className="relative w-full flex flex-col items-center">
        <PaperStage
          phase={phase}
          feedProgress={feedProgress}
          resumeReady={resumeReady}
          resumeSrc={resolvedResumeSrc}
          resumeAlt={resumeAlt}
          pdfHref={pdfHref}
          errorMessage={errorMessage}
          reducedMotion={reducedMotion}
          onRetry={start}
        />

        {/* Beige typewriter body housing the platen, horizontal rail bar + shuttle, and keyboard */}
        <div className="relative z-20 w-full rounded-xl p-1.5 sm:p-2 bg-[linear-gradient(180deg,#f8f5ee_0%,#efe9dc_58%,#dfd7c5_100%)] border border-[#cfc6b2] shadow-[0_14px_30px_rgba(0,0,0,0.11),0_2.5px_0_#d3ccb9,inset_0_1px_0_#ffffff] flex flex-col gap-1.5">
          <CarriageRail
            cursorCol={cursorCol}
            platenTicks={platenTicks}
            isStriking={isStriking}
            isReturning={isReturning}
            reducedMotion={reducedMotion}
            showCursor={phase === 'loading'}
          />

          <TypewriterKeyboard
            layout={layout}
            activeKeys={activeKeys}
            onKeyPress={pressKey}
            interactive={phase === 'revealed'}
          />
        </div>
      </div>
    </section>
  )
})
