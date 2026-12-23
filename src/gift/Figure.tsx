import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { applyCurve } from '../materials/curve'
import { softGradient, toon } from '../materials/toon'
import { faceCombo, facePatch, faceSet, type EyeState, type MouthState } from './face'
import { ball, box, fuse, lathe, place, ring, tint, tube, withDetail, type Geo } from './geo'
import { hairGeometry } from './hair'
import { emoteTexture } from './shapes'
import type { Emote, Look, SceneAct } from './story'
import { guitarGeometry, toolGeometry, type ToolId } from './tools3d'

export type Act = 'giessen' | 'schuetteln' | 'graben' | 'werfen' | 'halten' | 'ziehen' | 'freude' | 'geben' | 'pfluecken' | 'schwimmen' | SceneAct

/** Was eine Figur gerade tut. Wird von außen jedes Bild gesetzt (Spieler oder Bewohnerin). */
export interface Pose {
  x: number
  y: number
  z: number
  yaw: number
  /** Tempo in m/s */
  speed: number
  /** winkt gerade */
  wave: boolean
  emote: Emote | null
  visible: boolean
  /** spricht gerade (Mund bewegt sich) */
  talk: boolean
  /** Punkt, zu dem der Kopf schaut */
  lookAt: { x: number; z: number } | null
  /** Werkzeug in der Hand */
  tool: ToolId | null
  act: Act | null
  /** auf welcher Seite die andere Figur geht (Hand halten): -1 links, 1 rechts */
  side: number
  /** Spitze des Werkzeugs in Weltkoordinaten (für die Angelschnur, Wassertropfen) */
  tip: THREE.Vector3
}

export const makePose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, wave: false, emote: null, visible: true, talk: false, lookAt: null, tool: null, act: null, side: 1, tip: new THREE.Vector3() })

const REF_SPEED = 5.6
/** Kopfradius */
const R = 0.42
const NECK = 1.2
const HEAD_Y = 0.36
/** so viel länger sind die Beine als im Grundmodell */
const LEG = 0.09
const HIP = 0.58 + LEG
/** Sitzhöhe aller Sitzgelegenheiten (Bank-Sitzfläche liegt bei 0.5) */
const SEAT = 0.54
const SHOULDER = 1.08
const DEG = Math.PI / 180
const onHead = (az: number, el: number, r: number): [number, number, number] => [Math.sin(az * DEG) * Math.cos(el * DEG) * r, Math.sin(el * DEG) * r, Math.cos(az * DEG) * Math.cos(el * DEG) * r]

const shadeHex = (hex: string, f: number) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString()

// ---------------------------------------------------------------- Formen

function buildHead(look: Look): Geo {
  const skin = look.haut
  const parts: Geo[] = [tint(ball(R, 40, 30), skin)]
  // Nase: kleine weiche Spitze
  parts.push(tint(place(ball(0.036, 12, 10), { p: onHead(0, -1, R + 0.008), s: [1, 0.85, 0.9] }), shadeHex(skin, 0.97)))
  // Ohren
  for (const sd of [-1, 1]) {
    parts.push(tint(place(ball(0.1, 12, 10), { p: onHead(sd * 90, 2, R * 0.98), s: [0.42, 1, 0.72] }), skin))
    parts.push(tint(place(ball(0.055, 10, 8), { p: onHead(sd * 86, 2, R * 1.04), s: [0.3, 1, 0.7] }), shadeHex(skin, 0.86)))
  }
  const silver = '#eef1f5'
  if (look.ohrringe) for (const sd of [-1, 1]) parts.push(tint(place(ring(0.062, 0.015, 16), { p: [sd * (R + 0.03), -0.13, 0.0], r: [0, Math.PI / 2, 0] }), silver))
  if (look.nasenring) parts.push(tint(place(ring(0.019, 0.006, 14), { p: onHead(0, -5.6, R + 0.018), r: [0.4, 0, 0] }), silver))
  if (look.brille) {
    const frame = '#4a3b30'
    for (const sd of [-1, 1]) parts.push(tint(place(ring(0.1, 0.014, 20), { p: onHead(sd * 20.5, 11.5, R + 0.03), r: [-0.2, sd * 0.36, 0] }), frame))
    parts.push(tint(place(tube(0.012, 0.012, 0.1, 6), { p: onHead(0, 12.5, R + 0.045), r: [0, 0, Math.PI / 2] }), frame))
  }
  if (look.muetze) {
    // Strickmütze: Kuppel, umgeschlagener Rand
    parts.push(tint(place(new THREE.SphereGeometry(R * 1.09, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), { p: [0, 0.03, -0.02], r: [-0.22, 0, 0] }), look.muetze, 0.1))
    parts.push(tint(place(ring(R * 0.99, 0.06, 20), { p: [0, 0.16, -0.045], r: [Math.PI / 2 - 0.22, 0, 0] }), shadeHex(look.muetze, 0.82)))
  }
  return fuse(parts)
}

