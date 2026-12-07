import { useEffect } from 'react'
import { ownImage } from '../../assets/characters/slots'

const PER_TAP = 7
const MAX_LIVE = 70
const DURATION = 1100

/** Every touch pours little Usagi faces out of the touched point. Purely decorative: never blocks input. */
export function FaceBurst() {
  useEffect(() => {
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const layer = document.createElement('div')
    layer.className = 'burst-layer'
    layer.setAttribute('aria-hidden', 'true')
    document.body.appendChild(layer)
    const face = ownImage('face')

    const onDown = (e: PointerEvent) => {
      if (layer.childElementCount > MAX_LIVE) return
      for (let i = 0; i < PER_TAP; i++) {
        const el = document.createElement(face ? 'img' : 'span')
        el.className = 'burst-face'
        if (face && el instanceof HTMLImageElement) el.src = face
        else el.textContent = '🐰'
        const size = 22 + Math.random() * 18
        el.style.width = el.style.height = `${size}px`
        el.style.left = `${e.clientX - size / 2}px`
        el.style.top = `${e.clientY - size / 2}px`
        layer.appendChild(el)

        // Simple projectile: up/outwards burst, then gravity pulls the faces down.
        const vx = (Math.random() - 0.5) * 260
        const vy = -(120 + Math.random() * 200)
        const g = 900
        const spin = (Math.random() - 0.5) * 540
        const steps = 10
        const frames: Keyframe[] = []
        for (let s = 0; s <= steps; s++) {
          const t = ((DURATION / 1000) * s) / steps
          const x = vx * t
          const y = vy * t + 0.5 * g * t * t
          frames.push({
            transform: `translate(${x}px, ${y}px) rotate(${spin * (s / steps)}deg) scale(${s === 0 ? 0.4 : 1})`,
            opacity: s < steps * 0.6 ? 1 : 1 - (s - steps * 0.6) / (steps * 0.4),
          })
        }
        const anim = el.animate(frames, { duration: DURATION, easing: 'linear', fill: 'forwards' })
        anim.onfinish = () => el.remove()
      }
    }
    document.addEventListener('pointerdown', onDown, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', onDown)
      layer.remove()
    }
  }, [])
  return null
}
