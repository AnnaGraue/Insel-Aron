import { chime } from '../audio/sound'
import { collectHeart } from './actions'
import { bump, isVeg, toast, today } from './inventory'
import { earn, hasPlan } from './plans'
import { runtime } from './runtime'
import { spiel, type DayWish } from './story'
import { levelInfo, useGift } from './store'

/** so lange nach einem erfüllten Wunsch hat sie Ruhe, dann fällt ihr vielleicht noch einer ein */
const GAP_MS = 25 * 60 * 1000
/** mehr als so viele Wünsche am Tag hat sie nicht */
const PER_DAY = 2
/** so weit Hand in Hand, dann ist der Spazier-Wunsch erfüllt */
const HAND_M = 40

const byId = new Map(spiel.tageswunsch.wuensche.map((w) => [w.id, w]))

/** Was kann er im Moment überhaupt erfüllen? */
function possible(w: DayWish) {
  const s = useGift.getState()
  if (w.ab && levelInfo(s.done.length, s.hearts.length).level < w.ab) return false
  if (w.plan && !hasPlan(w.plan)) return false
  if (w.werkzeug && !s.tools.includes(w.werkzeug)) return false
  // eine Blume muss er erst ziehen: Das geht nur mit Samen, oder wenn schon etwas wächst
  if (w.art === 'gib' && w.was === 'blume') {
    const grows = s.wild.length > 0 || Object.values(s.plots).some((q) => !isVeg(q.art))
    if (!((s.bag.blume ?? 0) > 0 || (s.bag.samen ?? 0) > 0 || grows)) return false
  }
  return true
}

function pick(last: string): string {
  const all = spiel.tageswunsch.wuensche.filter((w) => w.id !== last && possible(w))
  return all.length ? all[Math.floor(Math.random() * all.length)].id : ''
}

/**
 * Annas Wunsch für heute (oder keiner). Ein neuer Tag bringt einen neuen Wunsch;
 * nach dem ersten kommt später am Tag höchstens noch einer.
 */
export function syncWish(): DayWish | null {
  const s = useGift.getState()
  // erst nach der ersten Station, damit der Anfang ruhig bleibt
  if (s.stage === 'intro' || !s.done.length) return null
  let tw = s.tw
  if (tw.date !== today()) tw = { date: today(), id: pick(tw.last), n: 0, next: 0, told: false, last: tw.last }
  else if (!tw.id && tw.n < PER_DAY && Date.now() > tw.next) tw = { ...tw, id: pick(tw.last), told: false }
  else {
    // geht ihr Wunsch gerade gar nicht (kein Werkzeug, keine Samen …), wünscht sie sich etwas anderes
    const now = byId.get(tw.id)
    if (now && !possible(now)) tw = { ...tw, id: pick(tw.id), told: false }
  }
  if (tw !== s.tw) useGift.setState({ tw })
  const w = byId.get(tw.id) ?? null
  runtime.wish = w ? w.id : null
  return w
}

export const currentWish = () => byId.get(useGift.getState().tw.id) ?? null

/** Sie hat ihm den Wunsch gesagt (dann fragt sie nicht noch einmal) */
export function wishTold() {
  useGift.setState((s) => ({ tw: { ...s.tw, told: true } }))
}

/**
 * Er hat gerade etwas getan (`art` und `was`). War es ihr Wunsch, gibt es ein Herz und Taler;
 * zurück kommt der Wunsch, damit sie sich mit ihrem eigenen Satz bedanken kann.
 */
export function wishHit(art: DayWish['art'], was = ''): DayWish | null {
  const w = currentWish()
  if (!w || w.art !== art || (w.was ?? '') !== was) return null
  const s = useGift.getState()
  const tw = s.tw
  useGift.setState({ tw: { ...tw, id: '', n: tw.n + 1, next: Date.now() + GAP_MS, told: false, last: w.id } })
  runtime.wish = null
  handM = 0
  collectHeart(`tw:${tw.date}-${tw.n}`)
  window.setTimeout(() => {
    chime([659.3, 784, 987.8, 1318.5], 0.11, 0.1)
    earn(spiel.tageswunsch.taler, true)
    toast(`${spiel.tageswunsch.erfuellt}: +1 Stern, +${spiel.tageswunsch.taler} Münzen`, 'herz')
    bump('tageswunsch')
  }, 350)
  return w
}

let handM = 0
/** Meter, die die beiden Hand in Hand gegangen sind */
export function wishHand(m: number) {
  const w = currentWish()
  if (!w || w.art !== 'hand') return
  handM += m
  if (handM < HAND_M) return
  const hit = wishHit('hand')
  if (hit) window.setTimeout(() => toast(`${spiel.anna.name}: „${hit.danke}“`, 'herz'), 1600)
}