/** Oberkörper: Steppjacke mit weichen Wülsten und hohem Kragen – oder ein längerer Mantel */
function buildTorso(look: Look): Geo {
  const top = look.oberteil
  const dark = shadeHex(top, 0.78)
  const parts: Geo[] = []
  if (look.jacke === 'mantel') {
    const pts: [number, number][] = [
      [0.0, 0.34],
      [0.27, 0.34],
      [0.315, 0.37],
      [0.32, 0.43],
      [0.3, 0.6],
      [0.275, 0.8],
      [0.262, 0.95],
      [0.235, 1.06],
      [0.17, 1.15],
      [0.1, 1.19],
      [0, 1.2],
    ]
    parts.push(tint(place(lathe(pts, 28), { s: [1, 1, 0.8] }), top, 0.12))
    // Hemd im Ausschnitt
    parts.push(tint(place(ball(0.16, 14, 10), { p: [0, 0.99, 0.135], s: [0.7, 1.15, 0.5] }), look.shirt ?? '#fff6e6'))
    // Revers
    for (const sd of [-1, 1]) parts.push(tint(place(box(0.11, 0.34, 0.035, 0.015), { p: [sd * 0.105, 0.96, 0.192], r: [-0.1, sd * 0.2, sd * 0.4] }), dark))
    // Knopfleiste und Knöpfe
    parts.push(tint(place(box(0.014, 0.44, 0.02, 0.005), { p: [0.03, 0.6, 0.243], r: [0.055, 0, 0] }), dark))
    for (const y of [0.78, 0.63, 0.48]) parts.push(tint(place(ball(0.022, 8, 6), { p: [-0.035, y, 0.235 + (0.8 - y) * 0.055], s: [1, 1, 0.5] }), '#3a2c22'))
    // Taschen
    for (const sd of [-1, 1]) parts.push(tint(place(box(0.13, 0.03, 0.03, 0.01), { p: [sd * 0.19, 0.6, 0.2], r: [0, sd * 0.5, sd * -0.12] }), dark))
  } else {
    // Profil mit Stepp-Wülsten
    const pts: [number, number][] = [[0, 0.47]]
    for (let i = 0; i <= 30; i++) {
      const k = i / 30
      const y = 0.48 + k * 0.72
      let r = 0.29 - 0.03 * Math.pow(k, 1.5)
      r *= 1 - 0.3 * Math.pow(Math.max(0, k - 0.72) / 0.28, 2)
      r *= k < 0.06 ? 0.86 + (k / 0.06) * 0.14 : 1
      const fold = Math.pow(Math.abs(Math.cos((k * Math.PI) / 0.235)), 10)
      if (k < 0.8) r -= 0.016 * fold
      pts.push([r, y])
    }
    pts.push([0, 1.2])
    parts.push(tint(place(lathe(pts, 28), { s: [1, 1, 0.82] }), top, 0.1))
    // Reißverschluss
    parts.push(tint(place(box(0.022, 0.6, 0.02, 0.006), { p: [0, 0.82, 0.236], r: [0.05, 0, 0] }), dark))
    parts.push(tint(place(box(0.03, 0.05, 0.03, 0.008), { p: [0, 1.06, 0.215] }), '#d8dbe0'))
    // hoher Kragen
    parts.push(tint(place(ring(0.165, 0.07, 20), { p: [0, 1.17, 0.0], r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1.25] }), top))
    // Taschen
    for (const sd of [-1, 1]) parts.push(tint(place(box(0.1, 0.022, 0.03, 0.008), { p: [sd * 0.19, 0.7, 0.19], r: [0, sd * 0.55, sd * 0.3] }), dark))
  }
  if (look.kapuze) {
    parts.push(tint(place(ball(0.24, 16, 12), { p: [0, 1.12, -0.2], s: [1.2, 0.72, 0.72] }), top, 0.12))
    parts.push(tint(place(ring(0.17, 0.045, 18, Math.PI), { p: [0, 1.17, -0.17], r: [-1.25, 0, 0], s: [1.25, 1, 1] }), dark))
  }
  // Hüfte: verbindet Jacke und Beine
  parts.push(tint(place(ball(0.25, 16, 10), { p: [0, 0.56, 0], s: [1, 0.55, 0.8] }), look.hose ?? '#4c5a78'))
  if (look.breite && look.breite !== 1) for (const g of parts) place(g, { s: [look.breite, 1, 1 + (look.breite - 1) * 0.4] })
  if (look.tasche) {
    // Umhängetasche: Riemen quer über die Brust, Tasche an der Hüfte
    const strap = shadeHex(look.tasche, 0.75)
    parts.push(tint(place(box(0.04, 0.78, 0.02, 0.008), { p: [0.02, 0.86, 0.225], r: [0.06, 0, 0.72] }), strap))
    parts.push(tint(place(box(0.04, 0.78, 0.02, 0.008), { p: [0.02, 0.86, -0.2], r: [-0.06, 0, 0.72] }), strap))
    parts.push(tint(place(box(0.25, 0.2, 0.1, 0.03), { p: [0.34, 0.6, 0.06], r: [0, 0.2, 0.08] }), look.tasche))
    parts.push(tint(place(box(0.25, 0.09, 0.105, 0.02), { p: [0.342, 0.66, 0.062], r: [0, 0.2, 0.08] }), strap))
    parts.push(tint(place(ball(0.018, 8, 6), { p: [0.35, 0.61, 0.125] }), '#e9c46a'))
  }
  if (look.baby) {
    // Baby im Tragetuch vor der Brust: Tuch, Köpfchen mit Mütze, Füßchen
    const wrap = '#8fa5b8'
    parts.push(tint(place(ball(0.2, 14, 10), { p: [0, 0.8, 0.2], s: [1.0, 1.15, 0.7] }), wrap, 0.1))
    for (const sd of [-1, 1]) parts.push(tint(place(box(0.07, 0.5, 0.02, 0.01), { p: [sd * 0.13, 1.0, 0.16], r: [0.25, 0, sd * 0.32] }), shadeHex(wrap, 0.85)))
    parts.push(tint(place(ball(0.105, 14, 10), { p: [0.01, 1.0, 0.27] }), look.haut))
    parts.push(tint(place(new THREE.SphereGeometry(0.112, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), { p: [0.01, 1.01, 0.265], r: [-0.3, 0, 0] }), '#fff6e6'))
    for (const sd of [-1, 1]) parts.push(tint(place(ball(0.045, 8, 6), { p: [sd * 0.12, 0.66, 0.27], s: [1, 0.8, 1.3] }), '#fff6e6'))
  }
  return fuse(parts)
}

