import { mulberry32 } from '../world/rng'
import { FLAT, G, HOME } from './config'
import { DEFAULT_LAND, SPARE_PHI, quarterOf, type QuarterDef } from './quarters'
import { chapters, memKey, memoriesOf, type Chapter, type Memory } from './story'

/**
 * Aufbau der Insel: Steg im Süden, Zuhause in der Mitte, Rundweg.
 * Jeder Ort (Kapitel) liegt auf einer eigenen Halbinsel in seiner Himmelsrichtung.
 * Dazwischen: Buchten, ein Teich mit Fluss und Brücke, draußen zwei kleine Inseln.
 * Alles wird aus den Kapiteln und `quarters.ts` berechnet.
 */
export const TAU = Math.PI * 2
export interface Vec {
  x: number
  z: number
}

/** Winkel 0 = Süden (Steg), im Uhrzeigersinn */
export const polar = (phi: number, r: number): Vec => ({ x: -Math.sin(phi) * r, z: Math.cos(phi) * r })
export function bearing(x: number, z: number) {
  const a = Math.atan2(-x, z)
  return a < 0 ? a + TAU : a
}
const smooth = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)

/** true, solange die Figur im Haus ist (dort ist der Boden eben); room = Art der Einrichtung */
export const worldState = { interior: false, room: 'home' }

// ---------------------------------------------------------------- Häuschen

export interface Site {
  id: string
  index: number
  chapter: Chapter
  phi: number
  x: number
  z: number
  /** Drehung, damit die Tür zur Inselmitte zeigt */
  rot: number
  /** hier steht man davor */
  stand: Vec
  /** hier wartet Anna */
  wait: Vec
  radius: number
  height: number
  /** Viertel: Hausform, Farben, Wahrzeichen, Plätze */
  q: QuarterDef
  /** Tür des Hauses und der Platz davor */
  door: Vec
}

/** Punkt aus dem Viertel (Ursprung Haus, +z zur Inselmitte) in Inselkoordinaten */
export function fromSite(s: { x: number; z: number; rot: number }, lx: number, lz: number): Vec {
  const c = Math.cos(s.rot)
  const sn = Math.sin(s.rot)
  return { x: s.x + lx * c + lz * sn, z: s.z - lx * sn + lz * c }
}

const rad = (deg: number) => (deg * Math.PI) / 180
let spare = 0

export const sites: Site[] = chapters.map((chapter, index) => {
  const q = quarterOf(chapter.haus)
  const phi = rad(q.phi ?? SPARE_PHI[spare++ % SPARE_PHI.length])
  const p = polar(phi, G.siteR)
  const side = polar(phi + 0.045, G.siteR - 3.9)
  const rot = Math.atan2(-p.x, -p.z)
  return {
    id: chapter.id,
    index,
    chapter,
    phi,
    x: p.x,
    z: p.z,
    rot,
    stand: polar(phi, G.siteR - 4.6),
    wait: side,
    radius: 2.7,
    height: q.height,
    q,
    door: fromSite({ x: p.x, z: p.z, rot }, 0, 2.1),
  }
})
export const siteById = new Map(sites.map((s) => [s.id, s]))

/** Alles, was in den Vierteln steht (Stände, Wahrzeichen, Boote …), in Inselkoordinaten */
export interface Piece {
  site: Site
  kind: string
  x: number
  z: number
  rot: number
  r: number
  h: number
  clear: number
}
export const pieces: Piece[] = sites.flatMap((site) =>
  site.q.pieces.map((d) => ({ site, kind: d.kind, ...fromSite(site, d.x, d.z), rot: site.rot + (d.rot ?? 0), r: d.r ?? 0, h: d.h ?? 0, clear: d.clear ?? (d.r ?? 0) + 0.8 })),
)
/** gepflasterte Flächen (Ellipsen) für das Bodenbild */
export const pavings = sites.flatMap((site) => site.q.paving.map((d) => ({ site, ...fromSite(site, d.x, d.z), rx: d.rx, rz: d.rz, rot: site.rot })))

/** Hügel in den Vierteln (Zürichberg): oben flach, zum Fuß hin weich auslaufend */
export const bergs = sites.flatMap((s) => (s.q.berg ? [{ site: s, ...fromSite(s, s.q.berg[0], s.q.berg[1]), r: s.q.berg[2], h: s.q.berg[3] }] : []))
const BERG_TOP = 3.4
/** Höhe, die ein Hügel an dieser Stelle auf den Boden draufsetzt */
export function bergAt(x: number, z: number) {
  let h = 0
  for (const b of bergs) {
    const d = Math.hypot(x - b.x, z - b.z)
    if (d < b.r) h = Math.max(h, b.h * (1 - smooth(d, BERG_TOP, b.r)))
  }
  return h
}

/** Plätze, an denen Erinnerungen liegen */
export interface MemorySpot {
  /** Kennung bei den Herzen: er:<id> */
  key: string
  mem: Memory
  site: Site
  x: number
  z: number
  inside: boolean
  /** liegt in der Wohnung (Zuhause in der Inselmitte) */
  home: boolean
}
export const memorySpots: MemorySpot[] = sites.flatMap((site) =>
  memoriesOf(site.chapter).map((mem, i, all) => {
    const at = site.q.spots[mem.platz]
    // ohne festen Platz: im Halbkreis vor dem Haus
    const a = ((i + 0.5) / all.length - 0.5) * 2.4
    const p = mem.zuhause ? { x: 0, z: 2.6 } : at ? fromSite(site, at[0], at[1]) : fromSite(site, Math.sin(a) * 7.5, 2 + Math.cos(a) * 5)
    return { key: memKey(mem.id), mem, site, x: p.x, z: p.z, inside: !!mem.innen || !!mem.zuhause, home: !!mem.zuhause }
  }),
)
export const spotByKey = new Map(memorySpots.map((m) => [m.key, m]))
/** In welchem Raum liegt diese Erinnerung? ('home' = Wohnung) */
/** Stockwerke des Zuhauses: unten die Wohnküche mit Garage, oben die Schlafzimmer */
export const HOME_ROOMS = ['home', 'og1', 'og2'] as const
export const isHomeRoom = (room: string) => (HOME_ROOMS as readonly string[]).includes(room)
/** in welchem Stockwerk ein Platz der Wohnung liegt */
export const HOME_ROOM_OF: Record<string, string> = { bett: 'og2', schreibtisch: 'og2' }
export const roomOfMemory = (m: MemorySpot) => (m.home ? (HOME_ROOM_OF[m.mem.platz] ?? 'home') : m.site.id)

