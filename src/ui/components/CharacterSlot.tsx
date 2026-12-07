import { slotImage, SLOT_EMOJI, type Slot } from '../../assets/characters/slots'

export function CharacterSlot({ slot, size = 72 }: { slot: Slot; size?: number }) {
  const src = slotImage(slot)
  if (src) return <img className="character" src={src} alt="" width={size} height={size} />
  return (
    <span className="character character-emoji" style={{ fontSize: size * 0.8, width: size, height: size }} aria-hidden>
      {SLOT_EMOJI[slot]}
    </span>
  )
}
