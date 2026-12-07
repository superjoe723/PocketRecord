import { useEffect, useState } from 'react'
import {
  currentSubscription,
  disablePush,
  enablePush,
  readPushState,
  showTestNotification,
  subscriptionCode,
  type PushState,
} from '../../push/push'

/** D-021: weekly record reminder (Sunday night), sent by a scheduled GitHub workflow. */
export function NotificationPanel() {
  const [state, setState] = useState<PushState | 'loading'>('loading')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    void (async () => {
      const s = await readPushState().catch((): PushState => 'unsupported')
      const sub = s === 'on' ? await currentSubscription().catch(() => null) : null
      if (!alive) return
      setState(s)
      if (sub) setCode(subscriptionCode(sub))
    })()
    return () => {
      alive = false
    }
  }, [])

  const turnOn = () => {
    setBusy(true)
    setMessage('')
    enablePush()
      .then((sub) => {
        setCode(subscriptionCode(sub))
        setState('on')
      })
      .catch((e: unknown) => {
        const reason = e instanceof Error ? e.message : ''
        if (reason === 'denied') setState('denied')
        else if (reason === 'dismissed') setMessage('알림 허용을 누르지 않았어요. 다시 눌러 주세요.')
        else setMessage('알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요.')
      })
      .finally(() => setBusy(false))
  }

  const turnOff = async () => {
    setBusy(true)
    await disablePush().catch(() => undefined)
    setCode('')
    setState('off')
    setBusy(false)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setMessage('알림 코드를 복사했어요. 메신저로 보내 주세요.')
    } catch {
      setMessage('복사가 안 되면 아래 칸을 길게 눌러 전체 선택 후 복사해 주세요.')
    }
  }

  return (
    <section className="card" aria-label="알림">
      <h2>기록 알림</h2>
      {state === 'loading' && <p className="hint">확인하는 중…</p>}
      {state === 'unsupported' && (
        <p className="hint" data-testid="push-unsupported">
          알림은 홈 화면에 추가한 앱에서만 켤 수 있어요.
        </p>
      )}
      {state === 'denied' && (
        <p className="hint">알림이 꺼져 있어요. 아이폰 설정 → 알림 → 찡이 용돈에서 알림을 허용해 주세요.</p>
      )}
      {state === 'off' && (
        <>
          <p className="hint">매주 일요일 밤 9시쯤 기록하라고 우사기가 알려 줘요.</p>
          <button type="button" className="button secondary" disabled={busy} onClick={turnOn}>
            주 1회 기록 알림 켜기
          </button>
        </>
      )}
      {state === 'on' && (
        <>
          <div className="kv">
            <span>상태</span>
            <b>켜짐 · 매주 일요일 밤 9시쯤</b>
          </div>
          <p className="hint">처음 켰다면 아래 알림 코드를 복사해서 보내 주세요. 등록된 뒤부터 알림이 와요.</p>
          <textarea className="code-box" readOnly value={code} rows={3} aria-label="알림 코드" />
          <button type="button" className="button secondary" onClick={() => void copy()}>
            알림 코드 복사
          </button>
          <button type="button" className="button secondary" onClick={() => void showTestNotification()}>
            테스트 알림 보기
          </button>
          <button type="button" className="button small" disabled={busy} onClick={() => void turnOff()}>
            알림 끄기
          </button>
        </>
      )}
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
    </section>
  )
}