/** Pflanzen zum Anschauen und Stellen zum Bäumepflanzen (botanischer Garten) */
export interface PlantSpot extends Vec {
  id: string
  site: Site
}
export const plantSpots: PlantSpot[] = sites.flatMap((site) => Object.entries(site.q.plants ?? {}).map(([id, at]) => ({ id, site, ...fromSite(site, at[0], at[1]) })))
export const holeSpots: PlantSpot[] = sites.flatMap((site) => (site.q.holes ?? []).map((at, i) => ({ id: site.id + i, site, ...fromSite(site, at[0], at[1]) })))

/** Tür des Zuhauses (Südseite) */
export const DOOR: Vec = { x: 0, z: 2.6 }
export const DOOR_STAND: Vec = { x: 0, z: 4.2 }
/** Hier wartet Anna am Anfang */
export const DOCK_MEET: Vec = { x: 0, z: G.radius - 1.4 }
export const DOCK_START: Vec = { x: 0, z: G.radius + 5.4 }
export const PLAZA_SPOT: Vec = { x: 2.2, z: 8.6 }

// ---------------------------------------------------------------- Wege & Höhen

function segDist(x: number, z: number, a: Vec, b: Vec) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t))
}

// ---------------------------------------------------------------- Land & Wasser

interface Disc extends Vec {
  r: number
}
/** Halbinseln der Viertel */
const lobes: Disc[] = sites.flatMap((s) => (s.q.land ?? DEFAULT_LAND).map(([lx, lz, r]) => ({ ...fromSite(s, lx, lz), r })))
/** kleine Inseln zum Hinschwimmen */
export const ISLETS = {
  herz: { ...polar(rad(84), 76), r: 7 },
  turm: { ...polar(rad(297), 72), r: 5.6 },
  /** die kleinen Inseln in der Ferne: Oma und Opa im Norden, Italien im Süden */
  omaopa: { ...polar(rad(176), 76), r: 8.5 },
  italien: { ...polar(rad(16), 76), r: 8.5 },
}
const islets: Disc[] = Object.values(ISLETS)
/** weiche Vereinigung zweier Abstände */
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/** Abstand zur Wiesenkante in Metern: negativ = Land, positiv = Strand und Meer */
export function landSd(x: number, z: number) {
  let d = Math.hypot(x, z) - G.radius
  for (const c of lobes) {
    const e = Math.hypot(x - c.x, z - c.z) - c.r
    if (e < d + 7) d = smin(d, e, 7)
  }
  // unruhige Küste; nur am Steg bleibt sie gerade
  const calm = smooth(Math.hypot(x, z - G.radius), 5, 13)
  d += (Math.sin(x * 0.31 + 1.3) * Math.sin(z * 0.27 - 0.6) * 0.9 + Math.sin((x + z) * 0.53 + 2.2) * 0.4) * calm
  for (const c of islets) {
    const e = Math.hypot(x - c.x, z - c.z) - c.r
    if (e < d) d = Math.min(d, e + Math.sin(Math.atan2(z - c.z, x - c.x) * 3 + c.x) * 0.7)
  }
  return d
}

/** Teich und Fluss: vom Teich nach Nordwesten ins Meer */
const RIVER_PHI = rad(155)
const riverPt = (r: number, off: number): Vec => {
  const p = polar(RIVER_PHI, r)
  return { x: p.x - Math.cos(RIVER_PHI) * off, z: p.z - Math.sin(RIVER_PHI) * off }
}
export const POND = { ...riverPt(16.3, 0), r: 4.4 }
export const river: Vec[] = [riverPt(16.3, 0), riverPt(21, 0), riverPt(31, 0), riverPt(35.5, 2.7), riverPt(40.5, -1.4), riverPt(45, 1.2), riverPt(51, 0), riverPt(56, -0.8), riverPt(63, 0)]
const RIVER_HALF = 2.3
/** Abstand zum Ufer von Teich und Fluss: negativ = im Wasser */
export function inlandD(x: number, z: number) {
  let d = Math.hypot(x - POND.x, z - POND.z) - POND.r
  for (let i = 1; i < river.length; i++) d = Math.min(d, segDist(x, z, river[i - 1], river[i]) - RIVER_HALF)
  return d
}

/** Holzbrücke: dort, wo der Rundweg den Fluss kreuzt */
export const BRIDGE = (() => {
  const c = polar(RIVER_PHI, G.ring)
  const ux = -Math.cos(RIVER_PHI)
  const uz = -Math.sin(RIVER_PHI)
  return { x: c.x, z: c.z, ux, uz, half: 4.7, width: 1.55, rot: Math.atan2(-uz, ux) }
})()
/** Merkpunkte zum Orientieren: die große Eiche im Westen und der Steinkreis im Osten */
export const OAK = (() => {
  const p = polar(rad(75), 32.5)
  return { ...p, rot: Math.atan2(-p.x, -p.z), s: 2.35 }
})()
export const STONE_RING = (() => {
  const c = polar(rad(296), 32.5)
  const stones = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * TAU + 0.3
    return { x: c.x + Math.cos(a) * 2.7, z: c.z + Math.sin(a) * 2.7, rot: -a, s: 0.85 + ((i * 37) % 10) / 28 }
  })
  return { ...c, stones }
})()
/** Wegweiser: an jeder Abzweigung vom Rundweg einer, gegenüber der Laterne */
export const signposts = sites.map((s) => ({ site: s, ...polar(s.phi - 0.105, G.ring + 2.3), rot: s.rot }))

/** Lage auf der Brücke: [längs, quer] */
const bridgeLocal = (x: number, z: number): [number, number] => {
  const dx = x - BRIDGE.x
  const dz = z - BRIDGE.z
  return [dx * BRIDGE.ux + dz * BRIDGE.uz, -dx * BRIDGE.uz + dz * BRIDGE.ux]
}
export const onBridge = (x: number, z: number) => {
  const [s, v] = bridgeLocal(x, z)
  return Math.abs(s) < BRIDGE.half && Math.abs(v) < BRIDGE.width
}
/** Höhe der Bohlen (leicht gewölbt) */
export const bridgeY = (s: number) => 0.1 + 0.42 * Math.cos((Math.min(1, Math.abs(s) / BRIDGE.half) * Math.PI) / 2)