function buildArm(look: Look, side: number): Geo {
  const top = look.oberteil
  const parts: Geo[] = []
  // Schulter rund, Ärmel wird zum Handgelenk schmaler
  parts.push(tint(place(ball(0.105, 12, 10), { p: [0, -0.01, 0] }), top))
  if (look.jacke === 'mantel') {
    parts.push(tint(place(tube(0.1, 0.082, 0.38, 12), { p: [0, -0.2, 0] }), top, 0.1))
    parts.push(tint(place(tube(0.088, 0.088, 0.05, 12), { p: [0, -0.385, 0] }), shadeHex(top, 0.8)))
  } else {
    const pts: [number, number][] = []
    for (let i = 0; i <= 16; i++) {
      const k = i / 16
      const fold = Math.pow(Math.abs(Math.cos(k * Math.PI * 2.5)), 10)
      pts.push([0.105 - k * 0.012 - 0.013 * fold, -0.02 - k * 0.37])
    }
    parts.push(tint(lathe(pts.reverse(), 12), top, 0.1))
    parts.push(tint(place(tube(0.078, 0.078, 0.045, 12), { p: [0, -0.405, 0] }), shadeHex(top, 0.72)))
  }
  // Hand mit Daumen
  parts.push(tint(place(ball(0.078, 12, 10), { p: [0, -0.47, 0.005], s: [0.92, 1.05, 1] }), look.haut))
  parts.push(tint(place(ball(0.034, 8, 6), { p: [-side * 0.055, -0.455, 0.04] }), look.haut))
  return fuse(parts)
}

function buildLeg(look: Look): Geo {
  const hose = look.hose ?? '#4c5a78'
  const shoe = look.schuhe
  return fuse([
    tint(place(tube(0.118, 0.1, 0.36 + LEG, 12), { p: [0, -0.2 - LEG / 2, 0] }), hose, 0.12),
    tint(place(tube(0.106, 0.106, 0.035, 12), { p: [0, -0.385 - LEG, 0] }), shadeHex(hose, 0.8)),
    // Schuh: runde Kappe, dunkle Sohle
    tint(place(ball(0.125, 14, 10), { p: [0, -0.475 - LEG, 0.045], s: [0.98, 0.7, 1.5] }), shoe),
    tint(place(ball(0.125, 14, 8), { p: [0, -0.545 - LEG, 0.045], s: [1.02, 0.26, 1.54] }), shadeHex(shoe, 0.55)),
  ])
}

function scarfTexture(colors: string[]) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')!
  const [a, b, d, e = '#d9a441', f = '#c98fb0'] = colors
  g.fillStyle = b
  g.fillRect(0, 0, 256, 128)
  // gewebte Bänder mit Rauten und Zickzack
  const bands = [a, d, e, f, a, d]
  const w = 256 / bands.length
  bands.forEach((col, i) => {
    const x = i * w
    g.fillStyle = col
    g.fillRect(x + 3, 0, w - 6, 128)
    g.fillStyle = b
    for (let y = 8; y < 128; y += 30) {
      g.beginPath()
      g.moveTo(x + w / 2, y)
      g.lineTo(x + w - 9, y + 11)
      g.lineTo(x + w / 2, y + 22)
      g.lineTo(x + 9, y + 11)
      g.closePath()
      g.fill()
    }
    g.fillStyle = bands[(i + 2) % bands.length]
    for (let y = 8; y < 128; y += 30) g.fillRect(x + w / 2 - 3, y + 8, 6, 6)
    g.strokeStyle = 'rgba(70,50,40,0.35)'
    g.lineWidth = 2
    g.beginPath()
    for (let y = 0; y <= 128; y += 8) g.lineTo(x + (y % 16 ? 1 : 5), y)
    g.stroke()
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** dicker Webschal: einmal um den Hals, ein Ende hängt vorn herunter */
function buildScarf(): Geo {
  const wrap = place(new THREE.TorusGeometry(0.2, 0.1, 10, 28), { r: [Math.PI / 2, 0, 0], s: [1.04, 1.02, 0.98], p: [0, 1.17, 0.015] })
  const uv = wrap.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i))
  const end = place(new THREE.BoxGeometry(0.19, 0.4, 0.055, 2, 4, 1), { p: [0.13, 0.9, 0.255], r: [0.12, 0, -0.1] })
  const uv2 = end.getAttribute('uv')
  for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getY(i) * 1.2, uv2.getX(i) * 0.6)
  const g = new THREE.BufferGeometry()
  const a = wrap.toNonIndexed()
  const b = end.toNonIndexed()
  for (const name of ['position', 'normal', 'uv'] as const) {
    const A = a.getAttribute(name)
    const B = b.getAttribute(name)
    const arr = new Float32Array(A.array.length + B.array.length)
    arr.set(A.array as Float32Array, 0)
    arr.set(B.array as Float32Array, A.array.length)
    g.setAttribute(name, new THREE.BufferAttribute(arr, A.itemSize))
  }
  return g
}

