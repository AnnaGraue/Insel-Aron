import * as THREE from 'three'
import { ball, fuse, lathe, place, tint, tube, type Geo, uvScale } from './geo'

/**
 * Pflanzen der Insel. Farben stecken in den Eckpunkten; wo „weiß“ steht,
 * färbt die Insel jede einzelne Pflanze selbst ein (Kronen, Blütenblätter).
 */
const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d)
/** ganz kleine Teile (Blütenblätter): acht Flächen reichen */
const okta = (r: number) => new THREE.OctahedronGeometry(r, 0)

/** Laubkrone aus vielen Polstern, unten dunkler */
export function crownGeo(): Geo {
  const blobs: [number, number, number, number][] = [
    [0, 2.1, 0, 1.0],
    [0.68, 1.75, 0.25, 0.7],
    [-0.6, 1.8, -0.2, 0.7],
    [0.1, 1.72, -0.66, 0.64],
    [-0.15, 1.7, 0.68, 0.62],
    [0.08, 2.78, -0.05, 0.64],
    [-0.42, 2.48, 0.3, 0.54],
  ]
  const g = fuse(
    blobs.map(([x, y, z, r], i) => place(uvScale(ico(r, 1), 3.4 * r + 0.6, 2.2 * r + 0.4), { p: [x, y, z], s: [1, 0.92, 1], r: [0, i * 1.3, 0] })),
    true,
  )
  return tint(g, '#ffffff', 0.34)
}

/** Stamm mit breitem Fuß und einem Aststummel */
export function trunkGeo(h = 1.5): Geo {
  return fuse(
    [
      tint(
        uvScale(
          lathe(
            [
              [0.4, 0],
              [0.3, 0.07],
              [0.23, 0.22],
              [0.185, 0.5],
              [0.16, h * 0.7],
              [0.2, h],
            ],
            10,
          ),
          2,
          1.4,
        ),
        '#b07a47',
        0.28,
      ),
      tint(place(tube(0.05, 0.08, 0.5, 6), { p: [0.2, h * 0.72, 0.05], r: [0, 0, -0.9] }), '#a06c3c'),
      tint(place(tube(0.04, 0.07, 0.42, 6), { p: [-0.18, h * 0.86, -0.08], r: [0.3, 0, 0.95] }), '#a06c3c'),
    ],
    true,
  )
}

