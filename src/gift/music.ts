import { audioOut } from '../audio/sound'

/**
 * Die Inselmusik: eigene kleine Stücke in C-Dur, komplett im Gerät erzeugt
 * (Web Audio, keine Aufnahmen, keine fremden Stücke).
 * Vier Teile wechseln sich ab (Hauptthema, zweites Thema, ruhiges Zwischenspiel, beschwingter Teil).
 * Tageszeit, Ort und Situation färben den Klang: am See zupft eine Gitarre, in München klopft ein
 * weicher Tanzrhythmus, in Zürich läuten Glöckchen, nachts spielt nur noch die Spieluhr.
 */

export interface MusicMood {
  /** Musik an? */
  on: boolean
  /** im Haus: ruhiger, ohne Shaker */
  indoor: boolean
  /** beim Schwimmen: gedämpft, wie unter Wasser */
  swim: boolean
  /** Tageszeit: bestimmt Tempo und welche Teile gespielt werden */
  time?: 'morgen' | 'tag' | 'abend' | 'nacht'
  /** Viertel, in dem er gerade ist (Kennung des Kapitels) */
  place?: string | null
  /** Gespräch oder Filmszene: die Melodie tritt zurück */
  calm?: boolean
  /** Hand in Hand: eine zweite Stimme spielt mit */
  duo?: boolean
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

interface Chord {
  bass: number
  tones: [number, number, number]
}
const C: Chord = { bass: 36, tones: [60, 64, 67] }
const Am: Chord = { bass: 33, tones: [57, 60, 64] }
const F: Chord = { bass: 41, tones: [53, 57, 60] }
const Gd: Chord = { bass: 43, tones: [55, 59, 62] }
const Em: Chord = { bass: 40, tones: [52, 55, 59] }
const Dm: Chord = { bass: 38, tones: [53, 57, 62] }

/** ein Takt: Akkord und acht Achtel Melodie (0 = Pause) */
type Bar = [Chord, number[]]

/** Hauptthema */
const A: Bar[] = [
  [C, [76, 0, 79, 0, 76, 74, 72, 0]],
  [Am, [69, 0, 72, 0, 76, 0, 74, 0]],
  [F, [72, 0, 69, 0, 72, 74, 77, 0]],
  [Gd, [74, 0, 0, 0, 71, 0, 74, 0]],
  [C, [76, 0, 79, 0, 84, 0, 79, 0]],
  [Em, [71, 0, 76, 0, 79, 0, 76, 0]],
  [F, [81, 0, 79, 77, 76, 0, 72, 0]],
  [Gd, [74, 0, 0, 0, 0, 0, 0, 0]],
  [F, [69, 72, 77, 0, 76, 0, 72, 0]],
  [Gd, [71, 74, 79, 0, 77, 0, 74, 0]],
  [Em, [79, 0, 76, 0, 71, 0, 76, 0]],
  [Am, [72, 0, 0, 0, 69, 0, 0, 0]],
  [F, [69, 72, 77, 0, 81, 0, 77, 0]],
  [Gd, [79, 0, 74, 0, 71, 0, 74, 0]],
  [C, [72, 0, 76, 0, 79, 0, 76, 0]],
  [C, [72, 0, 0, 0, 0, 0, 0, 0]],
]
/** zweites Thema: beginnt auf der Subdominante, wärmer */
const B: Bar[] = [
  [F, [77, 0, 76, 0, 72, 0, 69, 0]],
  [C, [67, 0, 72, 0, 76, 0, 72, 0]],
  [Dm, [74, 0, 77, 0, 81, 0, 77, 0]],
  [Gd, [79, 0, 0, 0, 74, 0, 71, 0]],
  [F, [77, 0, 81, 0, 84, 0, 81, 0]],
  [Em, [79, 0, 76, 0, 71, 0, 76, 0]],
  [Dm, [74, 0, 72, 0, 69, 0, 65, 0]],
  [Gd, [67, 0, 0, 0, 0, 0, 0, 0]],
  [Am, [69, 0, 72, 0, 76, 0, 81, 0]],
  [F, [77, 0, 76, 0, 72, 0, 69, 0]],
  [C, [72, 0, 76, 0, 79, 0, 84, 0]],
  [Gd, [83, 0, 79, 0, 74, 0, 0, 0]],
  [Am, [72, 0, 76, 0, 81, 0, 76, 0]],
  [F, [77, 0, 72, 0, 69, 0, 72, 0]],
  [Gd, [74, 0, 71, 0, 74, 0, 79, 0]],
  [C, [72, 0, 0, 0, 0, 0, 0, 0]],
]
/** ruhiges Zwischenspiel: fast nur Fläche, einzelne Töne */
const R: Bar[] = [
  [Am, [0, 0, 0, 0, 76, 0, 0, 0]],
  [F, [0, 0, 72, 0, 0, 0, 0, 0]],
  [C, [0, 0, 0, 0, 79, 0, 0, 0]],
  [Gd, [0, 0, 74, 0, 0, 0, 0, 0]],
  [Am, [81, 0, 0, 0, 0, 0, 76, 0]],
  [F, [0, 0, 0, 0, 72, 0, 0, 0]],
  [Gd, [74, 0, 0, 0, 0, 0, 71, 0]],
  [C, [72, 0, 0, 0, 0, 0, 0, 0]],
]
/** beschwingt: kleine Tonwiederholungen, wie ein Hüpfer */
const D: Bar[] = [
  [C, [76, 76, 0, 79, 0, 76, 72, 0]],
  [F, [77, 77, 0, 81, 0, 77, 72, 0]],
  [Gd, [79, 79, 0, 83, 0, 79, 74, 0]],
  [C, [84, 0, 79, 0, 76, 0, 72, 0]],
  [Am, [76, 76, 0, 72, 0, 69, 72, 0]],
  [F, [77, 0, 72, 0, 69, 0, 72, 0]],
  [Gd, [74, 74, 0, 79, 0, 74, 71, 0]],
  [C, [72, 0, 0, 0, 0, 0, 0, 0]],
]

/** Reihenfolge der Teile je Tageszeit */
const ORDER: Record<string, Bar[][]> = {
  morgen: [R, A, B, D],
  tag: [A, D, B, A, R],
  abend: [B, R, A, R],
  nacht: [R, A, R, B],
}
const BPM: Record<string, number> = { morgen: 86, tag: 84, abend: 78, nacht: 70 }
const ARP = [0, 1, 2, 1, 0, 2, 1, 2]
const C_MAJOR = [0, 2, 4, 5, 7, 9, 11]

let bus: GainNode | null = null
let tone: BiquadFilterNode | null = null
let noise: AudioBuffer | null = null
let nextTime = 0
let timer = 0
let playing = false
/** wo das Stück gerade ist */
let part = 0
let bar = 0
let step = 0
let round = 0
let slot = 0

function setup(ctx: AudioContext, out: GainNode) {
  bus = ctx.createGain()
  bus.gain.value = 0
  tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 9000
  bus.connect(tone).connect(out)
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}

/** ein Ton mit weichem Einsatz und Ausklang */
function note(ctx: AudioContext, type: OscillatorType, freq: number, at: number, attack: number, decay: number, vol: number, slide = 1) {
  if (!bus || vol <= 0) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq * slide, at)
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq, at + 0.05)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  o.connect(g).connect(bus)
  o.start(at)
  o.stop(at + attack + decay + 0.05)
}