// ---------------------------------------------------------------- Figur

const EYES_FOR: Partial<Record<Emote, EyeState>> = { herz: 'froh', lachen: 'froh', rot: 'froh', frage: 'gross' }
const MOUTH_FOR: Partial<Record<Emote, MouthState>> = { herz: 'grinsen', lachen: 'grinsen', frage: 'oh', note: 'offen' }

/**
 * Eine Figur mit großem Kopf, gezeichnetem Gesicht und geformten Haaren.
 * Aussehen kommt aus den Spieldaten (`look`), Bewegung aus der `pose`.
 */
export function Figure({ look, pose, onStep, lite = false }: { look: Look; pose: Pose; onStep?: () => void; lite?: boolean }) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const toolRef = useRef<THREE.Group>(null)
  const toolMesh = useRef<THREE.Mesh>(null)
  const tipRef = useRef<THREE.Object3D>(null)
  const emote = useRef<THREE.Mesh>(null)
  const guitar = useRef<THREE.Mesh>(null)
  const st = useRef({
    phase: 0,
    squash: 0,
    squashVel: 0,
    wasMoving: false,
    lastStep: 0,
    blinkAt: 2 + Math.random() * 2,
    idle: 0,
    lookYaw: 0,
    lookNext: 3,
    wave: 0,
    emoteK: 0,
    emoteKind: '',
    act: null as Act | null,
    actAt: 0,
    tool: null as ToolId | null,
    toolK: 0,
    eyes: '' as string,
    mouth: '' as string,
    ax: [0, 0, 0, 0] as number[],
    swim: 0,
    flip: 0,
    sit: 0,
  })
  const emoteMat = useMemo(() => applyCurve(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), [])

  // Figuren im Hintergrund (`lite`): gröbere Netze, kein Schatten
  const geo = useMemo(
    () =>
      withDetail(lite ? 0.5 : 1, () => ({
        head: buildHead(look),
        hair: hairGeometry(look.frisur, R, look.haare, lite),
        face: facePatch(R * 1.004, lite ? 18 : 32, lite ? 12 : 22),
        face2: lite ? null : facePatch(R * 1.008, 32, 22),
        face3: lite ? null : facePatch(R * 1.012, 32, 22),
        torso: buildTorso(look),
        armL: buildArm(look, -1),
        armR: buildArm(look, 1),
        leg: buildLeg(look),
        scarf: look.schal ? buildScarf() : null,
      })),
    [look, lite],
  )
  const shadow = !lite
  const wide = look.breite ?? 1
  const mats = useMemo(() => {
    // Freunde im Hintergrund: das ganze Gesicht auf einer Textur (ein Netz statt drei)
    const faces = lite ? null : faceSet(look)
    const layer = (map: THREE.Texture, order: number) => {
      const m = applyCurve(new THREE.MeshToonMaterial({ map, transparent: true, depthWrite: false, gradientMap: softGradient() }))
      m.polygonOffset = true
      m.polygonOffsetFactor = -order
      m.polygonOffsetUnits = -order
      return m
    }
    return {
      faces,
      solid: toon('#ffffff', { vertexColors: true, soft: true }),
      hair: toon('#ffffff', { vertexColors: true, soft: true, side: THREE.DoubleSide }),
      base: layer(faces ? faces.base : faceCombo(look, 'offen', 'laecheln'), 1),
      eyes: faces ? layer(faces.eyes.offen, 2) : null,
      mouth: faces ? layer(faces.mouth.laecheln, 3) : null,
      scarf: look.schal ? toon('#ffffff', { map: scarfTexture(look.schal), soft: true }) : null,
    }
  }, [look, lite])

  useFrame(({ clock, camera }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const r = root.current
    if (!r) return
    r.visible = pose.visible
    if (emote.current) emote.current.visible = false
    if (!pose.visible) return
    // beim Schwimmen liegt die ganze Figur nach vorn im Wasser; beim Kopfstand steht sie kopf, beim Sitzen sinkt sie auf den Boden
    s.swim = THREE.MathUtils.damp(s.swim, pose.act === 'schwimmen' ? 1 : 0, 7, dt)
    s.flip = THREE.MathUtils.damp(s.flip, pose.act === 'kopfstand' ? 1 : 0, 6, dt)
    s.sit = THREE.MathUtils.damp(s.sit, pose.act === 'sitzen' ? 1 : 0, 7, dt)
    const dance = pose.act === 'tanzen' ? Math.sin((t - s.actAt) * 3.1) * 0.55 : 0
    // Sitzen: der Po landet auf Sitzhöhe SEAT (Bank, Sofa, Bootsbank), nicht auf dem Boden
    r.position.set(pose.x, pose.y + (s.flip * 2.08 - s.sit * (HIP - SEAT)) * look.groesse, pose.z)
    r.rotation.set(s.swim * 1.18 + s.flip * Math.PI, pose.yaw + dance, 0, 'YXZ')
    if (guitar.current) guitar.current.visible = pose.act === 'gitarre'

    const speedNorm = Math.min(pose.speed / REF_SPEED, 1)
    const moving = pose.speed > 0.3
    if (moving !== s.wasMoving) {
      s.squashVel += moving ? -2.2 : 2.6
      s.wasMoving = moving
    }
    // ---------------------------------------------------- Handlung (gießen, werfen …)
    if (pose.act !== s.act) {
      s.act = pose.act
      s.actAt = t
      if (pose.act === 'freude') s.squashVel += 4
    }
    const act = s.act
    const at = t - s.actAt

    s.phase += dt * (4 + pose.speed * 2.1)
    s.squashVel += (-s.squash * 160 - s.squashVel * 11) * dt
    s.squash += s.squashVel * dt
    const walkBob = Math.abs(Math.sin(s.phase)) * 0.09 * speedNorm
    const breathe = Math.sin(t * 2.2 + pose.x) * 0.012 * (1 - speedNorm)
    const sq = s.squash * 0.1 + breathe - Math.cos(s.phase * 2) * 0.025 * speedNorm
    let lean = speedNorm * 0.09
    let rock = 0
    let hop = 0
    if (act === 'schuetteln') rock = Math.sin(at * 30) * 0.07
    if (act === 'graben') lean += 0.28 + Math.sin(at * 9) * 0.1
    if (act === 'giessen' || act === 'pfluecken') lean += 0.16
    if (act === 'ziehen') lean -= 0.22
    if (act === 'freude') hop = Math.abs(Math.sin(at * 7)) * 0.16 * Math.max(0, 1 - at / 1.4)
    if (act === 'tanzen') {
      hop = Math.abs(Math.sin(at * 6.2)) * 0.13
      rock = 0
    }
    if (act === 'kuss') lean += 0.2
    if (act === 'high5') lean += 0.08
    if (act === 'umarmen') lean += 0.13
    if (act === 'schnuppern') lean += 0.4
    if (act === 'gitarre') lean += 0.05
    if (act === 'klatschen') hop = Math.abs(Math.sin(at * 8)) * 0.05
    if (body.current) {
      body.current.position.y = walkBob + hop
      body.current.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5)
      body.current.rotation.x = lean + rock
      body.current.rotation.z = Math.sin(s.phase) * 0.04 * speedNorm + (act === 'tanzen' ? Math.sin(at * 6.2) * 0.13 : act === 'gitarre' ? Math.sin(at * 2.4) * 0.05 : act === 'wiegen' ? Math.sin(at * 2.3) * 0.11 : act === 'yoga' ? Math.sin(at * 1.1) * 0.025 : act === 'strecken' ? Math.sin(at * 1.3) * 0.09 : 0)
    }

    // ---------------------------------------------------- Arme
    s.wave = THREE.MathUtils.damp(s.wave, pose.wave ? 1 : 0, 9, dt)
    const swing = Math.sin(s.phase) * 0.75 * speedNorm
    // Ziel: linker Arm (vor/zurück, seitlich), rechter Arm (vor/zurück, seitlich)
    let lx = swing
    let lz = -0.08
    let rx = -swing * (pose.tool ? 0.35 : 1)
    let rz = 0.08
    let tilt = 0
    const tool = pose.tool
    if (tool === 'angel') {
      rx = -0.45 + rx * 0.3
      tilt = 0.4
    } else if (tool === 'giesskanne') {
      rx = -0.25 + rx * 0.4
    } else if (tool === 'schaufel') {
      rx = -0.3 + rx * 0.4
      tilt = 0.5
    }
    if (act === 'giessen') {
      rx = -1.05 + Math.sin(at * 5) * 0.05
      tilt = 0.75
    } else if (act === 'schuetteln') {
      lx = rx = -1.35 + Math.sin(at * 30) * 0.12
      lz = 0.25
      rz = -0.25
    } else if (act === 'graben') {
      lx = rx = -0.95 + Math.sin(at * 9) * 0.3
      lz = 0.3
      rz = -0.3
      tilt = 0.9
    } else if (act === 'werfen') {
      // ausholen, dann nach vorn schwingen
      const k = Math.min(1, at / 0.5)
      rx = k < 0.55 ? -2.9 * (k / 0.55) : -2.9 + 1.9 * ((k - 0.55) / 0.45)
      tilt = k < 0.55 ? -0.7 * (k / 0.55) : -0.7 + 1.7 * ((k - 0.55) / 0.45)
    } else if (act === 'halten') {
      rx = -1.0 + Math.sin(t * 2) * 0.03
      lx = -0.5
      lz = 0.35
      tilt = 0.95
    } else if (act === 'ziehen') {
      rx = -1.9 + Math.sin(at * 22) * 0.08
      lx = -1.7
      lz = 0.3
      tilt = 0.2
    } else if (act === 'freude') {
      lx = rx = -0.2
      lz = -2.5 + Math.sin(at * 12) * 0.12
      rz = 2.5 - Math.sin(at * 12) * 0.12
    } else if (act === 'geben') {
      lx = -1.2
      rx = -1.35
      lz = 0.3
      rz = -0.3
    } else if (act === 'pfluecken') {
      rx = -0.9
    } else if (act === 'tanzen') {
      lx = -2.5 + Math.sin(at * 6.2) * 0.55
      rx = -2.5 - Math.sin(at * 6.2) * 0.55
      lz = -0.45
      rz = 0.45
    } else if (act === 'kuss') {
      lx = rx = -0.55
      lz = 0.25
      rz = -0.25
    } else if (act === 'high5') {
      // ein Arm hoch zum Abklatschen, der andere bleibt unten
      const up = -2.3 + Math.min(0, Math.sin(at * 9) * 0.25)
      if (pose.side > 0) {
        rx = up
        rz = 0.35
        lx = 0.2
      } else {
        lx = up
        lz = -0.35
        rx = 0.2
      }
    } else if (act === 'umarmen') {
      lx = rx = -1.3 + Math.sin(at * 2.2) * 0.04
      lz = 0.62
      rz = -0.62
    } else if (act === 'kopfstand') {
      // Arme gestreckt über den Kopf: darauf steht er
      lx = rx = -Math.PI + Math.sin(at * 5) * 0.04
      lz = -0.2
      rz = 0.2
    } else if (act === 'trinken') {
      const sip = 0.5 + 0.5 * Math.sin(at * 2.6)
      rx = -1.5 - sip * 0.75
      rz = -0.42
      tilt = 0.4
    } else if (act === 'telefon') {
      rx = -2.55
      rz = -0.42
    } else if (act === 'zeigen') {
      rx = -1.5 + Math.sin(at * 3) * 0.05
      rz = 0.12
    } else if (act === 'sitzen') {
      lx = rx = -0.45
      lz = -0.12
      rz = 0.12
    } else if (act === 'hand') {
      // den Arm zur anderen Figur strecken, der andere schwingt weiter
      if (pose.side > 0) {
        rx = -0.12
        rz = 0.62
      } else {
        lx = -0.12
        lz = -0.62
      }
    } else if (act === 'klatschen') {
      const c = Math.sin(at * 17) * 0.22
      lx = rx = -1.25
      lz = 0.48 + c
      rz = -0.48 - c
    } else if (act === 'schnuppern') {
      lx = rx = 0.35
    } else if (act === 'gitarre') {
      // linke Hand am Hals der Gitarre, rechte schlägt die Saiten
      lx = -1.05
      lz = -0.55
      rx = -0.82 + Math.sin(at * 9) * 0.16
      rz = -0.5
    } else if (act === 'yoga') {
      // der Baum: Hände über dem Kopf zusammen
      lx = rx = -Math.PI * 0.95
      lz = 0.22
      rz = -0.22
    } else if (act === 'wiegen') {
      // etwas Kleines im Arm schaukeln
      lx = rx = -1.0
      lz = 0.55
      rz = -0.55
    } else if (act === 'strecken') {
      const up = Math.sin(at * 1.3)
      lx = rx = -2.75 + up * 0.14
      lz = -0.42 - up * 0.2
      rz = 0.42 + up * 0.2
    } else if (act === 'schauen') {
      // Hand über die Augen: Ausschau halten
      rx = -2.3
      rz = -0.6
    } else if (act === 'schwimmen') {
      // Brustschwimmen: Arme nach vorn strecken, dann zur Seite ziehen
      const ph = t * (2.6 + speedNorm * 2.4)
      const pull = Math.max(0, Math.sin(ph))
      lx = rx = -2.75 + pull * 1.1
      lz = -0.15 - pull * 0.95
      rz = 0.15 + pull * 0.95
    }
    if (s.wave > 0.01) {
      rx = rx * (1 - s.wave)
      rz = rz + s.wave * (2.45 + Math.sin(t * 13) * 0.35 - rz)
    }
    const quick = act === 'werfen' || act === 'schuetteln' ? 40 : 14
    s.ax[0] = THREE.MathUtils.damp(s.ax[0], lx, quick, dt)
    s.ax[1] = THREE.MathUtils.damp(s.ax[1], lz, quick, dt)
    s.ax[2] = THREE.MathUtils.damp(s.ax[2], rx, quick, dt)
    s.ax[3] = THREE.MathUtils.damp(s.ax[3], rz, quick, dt)
    if (armL.current) armL.current.rotation.set(s.ax[0], 0, s.ax[1])
    if (armR.current) armR.current.rotation.set(s.ax[2], 0, s.ax[3])

    // ---------------------------------------------------- Werkzeug
    if (toolRef.current && toolMesh.current) {
      if (tool !== s.tool) {
        s.tool = tool
        s.toolK = 0
        if (tool) toolMesh.current.geometry = toolGeometry(tool)
      }
      s.toolK = THREE.MathUtils.damp(s.toolK, tool ? 1 : 0, 14, dt)
      toolRef.current.visible = !!tool && s.toolK > 0.02
      toolRef.current.scale.setScalar(Math.max(0.001, s.toolK))
      toolRef.current.rotation.x = THREE.MathUtils.damp(toolRef.current.rotation.x, tilt - s.ax[2], quick, dt)
      if (tipRef.current && tool) {
        tipRef.current.position.set(0, tool === 'angel' ? 1.75 : tool === 'giesskanne' ? 0.06 : -0.7, tool === 'giesskanne' ? 0.4 : 0)
        tipRef.current.getWorldPosition(pose.tip)
      }
    }

    // ---------------------------------------------------- Beine
    let stride = act === 'schwimmen' ? Math.sin(t * 6) * 0.3 : Math.sin(s.phase) * 0.62 * speedNorm
    if (act === 'tanzen') stride = Math.sin(at * 6.2) * 0.32
    if (act === 'kopfstand') stride = Math.sin(at * 4.4) * 0.42 * s.flip
    // im Sitzen zeigen beide Beine nach vorn
    const sitLeg = -1.05 * s.sit
    if (legL.current) {
      legL.current.rotation.x = -stride
      legL.current.position.y = HIP + Math.max(0, Math.cos(s.phase)) * 0.05 * speedNorm
      if (s.sit > 0.01) legL.current.rotation.x = sitLeg - 0.06
    }
    if (legR.current) {
      legR.current.rotation.x = stride
      legR.current.position.y = HIP + Math.max(0, -Math.cos(s.phase)) * 0.05 * speedNorm
      if (s.sit > 0.01) legR.current.rotation.x = sitLeg + 0.06
      // Baum: ein Bein angehoben
      if (act === 'yoga') legR.current.rotation.x = -1.05
    }

    // ---------------------------------------------------- Kopf: anschauen oder umschauen
    s.idle = moving || pose.wave || pose.emote || act || pose.lookAt ? 0 : s.idle + dt
    if (s.idle > s.lookNext) {
      s.lookYaw = s.lookYaw === 0 ? (Math.random() < 0.5 ? -0.55 : 0.55) : 0
      s.lookNext = s.idle + (s.lookYaw === 0 ? 3 + Math.random() * 3 : 1.4)
    }
    if (s.idle === 0) {
      s.lookYaw = 0
      s.lookNext = 3
    }
    let headYaw = s.lookYaw
    let headPitch = 0
    if (pose.lookAt && !act) {
      let d = Math.atan2(pose.lookAt.x - pose.x, pose.lookAt.z - pose.z) - pose.yaw
      while (d > Math.PI) d -= Math.PI * 2
      while (d < -Math.PI) d += Math.PI * 2
      if (Math.abs(d) < 1.9) headYaw = THREE.MathUtils.clamp(d, -0.95, 0.95)
    }
    if (act === 'giessen' || act === 'graben' || act === 'pfluecken') headPitch = 0.3
    if (act === 'freude' || act === 'ziehen') headPitch = -0.18
    if (act === 'schwimmen') headPitch = -0.95
    if (act === 'kuss') headPitch = 0.12
    if (act === 'schnuppern') headPitch = 0.3
    if (act === 'trinken') headPitch = -0.1 - 0.12 * (0.5 + 0.5 * Math.sin(at * 2.6))
    if (act === 'tanzen') headYaw = Math.sin(at * 3.1) * 0.3
    if (act === 'schauen') headYaw = Math.sin(at * 0.9) * 0.65
    if (act === 'wiegen') headPitch = 0.32
    if (act === 'strecken') headPitch = -0.25
    if (act === 'gitarre') headYaw = Math.sin(at * 1.2) * 0.2
    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, headYaw, 6, dt)
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, headPitch - lean * 0.6, 8, dt)
      head.current.rotation.z = Math.sin(s.phase) * 0.035 * speedNorm + Math.sin(t * 1.3 + pose.z) * 0.02 * (1 - speedNorm)
    }

    // ---------------------------------------------------- Gesicht
    if (t > s.blinkAt + 0.12) s.blinkAt = t + 2.2 + Math.random() * 3.2
    let eyes: EyeState = t > s.blinkAt ? 'zu' : 'offen'
    let mouth: MouthState = 'laecheln'
    if (pose.emote) {
      eyes = EYES_FOR[pose.emote] ?? eyes
      mouth = MOUTH_FOR[pose.emote] ?? mouth
    }
    if (act === 'freude') {
      eyes = 'froh'
      mouth = 'grinsen'
    } else if (act === 'ziehen' || act === 'werfen') {
      eyes = eyes === 'zu' ? 'zu' : 'gross'
      mouth = 'oh'
    } else if (act === 'kuss' || act === 'schnuppern') {
      eyes = 'zu'
      mouth = 'laecheln'
    } else if (act === 'umarmen') {
      eyes = 'froh'
    } else if (act === 'tanzen' || act === 'kopfstand' || act === 'klatschen' || act === 'high5') {
      eyes = 'froh'
      mouth = 'grinsen'
    } else if (act === 'gitarre' && (!pose.emote || pose.emote === 'wunsch')) {
      mouth = Math.sin(t * 7) > 0 ? 'offen' : 'laecheln'
    } else if (act === 'telefon') {
      eyes = eyes === 'zu' ? 'zu' : 'gross'
    }
    if (pose.wave && !pose.emote) mouth = 'offen'
    if (pose.talk) mouth = Math.sin(t * 19) > -0.1 ? 'offen' : mouth === 'grinsen' ? 'grinsen' : 'laecheln'
    if (!mats.faces) {
      if (eyes !== s.eyes || mouth !== s.mouth) {
        s.eyes = eyes
        s.mouth = mouth
        mats.base.map = faceCombo(look, eyes, mouth)
      }
    } else {
      if (eyes !== s.eyes) {
        s.eyes = eyes
        mats.eyes!.map = mats.faces.eyes[eyes]
      }
      if (mouth !== s.mouth) {
        s.mouth = mouth
        mats.mouth!.map = mats.faces.mouth[mouth]
      }
    }

    const stepIdx = Math.floor(s.phase / Math.PI)
    if (moving && stepIdx !== s.lastStep) {
      s.lastStep = stepIdx
      onStep?.()
    }
    // ---------------------------------------------------- Gefühlszeichen über dem Kopf
    s.emoteK = THREE.MathUtils.damp(s.emoteK, pose.emote ? 1 : 0, 10, dt)
    const e = emote.current
    if (e && (pose.emote || s.emoteK > 0.02)) {
      if (pose.emote && pose.emote !== s.emoteKind) {
        s.emoteKind = pose.emote
        emoteMat.map = emoteTexture(pose.emote)
        emoteMat.needsUpdate = true
      }
      if (emoteMat.map) {
        e.position.set(pose.x, pose.y + 2.72 * look.groesse + Math.sin(t * 3) * 0.06, pose.z)
        // in Nahaufnahmen wäre nur die Spitze der Blase im Bild: dann lieber gar nicht zeigen
        e.visible = camera.position.distanceToSquared(e.position) > 13
        e.quaternion.copy(camera.quaternion)
        e.scale.setScalar(Math.max(0.001, s.emoteK * (1 + Math.sin(t * 6) * 0.03)))
      }
    }
  })

  return (
    <>
      <group ref={root} scale={look.groesse}>
        <group ref={body}>
         <group position-y={LEG}>
          <mesh geometry={geo.torso} material={mats.solid} castShadow={shadow} />
          {geo.scarf && mats.scarf && <mesh geometry={geo.scarf} material={mats.scarf} castShadow={shadow} />}
          {!lite && <mesh ref={guitar} geometry={guitarGeometry()} material={mats.solid} position={[0.04, 0.8, 0.3]} rotation={[0.12, 0, 0.95]} visible={false} castShadow />}
          <group ref={head} position-y={NECK}>
            <group position-y={HEAD_Y - 0.02} scale={[0.95, 0.98, 0.93]}>
              <mesh geometry={geo.head} material={mats.solid} castShadow={shadow} />
              <mesh geometry={geo.hair} material={mats.hair} />
              <mesh geometry={geo.face} material={mats.base} renderOrder={1} />
              {geo.face2 && mats.eyes && <mesh geometry={geo.face2} material={mats.eyes} renderOrder={2} />}
              {geo.face3 && mats.mouth && <mesh geometry={geo.face3} material={mats.mouth} renderOrder={3} />}
            </group>
          </group>
          <group ref={armL} position={[-0.3 * wide, SHOULDER, 0]}>
            <mesh geometry={geo.armL} material={mats.solid} />
          </group>
          <group ref={armR} position={[0.3 * wide, SHOULDER, 0]}>
            <mesh geometry={geo.armR} material={mats.solid} />
            <group ref={toolRef} position={[0, -0.47, 0.02]} visible={false}>
              <mesh ref={toolMesh} material={mats.solid} castShadow />
              <object3D ref={tipRef} />
            </group>
          </group>
         </group>
        </group>
        <group ref={legL} position={[-0.13, HIP, 0]}>
          <mesh geometry={geo.leg} material={mats.solid} castShadow={shadow} />
        </group>
        <group ref={legR} position={[0.13, HIP, 0]}>
          <mesh geometry={geo.leg} material={mats.solid} castShadow={shadow} />
        </group>
      </group>
      <mesh ref={emote} material={emoteMat} visible={false} renderOrder={5}>
        <planeGeometry args={[0.95, 0.95]} />
      </mesh>
    </>
  )
}
