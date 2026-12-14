import { chime, pop } from '../audio/sound'
import { addItem, bump, showCard, startAct, toast, today } from './inventory'
import { earn, hasPlan } from './plans'
import { runtime } from './runtime'
import { fanfare, splash, thud } from './sounds'
import { crewHome } from './actions'
import { spiel } from './story'
import { useGift } from './store'
import { coastR, groundAt, heightAt, islandColliders, onDock, pieces, polar, river, type Piece, type Vec, isWater } from './world'
import { G } from './config'

/**
 * Arons Extras: das Motorrad vor dem Haus, Müll auf der Wiese, Bänke zum Hinsetzen, Äpfel essen.
 * Alles hier ist spielerisch und schnell: ein Tipp, eine kurze Antwort.
 */

/** der nächste Satz aus einer Liste, der Reihe nach (merkt sich die Stelle im Spielstand) */
export function nextLine(key: string, list: string[]) {
  const s = useGift.getState()
  const n = s.counts['z:' + key] ?? 0
  useGift.setState({ counts: { ...s.counts, ['z:' + key]: n + 1 } })
  return list[n % list.length]
}

// ---------------------------------------------------------------- Motorrad

/** wo das Motorrad am Anfang steht: rechts vor der Haustür, schräg zum Weg */
export const BIKE_HOME = { x: 2.7, z: 5.4, yaw: 2.5 }

/** Farbe je Werkstatt-Plan: Blau, Rot oder Gold */
export const bikeColor = (plans: string[]) => (plans.includes('goldlack') ? '#ffd23f' : plans.includes('lack') ? '#d9534a' : '#3b8fe3')

export type VehicleId = 'motorrad' | 'roller' | 'schnee'
/** wo die Fahrzeuge zu Hause stehen: vor der Haustür und vor der Garage */
export const VEHICLE_HOME: Record<VehicleId, { x: number; z: number; yaw: number }> = { motorrad: BIKE_HOME, roller: { x: 5.6, z: 5.6, yaw: 2.3 }, schnee: { x: 8.4, z: 5.2, yaw: 2.4 } }
/** die gebastelten Fahrzeuge gibt es erst, wenn Papa und Aron sie gebaut haben */
export const VEHICLES: VehicleId[] = ['motorrad', 'roller', 'schnee']
export const hasVehicle = (id: VehicleId, s = useGift.getState()) => id === 'motorrad' || s.plans.includes(id)
export const parkedAt = (id: VehicleId) => (id === 'motorrad' ? runtime.bike : runtime.parked[id])
const setParked = (id: VehicleId, at: { x: number; z: number; yaw: number }) => {
  if (id === 'motorrad') runtime.bike = at
  else runtime.parked[id] = at
}
/** so schnell fährt es (Motorrad mit Turbo noch schneller, die Schneemaschine gemütlich) */
export const rideSpeed = () => (runtime.vehicle === 'roller' ? 9 : runtime.vehicle === 'schnee' ? 6.5 : hasPlan('turbo') ? 13.5 : 10.5)

export function mount(id: VehicleId = 'motorrad') {
  if (runtime.riding || runtime.swimming || runtime.act || !hasVehicle(id)) return
  const b = parkedAt(id)
  runtime.vehicle = id
  runtime.player.set(b.x, heightAt(b.x, b.z), b.z)
  runtime.playerYaw = b.yaw
  runtime.riding = true
  runtime.target = null
  runtime.pending = null
  thud(id === 'schnee' ? 0.6 : 0.9)
  chime(id === 'roller' ? [330, 440] : [196, 262], 0.08, 0.12, id === 'roller' ? 'triangle' : 'sawtooth')
  const pr = spiel.bastel.projekte.find((p) => p.id === id)
  toast(pr?.saetze?.length ? nextLine('fahr:' + id, pr.saetze) : nextLine('motorrad', spiel.motorrad.los), id === 'motorrad' ? 'motorrad' : 'teil')
  bump('aufsteigen')
  if (id !== 'motorrad') bump('fahr:' + id)
}

/** absteigen: das Fahrzeug bleibt stehen, er stellt sich daneben */
export function dismount(quiet = false) {
  if (!runtime.riding) return
  const p = runtime.player
  const id = runtime.vehicle
  setParked(id, { x: p.x, z: p.z, yaw: runtime.playerYaw })
  // im Wasser bleibt es nie stehen: dann steht es wieder vor dem Haus
  if (isWater(p.x, p.z)) {
    setParked(id, { ...VEHICLE_HOME[id] })
    toast(spiel.motorrad.zurueck, 'motorrad')
  }
  runtime.riding = false
  runtime.speed = 0
  // ein Schritt zur Seite, damit er nicht im Motorrad steht
  p.x += Math.cos(runtime.playerYaw) * 0.9
  p.z -= Math.sin(runtime.playerYaw) * 0.9
  if (!quiet) pop(1.1)
}

