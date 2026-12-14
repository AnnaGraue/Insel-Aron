import { collectHeart } from './actions'
import { today, toast } from './inventory'
import { earn } from './plans'
import { spiel } from './story'
import { useGift } from './store'

/**
 * Tagesaufgaben: jeden Tag drei kleine Dinge. Alle drei geschafft: Münzen und ein Stern.
 * Die Aufgaben zählen über die Zähler im Spielstand (`counts`), ab dem Stand beim ersten Öffnen am Tag.
 */

export interface DailyTask {
  id: string
  /** Zähler in `counts` */
  key: string
  /** so oft */
  n: number
  text: string
  icon: string
}

export const TASKS: DailyTask[] = [
  { id: 'muell3', key: 'muell', n: 3, text: 'Heb 3 Stück Müll auf', icon: 'muell' },
  { id: 'muell6', key: 'muell', n: 6, text: 'Heb 6 Stück Müll auf', icon: 'muell' },
  { id: 'boot1', key: 'boot', n: 1, text: 'Fahr mit einem Boot raus', icon: 'boot' },
  { id: 'boot100', key: 'bootmeter', n: 100, text: 'Fahr 100 Meter Boot', icon: 'boot' },
  { id: 'teil2', key: 'teil', n: 2, text: 'Find 2 Teile für Papa', icon: 'teil' },
  { id: 'teil4', key: 'teil', n: 4, text: 'Find 4 Teile für Papa', icon: 'teil' },
  { id: 'fahr300', key: 'fahrmeter', n: 300, text: 'Fahr 300 Meter Motorrad', icon: 'motorrad' },
  { id: 'spiel1', key: 'spiel', n: 1, text: 'Spiel ein Spiel', icon: 'medaille:bronze' },
  { id: 'spiel2', key: 'spiel', n: 2, text: 'Spiel zwei Spiele', icon: 'medaille:silber' },
  { id: 'gold1', key: 'gold', n: 1, text: 'Hol eine Goldmedaille', icon: 'medaille:gold' },
  { id: 'apfel1', key: 'essen', n: 1, text: 'Iss einen Apfel', icon: 'apfel' },
  { id: 'bank1', key: 'bank', n: 1, text: 'Setz dich auf eine Bank', icon: 'bank' },
  { id: 'baum2', key: 'schuetteln', n: 2, text: 'Schüttel 2 Bäume', icon: 'baum' },
  { id: 'fund2', key: 'fund', n: 2, text: 'Heb 2 Fundstücke auf', icon: 'muschel' },
  { id: 'fisch1', key: 'fisch', n: 1, text: 'Fang einen Fisch', icon: 'angel' },
  { id: 'high5', key: 'kuss', n: 1, text: 'High five mit Anna', icon: 'kuss' },
  { id: 'schwimm50', key: 'meter', n: 50, text: 'Schwimm 50 Meter', icon: 'welle' },
  { id: 'hallo2', key: 'hallo', n: 2, text: 'Sag 2 Leuten Hallo', icon: 'freunde' },
]
const taskById = new Map(TASKS.map((t) => [t.id, t]))

function hash01(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

/** die drei Aufgaben von heute (legt sie beim ersten Mal am Tag an) */
export function dailyTasks(): DailyTask[] {
  const s = useGift.getState()
  const date = today()
  if (s.tasks.date !== date) {
    // drei verschiedene Zähler, damit nicht zweimal Müll dran ist
    const sorted = [...TASKS].sort((a, b) => hash01(date + a.id) - hash01(date + b.id))
    const ids: string[] = []
    const keys = new Set<string>()
    for (const t of sorted) {
      if (keys.has(t.key)) continue
      // Motorrad-Aufgabe nur, wenn man schon weiß, dass es eins gibt
      if (t.key === 'fahrmeter' && !(s.counts.aufsteigen ?? 0)) continue
      keys.add(t.key)
      ids.push(t.id)
      if (ids.length === 3) break
    }
    const base: Record<string, number> = {}
    for (const id of ids) base[taskById.get(id)!.key] = s.counts[taskById.get(id)!.key] ?? 0
    useGift.setState({ tasks: { date, ids, base, done: false } })
  }
  return useGift.getState().tasks.ids.map((id) => taskById.get(id)!).filter(Boolean)
}

/** wie weit eine Aufgabe heute ist (0 … n) */
export function taskProgress(t: DailyTask, s = useGift.getState()) {
  return Math.min(t.n, (s.counts[t.key] ?? 0) - (s.tasks.base[t.key] ?? 0))
}

export const TASK_COINS = 10

/** nach jedem Zählerstand: alle drei geschafft? */
export function checkDaily() {
  const s = useGift.getState()
  if (s.tasks.date !== today() || s.tasks.done) return
  const tasks = dailyTasks()
  if (!tasks.length || !tasks.every((t) => taskProgress(t) >= t.n)) return
  useGift.setState({ tasks: { ...s.tasks, done: true } })
  earn(TASK_COINS, true)
  toast(`${spiel.aufgaben.geschafft} +${TASK_COINS} Münzen`, 'stern')
  window.setTimeout(() => collectHeart('tag:' + s.tasks.date), 900)
}

let lastCounts: unknown = null
useGift.subscribe((s) => {
  if (s.counts === lastCounts) return
  lastCounts = s.counts
  if (s.phase === 'play') checkDaily()
})
