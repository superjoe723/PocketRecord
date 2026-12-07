const BYPASS_KEY = 'pocketrecord:browser-bypass'

/** True when launched from the home screen (installed PWA). */
export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true
}

/** V6: developer/test bypass of the install gate with ?browser=1 (kept for the tab session). */
export function isBrowserBypass(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get('browser') === '1') sessionStorage.setItem(BYPASS_KEY, '1')
    return sessionStorage.getItem(BYPASS_KEY) === '1'
  } catch {
    return false
  }
}
