import * as THREE from 'three'
import { getSoftSprite } from './sprite.ts'
import { NEUTRAL_MOTION, easeMotion, type MoodMotion } from './mood.ts'

const COUNT = 240

export interface Wisps {
  points: THREE.Points
  material: THREE.PointsMaterial
  update: (time: number) => void
  /** The mood's pace: speed, how in-step the motes are, and how low they hang. Eases in. */
  setMotion: (motion: MoodMotion) => void
}

export function createWisps(): Wisps {
  const positions = new Float32Array(COUNT * 3)
  const bases = new Float32Array(COUNT * 3)
  const phases = new Float32Array(COUNT)
  const speeds = new Float32Array(COUNT)

  for (let i = 0; i < COUNT; i++) {
    const x = (Math.random() * 2 - 1) * 6.5
    const y = 0.35 + Math.random() * 3.9
    const z = (Math.random() * 2 - 1) * 3.5
    bases[i * 3] = x
    bases[i * 3 + 1] = y
    bases[i * 3 + 2] = z
    phases[i] = Math.random() * Math.PI * 2
    speeds[i] = 0.15 + Math.random() * 0.4
    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const material = new THREE.PointsMaterial({
    color: 0xa5b4ff,
    // Soft round motes, not hard squares: these drift in front of the pictures.
    map: getSoftSprite(),
    size: 0.09,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.3,
    alphaTest: 0.02,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false

  // Each mote advances its own phase, so a change of pace never makes it jump.
  const phase = new Float32Array(phases)
  const motion: MoodMotion = { ...NEUTRAL_MOTION }
  let motionGoal: MoodMotion = NEUTRAL_MOTION

  return {
    points,
    material,
    update(passed: number) {
      easeMotion(motion, motionGoal, Math.min(passed * 1.2, 1))
      // In step (`order`): speeds drawn toward one shared pace, loops drawn tighter.
      const spread = 1 - 0.35 * motion.order
      for (let i = 0; i < COUNT; i++) {
        phase[i] += passed * motion.drift * (speeds[i] + (0.35 - speeds[i]) * motion.order)
        const s = phase[i]
        positions[i * 3] = bases[i * 3] + Math.sin(s * 0.5) * 0.5 * spread
        positions[i * 3 + 1] = Math.max(0.15, bases[i * 3 + 1] + motion.sag + Math.sin(s) * 0.45 * spread)
        positions[i * 3 + 2] = bases[i * 3 + 2] + Math.cos(s * 0.7) * 0.5 * spread
      }
      geometry.attributes.position.needsUpdate = true
    },
    setMotion(m: MoodMotion) {
      motionGoal = m
    },
  }
}