// Character image slots (Q8, D0-6, D-018, D-019). To use your own images, put files named after a slot
// (.png .jpg .jpeg .webp .gif .svg) in this folder. A missing file falls back to another slot, then to emoji.
export type Slot = 'home' | 'saved' | 'empty' | 'settings' | 'welcome' | 'first' | 'over' | 'stats' | 'walk' | 'face'

const files = import.meta.glob<string>('./*.{png,jpg,jpeg,webp,gif,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const SLOT_EMOJI: Record<Slot, string> = {
  home: '🐰',
  saved: '🥕',
  empty: '🐰',
  settings: '🐰',
  welcome: '🐰',
  first: '🐰',
  over: '🐰',
  stats: '🐰',
  walk: '🐰',
  face: '🐰',
}

const FALLBACK: Partial<Record<Slot, Slot>> = { first: 'home', over: 'home', stats: 'empty', walk: 'settings' }

/** The slot's own file, without fallback. */
export function ownImage(slot: Slot): string | undefined {
  const key = Object.keys(files).find((k) => k.replace(/^\.\//, '').replace(/\.[^.]+$/, '') === slot)
  return key ? files[key] : undefined
}

export function slotImage(slot: Slot): string | undefined {
  const fb = FALLBACK[slot]
  return ownImage(slot) ?? (fb ? ownImage(fb) : undefined)
}
