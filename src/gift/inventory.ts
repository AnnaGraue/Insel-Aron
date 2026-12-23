import { chime, pop, sparkle } from '../audio/sound'
import { speak } from '../audio/voice'
import type { Act } from './Figure'
import { runtime } from './runtime'
import { stampJingle } from './sounds'
import { spiel } from './story'
import { busy, duoAt, levelInfo, useGift, type Card } from './store'
import { FISH, STAMPS, THINGS, TOOLS, TOOL_ORDER, fishById, thingName } from './things'
import type { ToolId } from './tools3d'
import { TREE_NOTES, beds, findSpots, type FindSpot } from './world'

/**
 * Tasche, Werkzeuge, Stempel: alles, was er sammelt und bekommt.
 * Die Oberfläche und die Welt rufen nur diese Funktionen auf.
 */

let toastId = 0

/** kurze Meldung oben, verschwindet von selbst */
export function toast(text: string, icon?: string) {
  const id = ++toastId
  useGift.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, icon }] }))
  const st = useGift.getState()
  // kurze Meldungen auch vorlesen – aber nie in eine laufende Sprechblase hinein
  if (st.settings.sound && st.settings.voice && !st.dialog) speak(text, 'erzaehler')
  window.setTimeout(() => useGift.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600)
}

export function showCard(card: Card) {
  useGift.setState({ card })
}

export function closeCard() {
  const c = useGift.getState().card
  pop(1.1)
  useGift.setState({ card: null })
  c?.onEnd?.()
}

/** kurze Handlung der Figur; währenddessen läuft er nicht */
export function startAct(kind: Act, ms: number, face?: { x: number; z: number }) {
  runtime.act = { kind, until: performance.now() + ms }
  runtime.faceTo = face ?? null
  runtime.target = null
  runtime.pending = null
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

// ---------------------------------------------------------------- Tasche

export function addItem(id: string, n = 1, quiet = false) {
  const s = useGift.getState()
  useGift.setState({ bag: { ...s.bag, [id]: Math.max(0, (s.bag[id] ?? 0) + n) } })
  if (!quiet && n > 0) toast(`+${n} ${thingName(id, n)}`, id)
}

export function bump(counter: string, n = 1) {
  const s = useGift.getState()
  useGift.setState({ counts: { ...s.counts, [counter]: (s.counts[counter] ?? 0) + n } })
  checkStamps()
}

/** Neue Stempel? Jeder bringt ein Herz. */
export function checkStamps() {
  const s = useGift.getState()
  const check = {
    counts: s.counts,
    beds: s.beds.length,
    bedsMax: beds.length,
    kinds: FISH.filter((f) => (s.fish[f.id] ?? 0) > 0).length,
    notes: s.notes.filter((n) => n.startsWith('z')).length,
    notesMax: TREE_NOTES,
    herzfisch: (s.fish.herzfisch ?? 0) > 0,
  }
  const fresh = STAMPS.filter((st) => !s.hearts.includes('st:' + st.id) && st.ok(check))
  if (!fresh.length) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, ...fresh.map((st) => 'st:' + st.id)]
  const after = levelInfo(s.done.length, hearts.length).level
  useGift.setState({ hearts, heartBump: s.heartBump + 1 })
  fresh.forEach((st, i) =>
    window.setTimeout(
      () => {
        stampJingle()
        toast(`Sticker: ${st.name}`, 'stempel')
      },
      700 + i * 900,
    ),
  )
  if (after > before) {
    const show = () => {
      if (busy()) return window.setTimeout(show, 600)
      useGift.setState({ reward: { levelUp: spiel.levels[after], text: fresh[0].name, neu: duoAt(after) } })
    }
    window.setTimeout(show, 1800)
  }
}

// ---------------------------------------------------------------- Werkzeuge

export function equip(tool: ToolId | null) {
  const s = useGift.getState()
  if (tool && !s.tools.includes(tool)) return
  if (s.tool !== tool) {
    pop(tool ? 1.3 : 0.8)
    useGift.setState({ tool })
  }
}

