// Weekly record reminder (D-021). Run by .github/workflows/reminder.yml.
// Secrets: VAPID_PRIVATE_KEY, PUSH_SUBSCRIPTION (one or more codes from 설정 → 기록 알림, separated by spaces/newlines).
import { readFileSync } from 'node:fs'
import webpush from 'web-push'

const config = JSON.parse(readFileSync(new URL('../src/push/push.config.json', import.meta.url), 'utf8'))
const privateKey = (process.env.VAPID_PRIVATE_KEY ?? '').trim()
const codes = (process.env.PUSH_SUBSCRIPTION ?? '').split(/[\s,]+/).filter(Boolean)

if (codes.length === 0) {
  console.log('::notice::PUSH_SUBSCRIPTION secret is not set yet. Nothing to send.')
  process.exit(0)
}
if (!privateKey) {
  console.log('::error::VAPID_PRIVATE_KEY secret is missing.')
  process.exit(1)
}

const messages = [
  '이번 주 쓴 돈 기록했어? 🐰',
  '우사기가 기다려요! 이번 주 용돈 기록하러 가요 🥕',
  '일주일 동안 쓴 돈, 잊기 전에 적어 둬요 🐰',
]
const payload = JSON.stringify({ title: '찡이 용돈', body: messages[Math.floor(Math.random() * messages.length)] })
const options = {
  vapidDetails: { subject: config.subject, publicKey: config.vapidPublicKey, privateKey },
  TTL: 60 * 60 * 24,
}

let failed = false
for (const [i, code] of codes.entries()) {
  let sub
  try {
    sub = JSON.parse(Buffer.from(code, 'base64url').toString('utf8'))
  } catch {
    console.log(`::error::Subscription #${i + 1} is not a valid 알림 코드.`)
    failed = true
    continue
  }
  try {
    const res = await webpush.sendNotification(sub, payload, options)
    console.log(`Subscription #${i + 1}: sent (${res.statusCode})`)
  } catch (err) {
    failed = true
    if (err.statusCode === 404 || err.statusCode === 410) {
      console.log(
        `::error::Subscription #${i + 1} expired (${err.statusCode}). 앱에서 알림을 다시 켜고 새 알림 코드를 등록하세요.`,
      )
    } else {
      console.log(`::error::Subscription #${i + 1} failed: ${err.statusCode ?? ''} ${err.body ?? err.message}`)
    }
  }
}
process.exit(failed ? 1 : 0)
