import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { chime } from '../audio/sound'
import { G } from './config'
import { Figure, makePose } from './Figure'
import type { Act } from './Figure'
import { angleDamp } from './Player'
import { runtime } from './runtime'
import { spiel } from './story'
import { currentChapter, isUnlocked, searchChapter, useGift } from './store'
import { syncWish } from './wishes'
import { DOCK_MEET, PLAZA_SPOT, coastR, dist, heightAt, inlandD, landSd, memorySpots, polar, resolvePosition, route, siteById, sites, TAU, type Vec } from './world'

const SPEED = 4.4

/** Wo Anna beim Laden steht – passend zum Stand der Geschichte */
function startSpot(): Vec {
  const s = useGift.getState()
  if (s.stage === 'intro') return DOCK_MEET
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) return siteById.get(ch.id)!.wait
  const last = s.done[s.done.length - 1]
  return last ? siteById.get(last)!.wait : PLAZA_SPOT
}

/** Ein hübscher Platz zum Hinschlendern */
function wanderSpot(): Vec {
  const open = sites.filter((s) => isUnlocked(s.id))
  const r = Math.random()
  if (open.length && r < 0.4) return open[Math.floor(Math.random() * open.length)].wait
  if (r < 0.6) return { x: PLAZA_SPOT.x + (Math.random() - 0.5) * 6, z: PLAZA_SPOT.z + Math.random() * 2 }
  if (r < 0.8) return polar(Math.random() * TAU, G.ring + (Math.random() - 0.5) * 2)
  // ans Wasser, aufs Meer schauen (nicht in die Flussmündung)
  for (let i = 0; i < 8; i++) {
    const phi = Math.random() * TAU
    const p = polar(phi, coastR(phi) + G.walk - 1.5)
    if (inlandD(p.x, p.z) > 7) return p
  }
  return polar(0.6, G.ring)
}

/** Während er in einem Viertel Erinnerungen sucht, bummelt sie dort von Ecke zu Ecke */
function quarterSpot(id: string): Vec {
  const site = siteById.get(id)!
  const spots = memorySpots.filter((m) => m.site.id === id && !m.inside && !m.home)
  const r = Math.random()
  const base: Vec = spots.length && r < 0.7 ? spots[Math.floor(Math.random() * spots.length)] : r < 0.85 ? site.wait : site.stand
  const a = Math.random() * TAU
  return { x: base.x + Math.sin(a) * 1.9, z: base.z + Math.cos(a) * 1.9 }
}

/** Was sie tut, wenn sie irgendwo stehen bleibt: am Wasser eher still, sonst alles Mögliche */
const AT_WATER: Act[] = ['sitzen', 'schauen', 'gitarre', 'sitzen', 'trinken']
const ANYWHERE: Act[] = ['gitarre', 'tanzen', 'yoga', 'strecken', 'trinken', 'gitarre', 'tanzen', 'schauen']
/** was sie beim Gitarrespielen zupft (leise, nur in der Nähe zu hören) */
const CHORDS = [
  [261.6, 329.6, 392, 523.3],
  [220, 261.6, 329.6, 440],
  [174.6, 220, 261.6, 349.2],
  [196, 246.9, 293.7, 392],
]

/** Handlungen, bei denen die beiden ganz nah beieinander stehen */
/** Abstand von Mitte zu Mitte: die großen Köpfe sollen sich berühren, aber nicht ineinander stecken */
export const CLOSE: Record<string, number> = { kuss: 1.4, umarmen: 1.16 }

/**
 * Anna läuft selbstständig über die Insel: wartet am Steg, geht bei einer Mission voraus,
 * bummelt sonst herum. Kommt Aron näher, bleibt sie stehen, dreht sich um und winkt.
 * In Filmszenen stellt sie sich dazu, bei gemeinsamen Aktionen kommt sie heran,
 * und Hand in Hand läuft sie neben ihm her.
 */
