import Dexie, { type Table } from 'dexie'
import { registerSW } from 'virtual:pwa-register'
import './style.css'

// ---------------------------------------------------------------------------
// M0 probe: answers the open questions from docs/04_build_and_release.md
//   R1  Does IndexedDB survive on a home-screen PWA (and for how many days)?
//   R2  Can an installed PWA export a file (navigator.share with files)?
//   V6  Are Safari-tab storage and installed-app storage separate?
//   D0  Do production and /dev/ builds coexist on the same origin?
// ---------------------------------------------------------------------------

interface Visit {
  id?: number
  ts: number
  mode: string
  online: boolean
  swControlled: boolean
}
interface MetaRow {
  key: string
  value: unknown
}

class ProbeDB extends Dexie {
  visits!: Table<Visit, number>
  meta!: Table<MetaRow, string>
  constructor() {
    super(__DB_NAME__)
    this.version(1).stores({ visits: '++id, ts', meta: 'key' })
  }
}

const db = new ProbeDB()
const LS_VISITS = `${__DB_NAME__}:visits`
const LS_FIRST = `${__DB_NAME__}:first`

const kst = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  dateStyle: 'short',
  timeStyle: 'medium',
})
const fmt = (ts: number | undefined) => (ts ? kst.format(new Date(ts)) : '-')

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

// --- state ------------------------------------------------------------------
const diag: Array<[string, string, ('ok' | 'warn' | 'bad')?]> = []
const events: string[] = []
let visitsCache: Visit[] = []
let preparedFile: File | null = null
let persistInfo = { before: 'n/a', after: 'n/a', usage: 'n/a', quota: 'n/a' }
let reportText = ''

const log = (msg: string) => {
  events.push(`${fmt(Date.now())}  ${msg}`)
  render()
}

const detectMode = () => {
  const nav = navigator as Navigator & { standalone?: boolean }
  const standalone = window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  return standalone ? 'standalone' : 'browser-tab'
}

// --- storage ----------------------------------------------------------------
async function recordVisit(): Promise<void> {
  const mode = detectMode()
  const visit: Visit = {
    ts: Date.now(),
    mode,
    online: navigator.onLine,
    swControlled: !!navigator.serviceWorker?.controller,
  }
  await db.visits.add(visit)
  const first = await db.meta.get('firstWriteAt')
  if (!first) await db.meta.put({ key: 'firstWriteAt', value: visit.ts })

  // localStorage mirror, to compare persistence behaviour with IndexedDB.
  try {
    const list: Visit[] = JSON.parse(localStorage.getItem(LS_VISITS) ?? '[]')
    list.push(visit)
    localStorage.setItem(LS_VISITS, JSON.stringify(list))
    if (!localStorage.getItem(LS_FIRST)) localStorage.setItem(LS_FIRST, String(visit.ts))
  } catch (e) {
    events.push(`localStorage error: ${String(e)}`)
  }
}

async function requestPersist(): Promise<void> {
  const s = navigator.storage
  if (!s) {
    persistInfo = { before: 'storage API 없음', after: 'storage API 없음', usage: 'n/a', quota: 'n/a' }
    return
  }
  persistInfo.before = s.persisted ? String(await s.persisted()) : 'persisted() 없음'
  persistInfo.after = s.persist ? String(await s.persist()) : 'persist() 없음'
  if (s.estimate) {
    const est = await s.estimate()
    persistInfo.usage = `${est.usage ?? 0} B`
    persistInfo.quota = est.quota ? `${Math.round(est.quota / 1024 / 1024)} MB` : 'n/a'
  }
}

