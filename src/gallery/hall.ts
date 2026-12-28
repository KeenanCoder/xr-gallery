import * as THREE from 'three'
import data from '../data/first-light.json'
import { FRAME_BORDER, GALLERY, ringShape, type ArtworkConfig } from './artwork.ts'
import { preparedThumbUrl } from './textureCache.ts'

/**
 * The First Light exhibition hall: the works and rooms in src/data/first-light.json.
 * One room is built at a time, so a phone only ever holds one room's textures.
 */

export interface Work {
  id: string
  no: number
  title: string
  titleKo: string | null
  student: string
  completedBy: string | null
  /** Shown exactly as the participant made it, with no AI completion (#101). */
  original?: boolean
  image: string
  thumb: string
  aspect: number
}

export interface Room {
  number: number
  name: string | null
  works: Work[]
}

export const EXHIBITION = data.exhibition
export const ROOMS: Room[] = data.rooms as Room[]
export const WORK_COUNT = ROOMS.reduce((n, r) => n + r.works.length, 0)
/** The cover work: index.html shows it before the hall loads, and the hall opens around it. */
export const HERO_WORK_ID: string | null =
  ROOMS.flatMap((r) => r.works).find((w) => w.no === (data as { hero?: number }).hero)?.id ?? null

export function roomLabel(room: Room): string {
  return room.name ? `Room ${room.number} · ${room.name}` : `Room ${room.number}`
}

export function roomIndexOfWork(id: string): number {
  return ROOMS.findIndex((r) => r.works.some((w) => w.id === id))
}

// Usable wall spans, leaving the corners and the open front clear.
const BACK_SPAN = 16 // x from -8 to 8
const SIDE_FRONT = 3.4 // z where the side walls' hang starts, near the entrance
const SIDE_BACK = -5.2 // z where it ends, near the back corners

function hangHeight(n: number): number {
  if (n === 1) return 2.7
  if (n <= 4) return 2.1
  return 1.75
}

/** How many works go on [left, back, right]. Side walls carry equal counts so the room reads symmetric. */
function splitWalls(n: number): [number, number, number] {
  if (n <= 5) return [0, n, 0]
  const side = Math.floor(n * 0.3)
  return [side, n - 2 * side, side]
}

/** Centres along a wall of `span` metres for pieces of the given widths, plus a scale if they do not fit. */
function spread(widths: number[], span: number): { centers: number[]; scale: number } {
  const k = widths.length
  let scale = 1
  let sum = widths.reduce((a, b) => a + b, 0)
  const minGap = 0.45
  if (sum + minGap * (k + 1) > span) {
    scale = (span - minGap * (k + 1)) / sum
    sum *= scale
  }
  const gap = Math.min(1.5, (span - sum) / (k + 1))
  const total = sum + gap * (k - 1)
  let at = -total / 2
  const centers: number[] = []
  for (const w of widths) {
    centers.push(at + (w * scale) / 2)
    at += w * scale + gap
  }
  return { centers, scale }
}

/** Placement for each work in a room, in walking order: left wall front-to-back, back wall, right wall back-to-front. */
export function layoutRoom(room: Room): ArtworkConfig[] {
  const n = room.works.length
  const baseH = hangHeight(n)
  const [nl, nb] = splitWalls(n)
  const left = room.works.slice(0, nl)
  const back = room.works.slice(nl, nl + nb)
  const right = room.works.slice(nl + nb)
  const label = roomLabel(room)
  const out: ArtworkConfig[] = []

  const sideSpan = SIDE_FRONT - SIDE_BACK
  const sideMid = (SIDE_FRONT + SIDE_BACK) / 2

  function push(w: Work, wall: 'left' | 'back' | 'right', along: number, scale: number) {
    const height = baseH * scale
    const width = height * w.aspect
    out.push({
      id: w.id,
      type: 'artwork',
      title: w.title,
      titleKo: w.titleKo,
      artist: w.student,
      student: w.student,
      completedBy: w.completedBy,
      original: w.original === true,
      description: w.original
        ? `Original work by ${w.student}`
        : w.completedBy
          ? `Completed by ${w.completedBy}`
          : '',
      no: w.no,
      image: w.image,
      thumb: w.thumb,
      room: room.number,
      roomLabel: label,
      wall,
      width,
      height,
      y: Math.max(1.75, 0.75 + height / 2),
      ...(wall === 'back' ? { x: along } : { z: along }),
    })
  }

  // Wide works shrink to fit their wall, but a wall's works all share one scale.
  const layoutWall = (works: Work[], span: number) =>
    spread(works.map((w) => baseH * w.aspect), span)

  const l = layoutWall(left, sideSpan)
  // Left wall runs from the entrance (high z) toward the back (low z).
  left.forEach((w, i) => push(w, 'left', sideMid - l.centers[i], l.scale))
  const b = layoutWall(back, BACK_SPAN)
  back.forEach((w, i) => push(w, 'back', b.centers[i], b.scale))
  const r = layoutWall(right, sideSpan)
  // Right wall runs from the back toward the entrance.
  right.forEach((w, i) => push(w, 'right', sideMid + r.centers[i], r.scale))
  return out
}