/** nächstes Werkzeug in die Hand nehmen (oder wegstecken) */
export function cycleTool() {
  const s = useGift.getState()
  const owned = TOOL_ORDER.filter((t) => s.tools.includes(t))
  const i = s.tool ? owned.indexOf(s.tool) : -1
  equip(i + 1 < owned.length ? owned[i + 1] : null)
}

/** Steht ein Geschenk von Anna aus? (nach dem 1., 2., 3. Kapitel – oder spätestens nach dem letzten) */
export function pendingToolGift() {
  const s = useGift.getState()
  const gift = spiel.geschenke[s.tools.length]
  if (!gift) return null
  return s.done.length >= s.tools.length + 1 || s.stage === 'frei' ? gift : null
}

export function giveTool(tool: ToolId, onEnd?: () => void) {
  const s = useGift.getState()
  if (s.tools.includes(tool)) return onEnd?.()
  useGift.setState({ tools: [...s.tools, tool], tool })
  if (tool === 'schaufel') addItem('samen', 3, true)
  sparkle()
  chime([659.3, 784, 1046.5, 1318.5], 0.09, 0.12, 'triangle')
  startAct('freude', 1700)
  const t = TOOLS[tool]
  showCard({
    icon: tool,
    kicker: `Geschenk von ${spiel.anna.name}`,
    title: `${t.artikel === 'eine' ? 'Eine' : 'Ein'} ${t.name}!`,
    text: t.text + (tool === 'schaufel' ? ' Dazu drei Samentütchen.' : ''),
    onEnd,
  })
}

// ---------------------------------------------------------------- Fänge und Funde

/** Fisch (oder etwas anderes) hängt an der Angel */
export function landCatch(kind: string) {
  const s = useGift.getState()
  startAct('freude', 1700)
  chime([784, 987.8, 1174.7, 1568], 0.08, 0.12, 'triangle')
  if (kind === 'flasche') {
    const i = s.notes.filter((n) => n.startsWith('f')).length
    useGift.setState({ notes: [...s.notes, 'f' + i] })
    showCard({ icon: 'flasche', kicker: 'Flaschenpost', title: `Von ${spiel.anna.name}`, text: spiel.flaschenpost[i] ?? '…', onEnd: () => bump('flasche') })
    return
  }
  if (kind === 'stiefel') {
    addItem('stiefel', 1, true)
    showCard({ icon: 'stiefel', kicker: 'Na ja …', title: 'Ein alter Stiefel', text: THINGS.stiefel.text, onEnd: () => bump('stiefel') })
    return
  }
  const f = fishById.get(kind)
  if (!f) return
  const first = !s.fish[kind]
  const cm = Math.round(f.size[0] + Math.random() * (f.size[1] - f.size[0]))
  useGift.setState({ fish: { ...s.fish, [kind]: (s.fish[kind] ?? 0) + 1 } })
  addItem('fisch:' + kind, 1, true)
  showCard({
    icon: 'fisch:' + kind,
    kicker: first ? 'Neu in deiner Sammlung' : 'Gefangen!',
    title: `${f.artikel === 'eine' ? 'Eine' : 'Ein'} ${f.name}!`,
    text: `${f.text} (${cm} cm)`,
    onEnd: () => bump('fisch'),
  })
}

export interface Find extends FindSpot {
  kind: string
}

const BEACH_FINDS: [string, number][] = [
  ['muschel', 42],
  ['schnecke', 20],
  ['seestern', 16],
  ['treibholz', 12],
  ['seeglas', 10],
]
const BURIED_FINDS: [string, number][] = [
  ['perle', 30],
  ['seeglas', 40],
  ['muschel', 30],
]
const MEADOW_FINDS: [string, number][] = [
  ['feder', 30],
  ['pilz', 30],
  ['zapfen', 28],
  ['kleeblatt', 12],
]

/** diese Dinge wünschen sich Freunde: Davon gibt es jeden Tag mindestens eins */
const SURE = ['treibholz', 'muschel', 'feder', 'pilz', 'zapfen']

