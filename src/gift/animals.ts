import { bump, startAct, toast } from './inventory'
import { CHEST_SPOTS } from './post'
import { runtime } from './runtime'
import { purr } from './sounds'
import { spiel } from './story'
import { useGift } from './store'
import { POND, islandColliders, type Vec } from './world'

/** Die Katze sitzt vor dem Haus neben der Tür */
export const CAT: Vec = { x: -1.75, z: 4.2 }
islandColliders.push({ x: CAT.x, z: CAT.z, r: 0.28 })

/** Die Hasen wohnen auf einer ruhigen Wiese am Rand der Insel */
export const RABBITS: Vec = CHEST_SPOTS[5] ?? CHEST_SPOTS[0] ?? { x: -18, z: 28 }
export const DUCKS: Vec = POND

/** Katze streicheln: Sie schnurrt, Herzchen steigen auf */
export function petCat() {
  startAct('pfluecken', 1300, CAT)
  purr()
  for (let i = 0; i < 3; i++) window.setTimeout(() => runtime.fx.push({ kind: 'funkeln', x: CAT.x, y: 0.8, z: CAT.z, n: 3, color: 0xff6f8f }), 250 + i * 380)
  runtime.shake.katze = runtime.time
  window.setTimeout(() => {
    const s = useGift.getState()
    const n = s.counts.katze ?? 0
    const lines = spiel.tiere.katze
    toast(lines[n % lines.length], 'herz')
    bump('katze')
  }, 900)
}
