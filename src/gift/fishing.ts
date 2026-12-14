import { pop } from '../audio/sound'
import { plop, reel, splash } from './sounds'
import { G } from './config'
import { landCatch, startAct, toast } from './inventory'
import { runtime } from './runtime'
import { spiel } from './story'
import { useGift } from './store'
import { FISH } from './things'
import { TAU, fishR, isWater, landSd, onDock, polar } from './world'

/**
 * Angeln: Schatten schwimmen ums Ufer. Auswerfen, warten, bis der Schwimmer untertaucht,
 * dann schnell einholen. Wer zu früh zieht, verscheucht den Fisch.
 */
export interface Swimmer {
  /** Fisch-Art, 'flasche' oder 'stiefel' */
  kind: string
  phi: number
  r: number
  dir: number
  speed: number
  x: number
  z: number
  yaw: number
  scale: number
  state: 'schwimmt' | 'kommt' | 'knabbert' | 'flieht'
  /** unsichtbar bis (s) */
  hidden: number
  /** 0…1 für weiches Ein-/Ausblenden */
  alpha: number
}

const COUNT = 8
export const shoal: Swimmer[] = []

function pickKind(): { kind: string; scale: number } {
  const s = useGift.getState()
  const bottles = s.notes.filter((n) => n.startsWith('f')).length
  if (bottles < spiel.flaschenpost.length && !shoal.some((f) => f.kind === 'flasche') && Math.random() < 0.3) return { kind: 'flasche', scale: 0.6 }
  if (Math.random() < 0.06) return { kind: 'stiefel', scale: 0.75 }
  const total = FISH.reduce((a, f) => a + f.weight, 0)
  let r = Math.random() * total
  for (const f of FISH) {
    r -= f.weight
    if (r <= 0) return { kind: f.id, scale: f.shadow }
  }
  return { kind: FISH[0].id, scale: FISH[0].shadow }
}

function spawn(f: Swimmer, now: number, delay = 0) {
  const k = pickKind()
  f.kind = k.kind
  f.scale = k.scale
  // nicht direkt am Steg auftauchen
  f.phi = 0.25 + Math.random() * (TAU - 0.5)
  f.r = 0.3 + Math.random() * 3.4
  f.dir = Math.random() < 0.5 ? -1 : 1
  f.speed = k.kind === 'flasche' || k.kind === 'stiefel' ? 0.25 : 0.7 + Math.random() * 0.7
  f.state = 'schwimmt'
  f.hidden = now + delay
  f.alpha = 0
  const p = polar(f.phi, fishR(f.phi) + f.r)
  f.x = p.x
  f.z = p.z
}

for (let i = 0; i < COUNT; i++) {
  const f = { kind: '', phi: 0, r: 0, dir: 1, speed: 1, x: 0, z: 0, yaw: 0, scale: 1, state: 'schwimmt', hidden: 0, alpha: 0 } as Swimmer
  spawn(f, 0)
  // gut verteilt starten, zwei davon in der Nähe des Stegs
  f.phi = i < 2 ? (i ? 0.2 : TAU - 0.2) : ((i - 1.5) / (COUNT - 2)) * TAU
  shoal.push(f)
}

export const line = {
  phase: 'aus' as 'aus' | 'wurf' | 'warten' | 'biss' | 'zug',
  /** so lange wartet man höchstens, bis ein Fisch auftaucht (s) */
  patience: 4,
  /** Beginn der Phase (s) */
  t: 0,
  /** Schwimmer */
  x: 0,
  z: 0,
  /** wie tief er gerade eintaucht (0…1) */
  dip: 0,
  fish: -1,
  nibbles: 0,
  nextAt: 0,
  caught: '',
}

const setUi = (f: 'aus' | 'warten' | 'biss') => {
  if (useGift.getState().fishing !== f) useGift.setState({ fishing: f })
}

/** Kann er von hier aus angeln? */
export function canFish() {
  const p = runtime.player
  if (runtime.swimming) return false
  return landSd(p.x, p.z) > 0.4 || (onDock(p.x, p.z) && p.z > G.radius + 1)
}

