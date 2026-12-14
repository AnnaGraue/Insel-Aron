import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { CURVE } from '../config'
import { curveUniforms } from '../materials/curve'
import { CAM, HOME, FLAT } from './config'
import { runtime } from './runtime'
import { isUnlocked, useGift, type Page } from './store'
import { DOCK_MEET, DOCK_START, blocked, groundAt, heightAt, islandColliders } from './world'

function wrap(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

const look = new THREE.Vector3()
const focus = new THREE.Vector3()
const pos = new THREE.Vector3()
const titlePos = new THREE.Vector3()
const titleLook = new THREE.Vector3()
const dir = new THREE.Vector2()

const shotPos = new THREE.Vector3()
const shotLook = new THREE.Vector3()
const lastPos = new THREE.Vector3()
const lastLook = new THREE.Vector3()

interface P2 {
  x: number
  z: number
}

/** Steht zwischen Kamera und Motiv ein Haus? (0 = frei) */
type Side = { v: number; dth?: number }

/** Nebenfiguren, die zwischen Kamera und den beiden stehen */
function crowd(ax: number, az: number, bx: number, bz: number) {
  let n = 0
  const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1
  for (const c of Object.values(runtime.npcs)) {
    if (!c.shown) continue
    const u = Math.min(1, Math.max(0, ((c.x - ax) * (bx - ax) + (c.z - az) * (bz - az)) / l2))
    if (u < 0.85 && Math.hypot(c.x - (ax + (bx - ax) * u), c.z - (az + (bz - az) * u)) < 0.75) n++
  }
  return n
}

/** Beide im Bild. angle 0: ganz nah beieinander von der Seite, sonst schräg von hinter ihm, damit beide ins hohe Bild passen. */
function twoShot(o: P2, age: number, side: Side, fresh: boolean, angle: number) {
  const p = runtime.player
  const push = 1 - Math.exp(-age / 5)
  const mx = (p.x + o.x) / 2
  const mz = (p.z + o.z) / 2
  const dx = o.x - p.x
  const dz = o.z - p.z
  const d = Math.hypot(dx, dz) || 1
  const nx = dz / d
  const nz = -dx / d
  const th = angle || (d < 1 ? 1.3 : 0.74)
  const D = Math.max(3.3, ((d * Math.sin(th)) / 2 + 0.62) / 0.205) - push * 0.3
  if (fresh) {
    // beide Seiten und leicht gedrehte Winkel probieren: freie Sicht gewinnt
    let best = Infinity
    for (const dth of [0, -0.32, 0.32, -0.62])
      for (const sg of [1, -1]) {
        const t2 = th + dth
        const x = mx - (dx / d) * Math.cos(t2) * D + nx * Math.sin(t2) * sg * D
        const z = mz - (dz / d) * Math.cos(t2) * D + nz * Math.sin(t2) * sg * D
        const sc = (blocked(x, z, mx, mz) + crowd(x, z, mx, mz)) * 10 + Math.abs(dth) * 4 + Math.hypot(x - lastPos.x, z - lastPos.z) * 0.05
        if (sc < best) {
          best = sc
          side.v = sg
          side.dth = dth
        }
      }
  }
  const t2 = th + (side.dth ?? 0)
  const my = (heightAt(p.x, p.z) + heightAt(o.x, o.z)) / 2
  shotPos.set(mx + (-(dx / d) * Math.cos(t2) + nx * Math.sin(t2) * side.v) * D, my + 1.5, mz + (-(dz / d) * Math.cos(t2) + nz * Math.sin(t2) * side.v) * D)
  shotLook.set(mx, my + 0.92, mz)
}

/**
 * Einstellung einer Filmszene: schreibt Kamerapunkt und Blickpunkt in shotPos/shotLook.
 * sie = über seine Schulter auf sie · er = aus ihrer Sicht auf ihn · beide = von der Seite ·
 * ort = die Sache, um die es geht · weit = von oben · aussicht = hinter den beiden in die Ferne.
 * Gibt einen Schlüssel zurück: ändert er sich, wird hart geschnitten.
 */
function filmShot(page: Page | null, age: number, side: Side, keyBefore: string): string {
  const p = runtime.player
  if (!page) {
    // gemeinsame Aktion (Kuss, Tanz, Kopfstand …): beide von der Seite
    // steht Anna bei ihm, wird noch einmal geschaut, ob die Sicht frei ist
    const key = runtime.duo && !runtime.duo.arrived ? 'duo' : 'duo+'
    twoShot(runtime.anna, age, side, keyBefore !== key, 1.35)
    return key
  }
  const film = runtime.film!
  const a = runtime.anna
  const py = heightAt(p.x, p.z)
  const annaNear = Math.hypot(a.x - p.x, a.z - p.z) < 5.5
  const npc = runtime.npcs[page.wer]?.shown ? runtime.npcs[page.wer] : null
  // wer ihm in der Szene gegenübersteht
  let other: P2 | null = npc
  if (!other) {
    for (const n of Object.values(runtime.npcs)) if (n.shown && Math.hypot(n.x - film.spot.x, n.z - film.spot.z) < 0.6) other = n
  }
  if (!other && annaNear) other = a
  let kind: string = page.bild ?? (npc ? 'npc' : page.wer === 'anna' ? 'sie' : page.wer === 'aron' ? 'er' : 'ort')
  if (film.selfie) kind = 'selfie'
  else if (film.view !== null && kind !== 'beide' && kind !== 'sie' && kind !== 'er') kind = 'aussicht'
  if (kind === 'sie' && !annaNear) kind = 'ort'
  if ((kind === 'beide' || kind === 'npc') && !other) kind = 'ort'
  const key = kind + (kind === 'npc' ? page.wer : '')
  const fresh = key !== keyBefore
  // sanft näher rücken, solange die Einstellung steht
  const push = 1 - Math.exp(-age / 5)

  if (film.view !== null) {
    // die beiden sitzen oder stehen nebeneinander
    const ox = Math.sin(film.view)
    const oz = Math.cos(film.view)
    const mx = (p.x + (annaNear ? a.x : p.x)) / 2
    const mz = (p.z + (annaNear ? a.z : p.z)) / 2
    if (kind === 'selfie') {
      // wie am ausgestreckten Arm: von leicht oben
      shotPos.set(mx + ox * (3.7 - push * 0.25), py + 2.15, mz + oz * (3.7 - push * 0.25))
      shotLook.set(mx, py + 1.12, mz)
    } else if (kind === 'aussicht') {
      // hinter den beiden, über ihre Köpfe hinweg in die Weite
      // (die Welt biegt sich nach hinten weg, darum schaut die Kamera deutlich nach unten)
      shotPos.set(mx - ox * (5.4 - push * 0.5), py + 4.5, mz - oz * (5.4 - push * 0.5))
      shotLook.set(mx + ox * 30, py - 12, mz + oz * 30)
    } else {
      // von vorn auf die Gesichter
      const t = kind === 'sie' && annaNear ? a : kind === 'er' ? p : { x: mx, z: mz }
      const d = kind === 'beide' ? 3.7 : 2.5
      // beide zusammen: leicht von oben, über Geländer und Tische hinweg
      const up = kind === 'beide' ? 0.75 : 0
      shotPos.set(t.x + ox * (d - push * 0.25) + oz * 0.5, py + 1.05 + up, t.z + oz * (d - push * 0.25) - ox * 0.5)
      shotLook.set(t.x, py + 0.62 + up * 0.12, t.z)
    }
    return key
  }

  if (kind === 'sie' || kind === 'npc' || kind === 'er') {
    // über die Schulter: von einem auf den anderen. Ohne Gegenüber: von vorn auf ihn.
    const from: P2 | null = kind === 'er' ? other : p
    const to: P2 = kind === 'er' ? p : kind === 'npc' ? npc! : a
    if (!from) {
      const fx = Math.sin(runtime.playerYaw)
      const fz = Math.cos(runtime.playerYaw)
      shotPos.set(p.x + fx * (2.9 - push * 0.3) + fz * 0.9, py + 1.75, p.z + fz * (2.9 - push * 0.3) - fx * 0.9)
      shotLook.set(p.x, py + 1.18, p.z)
      return key
    }
    const dx = to.x - from.x
    const dz = to.z - from.z
    const d = Math.hypot(dx, dz) || 1
    const ux = dx / d
    const uz = dz / d
    // nah am Gesicht, schräg an der Schulter des anderen vorbei (der ragt nur am Rand ins Bild)
    const away = 3.05 - push * 0.3
    const off = 1.45
    if (fresh) {
      // die Seite, auf der nichts im Weg steht; sonst die, auf der die Kamera schon war
      const cand = [1, -1].map((sg) => ({ sg, x: to.x - ux * away + uz * off * sg, z: to.z - uz * away - ux * off * sg }))
      const score = (c: { sg: number; x: number; z: number }) => blocked(c.x, c.z, to.x, to.z) * 10 + Math.hypot(c.x - lastPos.x, c.z - lastPos.z) * 0.05
      side.v = score(cand[0]) <= score(cand[1]) ? 1 : -1
    }
    const ty = heightAt(to.x, to.z)
    shotPos.set(to.x - ux * away + uz * off * side.v, ty + 1.7, to.z - uz * away - ux * off * side.v)
    shotLook.set(to.x, ty + 1.08, to.z)
    return key
  }

  if (kind === 'beide') {
    twoShot(other!, age, side, fresh, 0)
    return key
  }

  // der Ort: hinter den beiden, mit langsamem Schwenk; weit: von weiter oben
  const sp = film.spot
  let ex = p.x - sp.x
  let ez = p.z - sp.z
  const el = Math.hypot(ex, ez)
  if (el < 0.3) {
    ex = -Math.sin(runtime.camYaw)
    ez = -Math.cos(runtime.camYaw)
  } else {
    ex /= el
    ez /= el
  }
  // die Sache selbst soll zu sehen sein: von der Seite, auf der Anna nicht steht, an ihm vorbei
  const far = kind === 'weit'
  const D = far ? 12.5 - push * 1.2 : 4.3 + sp.h * 0.45 - push * 0.4
  if (fresh) {
    // den Winkel suchen, aus dem nichts im Weg steht; am liebsten schräg von der Seite ohne Anna
    const cross = (a.x - sp.x) * ez - (a.z - sp.z) * ex
    const annaSide = annaNear && Math.abs(cross) > 0.2 ? (cross > 0 ? -1 : 1) : 0
    let best = 0.85
    let bestScore = Infinity
    for (const ang of [0.85, -0.85, 0.5, -0.5, 1.25, -1.25, 0.15, 1.7, -1.7]) {
      const x = sp.x + (ex * Math.cos(ang) - ez * Math.sin(ang)) * D
      const z = sp.z + (ex * Math.sin(ang) + ez * Math.cos(ang)) * D
      const score = (blocked(x, z, sp.x, sp.z) + crowd(x, z, sp.x, sp.z)) * 10 + (Math.sign(ang) === annaSide ? 4 : 0) + Math.abs(Math.abs(ang) - 0.85) * 2 + (far ? 0 : Math.max(0, groundAt(x, z) < -0.4 ? 3 : 0))
      if (score < bestScore) {
        bestScore = score
        best = ang
      }
    }
    side.v = best
  }
  const swing = (far ? side.v * 0.4 : side.v) + Math.sin(age * 0.22 + 0.4) * (far ? 0.3 : 0.1)
  const c = Math.cos(swing)
  const sn = Math.sin(swing)
  const rx = ex * c - ez * sn
  const rz = ex * sn + ez * c
  const sy = heightAt(sp.x, sp.z)
  shotPos.set(sp.x + rx * D, sy + (far ? 7.2 : 2.0 + sp.h * 0.3), sp.z + rz * D)
  shotLook.set(sp.x + (p.x - sp.x) * 0.12, sy + Math.min(1.3, sp.h * 0.5) + 0.1, sp.z + (p.z - sp.z) * 0.12)
  return key
}

/**
 * Verfolger-Kamera. Dreht sich sanft in Laufrichtung, lässt sich unten mit den Pfeiltasten
 * drehen und zoomen, hebt sich über Häuser, die im Weg stehen, und rückt bei Gesprächen
 * und beim Freischalten näher. Im Haus steht sie fest wie in einem Puppenhaus.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const st = useRef({ introK: 0, dist: 9, height: 3.6, lookH: 1.8, focusMix: 0, lift: 0, pull: 1, baseY: 0, wasHome: false, recenterTo: null as number | null, shotKey: '', shotAt: 0, shotSide: { v: 1 } as Side, filmK: 0, roomK: 0, homeX: 0 })

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGift.getState()
    const p = runtime.player
    runtime.time = t
    curveUniforms.uTime.value = t

    // ---------------- im Haus: feste Kamera, keine Biegung
    if (game.scene === 'home') {
      curveUniforms.uCurve.value = 0
      // in der großen Wohnung fährt die Kamera mit: halb auf das Zimmer, halb auf ihn
      const rel = p.x - HOME.x
      const zimmer = game.room === 'home' ? (FLAT.rooms.find((r) => rel < r.x1) ?? FLAT.rooms[FLAT.rooms.length - 1]) : null
      const tx = HOME.x + (zimmer ? Math.min(FLAT.x1 - 3.0, Math.max(FLAT.x0 + 3.0, ((zimmer.x0 + zimmer.x1) / 2) * 0.55 + rel * 0.45)) : rel * 0.3)
      if (!s.wasHome) s.homeX = tx
      s.wasHome = true
      s.homeX = THREE.MathUtils.damp(s.homeX, tx, 4, dt)
      pos.set(s.homeX, 10.5, HOME.z + 15.5)
      look.set(s.homeX, 2.3, HOME.z - 1)
      // Szene im Zimmer: das Puppenhaus bleibt, aber die Kamera fährt nah an die beiden heran
      const film = runtime.film
      const page = game.dialog?.pages[game.dialog.index]
      const on = !!film && !!page
      if (on) {
        const a = runtime.anna
        const withAnna = Math.hypot(a.x - p.x, a.z - p.z) < 5
        const kind = page.bild ?? (page.wer === 'anna' ? 'sie' : page.wer === 'aron' ? 'er' : 'ort')
        const both = withAnna ? { x: (a.x + p.x) / 2, z: (a.z + p.z) / 2 } : p
        const t2 = kind === 'sie' && withAnna ? a : kind === 'er' ? p : kind === 'ort' ? { x: (film.spot.x + both.x) / 2, z: (film.spot.z + both.z) / 2 } : both
        const near = kind === 'sie' || kind === 'er' ? 4.3 : kind === 'weit' ? 8.5 : 5.6
        shotLook.set(t2.x, 1.15, t2.z)
        shotPos.set(t2.x * 0.86 + HOME.x * 0.14, 1.15 + near * 0.5, t2.z + near)
        if (s.roomK < 0.02) {
          lastPos.copy(shotPos)
          lastLook.copy(shotLook)
        }
        const k2 = 1 - Math.exp(-3.4 * dt)
        lastPos.lerp(shotPos, k2)
        lastLook.lerp(shotLook, k2)
      }
      s.roomK = THREE.MathUtils.damp(s.roomK, on ? 1 : 0, on ? 3.2 : 4.5, dt)
      const e2 = s.roomK * s.roomK * (3 - 2 * s.roomK)
      if (e2 > 0.001) {
        pos.lerp(lastPos, e2)
        look.lerp(lastLook, e2)
      }
      camera.position.copy(pos)
      camera.lookAt(look)
      runtime.camYaw = Math.PI
      return
    }
    curveUniforms.uCurve.value = CURVE.strength
    const snap = s.wasHome
    s.wasHome = false

    // ---------------- Blickrichtung
    const cine = runtime.cine && t < runtime.cine.until ? runtime.cine : null
    if (!cine) runtime.cine = null
    if (game.phase === 'title') {
      runtime.camYaw = Math.PI
    } else if (cine) {
      const to = Math.atan2(cine.x - p.x, cine.z - p.z)
      runtime.camYaw += wrap(to + Math.sin((cine.until - t) * 0.9) * 0.5 - runtime.camYaw) * (1 - Math.exp(-2.2 * dt))
    } else if (game.dialog && runtime.focus) {
      // Sprechblase: etwas zur Seite schwenken, damit beide gut zu sehen sind
      const to = Math.atan2(runtime.focus.x - p.x, runtime.focus.z - p.z)
      const side = wrap(runtime.camYaw - to) >= 0 ? 0.55 : -0.55
      runtime.camYaw += wrap(to + side - runtime.camYaw) * (1 - Math.exp(-2.5 * dt))
    } else {
      if (runtime.camTurn !== 0) {
        runtime.camYaw += runtime.camTurn * CAM.turnSpeed * dt
        runtime.manualUntil = t + CAM.manualHold
        s.recenterTo = null
      }
      if (runtime.recenter) {
        runtime.recenter = false
        s.recenterTo = runtime.playerYaw
        runtime.manualUntil = 0
      }
      if (s.recenterTo !== null) {
        const d = wrap(s.recenterTo - runtime.camYaw)
        runtime.camYaw += d * (1 - Math.exp(-7 * dt))
        if (Math.abs(d) < 0.02) s.recenterTo = null
      } else if (game.settings.autoCam && runtime.speed > 0.4 && t > runtime.manualUntil) {
        // sanft hinter ihn schwenken. Läuft er auf die Kamera zu, bleibt sie ruhig stehen:
        // so dreht sich die Welt nie plötzlich um, und „unten“ bleibt „zu mir her“.
        const diff = wrap(runtime.playerYaw - runtime.camYaw)
        const front = THREE.MathUtils.clamp((Math.cos(diff) + 0.5) / 0.5, 0, 1)
        const k = runtime.joy.active ? CAM.yawFollowJoy : CAM.yawFollow
        runtime.camYaw += Math.sin(diff) * front * k * dt
      }
    }
    runtime.camYaw = wrap(runtime.camYaw)

    // ---------------- Abstand und Höhe
    const zoom = CAM.zooms[runtime.zoom]
    const talking = !!game.dialog && !!runtime.focus
    s.focusMix = THREE.MathUtils.damp(s.focusMix, talking || cine ? 1 : 0, 3, dt)
    const f = cine ?? runtime.focus
    const fDist = Math.max(8.2, (f?.h ?? 0) * 1.5 + (cine ? 5 : 0))
    const fHeight = Math.max(4.4, (f?.h ?? 0) * 0.75)
    const targetDist = THREE.MathUtils.lerp(zoom.dist, Math.min(fDist, zoom.dist + 2), s.focusMix)
    const targetH = THREE.MathUtils.lerp(zoom.height, Math.min(fHeight, zoom.height + 1), s.focusMix)
    const targetLook: number = CAM.lookHeight
    const k = snap ? 1 : 1 - Math.exp(-2.4 * dt)
    s.dist += (targetDist - s.dist) * k
    s.height += (targetH - s.height) * k
    s.lookH += (targetLook - s.lookH) * k

    const fx = Math.sin(runtime.camYaw)
    const fz = Math.cos(runtime.camYaw)

    // ---------------- über Häuser heben, die zwischen Kamera und Figur stehen
    let needLift = 0
    let pull = 1
    let dodge = 0
    const cx = p.x - fx * s.dist
    const cz = p.z - fz * s.dist
    for (const c of islandColliders) {
      // schmale Dinge (Maibaum, Turm, Säulen) verdecken kaum: nur über breite Häuser heben
      if (!c.h || c.r < 1.2 || (c.site && !isUnlocked(c.site))) continue
      const u = ((c.x - p.x) * (cx - p.x) + (c.z - p.z) * (cz - p.z)) / (s.dist * s.dist)
      if (u < 0.06 || u > 1.05) continue
      const off = Math.hypot(c.x - (p.x + (cx - p.x) * u), c.z - (p.z + (cz - p.z) * u))
      const reach = c.r + 0.9
      if (off > reach) continue
      // Haus direkt an der Kamera (z. B. man steht am Strand davor): lieber näher ran als von oben aufs Dach
      const free = u * s.dist - Math.sqrt(Math.max(0, reach * reach - off * off)) - 0.4
      if (u > 0.5 && free >= 6.2) {
        pull = Math.min(pull, free / s.dist)
        continue
      }
      const soft = 1 - Math.max(0, off - c.r * 0.6) / (reach - c.r * 0.6)
      const need = 1.2 + (c.h + 0.6 - 1.2) / Math.min(1, u + 0.08) - s.height
      needLift = Math.max(needLift, Math.min(13, need) * soft)
      // hohes Haus direkt vor der Kamera: zusätzlich seitlich daran vorbeischauen
      if (need > 4.5) {
        const side = wrap(Math.atan2(cx - p.x, cz - p.z) - Math.atan2(c.x - p.x, c.z - p.z)) >= 0 ? 1 : -1
        const push = side * soft * Math.min(1, (need - 4.5) / 3)
        if (Math.abs(push) > Math.abs(dodge)) dodge = push
      }
    }
    if (dodge && !cine && game.phase !== 'title' && t > runtime.manualUntil) runtime.camYaw = wrap(runtime.camYaw + dodge * 2.4 * dt)
    s.lift = THREE.MathUtils.damp(s.lift, Math.max(0, needLift), needLift > s.lift ? 5 : 2, dt)
    if (snap) s.lift = Math.max(0, needLift)

    s.pull = snap ? pull : THREE.MathUtils.damp(s.pull, pull, pull < s.pull ? 6 : 2.2, dt)

    s.baseY = snap ? p.y : THREE.MathUtils.damp(s.baseY, p.y, 3, dt)
    pos.set(p.x - fx * s.dist * s.pull, s.baseY + s.height * (0.6 + 0.4 * s.pull) + s.lift, p.z - fz * s.dist * s.pull)
    look.set(p.x + fx * CAM.lookAhead, s.baseY + s.lookH, p.z + fz * CAM.lookAhead)
    if (f) {
      focus.set((f.x + p.x) / 2, f.h * 0.5, (f.z + p.z) / 2)
      if (cine) focus.set(cine.x, cine.h * 0.5, cine.z)
      look.lerp(focus, (cine ? 0.8 : 0.6) * s.focusMix)
    }
    // Titelbild: Blick von der Seite auf den Steg, Anna winkt. Beim Start schwenkt die Kamera hinter ihn.
    if (game.phase === 'title') s.introK = 0
    else if (s.introK < 1) s.introK = Math.min(1, s.introK + dt / (game.settings.reducedMotion ? 0.05 : 1.7))
    if (s.introK < 1) {
      const e = s.introK < 0.5 ? 4 * s.introK ** 3 : 1 - Math.pow(-2 * s.introK + 2, 3) / 2
      titlePos.set(DOCK_START.x + 1.9 + Math.sin(t * 0.3) * 0.3, 3.1, DOCK_START.z + 5.6)
      titleLook.set(0.25, 1.5, DOCK_MEET.z + 1.5)
      pos.lerpVectors(titlePos, pos, e)
      look.lerpVectors(titleLook, look, e)
    }
    // ---------------- Filmszene: nah heran, je Satz eine Einstellung, harte Schnitte
    const film = runtime.film
    const page = game.dialog?.pages[game.dialog.index]
    const duo = !film && !!runtime.duo && !game.settings.reducedMotion
    if (((film && page) || duo) && s.introK >= 1) {
      const pg = film && page ? page : null
      if (!s.shotKey) lastPos.copy(pos)
      const key = filmShot(pg, t - s.shotAt, s.shotSide, s.shotKey)
      if (key !== s.shotKey) {
        s.shotKey = key
        s.shotAt = t
        filmShot(pg, 0, s.shotSide, key)
      }
      // nie unter den Boden
      shotPos.y = Math.max(shotPos.y, groundAt(shotPos.x, shotPos.z) + 0.7)
      lastPos.copy(shotPos)
      lastLook.copy(shotLook)
      // Szenen beginnen hinter einer Blende mit einem Schnitt; bei gemeinsamen Aktionen fährt die Kamera hin
      s.filmK = pg ? 1 : Math.min(1, s.filmK + dt / 0.55)
      // danach schaut die Verfolger-Kamera aus derselben Richtung weiter
      const back = Math.atan2(shotLook.x - shotPos.x, shotLook.z - shotPos.z)
      runtime.camYaw = film && film.view !== null && !film.selfie ? film.view : back
    } else if (s.filmK > 0) {
      s.filmK = Math.max(0, s.filmK - dt / 0.7)
      s.shotKey = ''
    }
    if (s.filmK > 0) {
      const e = s.filmK * s.filmK * (3 - 2 * s.filmK)
      pos.lerp(lastPos, e)
      look.lerp(lastLook, e)
    }
    camera.position.copy(pos)
    camera.lookAt(look)

    // ---------------- Rolling Log: Biegung beginnt kurz vor der Figur, in Blickrichtung
    dir.set(look.x - pos.x, look.z - pos.z)
    if (dir.lengthSq() < 1e-4) dir.set(fx, fz)
    dir.normalize()
    curveUniforms.uCurveOrigin.value.set(pos.x, pos.z)
    curveUniforms.uCurveDir.value.copy(dir)
    curveUniforms.uCurveStart.value = Math.max(3, (p.x - pos.x) * dir.x + (p.z - pos.z) * dir.y - 1)
  })
  return null
}
