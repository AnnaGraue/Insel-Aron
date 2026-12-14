import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { G } from './config'
import { Figure, makePose } from './Figure'
import { angleDamp } from './Player'
import { runtime } from './runtime'
import { chapterById, memKey, memoriesOf, spiel, type Emote, type Person } from './story'
import { isUnlocked, useGift } from './store'
import { DOOR_STAND, PLAZA_SPOT, dist, fromSite, heightAt, polar, resolvePosition, route, siteById, sites, TAU, type Vec } from './world'

const SPEED = 3.2
/** wer im Haus wohnt, läuft nicht draußen herum (siehe Family.tsx) */
export const FAMILY = ['mama', 'papa']
/** weiter weg als das sind die Figuren ausgeblendet (spart Zeichenaufrufe) */
const SHOW = 26
/** womit der Zuhörer im Plausch reagiert */
const CHAT_REACT: Emote[] = ['lachen', 'herz', 'note', 'lachen', 'frage']

/** Ist diese Person schon auf der Insel? */
export function personHere(p: Person, s = useGift.getState()) {
  if (FAMILY.includes(p.id) || p.ab === 'start') return true
  return p.ab.startsWith('er:') ? s.hearts.includes(p.ab) : s.done.includes(p.ab)
}

/** fester Platz im Viertel, solange dort noch Erinnerungen fehlen */
function post(p: Person, hearts: string[]): Vec | null {
  if (!p.ort || !p.platz) return null
  const site = siteById.get(p.ort)
  const ch = chapterById.get(p.ort)
  const at = site?.q.spots[p.platz]
  if (!site || !ch || !at) return null
  if (memoriesOf(ch).every((m) => hearts.includes(memKey(m.id)))) return null
  return fromSite(site, at[0], at[1])
}

function wanderSpot(i: number, me: string): Vec {
  const open = sites.filter((s) => isUnlocked(s.id))
  const r = Math.random()
  // ab und zu jemanden besuchen, der gerade irgendwo steht: dann wird geplaudert
  if (Math.random() < 0.38) {
    const all = Object.entries(runtime.npcs)
    // nur zu jemandem, bei dem nicht schon eine ganze Runde steht
    const others = all.filter(([id, n]) => id !== me && n.still && !n.chat && all.filter(([, o]) => Math.hypot(o.x - n.x, o.z - n.z) < 14).length <= 2)
    if (others.length) {
      const [, o] = others[Math.floor(Math.random() * others.length)]
      const a = Math.random() * TAU
      return { x: o.x + Math.sin(a) * 1.7, z: o.z + Math.cos(a) * 1.7 }
    }
  }
  if (open.length && r < 0.5) {
    const s = open[Math.floor(Math.random() * open.length)]
    return fromSite(s, (Math.random() - 0.5) * 9, 6.5 + Math.random() * 3)
  }
  if (r < 0.7) return { x: PLAZA_SPOT.x + (Math.random() - 0.5) * 9, z: PLAZA_SPOT.z + Math.random() * 3 }
  return polar(Math.random() * TAU + i, G.ring + (Math.random() - 0.5) * 3)
}

