import type { Category } from '../domain/types'

// Q6, Q7 defaults.
export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  ...[
    ['식비', '🍚'],
    ['카페·간식', '☕'],
    ['쇼핑', '🛍️'],
    ['교통', '🚌'],
    ['문화·취미', '🎬'],
    ['미용', '💄'],
    ['선물·경조사', '🎁'],
    ['기타', '📦'],
  ].map(([name, icon], order) => ({ kind: 'expense' as const, name, icon, order, archived: false })),
  ...[
    ['선물', '💝'],
    ['환급', '💸'],
    ['기타 수입', '💰'],
  ].map(([name, icon], order) => ({ kind: 'income' as const, name, icon, order, archived: false })),
]
