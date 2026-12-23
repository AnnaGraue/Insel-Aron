import type { Look } from './story'
import { ISLETS, islandColliders, type Vec } from './world'

/**
 * Die beiden kleinen Inseln in der Ferne, zu denen man hinschwimmen oder mit dem Boot fahren kann:
 * im Norden wohnen Oma und Opa (man kann Hallo sagen), im Süden liegt Italien (der nächste Urlaub).
 */

export type PlaceId = 'omaopa' | 'italien'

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
  omaopa: {
    schild: { at: [-0.6, 5.2], r: 0.25, h: 1.7 },
    haus: { at: [2.6, -2.6], r: 2.5, h: 5 },
    baum: { at: [-2.4, -1.4], r: 0.8, h: 3 },
    bank: { at: [-3.4, 1.8], r: 0.6, h: 1 },
  },
  italien: {
    schild: { at: [-0.4, 5.3], r: 0.25, h: 1.7 },
    haus: { at: [-2.9, -2.6], r: 2.6, h: 4 },
    eis: { at: [3.2, 0.4], r: 1.2, h: 2.4 },
    blumen: { at: [-2.6, 1.7], r: 1.0, h: 1 },
  },
}

/** Oma und Opa: stehen vor dem Haus, schauen her und winken, wenn man Hallo sagt */
export const ELDERS: { id: string; place: PlaceId; at: [number, number]; look: Look }[] = [
  {
    id: 'oma',
    place: 'omaopa',
    at: [1.2, 1.3],
    look: { haut: '#f3cfae', haare: '#dcd6cc', frisur: 'kurz', oberteil: '#b56576', hose: '#4a4a5a', schuhe: '#5a4636', groesse: 0.94, brille: true, brauen: '#bdb5a8', schal: ['#fff3da', '#b56576'], jacke: 'mantel' },
  },
  {
    id: 'opa',
    place: 'omaopa',
    at: [-0.9, 1.0],
    look: { haut: '#f1c7a2', haare: '#cfc9bf', frisur: 'kurz', oberteil: '#3f5f8a', hose: '#5a5048', schuhe: '#3a3a3a', groesse: 1.02, brille: true, brauen: '#bdb5a8', muetze: '#6b7a8f' },
  },
]

/** wo die Leute gerade stehen (füllt Vorfreude.tsx) */
export const walkerAt: Record<string, { x: number; z: number; shown: boolean; waveUntil: number }> = {}

for (const id of Object.keys(SPOTS) as PlaceId[]) {
  for (const sp of Object.values(SPOTS[id])) islandColliders.push({ ...isleSpot(id, sp.at[0], sp.at[1]), r: sp.r, h: sp.h })
}
for (const e of ELDERS) islandColliders.push({ ...isleSpot(e.place, e.at[0], e.at[1]), r: 0.45, h: 2 })