export function cast() {
  if (line.phase !== 'aus') return
  const p = runtime.player
  // auf den nächsten Schatten zielen, sonst geradeaus aufs Wasser
  let best = -1
  let bestD = 9
  shoal.forEach((f, i) => {
    const d = Math.hypot(f.x - p.x, f.z - p.z)
    if (f.state === 'schwimmt' && f.alpha > 0.5 && d < bestD) {
      bestD = d
      best = i
    }
  })
  // erst auf den Schatten zielen; liegt der zu flach am Ufer, geradeaus aufs Wasser
  const aims: [number, number, number][] = []
  if (best >= 0) aims.push([shoal[best].x - p.x, shoal[best].z - p.z, Math.min(6.4, Math.max(3.2, bestD - 0.4))])
  if (onDock(p.x, p.z)) {
    aims.push([Math.sin(runtime.playerYaw), Math.cos(runtime.playerYaw), 4.8])
    aims.push([p.x >= 0 ? 1 : -1, 0.2, 4.8])
  } else {
    // vom Land weg: dorthin, wo das Wasser tiefer wird
    aims.push([landSd(p.x + 0.6, p.z) - landSd(p.x - 0.6, p.z), landSd(p.x, p.z + 0.6) - landSd(p.x, p.z - 0.6), 4.8])
    aims.push([p.x, p.z, 4.8])
  }
  let dx = 0
  let dz = 1
  let len = 4.8
  let ok = false
  for (const [ax, az, al] of aims) {
    const l = Math.hypot(ax, az) || 1
    dx = ax / l
    dz = az / l
    for (const tryLen of [al, 5.6, 6.4, 4]) {
      if (isWater(p.x + dx * tryLen, p.z + dz * tryLen)) {
        len = tryLen
        ok = true
        break
      }
    }
    if (ok) break
  }
  if (!ok) return toast('Von hier kommst du nicht ans Wasser.')
  line.x = p.x + dx * len
  line.z = p.z + dz * len
  line.phase = 'wurf'
  line.t = runtime.time
  line.fish = -1
  line.dip = 0
  line.caught = ''
  startAct('werfen', 520, { x: line.x, z: line.z })
  pop(0.7)
  setUi('warten')
  useGift.getState().markHint('angeln')
}

/**
 * Ist lange kein Schatten in der Nähe, taucht einer auf: Der am weitesten entfernte Fisch
 * kommt ein paar Meter neben dem Schwimmer aus der Tiefe. So wartet man nie ewig.
 */
function lure(t: number) {
  const p = runtime.player
  let far = -1
  let farD = 14
  shoal.forEach((f, i) => {
    const d = Math.hypot(f.x - p.x, f.z - p.z)
    if (f.state === 'schwimmt' && d > farD) {
      farD = d
      far = i
    }
  })
  if (far < 0) return -1
  const f = shoal[far]
  const r = Math.hypot(line.x, line.z)
  const phi = Math.atan2(-line.x, line.z)
  // vom Steg weg auftauchen
  const side = (((phi % TAU) + TAU) % TAU) < Math.PI ? 1 : -1
  f.r = Math.min(3.9, Math.max(0.3, r + 1.2 - fishR(phi)))
  f.phi = phi + (side * (5.5 + Math.random() * 1.5)) / (fishR(phi) + f.r)
  const q = polar(f.phi, fishR(f.phi) + f.r)
  f.x = q.x
  f.z = q.z
  f.alpha = 0
  f.hidden = t
  return far
}

function end() {
  line.phase = 'aus'
  line.fish = -1
  setUi('aus')
}

/** Abbrechen (z. B. weil er losläuft) */
export function cancelLine() {
  if (line.phase === 'aus' || line.phase === 'zug') return
  const f = shoal[line.fish]
  if (f) f.state = 'flieht'
  end()
}

/** Knopf oder Tipp: einholen */
export function pull() {
  const f = shoal[line.fish]
  if (line.phase === 'biss' && f) {
    line.phase = 'zug'
    line.t = runtime.time
    line.caught = f.kind
    reel()
    splash(true)
    runtime.fx.push({ kind: 'spritzer', x: line.x, y: -0.4, z: line.z, n: 12 })
    setUi('aus')
    return
  }
  if (line.phase === 'warten') {
    if (f && f.state !== 'schwimmt') {
      f.state = 'flieht'
      toast('Zu früh! Warte, bis der Schwimmer ganz untertaucht.')
    }
    reel()
    end()
  }
}

