import { createContext, useContext } from 'react'
import type { Slot } from '../assets/characters/slots'
import type { Meta, Transaction } from '../domain/types'

export type Tab = 'home' | 'history' | 'stats' | 'settings'

export interface NotifyOptions {
  undo?: () => Promise<void> | void
  slot?: Slot
}

export interface AppContextValue {
  today: string
  meta: Meta
  tab: Tab
  setTab: (tab: Tab) => void
  openInput: (tx?: Transaction) => void
  notify: (message: string, options?: NotifyOptions) => void
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp outside AppContext')
  return ctx
}
