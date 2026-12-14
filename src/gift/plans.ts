import { chime, sparkle } from '../audio/sound'
import { G, HOME } from './config'
import { addItem, bump, showCard, startAct, toast } from './inventory'
import { runtime } from './runtime'
import { coins, fanfare } from './sounds'
import { spiel, type Plan } from './story'
import { busy, duoAt, levelInfo, useGift } from './store'
import { THINGS } from './things'
import { OAK, homeExtra, islandColliders, type Vec } from './world'

/**
 * Reisekasse, Tauschkiste und das Brett „Pläne für uns“.
 * Taler verdient er mit allem, was er auf der Insel tut. Jeder erfüllte Plan stellt etwas Neues in die Welt.
 */

export const planById = new Map<string, Plan>(spiel.kasse.plaene.map((p) => [p.id, p]))
export const hasPlan = (id: string, s = useGift.getState()) => s.plans.includes(id)

// ---------------------------------------------------------------- Plätze

/** Brett und Glas in der Wohnung (Raumkoordinaten) */
export const BOARD = { x: -2.5, z: 2.2, rot: 0.55, stand: { x: -1.5, z: 1.85 } }
export const JAR = { x: -1.3, z: 2.8 }
/** Tauschkiste vor dem Haus */
export const CRATE: Vec = { x: 5.1, z: 6.5 }
/** Hühnerstall neben dem Garten */
export const COOP: Vec & { rot: number } = { x: -6.2, z: 5.6, rot: 0.5 }
/** Segelboot am Steg */
export const BOAT: Vec = { x: -3.5, z: G.radius + G.dockLen - 2.8 }
/** Fußballtor links vom Haus, Trampolin rechts, Pool hinter dem Haus, Rennbahn-Bogen auf der Wiese */
export const GOAL: Vec & { rot: number } = { x: -8.6, z: 1.4, rot: Math.PI / 2 }
export const TRAMP: Vec = { x: 8.2, z: 0.2 }
export const POOL: Vec = { x: -3.2, z: -7.6 }
export const TRACK: Vec & { rot: number } = { x: 13.5, z: 7.5, rot: -0.8 }

interface Spot extends Vec {
  home: boolean
  r: number
  h: number
  stand: Vec
}
/** wo die Dinge der erfüllten Pläne stehen */
export const PLAN_SPOTS: Record<string, Spot> = {
  chips: { home: true, x: HOME.x - 1.5, z: HOME.z - 1.2, r: 0.5, h: 0.7, stand: { x: HOME.x - 2.4, z: HOME.z - 1.2 } },
  kakao: { home: true, x: HOME.x + 1.75, z: HOME.z - 3.0, r: 0.6, h: 1.4, stand: { x: HOME.x + 1.6, z: HOME.z - 1.9 } },
  stange: { home: true, x: HOME.x + 1.1, z: HOME.z + 0.95, r: 0.3, h: 2.4, stand: { x: HOME.x + 1.1, z: HOME.z + 1.85 } },
  weltreise: { home: true, x: HOME.x + 4.25, z: HOME.z - 0.2, r: 0.5, h: 0.9, stand: { x: HOME.x + 4.75, z: HOME.z + 0.8 } },
  balkon: { home: true, x: HOME.x - 6.5, z: HOME.z - 0.2, r: 0.2, h: 1.3, stand: { x: HOME.x - 5.7, z: HOME.z - 0.2 } },
  musikzimmer: { home: true, x: HOME.x + 8.35, z: HOME.z + 0.2, r: 0.6, h: 1.3, stand: { x: HOME.x + 9.3, z: HOME.z + 0.45 } },
  zuerich: { home: true, x: HOME.x + 6.95, z: HOME.z + 0.7, r: 0.55, h: 1.0, stand: { x: HOME.x + 5.95, z: HOME.z + 1.15 } },
  huehner: { home: false, x: COOP.x, z: COOP.z, r: 1.1, h: 1.6, stand: { x: COOP.x + 1.5, z: COOP.z + 1.3 } },
  segelboot: { home: false, x: BOAT.x, z: BOAT.z, r: 1.3, h: 2.5, stand: { x: -0.9, z: BOAT.z } },
  // Arons Werkstatt: Tor, Trampolin, Baumhaus in der Eiche, Pool, Rennbahn
  tor: { home: false, x: GOAL.x, z: GOAL.z, r: 1.6, h: 1.4, stand: { x: GOAL.x + 2.6, z: GOAL.z + 0.4 } },
  trampolin: { home: false, x: TRAMP.x, z: TRAMP.z, r: 1.5, h: 1.0, stand: { x: TRAMP.x - 1.9, z: TRAMP.z + 0.6 } },
  baumhaus: { home: false, x: OAK.x, z: OAK.z, r: 1.4, h: 4.2, stand: { x: OAK.x + Math.sin(OAK.rot) * 2.6, z: OAK.z + Math.cos(OAK.rot) * 2.6 } },
  pool: { home: false, x: POOL.x, z: POOL.z, r: 2.4, h: 0.6, stand: { x: POOL.x + 2.9, z: POOL.z + 0.3 } },
  rennbahn: { home: false, x: TRACK.x, z: TRACK.z, r: 0.5, h: 2.6, stand: { x: TRACK.x + 1.4, z: TRACK.z } },
}
/** Hindernisse der Werkstatt-Bauten draußen (nur, wenn gebaut) */
const planBlocks = new Map<string, { x: number; z: number; r: number }>()

