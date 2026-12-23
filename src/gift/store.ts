import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { safeStorage } from '../lib/storage'
import { ARON_GAME_KINDS, allMemories, chapters, memKey, memoriesOf, spiel, type Chapter, type Emote, type GameKind, type Photo, type SceneAct, type Shot, type Who } from './story'
import { STAMPS } from './things'
import type { ToolId } from './tools3d'
import { heartSpots } from './world'

const prefersReducedMotion = (() => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
})()

/**
 * Wo die Geschichte steht:
 * intro = Anna am Steg treffen · brief = freie Zeit, die nächste Mission gibt es bei Anna ·
 * weg = ins Viertel laufen · suche = Erinnerungen im Viertel finden · frei = alles erlebt
 */
export type Stage = 'intro' | 'brief' | 'weg' | 'suche' | 'frei'

export interface Choice {
  text: string
  reply: Page[]
  /** passiert, sobald das Gespräch danach zu Ende ist (z. B. Brief übergeben) */
  run?: () => void
}
export interface Page {
  wer: Who
  text: string
  gefuehl?: Emote
  choices?: Choice[]
  /** kleine Zeile über dem Text (Datum, Ort) */
  tag?: string
  /** Kamera, Annas und Arons Handlung bei diesem Satz (Filmszenen) */
  bild?: Shot
  sie?: SceneAct
  er?: SceneAct
}

export interface Dialog {
  pages: Page[]
  index: number
  onEnd?: () => void
}

export interface Card {
  icon: string
  kicker?: string
  title: string
  text: string
  onEnd?: () => void
}

interface Settings {
  sound: boolean
  music: boolean
  autoCam: boolean
  reducedMotion: boolean
  /** Sprechblasen vorlesen (Stimme des Handys) */
  voice: boolean
}

interface GiftState {
  phase: 'title' | 'play'
  scene: 'island' | 'home'
  /** in welchem Haus er ist: 'home' oder die Kennung des Kapitels */
  room: string
  stage: Stage
  /** freigeschaltete Kapitel */
  done: string[]
  /** gefundene kleine Herzen */
  hearts: string[]
  settings: Settings
  hints: string[]
  daily: { date: string; idx: number }
  /** Annas Tageswunsch: id = offener Wunsch, n = heute schon erfüllt, next = frühestens dann der nächste, told = sie hat ihn schon gesagt */
  tw: { date: string; id: string; n: number; next: number; told: boolean; last: string }
  /** Tagesaufgaben: drei Kennungen, Zählerstand beim Anlegen, alle geschafft? */
  tasks: { date: string; ids: string[]; base: Record<string, number>; done: boolean }
  /** Liebesbriefe: read = schon gelesen, wait = liegt im Briefkasten (-1 = keiner), next = frühestens dann kommt der nächste */
  mail: { read: number[]; wait: number; next: number }
  /** Gutschein-Truhe: spot = wo sie steht (-1 = keine), next = frühestens dann die nächste, got = gefundene Gutscheine */
  chest: { spot: number; next: number; got: string[]; told: boolean }
  /** Sternschnuppe gesehen (Zeitpunkt; 0 = keine): Er darf sich etwas wünschen */
  star: number
  starOpen: boolean
  /** Rundgang am Anfang: 0 = Anna wartet am Steg, 1 = sie geht voraus zum Haus */
  tour: number
  /** zählt jede Sternschnuppe: lässt die Lichtspur über das Bild ziehen */
  starFx: number
  /** Wünsche an die Sternschnuppen (bleiben nur auf diesem Gerät) */
  starWishes: { date: string; text: string }[]
  /** aufgeschlagener Liebesbrief */
  love: number | null
  /** Werkzeuge, die er schon bekommen hat */
  tools: ToolId[]
  /** Werkzeug in der Hand */
  tool: ToolId | null
  /** Tasche: Ding → Anzahl */
  bag: Record<string, number>
  /** gegossene Beete */
  beds: string[]
  /** Garten: was wo wächst (t = gepflanzt, w = gegossen; Zeit in ms) */
  plots: Record<string, { art: number; t: number; w: number }>
  /** Bäume: wann zuletzt geschüttelt (Tag) bzw. Äpfel geerntet (Zeit) */
  shaken: Record<string, number>
  /** heute schon aufgehobene Fundstücke */
  shells: { date: string; taken: string[] }
  /** Sammlung: gefangene Fische (Art → Anzahl) */
  fish: Record<string, number>
  /** gefundene Zettel und Flaschenpost */
  notes: string[]
  /** Zähler für Stempel */
  counts: Record<string, number>
  /** Taler in der Reisekasse */
  taler: number
  /** erfüllte Pläne vom Brett */
  plans: string[]
  /** Unkraut im Garten: t = Zeitpunkt des letzten Wachsens, on = belegte Stellen */
  weeds: { t: number; on: number[] }
  /** frei gepflanzte Blumen irgendwo auf der Insel */
  wild: { x: number; z: number; art: number; t: number; w: number }[]
  /** Brett „Pläne für uns“ bzw. Tauschkiste ist offen */
  plansOpen: boolean
  /** Papas Bastelliste ist offen */
  bastelOpen: boolean
  /** Auswahl bei Mama oder Papa ist offen */
  familyOpen: 'mama' | 'papa' | null
  tradeOpen: boolean