function Resident({ person, index, early }: { person: Person; index: number; early: boolean }) {
  const pose = useMemo(makePose, [])
  const st = useRef({ init: false, x: 0, z: 0, y: 0, yaw: 0, speed: 0, path: [] as Vec[], pause: 1 + index * 1.7, waveUntil: 0, wasNear: false, posted: false, pageKey: '', pageAt: 0, tun: 0, tunAt: 0, chatFor: 0, gathered: false })

  useFrame(({ clock, camera }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGift.getState()
    const here = personHere(person, game)
    const slot = (runtime.npcs[person.id] ??= { x: 0, z: 0, shown: false })
    if (!here || game.scene !== 'island') {
      pose.visible = false
      slot.shown = false
      if (!here) s.init = false
      return
    }
    const fixed = post(person, game.hearts)
    if (!s.init) {
      // erscheint an seinem Platz im Viertel oder vor unserer Haustür; wer schon länger da ist, ist irgendwo unterwegs
      const p = fixed ?? (early ? wanderSpot(index, person.id) : { x: DOOR_STAND.x + (index % 2 ? 1.6 : -1.6), z: DOOR_STAND.z + 1.2 + (index % 3) * 0.5 })
      resolvePosition(p, 0.4, isUnlocked)
      s.x = p.x
      s.z = p.z
      s.yaw = Math.atan2(-p.x, -p.z)
      s.init = true
      s.posted = !!fixed
      if (!early) runtime.fx.push({ kind: 'funkeln', x: p.x, y: 1.2, z: p.z, n: 10 })
    }
    const me = { x: s.x, z: s.z }
    const playerDist = dist(me, runtime.player)
    const inDialog = !!game.dialog || !!game.photos || !!game.reward || !!game.game

    // plaudert mit jemandem, der nah genug steht (nur von außen zu sehen)
    const standing = s.speed < 0.25 && !s.path.length
    let partner: { id: string; x: number; z: number } | null = null
    if (standing && !inDialog && playerDist > 3.4) {
      let best = 4.3
      for (const [id, n] of Object.entries(runtime.npcs)) {
        if (id === person.id || !n.shown || !n.still) continue
        const d = Math.hypot(n.x - s.x, n.z - s.z)
        if (d < best) {
          best = d
          partner = { id, x: n.x, z: n.z }
        }
      }
    }
    s.chatFor = partner ? s.chatFor + dt : 0

    // steht am Platz, bis im Viertel alles gefunden ist; danach schlendert er über die Insel
    if (fixed) {
      if (!s.posted && !s.path.length && dist(me, fixed) > 0.8) s.path = route(me, fixed)
      s.posted = true
    } else {
      s.posted = false
      if (!s.path.length && !inDialog) {
        // ein Plausch darf dauern
        if (!partner || s.chatFor > 14) s.pause -= dt
        const g = runtime.gather && performance.now() < runtime.gather.until ? runtime.gather : null
        if (g && !s.gathered) {
          // Siegerehrung: alle kommen zum Platz vor dem Haus
          const a = (index / 8) * Math.PI * 2
          s.path = route(me, { x: g.x + Math.cos(a) * 2.6, z: g.z + Math.sin(a) * 2.2 })
          s.gathered = true
          s.pause = 30
        } else if (s.pause <= 0 && playerDist > 4) {
          s.gathered = false
          s.path = route(me, wanderSpot(index, person.id))
          s.pause = 7 + Math.random() * 9
          s.tun = (s.tun + 1) % person.tun.length
          s.tunAt = t
        }
      }
    }

    const stop = playerDist < 3.2 || inDialog
    let speedTarget = 0
    let desiredYaw = s.yaw
    if (s.path.length && !stop) {
      const next = s.path[0]
      const dx = next.x - s.x
      const dz = next.z - s.z
      const d = Math.hypot(dx, dz)
      if (d < 0.35) s.path.shift()
      else {
        speedTarget = Math.min(SPEED, d * 3 + 1)
        desiredYaw = Math.atan2(dx, dz)
      }
    }
    if (speedTarget === 0 && playerDist < 7) desiredYaw = Math.atan2(runtime.player.x - s.x, runtime.player.z - s.z)
    else if (speedTarget === 0 && partner) desiredYaw = Math.atan2(partner.x - s.x, partner.z - s.z)
    s.speed = THREE.MathUtils.damp(s.speed, speedTarget, speedTarget > s.speed ? 8 : 14, dt)
    s.yaw = angleDamp(s.yaw, desiredYaw, 9, dt)
    if (s.speed > 0.01 && speedTarget > 0) {
      const pos = { x: s.x + Math.sin(s.yaw) * s.speed * dt, z: s.z + Math.cos(s.yaw) * s.speed * dt }
      resolvePosition(pos, 0.4, isUnlocked)
      s.x = pos.x
      s.z = pos.z
    }
    s.y = THREE.MathUtils.damp(s.y, heightAt(s.x, s.z), 14, dt)

    const near = playerDist < 7
    if (near && !s.wasNear && s.speed < 0.5 && !inDialog) s.waveUntil = t + 1.5
    s.wasNear = near

    slot.x = s.x
    slot.z = s.z
    slot.still = standing
    slot.tun = s.tun
    slot.chat = partner?.id ?? null
    // in Filmszenen zählt nur, wer wirklich daneben steht
    // höchstens vier Freunde gleichzeitig zeichnen (die nächsten): hält die Zeichenaufrufe im Rahmen
    let nearer = 0
    for (const [id, n] of Object.entries(runtime.npcs)) if (id !== person.id && Math.hypot(n.x - runtime.player.x, n.z - runtime.player.z) < playerDist) nearer++
    slot.shown = playerDist < (runtime.film ? 15 : SHOW) && nearer < 4

    const page = game.dialog?.pages[game.dialog.index]
    const now = performance.now()
    const key = page ? game.dialog!.index + page.text : ''
    if (key !== s.pageKey) {
      s.pageKey = key
      s.pageAt = now
    }
    const mine = !!page && page.wer === person.id && playerDist < 12
    // weit weg ist die Figur nur noch ein Punkt: dann wird sie gar nicht erst gezeichnet
    pose.visible = slot.shown && Math.hypot(camera.position.x - s.x, camera.position.z - s.z) < 78
    pose.x = s.x
    pose.y = s.y
    pose.z = s.z
    pose.yaw = s.yaw
    pose.speed = s.speed
    pose.wave = t < s.waveUntil && !inDialog
    // Plausch: abwechselnd reden, der andere hört zu und freut sich manchmal
    let chatEmote: Emote | null = null
    let chatTalk = false
    if (partner && !mine) {
      const turn = Math.floor(t / 2.7)
      const first = person.id < partner.id
      const speaking = (turn % 2 === 0) === first
      const beat = t / 2.7 - turn
      chatTalk = speaking && beat < 0.8
      if (speaking) chatEmote = beat < 0.75 ? 'punkte' : null
      else if (turn % 3 === 1 && beat > 0.45) chatEmote = CHAT_REACT[(turn + index) % CHAT_REACT.length]
    }
    // seine Beschäftigung: nur, wenn gerade niemand etwas von ihm will
    const idle = standing && !partner && !inDialog && playerDist > 3.4 && !pose.wave
    const routine = person.tun[s.tun % person.tun.length]
    // an seinem Platz im Viertel wechselt er zwischen Tun und Schauen
    const busyNow = idle && (fixed ? (t + index * 3) % 11 < 7 : t - s.tunAt > 1.2)
    pose.act = busyNow ? routine.akt : null
    // noch nicht begrüßt: ein Sternchen lockt, aber immer nur bei dem, der am nächsten steht (spart Zeichenaufrufe)
    let fresh = (game.counts['rede:' + person.id] ?? 0) === 0 && playerDist < 10
    if (fresh)
      for (const [id, n] of Object.entries(runtime.npcs)) {
        if (id !== person.id && n.shown && (game.counts['rede:' + id] ?? 0) === 0 && Math.hypot(n.x - runtime.player.x, n.z - runtime.player.z) < playerDist) fresh = false
      }
    // in Filmszenen und bei Kuss, Tanz & Co. bleiben die Bläschen der Freunde weg
    const quiet = !!runtime.film || !!runtime.duo
    if (playerDist > 17 || quiet) chatEmote = null
    if (quiet) fresh = false
    pose.emote = mine ? (page.gefuehl ?? null) : chatEmote ?? (fresh && !inDialog ? 'hallo' : busyNow && routine.akt === 'tanzen' && Math.floor(t / 2.4) % 2 === 0 ? 'note' : null)
    pose.talk = (mine && now - s.pageAt < page.text.length * 25 + 200) || chatTalk
    pose.lookAt = playerDist < 8 ? runtime.player : partner
  })

  return <Figure look={person.look} pose={pose} lite />
}

/**
 * Die anderen Leute auf der Insel (Freundinnen und Freunde aus `spiel.personen`).
 * Sie tauchen auf, sobald ihre Erinnerung gefunden bzw. ihr Ort geweckt ist, und laufen von da an frei herum.
 */
export function Residents() {
  // erst einhängen, wenn jemand da ist: spart die Netze, solange noch niemand freigeschaltet ist
  const here = useGift((s) => spiel.personen.filter((p) => !FAMILY.includes(p.id) && personHere(p, s)).map((p) => p.id).join(','))
  const ids = here ? here.split(',') : []
  // wer beim Laden schon da war
  const early = useRef(ids)
  return (
    <>
      {spiel.personen.map((p, i) => (ids.includes(p.id) ? <Resident key={p.id} person={p} index={i} early={early.current.includes(p.id)} /> : null))}
    </>
  )
}
