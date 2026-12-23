/**
 * Vorlesen mit der Stimme des Handys (Web Speech API). Aron liest noch nicht so gut,
 * deshalb liest jede Sprechblase vor – ohne Server, ohne Download, in Deutsch.
 * Jede Figur hat ihre eigene Tonlage.
 */
const TONE: Record<string, { pitch: number; rate: number }> = {
  anna: { pitch: 1.25, rate: 0.98 },
  aron: { pitch: 1.4, rate: 1.0 },
  mama: { pitch: 1.15, rate: 0.95 },
  papa: { pitch: 0.8, rate: 0.95 },
  erzaehler: { pitch: 1.0, rate: 0.92 },
  oma: { pitch: 1.05, rate: 0.88 },
  opa: { pitch: 0.75, rate: 0.86 },
}
const PREFERRED = ['anna', 'petra', 'helena', 'katja', 'vicki', 'marlene', 'google deutsch', 'hedda', 'martin']

let voices: SpeechSynthesisVoice[] = []
let chosen: SpeechSynthesisVoice | null = null

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

function loadVoices() {
  if (!canSpeak()) return
  voices = window.speechSynthesis.getVoices()
  const de = voices.filter((v) => v.lang.toLowerCase().startsWith('de'))
  const byName = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase()
    const i = PREFERRED.findIndex((p) => n.includes(p))
    return i < 0 ? 99 : i
  }
  chosen = de.sort((a, b) => byName(a) - byName(b) || Number(b.localService) - Number(a.localService))[0] ?? null
}
if (canSpeak()) {
  loadVoices()
  window.speechSynthesis.onvoiceschanged = loadVoices
}

/** Text für die Stimme glätten: Pausenpunkte statt „…“, keine Symbole */
function clean(text: string) {
  return text
    .replace(/…/g, ', ')
    .replace(/[★☆✓✔→←↑↓•·]/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

let current: SpeechSynthesisUtterance | null = null

/** liest einen Text vor; gibt zurück, ob gesprochen wird */
export function speak(text: string, wer = 'erzaehler'): boolean {
  if (!canSpeak()) return false
  const t = clean(text)
  if (!t) return false
  hush()
  if (!chosen && !voices.length) loadVoices()
  const u = new SpeechSynthesisUtterance(t)
  const tone = TONE[wer] ?? { pitch: 1.0, rate: 0.95 }
  u.lang = chosen?.lang ?? 'de-DE'
  if (chosen) u.voice = chosen
  u.pitch = tone.pitch
  u.rate = tone.rate
  u.volume = 1
  current = u
  u.onend = () => {
    if (current === u) current = null
  }
  try {
    // Safari auf iOS braucht nach einer Pause manchmal ein resume()
    window.speechSynthesis.resume()
    window.speechSynthesis.speak(u)
  } catch {
    return false
  }
  return true
}

/** Stimme sofort stoppen (Blase weggetippt, Dialog zu) */
export function hush() {
  if (!canSpeak()) return
  current = null
  try {
    window.speechSynthesis.cancel()
  } catch {
    /* egal */
  }
}

/** Stimme „aufwecken“: iOS erlaubt Sprechen erst nach einer Berührung */
export function warmVoice() {
  if (!canSpeak()) return
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    window.speechSynthesis.speak(u)
  } catch {
    /* egal */
  }
}