/** Entfernung der Küste von der Inselmitte in einer Richtung (erste Wiesenkante von innen) */
const COAST_N = 720
const coastTable = new Float32Array(COAST_N)
for (let i = 0; i < COAST_N; i++) {
  const phi = (i / COAST_N) * TAU
  let r = 30
  for (; r < 80; r += 0.2) {
    const p = polar(phi, r)
    if (landSd(p.x, p.z) > 0) break
  }
  coastTable[i] = r
}
export const coastR = (phi: number) => coastTable[Math.round(((((phi % TAU) + TAU) % TAU) / TAU) * COAST_N) % COAST_N]
/** Entfernung von der Mitte, in der das Wasser in dieser Richtung `off` Meter vom Ufer weg ist */
export function seaR(phi: number, off: number) {
  let r = coastR(phi)
  for (let i = 0; i < 60; i++) {
    const p = polar(phi, r)
    if (landSd(p.x, p.z) >= off) break
    r += 0.3
  }
  return r
}

/** Schatzsuche: die Truhe steht neben dem Leuchtturm, der Schlüssel liegt unter einem X am Strand */
export const TREASURE = (() => {
  const t = ISLETS.turm
  const a = Math.atan2(t.z, t.x) + Math.PI / 2
  const phi = rad(130)
  return { chest: { x: t.x + Math.cos(a) * 2.9, z: t.z + Math.sin(a) * 2.9 }, mark: polar(phi, seaR(phi, 1.3)) }
})()

/** hier ziehen die Fische ihre Bahn: ein Stück hinter der Wasserlinie */
const fishTable = Float32Array.from({ length: COAST_N }, (_, i) => seaR((i / COAST_N) * TAU, G.water + 1.3))
export const fishR = (phi: number) => fishTable[Math.round(((((phi % TAU) + TAU) % TAU) / TAU) * COAST_N) % COAST_N]

const spurs = sites.map((s) => ({ a: polar(s.phi, G.ring), b: polar(s.phi, G.siteR - 3.2) }))

/** Abstand zum nächsten Weg (negativ = auf dem Weg) */
export function pathDistance(x: number, z: number) {
  const r = Math.hypot(x, z)
  let d = Math.abs(r - G.ring) - G.pathHalf
  d = Math.min(d, r - G.plaza)
  if (z > 0) d = Math.min(d, Math.abs(x) - G.pathHalf)
  for (const s of spurs) d = Math.min(d, segDist(x, z, s.a, s.b) - 1.25)
  for (const s of sites) d = Math.min(d, Math.hypot(x - s.stand.x, z - s.stand.z) - 2.6)
  return d
}

/** Strandprofil außerhalb der Wiese (passt zur Form in Ground.tsx) */
export const BEACH: [number, number][] = [
  [-0.05, 0],
  [1.2, -0.06],
  [3.5, -0.28],
  [5.5, -0.75],
  [9, -2.4],
]
/** Höhe des Strands; r = Abstand von der Wiesenkante */
function beachY(r: number) {
  for (let i = 1; i < BEACH.length; i++) {
    if (r <= BEACH[i][0]) {
      const [r0, y0] = BEACH[i - 1]
      const [r1, y1] = BEACH[i]
      return y0 + ((y1 - y0) * (r - r0)) / (r1 - r0)
    }
  }
  return BEACH[BEACH.length - 1][1]
}

/** Garten neben dem Haus: sechs Pflanzplätze */
export const GARDEN: Vec = { x: -11.2, z: 1.2 }
export const plots: { id: string; x: number; z: number }[] = []
for (let i = 0; i < 6; i++) plots.push({ id: 'a' + i, x: GARDEN.x + ((i % 2) - 0.5) * 1.7, z: GARDEN.z + (Math.floor(i / 2) - 1) * 1.55 })

/** Steht man auf dem Steg? */
export const onDock = (x: number, z: number) => Math.abs(x) < 1.45 && z > G.radius - 1.6 && z < G.radius + G.dockLen + 0.2
/** Ist dort Wasser (für die Angel)? */
export const isWater = (x: number, z: number) => landSd(x, z) > G.water && !(Math.abs(x) < 1.7 && z > 0 && z < G.radius + G.dockLen + 0.4)

/** Hier bleibt der Boden eben (Stände, Terrasse, Wahrzeichen) */
const flats = pieces.filter((p) => p.clear > 0 && landSd(p.x, p.z) < 0).map((p) => ({ x: p.x, z: p.z, r: p.clear }))

/** Badestege in den Vierteln: Holzplanken 0.34 hoch, die ins Wasser führen (Richtung −z des Teils) */
const piers = pieces.filter((p) => p.kind === 'badesteg')
export function onPier(x: number, z: number) {
  for (const p of piers) {
    const c = Math.cos(p.rot)
    const s = Math.sin(p.rot)
    const dx = x - p.x
    const dz = z - p.z
    const lx = dx * c - dz * s
    const lz = dx * s + dz * c
    if (Math.abs(lx) < 0.8 && lz > -4.45 && lz < 1.95) return true
  }
  return false
}
export const PIER_Y = 0.34

/** Tief genug zum Schwimmen? (wer schon schwimmt, bleibt etwas länger dabei) */
export const isDeep = (x: number, z: number, swimming = false) =>
  !worldState.interior && !onDock(x, z) && !onBridge(x, z) && !onPier(x, z) && groundAt(x, z) < (swimming ? -0.72 : -1)

/** Höhe, auf der man steht (mit Steg und Brücke) */
export function heightAt(x: number, z: number) {
  if (worldState.interior) return 0
  if (onDock(x, z)) return Math.max(groundAt(x, z), 0.2 * smooth(z, G.radius - 1.6, G.radius - 0.7))
  if (onBridge(x, z)) return bridgeY(bridgeLocal(x, z)[0])
  if (onPier(x, z)) return Math.max(groundAt(x, z), PIER_Y)
  return groundAt(x, z)
}

/** Höhe des Bodens selbst: Hügel, Strand, Flussbett */
export function groundAt(x: number, z: number) {
  const sd = landSd(x, z)
  let h = sd > -0.05 ? beachY(sd) : hills(x, z, sd) + (bergs.length ? bergAt(x, z) * smooth(-sd, 0.2, 3.2) : 0)
  const w = inlandD(x, z)
  if (w < 0.9) {
    const t = smooth(0.9 - w, 0, 2.2)
    h = Math.min(h, h * (1 - t) - 1.35 * t)
  }
  return h
}

