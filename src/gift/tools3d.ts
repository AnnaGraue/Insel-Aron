import { ball, box, cone, fuse, place, ring, tint, tube, type Geo } from './geo'

/** Werkzeuge für die Hand. Der Griff liegt im Ursprung, „oben“ ist +y, „vorn“ ist +z. */
export type ToolId = 'giesskanne' | 'angel' | 'schaufel'

const cache = new Map<string, Geo>()

function build(id: ToolId): Geo {
  if (id === 'giesskanne') {
    const body = '#5fb8c9'
    const dark = '#3f95a8'
    return fuse([
      // Bauch, Boden, Rand
      tint(place(tube(0.13, 0.15, 0.24, 16), { p: [0, -0.16, 0.04] }), body, 0.15),
      tint(place(ring(0.13, 0.016, 16), { p: [0, -0.04, 0.04], r: [Math.PI / 2, 0, 0] }), dark),
      tint(place(tube(0.118, 0.118, 0.01, 16), { p: [0, -0.045, 0.04] }), '#bfe9f2'),
      // Tülle mit Brause
      tint(place(tube(0.028, 0.045, 0.34, 8), { p: [0, -0.07, 0.27], r: [1.0, 0, 0] }), body),
      tint(place(cone(0.07, 0.07, 12), { p: [0, 0.035, 0.425], r: [-2.15, 0, 0] }), dark),
      // Bügel oben und Griff hinten
      tint(place(ring(0.11, 0.018, 14, Math.PI), { p: [0, -0.04, 0.04], r: [0, Math.PI / 2, 0] }), dark),
      tint(place(ring(0.085, 0.018, 12, Math.PI), { p: [0, -0.16, -0.1], r: [0, Math.PI / 2, Math.PI / 2] }), dark),
    ])
  }
  if (id === 'angel') {
    return fuse([
      // Griff aus Kork, Rolle, Rute in zwei Farben, Spitzenring
      tint(place(tube(0.03, 0.034, 0.3, 8), { p: [0, 0.02, 0] }), '#d9b98a'),
      tint(place(tube(0.05, 0.05, 0.045, 12), { p: [0.045, 0.2, 0], r: [0, 0, Math.PI / 2] }), '#e8564a'),
      tint(place(ball(0.018, 6, 5), { p: [0.085, 0.235, 0] }), '#f2ead8'),
      tint(place(tube(0.012, 0.024, 0.85, 7), { p: [0, 0.6, 0] }), '#7d5a3c'),
      tint(place(tube(0.006, 0.012, 0.75, 6), { p: [0, 1.4, 0] }), '#a8713f'),
      tint(place(ring(0.016, 0.004, 8), { p: [0, 1.77, 0.012] }), '#eef1f5'),
      tint(place(ring(0.02, 0.004, 8), { p: [0, 1.0, 0.02] }), '#eef1f5'),
    ])
  }
  return fuse([
    // Stiel, Griffstück, Blatt
    tint(place(tube(0.022, 0.022, 0.8, 8), { p: [0, -0.2, 0] }), '#c98b4a'),
    tint(place(box(0.13, 0.035, 0.035, 0.012), { p: [0, 0.2, 0] }), '#a8713f'),
    tint(place(box(0.2, 0.26, 0.02, 0.008), { p: [0, -0.7, 0.012], r: [0.12, 0, 0] }), '#c9d0d8'),
    tint(place(tube(0.03, 0.026, 0.08, 8), { p: [0, -0.58, 0] }), '#9aa3ad'),
  ])
}

export function toolGeometry(id: ToolId) {
  let g = cache.get(id)
  if (!g) cache.set(id, (g = build(id)))
  return g
}

let guitar: Geo | null = null
/** Gitarre vor dem Bauch (Korpus im Ursprung, Hals zeigt nach +x) */
export function guitarGeometry() {
  return (guitar ??= fuse([
    tint(place(ball(0.22, 14, 10), { p: [-0.08, 0, 0], s: [1.1, 1, 0.32] }), '#d99a4e'),
    tint(place(ball(0.17, 14, 10), { p: [0.16, 0, 0], s: [1, 1, 0.32] }), '#d99a4e'),
    tint(place(tube(0.07, 0.07, 0.02, 14), { p: [0.04, 0, 0.07], r: [Math.PI / 2, 0, 0] }), '#5a3d2c'),
    tint(place(box(0.5, 0.06, 0.035, 0.01), { p: [0.52, 0, 0.03] }), '#7d5a3c'),
    tint(place(box(0.12, 0.09, 0.03, 0.01), { p: [0.82, 0, 0.03] }), '#5a3d2c'),
  ]))
}
