export const SOUND_FILES = {
  strike: [
    '/sounds/typewriter-key-1.mp3',
    '/sounds/typewriter-key-2.mp3',
    '/sounds/typewriter-key-3.mp3',
  ],
  space: ['/sounds/typewriter-space.mp3'],
  return: ['/sounds/typewriter-bell.mp3'],
  thunk: ['/sounds/typewriter-space.mp3', '/sounds/typewriter-key-1.mp3'],
}

let sharedAudioCtx = null

export function createAudioContext() {
  try {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx()
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {})
    }
    return sharedAudioCtx
  } catch {
    return null
  }
}

async function fetchAndDecode(ctx, url) {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') || ''
    if (contentType.includes('text/html')) return null
    const arrayBuffer = await res.arrayBuffer()
    return await ctx.decodeAudioData(arrayBuffer)
  } catch {
    return null
  }
}

/**
 * Fetches and decodes all sound files once into AudioBuffers.
 * Missing or invalid files resolve silently without breaking typing.
 */
export async function loadSounds(ctx) {
  const bank = {
    strike: [],
    space: [],
    return: [],
    thunk: [],
  }
  if (!ctx) return bank

  try {
    const entries = Object.entries(SOUND_FILES)
    await Promise.all(
      entries.map(async ([type, urls]) => {
        const decoded = await Promise.all(urls.map((url) => fetchAndDecode(ctx, url)))
        bank[type] = decoded.filter(Boolean)
      }),
    )
  } catch {
    // Silent fallback
  }

  return bank
}

/**
 * Plays a decoded AudioBuffer using a fresh source node so rapid typing never clips.
 */
export function playSound(ctx, bank, type, muted = false) {
  if (muted || !ctx || !bank) return

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const candidates = bank[type]
    if (!candidates || candidates.length === 0) return

    const buffer = candidates[Math.floor(Math.random() * candidates.length)]
    if (!buffer) return

    const source = ctx.createBufferSource()
    source.buffer = buffer
    if (type === 'strike') {
      source.playbackRate.value = 0.95 + Math.random() * 0.1
    }

    source.connect(ctx.destination)
    source.start(0)
  } catch {
    // Ignore audio playback errors
  }
}