export function honk() {
  if (!runtime.riding) return
  chime([440, 554.4], 0.12, 0.25, 'square')
  window.setTimeout(() => chime([440, 554.4], 0.12, 0.25, 'square'), 260)
  toast(nextLine('hupe', spiel.motorrad.hupe), 'motorrad')
  bump('hupen')
}

// ---------------------------------------------------------------- Müll

export interface Trash extends Vec {
  id: string
  kind: 'dose' | 'flasche' | 'tuete' | 'papier'
  rot: number
}

function hash01(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

const KINDS: Trash['kind'][] = ['dose', 'flasche', 'tuete', 'papier']

/** mögliche Plätze auf der Wiese: fest, damit nichts im Haus oder im Wasser landet */
const TRASH_SPOTS: Trash[] = (() => {
  const out: Trash[] = []
  for (let i = 0; i < 90 && out.length < 48; i++) {
    const phi = hash01('mphi' + i) * Math.PI * 2
    const r = 8 + hash01('mr' + i) * Math.max(4, coastR(phi) - 14)
    const p = polar(phi, r)
    if (Math.hypot(p.x, p.z) < 7) continue
    // nicht in Hindernissen (Häuser, Bäume kommen später dazu, die sind klein genug)
    if (islandColliders.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r + 1.0)) continue
    // nicht auf dem Steg und nicht zu nah am Weg zum Haus
    if (Math.abs(p.x) < 2.2 && p.z > 0) continue
    out.push({ id: 'm' + i, x: p.x, z: p.z, kind: KINDS[i % KINDS.length], rot: hash01('mrot' + i) * Math.PI * 2 })
  }
  return out
})()

const PER_DAY = 10
let trashCache: { date: string; list: Trash[] } = { date: '', list: [] }

/** Was heute herumliegt: jeden Tag andere Stellen */
export function trashToday(): Trash[] {
  const date = today()
  if (trashCache.date === date) return trashCache.list
  const list = [...TRASH_SPOTS].sort((a, b) => hash01(date + a.id) - hash01(date + b.id)).slice(0, PER_DAY)
  trashCache = { date, list }
  return list
}

export function trashLeft(): Trash[] {
  const s = useGift.getState()
  const taken = s.shells.date === today() ? s.shells.taken : []
  return trashToday().filter((t) => !taken.includes(t.id))
}

export function pickTrash(id: string) {
  const t = trashLeft().find((x) => x.id === id)
  if (!t || runtime.act) return
  startAct('pfluecken', 650, t)
  window.setTimeout(() => {
    const s = useGift.getState()
    const taken = s.shells.date === today() ? s.shells.taken : []
    if (taken.includes(id)) return
    useGift.setState({ shells: { date: today(), taken: [...taken, id] } })
    runtime.fx.push({ kind: 'funkeln', x: t.x, y: 0.4, z: t.z, n: 6 })
    pop(1.4)
    earn(spiel.muell.muenze, true)
    bump('muell')
    toast(`${nextLine('muell', spiel.muell.danke)} +${spiel.muell.muenze} Münze`, 'muell')
    if (trashLeft().length === 0) window.setTimeout(() => toast(spiel.muell.voll, 'stern'), 1400)
  }, 420)
}

// ---------------------------------------------------------------- Boote

export type BoatId = 'schlauchboot' | 'segelboot'
export const BOATS: BoatId[] = ['schlauchboot', 'segelboot']
/** wo die Boote am Steg liegen: rechts das Schlauchboot, links das Segelboot */
export const BOAT_HOME: Record<BoatId, { x: number; z: number; yaw: number }> = { schlauchboot: { x: 3.2, z: G.radius + 27, yaw: 0 }, segelboot: { x: -3.8, z: G.radius + 27.5, yaw: 0 } }
export const boatSpeed = () => (runtime.afloat === 'segelboot' ? 8.5 : 5.5)
/** kann ein Boot hier schwimmen? (tief genug, nicht am Steg) */
export const boatable = (x: number, z: number) => !onDock(x, z) && groundAt(x, z) < -0.8
/** wie tief er im Boot sitzt */
export const boatSeatY = () => (runtime.afloat === 'segelboot' ? 0.0 : -0.1)

