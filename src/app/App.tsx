import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../data/db'
import { getMeta, runClosing } from '../data/repo'
import type { Transaction } from '../domain/types'
import { setBusyCheck } from '../pwa'
import { CharacterSlot } from '../ui/components/CharacterSlot'
import { FaceBurst } from '../ui/components/FaceBurst'
import { FirstUse } from '../ui/screens/FirstUse'
import { History } from '../ui/screens/History'
import { Home } from '../ui/screens/Home'
import { InputSheet } from '../ui/screens/InputSheet'
import { InstallGuide } from '../ui/screens/InstallGuide'
import { Settings } from '../ui/screens/Settings'
import { Stats } from '../ui/screens/Stats'
import { AppContext, type AppContextValue, type NotifyOptions, type Tab } from './AppContext'
import { isBrowserBypass, isStandalone } from './env'
import { useToday } from './useToday'

const UNDO_MS = 5000 // Q9

export function App() {
  const [allowed] = useState(() => isStandalone() || isBrowserBypass())
  return (
    <>
      <FaceBurst />
      {allowed ? <Main /> : <InstallGuide />}
    </>
  )
}

function Main() {
  const today = useToday()
  const meta = useLiveQuery(() => getMeta(db), [])

  // FN-06: close finished months at start, on return to foreground and when the day changes.
  useEffect(() => {
    if (meta?.firstMonth) void runClosing(db, today)
  }, [today, meta?.firstMonth])

  if (!meta) return <main className="screen" />
  if (!meta.firstMonth) return <FirstUse today={today} />
  return <Shell today={today} meta={meta} />
}

interface Snack {
  id: number
  message: string
  options?: NotifyOptions
}

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'home', label: '홈', icon: '🏠' },
  { key: 'history', label: '내역', icon: '📒' },
  { key: 'stats', label: '통계', icon: '📊' },
  { key: 'settings', label: '설정', icon: '⚙️' },
]

function Shell({ today, meta }: Pick<AppContextValue, 'today' | 'meta'>) {
  const [tab, setTabState] = useState<Tab>('home')
  const [sheet, setSheet] = useState<{ tx?: Transaction } | null>(null)
  const [snack, setSnack] = useState<Snack | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const sheetOpen = useRef(false)

  useEffect(() => {
    sheetOpen.current = sheet !== null
  }, [sheet])
  useEffect(() => setBusyCheck(() => sheetOpen.current), [])

  const clearSnack = useCallback(() => {
    window.clearTimeout(timer.current)
    setSnack(null)
  }, [])

  const notify = useCallback((message: string, options?: NotifyOptions) => {
    window.clearTimeout(timer.current)
    setSnack({ id: Date.now(), message, options })
    timer.current = window.setTimeout(() => setSnack(null), UNDO_MS)
  }, [])

  // FN-10: moving to another screen dismisses the undo offer.
  const setTab = useCallback(
    (t: Tab) => {
      setTabState((prev) => {
        if (prev !== t) clearSnack()
        return t
      })
    },
    [clearSnack],
  )

  const value = useMemo<AppContextValue>(
    () => ({ today, meta, tab, setTab, openInput: (tx) => setSheet({ tx }), notify }),
    [today, meta, tab, setTab, notify],
  )

  return (
    <AppContext.Provider value={value}>
      <div className="app">
        {tab === 'home' && <Home />}
        {tab === 'history' && <History />}
        {tab === 'stats' && <Stats />}
        {tab === 'settings' && <Settings />}

        <button type="button" className="fab" aria-label="기록하기" onClick={() => setSheet({})}>
          +
        </button>

        {snack && (
          <div className="snackbar" role="status" key={snack.id}>
            {snack.options?.slot && <CharacterSlot slot={snack.options.slot} size={32} />}
            <span>{snack.message}</span>
            {snack.options?.undo && (
              <button
                type="button"
                className="snackbar-action"
                onClick={async () => {
                  const undo = snack.options?.undo
                  clearSnack()
                  await undo?.()
                }}
              >
                되돌리기
              </button>
            )}
          </div>
        )}

        <nav className="tabbar" aria-label="메뉴">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={tab === t.key ? 'active' : ''}
              aria-current={tab === t.key ? 'page' : undefined}
              onClick={() => setTab(t.key)}
            >
              <span aria-hidden>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>

        {sheet && <InputSheet key={sheet.tx?.id ?? 'new'} tx={sheet.tx} onClose={() => setSheet(null)} />}
      </div>
    </AppContext.Provider>
  )
}
