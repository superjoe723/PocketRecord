import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import {
  addCategory,
  moveCategory,
  removeCategory,
  sortCategories,
  unarchiveCategory,
  updateCategory,
} from '../../data/repo'
import type { Category, Kind } from '../../domain/types'
import { ConfirmDialog } from '../components/ConfirmDialog'

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function CategoryManager({ onBack }: { onBack: () => void }) {
  const { notify } = useApp()
  const [kind, setKind] = useState<Kind>('expense')
  const [editing, setEditing] = useState<{ id: number; name: string; icon: string } | null>(null)
  const [newName, setNewName] = useState('')
  const [newIcon, setNewIcon] = useState('')
  const [removing, setRemoving] = useState<Category | null>(null)
  const [error, setError] = useState('')
  const cats = useLiveQuery(() => db.categories.where('kind').equals(kind).toArray(), [kind], [])
  const usage = useLiveQuery(async () => {
    const counts = new Map<number, number>()
    await db.transactions.each((t) => counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1))
    return counts
  }, [])
  const active = sortCategories(cats.filter((c) => !c.archived))
  const ed = editing
  const hidden = sortCategories(cats.filter((c) => c.archived))

  const run = async (fn: () => Promise<unknown>) => {
    try {
      setError('')
      await fn()
      return true
    } catch (e) {
      setError(errorText(e))
      return false
    }
  }

  return (
    <main className="screen categories">
      <div className="subheader">
        <button type="button" className="link-button" onClick={onBack}>
          ‹ 설정
        </button>
        <h1>카테고리 관리</h1>
      </div>
      <div className="segmented" role="tablist" aria-label="종류">
        <button type="button" role="tab" aria-selected={kind === 'expense'} onClick={() => setKind('expense')}>
          지출
        </button>
        <button type="button" role="tab" aria-selected={kind === 'income'} onClick={() => setKind('income')}>
          수입
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <section className="card">
        <ul className="cat-list">
          {active.map((c, i) =>
            ed && ed.id === c.id ? (
              <li key={c.id} className="cat-edit">
                <input
                  aria-label="아이콘"
                  className="icon-input"
                  value={ed.icon}
                  maxLength={8}
                  onChange={(e) => setEditing({ ...ed, icon: e.target.value })}
                />
                <input
                  aria-label="이름"
                  value={ed.name}
                  maxLength={12}
                  onChange={(e) => setEditing({ ...ed, name: e.target.value })}
                />
                <button
                  type="button"
                  className="button small primary"
                  onClick={async () => {
                    if (await run(() => updateCategory(db, c.id!, ed.name, ed.icon))) setEditing(null)
                  }}
                >
                  저장
                </button>
                <button type="button" className="button small secondary" onClick={() => setEditing(null)}>
                  취소
                </button>
              </li>
            ) : (
              <li key={c.id}>
                <span className="cat-name" onClick={() => setEditing({ id: c.id!, name: c.name, icon: c.icon })}>
                  {c.icon} {c.name}
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${c.name} 위로`}
                  disabled={i === 0}
                  onClick={() => void run(() => moveCategory(db, c.id!, -1))}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${c.name} 아래로`}
                  disabled={i === active.length - 1}
                  onClick={() => void run(() => moveCategory(db, c.id!, 1))}
                >
                  ▼
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${c.name} 수정`}
                  onClick={() => setEditing({ id: c.id!, name: c.name, icon: c.icon })}
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${c.name} 삭제`}
                  onClick={() => setRemoving(c)}
                >
                  🗑
                </button>
              </li>
            ),
          )}
        </ul>
        <form
          className="cat-add"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await run(() => addCategory(db, kind, newName, newIcon))) {
              setNewName('')
              setNewIcon('')
            }
          }}
        >
          <input
            aria-label="새 아이콘"
            className="icon-input"
            placeholder="🏷️"
            value={newIcon}
            maxLength={8}
            onChange={(e) => setNewIcon(e.target.value)}
          />
          <input
            aria-label="새 카테고리 이름"
            placeholder="새 카테고리"
            value={newName}
            maxLength={12}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="button small primary">
            추가
          </button>
        </form>
      </section>

      {hidden.length > 0 && (
        <section className="card">
          <h2>숨긴 카테고리</h2>
          <p className="hint">내역이 남아 있어 숨김 처리된 카테고리예요. 지난 내역과 통계에는 그대로 보여요.</p>
          <ul className="cat-list">
            {hidden.map((c) => (
              <li key={c.id}>
                <span className="cat-name muted">
                  {c.icon} {c.name}
                </span>
                <button
                  type="button"
                  className="button small secondary"
                  onClick={() => void run(() => unarchiveCategory(db, c.id!))}
                >
                  다시 보이기
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {removing && (
        <ConfirmDialog
          title={`‘${removing.name}’ 삭제`}
          confirmLabel={usage?.get(removing.id!) ? '숨기기' : '삭제'}
          danger
          onCancel={() => setRemoving(null)}
          onConfirm={async () => {
            const target = removing
            setRemoving(null)
            await run(async () => {
              const result = await removeCategory(db, target.id!)
              notify(result === 'archived' ? `‘${target.name}’을(를) 숨겼어요` : `‘${target.name}’을(를) 삭제했어요`)
            })
          }}
        >
          {usage?.get(removing.id!)
            ? `이 카테고리로 기록한 내역이 ${usage.get(removing.id!)}건 있어서 목록에서 숨기기만 해요. 지난 내역과 통계는 그대로 남아요.`
            : '이 카테고리로 기록한 내역이 없어 바로 삭제돼요.'}
        </ConfirmDialog>
      )}
    </main>
  )
}