// The room's title board: one size in every room, however long the name is.
const BOARD_W = 5.2
const BOARD_H = 0.76
const BOARD_RIM = 0.035 // the raised border, inside the board's size
const RIM_DEPTH = 0.06 // how far the border stands off the wall
const BOARD_DEPTH = 0.04 // the face sits a little behind the border
const RAIL_BOTTOM = GALLERY.H - 0.375 // under the picture rail (addRail in main.ts)

// A classic gallery serif, the kind printed on museum title walls. Only fonts already on the
// visitor's device: a web font would cost a download, and the canvas could draw before it arrived.
// Palatino Linotype / Book Antiqua ship with Windows, Palatino with macOS and iOS, URW Palladio
// with most Linux; Georgia is the fallback everywhere else.
const SIGN_SERIF = "'Palatino Linotype', 'Book Antiqua', Palatino, 'URW Palladio L', Georgia, serif"
const SIGN_TOP_PX = 70
const SIGN_NAME_PX = 142
const SIGN_LINE_GAP = 40 // between the top line and the name's capitals
const SIGN_RAISE = 10 // up a little, to leave room for the tails of g and y
const SIGN_TEXT_MAX = 0.9 // of the board's width
const signTopFont = `700 ${SIGN_TOP_PX}px ${SIGN_SERIF}`
const signNameFont = (px: number) => `italic 700 ${px}px ${SIGN_SERIF}`

/** Half way between the picture rail and the tallest frame on the back wall, so the board never touches either. */
function boardHeight(room: Room): number {
  const tops = layoutRoom(room)
    .filter((w) => w.wall === 'back')
    .map((w) => (w.y ?? 0) + (w.height ?? 0) / 2 + FRAME_BORDER)
  return (RAIL_BOTTOM + Math.max(...tops)) / 2
}

/** The room's title board on the back wall: "FIRST LIGHT · ROOM 3" over the room's name. */
export function createRoomSign(room: Room): THREE.Mesh {
  const cw = 2048
  const ch = Math.round((cw * BOARD_H) / BOARD_W)
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const exhibition = EXHIBITION.toUpperCase()
  const topLine = room.name ? `${exhibition}  ·  ROOM ${room.number}` : exhibition
  const name = room.name ?? `Room ${room.number}`

  // Centre the two lines by their capitals, so the space above and below is the same in every room.
  ctx.font = signTopFont
  const topCap = ctx.measureText('H').actualBoundingBoxAscent
  ctx.font = signNameFont(SIGN_NAME_PX)
  const nameCap = ctx.measureText('H').actualBoundingBoxAscent
  const topBaseline = (ch - topCap - SIGN_LINE_GAP - nameCap) / 2 + topCap - SIGN_RAISE
  const nameBaseline = topBaseline + SIGN_LINE_GAP + nameCap

  ctx.font = signTopFont
  ctx.letterSpacing = '22px'
  // Letter spacing also follows the last letter: shift by half of it to stay centred.
  ctx.fillText(topLine, cw / 2 + 11, topBaseline)
  ctx.letterSpacing = '2px'
  ctx.font = signNameFont(SIGN_NAME_PX)
  // The board never grows, so a name too long for it (or a wider fallback font) is set smaller.
  const fit = Math.min(1, (cw * SIGN_TEXT_MAX) / ctx.measureText(name).width)
  if (fit < 1) ctx.font = signNameFont(Math.floor(SIGN_NAME_PX * fit))
  ctx.fillText(name, cw / 2, nameBaseline)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const wallZ = -GALLERY.D / 2
  const textZ = BOARD_DEPTH + 0.005
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD_W, BOARD_H),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1, depthWrite: false }),
  )
  mesh.position.set(0, boardHeight(room), wallZ + textZ)
  mesh.name = 'room-sign'

  // The board: matte like the walls, but it reflects nothing of the room around it. On a dark board
  // that reflection is as bright as the colour itself, and lifted it back to the wall's shade.
  const matte = { roughness: 1, metalness: 0, envMapIntensity: 0 }
  const innerW = BOARD_W - 2 * BOARD_RIM
  const innerH = BOARD_H - 2 * BOARD_RIM
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), new THREE.MeshStandardMaterial(matte))
  panel.position.z = BOARD_DEPTH - textZ
  panel.userData.signPanel = true
  const rim = new THREE.Mesh(
    new THREE.ExtrudeGeometry(ringShape(innerW, innerH, BOARD_RIM), { depth: RIM_DEPTH, bevelEnabled: false }),
    new THREE.MeshStandardMaterial(matte),
  )
  rim.position.z = -textZ
  rim.userData.signRim = true
  // The same shadow as the frames. It adds the frame's border itself.
  const shadow = createShadow({ width: BOARD_W - 2 * FRAME_BORDER, height: BOARD_H - 2 * FRAME_BORDER } as ArtworkConfig)
  shadow.position.set(0, -SHADOW_DROP, 0.012 - textZ)
  mesh.add(shadow, panel, rim)
  return mesh
}