const crateBlock = { x: CRATE.x, z: CRATE.z, r: 0.6 }
const coopBlock = { x: COOP.x, z: COOP.z, r: 1.15 }
islandColliders.push(crateBlock)

/** Hindernisse passend zu den erfüllten Plänen (nach dem Laden und nach jedem neuen Plan) */
export function syncPlanColliders() {
  const s = useGift.getState()
  homeExtra.length = 0
  homeExtra.push({ x: HOME.x + BOARD.x, z: HOME.z + BOARD.z, r: 0.55 }, { x: HOME.x + JAR.x, z: HOME.z + JAR.z, r: 0.32 })
  for (const id of s.plans) {
    const sp = PLAN_SPOTS[id]
    if (sp?.home) homeExtra.push({ x: sp.x, z: sp.z, r: sp.r })
  }
  const i = islandColliders.indexOf(coopBlock)
  if (s.plans.includes('huehner') && i < 0) islandColliders.push(coopBlock)
  if (!s.plans.includes('huehner') && i >= 0) islandColliders.splice(i, 1)
  for (const id of ['tor', 'trampolin', 'pool', 'rennbahn']) {
    const sp = PLAN_SPOTS[id]
    const had = planBlocks.get(id)
    if (s.plans.includes(id) && !had) {
      const b = { x: sp.x, z: sp.z, r: sp.r }
      planBlocks.set(id, b)
      islandColliders.push(b)
    } else if (!s.plans.includes(id) && had) {
      planBlocks.delete(id)
      const j = islandColliders.indexOf(had)
      if (j >= 0) islandColliders.splice(j, 1)
    }
  }
}

syncPlanColliders()
useGift.subscribe((s, prev) => {
  if (s.plans !== prev.plans) syncPlanColliders()
})

// ---------------------------------------------------------------- Taler

export function earn(n: number, quiet = false) {
  if (n <= 0) return
  useGift.setState((s) => ({ taler: s.taler + n }))
  coins(Math.min(5, 1 + Math.floor(n / 3)))
  if (!quiet) toast(`+${n} Münzen für die Werkstatt`, 'taler')
  bump('taler', n)
}

export const valueOf = (id: string) => THINGS[id]?.wert ?? 0

/** etwas in die Tauschkiste legen */
export function sell(id: string, n: number) {
  const have = useGift.getState().bag[id] ?? 0
  const k = Math.min(have, n)
  const v = valueOf(id)
  if (k <= 0 || v <= 0) return
  addItem(id, -k, true)
  earn(k * v, true)
  bump('tausch', k)
}