async function collect(): Promise<void> {
  visitsCache = await db.visits.orderBy('ts').toArray()
  const first = (await db.meta.get('firstWriteAt'))?.value as number | undefined
  const lsFirst = Number(localStorage.getItem(LS_FIRST) ?? 0) || undefined
  const lsCount = (() => {
    try {
      return (JSON.parse(localStorage.getItem(LS_VISITS) ?? '[]') as Visit[]).length
    } catch {
      return -1
    }
  })()
  const mode = detectMode()
  const now = Date.now()
  const days = (t?: number) => (t ? ((now - t) / 86_400_000).toFixed(2) + '일' : '-')
  const byMode = (m: string) => visitsCache.filter((v) => v.mode === m).length
  const nav = navigator as Navigator & { standalone?: boolean }
  const canShareFiles = preparedFile && typeof navigator.canShare === 'function' ? navigator.canShare({ files: [preparedFile] }) : false

  diag.length = 0
  diag.push(
    ['실행 모드', mode, mode === 'standalone' ? 'ok' : 'warn'],
    ['설치 게이트(V6) 판정', mode === 'standalone' ? '통과(설치 앱)' : '차단 대상(브라우저 탭)', mode === 'standalone' ? 'ok' : 'warn'],
    ['navigator.standalone', String(nav.standalone)],
    ['display-mode: standalone', String(window.matchMedia('(display-mode: standalone)').matches)],
    ['빌드 / 기준 경로', `${__BUILD_TIME__} / ${import.meta.env.BASE_URL}`],
    ['DB 이름', __DB_NAME__],
    ['시간대', Intl.DateTimeFormat().resolvedOptions().timeZone],
    ['화면', `${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio}x`],
    ['온라인', String(navigator.onLine), navigator.onLine ? undefined : 'warn'],
    ['Service Worker 지원', String('serviceWorker' in navigator)],
    ['SW가 이 페이지 제어 중', String(!!navigator.serviceWorker?.controller), navigator.serviceWorker?.controller ? 'ok' : 'warn'],
    ['persisted() (요청 전)', persistInfo.before],
    ['persist() 요청 결과', persistInfo.after, persistInfo.after === 'true' ? 'ok' : 'warn'],
    ['저장소 사용량 / 쿼터', `${persistInfo.usage} / ${persistInfo.quota}`],
    ['IndexedDB 첫 기록', fmt(first)],
    ['IndexedDB 첫 기록 후 경과', days(first), 'ok'],
    ['IndexedDB 방문 수', `${visitsCache.length} (standalone ${byMode('standalone')} / tab ${byMode('browser-tab')})`],
    ['localStorage 첫 기록 후 경과', days(lsFirst)],
    ['localStorage 방문 수', String(lsCount)],
    ['navigator.share 존재', String(typeof navigator.share === 'function')],
    ['canShare({files})', String(canShareFiles), canShareFiles ? 'ok' : 'warn'],
    ['User-Agent', navigator.userAgent],
  )
}

// --- export / import -----------------------------------------------------------
async function prepareFile(): Promise<void> {
  const payload = {
    app: 'pocketrecord-probe',
    format: 1,
    exportedAt: new Date().toISOString(),
    visits: await db.visits.orderBy('ts').toArray(),
  }
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  preparedFile = new File([JSON.stringify(payload, null, 2)], `pocketrecord-probe-${stamp}.json`, { type: 'application/json' })
}

// NOTE: no `await` before navigator.share(): iOS Safari requires it to be called
// synchronously inside the tap handler. The file is prepared ahead of time.
function onShare(): void {
  const file = preparedFile
  if (!file) return log('공유 실패: 파일이 아직 준비되지 않음')
  const can = typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : false
  log(`canShare({files}) = ${can}`)
  if (!can || typeof navigator.share !== 'function') return log('공유 불가 → "대체 다운로드" 버튼으로 시험하세요')
  navigator
    .share({ files: [file], title: 'pocketrecord probe backup' })
    .then(() => {
      log('share() 완료 (사용자가 저장/전송을 선택함)')
      return db.meta.put({ key: 'lastShareAt', value: Date.now() })
    })
    .catch((e: unknown) => {
      const err = e as { name?: string; message?: string }
      log(`share() 실패: ${err.name ?? ''} ${err.message ?? ''}`.trim())
    })
}

function onDownload(): void {
  if (!preparedFile) return log('다운로드 실패: 파일 준비 안 됨')
  const url = URL.createObjectURL(preparedFile)
  const a = document.createElement('a')
  a.href = url
  a.download = preparedFile.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  log('<a download> 클릭함 — 파일 앱/다운로드에 저장됐는지 직접 확인하세요')
}

async function onImport(file: File): Promise<void> {
  try {
    const data = JSON.parse(await file.text()) as { app?: string; visits?: unknown[] }
    if (data.app !== 'pocketrecord-probe' || !Array.isArray(data.visits)) throw new Error('형식이 올바르지 않음')
    log(`가져오기 읽기 성공: ${file.name}, 방문 기록 ${data.visits.length}건 (현재 데이터는 바꾸지 않음)`)
  } catch (e) {
    log(`가져오기 실패: ${String(e)}`)
  }
}