/** eine Etage der Tanne: Zweigkranz mit gezacktem, hängendem Saum */
function skirt(rTop: number, rBot: number, yTop: number, yBot: number, seg = 10): Geo {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2
    const tip = i % 2 === 0
    const rb = rBot * (tip ? 1 : 0.76)
    const yb = yBot + (tip ? -0.1 : 0.1)
    const rm = rTop + (rBot - rTop) * 0.62
    pos.push(Math.sin(a) * rTop, yTop, Math.cos(a) * rTop)
    pos.push(Math.sin(a) * rm * (tip ? 1.04 : 0.94), yTop + (yBot - yTop) * 0.55, Math.cos(a) * rm * (tip ? 1.04 : 0.94))
    pos.push(Math.sin(a) * rb, yb, Math.cos(a) * rb)
    const u = (i / seg) * 3
    uv.push(u, 1, u, 0.45, u, 0)
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 3
    const b = a + 3
    idx.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Tanne: fünf Zweigkränze, jeder unten dunkler, oben eine Spitze */
export function pineGeo(): Geo {
  const tiers: [number, number, number, number][] = [
    [0.5, 1.36, 1.75, 0.62],
    [0.4, 1.14, 2.35, 1.3],
    [0.3, 0.92, 2.9, 1.95],
    [0.2, 0.7, 3.4, 2.55],
    [0.02, 0.46, 3.95, 3.1],
  ]
  return fuse(
    tiers.map(([rt, rb, yt, yb], i) => place(tint(skirt(rt, rb, yt, yb), '#4f9d6e', 0.42), { r: [0, i * 0.4, 0] })),
    true,
  )
}

export function rockGeo(): Geo {
  return fuse([
    tint(place(new THREE.DodecahedronGeometry(0.7, 0), { p: [0, 0.2, 0], s: [1, 0.62, 1] }), '#ffffff', 0.2),
    tint(place(new THREE.DodecahedronGeometry(0.34, 0), { p: [0.62, 0.08, 0.3], s: [1, 0.7, 1], r: [0.4, 1, 0] }), '#e9e4dc', 0.2),
    // Moospolster
    tint(place(ico(0.3, 1), { p: [-0.12, 0.56, 0.05], s: [1.3, 0.3, 1.1] }), '#8fbf6a'),
  ])
}

export function bushGeo(): Geo {
  return tint(
    fuse(
      [
        place(uvScale(ico(0.62, 1), 2.6, 1.8), { p: [0, 0.38, 0], s: [1, 0.8, 1] }),
        place(uvScale(ico(0.46, 1), 2.1, 1.5), { p: [0.52, 0.28, 0.15], s: [1, 0.8, 1], r: [0, 1, 0] }),
        place(uvScale(ico(0.4, 1), 1.9, 1.3), { p: [-0.42, 0.25, -0.2], s: [1, 0.8, 1], r: [0, 2, 0] }),
      ],
      true,
    ),
    '#ffffff',
    0.3,
  )
}

/** Blütenblätter (weiß – wird je Blume eingefärbt) */
export function petalsGeo(kind: 'stern' | 'kelch' = 'stern'): Geo {
  const parts: Geo[] = []
  if (kind === 'stern') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      parts.push(place(okta(0.082), { p: [Math.sin(a) * 0.088, 0.37, Math.cos(a) * 0.088], r: [-0.3, a, 0], s: [0.8, 0.32, 1.25] }))
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      parts.push(place(ico(0.075, 0), { p: [Math.sin(a) * 0.04, 0.41, Math.cos(a) * 0.04], r: [0.25, a, 0], s: [0.85, 1.4, 0.5] }))
    }
  }
  return tint(fuse(parts), '#ffffff')
}

/** Stiel, zwei Blätter und die gelbe Mitte */
export function flowerBaseGeo(center = true): Geo {
  const parts: Geo[] = [
    tint(place(tube(0.016, 0.022, 0.36, 3), { p: [0, 0.18, 0] }), '#5aa83c'),
    tint(place(okta(0.076), { p: [0.075, 0.13, 0], r: [0, 0, -0.7], s: [1.5, 0.22, 0.6] }), '#62b344'),
  ]
  if (center) parts.push(tint(place(okta(0.055), { p: [0, 0.385, 0], s: [1, 0.7, 1] }), '#ffd23f'))
  return fuse(parts)
}

/** Keimling für den Garten */
export function sproutGeo(): Geo {
  return fuse([
    tint(place(tube(0.014, 0.018, 0.14, 5), { p: [0, 0.07, 0] }), '#5aa83c'),
    tint(place(ico(0.06, 0), { p: [0.05, 0.15, 0], r: [0, 0, 0.5], s: [1.3, 0.25, 0.7] }), '#7fcf63'),
    tint(place(ico(0.06, 0), { p: [-0.05, 0.15, 0], r: [0, 0, -0.5], s: [1.3, 0.25, 0.7] }), '#7fcf63'),
  ])
}

export function appleGeo(): Geo {
  return fuse([tint(place(ball(0.13, 8, 6), { s: [1, 0.9, 1] }), '#e8473f'), tint(place(tube(0.012, 0.012, 0.08, 4), { p: [0, 0.13, 0] }), '#7d5a3c'), tint(place(ico(0.04, 0), { p: [0.04, 0.16, 0], s: [1.4, 0.25, 0.8] }), '#62b344')])
}

/** Muschel: drei Formen */
export function shellGeo(): Geo {
  const fan: Geo[] = []
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 2) * 0.75
    fan.push(tint(place(ico(0.07, 0), { p: [Math.sin(a) * 0.09, 0.03, Math.cos(a) * 0.09], r: [0, a, 0], s: [0.5, 0.3, 1.3] }), i % 2 ? '#ffd9c7' : '#fff3ea'))
  }
  return fuse(fan)
}