// ---------------------------------------------------------------- Pläne

function voucher(plan: Plan, onEnd?: () => void) {
  const g = spiel.kasse.gutschein
  showCard({ icon: 'gutschein', kicker: g.kicker, title: plan.gutschein!, text: `${g.text} ${g.von}`, onEnd })
}

export function fulfil(id: string) {
  const s = useGift.getState()
  const plan = planById.get(id)
  if (!plan || s.plans.includes(id) || s.taler < plan.preis) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, 'pl:' + id]
  const after = levelInfo(s.done.length, hearts.length).level
  useGift.setState({ taler: s.taler - plan.preis, plans: [...s.plans, id], hearts, heartBump: s.heartBump + 1, plansOpen: false })
  syncPlanColliders()
  fanfare()
  sparkle()
  if (id === 'huehner') useGift.setState((st) => ({ shaken: { ...st.shaken, huehner: 0 } }))
  const done = () => {
    bump('plan')
    if (after > before) {
      const show = () => {
        if (busy()) return window.setTimeout(show, 600)
        useGift.setState({ reward: { levelUp: spiel.levels[after], text: plan.name, neu: duoAt(after) } })
      }
      window.setTimeout(show, 900)
    }
  }
  showCard({
    icon: 'plan:' + id,
    kicker: 'Gebaut · +1 Stern',
    title: plan.name,
    text: `${spiel.anna.name}: „${plan.erfuellt}“`,
    onEnd: () => (plan.gutschein ? voucher(plan, done) : done()),
  })
}

/** Eier: alle paar Stunden liegt eins im Nest */
const EGG_MS = 3 * 3600_000
export const eggReady = (s = useGift.getState(), now = Date.now()) => s.plans.includes('huehner') && now - (s.shaken.huehner ?? 0) > EGG_MS

let lineNo = 0
const lineOf = (plan: Plan) => plan.saetze?.[lineNo++ % plan.saetze.length] ?? ''

/** Was am Gegenstand eines erfüllten Plans passiert. `say` kommt aus den Aktionen (Erzähler-Satz). */
export function usePlan(id: string, say: (text: string) => void) {
  const plan = planById.get(id)
  const sp = PLAN_SPOTS[id]
  if (!plan || !sp || !hasPlan(id)) return
  if (plan.gutschein) return voucher(plan)
  if (id === 'kakao') {
    if ((useGift.getState().bag.kakao ?? 0) > 0) return say(`Du hast schon einen Kakao. Bring ihn ${spiel.anna.name}, solange er warm ist.`)
    startAct('geben', 1200, sp)
    window.setTimeout(() => {
      addItem('kakao')
      bump('kakaoecke')
      say(lineOf(plan))
    }, 900)
    return
  }
  if (id === 'huehner') {
    if (!eggReady()) return say(lineOf(plan))
    startAct('pfluecken', 800, sp)
    window.setTimeout(() => {
      if (!eggReady()) return
      useGift.setState((st) => ({ shaken: { ...st.shaken, huehner: Date.now() } }))
      runtime.fx.push({ kind: 'funkeln', x: sp.x, y: 0.6, z: sp.z, n: 6 })
      addItem('ei', 2)
      bump('ei', 2)
    }, 520)
    return
  }
  if (id === 'trampolin') for (let i = 0; i < 3; i++) window.setTimeout(() => runtime.fx.push({ kind: 'funkeln', x: sp.x, y: 1.2 + i * 0.4, z: sp.z, n: 3 }), 300 + i * 350)
  if (id === 'pool') runtime.fx.push({ kind: 'spritzer', x: sp.x, y: 0.3, z: sp.z, n: 14 })
  startAct(id === 'balkon' ? 'giessen' : id === 'trampolin' ? 'kopfstand' : 'freude', 1300, sp)
  if (id === 'musikzimmer') chime([392, 493.88, 587.33, 783.99], 0.16, 0.09, 'triangle')
  window.setTimeout(() => say(lineOf(plan)), 700)
}
