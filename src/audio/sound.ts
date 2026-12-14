/**
 * Alle Klänge werden live mit Web Audio erzeugt – keine fremden Samples.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuf: AudioBuffer | null = null

/** Wer den Ton an- oder ausschaltet, entscheidet die jeweilige App (Einstellungen). */
let enabled: () => boolean = () => true
export function setSoundGate(fn: () => boolean) {
  enabled = fn
}

/** Für weitere Klänge (z. B. Musik): Kontext und Ausgang, sobald der Ton läuft. */
export function audioOut(): { ctx: AudioContext; out: GainNode } | null {
  const c = ready()
  return c && master ? { ctx: c, out: master } : null
}

/** Muss aus einer Nutzer-Geste heraus aufgerufen werden (iOS). */
export function unlockAudio() {
  try {
    // iPhone: Ton auch dann abspielen, wenn der Stummschalter an der Seite an ist.
    // Ob Ton läuft, entscheidet der Schalter in den Einstellungen des Spiels.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
    if (session && session.type !== 'playback') session.type = 'playback'
  } catch {
    // ältere Geräte kennen das nicht
  }
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.8
      master.connect(ctx.destination)
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
      const d = noiseBuf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      // ein stummer Ton in der ersten Berührung weckt die Tonausgabe auf älteren iPhones
      const wake = ctx.createBufferSource()
      wake.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
      wake.connect(ctx.destination)
      wake.start(0)
    }
    // „suspended“ nach dem Start, „interrupted“ nach Anruf, Sperrbildschirm oder App-Wechsel
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined)
  } catch {
    ctx = null
  }
}

let awake = false
/**
 * Hält den Ton am Leben: Das iPhone hält ihn an, sobald man die App wechselt, den Bildschirm
 * sperrt oder ein Anruf kommt. Jede Berührung danach schaltet ihn wieder ein.
 */
export function keepAudioAwake() {
  if (awake || typeof window === 'undefined') return
  awake = true
  const wake = () => unlockAudio()
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume().catch(() => undefined)
  })
}

function ready(): AudioContext | null {
  if (!ctx || !master || !enabled()) return null
  if (ctx.state !== 'running') return null
  return ctx
}

function env(g: GainNode, t: number, peak: number, attack: number, decay: number) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
}

const VOWELS = 'aeiouäöüy'

/** kurze, gepitchte Silbe pro Buchstabe – die „Stimme“ der Sprechblase */
export function blip(ch: string, pitch = 1) {
  const c = ready()
  if (!c || !master) return
  const t = c.currentTime
  const lower = ch.toLowerCase()
  const code = lower.charCodeAt(0)
  const vowel = VOWELS.includes(lower)
  const freq = 430 * pitch * (1 + ((code % 9) - 4) * 0.035) * (vowel ? 1.22 : 1)
  const osc = c.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(freq * 1.08, t)
  osc.frequency.exponentialRampToValueAtTime(freq, t + 0.05)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = vowel ? 1400 : 1000
  bp.Q.value = 1.2
  const g = c.createGain()
  env(g, t, 0.22, 0.006, 0.065)
  osc.connect(bp).connect(g).connect(master)
  osc.start(t)
  osc.stop(t + 0.09)
}

/** dumpfes „Klatsch“ des Stempels */
export function stampThud() {
  const c = ready()
  if (!c || !master || !noiseBuf) return
  const t = c.currentTime
  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(170, t)
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.18)
  const g = c.createGain()
  env(g, t, 0.55, 0.004, 0.22)
  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + 0.3)
  const n = c.createBufferSource()
  n.buffer = noiseBuf
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 900
  const ng = c.createGain()
  env(ng, t, 0.35, 0.002, 0.08)
  n.connect(lp).connect(ng).connect(master)
  n.start(t)
  n.stop(t + 0.12)
}

/** helles Glitzern, wenn man einer Station nahe kommt */
export function sparkle() {
  const c = ready()
  if (!c || !master) return
  ;[1318.5, 1760, 2093].forEach((f, i) => {
    const t = c.currentTime + i * 0.07
    const o = c.createOscillator()
    o.type = 'sine'
    o.frequency.value = f
    const g = c.createGain()
    env(g, t, 0.07, 0.005, 0.35)
    o.connect(g).connect(master!)
    o.start(t)
    o.stop(t + 0.4)
  })
}

/** kleines „Plopp“ für Knöpfe und Antippen */
export function pop(pitch = 1) {
  const c = ready()
  if (!c || !master) return
  const t = c.currentTime
  const o = c.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(380 * pitch, t)
  o.frequency.exponentialRampToValueAtTime(760 * pitch, t + 0.07)
  const g = c.createGain()
  env(g, t, 0.16, 0.004, 0.09)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.12)
}

/** leiser, dumpfer Ton: etwas in der Nähe lässt sich antippen */
export function soft() {
  const c = ready()
  if (!c || !master) return
  const t = c.currentTime
  const o = c.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(196, t)
  o.frequency.exponentialRampToValueAtTime(131, t + 0.11)
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 420
  const g = c.createGain()
  env(g, t, 0.11, 0.012, 0.13)
  o.connect(lp).connect(g).connect(master)
  o.start(t)
  o.stop(t + 0.2)
}

/** weicher Schritt auf Schnee oder Gras */
export function step(snow: boolean) {
  const c = ready()
  if (!c || !master || !noiseBuf) return
  const t = c.currentTime
  const n = c.createBufferSource()
  n.buffer = noiseBuf
  n.playbackRate.value = 0.7 + Math.random() * 0.3
  const f = c.createBiquadFilter()
  f.type = snow ? 'highpass' : 'lowpass'
  f.frequency.value = snow ? 2200 : 700
  const g = c.createGain()
  env(g, t, snow ? 0.045 : 0.05, 0.004, snow ? 0.09 : 0.06)
  n.connect(f).connect(g).connect(master)
  n.start(t, Math.random() * 0.3)
  n.stop(t + 0.12)
}

/** kurze Tonfolge (Herz, Level, Post) */
export function chime(notes: number[], gap = 0.09, vol = 0.1, type: OscillatorType = 'sine') {
  const c = ready()
  if (!c || !master) return
  notes.forEach((f, i) => {
    const t = c.currentTime + i * gap
    const o = c.createOscillator()
    o.type = type
    o.frequency.value = f
    const g = c.createGain()
    env(g, t, vol, 0.008, 0.42)
    o.connect(g).connect(master!)
    o.start(t)
    o.stop(t + 0.5)
  })
}

/** Kamera-Klick für Fotos */
export function shutter() {
  const c = ready()
  if (!c || !master || !noiseBuf) return
  ;[0, 0.07].forEach((d, i) => {
    const t = c.currentTime + d
    const n = c.createBufferSource()
    n.buffer = noiseBuf
    const f = c.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = i ? 2600 : 1700
    const g = c.createGain()
    env(g, t, 0.16, 0.002, 0.035)
    n.connect(f).connect(g).connect(master!)
    n.start(t, Math.random() * 0.2)
    n.stop(t + 0.06)
  })
}
