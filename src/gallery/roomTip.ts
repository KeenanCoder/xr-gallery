import * as THREE from 'three'
import type { Room } from './hall.ts'

const worksText = (room: Room) => `${room.works.length} work${room.works.length === 1 ? '' : 's'}`

const WHITE = new THREE.Color(0xffffff)
const MIN_LUMINANCE = 0.4

/** The accent for the dark room bar: unchanged if it is bright enough, else lightened until it is. */
export function showOnDark(accent: string): string {
  const c = new THREE.Color(accent)
  const luminance = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  if (luminance < MIN_LUMINANCE) c.lerp(WHITE, (MIN_LUMINANCE - luminance) / (1 - luminance))
  return `#${c.getHexString()}`
}

/** Keep the card this far from the screen's sides (px). */
const EDGE = 8

/**
 * The small card that names a room when you point at its dot in the room bar. It replaces the
 * browser's own tooltip, and its colour follows the mood (`--room-accent`, set in main.ts).
 *
 * Mouse and keyboard only: on a touch screen a tap already goes to the room, and a card would stay
 * behind. Screen readers get the same words from the dot's own label, so the card is hidden to them.
 */
export function createRoomTip(bar: HTMLElement) {
  const el = document.createElement('div')
  el.className = 'room-tip'
  el.setAttribute('aria-hidden', 'true')
  const kicker = document.createElement('div')
  kicker.className = 'room-tip-kicker'
  const name = document.createElement('div')
  name.className = 'room-tip-name'
  const count = document.createElement('div')
  count.className = 'room-tip-count'
  el.append(kicker, name, count)
  bar.appendChild(el)

  function show(dot: HTMLElement, room: Room) {
    kicker.textContent = room.name ? `Room ${room.number}` : ''
    name.textContent = room.name ?? `Room ${room.number}`
    count.textContent = worksText(room)
    // Centred on the dot, but kept on the screen.
    const half = el.offsetWidth / 2
    const barLeft = bar.getBoundingClientRect().left + bar.clientLeft
    const centre = barLeft + dot.offsetLeft + dot.offsetWidth / 2
    const kept = Math.max(EDGE + half, Math.min(window.innerWidth - EDGE - half, centre))
    el.style.left = `${kept - barLeft}px`
    el.classList.add('showing')
  }
  const hide = () => el.classList.remove('showing')
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide()
  })

  return {
    attach(dot: HTMLElement, room: Room, label: string) {
      dot.setAttribute('aria-label', `${label}, ${worksText(room)}`)
      dot.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch') show(dot, room)
      })
      dot.addEventListener('pointerleave', hide)
      dot.addEventListener('focus', () => {
        if (dot.matches(':focus-visible')) show(dot, room)
      })
      dot.addEventListener('blur', hide)
    },
  }
}