  /** was Anna gerade von selbst tut (nur damit der Knopf „Mitmachen“ gleich erscheint) */
  annaTut: string | null
  near: string | null
  dialog: Dialog | null
  letter: Chapter | null
  photos: { list: Photo[]; index: number; onEnd?: () => void } | null
  reward: { levelUp: string | null; text: string; sub?: string; neu?: string[]; station?: string; plus?: number } | null
  /** Filmszene läuft: schwarze Balken oben und unten */
  film: boolean
  /** Auswahl „Zusammen“ (Kuss, Hand halten …) ist offen */
  duoOpen: boolean
  /** gemeinsame Aktion läuft gerade */
  duo: string | null
  /** Übersicht „Unsere Reise“ (Level, Stationen, Sammlung) */
  journeyOpen: boolean
  /** Anna hat etwas Neues und sucht ihn: 'kommt' = läuft zu ihm, 'da' = steht winkend bei ihm */
  call: null | 'kommt' | 'da'
  /** Steckbrief eines Freundes ist offen (Kennung) */
  profile: string | null
  /** Blitz beim Selfie (Zähler) */
  flash: number
  /** kleines Spiel (Gitarre, Bagel, Kakao …), das gerade läuft */
  game: { kind: GameKind; onDone: (result?: string[]) => void } | null
  /** Häuschen, das gerade aufploppt */
  unlock: { id: string; at: number } | null
  mapOpen: boolean
  /** Liste der Schritte der laufenden Mission */
  missionOpen: boolean
  settingsOpen: boolean
  fade: boolean
  heartBump: number
  bagOpen: boolean
  /** Karte „Du hast … bekommen“ */
  card: Card | null
  toasts: { id: number; text: string; icon?: string }[]
  /** Stand beim Angeln (für den Knopf) */
  fishing: 'aus' | 'warten' | 'biss'

  set: (p: Partial<GiftState>) => void
  setNear: (id: string | null) => void
  advance: () => void
  choose: (i: number) => void
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void
  markHint: (id: string) => void
  reset: () => void
}