function hills(x: number, z: number, sd: number) {
  const r = Math.hypot(x, z)
  // die kleinen Inseln sind flache Kuppen
  if (r > 62 && islets.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1)) return 0.9 * smooth(-sd, 0.4, 5)
  if (sd > -1.5 || r < 10) return 0
  let w = smooth(pathDistance(x, z), 0.8, 5.5) * smooth(-sd, 1.5, 6.5) * smooth(r, 10, 14) * smooth(inlandD(x, z), 0.9, 5)
  if (w <= 0) return 0
  w *= smooth(Math.hypot(GARDEN.x - x, GARDEN.z - z), 3.4, 6.5)
  for (const s of sites) {
    const d = Math.hypot(s.x - x, s.z - z) - 5
    if (d < 4) w *= smooth(d, 0, 4)
    if (w <= 0) return 0
  }
  for (const f of flats) {
    const d = Math.hypot(f.x - x, f.z - z) - f.r
    if (d < 3) w *= smooth(d, 0, 3)
    if (w <= 0) return 0
  }
  const h1 = 0.5 + 0.5 * Math.sin(x * 0.19 + 1.7) * Math.sin(z * 0.17 - 0.4)
  const h2 = 0.5 + 0.5 * Math.sin((x - z) * 0.11 + 2.1)
  return (h1 * h1 * 2.3 + h2 * 0.8) * w
}

// ---------------------------------------------------------------- Natur

export interface Prop {
  x: number
  y: number
  z: number
  s: number
  rot: number
  color: number
}
/** Ein Baum zum Schütteln */
export interface Tree extends Prop {
  id: string
  /** Apfelbaum */
  fruit: boolean
  pine: boolean
  /** Zettel von Anna, der in diesem Baum steckt (Index) */
  note: number
}
/** Blumenbeet, das Wasser braucht */
export interface Bed {
  id: string
  x: number
  z: number
  flowers: Prop[]
}
export interface NatureSet {
  trees: Prop[]
  pines: Prop[]
  rocks: Prop[]
  bushes: Prop[]
  flowers: Prop[]
  tufts: Prop[]
}

export interface Collider extends Vec {
  r: number
  /** hohe Hindernisse (Häuser): die Kamera hebt sich darüber */
  h?: number
  /** nur aktiv, wenn dieses Kapitel freigeschaltet ist */
  site?: string
}

const CROWNS = [0x6fbf5a, 0x7fcf63, 0x5fb06a, 0x8ed46f, 0xf2a9c4, 0xf6c35a]
const FLOWERS = [0xff4f6d, 0xffd23f, 0xff9fbf, 0xffffff, 0xb79cff, 0xff8a3d]
const TUFTS = [0x79c257, 0x6dba52, 0x8ad062]

export const nature: NatureSet = { trees: [], pines: [], rocks: [], bushes: [], flowers: [], tufts: [] }
export const trees: Tree[] = []
export const beds: Bed[] = []
/** Stellen, an denen etwas zum Aufheben liegen kann (was und ob, entscheidet der Tag) */
export interface FindSpot {
  id: string
  x: number
  z: number
  rot: number
  beach: boolean
  /** im Sand vergraben: nur ein Glitzern verrät die Stelle */
  buried: boolean
}
export const findSpots: FindSpot[] = []
/** so viele Zettel von Anna stecken in Bäumen */
export const TREE_NOTES = 5
const natureColliders: Collider[] = []
/** kleine versteckte Herzen */
export const heartSpots: { id: string; x: number; z: number }[] = []

