// Character image slots (Q8, D0-6). To use your own images, put files named
// home / saved / empty / settings / welcome (.png .jpg .jpeg .webp .gif .svg) in this folder.
// Missing files fall back to the emoji below. Remove the files to go back to emoji.
export type Slot = 'home' | 'saved' | 'empty' | 'settings' | 'welcome'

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
}

export function slotImage(slot: Slot): string | undefined {
  const key = Object.keys(files).find((k) => k.replace(/^\.\//, '').replace(/\.[^.]+$/, '') === slot)
  return key ? files[key] : undefined
}