// --- report ------------------------------------------------------------------------
function buildReport(): string {
  const lines = ['[PocketRecord M0 probe report]', `생성: ${fmt(Date.now())} (KST)`, '']
  for (const [k, v] of diag) lines.push(`${k}: ${v}`)
  lines.push('', '[최근 방문 20건]')
  for (const v of visitsCache.slice(-20)) lines.push(`${fmt(v.ts)} | ${v.mode} | online=${v.online} | sw=${v.swControlled}`)
  lines.push('', '[이벤트 로그]', ...events.slice(-40))
  return lines.join('\n')
}

async function onCopy(): Promise<void> {
  reportText = buildReport()
  try {
    await navigator.clipboard.writeText(reportText)
    log('결과를 클립보드에 복사함')
  } catch (e) {
    log(`복사 실패(${String(e)}) → 아래 상자의 글자를 길게 눌러 직접 복사하세요`)
  }
  render()
}

// --- render ------------------------------------------------------------------------
function render(): void {
  const app = document.getElementById('app')!
  reportText = buildReport()
  const rows = diag
    .map(([k, v, c]) => `<div class="row"><span class="k">${escapeHtml(k)}</span><span class="v ${c ?? ''}">${escapeHtml(v)}</span></div>`)
    .join('')
  const visitRows = visitsCache
    .slice(-8)
    .reverse()
    .map((v) => `<div class="row"><span class="k">${escapeHtml(fmt(v.ts))}</span><span class="v">${v.mode} · online ${v.online} · sw ${v.swControlled}</span></div>`)
    .join('')
  app.innerHTML = `
    <h1>용돈기입장 프로브 <span class="tag">M0</span></h1>
    <p class="sub">시험용 화면입니다. 실제 앱이 아니며 지출 데이터는 저장하지 않습니다.</p>

    <section class="card"><h2>진단</h2>${rows}</section>

    <section class="card"><h2>최근 방문 (이 저장소 기준)</h2>${visitRows || '<p class="sub">없음</p>'}</section>

    <section class="card">
      <h2>파일 내보내기 / 가져오기</h2>
      <button id="btn-share">공유 시트로 저장 (share)</button>
      <button id="btn-dl" class="secondary">대체 다운로드 (a download)</button>
      <label class="sub">가져오기 시험 (읽기만 함)</label>
      <input id="file-in" type="file" accept="application/json,.json" />
    </section>

    <section class="card">
      <h2>저장소 요청</h2>
      <button id="btn-persist" class="secondary">persist() 다시 요청</button>
      <button id="btn-refresh" class="secondary">진단 새로고침</button>
    </section>

    <section class="card">
      <h2>결과 보내기</h2>
      <button id="btn-copy">결과 복사</button>
      <textarea id="report" readonly>${escapeHtml(reportText)}</textarea>
    </section>

    <section class="card"><h2>이벤트 로그</h2><div class="log">${escapeHtml(events.slice(-30).join('\n'))}</div></section>
  `
  document.getElementById('btn-share')!.addEventListener('click', onShare)
  document.getElementById('btn-dl')!.addEventListener('click', onDownload)
  document.getElementById('btn-copy')!.addEventListener('click', () => void onCopy())
  document.getElementById('btn-persist')!.addEventListener('click', () => void refresh(true))
  document.getElementById('btn-refresh')!.addEventListener('click', () => void refresh(false))
  document.getElementById('file-in')!.addEventListener('change', (ev) => {
    const f = (ev.target as HTMLInputElement).files?.[0]
    if (f) void onImport(f)
  })
}

async function refresh(askPersist: boolean): Promise<void> {
  if (askPersist) await requestPersist()
  await prepareFile()
  await collect()
  render()
}

// --- boot --------------------------------------------------------------------------
async function boot(): Promise<void> {
  registerSW({
    immediate: true,
    onRegisteredSW: (url) => log(`SW 등록됨: ${url}`),
    onOfflineReady: () => log('오프라인 사용 준비 완료'),
    onRegisterError: (e) => log(`SW 등록 오류: ${String(e)}`),
  })
  log(`시작: 모드=${detectMode()}, online=${navigator.onLine}`)
  try {
    await recordVisit()
    await requestPersist()
    await prepareFile()
    await collect()
  } catch (e) {
    log(`초기화 오류: ${String(e)}`)
  }
  render()
}

void boot()