const WHITE = new THREE.Color(0xffffff)
const tmpAccent = new THREE.Color()
const PALE_WALL_LUMINANCE = 0.3
// The board against the wall it hangs on: how dark, and how much of the mood's colour is in it.
const BOARD_SHADE = 0.63
const BOARD_SHADE_PALE = 0.4
const BOARD_TINT = 0.01

function luminance(c: THREE.Color): number {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
}

/**
 * The board is the wall's own colour, a shade deeper, so it belongs to the room and leaves the
 * attention to the art. The mood only touches the border and the lettering: pale letters on a dark
 * wall, dark ones on a pale wall (Ivory).
 */
export function tintRoomSign(sign: THREE.Mesh, accent: string, wall: THREE.Color): void {
  tmpAccent.set(accent)
  const pale = luminance(wall) > PALE_WALL_LUMINANCE
  const lettering = (sign.material as THREE.MeshBasicMaterial).color.copy(tmpAccent)
  if (pale) lettering.multiplyScalar(Math.min(1, 0.03 / luminance(lettering)))
  else lettering.lerp(WHITE, 0.45)
  sign.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial
    if (o.userData.signPanel) mat.color.copy(wall).lerp(tmpAccent, pale ? 0 : BOARD_TINT).multiplyScalar(pale ? BOARD_SHADE_PALE : BOARD_SHADE)
    if (o.userData.signRim) mat.color.copy(wall).lerp(tmpAccent, pale ? 0.75 : 0.1)
  })
}

let washTexture: THREE.CanvasTexture | null = null

function getWashTexture(): THREE.CanvasTexture {
  if (washTexture) return washTexture
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  // A soft-edged rectangle, not a disc, so the light takes the shape of the frame it falls on:
  // full in the middle, easing to nothing over the outer part of each side.
  const img = ctx.createImageData(size, size)
  const ease = (u: number) => {
    const e = Math.min(u, 1 - u) / 0.5 // 0 at the edge, 1 at the centre
    const t = Math.min(e / 0.62, 1)
    return t * t * (3 - 2 * t)
  }
  for (let y = 0; y < size; y++) {
    // Strongest above the work and fading down the wall, like a lamp mounted over the frame.
    const down = (y + 0.5) / size
    const ay = ease(down) * (1 - 0.6 * down)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = Math.round(255 * ay * ease((x + 0.5) / size))
    }
  }
  ctx.putImageData(img, 0, 0)
  washTexture = new THREE.CanvasTexture(canvas)
  washTexture.userData.shared = true
  return washTexture
}

/** How far the shadow fades out past the frame, and how far it falls below it, in metres. */
const SHADOW_SOFT = 0.34
const SHADOW_DROP = 0.11

let shadowTexture: THREE.CanvasTexture | null = null

