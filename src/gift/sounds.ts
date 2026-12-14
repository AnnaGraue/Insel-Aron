import { audioOut } from '../audio/sound'

/** Zusätzliche Klänge für die Insel – alle live erzeugt, keine fremden Aufnahmen. */

let noise: AudioBuffer | null = null
function noiseBuf(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noise
}

/** gefiltertes Rauschen mit Hüllkurve */
function hiss(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass', sweep = 1, delay = 0) {
  const a = audioOut()
  if (!a) return
  const { ctx, out } = a
  const t = ctx.currentTime + delay
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf(ctx)
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(freq, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur)
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(out)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

function tone(freq: number, to: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
  const a = audioOut()
  if (!a) return
  const { ctx, out } = a
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + dur + 0.05)
}

/** Schwimmer fällt ins Wasser / Fisch stupst ihn an */
export function plop(soft = false) {
  tone(soft ? 520 : 420, soft ? 300 : 170, soft ? 0.08 : 0.13, soft ? 0.07 : 0.14)
  if (!soft) hiss(1800, 1.2, 0.12, 0.05, 'bandpass', 0.5)
}

/** Fisch beißt an (klein) oder wird herausgezogen (groß) */
export function splash(big: boolean) {
  hiss(big ? 1400 : 2200, 0.8, big ? 0.45 : 0.22, big ? 0.2 : 0.13, 'bandpass', 0.35)
  tone(big ? 300 : 620, big ? 110 : 240, big ? 0.2 : 0.1, 0.12)
}

/** Rolle surrt */
export function reel() {
  for (let i = 0; i < 6; i++) tone(900 + i * 60, 700 + i * 60, 0.03, 0.035, 'square', i * 0.04)
}

/** Blätter rascheln */
export function rustle() {
  for (let i = 0; i < 4; i++) hiss(3200 + Math.random() * 1500, 0.7, 0.11, 0.07, 'highpass', 1, i * 0.11)
}

/** Wasser aus der Gießkanne */
export function pour() {
  hiss(2600, 0.6, 1.0, 0.06, 'bandpass', 0.8, 0.15)
  for (let i = 0; i < 5; i++) tone(900 + Math.random() * 600, 500, 0.05, 0.02, 'sine', 0.2 + i * 0.16)
}

/** Schaufel in die Erde / Apfel fällt */
export function thud(pitch = 1) {
  tone(150 * pitch, 60 * pitch, 0.12, 0.2)
  hiss(500, 1, 0.08, 0.06, 'lowpass', 0.5)
}

/** Papier raschelt: ein Brief wird übergeben oder aufgefaltet */
export function paper() {
  hiss(2400, 0.9, 0.16, 0.07, 'bandpass', 1.6)
  hiss(3600, 0.7, 0.12, 0.05, 'highpass', 1, 0.14)
}

// ---------------------------------------------------------------- Erfolgsklänge

const N = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** ein weicher Glockenton mit Obertönen (wie eine Spieluhr) */
function bell(midi: number, delay: number, vol: number, dur = 0.7, type: OscillatorType = 'sine') {
  const f = N(midi)
  tone(f, f, dur, vol, type, delay)
  tone(f * 2, f * 2, dur * 0.5, vol * 0.3, 'sine', delay)
  tone(f * 3, f * 3, dur * 0.25, vol * 0.12, 'sine', delay)
}

/** Erinnerung gefunden: jedes Mal eine andere kleine Tonfolge */
const FOUND: number[][] = [
  [72, 76, 79, 84],
  [67, 72, 76, 79, 76, 84],
  [76, 79, 84, 88],
  [72, 74, 76, 79, 84],
  [69, 72, 77, 81, 84],
  [79, 76, 79, 84, 88],
]
let foundAt = 0
export function jingleFound() {
  const m = FOUND[foundAt++ % FOUND.length]
  m.forEach((n, i) => bell(n, i * 0.1, 0.1, i === m.length - 1 ? 0.9 : 0.4))
  tone(N(m[0] - 24), N(m[0] - 24), 0.6, 0.09, 'sine')
}

/** Station geschafft: eine kleine Fanfare mit Bass, Akkord und Glitzern am Ende */
export function fanfare() {
  const tune: [number, number, number][] = [
    [72, 0, 0.22],
    [72, 0.16, 0.22],
    [72, 0.32, 0.22],
    [76, 0.48, 0.3],
    [74, 0.74, 0.22],
    [76, 0.9, 0.22],
    [79, 1.06, 0.3],
    [84, 1.36, 1.3],
  ]
  for (const [n, at, d] of tune) bell(n, at, 0.11, d, 'triangle')
  // Bass und Akkorde darunter
  for (const [n, at] of [
    [48, 0],
    [53, 0.48],
    [55, 0.9],
    [48, 1.36],
  ] as [number, number][])
    tone(N(n), N(n), 0.5, 0.13, 'sine', at)
  for (const n of [60, 64, 67, 72]) tone(N(n), N(n), 1.5, 0.035, 'sine', 1.36)
  // Glitzern
  for (let i = 0; i < 7; i++) bell(88 + [0, 3, 7, 12, 7, 15, 19][i], 1.5 + i * 0.07, 0.035, 0.35)
  hiss(7000, 0.6, 0.5, 0.03, 'highpass', 1, 1.36)
}

/** neues Level: es geht nach oben, zweistimmig */
export function levelUp() {
  const up = [60, 64, 67, 72, 76, 79, 84]
  up.forEach((n, i) => {
    bell(n, i * 0.085, 0.09, i === up.length - 1 ? 1.2 : 0.35)
    if (i > 1) bell(n - 5, i * 0.085, 0.05, 0.3)
  })
  for (const n of [48, 55, 60]) tone(N(n), N(n), 1.3, 0.07, 'sine', 0.55)
  for (let i = 0; i < 5; i++) bell(91 + i * 2, 0.75 + i * 0.06, 0.03, 0.3)
}

/** ein Ort wacht auf: von unten nach oben, wie ein Vorhang */
export function awaken() {
  ;[55, 60, 64, 67, 72, 76].forEach((n, i) => bell(n, i * 0.13, 0.085, 0.8))
  hiss(900, 0.7, 1.1, 0.05, 'bandpass', 5)
}

/** Stempel bekommen: zwei helle, kurze Töne über einem dumpfen „Klack“ */
export function stampJingle() {
  tone(180, 70, 0.13, 0.2)
  bell(79, 0.07, 0.07, 0.3)
  bell(86, 0.17, 0.07, 0.5)
}

/** kleines Dankeschön (Geschenk, Wunsch erfüllt) */
export function thanks() {
  ;[67, 71, 74, 79].forEach((n, i) => bell(n, i * 0.09, 0.08, i === 3 ? 0.8 : 0.3))
}

/** Münzen klimpern */
export function coins(n = 3) {
  for (let i = 0; i < Math.min(6, n); i++) {
    const f = 2100 + Math.random() * 900
    tone(f, f * 0.98, 0.09, 0.05, 'triangle', i * 0.06)
    tone(f * 1.5, f * 1.5, 0.05, 0.02, 'sine', i * 0.06)
  }
}

/** Schnurren: tiefes, flatterndes Brummen */
export function purr() {
  for (let i = 0; i < 22; i++) tone(52 + (i % 2) * 6, 48, 0.05, 0.06, 'sawtooth', i * 0.055)
}

/** Quietscheente: kurzes Quieken rauf und wieder runter */
export function squeak() {
  tone(880, 1900, 0.09, 0.07, 'square')
  tone(1900, 1100, 0.12, 0.05, 'square', 0.09)
}