/** Bojen draußen: hier gibt es die Wasserspiele (zwei im Meer, eine im Fluss) */
export const BUOYS: { kind: 'wellen' | 'regatta' | 'rettung'; x: number; z: number }[] = [
  { kind: 'wellen', x: 16, z: G.radius + 32 },
  { kind: 'regatta', x: -6, z: G.radius + 42 },
  { kind: 'rettung', x: river[4].x, z: river[4].z },
]

export function boardBoat(id: BoatId) {
  if (runtime.afloat || runtime.riding || runtime.swimming || runtime.act) return
  const b = runtime.boats[id]
  runtime.afloat = id
  runtime.player.set(b.x, boatSeatY(), b.z)
  runtime.playerYaw = b.yaw
  runtime.target = null
  runtime.pending = null
  thud(0.7)
  splash(false)
  toast(runtime.crew === 'papa' ? nextLine('papaboot', spiel.familie.papa.bootLos) : nextLine('boot', spiel.boote.los), 'boot')
  bump('boot')
  if (runtime.crew === 'papa') bump('papaboot')
  bump('boot:' + id)
}

/** das Ufer in der Nähe: ein Punkt an Land (oder auf dem Steg), höchstens 2.6 m weit weg */
export function shoreNear(): Vec | null {
  const p = runtime.player
  let best: Vec | null = null
  let bestD = 2.6
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    for (const d of [1.2, 1.8, 2.4]) {
      const x = p.x + Math.sin(a) * d
      const z = p.z + Math.cos(a) * d
      if (d < bestD && (onDock(x, z) || (!isWater(x, z) && groundAt(x, z) > -0.3))) {
        best = { x, z }
        bestD = d
      }
    }
  }
  return best
}

/** aussteigen: das Boot bleibt liegen, er steigt ans Ufer */
export function leaveBoat() {
  const id = runtime.afloat
  if (!id) return
  const shore = shoreNear()
  if (!shore) return toast(spiel.boote.ufer, 'boot')
  runtime.boats[id] = { x: runtime.player.x, z: runtime.player.z, yaw: runtime.playerYaw }
  runtime.afloat = null
  runtime.speed = 0
  runtime.player.set(shore.x, heightAt(shore.x, shore.z), shore.z)
  pop(1.1)
}

/** zurück zum Steg: Boot und Aron liegen wieder dort, wo sie losgefahren sind */
export function boatHome() {
  const id = runtime.afloat
  if (!id) return
  runtime.boats[id] = { ...BOAT_HOME[id] }
  runtime.afloat = null
  runtime.speed = 0
  const b = BOAT_HOME[id]
  const x = Math.max(-1.0, Math.min(1.0, b.x))
  runtime.player.set(x, heightAt(x, b.z), b.z)
  runtime.playerYaw = b.x > 0 ? Math.PI / 2 : -Math.PI / 2
  toast(spiel.boote.zurueck, 'boot')
  if (runtime.crew) window.setTimeout(() => crewHome(), 1800)
  pop(1.1)
}

// ---------------------------------------------------------------- Teile für Papas Werkstatt

export interface Part extends Vec {
  id: string
  kind: 'schraube' | 'zahnrad' | 'brett' | 'feder' | 'rad'
  rot: number
}
const PART_KINDS: Part['kind'][] = ['schraube', 'zahnrad', 'brett', 'feder', 'rad']

/** Plätze für Teile: ein bisschen weiter weg vom Haus als der Müll, damit er die Insel absucht */
const PART_SPOTS: Part[] = (() => {
  const out: Part[] = []
  for (let i = 0; i < 120 && out.length < 40; i++) {
    const phi = hash01('tphi' + i) * Math.PI * 2
    const r = 11 + hash01('tr' + i) * Math.max(4, coastR(phi) - 16)
    const p = polar(phi, r)
    if (Math.hypot(p.x, p.z) < 9) continue
    if (islandColliders.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r + 1.0)) continue
    if (Math.abs(p.x) < 2.2 && p.z > 0) continue
    if (TRASH_SPOTS.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 1.6)) continue
    out.push({ id: 't' + i, x: p.x, z: p.z, kind: PART_KINDS[i % PART_KINDS.length], rot: hash01('trot' + i) * Math.PI * 2 })
  }
  return out
})()

const PARTS_PER_DAY = 6
let partCache: { date: string; list: Part[] } = { date: '', list: [] }

