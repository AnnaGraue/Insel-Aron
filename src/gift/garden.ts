import { pop, sparkle } from '../audio/sound'
import { addItem, bump, equip, plotStage, startAct, toast } from './inventory'
import { earn } from './plans'
import { runtime } from './runtime'
import { pour, rustle, thud } from './sounds'
import { useGift } from './store'
import { GARDEN, heightAt, islandColliders, landSd, plots, type Vec } from './world'

/**
 * Der Garten lebt weiter, auch wenn das Spiel zu ist: Unkraut kommt nach Uhrzeit,
 * und Blumen lassen sich überall auf der Wiese pflanzen.
 */

// ---------------------------------------------------------------- Unkraut

/** Stellen zwischen den Beeten, an denen Unkraut sprießen kann */
export const WEED_SPOTS: Vec[] = (
  [
    [0, -0.78],
    [0, 0.78],
    [-1.95, 0],
    [1.95, 0],
    [0, -2.1],
    [0, 2.1],
    [-1.7, -1.5],
    [1.7, 1.5],
  ] as [number, number][]
).map(([x, z]) => ({ x: GARDEN.x + x, z: GARDEN.z + z }))

/** alle so viele Millisekunden kommt eins dazu, höchstens WEED_MAX */
const WEED_MS = 25 * 60_000
const WEED_MAX = 5

/** Unkraut nach der Uhr wachsen lassen (auch für die Zeit, in der das Spiel zu war) */
export function growWeeds(now = Date.now()) {
  const s = useGift.getState()
  // erst, wenn er die Schaufel hat und der Garten sein Garten ist
  if (!s.tools.includes('schaufel')) return
  let { t } = s.weeds
  const on = [...s.weeds.on]
  if (!t) return useGift.setState({ weeds: { t: now, on: [1, 4] } })
  let changed = false
  while (now - t >= WEED_MS && on.length < WEED_MAX) {
    const free = WEED_SPOTS.map((_, i) => i).filter((i) => !on.includes(i))
    on.push(free[Math.floor(Math.random() * free.length)])
    t += WEED_MS
    changed = true
  }
  // voll: die Uhr läuft erst weiter, wenn wieder Platz ist
  if (on.length >= WEED_MAX && now - t >= WEED_MS) {
    t = now
    changed = true
  }
  if (changed) useGift.setState({ weeds: { t, on } })
}

export function pullWeed(i: number) {
  const at = WEED_SPOTS[i]
  if (!at || !useGift.getState().weeds.on.includes(i) || runtime.act) return
  startAct('pfluecken', 800, at)
  rustle()
  window.setTimeout(() => {
    const s = useGift.getState()
    if (!s.weeds.on.includes(i)) return
    const full = s.weeds.on.length >= WEED_MAX
    useGift.setState({ weeds: { t: full ? Date.now() : s.weeds.t, on: s.weeds.on.filter((x) => x !== i) } })
    runtime.fx.push({ kind: 'blatt', x: at.x, y: 0.4, z: at.z, n: 6, color: 0x6aa84f })
    pop(1.4)
    earn(1)
    bump('unkraut')
  }, 480)
}

// ---------------------------------------------------------------- Blumen überall

export const WILD_MAX = 30

/** Platz für eine Blume vor seinen Füßen – oder der Grund, warum es hier nicht geht */
function wildSpot(): Vec | string {
  const s = useGift.getState()
  if (s.scene !== 'island' || runtime.swimming) return 'Hier wächst nichts. Such dir ein Stück Wiese.'
  if (!s.tools.includes('schaufel')) return 'Dafür brauchst du eine Schaufel.'
  if (!((s.bag.samen ?? 0) > 0)) return 'Du hast keine Samen mehr. Schüttel ein paar Bäume!'
  if (s.wild.length >= WILD_MAX) return 'Die Insel blüht schon überall. Mehr passt nicht hin.'
  const p = runtime.player
  const x = p.x + Math.sin(runtime.playerYaw) * 0.95
  const z = p.z + Math.cos(runtime.playerYaw) * 0.95
  if (landSd(x, z) > -1.2) return 'Hier ist es zu sandig. Such dir ein Stück Wiese.'
  if (islandColliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.35)) return 'Hier ist kein Platz. Geh ein paar Schritte weiter.'
  if (Math.hypot((x - GARDEN.x) / 3.3, (z - GARDEN.z) / 3.1) < 1) return 'Im Garten gibt es die Beete. Draußen auf der Wiese ist Platz.'
  if (plots.some((q) => Math.hypot(q.x - x, q.z - z) < 1) || s.wild.some((q) => Math.hypot(q.x - x, q.z - z) < 0.9)) return 'Hier wächst schon etwas. Geh ein paar Schritte weiter.'
  return { x, z }
}

/** eine Blume dort pflanzen, wo er gerade steht; gibt einen Hinweis zurück, wenn es nicht geht */
export function plantHere(): string | null {
  const at = wildSpot()
  if (typeof at === 'string') return at
  if (runtime.act) return null
  equip('schaufel')
  startAct('graben', 1300, at)
  thud()
  window.setTimeout(() => thud(1.2), 450)
  runtime.fx.push({ kind: 'erde', x: at.x, y: heightAt(at.x, at.z) + 0.1, z: at.z, n: 8 })
  window.setTimeout(() => {
    const st = useGift.getState()
    addItem('samen', -1, true)
    useGift.setState({ wild: [...st.wild, { x: at.x, z: at.z, art: Math.floor(Math.random() * 5), t: Date.now(), w: 0 }] })
    pop(1.5)
    toast('Gepflanzt! Jetzt braucht es Wasser.', 'samen')
    bump('pflanzen')
    bump('wildblume')
  }, 1000)
  return null
}

export function waterWild(i: number) {
  const w = useGift.getState().wild[i]
  if (!w || plotStage(w) !== 1) return
  equip('giesskanne')
  startAct('giessen', 1500, w)
  pour()
  runtime.fx.push({ kind: 'wasser', x: w.x, y: heightAt(w.x, w.z), z: w.z, n: 12 })
  window.setTimeout(() => {
    const st = useGift.getState()
    if (!st.wild[i]) return
    useGift.setState({ wild: st.wild.map((q, k) => (k === i ? { ...q, w: Date.now() } : q)) })
    sparkle()
    toast('Gegossen. Bald blüht es hier.', 'giesskanne')
  }, 1150)
}
