import { chime, pop, sparkle } from '../audio/sound'
import { G } from './config'
import { bump, showCard, startAct, toast } from './inventory'
import { earn } from './plans'
import { runtime } from './runtime'
import { paper } from './sounds'
import { spiel } from './story'
import { busy, duoAt, levelInfo, useGift } from './store'
import { GARDEN, TAU, inlandD, islandColliders, landSd, polar, sites, type Vec } from './world'

const HOUR = 3600 * 1000
/** Briefe kommen nicht jeden Tag: mal nach einem halben Tag, mal erst nach fast zwei */
const mailGap = () => (10 + Math.random() * 32) * HOUR
/** Truhen sind seltener */
const chestGap = () => (16 + Math.random() * 36) * HOUR

export const MAILBOX: Vec = { x: 3.3, z: 6.4 }

// ---------------------------------------------------------------- Plätze für die Truhe

/** ruhige Stellen auf der Wiese rund um die Insel, weit weg von Häusern, Wegen und Wasser */
export const CHEST_SPOTS: Vec[] = (() => {
  const out: Vec[] = []
  for (let i = 0; i < 48 && out.length < 12; i++) {
    const phi = ((i * 0.618034) % 1) * TAU
    for (const r of [G.radius - 7, G.radius - 10, G.radius - 13]) {
      const p = polar(phi, r)
      const sd = landSd(p.x, p.z)
      if (sd > -3.5 || sd < -15) continue
      if (inlandD(p.x, p.z) < 4) continue
      if (islandColliders.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r + 1.6)) continue
      if (sites.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < s.radius + 5 || Math.hypot(s.wait.x - p.x, s.wait.z - p.z) < 4)) continue
      if (Math.hypot(p.x - GARDEN.x, p.z - GARDEN.z) < 6 || Math.hypot(p.x, p.z - 6) < 9) continue
      if (out.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 9)) continue
      out.push(p)
      break
    }
  }
  return out
})()

const chestBlock = { x: 0, z: 0, r: 0.6 }
function syncChestCollider() {
  const sp = CHEST_SPOTS[useGift.getState().chest.spot]
  const i = islandColliders.indexOf(chestBlock)
  if (sp) {
    chestBlock.x = sp.x
    chestBlock.z = sp.z
    if (i < 0) islandColliders.push(chestBlock)
  } else if (i >= 0) islandColliders.splice(i, 1)
}
syncChestCollider()
useGift.subscribe((s, prev) => {
  if (s.chest.spot !== prev.chest.spot) syncChestCollider()
})

// ---------------------------------------------------------------- kommt etwas Neues?

/**
 * Alle paar Sekunden: Liegt ein neuer Brief im Kasten, steht irgendwo eine neue Truhe?
 * Beides beginnt erst nach der ersten Station, damit der Anfang ruhig bleibt.
 */
export function syncPost() {
  const s = useGift.getState()
  if (s.stage === 'intro' || !s.done.length || s.phase !== 'play') return
  const now = Date.now()
  const { mail, chest } = s
  const letters = spiel.liebespost.briefe
  if (mail.wait < 0 && mail.read.length < letters.length) {
    // der allererste Brief kommt gleich
    if (now >= mail.next) {
      const open = letters.map((_, i) => i).filter((i) => !mail.read.includes(i))
      // die ersten der Reihe nach, damit der Einstieg stimmt; später bunt gemischt
      const wait = mail.read.length < 2 ? open[0] : open[Math.floor(Math.random() * open.length)]
      useGift.setState({ mail: { ...mail, wait } })
      if (!busy()) {
        chime([784, 987.8, 1174.7], 0.1, 0.08)
        toast(spiel.liebespost.da, 'brief')
      }
    }
  }
  if (chest.spot < 0 && CHEST_SPOTS.length) {
    // die erste Truhe lässt sich etwas Zeit
    if (!chest.next) useGift.setState({ chest: { ...chest, next: now + 20 * 60 * 1000 } })
    else if (now >= chest.next) {
      const far = CHEST_SPOTS.map((_, i) => i).filter((i) => Math.hypot(CHEST_SPOTS[i].x - runtime.player.x, CHEST_SPOTS[i].z - runtime.player.z) > 14)
      const list = far.length ? far : CHEST_SPOTS.map((_, i) => i)
      useGift.setState({ chest: { ...chest, spot: list[Math.floor(Math.random() * list.length)], told: false } })
    }
  } else if (chest.spot >= 0 && !chest.told && !busy() && s.scene === 'island') {
    useGift.setState({ chest: { ...chest, told: true } })
    toast(spiel.truhen.hinweis, 'schatz')
  }
}

