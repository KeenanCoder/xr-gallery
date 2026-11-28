import * as THREE from 'three'

/**
 * The soft round mote used by every particle system in the hall. A PointsMaterial with no map
 * draws hard squares, and 240 of them in front of the pictures read as dead pixels rather than
 * as dust in the light. One texture, shared by the dust, the walkway ribbons and the wisps.
 */
let sprite: THREE.CanvasTexture | null = null

export function getSoftSprite(): THREE.CanvasTexture {
  if (sprite) return sprite
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.5)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.userData.shared = true
  sprite = tex
  return tex
}
