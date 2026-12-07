import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { useApp } from '../../app/AppContext'
import { db } from '../../data/db'
import { exportData, importData, markBackedUp } from '../../data/repo'
import { backupFileName, parseBackup, serializeBackup, type BackupData } from '../../domain/backup'
import { todayKst } from '../../domain/month'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { backupStatus } from './Home'

interface Pending {
  data: BackupData
  exportedAt: string
}

export function BackupPanel() {
  const { meta, notify } = useApp()
  // Prepared ahead of time: on iOS, navigator.share() must run synchronously in the tap handler.
  const prepared = useLiveQuery(async () => {
    const data = await exportData(db)
    return data ? { text: serializeBackup(data, Date.now()), name: backupFileName(todayKst()) } : null
  }, [])
  const file = useMemo(
    () => (prepared ? new File([prepared.text], prepared.name, { type: 'application/json' }) : null),
    [prepared],
  )
  const [fallback, setFallback] = useState(false)
  const [showPaste, setShowPaste] = useState(false)
  const [pasted, setPasted] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const status = backupStatus(meta.lastBackupAt)

  const done = async () => {
    await markBackedUp(db)
    setFallback(false)
    notify('백업했어요')
  }

  const download = (f: File) => {
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }

  const onExport = () => {
    if (!file) return
    const canShareFiles =
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    if (canShareFiles) {
      navigator
        .share({ files: [file], title: '용돈기입장 백업' })
        .then(() => done())
        .catch((e: unknown) => {
          if ((e as { name?: string })?.name === 'AbortError') notify('백업을 취소했어요')
          else {
            download(file)
            setFallback(true)
          }
        })
      return
    }
    download(file)
    setFallback(true)
  }

  const readBackup = (text: string) => {
    const result = parseBackup(text)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors([])
    setPending({ data: result.data, exportedAt: result.exportedAt })
  }

  return (
    <section className="card backup">
      <h2>백업</h2>
      <p className={`backup-status ${status.warn ? 'warn' : ''}`} data-testid="backup-status">
        {status.warn ? '⚠️ ' : '💾 '}
        {status.text}
      </p>
      {status.warn && (
        <p className="hint">기록은 이 아이폰 안에만 있어요. 한 달에 한 번은 백업 파일을 저장해 두세요.</p>
      )}
      <button type="button" className="button primary" disabled={!file} onClick={onExport}>
        백업 파일 내보내기
      </button>

      {fallback && prepared && (
        <div className="fallback">
          <p>
            파일이 저장됐다면 <b>백업 완료</b>를 눌러 주세요. 저장되지 않았다면 아래 내용을 모두 복사해 메모 앱 등에
            붙여 넣어 보관하세요.
          </p>
          <textarea readOnly value={prepared.text} aria-label="백업 내용" onFocus={(e) => e.currentTarget.select()} />
          <div className="row-buttons">
            <button
              type="button"
              className="button secondary"
              onClick={() =>
                navigator.clipboard
                  ?.writeText(prepared.text)
                  .then(() => notify('복사했어요'))
                  .catch(() => notify('복사하지 못했어요. 상자를 길게 눌러 복사해 주세요'))
              }
            >
              내용 복사
            </button>
            <button type="button" className="button primary" onClick={() => void done()}>
              백업 완료
            </button>
          </div>
        </div>
      )}

      <label className="button secondary file-button">
        백업 파일 가져오기
        <input
          type="file"
          accept="application/json,.json"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) readBackup(await f.text())
          }}
        />
      </label>
      <button type="button" className="link-button" onClick={() => setShowPaste((v) => !v)}>
        복사해 둔 내용으로 가져오기 {showPaste ? '▲' : '▼'}
      </button>
      {showPaste && (
        <div className="fallback">
          <textarea
            aria-label="백업 내용 붙여넣기"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder="백업 내용을 붙여 넣으세요"
          />
          <button
            type="button"
            className="button secondary"
            disabled={!pasted.trim()}
            onClick={() => readBackup(pasted)}
          >
            이 내용으로 가져오기
          </button>
        </div>
      )}
      {errors.length > 0 && (
        <div className="error" role="alert">
          가져올 수 없는 파일이에요.
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="hint">백업 파일은 암호화되지 않아요. 안전한 곳에 보관하세요.</p>

      {pending && (
        <ConfirmDialog
          title="백업 가져오기"
          confirmLabel="덮어쓰기"
          danger
          onCancel={() => setPending(null)}
          onConfirm={async () => {
            const p = pending
            setPending(null)
            await importData(db, p.data, p.exportedAt, todayKst())
            setPasted('')
            setShowPaste(false)
            notify('백업을 가져왔어요')
          }}
        >
          지금 앱의 기록이 모두 지워지고 백업 파일의 내용으로 바뀌어요.
          <br />
          (내역 {pending.data.transactions.length}건
          {pending.exportedAt
            ? `, ${new Date(pending.exportedAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })} 백업`
            : ''}
          )
        </ConfirmDialog>
      )}
    </section>
  )
}
