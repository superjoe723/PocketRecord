import { useEffect, useState } from 'react'
import { todayKst } from '../domain/month'

/**
 * Today's date in Korea time. Re-evaluated when the app returns to the foreground and
 * every minute, because an installed PWA can stay resumed in memory for days.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => todayKst())
  useEffect(() => {
    const update = () => setToday(todayKst())
    const onVisible = () => {
      if (document.visibilityState === 'visible') update()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', update)
    window.addEventListener('pageshow', update)
    const timer = window.setInterval(update, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', update)
      window.removeEventListener('pageshow', update)
      window.clearInterval(timer)
    }
  }, [])
  return today
}
