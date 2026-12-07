// Imported by the generated service worker (vite.config.ts → workbox.importScripts).
// iOS revokes push permission if a push shows nothing, so every push always shows a notification.
/* eslint-disable */
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch (e) {
    data = {}
  }
  const title = data.title || '찡이 용돈'
  const body = data.body || '이번 주 쓴 돈 기록했어? 🐰'
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'weekly-reminder' }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const w of wins) if ('focus' in w) return w.focus()
      return self.clients.openWindow(self.registration.scope)
    })(),
  )
})
