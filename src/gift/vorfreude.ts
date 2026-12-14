import type { Look } from './story'
import { ISLETS, islandColliders, type Vec } from './world'

/**
 * Vorfreude-Orte: zwei kleine Inseln in der Ferne, die es schon zu sehen gibt.
 * Berlin im Norden (Weihnachten bei Annas Mama), Frankreich im Süden (seine Eltern, das Tiny House).
 * Man kann hinschwimmen, das Schild lesen und den Leuten winken. Die Geschichten kommen später.
 */

export type PlaceId = 'berlin' | 'frankreich'

/** Punkt auf der kleinen Insel: +z zeigt zur großen Insel, x quer dazu */
export function isleSpot(id: PlaceId, lx: number, lz: number): Vec {
  const c = ISLETS[id]
  const rot = Math.atan2(-c.x, -c.z)
  const co = Math.cos(rot)
  const si = Math.sin(rot)
  return { x: c.x + lx * co + lz * si, z: c.z - lx * si + lz * co }
}
export const isleRot = (id: PlaceId) => Math.atan2(-ISLETS[id].x, -ISLETS[id].z)

/** was dort steht (für Hindernisse und zum Ansehen): Ort auf der Insel, Radius, Höhe */
export const SPOTS: Record<PlaceId, Record<string, { at: [number, number]; r: number; h: number }>> = {
  berlin: {
    schild: { at: [-0.6, 5.2], r: 0.25, h: 1.7 },
    turm: { at: [-3.6, -1.6], r: 1.3, h: 8 },
    haus: { at: [2.6, -2.6], r: 2.5, h: 5 },
    baum: { at: [-0.4, 0.2], r: 0.8, h: 3 },
  },
  frankreich: {
    schild: { at: [-0.4, 5.3], r: 0.25, h: 1.7 },
    haus: { at: [-2.9, -2.6], r: 2.6, h: 4 },
    tiny: { at: [3.3, 0.6], r: 1.9, h: 3 },
    lavendel: { at: [-2.6, 1.7], r: 1.0, h: 1 },
  },
}

/** die Leute in Berlin: laufen herum und winken zurück */
export const WALKERS: { id: string; place: PlaceId; look: Look }[] = [
  {
    id: 'mama',
    place: 'berlin',
    look: { haut: '#f3c9a5', haare: '#ead9a0', frisur: 'schulterlang', oberteil: '#c94f6d', hose: '#3f3f4a', schuhe: '#5a4636', groesse: 0.97, jacke: 'mantel', brauen: '#c9b47a', schal: ['#fff3da', '#e9c46a'] },
  },
  {
    id: 'paul',
    place: 'berlin',
    look: { haut: '#f1c7a2', haare: '#1f1b1a', frisur: 'kurz', oberteil: '#2f4a6a', hose: '#2f3440', schuhe: '#3a3a3a', groesse: 1.08, brille: true, brauen: '#1f1b1a' },
  },
  {
    id: 'mo',
    place: 'berlin',
    look: { haut: '#f6d2b4', haare: '#f5ecc0', frisur: 'wuschel', oberteil: '#ff8a3d', hose: '#5a8a6a', schuhe: '#d9453f', groesse: 1.05, ohrringe: true, brauen: '#d9c890', schal: ['#b79cff', '#ffd23f'] },
  },
]

/** wo die Leute gerade stehen (füllt Vorfreude.tsx) */
export const walkerAt: Record<string, { x: number; z: number; shown: boolean; waveUntil: number }> = {}

for (const id of Object.keys(SPOTS) as PlaceId[]) {
  for (const sp of Object.values(SPOTS[id])) islandColliders.push({ ...isleSpot(id, sp.at[0], sp.at[1]), r: sp.r, h: sp.h })
}