export const useGift = create<GiftState>()(
  persist(
    (set, get) => ({
      phase: 'title',
      scene: 'island',
      room: 'home',
      stage: 'intro',
      done: [],
      hearts: [],
      settings: { sound: true, music: true, autoCam: true, reducedMotion: prefersReducedMotion, voice: true },
      hints: [],
      annaTut: null,
      love: null,
      star: 0,
      starFx: 0,
      starOpen: false,
      tour: 0,
      starWishes: [],
      mail: { read: [], wait: -1, next: 0 },
      chest: { spot: -1, next: 0, got: [], told: false },
      daily: { date: '', idx: -1 },
      tw: { date: '', id: '', n: 0, next: 0, told: false, last: '' },
      tasks: { date: '', ids: [], base: {}, done: false },
      tools: [],
      tool: null,
      bag: {},
      beds: [],
      plots: {},
      shaken: {},
      shells: { date: '', taken: [] },
      fish: {},
      notes: [],
      counts: {},
      taler: 0,
      plans: [],
      weeds: { t: 0, on: [] },
      wild: [],
      plansOpen: false,
      bastelOpen: false,
      familyOpen: null,
      tradeOpen: false,

      near: null,
      dialog: null,
      letter: null,
      photos: null,
      reward: null,
      film: false,
      duoOpen: false,
      duo: null,
      journeyOpen: false,
      call: null,
      profile: null,
      flash: 0,
      game: null,
      unlock: null,
      mapOpen: false,
      missionOpen: false,
      settingsOpen: false,
      fade: false,
      heartBump: 0,
      bagOpen: false,
      card: null,
      toasts: [],
      fishing: 'aus',

      set: (p) => set(p),
      setNear: (id) => {
        if (get().near !== id) set({ near: id })
      },
      advance: () => {
        const d = get().dialog
        if (!d) return
        if (d.pages[d.index].choices) return // erst antworten
        if (d.index < d.pages.length - 1) set({ dialog: { ...d, index: d.index + 1 } })
        else {
          set({ dialog: null })
          d.onEnd?.()
        }
      },
      choose: (i) => {
        const d = get().dialog
        const c = d?.pages[d.index].choices?.[i]
        if (!d || !c) return
        const pages = [...d.pages.slice(0, d.index + 1), ...c.reply, ...d.pages.slice(d.index + 1)]
        const onEnd = c.run
          ? () => {
              d.onEnd?.()
              c.run!()
            }
          : d.onEnd
        // ohne Antwortsatz und ohne weitere Seiten ist das Gespräch gleich vorbei
        if (d.index + 1 >= pages.length) {
          set({ dialog: null })
          return onEnd?.()
        }
        set({ dialog: { ...d, pages, index: d.index + 1, onEnd } })
      },
      setSetting: (k, v) => set({ settings: { ...get().settings, [k]: v } }),
      markHint: (id) => {
        if (!get().hints.includes(id)) set({ hints: [...get().hints, id] })
      },
      reset: () => set({ stage: 'intro', tour: 0, done: [], hearts: [], hints: [], daily: { date: '', idx: -1 }, tw: { date: '', id: '', n: 0, next: 0, told: false, last: '' }, tasks: { date: '', ids: [], base: {}, done: false }, mail: { read: [], wait: -1, next: 0 }, chest: { spot: -1, next: 0, got: [], told: false }, starWishes: [], tools: [], tool: null, bag: {}, beds: [], plots: {}, shaken: {}, shells: { date: '', taken: [] }, fish: {}, notes: [], counts: {}, taler: 0, plans: [], weeds: { t: 0, on: [] }, wild: [] }),
    }),
    {
      name: 'arons-insel',
      version: 3,
      migrate: (saved) => saved as GiftState,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        stage: s.stage,
        done: s.done,
        hearts: s.hearts,
        settings: s.settings,
        hints: s.hints,
        daily: s.daily,
        tw: s.tw,
        tasks: s.tasks,
        mail: s.mail,
        chest: s.chest,
        starWishes: s.starWishes,
        tools: s.tools,
        tool: s.tool,
        bag: s.bag,
        beds: s.beds,
        plots: s.plots,
        shaken: s.shaken,
        shells: s.shells,
        fish: s.fish,
        notes: s.notes,
        counts: s.counts,
        taler: s.taler,
        plans: s.plans,
        weeds: s.weeds,
        wild: s.wild,
      }),
      // Spielstand aufräumen, falls sich die Kapitel geändert haben
      merge: (saved, current) => {
        const s = { ...current, ...(saved as Partial<GiftState>) }
        s.settings = { ...current.settings, ...((saved as Partial<GiftState>)?.settings ?? {}) }
        s.done = (s.done ?? []).filter((id) => chapters.some((c) => c.id === id))
        s.hearts = (s.hearts ?? []).filter(
          (id) =>
            heartSpots.some((h) => h.id === id) ||
            STAMPS.some((st) => 'st:' + st.id === id) ||
            allMemories.some((m) => memKey(m.id) === id) ||
            // Herzen von Freunden, erfüllten Plänen und Tageswünschen
            /^(fr|pl|tw|lb):/.test(id),
        )
        if (s.stage !== 'intro') {
          if (searchChapter(s)) s.stage = 'suche'
          else if (s.done.length >= chapters.length) s.stage = 'frei'
          else if (s.stage === 'frei' || s.stage === 'suche') s.stage = 'brief'
        }
        return s
      },
    },
  ),
)