;(() => {
  const rnd = mulberry32(20261102)
  const occupied: Collider[] = [
    { x: 0, z: 0, r: 8.5 },
    { x: GARDEN.x, z: GARDEN.z, r: 3.9 },
    { x: OAK.x, z: OAK.z, r: 4.6 },
    { x: STONE_RING.x, z: STONE_RING.z, r: 5 },
  ]
  for (const s of sites) {
    occupied.push({ x: s.x, z: s.z, r: 4.6 }, { x: s.stand.x, z: s.stand.z, r: 3 })
    // freie Sicht vom Rundweg auf den Eingang des Viertels
    for (const lz of [8.4, 11.2, 13.6, 16.4, 19.2, 22]) occupied.push({ ...fromSite(s, 0, lz), r: 2.6 })
  }
  // Brücke, Leuchtturm und das Herz auf der kleinen Insel bleiben frei
  occupied.push({ x: BRIDGE.x, z: BRIDGE.z, r: 6.5 }, { x: ISLETS.turm.x, z: ISLETS.turm.z, r: 2.6 }, { x: ISLETS.herz.x, z: ISLETS.herz.z, r: 1.6 }, { ...TREASURE.chest, r: 1.6 }, { x: ISLETS.omaopa.x, z: ISLETS.omaopa.z, r: 10 }, { x: ISLETS.italien.x, z: ISLETS.italien.z, r: 10 })
  // der Weg auf den Berg und die Kuppe bleiben frei
  for (const b of bergs) {
    occupied.push({ x: b.x, z: b.z, r: BERG_TOP + 1 })
    const foot = fromSite(b.site, b.site.q.berg![0] - b.r, b.site.q.berg![1] + 3)
    for (let i = 1; i < 5; i++) occupied.push({ x: foot.x + ((b.x - foot.x) * i) / 5, z: foot.z + ((b.z - foot.z) * i) / 5, r: 1.7 })
  }
  for (const pc of pieces) if (pc.clear > 0) occupied.push({ x: pc.x, z: pc.z, r: pc.clear })
  for (const m of memorySpots) if (!m.inside) occupied.push({ x: m.x, z: m.z, r: 1.6 })
  for (const h of holeSpots) occupied.push({ x: h.x, z: h.z, r: 2.4 })
  // Platz für die Leute, die im Viertel stehen
  for (const s of sites) for (const at of Object.values(s.q.spots)) occupied.push({ ...fromSite(s, at[0], at[1]), r: 1.3 })
  const free = (x: number, z: number, r: number, pathGap: number) => {
    if (pathDistance(x, z) < pathGap) return false
    return occupied.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r)
  }
  /** fester Boden: mindestens `inset` Meter von der Küste und vom Flussufer weg */
  const dry = (x: number, z: number, inset: number) => landSd(x, z) < -inset && inlandD(x, z) > 1.2 + inset * 0.4
  /** zufälliger Punkt irgendwo auf dem Land (auch Halbinseln und kleine Inseln) */
  const pick = (r0: number, inset: number) => {
    for (let i = 0; i < 30; i++) {
      const x = (rnd() * 2 - 1) * 80
      const z = (rnd() * 2 - 1) * 80
      if (Math.hypot(x, z) > r0 && dry(x, z, inset)) return { x, z }
    }
    return { x: 0, z: 0 }
  }
  const put = (list: Prop[], p: Vec, s: number, color: number) => list.push({ x: p.x, y: heightAt(p.x, p.z) - 0.04, z: p.z, s, rot: rnd() * TAU, color })

  // Blumenbeete: nah am Weg, gut verteilt
  for (let tries = 0; tries < 900 && beds.length < 12; tries++) {
    const p = polar(((beds.length + 0.15 + rnd() * 0.7) / 12) * TAU, 9.5 + rnd() * 40)
    const pd = pathDistance(p.x, p.z)
    if (pd < 1.3 || pd > 4.2 || !dry(p.x, p.z, 2) || !free(p.x, p.z, 1.5, 1.3)) continue
    if (beds.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 10)) continue
    const col = FLOWERS[beds.length % FLOWERS.length]
    const flowers: Prop[] = []
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rnd() * 0.5
      const d = i === 0 ? 0 : 0.55 + rnd() * 0.35
      const fx = p.x + Math.cos(a) * d
      const fz = p.z + Math.sin(a) * d
      flowers.push({ x: fx, y: heightAt(fx, fz) - 0.02, z: fz, s: 1.25 + rnd() * 0.35, rot: rnd() * TAU, color: i % 3 === 2 ? 0xffffff : col })
    }
    occupied.push({ ...p, r: 1.5 })
    beds.push({ id: 'b' + beds.length, x: p.x, z: p.z, flowers })
  }

  let n = 0
  for (let tries = 0; tries < 1400 && n < 56; tries++) {
    const p = pick(9.5, 2)
    const s = 0.85 + rnd() * 0.5
    if (!free(p.x, p.z, 1.4 * s, 1.5)) continue
    occupied.push({ ...p, r: 1.4 * s })
    natureColliders.push({ ...p, r: 0.5 * s })
    const pine = rnd() < 0.22
    const ci = Math.floor(rnd() * CROWNS.length)
    const list = pine ? nature.pines : nature.trees
    put(list, p, s, pine ? 0 : CROWNS[ci])
    const fruit = !pine && ci < 4 && rnd() < 0.34
    trees.push({ ...list[list.length - 1], id: (pine ? 'p' : 't') + (list.length - 1), fruit, pine, note: -1 })
    n++
  }
  for (let i = 0; i < 40; i++) {
    const p = pick(9, 1)
    const s = 0.5 + rnd() * 0.7
    if (!free(p.x, p.z, 0.9 * s, 0.9)) continue
    occupied.push({ ...p, r: 0.9 * s })
    natureColliders.push({ ...p, r: 0.55 * s })
    put(nature.rocks, p, s, 0xbcb4a8)
  }
  for (let i = 0; i < 74; i++) {
    const p = pick(8.5, 1)
    const s = 0.7 + rnd() * 0.6
    if (!free(p.x, p.z, 0.8 * s, 0.7)) continue
    occupied.push({ ...p, r: 0.7 * s })
    put(nature.bushes, p, s, CROWNS[Math.floor(rnd() * 4)])
  }
  for (let i = 0; i < 270; i++) {
    const p = pick(7.6, 0.7)
    if (!free(p.x, p.z, 0.15, 0.15)) continue
    put(nature.flowers, p, 0.8 + rnd() * 0.7, FLOWERS[Math.floor(rnd() * FLOWERS.length)])
  }
  for (let i = 0; i < 1500; i++) {
    const p = pick(7.4, 0.5)
    if (!free(p.x, p.z, 0.05, 0.25)) continue
    put(nature.tufts, p, 0.7 + rnd() * 0.9, TUFTS[Math.floor(rnd() * TUFTS.length)])
  }
  // die große Eiche: ein besonders großer Baum im selben Netz wie alle anderen (kein Zufall, damit sich sonst nichts verschiebt)
  nature.trees.push({ x: OAK.x, y: heightAt(OAK.x, OAK.z) - 0.06, z: OAK.z, s: OAK.s, rot: OAK.rot, color: 0x5fb06a })
  // versteckte Herzen: abseits der Wege, gut verteilt
  let h = 0
  for (let tries = 0; tries < 600 && h < 12; tries++) {
    const p = polar(((h + 0.2 + rnd() * 0.6) / 12) * TAU, 11 + rnd() * 44)
    if (!dry(p.x, p.z, 1.5) || !free(p.x, p.z, 0.9, 2.2)) continue
    if (heartSpots.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 9)) continue
    heartSpots.push({ id: 'h' + h, x: p.x, z: p.z })
    h++
  }
  // eines wartet auf der kleinen Insel im Westen: dafür muss er schwimmen
  heartSpots.push({ id: 'h' + h, x: ISLETS.herz.x, z: ISLETS.herz.z })
  // Zettel in Bäumen: weit auseinander, nicht in Apfelbäumen
  let notes = 0
  for (let tries = 0; tries < 400 && notes < TREE_NOTES; tries++) {
    const t = trees[Math.floor(rnd() * trees.length)]
    if (t.fruit || t.note >= 0) continue
    if (trees.some((o) => o.note >= 0 && Math.hypot(o.x - t.x, o.z - t.z) < 14)) continue
    t.note = notes++
  }
  // Fundstellen am Strand …
  for (let i = 0; i < 40; i++) {
    const phi = 0.3 + ((i + rnd() * 0.7) / 40) * (TAU - 0.6)
    const p = polar(phi, seaR(phi, 0.9 + rnd() * 2))
    const rot = rnd() * TAU
    // nicht in der Flussmündung
    if (inlandD(p.x, p.z) < 3 || landSd(p.x, p.z) > 3.2) continue
    findSpots.push({ id: 's' + i, x: p.x, z: p.z, rot, beach: true, buried: i % 4 === 3 })
  }
  // je zwei an den Stränden der kleinen Inseln
  islets.forEach((c, i) => {
    for (let j = 0; j < 2; j++) {
      const a = rnd() * TAU
      findSpots.push({ id: 'i' + i + j, x: c.x + Math.cos(a) * (c.r + 1.6), z: c.z + Math.sin(a) * (c.r + 1.6), rot: a, beach: true, buried: j === 1 })
    }
  })
  // … und auf der Wiese
  let f = 0
  for (let tries = 0; tries < 700 && f < 20; tries++) {
    const p = polar(((f + rnd()) / 20) * TAU, 10 + rnd() * 46)
    if (!dry(p.x, p.z, 1) || !free(p.x, p.z, 0.7, 0.6)) continue
    findSpots.push({ id: 'w' + f, x: p.x, z: p.z, rot: rnd() * TAU, beach: false, buried: false })
    f++
  }
})()

/** Zaunpfosten um den Garten (auch als Hindernis) */
export const fencePosts: Vec[] = []
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * TAU
  // Öffnung zum Haus hin (Osten)
  if (Math.abs(a) < 0.5 || Math.abs(a - TAU) < 0.5) continue
  fencePosts.push({ x: GARDEN.x + Math.cos(a) * 3.1, z: GARDEN.z + Math.sin(a) * 2.9 })
}