/** Zahl zwischen 0 und 1 aus einem Text (immer dieselbe für denselben Text) */
function hash01(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

let findCache: { date: string; list: Find[] } = { date: '', list: [] }

/** Was heute wo liegt: jeden Tag anders, aber den ganzen Tag gleich */
export function findsToday(): Find[] {
  const date = today()
  if (findCache.date === date) return findCache.list
  const list: Find[] = []
  for (const sp of findSpots) {
    if (hash01(date + sp.id) > (sp.beach ? 0.62 : 0.5)) continue
    const table = sp.buried ? BURIED_FINDS : sp.beach ? BEACH_FINDS : MEADOW_FINDS
    let v = hash01(sp.id + date + 'art') * table.reduce((a, [, w]) => a + w, 0)
    let kind = table[0][0]
    for (const [k, w] of table) {
      if (v < w) {
        kind = k
        break
      }
      v -= w
    }
    list.push({ ...sp, kind })
  }
  // was sich Freunde wünschen, liegt jeden Tag mindestens einmal irgendwo (sonst wartet er vielleicht tagelang)
  const count = (k: string) => list.filter((f) => f.kind === k).length
  for (const [k, beach] of [['treibholz', true], ['muschel', true], ['feder', false], ['pilz', false], ['zapfen', false]] as [string, boolean][]) {
    if (count(k)) continue
    const i = list.findIndex((f) => !f.buried && !!f.beach === beach && (!SURE.includes(f.kind) || count(f.kind) > 1))
    if (i >= 0) list[i] = { ...list[i], kind: k }
  }
  findCache = { date, list }
  return list
}

/** Fundstücke, die heute noch daliegen */
export function findsLeft(): Find[] {
  const s = useGift.getState()
  const taken = s.shells.date === today() ? s.shells.taken : []
  return findsToday().filter((m) => !taken.includes(m.id))
}

/** Bücken und aufheben (oder aus dem Sand graben) */
export function pickUp(id: string) {
  const f = findsLeft().find((x) => x.id === id)
  if (!f || runtime.act) return
  startAct(f.buried ? 'graben' : 'pfluecken', f.buried ? 1100 : 750, f)
  if (f.buried) runtime.fx.push({ kind: 'erde', x: f.x, y: 0.05, z: f.z, n: 7, color: 0xe6cf9a })
  window.setTimeout(
    () => {
      const s = useGift.getState()
      const taken = s.shells.date === today() ? s.shells.taken : []
      if (taken.includes(id)) return
      useGift.setState({ shells: { date: today(), taken: [...taken, id] } })
      runtime.fx.push({ kind: 'funkeln', x: f.x, y: 0.4, z: f.z, n: f.buried ? 10 : 5 })
      pop(1.5)
      addItem(f.kind)
      if (f.beach) bump('muschel')
      if (f.kind === 'perle') bump('perle')
      bump('fund')
    },
    f.buried ? 850 : 480,
  )
}

// ---------------------------------------------------------------- Garten

/** so lange dauert es nach dem Gießen bis zur Knospe und bis zur Blüte bzw. Ernte (ms, echte Zeit – auch wenn das Spiel zu ist) */
const GROW = {
  baum: [30_000, 75_000],
  blume: [2 * 60_000, 6 * 60_000],
  gemuese: [8 * 60_000, 25 * 60_000],
}
/** Gemüse hat Sorten ab 10 */
export const isVeg = (art: number | undefined) => (art ?? 0) >= 10

/** 0 = leer · 1 = Keimling (durstig) · 2 = wächst · 3 = Knospe · 4 = blüht bzw. reif. `tree`: Setzlinge im botanischen Garten */
export function plotStage(p: { art?: number; t: number; w: number } | undefined, now = Date.now(), tree = false) {
  if (!p) return 0
  if (!p.w) return 1
  const [a, b] = tree ? GROW.baum : isVeg(p.art) ? GROW.gemuese : GROW.blume
  const age = now - p.w
  return age < a ? 2 : age < b ? 3 : 4
}
