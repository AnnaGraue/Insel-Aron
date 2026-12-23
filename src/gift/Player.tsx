import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { soft, step } from '../audio/sound'
import { toon } from '../materials/toon'
import { collectHeart, interact, interactables, raceEnd } from './actions'
import { PLAYER } from './config'
import { Figure, makePose } from './Figure'
import { cancelLine, line } from './fishing'
import { bump, toast } from './inventory'
import { plop, splash } from './sounds'
import { runtime } from './runtime'
import { wishHand } from './wishes'
import { spiel } from './story'
import { busy, isUnlocked, useGift } from './store'
import { heartSpots, heightAt, isDeep, resolvePosition, isWater } from './world'
import { boatSeatY, boatSpeed, boatable, dismount, rideSpeed } from './extras'

const PUFFS = 10

export function angleDamp(from: number, to: number, lambda: number, dt: number) {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return from + d * (1 - Math.exp(-lambda * dt))
}

/** Arons Figur: läuft per Antippen oder mit dem Daumen, sammelt Sterne, meldet, was in der Nähe ist. */
export function Player() {
  const pose = useMemo(makePose, [])
  const puffs = useRef<THREE.InstancedMesh>(null)
  const st = useRef({ stuck: 0, pageKey: '', pageAt: 0, swum: 0, rode: 0, hand: 0, lastNear: null as string | null, nearAt: 0, puff: Array.from({ length: PUFFS }, () => ({ x: 0, z: 0, age: 9 })), puffIdx: 0 })
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(0.18, 0), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    const game = useGift.getState()
    const p = runtime.player
    const blocked = busy(game)
    const now = performance.now()
    if (runtime.act && now > runtime.act.until) runtime.act = null
    if (runtime.seatY !== null && runtime.act?.kind !== 'sitzen' && !runtime.floorSit) runtime.seatY = null
    const acting = !!runtime.act || line.phase === 'wurf' || line.phase === 'zug'

    // ---------------------------------------------------- schwimmt er?
    const deep = game.scene === 'island' && !runtime.afloat && isDeep(p.x, p.z, runtime.swimming)
    if (deep && runtime.riding) dismount(true)
    if (deep !== runtime.swimming) {
      runtime.swimming = deep
      runtime.fx.push({ kind: 'spritzer', x: p.x, y: -0.4, z: p.z, n: deep ? 12 : 6 })
      splash(deep)
      if (deep) {
        s.swum = 0
        bump('schwimmen')
        if (!game.hints.includes('schwimmen')) {
          game.markHint('schwimmen')
          toast('Du schwimmst! Zurück an den Strand geht es von selbst.', 'welle')
        }
      }
    }
    const maxSpeed = runtime.swimming ? PLAYER.swimSpeed : runtime.afloat ? boatSpeed() : runtime.riding ? rideSpeed() : runtime.handInHand ? PLAYER.speed * 1.3 : PLAYER.speed

    // ---------------------------------------------------- Bewegung
    let desiredYaw = runtime.playerYaw
    let speedTarget = 0
    const joy = runtime.joy
    // wer losläuft, holt die Angel ein
    if (line.phase !== 'aus' && !acting && ((joy.active && Math.hypot(joy.x, joy.y) > 0.18) || runtime.target)) cancelLine()
    if (acting || line.phase !== 'aus') {
      runtime.target = null
      runtime.pending = null
      const f = line.phase !== 'aus' ? line : runtime.faceTo
      if (f) desiredYaw = Math.atan2(f.x - p.x, f.z - p.z)
    } else if (blocked) {
      runtime.target = null
      runtime.pending = null
      const film = runtime.film
      // Filmszene: in die Ferne schauen bzw. zu Anna; gemeinsame Aktion: zu Anna; sonst zum Gesprächspartner
      if (film && film.view !== null) desiredYaw = film.view
      else if (game.duo || (film && game.dialog?.pages[game.dialog.index]?.wer === 'anna')) desiredYaw = Math.atan2(runtime.anna.x - p.x, runtime.anna.z - p.z)
      else if (game.dialog && runtime.focus) desiredYaw = Math.atan2(runtime.focus.x - p.x, runtime.focus.z - p.z)
    } else if (joy.active && Math.hypot(joy.x, joy.y) > 0.18) {
      runtime.target = null
      runtime.pending = null
      const len = Math.min(1, Math.hypot(joy.x, joy.y))
      // Die Daumen-Richtung gilt immer zur Kamera, wie sie gerade steht: oben = von der Kamera weg.
      // (Die Kamera dreht nur sanft mit und bleibt stehen, wenn er auf sie zuläuft – so kippt nie die Richtung.)
      const refYaw = runtime.camYaw
      const fx = Math.sin(refYaw)
      const fz = Math.cos(refYaw)
      const wx = fx * joy.y - fz * joy.x
      const wz = fz * joy.y + fx * joy.x
      desiredYaw = Math.atan2(wx, wz)
      speedTarget = maxSpeed * Math.max(0.45, len)
    } else if (runtime.target) {
      const tx = runtime.target.x - p.x
      const tz = runtime.target.z - p.z
      const d = Math.hypot(tx, tz)
      const pending = runtime.pending ? interactables().find((i) => i.id === runtime.pending) : null
      const arrived = pending && Math.hypot(pending.x - p.x, pending.z - p.z) - pending.r < 1.7
      if (d < 0.14 || arrived) {
        runtime.target = null
        if (pending) {
          runtime.pending = null
          interact(pending.id)
        }
      } else {
        speedTarget = Math.min(maxSpeed, d * 3 + 1)
        desiredYaw = Math.atan2(tx, tz)
      }
    }
    runtime.speed = THREE.MathUtils.damp(runtime.speed, speedTarget, speedTarget > runtime.speed ? 9 : 14, dt)
    runtime.playerYaw = angleDamp(runtime.playerYaw, desiredYaw, runtime.riding ? 5 : runtime.afloat ? 3.5 : 11, dt)

    if (runtime.speed > 0.01 && speedTarget > 0) {
      const bx = p.x
      const bz = p.z
      p.x += Math.sin(runtime.playerYaw) * runtime.speed * dt
      p.z += Math.cos(runtime.playerYaw) * runtime.speed * dt
      resolvePosition(p, PLAYER.radius, isUnlocked, game.scene === 'island')
      // mit dem Motorrad geht es nicht ins Wasser: am Ufer ist Schluss
      if (runtime.riding && game.scene === 'island' && isWater(p.x, p.z)) {
        p.x = bx
        p.z = bz
        runtime.speed = 0
      }
      // mit dem Boot bleibt er auf dem Wasser: am Ufer und am Steg ist Schluss
      if (runtime.afloat && !boatable(p.x, p.z)) {
        p.x = bx
        p.z = bz
        runtime.speed = 0
      }
      if (runtime.afloat) {
        s.rode += Math.hypot(p.x - bx, p.z - bz)
        if (s.rode >= 25) {
          s.rode -= 25
          bump('bootmeter', 25)
        }
      }
      if (runtime.handInHand) {
        // Hand in Hand: Meter zählen (für den Stempel)
        // Wettrennen: Meter zählen, nach 100 Metern ist das Ziel erreicht
        const m = Math.hypot(p.x - bx, p.z - bz)
        s.hand += m
        runtime.raceM += m
        if (s.hand >= 20) {
          s.hand -= 20
          bump('handmeter', 20)
          wishHand(20)
        }
        if (runtime.raceM >= 100) raceEnd()
      }
      if (runtime.riding) {
        s.rode += Math.hypot(p.x - bx, p.z - bz)
        if (s.rode >= 25) {
          s.rode -= 25
          bump('fahrmeter', 25)
        }
      }
      if (runtime.swimming) {
        s.swum += Math.hypot(p.x - bx, p.z - bz)
        if (s.swum >= 25) {
          s.swum -= 25
          bump('meter', 25)
        }
      }
      // feststecken beim Antippen? dann anhalten statt zappeln
      if (runtime.target) {
        const moved = Math.hypot(p.x - bx, p.z - bz)
        s.stuck = moved < runtime.speed * dt * 0.25 ? s.stuck + dt : 0
        if (s.stuck > 0.4) {
          const pend = runtime.pending
          runtime.target = null
          runtime.pending = null
          s.stuck = 0
          if (pend) {
            const it = interactables().find((i) => i.id === pend)
            if (it && Math.hypot(it.x - p.x, it.z - p.z) - it.r < PLAYER.interact + 0.6) interact(pend)
          }
        }
      }
    }
    p.y = THREE.MathUtils.damp(p.y, runtime.swimming ? -0.92 + Math.sin(now / 420) * 0.05 : runtime.afloat ? boatSeatY() + Math.sin(now / 800) * 0.06 : runtime.seatY !== null ? heightAt(p.x, p.z) + runtime.seatY : heightAt(p.x, p.z), runtime.swimming || runtime.afloat ? 6 : 14, dt)

    // ---------------------------------------------------- was ist in der Nähe?
    let nearest: string | null = null
    if (!blocked) {
      let best = Infinity
      for (const it of interactables()) {
        const d = Math.hypot(it.x - p.x, it.z - p.z) - it.r
        if (d < PLAYER.interact && d < best) {
          best = d
          nearest = it.id
        }
      }
      if (game.scene === 'island') {
        for (const h of heartSpots) {
          if (!game.hearts.includes(h.id) && Math.hypot(h.x - p.x, h.z - p.z) < 1.25) collectHeart(h.id)
        }
      }
    }
    // etwas Neues in Reichweite: ein leiser, dumpfer Ton (nicht bei jedem Flackern)
    if (nearest && nearest !== s.lastNear && now - s.nearAt > 500) {
      s.nearAt = now
      soft()
    }
    s.lastNear = nearest
    game.setNear(nearest)

    // ---------------------------------------------------- Figur & Staubwölkchen
    pose.x = p.x
    // auf dem Motorrad sitzt er, auf dem Roller steht er, die Schneemaschine hat einen hohen Sitz
    pose.y = p.y + (runtime.riding ? (runtime.vehicle === 'roller' ? 0.27 : runtime.vehicle === 'schnee' ? 0.78 : 0.58) : 0)
    pose.z = p.z
    pose.yaw = runtime.playerYaw
    pose.speed = runtime.speed
    const page = game.dialog?.pages[game.dialog.index]
    const key = page ? game.dialog!.index + page.text : ''
    if (key !== s.pageKey) {
      s.pageKey = key
      s.pageAt = now
    }
    pose.emote = page && page.wer === 'aron' ? (page.gefuehl ?? null) : null
    pose.talk = !!page && page.wer === 'aron' && now - s.pageAt < page.text.length * 25 + 200
    pose.tool = game.scene === 'island' && !runtime.swimming ? game.tool : null
    // in Szenen: was die Seite der Sprechblase für ihn vorsieht; Hand in Hand: Arm zu ihr
    const scene = page?.er ?? null
    pose.act = runtime.swimming ? 'schwimmen' : runtime.riding ? (runtime.vehicle === 'roller' ? 'halten' : 'sitzen') : runtime.afloat ? 'sitzen' : scene ?? runtime.act?.kind ?? (line.phase === 'zug' ? 'ziehen' : line.phase === 'warten' || line.phase === 'biss' || line.phase === 'wurf' ? 'halten' : null)
    pose.side = -1
    if (runtime.swimming) runtime.handInHand = false
    const a = runtime.anna
    pose.lookAt = game.scene === 'island' && Math.hypot(a.x - p.x, a.z - p.z) < 7 ? a : null
    runtime.tip.copy(pose.tip)
    if (puffs.current) {
      s.puff.forEach((pf, i) => {
        pf.age += dt
        const k = pf.age / 0.55
        dummy.position.set(pf.x, p.y + 0.12 + k * 0.35, pf.z)
        dummy.scale.setScalar(k < 1 ? Math.sin(k * Math.PI) * 0.9 : 0)
        dummy.updateMatrix()
        puffs.current!.setMatrixAt(i, dummy.matrix)
      })
      puffs.current.instanceMatrix.needsUpdate = true
    }
  })

  const onStep = () => {
    const s = st.current
    const p = runtime.player
    if (runtime.swimming) {
      plop(true)
      runtime.fx.push({ kind: 'spritzer', x: p.x + Math.sin(runtime.playerYaw) * 0.9, y: -0.42, z: p.z + Math.cos(runtime.playerYaw) * 0.9, n: 2 })
      return
    }
    step(false)
    const pf = s.puff[s.puffIdx++ % PUFFS]
    pf.x = p.x - Math.sin(runtime.playerYaw) * 0.3 + (Math.random() - 0.5) * 0.3
    pf.z = p.z - Math.cos(runtime.playerYaw) * 0.3 + (Math.random() - 0.5) * 0.3
    pf.age = 0
  }

  return (
    <>
      <Figure look={spiel.spieler.look} pose={pose} onStep={onStep} />
      <instancedMesh ref={puffs} args={[puffGeo, toon('#ffffff', { transparent: true, opacity: 0.8 }), PUFFS]} frustumCulled={false} />
    </>
  )
}
