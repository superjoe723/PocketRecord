import { slotImage } from '../../assets/characters/slots'
import { CharacterSlot } from '../components/CharacterSlot'

/** FN-12 / V6: in a browser tab the app is locked; only the install steps are shown. */
export function InstallGuide() {
  const hero = slotImage('welcome')
  return (
    <main className="screen install-guide">
      {hero ? <img className="hero" src={hero} alt="" /> : <CharacterSlot slot="home" size={96} />}
      <h1>홈 화면에 추가해 주세요</h1>
      <p>
        용돈기입장은 <b>홈 화면 앱</b>으로 써야 기록이 안전하게 남아요. 이 화면(브라우저)에서는 기록할 수 없어요.
      </p>
      <ol className="steps">
        <li>
          <b>Safari</b>로 이 주소를 열어요. (카카오톡 등에서 열었다면 ‘Safari로 열기’를 눌러요)
        </li>
        <li>
          화면 아래의 <b>공유 버튼</b>
          <span className="share-icon" aria-hidden>
            {' '}
            ⬆︎
          </span>
          을 눌러요.
        </li>
        <li>
          목록에서 <b>‘홈 화면에 추가’</b>를 눌러요. ‘웹 앱으로 열기’가 보이면 켜 두세요.
        </li>
        <li>
          오른쪽 위 <b>‘추가’</b>를 누른 뒤, 홈 화면의 <b>용돈기입장</b> 아이콘으로 열어요.
        </li>
      </ol>
    </main>
  )
}