/** A soft round spot. createShadow stretches its middle, so the soft edge is even on every frame. */
function getShadowTexture(): THREE.CanvasTexture {
  if (shadowTexture) return shadowTexture
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2 - 1)
      const t = Math.max(0, 1 - r)
      img.data[(y * size + x) * 4 + 3] = Math.round(255 * t * t * (3 - 2 * t))
    }
  }
  ctx.putImageData(img, 0, 0)
  shadowTexture = new THREE.CanvasTexture(canvas)
  shadowTexture.userData.shared = true
  return shadowTexture
}

/**
 * The soft shadow a frame drops on the wall, so the work hangs in front of it. A painted plane, not
 * a cast shadow. It belongs to the wash, not to the work's group, so it never takes a tap.
 */
function createShadow(config: ArtworkConfig): THREE.Mesh {
  // The frame's outer edge sits where the shadow is about half way through its fade.
  const reach = FRAME_BORDER + SHADOW_SOFT / 2
  const w = (config.width ?? 1.2) + 2 * reach
  const h = (config.height ?? 1.5) + 2 * reach
  // Nine patches: corners and edges keep the width of the fade, the middle stretches.
  const geometry = new THREE.PlaneGeometry(w, h, 3, 3)
  const pos = geometry.attributes.position
  const uv = geometry.attributes.uv
  const at = (i: number, half: number) => [-half, -half + SHADOW_SOFT, half - SHADOW_SOFT, half][i]
  const tex = [0, 0.5, 0.5, 1]
  for (let i = 0; i < pos.count; i++) {
    const col = i % 4
    const row = 3 - Math.floor(i / 4) // rows run from the top down
    pos.setXY(i, at(col, w / 2), at(row, h / 2))
    uv.setXY(i, tex[col], tex[row])
  }
  // The middle patch is always behind the frame: leave it out, so a phone never shades it.
  const index = Array.from(geometry.index!.array)
  index.splice(4 * 6, 6)
  geometry.setIndex(index)
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      color: 0x000000,
      transparent: true,
      opacity: 0.8,
      fog: false,
      depthWrite: false,
    }),
  )
  mesh.name = 'frame-shadow'
  // On top of the wash, and before the dust and anything else see-through.
  mesh.renderOrder = -1
  return mesh
}

/**
 * A soft pool of picture light on the wall behind each work. Real spotlights per work would
 * cost a light each; a blended gradient reads the same and costs one draw. It is a rectangle
 * sized from the work, so a tall work gets a tall pool and a wide one a wide pool.
 */
export function createWash(config: ArtworkConfig): THREE.Mesh {
  const w = (config.width ?? 1.2) + 0.3 + 1.0
  const h = (config.height ?? 1.5) + 0.3 + 1.0
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: getWashTexture(),
      color: 0xfff0d8,
      transparent: true,
      opacity: 0.48,
      // Screen blending: adds light in proportion to how dark the wall is, so a pale wall (Ivory)
      // never burns out to flat white the way plain adding does.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneMinusDstColorFactor,
      blendDst: THREE.OneFactor,
      premultipliedAlpha: true,
      depthWrite: false,
    }),
  )
  mesh.name = 'wash'
  mesh.renderOrder = -2
  const { W, D } = GALLERY
  const lift = 0.15
  const y = (config.y ?? 1.85) + lift
  const shadow = createShadow(config)
  shadow.position.set(0, -lift - SHADOW_DROP, 0.012)
  mesh.add(shadow)
  switch (config.wall ?? 'back') {
    case 'left':
      mesh.position.set(-W / 2 + 0.015, y, config.z ?? 0)
      mesh.rotation.y = Math.PI / 2
      break
    case 'right':
      mesh.position.set(W / 2 - 0.015, y, config.z ?? 0)
      mesh.rotation.y = -Math.PI / 2
      break
    default:
      mesh.position.set(config.x ?? 0, y, -D / 2 + 0.015)
  }
  return mesh
}

/**
 * Start the browser fetching a room's thumbnails so stepping into it is instant. It asks for the
 * thumb the texture cache asks for, not the full image: the cache upgrades a piece to its full
 * texture only when it is in view, and prefetching full images would spend that budget twice —
 * a neighbouring room is 14 works, around 5 MB on a phone.
 */
export function prefetchRoom(room: Room | undefined): void {
  if (!room) return
  for (const w of room.works) {
    const img = new Image()
    img.decoding = 'async'
    img.src = preparedThumbUrl(w.no)
  }
}
