import { slotImage, SLOT_EMOJI } from '../../assets/characters/slots'

/** Home decoration: Usagi walks back and forth across a small meadow strip. */
export function WalkingUsagi() {
  const src = slotImage('walk')
  return (
    <div className="walk-strip" aria-hidden data-testid="walking-usagi">
      <div className="walker">
        {src ? (
          <img src={src} alt="" width={64} height={64} />
        ) : (
          <span className="walker-emoji">{SLOT_EMOJI.walk}</span>
        )}
      </div>
    </div>
  )
}