export const islandColliders: Collider[] = [
  { x: 0, z: 0, r: 3.5, h: 5.8 },
  // die Garage rechts am Haus
  { x: 4.3, z: 0, r: 2.15, h: 3.1 },
  ...sites.map((s) => ({ x: s.x, z: s.z, r: s.radius, h: s.height, site: s.id })),
  ...natureColliders,
  ...pieces.flatMap((pc): Collider[] => {
    const at = (lx: number, lz: number, r: number, h = pc.h): Collider => {
      const c = Math.cos(pc.rot)
      const sn = Math.sin(pc.rot)
      return { x: pc.x + lx * c + lz * sn, z: pc.z - lx * sn + lz * c, r, h: h || undefined, site: pc.site.id }
    }
    if (pc.kind === 'stadtzeile') return [at(-2.9, 0, 1.55, 6.5), at(0, 0, 1.55, 7.5), at(2.9, 0, 1.55, 6.5)]
    if (pc.kind === 'lichterbogen') return [at(-2.05, 0, 0.3, 0), at(2.05, 0, 0.3, 0)]
    if (pc.kind === 'promenade') return [at(-2.2, 0.4, 0.75, 0)]
    if (pc.kind === 'pavillon') return [0, 1, 2, 3, 4, 5].map((i) => at(Math.cos((i / 6) * TAU) * 1.9, Math.sin((i / 6) * TAU) * 1.9, 0.22, i === 0 ? 4.2 : 0))
    return pc.r > 0 ? [at(0, 0, pc.r)] : []
  }),
  ...fencePosts.map((f) => ({ x: f.x, z: f.z, r: 0.42 })),
  // Merkpunkte: Eiche, Steinkreis, Wegweiser
  { x: OAK.x, z: OAK.z, r: 0.8, h: 7 },
  ...STONE_RING.stones.map((st) => ({ x: st.x, z: st.z, r: 0.5 })),
  ...signposts.map((sp) => ({ x: sp.x, z: sp.z, r: 0.22 })),
  // Briefkasten neben dem Platz
  { x: 3.3, z: 6.4, r: 0.35 },
  // Bank
  { x: -3.6, z: 6.6, r: 0.8 },
  // Brückengeländer: auf die Brücke kommt man nur von den Enden
  ...[-1, 1].flatMap((side) =>
    [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((along) => ({
      x: BRIDGE.x + BRIDGE.ux * along - BRIDGE.uz * side * 1.8,
      z: BRIDGE.z + BRIDGE.uz * along + BRIDGE.ux * side * 1.8,
      r: 0.42,
    })),
  ),
  // Leuchtturm und Schatztruhe
  { x: ISLETS.turm.x, z: ISLETS.turm.z, r: 1.5, h: 8 },
  { x: TREASURE.chest.x, z: TREASURE.chest.z, r: 0.55 },
]

/** Möbel in der Wohnung (Koordinaten relativ zur Raum-Mitte) */
const HOME_BLOCKS: [number, number, number][] = [
  // die riesige Couch (mit Liegefläche rechts) und das Sideboard an der Rückwand
  [-2.0, -2.5, 0.9],
  [-1.0, -2.5, 0.9],
  [0.05, -2.35, 0.95],
  [0.1, -1.35, 0.7],
  [1.4, -3.0, 0.7],
  // Kühlschrank und Küchenzeile an der rechten Wand
  [2.9, -2.9, 0.6],
  [2.95, -2.0, 0.62],
  [2.95, -1.2, 0.62],
  [2.95, -0.4, 0.62],
  [2.95, 0.4, 0.62],
  // Esstisch mit zwei Stühlen
  [-2.0, 0.9, 0.72],
  [-1.0, 0.9, 0.72],
  [-1.5, 0.05, 0.4],
  // Gitarre neben der Balkontür
  [-3.0, -1.75, 0.4],
  // Balkon: Tischchen, Stühle, Pflanzen
  [-5.1, -1.5, 0.5],
  [-6.0, -1.75, 0.4],
  [-4.2, -1.75, 0.4],
  [-6.2, 0.95, 0.5],
  // Flur: die Treppe nach oben, Schuhregal
  [5.55, -1.0, 1.0],
  [5.55, -2.2, 1.0],
  [4.1, -3.0, 0.5],
  // Garage: Werkbank links, Regal rechts, Reifen
  [8.3, -2.3, 0.65],
  [8.3, -1.1, 0.65],
  [10.7, -2.6, 0.5],
  [10.7, -1.4, 0.5],
  [10.7, -0.2, 0.5],
  [10.4, 2.0, 0.55],
  // Bad: Wanne, Waschbecken, Klo
  [11.8, -2.75, 0.75],
  [12.9, -2.75, 0.75],
  [13.15, -0.85, 0.5],
  [13.1, 0.75, 0.5],
]
/** Wände und Geländer der Wohnung als Strecken [x0, z0, x1, z1] (relativ zur Raum-Mitte) */
const HOME_WALLS: [number, number, number, number][] = [
  [-3.45, -3.6, -3.45, FLAT.door[0]],
  [-3.45, FLAT.door[1], -3.45, 3.6],
  ...[3.45, 7.65, 11.05].map((x): [number, number, number, number] => [x, -3.6, x, FLAT.gap]),
  [FLAT.x0, FLAT.deck[0], -3.45, FLAT.deck[0]],
  [FLAT.x0, FLAT.deck[1], -3.45, FLAT.deck[1]],
]
export const homeColliders: Collider[] = HOME_BLOCKS.map(([x, z, r]) => ({ x: HOME.x + x, z: HOME.z + z, r }))
/** was durch erfüllte Pläne dazukommt (Brett, Stange …): füllt `plans.ts` */
export const homeExtra: Collider[] = []
/** Plätze in der Wohnung, an denen Erinnerungen liegen: Name → [x, z, Höhe] */
export const HOME_SPOTS: Record<string, [number, number, number]> = {
  bett: [-1.3, -1.6, 1.25],
  tisch: [-2.05, 0.9, 1.3],
  essen: [-0.95, 0.9, 1.2],
  kueche: [2.8, -1.4, 1.7],
  theke: [2.8, 0.2, 1.35],
  balkon: [-2.9, -1.75, 1.5],
  sofa: [-1.4, -2.2, 1.2],
  schreibtisch: [1.9, -2.3, 1.1],
}
/** Möbel in den anderen Häusern (je Einrichtung; relativ zur Raum-Mitte) */
const ROOM_BLOCKS: Record<string, [number, number, number][]> = {
  vereinsheim: [[1.6, -2.0, 0.8], [-1.4, -0.4, 1.0], [-1.5, -2.9, 0.5], [2.4, 1.1, 0.5]],
  bootsverleih: [[-1.8, -1.6, 0.5], [1.5, -2.6, 1.2], [-2.6, -0.4, 0.4]],
  fahrradladen: [[-2.2, -1.6, 0.7], [-1.0, -1.6, 0.7], [1.8, -2.7, 1.3], [2.6, 1.0, 0.5], [2.9, -1.9, 0.3]],
  campingkiosk: [[-1.6, -2.6, 1.4], [1.9, -1.4, 1.0], [2.95, 1.1, 0.9], [-2.6, 0.6, 0.5], [-1.6, 1.2, 0.4]],
  kanuclub: [[1.6, -1.6, 0.6], [-1.6, -2.6, 0.9], [-2.9, -2.6, 0.4], [-1.8, 1.2, 1.0]],
  legoladen: [[-3.0, -1.6, 1.3], [-1.3, -1.4, 0.7], [-0.6, -0.4, 0.6], [1.6, -2.0, 0.9], [2.8, 0.2, 0.3], [2.6, 1.4, 0.3], [-2.2, 1.4, 0.4]],
  museumshalle: [[1.6, -1.6, 1.0], [-1.8, -2.3, 0.7], [-0.9, -1.4, 0.3], [-1.6, 1.2, 0.9]],
  // 1. Stock: Mamas und Papas Schlafzimmer mit Schrank, Sessel und Treppe
  og1: [
    [-1.3, -2.3, 1.0],
    [-0.2, -2.3, 1.0],
    [-2.6, -2.9, 0.5],
    [2.6, -1.9, 0.7],
    [2.6, -0.9, 0.6],
    [-2.3, 1.0, 0.6],
    [2.3, 0.9, 0.9],
    [2.3, 2.0, 0.9],
  ],
  // 2. Stock: Arons Zimmer mit Bett, Schreibtisch, Regal und Treppenloch
  og2: [
    [-1.3, -1.9, 1.0],
    [-1.3, -0.9, 0.9],
    [-2.6, -2.9, 0.5],
    [1.9, -2.7, 0.9],
    [2.8, -1.4, 0.5],
    [2.3, 1.0, 0.9],
    [2.3, 2.0, 0.9],
    [-2.6, 1.9, 0.45],
  ],
  cafe: [
    [-1.9, -2.5, 1.0],
    [-0.4, -2.5, 1.0],
    [1.3, -0.6, 0.85],
    [-2.6, 1.0, 0.7],
    [2.8, -2.8, 0.45],
  ],
  loft: [
    [-2.2, -2.4, 1.0],
    [-1.0, -2.4, 0.9],
    [2.6, -2.5, 0.8],
    [2.7, 0.9, 0.6],
  ],
  lokal: [
    [-2.2, -2.7, 0.9],
    [-0.9, -2.7, 0.9],
    [1.9, -0.4, 0.95],
    [-2.3, 0.9, 0.9],
  ],
  hotel: [
    [-2.4, -2.6, 0.95],
    [-1.2, -2.6, 0.95],
    [-1.9, -1.0, 0.75],
    [2.3, -2.4, 1.2],
    [2.9, 1.2, 0.5],
  ],
  tropenhaus: [
    [-2.6, -2.5, 0.9],
    [2.5, -2.4, 1.0],
    [2.8, 0.4, 0.6],
    [-2.8, 1.2, 0.6],
    [0.2, -2.9, 0.7],
  ],
  bootshaus: [
    [1.6, -1.5, 0.9],
    [-2.95, -0.6, 0.5],
    [-1.8, -2.6, 1.0],
    [2.4, -2.4, 0.8],
  ],
  zimmer: [
    [-1.6, -2.5, 1.0],
    [2.6, -2.4, 0.7],
  ],
}
export const roomColliders = (room: string): Collider[] => (room === 'home' ? [...homeColliders, ...homeExtra] : (ROOM_BLOCKS[room] ?? ROOM_BLOCKS[siteById.get(room)?.q.room ?? ''] ?? []).map(([x, z, r]) => ({ x: HOME.x + x, z: HOME.z + z, r })))
/** Platz einer Erinnerung im Haus (Raumkoordinaten) */
export const roomSpot = (m: MemorySpot): Vec => {
  const at = (m.home ? HOME_SPOTS[m.mem.platz] : m.site.q.spots[m.mem.platz]) ?? [0, -0.5]
  return { x: HOME.x + at[0], z: HOME.z + at[1] }
}
export const HOME_SPAWN: Vec = { x: HOME.x, z: HOME.z + 1.7 }
export const HOME_EXIT: Vec = { x: HOME.x, z: HOME.z + 2.95 }

/** Schiebt eine Position aus Hindernissen heraus und hält sie auf der Insel bzw. im Raum. */
export function resolvePosition(p: { x: number; z: number }, radius: number, unlocked: (id: string) => boolean, swim = false) {
  if (worldState.interior) {
    for (const c of roomColliders(worldState.room)) push(p, c, radius)
    if (worldState.room === 'home') {
      for (const [x0, z0, x1, z1] of HOME_WALLS) pushWall(p, HOME.x + x0, HOME.z + z0, HOME.x + x1, HOME.z + z1, radius + 0.28)
      p.x = Math.min(HOME.x + FLAT.x1 - 0.75, Math.max(HOME.x + FLAT.x0 + 0.6, p.x))
    } else p.x = Math.min(HOME.x + HOME.halfW - 0.6, Math.max(HOME.x - HOME.halfW + 0.6, p.x))
    p.z = Math.min(HOME.z + HOME.halfD - 0.25, Math.max(HOME.z - HOME.halfD + 0.9, p.z))
    return
  }
  for (const c of islandColliders) {
    if (c.site && !unlocked(c.site)) {
      push(p, { x: c.x, z: c.z, r: 0.7 }, radius)
      continue
    }
    push(p, c, radius)
  }
  const r = Math.hypot(p.x, p.z)
  if (swim) {
    // er darf ins Wasser: erst weit draußen ist Schluss
    if (r > G.swim) {
      p.x *= G.swim / r
      p.z *= G.swim / r
    }
    return
  }
  // wer nicht schwimmt, bleibt an Land: weg vom Meer, vom Teich und vom Fluss
  if (onBridge(p.x, p.z)) return
  const out = (x: number, z: number) => Math.max(landSd(x, z) - G.walk, 0.5 - inlandD(x, z))
  const d = out(p.x, p.z)
  if (d <= 0) return
  const dock = p.z > 0 && Math.abs(p.x) < 1.15 && p.z < G.radius + G.dockLen - 1.2
  if (dock) p.x = Math.min(1.15, Math.max(-1.15, p.x))
  else if (p.z > 0 && Math.abs(p.x) < 1.6 && p.z < G.radius + G.dockLen) {
    // am Stegrand: nicht ins Wasser rutschen
    p.x = Math.min(1.15, Math.max(-1.15, p.x))
    p.z = Math.min(G.radius + G.dockLen - 1.2, p.z)
  } else {
    const gx = out(p.x + 0.4, p.z) - out(p.x - 0.4, p.z)
    const gz = out(p.x, p.z + 0.4) - out(p.x, p.z - 0.4)
    const gl = Math.hypot(gx, gz) || 1
    p.x -= (gx / gl) * d
    p.z -= (gz / gl) * d
  }
}

/** hält Abstand zu einer Wand (Strecke von a nach b) */
function pushWall(p: { x: number; z: number }, ax: number, az: number, bx: number, bz: number, min: number) {
  const vx = bx - ax
  const vz = bz - az
  const t = Math.min(1, Math.max(0, ((p.x - ax) * vx + (p.z - az) * vz) / (vx * vx + vz * vz)))
  const dx = p.x - (ax + vx * t)
  const dz = p.z - (az + vz * t)
  const d2 = dx * dx + dz * dz
  if (d2 < min * min && d2 > 1e-6) {
    const d = Math.sqrt(d2)
    p.x = ax + vx * t + (dx / d) * min
    p.z = az + vz * t + (dz / d) * min
  }
}

function push(p: { x: number; z: number }, c: Collider, radius: number) {
  const dx = p.x - c.x
  const dz = p.z - c.z
  const min = c.r + radius
  const d2 = dx * dx + dz * dz
  if (d2 < min * min && d2 > 1e-6) {
    const d = Math.sqrt(d2)
    p.x = c.x + (dx / d) * min
    p.z = c.z + (dz / d) * min
  }
}

// ---------------------------------------------------------------- Wegfindung

/**
 * Einfache Route über den Rundweg: erst zum Ring, dann den kürzeren Bogen entlang,
 * dann zum Ziel. Reicht für Herzspur, Karte und Annas Laufwege.
 */
export function route(from: Vec, to: Vec): Vec[] {
  if (dist(from, to) < 9) return [to]
  const out: Vec[] = []
  const rf = Math.hypot(from.x, from.z)
  const rt = Math.hypot(to.x, to.z)
  let a = bearing(from.x, from.z)
  let b = bearing(to.x, to.z)
  // innen (Platz, Haustür) und auf dem Steg führt der Weg über die Südachse
  const southAxis = (p: Vec, r: number) => r < G.plaza + 3 || (p.z > G.radius - 2 && Math.abs(p.x) < 3 && r < G.radius + G.dockLen + 2)
  const viaSouthFrom = southAxis(from, rf)
  const viaSouthTo = southAxis(to, rt)
  if (viaSouthFrom && viaSouthTo) return [to]
  if (viaSouthFrom) a = 0
  if (viaSouthTo) b = 0
  if (Math.abs(rf - G.ring) > 1.5 || viaSouthFrom) out.push(polar(a, G.ring))
  let d = b - a
  while (d > Math.PI) d -= TAU
  while (d < -Math.PI) d += TAU
  const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.14))
  for (let i = 1; i <= steps; i++) out.push(polar(a + (d * i) / steps, G.ring))
  out.push(to)
  return out
}