// ---------------------------------------------------------------- Briefkasten

/** Am Briefkasten: Liegt ein Brief drin, schlägt er ihn auf */
export function openMailbox(say: (text: string) => void) {
  const s = useGift.getState()
  if (s.mail.wait < 0) {
    const n = s.counts['z:postleer'] ?? 0
    useGift.setState({ counts: { ...s.counts, 'z:postleer': n + 1 } })
    return say(spiel.liebespost.leer[n % spiel.liebespost.leer.length])
  }
  startAct('pfluecken', 700, MAILBOX)
  paper()
  window.setTimeout(() => useGift.setState({ love: useGift.getState().mail.wait }), 450)
}

/** Brief gelesen: Er kommt in die Sammlung, ein Herz gibt es obendrauf, und der nächste lässt auf sich warten */
export function closeLove() {
  const s = useGift.getState()
  const idx = s.love
  pop(1.1)
  if (idx === null) return
  if (s.mail.wait !== idx) return useGift.setState({ love: null })
  const before = levelInfo(s.done.length, s.hearts.length).level
  const id = 'lb:' + idx
  const hearts = s.hearts.includes(id) ? s.hearts : [...s.hearts, id]
  const after = levelInfo(s.done.length, hearts.length).level
  useGift.setState({ love: null, hearts, heartBump: s.heartBump + 1, mail: { read: [...s.mail.read, idx], wait: -1, next: Date.now() + mailGap() } })
  chime([880, 1174.7, 1568], 0.07, 0.1)
  toast(spiel.liebespost.herz, 'herz')
  bump('liebesbrief')
  if (after > before) window.setTimeout(() => !busy() && useGift.setState({ reward: { levelUp: spiel.levels[after], text: 'Brief von ' + spiel.anna.name, neu: duoAt(after) } }), 1200)
}

// ---------------------------------------------------------------- Truhe

/** Die Truhe aufmachen: ein Gutschein, den er noch nicht hat (sonst mehr Taler), dazu ein paar Taler */
export function openGiftChest() {
  const s = useGift.getState()
  const at = CHEST_SPOTS[s.chest.spot]
  if (!at) return
  const T = spiel.truhen
  startAct('pfluecken', 900, at)
  sparkle()
  window.setTimeout(() => {
    const st = useGift.getState()
    const left = T.gutscheine.filter((g) => !st.chest.got.includes(g.id))
    const g = left.length ? left[Math.floor(Math.random() * left.length)] : null
    chime([523.3, 659.3, 784, 1046.5, 1318.5], 0.11, 0.12, 'triangle')
    runtime.fx.push({ kind: 'funkeln', x: at.x, y: 0.9, z: at.z, n: 18 })
    startAct('freude', 1400)
    useGift.setState({ chest: { spot: -1, next: Date.now() + chestGap(), got: g ? [...st.chest.got, g.id] : st.chest.got, told: false } })
    const taler = g ? T.taler : T.talerLeer
    const done = () => {
      earn(taler)
      bump('truhe')
    }
    const K = spiel.kasse.gutschein
    window.setTimeout(() => {
      if (g) showCard({ icon: 'gutschein', kicker: K.kicker, title: g.titel, text: `${K.text} ${K.von}`, onEnd: done })
      else showCard({ icon: 'taler', kicker: T.kicker, title: T.talerTitel, text: T.talerText, onEnd: done })
    }, 900)
  }, 800)
}