/** kurzes Rauschen: Shaker, Besen, Schellen */
function tick(ctx: AudioContext, at: number, freq: number, vol: number, dur = 0.07, type: BiquadFilterType = 'highpass') {
  if (!noise || !bus) return
  const n = ctx.createBufferSource()
  n.buffer = noise
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = ctx.createGain()
  g.gain.setValueAtTime(vol, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  n.connect(f).connect(g).connect(bus)
  n.start(at)
  n.stop(at + dur + 0.03)
}

/** die Melodie, je nach Ort mit anderem Instrument */
function lead(ctx: AudioContext, midi: number, at: number, vol: number, place: string, eighth: number) {
  const f = hz(midi)
  if (place === 'kollersee') {
    // gezupfte Gitarre: weicher Anschlag, etwas tiefer, klingt kurz nach
    note(ctx, 'triangle', f / 2, at, 0.004, 0.75, vol * 1.25)
    note(ctx, 'sine', f, at, 0.004, 0.4, vol * 0.5)
    note(ctx, 'sine', f * 1.5, at, 0.003, 0.14, vol * 0.12)
  } else if (place === 'garten') {
    // Daumenklavier: kleiner Schleifer von unten und ein leises Echo
    note(ctx, 'sine', f, at, 0.004, 0.6, vol * 1.05, 0.94)
    note(ctx, 'sine', f * 4, at, 0.002, 0.07, vol * 0.1)
    note(ctx, 'sine', f, at + eighth * 3, 0.004, 0.4, vol * 0.28)
  } else if (place === 'zuerich') {
    // Glockenspiel: eine Oktave höher, hell, mit langem Ausklang
    note(ctx, 'sine', f * 2, at, 0.003, 1.3, vol * 0.75)
    note(ctx, 'sine', f * 5.4, at, 0.002, 0.3, vol * 0.1)
    note(ctx, 'sine', f, at, 0.006, 0.5, vol * 0.35)
  } else if (place === 'muenchen') {
    // weicher Synthesizer zum Tanzen
    note(ctx, 'triangle', f, at, 0.012, 0.5, vol * 0.95)
    note(ctx, 'sine', f * 2, at, 0.01, 0.25, vol * 0.25)
  } else if (place === 'mannheim') {
    // warmes E-Piano
    note(ctx, 'sine', f, at, 0.006, 0.9, vol * 0.95)
    note(ctx, 'triangle', f, at, 0.004, 0.2, vol * 0.4)
    note(ctx, 'sine', f * 3, at, 0.003, 0.1, vol * 0.08)
  } else {
    // Spieluhr
    note(ctx, 'sine', f, at, 0.006, 1.1, vol)
    note(ctx, 'sine', f * 2, at, 0.004, 0.45, vol * 0.28)
    note(ctx, 'sine', f * 3, at, 0.003, 0.18, vol * 0.1)
  }
}

/** eine Sexte tiefer, passend zur Tonart */
function sixthBelow(midi: number) {
  const n = midi - 9
  return C_MAJOR.includes(((n % 12) + 12) % 12) ? n : midi - 8
}

function schedule(ctx: AudioContext, at: number, mood: MusicMood, eighth: number) {
  const time = mood.time ?? 'tag'
  const order = ORDER[time] ?? ORDER.tag
  const bars = order[part % order.length]
  const [chord, melody] = bars[bar % bars.length]
  const place = mood.indoor ? '' : (mood.place ?? '')
  const night = time === 'nacht'
  const calm = !!mood.calm
  const resting = bars === R

  // weiche Fläche: einmal pro Takt (abends und nachts länger und etwas lauter)
  if (step === 0) for (const t of chord.tones) note(ctx, 'sine', hz(t), at, 0.5, eighth * (night ? 10 : 8.5), night || resting ? 0.034 : 0.028)
  // Bass auf eins und drei; in Mannheim läuft er in Vierteln
  const walk = place === 'mannheim' && !calm
  if (step === 0 || step === 4) note(ctx, 'sine', hz(chord.bass + (step === 4 && bar % 2 ? 7 : 0)), at, 0.02, 0.7, night ? 0.09 : 0.13)
  else if (walk && step % 2 === 0) note(ctx, 'sine', hz(chord.bass + (step === 2 ? 4 : 9)), at, 0.02, 0.35, 0.08)
  // gezupfte Begleitung (nachts und im Zwischenspiel nur jede zweite)
  if ((!mood.indoor && !night && !resting) || step % 2 === 0) note(ctx, 'triangle', hz(chord.tones[ARP[step]] + 12), at, 0.008, 0.32, resting ? 0.02 : 0.03)
  // am See: zu Taktbeginn ein kleiner Gitarrenschlag
  if (place === 'kollersee' && step === 0 && !calm) chord.tones.forEach((t, i) => note(ctx, 'triangle', hz(t), at + i * 0.025, 0.004, 0.7, 0.035))

  // Melodie: jede dritte Runde ruht sie sich aus und spielt nur die Hauptnoten, eine Oktave tiefer
  const quiet = round % 3 === 2 || night
  const m = melody[step]
  if (m && (!quiet || step % 4 === 0)) {
    const mm = m - (quiet ? 12 : 0)
    const v = (0.07 + Math.random() * 0.015) * (calm ? 0.5 : 1)
    lead(ctx, mm, at, v, place, eighth)
    if (mood.duo && !calm) lead(ctx, sixthBelow(mm), at + 0.012, v * 0.55, place, eighth)
  }

  // Rhythmus: Shaker draußen; in München ein weicher Tanzschritt; in Zürich Schellen; am Markt ein Klatscher
  if (!mood.indoor && !night && !calm && !resting) {
    if (step === 2 || step === 6) tick(ctx, at, 6500, 0.02)
    if (place === 'muenchen') {
      if (step % 4 === 0) note(ctx, 'sine', 62, at, 0.004, 0.16, 0.16, 2.2)
      if (step % 2 === 1) tick(ctx, at, 8000, 0.012, 0.04)
    } else if (place === 'zuerich') {
      tick(ctx, at, 9000, step % 2 ? 0.006 : 0.012, 0.05)
    } else if (place === 'fruehstueck' && step === 6) {
      tick(ctx, at, 1400, 0.03, 0.06, 'bandpass')
    } else if (place === 'mannheim' && (step === 3 || step === 7)) {
      tick(ctx, at, 5000, 0.012, 0.05)
    }
  }

  slot++
  if (++step < 8) return
  step = 0
  if (++bar < bars.length) return
  bar = 0
  part++
  if (part % order.length === 0) round++
}

/** Startet den Taktgeber. Gespielt wird erst, wenn der Ton freigeschaltet und die Musik an ist. */
export function startMusic(mood: () => MusicMood) {
  if (timer || typeof window === 'undefined') return
  timer = window.setInterval(() => {
    const a = audioOut()
    const m = mood()
    if (!a) return
    const { ctx, out } = a
    if (!bus) setup(ctx, out)
    if (!bus || !tone) return
    const now = ctx.currentTime
    if (m.on !== playing) {
      playing = m.on
      bus.gain.setTargetAtTime(m.on ? 0.6 : 0, now, m.on ? 0.6 : 0.15)
      if (m.on) nextTime = 0
    }
    tone.frequency.setTargetAtTime(m.swim ? 650 : m.indoor ? 2600 : m.calm ? 5200 : 9000, now, 0.25)
    if (!m.on || ctx.state !== 'running') return
    // nach einer Pause (App gewechselt, Bildschirm gesperrt) sauber neu ansetzen
    if (nextTime < now) nextTime = now + 0.08
    // München tanzt etwas schneller
    const bpm = (BPM[m.time ?? 'tag'] ?? 84) + (m.place === 'muenchen' && !m.indoor ? 8 : 0)
    const eighth = 60 / bpm / 2
    while (nextTime < now + 0.35) {
      schedule(ctx, nextTime, m, eighth)
      nextTime += eighth
    }
  }, 90)
}

/** für Tests: läuft die Musik gerade, und wo ist sie? */
export const musicState = () => ({ playing, slot, part, bar })