export function updateFishing(t: number, dt: number) {
  const p = runtime.player
  // ---------------------------------------------------- Schwarm
  shoal.forEach((f, i) => {
    const visible = t >= f.hidden
    f.alpha = Math.min(1, Math.max(0, f.alpha + (visible && f.state !== 'flieht' ? dt * 1.2 : -dt * 2.5)))
    if (f.state === 'flieht') {
      // schnell weg vom Ufer
      const r = Math.hypot(f.x, f.z) || 1
      f.x += (f.x / r) * 3.2 * dt
      f.z += (f.z / r) * 3.2 * dt
      f.yaw = Math.atan2(f.x, f.z)
      if (f.alpha <= 0) spawn(f, t, 8 + Math.random() * 10)
      return
    }
    if (f.state === 'schwimmt') {
      f.phi += ((f.dir * f.speed) / f.r) * dt
      // am Steg umdrehen
      const a = ((f.phi % TAU) + TAU) % TAU
      if (a < 0.09 || a > TAU - 0.09) {
        f.dir *= -1
        f.phi += f.dir * 0.02
      }
      f.r += Math.sin(t * 0.3 + i * 2.1) * 0.12 * dt
      f.r = Math.min(3.9, Math.max(0, f.r))
      const q = polar(f.phi, fishR(f.phi) + f.r)
      const yaw = Math.atan2(q.x - f.x, q.z - f.z)
      if (Math.hypot(q.x - f.x, q.z - f.z) > 1e-4) f.yaw = yaw
      f.x = q.x
      f.z = q.z
      return
    }
    // kommt oder knabbert: zum Schwimmer
    const dx = line.x - f.x
    const dz = line.z - f.z
    const d = Math.hypot(dx, dz)
    f.yaw = Math.atan2(dx, dz)
    if (f.state === 'kommt') {
      const v = Math.min(d, 1.5 * dt)
      if (d > 0.5) {
        f.x += (dx / d) * v
        f.z += (dz / d) * v
      } else {
        f.state = 'knabbert'
        line.nibbles = f.kind === 'flasche' || f.kind === 'stiefel' ? 0 : Math.floor(Math.random() * 3)
        line.nextAt = t + 0.5 + Math.random() * 0.9
      }
    }
  })

  // ---------------------------------------------------- Leine
  line.dip = Math.max(0, line.dip - dt * 3)
  if (line.phase === 'aus') return
  // zu weit weggelaufen oder Angel weggesteckt
  if (useGift.getState().tool !== 'angel' || Math.hypot(line.x - p.x, line.z - p.z) > 9) return cancelLine()
  if (line.phase === 'wurf') {
    if (t - line.t > 0.95) {
      line.phase = 'warten'
      line.t = t
      line.nextAt = t + 1
      line.patience = 1.5 + Math.random() * 2.5
      plop()
      runtime.fx.push({ kind: 'spritzer', x: line.x, y: -0.4, z: line.z, n: 5 })
    }
    return
  }
  if (line.phase === 'warten') {
    const f = shoal[line.fish]
    if (!f) {
      // schaut sich ein Fisch den Schwimmer an?
      if (t > line.nextAt) {
        line.nextAt = t + 0.6
        let best = -1
        let bestD = 3.6
        shoal.forEach((s, i) => {
          const d = Math.hypot(s.x - line.x, s.z - line.z)
          if (s.state === 'schwimmt' && s.alpha > 0.5 && d < bestD) {
            bestD = d
            best = i
          }
        })
        if (best < 0 && t - line.t > line.patience) best = lure(t)
        if (best >= 0) {
          line.fish = best
          shoal[best].state = 'kommt'
        }
      }
    } else if (f.state === 'knabbert' && t > line.nextAt) {
      if (line.nibbles > 0) {
        line.nibbles--
        line.dip = 0.45
        line.nextAt = t + 0.7 + Math.random() * 1.1
        plop(true)
      } else {
        line.phase = 'biss'
        line.t = t
        line.dip = 1
        splash(false)
        runtime.fx.push({ kind: 'spritzer', x: line.x, y: -0.4, z: line.z, n: 8 })
        try {
          navigator.vibrate?.(70)
        } catch {
          /* egal */
        }
        setUi('biss')
      }
    }
    return
  }
  if (line.phase === 'biss') {
    line.dip = 1
    const f = shoal[line.fish]
    const window = f && (f.kind === 'flasche' || f.kind === 'stiefel') ? 5 : 1.15
    if (t - line.t > window) {
      if (f) f.state = 'flieht'
      toast('Entwischt! Beim nächsten Mal schneller einholen.')
      end()
    }
    return
  }
  if (line.phase === 'zug' && t - line.t > 0.55) {
    const f = shoal[line.fish]
    const kind = line.caught
    if (f) spawn(f, t, 14 + Math.random() * 12)
    end()
    landCatch(kind)
  }
}