export function Anna() {
  const pose = useMemo(makePose, [])
  const st = useRef({ pageKey: '', pageAt: 0, init: false, x: 0, z: 0, y: 0, yaw: 0, speed: 0, path: [] as Vec[], goalKey: '', pause: 2, waveUntil: 0, wasNear: false, indoor: null as Vec | null, close: 0, stuck: 0, jog: false, hadPath: false, lastDo: '' as string, strum: 0, bar: 0, wishAt: 0 })

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGift.getState()
    if (!s.init) {
      const p = startSpot()
      s.x = p.x
      s.z = p.z
      s.yaw = Math.atan2(runtime.player.x - p.x, runtime.player.z - p.z)
      s.init = true
    }
    const island = game.scene === 'island'
    const film = runtime.film
    const now = performance.now()
    // Platz für die Szene: draußen stellt sie sich hin (während der Blende), drinnen erscheint sie nur für die Szene
    if (runtime.annaPlace) {
      if (island) {
        s.x = runtime.annaPlace.x
        s.z = runtime.annaPlace.z
        s.y = heightAt(s.x, s.z)
        s.path = []
        s.goalKey = 'szene'
        s.yaw = Math.atan2(runtime.player.x - s.x, runtime.player.z - s.z)
      } else s.indoor = { ...runtime.annaPlace }
      runtime.annaPlace = null
    }
    if (s.indoor && (!film || island)) s.indoor = null
    const here = { x: s.x, z: s.z }
    const playerDist = island ? dist(here, runtime.player) : 99
    const duo = island ? runtime.duo : null
    const hand = island && runtime.handInHand
    const inDialog = !!game.dialog || !!game.unlock || !!game.photos || !!game.reward || game.duoOpen || !!game.card

    // einmal alle paar Sekunden nachsehen, ob sie sich heute etwas wünscht
    if (t > s.wishAt) {
      s.wishAt = t + 3
      syncWish()
    }
    // ihre eigene Beschäftigung endet von selbst – oder wenn etwas Wichtigeres ansteht
    let doing = runtime.annaDo
    if (doing && (now > doing.until || duo || hand || film || !island || game.stage === 'intro' || game.stage === 'weg' || (game.stage === 'brief' && game.call) || (inDialog && !doing.joined))) {
      runtime.annaDo = doing = null
      s.pause = Math.max(s.pause, 2.5)
    }

    const tut = doing && !doing.joined ? doing.kind : null
    if (tut !== game.annaTut) useGift.setState({ annaTut: tut })

    // ---------------------------------------------------- Ziel wählen
    let goal: Vec | null = null
    let goalKey = ''
    let leading = false
    const ch = currentChapter(game)
    // sie hat etwas Neues und sucht ihn
    const call = game.stage === 'brief' && island ? game.call : null
    if (game.stage === 'intro') {
      // Rundgang: Nach der Begrüßung geht sie voraus bis vors Haus
      goal = game.tour ? PLAZA_SPOT : DOCK_MEET
      goalKey = game.tour ? 'rundgang' : 'steg'
      leading = !!game.tour
    } else if (game.stage === 'weg' && ch) {
      goal = siteById.get(ch.id)!.wait
      goalKey = 'ort:' + ch.id
      leading = true
    } else if (call) {
      goalKey = 'ruf'
    } else if (game.stage === 'frei' || game.stage === 'suche' || game.stage === 'brief') {
      goalKey = s.goalKey.startsWith('bummel') ? s.goalKey : ''
    } else {
      goalKey = 'warten'
    }
    const search = game.stage === 'suche' ? searchChapter(game) : null
    if ((game.stage === 'frei' || search || (game.stage === 'brief' && !call)) && !inDialog && !duo && !hand && island) {
      // bummeln: am Ziel eine Weile bleiben, dann weiter
      if (!s.path.length) {
        // gerade angekommen: oft fällt ihr dort etwas ein, das sie tun möchte
        if (s.hadPath && !doing && s.goalKey.startsWith('bummel') && Math.random() < (search ? 0.4 : 0.7)) {
          const water = landSd(s.x, s.z) > G.walk - 3
          const list = (water ? AT_WATER : ANYWHERE).filter((k) => k !== s.lastDo)
          const kind = list[Math.floor(Math.random() * list.length)]
          s.lastDo = kind
          const secs = kind === 'gitarre' ? 24 : kind === 'strecken' ? 9 : 16
          runtime.annaDo = doing = { kind, until: now + (secs + Math.random() * 6) * 1000 }
          s.bar = 0
          s.strum = 0
        }
        if (!doing) s.pause -= dt
        if (s.pause <= 0 && !doing && playerDist > 4) {
          goal = search ? quarterSpot(search.id) : wanderSpot()
          goalKey = 'bummel' + t.toFixed(1)
          s.pause = search ? 3.5 + Math.random() * 4 : 5 + Math.random() * 6
          // manchmal joggt sie ihre Runde
          s.jog = !search && Math.random() < 0.25
        }
      }
    }
    // Hand in Hand zur Mission: am Ziel lässt sie los und wartet dort
    if (hand && leading && goal && dist(here, goal) < 3.2) runtime.handInHand = false
    if (goal && goalKey !== s.goalKey) {
      s.path = dist(here, goal) > 0.6 ? route(here, goal) : []
      s.goalKey = goalKey
    } else if (!goal && goalKey !== s.goalKey && !goalKey.startsWith('bummel')) {
      s.goalKey = goalKey
      s.path = []
    }

    if (call && !inDialog && !duo && !hand) {
      // sie rennt zu ihm, egal wo er gerade ist, und bleibt kurz vor ihm stehen
      if (playerDist > 2.9) {
        const end = s.path[s.path.length - 1]
        if (!end || dist(end, runtime.player) > 2.5) s.path = route(here, { x: runtime.player.x, z: runtime.player.z })
        if (call === 'da' && playerDist > 7) useGift.setState({ call: 'kommt' })
        // kommt sie nicht ganz heran (Baum, Zaun, Wasser dazwischen), winkt sie eben von dort
        s.stuck = call === 'kommt' && playerDist < 6.5 && s.speed < 0.6 ? s.stuck + dt : 0
        if (s.stuck > 1.4) {
          s.stuck = 0
          useGift.setState({ call: 'da' })
          chime([659.3, 784, 987.8], 0.1, 0.08)
        }
      } else {
        s.path = []
        if (call === 'kommt') {
          useGift.setState({ call: 'da' })
          chime([659.3, 784, 987.8], 0.1, 0.08)
        }
      }
    }

    // ---------------------------------------------------- laufen
    // Kommt er nah, bleibt sie stehen – außer sie geht gerade voraus
    const top = call ? 6.6 : s.jog && s.goalKey.startsWith('bummel') ? 6.2 : SPEED
    const stopForHim = playerDist < (call ? 2.7 : 3.4) && !leading
    s.hadPath = s.path.length > 0
    let speedTarget = 0
    let desiredYaw = s.yaw
    let free = true
    if (duo) {
      // gemeinsame Aktion: bis auf den passenden Abstand herankommen (oder einen Schritt zurück), ihm zugewandt
      free = false
      s.path = []
      const dx = s.x - runtime.player.x
      const dz = s.z - runtime.player.z
      const d = Math.hypot(dx, dz) || 1
      const off = d - duo.dist
      if (!duo.arrived) {
        const stepLen = Math.sign(off) * Math.min(Math.abs(off), 3.4 * dt)
        s.x -= (dx / d) * stepLen
        s.z -= (dz / d) * stepLen
        s.speed = Math.abs(off) > 0.08 ? 2.6 : 0
        if (Math.abs(off) < 0.06 || now - duo.since > 1700) {
          duo.arrived = true
          s.speed = 0
          duo.onArrive()
        }
      } else s.speed = 0
      s.yaw = angleDamp(s.yaw, Math.atan2(-dx, -dz), 12, dt)
    } else if (hand) {
      // Hand in Hand: links neben ihm, gleiche Richtung, gleiches Tempo
      free = false
      s.path = []
      s.goalKey = 'hand'
      const py = runtime.playerYaw
      const want = { x: runtime.player.x + Math.cos(py) * 0.8, z: runtime.player.z - Math.sin(py) * 0.8 }
      const gap = dist(here, want)
      const k = 1 - Math.exp(-(gap > 1.2 ? 5 : 11) * dt)
      const pos = { x: s.x + (want.x - s.x) * k, z: s.z + (want.z - s.z) * k }
      resolvePosition(pos, 0.3, isUnlocked)
      s.x = pos.x
      s.z = pos.z
      s.speed = Math.max(runtime.speed, Math.min(SPEED * 1.4, gap * 4))
      if (s.speed < 0.25) s.speed = 0
      s.yaw = angleDamp(s.yaw, gap > 1.2 ? Math.atan2(want.x - s.x, want.z - s.z) : py, 10, dt)
      // kommt sie nicht mit (Wasser, Zaun), lässt sie los
      if (gap > 3.2) runtime.handInHand = false
    }
    if (free && island && s.path.length && !inDialog && !stopForHim) {
      const next = s.path[0]
      const dx = next.x - s.x
      const dz = next.z - s.z
      const d = Math.hypot(dx, dz)
      if (d < 0.35) s.path.shift()
      else {
        // beim Vorausgehen nicht davonlaufen: wartet, wenn er weit zurückfällt
        const waitUp = leading && playerDist > 17 && dist(runtime.player, s.path[s.path.length - 1]) > dist(here, s.path[s.path.length - 1])
        if (!waitUp) {
          speedTarget = Math.min(top, d * 3 + 1)
          desiredYaw = Math.atan2(dx, dz)
        } else desiredYaw = Math.atan2(runtime.player.x - s.x, runtime.player.z - s.z)
      }
    }
    const arrived = !s.path.length
    const page = game.dialog?.pages[game.dialog.index]
    if (film && film.view !== null) {
      // nebeneinander in die Ferne schauen (oder in die Kamera)
      desiredYaw = film.view
    } else if (film && page && page.wer !== 'anna' && page.wer !== 'aron' && dist(film.spot, here) > 0.6) {
      // jemand anderes spricht oder es wird erzählt: sie schaut hin
      desiredYaw = Math.atan2(film.spot.x - s.x, film.spot.z - s.z)
    } else if (doing && !inDialog) {
      // sie bleibt bei ihrer Sache; am Wasser schaut sie hinaus
      if (landSd(s.x, s.z) > G.walk - 3) desiredYaw = Math.atan2(s.x, s.z)
    } else if (speedTarget === 0 && (inDialog || playerDist < 7)) {
      desiredYaw = Math.atan2(runtime.player.x - s.x, runtime.player.z - s.z)
    } else if (speedTarget === 0 && arrived && landSd(s.x, s.z) > G.walk - 3) {
      desiredYaw = Math.atan2(s.x, s.z) // aufs Meer schauen
    }
    if (free) {
      s.speed = THREE.MathUtils.damp(s.speed, speedTarget, speedTarget > s.speed ? 8 : 14, dt)
      s.yaw = angleDamp(s.yaw, desiredYaw, 9, dt)
    }
    if (free && s.speed > 0.01 && speedTarget > 0) {
      const pos = { x: s.x + Math.sin(s.yaw) * s.speed * dt, z: s.z + Math.cos(s.yaw) * s.speed * dt }
      resolvePosition(pos, 0.4, isUnlocked)
      s.x = pos.x
      s.z = pos.z
    }
    s.y = THREE.MathUtils.damp(s.y, heightAt(s.x, s.z), 14, dt)

    // ---------------------------------------------------- winken, wenn er kommt
    const near = playerDist < 8
    if (near && !s.wasNear && s.speed < 0.5 && !inDialog && !doing) s.waveUntil = t + 1.6
    s.wasNear = near
    // am Missionsziel winkt sie immer wieder, bis er da ist
    if (leading && arrived && playerDist > 3.5 && playerDist < 22 && t > s.waveUntil + 2.2) s.waveUntil = t + 1.4

    // sie ruft ihn: winkt, bis er sie antippt
    if (call && playerDist < 12 && s.speed < 0.5 && t > s.waveUntil + 0.9) s.waveUntil = t + 1.5

    // Titelbild: sie winkt schon mal
    if (game.phase === 'title' && t > s.waveUntil + 1.6) s.waveUntil = t + 1.8

    // was sie gerade tut: aus der Szene (Seite der Sprechblase) oder aus der gemeinsamen Aktion
    if (runtime.annaAct && now > runtime.annaAct.until) runtime.annaAct = null
    const act = page?.sie ?? runtime.annaAct?.kind ?? (hand ? null : s.speed < 0.3 ? (doing?.kind ?? null) : null)
    // Gitarre: leise gezupfte Akkorde, nur zu hören, wenn er in der Nähe ist
    if (act === 'gitarre' && doing && playerDist < 13 && !inDialog) {
      s.strum -= dt
      if (s.strum <= 0) {
        s.strum = 1.92
        chime(CHORDS[s.bar++ % CHORDS.length], 0.24, 0.05 * (1 - playerDist / 16), 'triangle')
      }
    }
    // Kuss und Umarmung in einer Szene: sie rückt ganz nah an ihn heran
    const closeTo = page?.sie && page.sie === page.er ? CLOSE[page.sie] : undefined
    s.close = THREE.MathUtils.damp(s.close, closeTo ? 1 : 0, 7, dt)

    // drinnen steht sie nur für die Szene im Raum; ihr Platz auf der Insel bleibt
    const inRoom = !island && !!s.indoor
    let px = inRoom ? s.indoor!.x : s.x
    let pz = inRoom ? s.indoor!.z : s.z
    let yaw = inRoom ? Math.atan2(runtime.player.x - px, runtime.player.z - pz) : s.yaw
    if (inRoom && film && film.view !== null) yaw = film.view
    if (s.close > 0.01 && (island || inRoom)) {
      const dx = px - runtime.player.x
      const dz = pz - runtime.player.z
      const d = Math.hypot(dx, dz) || 1
      // genau auf den passenden Abstand: näher heran oder, wenn sie zu dicht steht, einen halben Schritt zurück
      const to = closeTo ?? Math.min(d, 1.2)
      const k = 1 - ((d - to) / d) * s.close
      px = runtime.player.x + dx * k
      pz = runtime.player.z + dz * k
      yaw = Math.atan2(-dx, -dz)
    }

    runtime.anna.x = px
    runtime.anna.z = pz
    runtime.anna.yaw = yaw
    runtime.anna.moving = s.speed > 0.3
    runtime.anna.arrived = arrived

    pose.visible = island || inRoom
    pose.x = px
    pose.y = (inRoom ? 0 : s.y) - (act === 'sitzen' && runtime.floorSit ? 0.44 : 0)
    pose.z = pz
    pose.yaw = yaw
    pose.speed = inRoom ? 0 : s.speed
    pose.act = act
    pose.side = 1
    pose.wave = (t < s.waveUntil && !inDialog && !act) || (!!film?.selfie && !!page)
    const key = page ? game.dialog!.index + page.text : ''
    if (key !== s.pageKey) {
      s.pageKey = key
      s.pageAt = now
    }
    const mine = !!page && page.wer === 'anna' && (!!film || (!!runtime.focus && dist(runtime.focus, here) < 1))
    pose.emote = mine ? (page.gefuehl ?? null) : call && !inDialog && playerDist < 16 ? 'ruf' : runtime.wish && !inDialog && !film && !duo && island && playerDist < 16 && game.stage !== 'weg' ? 'wunsch' : null
    pose.talk = mine && now - s.pageAt < page.text.length * 25 + 200
    pose.lookAt = film && film.view !== null ? null : (playerDist < 9 && !(doing && !doing.joined)) || inRoom ? runtime.player : null
  })

  return <Figure look={spiel.anna.look} pose={pose} />
}
