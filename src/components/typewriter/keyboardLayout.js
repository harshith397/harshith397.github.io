/**
 * Builds the 5-row typewriter keyboard layout as pure data.
 * Each key carries { code, label, width, soundType }.
 */
export function buildKeyboardLayout() {
  const row1 = [
    { code: 'Digit1', label: '1', width: 1, soundType: 'strike' },
    { code: 'Digit2', label: '2', width: 1, soundType: 'strike' },
    { code: 'Digit3', label: '3', width: 1, soundType: 'strike' },
    { code: 'Digit4', label: '4', width: 1, soundType: 'strike' },
    { code: 'Digit5', label: '5', width: 1, soundType: 'strike' },
    { code: 'Digit6', label: '6', width: 1, soundType: 'strike' },
    { code: 'Digit7', label: '7', width: 1, soundType: 'strike' },
    { code: 'Digit8', label: '8', width: 1, soundType: 'strike' },
    { code: 'Digit9', label: '9', width: 1, soundType: 'strike' },
    { code: 'Digit0', label: '0', width: 1, soundType: 'strike' },
    { code: 'Minus', label: '-', width: 1, soundType: 'strike' },
    { code: 'Backspace', label: 'BACK', width: 1.7, soundType: 'thunk' },
  ]

  const row2 = [
    { code: 'Tab', label: 'TAB', width: 1.85, soundType: 'thunk' },
    ...'QWERTYUIOP'.split('').map((ch) => ({
      code: `Key${ch}`,
      label: ch,
      width: 1,
      soundType: 'strike',
    })),
  ]

  const row3 = [
    { code: 'CapsLock', label: 'LOCK', width: 1.9, soundType: 'thunk' },
    ...'ASDFGHJKL'.split('').map((ch) => ({
      code: `Key${ch}`,
      label: ch,
      width: 1,
      soundType: 'strike',
    })),
    { code: 'Enter', label: 'RETURN', width: 2.2, soundType: 'return' },
  ]

  const row4 = [
    { code: 'ShiftLeft', label: 'SHIFT', width: 2.0, soundType: 'thunk' },
    ...'ZXCVBNM'.split('').map((ch) => ({
      code: `Key${ch}`,
      label: ch,
      width: 1,
      soundType: 'strike',
    })),
    { code: 'Comma', label: ',', width: 1, soundType: 'strike' },
    { code: 'Period', label: '.', width: 1, soundType: 'strike' },
    { code: 'Slash', label: '/', width: 1, soundType: 'strike' },
    { code: 'ShiftRight', label: 'SHIFT', width: 2.0, soundType: 'thunk' },
  ]

  const row5 = [
    { code: 'Space', label: '', width: 7.4, soundType: 'space' },
  ]

  return [row1, row2, row3, row4, row5]
}

const SYMBOL_TO_CODE = {
  ' ': 'Space',
  '-': 'Minus',
  '[': 'BracketLeft',
  ']': 'BracketRight',
  ';': 'Semicolon',
  ',': 'Comma',
  '.': 'Period',
  '/': 'Slash',
}

export function charToKeyCode(char) {
  if (!char) return null
  const upper = char.toUpperCase()
  if (upper >= 'A' && upper <= 'Z') return `Key${upper}`
  if (upper >= '0' && upper <= '9') return `Digit${upper}`
  return SYMBOL_TO_CODE[char] ?? null
}

export function indexKeysByCode(layout) {
  const map = new Map()
  for (const row of layout) {
    for (const key of row) {
      map.set(key.code, key)
    }
  }
  return map
}