// ---------------------------------------------------------------- abgeleitete Werte

/** Kapitel, das als Nächstes dran ist */
export function currentChapter(s: Pick<GiftState, 'stage' | 'done'> = useGift.getState()): Chapter | null {
  if (s.stage === 'intro' || s.stage === 'frei' || s.stage === 'suche') return null
  return chapters.find((c) => !s.done.includes(c.id)) ?? null
}

/** Viertel, in dem noch Erinnerungen zu finden sind */
export function searchChapter(s: Pick<GiftState, 'done' | 'hearts'> = useGift.getState()): Chapter | null {
  return chapters.find((c) => s.done.includes(c.id) && memoriesOf(c).some((m) => !s.hearts.includes(memKey(m.id)))) ?? null
}
export const foundIn = (c: Chapter, hearts: string[]) => memoriesOf(c).filter((m) => hearts.includes(memKey(m.id))).length

export const isUnlocked = (id: string) => useGift.getState().done.includes(id)

/** Irgendein Fenster offen? Dann ruht die Steuerung. */
export function busy(s = useGift.getState()) {
  return s.phase !== 'play' || !!s.dialog || !!s.letter || s.love !== null || s.starOpen || s.bastelOpen || !!s.familyOpen || !!s.photos || !!s.reward || !!s.game || !!s.unlock || !!s.card || !!s.profile || s.duoOpen || !!s.duo || s.journeyOpen || s.plansOpen || s.tradeOpen || s.mapOpen || s.missionOpen || s.settingsOpen || s.bagOpen || s.fade
}

const POINTS_PER_CHAPTER = 3
/** Anteil aller Punkte, ab dem ein Level beginnt: die Geschichte allein führt bis kurz vor das letzte */
const LEVEL_AT = [0, 0.04, 0.09, 0.15, 0.22, 0.3, 0.38, 0.47, 0.56, 0.66, 0.77, 0.9]

/** alle Sterne, die es fest zu holen gibt (Tageswünsche kommen obendrauf) */
const maxPoints = () =>
  chapters.length * POINTS_PER_CHAPTER + heartSpots.length + STAMPS.length + allMemories.length + spiel.personen.filter((p) => p.wunsch).length + spiel.personen.filter((p) => p.aufgabe).length + spiel.kasse.plaene.length + spiel.liebespost.briefe.length + ARON_GAME_KINDS.length

export function levelInfo(done: number, hearts: number) {
  const max = maxPoints()
  const points = done * POINTS_PER_CHAPTER + hearts
  const steps = LEVEL_AT.map((f) => Math.round(f * max))
  let level = 0
  for (let i = 0; i < steps.length; i++) if (points >= steps[i]) level = i
  const from = steps[level]
  const to = level < steps.length - 1 ? steps[level + 1] : max
  const last = level >= steps.length - 1
  return {
    level,
    points,
    max,
    progress: to > from ? Math.min(1, (points - from) / (to - from)) : 1,
    toNext: last ? 0 : Math.max(0, to - points),
    /** Sterne in diesem Level: so viele hat er schon, so viele braucht es bis zum nächsten */
    have: last ? 0 : points - from,
    span: last ? 0 : to - from,
  }
}

/** ab so vielen Sternen beginnt jedes Level */
export function levelSteps() {
  const max = maxPoints()
  return LEVEL_AT.map((f) => Math.round(f * max))
}

/** Was die beiden zusammen tun können, und ab welchem Level */
export const DUO = [
  { id: 'reden', name: 'Reden', level: 0 },
  { id: 'kuss', name: 'High five', level: 0 },
  { id: 'hand', name: 'Wettrennen', level: 0 },
  { id: 'schenken', name: 'Etwas schenken', level: 0 },
  { id: 'kopfstand', name: 'Kopfstand', level: 0 },
  { id: 'umarmen', name: 'Kitzelattacke', level: 1 },
  { id: 'sitzen', name: 'Hinsetzen', level: 1 },
  { id: 'tanzen', name: 'Tanzen', level: 2 },
  { id: 'selfie', name: 'Selfie', level: 3 },
] as const
export type DuoId = (typeof DUO)[number]['id']
/** Aktionen, die genau mit diesem Level dazukommen */
export const duoAt = (level: number) => DUO.filter((d) => d.level === level).map((d) => d.name)
