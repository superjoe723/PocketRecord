import { registerSW } from 'virtual:pwa-register'

let updateSW: ((reload?: boolean) => Promise<void>) | undefined
let updateWaiting = false
let isBusy: () => boolean = () => false

/** The app reports whether an input sheet is open; updates never interrupt input. */
export const setBusyCheck = (fn: () => boolean) => {
  isBusy = fn
}

/**
 * registerType 'prompt': a new version waits. It is applied when the app goes to the
 * background with no sheet open, so it takes effect on the next launch/return.
 */
export function initPwa(): void {
  if (!('serviceWorker' in navigator)) return
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateWaiting = true
    },
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && updateWaiting && !isBusy()) {
      updateWaiting = false
      void updateSW?.(true)
    }
  })
}

/** Asks the browser not to evict our storage. Returns null when unsupported. */
export async function requestPersist(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persist) return null
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return null
  }
}