/** Punkte im festen Abstand entlang einer Route (für die Herzspur) */
export function samplePath(from: Vec, pts: Vec[], spacing: number, first: number, max: number): Vec[] {
  const out: Vec[] = []
  let prev = from
  let next = first
  let walked = 0
  for (const p of pts) {
    const seg = dist(prev, p)
    while (walked + seg >= next && out.length < max) {
      const t = (next - walked) / seg
      out.push({ x: prev.x + (p.x - prev.x) * t, z: prev.z + (p.z - prev.z) * t })
      next += spacing
    }
    walked += seg
    prev = p
    if (out.length >= max) break
  }
  return out
}

// ---------------------------------------------------------------- Raster für Bodenbild, Wasser und Karte

/** Land- und Flussabstand als Raster (einmal berechnet) */
export interface Field {
  n: number
  half: number
  land: Float32Array
  inland: Float32Array
}
let field: Field | null = null
export function worldField(): Field {
  if (field) return field
  const n = 512
  const half = 108
  const land = new Float32Array(n * n)
  const inland = new Float32Array(n * n)
  for (let iz = 0; iz < n; iz++) {
    const z = -half + ((iz + 0.5) / n) * half * 2
    for (let ix = 0; ix < n; ix++) {
      const x = -half + ((ix + 0.5) / n) * half * 2
      land[iz * n + ix] = landSd(x, z)
      inland[iz * n + ix] = Math.hypot(x, z) < 56 ? inlandD(x, z) : 99
    }
  }
  field = { n, half, land, inland }
  return field
}
/** Wert aus dem Raster, weich zwischen den Punkten */
export function sampleField(a: Float32Array, f: Field, x: number, z: number) {
  const u = Math.min(f.n - 1.001, Math.max(0, ((x + f.half) / (f.half * 2)) * f.n - 0.5))
  const v = Math.min(f.n - 1.001, Math.max(0, ((z + f.half) / (f.half * 2)) * f.n - 0.5))
  const i = Math.floor(u)
  const j = Math.floor(v)
  const fu = u - i
  const fv = v - j
  const k = j * f.n + i
  return (a[k] * (1 - fu) + a[k + 1] * fu) * (1 - fv) + (a[k + f.n] * (1 - fu) + a[k + f.n + 1] * fu) * fv
}

/** Wie viel steht zwischen Kamerapunkt a und dem Gezeigten b? 0 = freie Sicht. */
export function blocked(ax: number, az: number, bx: number, bz: number) {
  let n = 0
  const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1
  for (const c of islandColliders) {
    // das Ding, um das es geht, verdeckt sich nicht selbst
    if (Math.hypot(c.x - bx, c.z - bz) < Math.max(0.35, c.r * 0.5)) continue
    const u = Math.min(1, Math.max(0, ((c.x - ax) * (bx - ax) + (c.z - az) * (bz - az)) / l2))
    const off = Math.hypot(c.x - (ax + (bx - ax) * u), c.z - (az + (bz - az) * u))
    // Dünnes (Laternen, Pfosten) stört nur direkt vor der Linse
    if (c.r < 0.3) {
      if (u < 0.6 && off < c.r + 0.3) n += 0.6
      continue
    }
    if (off < c.r + 0.25) n++
    // die Kamera steht mitten in etwas (unter einem Vordach, in einer Hecke)
    if (Math.hypot(c.x - ax, c.z - az) < c.r + 0.9) n++
  }
  return n
}