/** Welche Teile heute herumliegen: jeden Tag andere Stellen */
export function partsToday(): Part[] {
  const date = today()
  if (partCache.date === date) return partCache.list
  const list = [...PART_SPOTS].sort((a, b) => hash01(date + a.id) - hash01(date + b.id)).slice(0, PARTS_PER_DAY)
  partCache = { date, list }
  return list
}

export function partsLeft(): Part[] {
  const s = useGift.getState()
  const taken = s.shells.date === today() ? s.shells.taken : []
  return partsToday().filter((t) => !taken.includes(t.id))
}

export function pickPart(id: string) {
  const t = partsLeft().find((x) => x.id === id)
  if (!t || runtime.act) return
  startAct('pfluecken', 650, t)
  window.setTimeout(() => {
    const s = useGift.getState()
    const taken = s.shells.date === today() ? s.shells.taken : []
    if (taken.includes(id)) return
    useGift.setState({ shells: { date: today(), taken: [...taken, id] } })
    runtime.fx.push({ kind: 'funkeln', x: t.x, y: 0.4, z: t.z, n: 6 })
    pop(1.5)
    addItem('teil', 1, true)
    bump('teil')
    toast(`${nextLine('teil', spiel.bastel.teil.danke)} +1 ${spiel.bastel.teil.name}`, 'teil')
  }, 420)
}

/** Mit Papa ein Projekt bauen: Teile weg, Projekt da (steht dann wie ein Plan im Spielstand) */
export function buildProject(id: string) {
  const s = useGift.getState()
  const pr = spiel.bastel.projekte.find((p) => p.id === id)
  if (!pr || s.plans.includes(id) || (s.bag.teil ?? 0) < pr.teile) return
  useGift.setState({ bag: { ...s.bag, teil: (s.bag.teil ?? 0) - pr.teile }, plans: [...s.plans, id], hearts: [...s.hearts, 'pl:' + id], heartBump: s.heartBump + 1, bastelOpen: false })
  fanfare()
  bump('gebaut')
  showCard({ icon: 'plan:' + id, kicker: spiel.bastel.name, title: pr.name, text: pr.fertig })
}

// ---------------------------------------------------------------- Bänke

/** Kulissen, auf die man sich setzen kann (Sitzfläche am Ursprung, Blick nach +z) */
export const BENCH_KINDS = ['bank']
/** Bänke außerhalb der Viertel: vor dem Haus und an der Eiche */
export const EXTRA_BENCHES: { x: number; z: number; rot: number }[] = [
  { x: -4.6, z: 7.8, rot: 2.6 },
  { x: 6.2, z: -5.4, rot: -0.9 },
]
for (const b of EXTRA_BENCHES) islandColliders.push({ x: b.x, z: b.z, r: 0.75 })

export interface Bench extends Vec {
  id: string
  rot: number
  piece?: Piece
}
export const benches: Bench[] = [
  ...EXTRA_BENCHES.map((b, i) => ({ id: 'x' + i, x: b.x, z: b.z, rot: b.rot })),
  ...pieces.filter((pc) => BENCH_KINDS.includes(pc.kind)).map((pc, i) => ({ id: 'p' + i, x: pc.x, z: pc.z, rot: pc.rot, piece: pc })),
]
/** Blick von der Bank: der Punkt vor der Sitzfläche */
export const benchFront = (b: Bench, d = 1.1): Vec => ({ x: b.x + Math.sin(b.rot) * d, z: b.z + Math.cos(b.rot) * d })

export function sitOnBench(id: string, say: (text: string, focus: { x: number; z: number; h: number }) => void) {
  const b = benches.find((x) => x.id === id)
  if (!b || runtime.act || runtime.riding) return
  runtime.player.set(b.x, heightAt(b.x, b.z), b.z)
  runtime.playerYaw = b.rot
  startAct('sitzen', 4200, benchFront(b, 4))
  bump('bank')
  const f = benchFront(b, 2.5)
  window.setTimeout(() => say(nextLine('bank', spiel.baenke.saetze), { x: f.x, z: f.z, h: 1.0 }), 500)
}

// ---------------------------------------------------------------- Essen

export function eatApple() {
  const s = useGift.getState()
  if ((s.bag.apfel ?? 0) <= 0 || runtime.act) return
  addItem('apfel', -1, true)
  useGift.setState({ bagOpen: false })
  startAct('trinken', 1100)
  window.setTimeout(() => {
    pop(1.2)
    runtime.fx.push({ kind: 'apfel', x: runtime.player.x, y: 1.2, z: runtime.player.z, n: 3 })
    toast(nextLine('essen', spiel.essen.apfel), 'apfel')
    bump('essen')
  }, 600)
}
