import { useMemo } from 'react'
import * as THREE from 'three'
import { applyCurve } from '../materials/curve'
import { toon } from '../materials/toon'
import { fuse, place, tint, type Geo } from './geo'
import type { PieceDef } from './quarters'
import { bergAt, fromSite, type Site } from './world'

/**
 * Kulissen der Stadtviertel: Marktstände, Lichterbögen, Altstadthäuser, Boote, Wahrzeichen.
 * Alles eigene, einfache Formen. Pro Viertel entstehen daraus genau zwei Netze:
 * eines für alles Feste (mit Schatten) und eines für alles, was leuchtet.
 */

export type P3 = [number, number, number]
export interface Kit {
  solid: Geo[]
  glow: Geo[]
}

const BULBS = ['#ffd23f', '#ff4f6d', '#59b7ee', '#7fdc8a', '#ffffff', '#c69bff']
export const WOOD = '#b98552'
export const DARKWOOD = '#8a5f3c'
export const IRON = '#4a4f58'
export const WARM = '#ffe9a8'

export const B = (w: number, h: number, d: number, color: string, p: P3, r: P3 = [0, 0, 0]) => tint(place(new THREE.BoxGeometry(w, h, d), { p, r }), color)
export const C = (r0: number, r1: number, h: number, color: string, p: P3, seg = 10, r: P3 = [0, 0, 0]) => tint(place(new THREE.CylinderGeometry(r0, r1, h, seg), { p, r }), color)
export const K = (rad: number, h: number, color: string, p: P3, seg = 10, r: P3 = [0, 0, 0]) => tint(place(new THREE.ConeGeometry(rad, h, seg), { p, r }), color)
export const S = (rad: number, color: string, p: P3, s: P3 | number = 1, detail = 1) => tint(place(new THREE.IcosahedronGeometry(rad, detail), { p, s }), color)
export const bulb = (p: P3, i: number, size = 0.075) => S(size, BULBS[((i % BULBS.length) + BULBS.length) % BULBS.length], p, 1, 0)

/** Giebeldach als Prisma: First entlang x */
export function prism(w: number, h: number, d: number, color: string, p: P3) {
  const hw = w / 2
  const hd = d / 2
  const v = [
    // vorn
    -hw, 0, hd, hw, 0, hd, hw, h, 0, -hw, 0, hd, hw, h, 0, -hw, h, 0,
    // hinten
    hw, 0, -hd, -hw, 0, -hd, -hw, h, 0, hw, 0, -hd, -hw, h, 0, hw, h, 0,
    // Giebel
    hw, 0, hd, hw, 0, -hd, hw, h, 0, -hw, 0, -hd, -hw, 0, hd, -hw, h, 0,
  ]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return tint(place(g, { p }), color)
}

/** Lichterkette zwischen zwei Punkten, hängt in der Mitte durch */
export function lights(kit: Kit, a: P3, b: P3, n: number, sag = 0.45, seed = 0) {
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag
    kit.glow.push(bulb([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t], i + seed, 0.085))
  }
  // die Schnur als dünne Stücke
  const seg = 6
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg
    const t1 = (i + 1) / seg
    const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - Math.sin(t0 * Math.PI) * sag + 0.09, a[2] + (b[2] - a[2]) * t0]
    const p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - Math.sin(t1 * Math.PI) * sag + 0.09, a[2] + (b[2] - a[2]) * t1]
    const dx = p1[0] - p0[0]
    const dy = p1[1] - p0[1]
    const dz = p1[2] - p0[2]
    const len = Math.hypot(dx, dy, dz)
    const g = new THREE.BoxGeometry(0.025, 0.025, len)
    g.lookAt(new THREE.Vector3(dx, dy, dz))
    kit.solid.push(tint(place(g, { p: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2] }), '#5a4636'))
  }
}

// ---------------------------------------------------------------- einzelne Kulissen

export const BUILD: Record<string, (k: Kit) => void> = {
  schild: (k) => {
    k.solid.push(C(0.07, 0.09, 1.5, DARKWOOD, [0, 0.75, 0], 7))
  },

  /** Lichterbogen wie auf dem Weihnachtsmarkt: zwei Säulen, zwei Bögen, alles voller Lämpchen */
  lichterbogen: (k) => {
    const R = 2.05
    const H = 2.6
    for (const sx of [-1, 1]) {
      k.solid.push(B(0.22, H, 0.22, '#fffaf0', [sx * R, H / 2, 0]))
      k.solid.push(B(0.42, 0.16, 0.42, '#f1e6cf', [sx * R, 0.08, 0]))
      for (let i = 0; i < 9; i++) k.glow.push(bulb([sx * R, 0.35 + i * 0.27, 0.14], i + (sx > 0 ? 3 : 0)), bulb([sx * R, 0.35 + i * 0.27, -0.14], i + 1))
    }
    for (const [rad, th] of [
      [R, 0.11],
      [R - 0.55, 0.07],
    ] as const) {
      k.solid.push(tint(place(new THREE.TorusGeometry(rad, th, 6, 22, Math.PI), { p: [0, H, 0] }), '#fffaf0'))
      const n = Math.round(rad * 9)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI
        for (const z of [0.15, -0.15]) k.glow.push(bulb([Math.cos(a) * rad, H + Math.sin(a) * rad, z], i * 2 + (rad === R ? 0 : 3)))
      }
    }
    // Speichen und Stern in der Mitte
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI
      k.solid.push(B(0.05, 0.55, 0.05, '#fffaf0', [Math.cos(a) * (R - 0.27), H + Math.sin(a) * (R - 0.27), 0], [0, 0, a - Math.PI / 2]))
    }
    k.glow.push(S(0.3, '#ffd23f', [0, H + R + 0.38, 0], [1, 1, 0.5], 0))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      k.glow.push(K(0.09, 0.5, '#ffe27a', [Math.cos(a) * 0.42, H + R + 0.38 + Math.sin(a) * 0.42, 0], 4, [0, 0, a - Math.PI / 2]))
    }
  },

  marktstand: (k) => stall(k, '#d9534a', ['#c98b4a', '#ffd23f', '#e8564a']),
  /** Wochenmarkt: Obst und Gemüse in Kisten vor dem Stand */
  obststand: (k) => {
    stall(k, '#f6a23a', ['#e8564a', '#ffd23f', '#7fbf5a'])
    const crates: [number, string][] = [
      [-1.1, '#e8564a'],
      [0, '#ff8a3d'],
      [1.1, '#8fd16a'],
    ]
    for (const [x, col] of crates) {
      k.solid.push(B(0.8, 0.34, 0.6, DARKWOOD, [x, 0.17, 1.55], [0.12, 0, 0]))
      for (let i = 0; i < 5; i++) k.solid.push(S(0.13, col, [x - 0.26 + (i % 3) * 0.26, 0.42, 1.45 + Math.floor(i / 3) * 0.24], 1, 0))
    }
  },
  /** Blumenstand: Eimer voller Sträuße */
  blumenstand: (k) => {
    stall(k, '#ff9fbf', ['#ff4f6d', '#fff8e4', '#b79cff'])
    const cols = ['#ff4f6d', '#ffd23f', '#b79cff', '#ffffff', '#ff8a3d']
    for (let i = 0; i < 5; i++) {
      const x = -1.3 + i * 0.65
      k.solid.push(C(0.2, 0.15, 0.4, '#7f9aa8', [x, 0.2, 1.5], 8))
      for (let j = 0; j < 4; j++) k.solid.push(S(0.12, cols[(i + j) % cols.length], [x - 0.1 + (j % 2) * 0.2, 0.62 + (j > 1 ? 0.12 : 0), 1.42 + (j % 3) * 0.08], 1, 0))
      k.solid.push(C(0.14, 0.1, 0.22, '#5fa860', [x, 0.48, 1.5], 6))
    }
  },
  /** Bäckerwagen mit Bagels und Brezeln */
  brotwagen: (k) => {
    k.solid.push(B(2.2, 0.12, 1.2, WOOD, [0, 0.9, 0]), B(2.2, 0.7, 0.08, '#d9a96b', [0, 1.3, -0.56]))
    for (const sx of [-1, 1]) {
      k.solid.push(C(0.42, 0.42, 0.08, DARKWOOD, [sx * 0.85, 0.42, 0.62], 12, [Math.PI / 2, 0, 0]), B(0.08, 1.9, 0.08, DARKWOOD, [sx * 1.06, 1.85, -0.56]))
      k.solid.push(B(0.08, 0.9, 0.08, DARKWOOD, [sx * 1.0, 0.45, -0.5]))
    }
    // gestreiftes Dach
    for (let i = 0; i < 6; i++) k.solid.push(B(2.5 / 6, 0.06, 1.5, i % 2 ? '#fffaf0' : '#c9824a', [-1.25 + (i + 0.5) * (2.5 / 6), 2.78, 0], [0.16, 0, 0]))
    // Bagels (kleine Ringe) und Brote
    for (let i = 0; i < 5; i++) {
      const g = new THREE.TorusGeometry(0.11, 0.055, 6, 10)
      k.solid.push(tint(place(g, { p: [-0.8 + i * 0.4, 1.02, 0.2], r: [Math.PI / 2, 0, 0] }), i % 2 ? '#d9a05a' : '#c98b4a'))
    }
    k.solid.push(S(0.2, '#c98b4a', [-0.5, 1.06, -0.25], [1.5, 0.7, 0.9], 1), S(0.2, '#b9783f', [0.45, 1.06, -0.25], [1.5, 0.7, 0.9], 1))
    k.glow.push(B(0.18, 0.24, 0.18, WARM, [0.95, 1.15, 0.35]))
  },
  /** kleiner Marktbrunnen */
  brunnen: (k) => {
    k.solid.push(C(1.2, 1.3, 0.5, '#cfc6b4', [0, 0.25, 0], 14), C(1.0, 1.0, 0.06, '#69c3ee', [0, 0.5, 0], 14), C(0.16, 0.2, 1.5, '#bcb4a8', [0, 0.95, 0], 8), C(0.5, 0.2, 0.14, '#cfc6b4', [0, 1.72, 0], 10))
    k.solid.push(S(0.14, '#ffd23f', [0, 1.92, 0], 1, 1))
  },
  /** bunte Wimpel über dem Weg */
  wimpelkette: (k) => {
    for (const sx of [-1, 1]) k.solid.push(C(0.07, 0.09, 3.4, DARKWOOD, [sx * 2.05, 1.7, 0], 7))
    const cols = ['#ff4f6d', '#ffd23f', '#59b7ee', '#8fd16a', '#ff9fbf', '#f6a23a']
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9
      const x = -2.05 + 4.1 * t
      const y = 3.3 - Math.sin(t * Math.PI) * 0.35
      k.solid.push(K(0.17, 0.34, cols[i % cols.length], [x, y - 0.17, 0], 3, [Math.PI, 0, 0]))
    }
    k.solid.push(B(4.1, 0.03, 0.03, '#5a4636', [0, 3.2, 0]))
  },
  /** Münzfernrohr auf dem Berg */
  fernrohr: (k) => {
    k.solid.push(C(0.2, 0.26, 0.12, IRON, [0, 0.06, 0], 10), C(0.06, 0.07, 1.25, IRON, [0, 0.7, 0], 8))
    k.solid.push(C(0.13, 0.16, 0.6, '#59b7ee', [0, 1.42, -0.05], 10, [Math.PI / 2 - 0.2, 0, 0]), C(0.17, 0.17, 0.08, '#ffd23f', [0, 1.36, -0.36], 10, [Math.PI / 2 - 0.2, 0, 0]))
  },
  /** Wegweiser am Fuß des Berges */
  wegweiser: (k) => {
    k.solid.push(C(0.07, 0.09, 2.1, DARKWOOD, [0, 1.05, 0], 7), B(1.1, 0.3, 0.06, '#fff8e4', [0.5, 1.8, 0]), K(0.22, 0.3, '#fff8e4', [1.16, 1.8, 0], 3, [0, 0, -Math.PI / 2]))
    k.solid.push(B(0.5, 0.1, 0.07, '#ff4f6d', [0.45, 1.8, 0.03]))
  },
  marktstand2: (k) => stall(k, '#3f8f6d', ['#fff8e4', '#ff9fbf', '#c98b4a']),

  /** Stehtisch mit zwei Tassen und einem Windlicht */
  /** Straßenmusik: bunter Teppich, umgedrehter Hut mit Münzen, Schild mit Note */
  strassenhut: (k) => {
    k.solid.push(B(1.5, 0.03, 1.0, '#d9534a', [0, 0.02, 0]), B(1.26, 0.035, 0.76, '#ffd23f', [0, 0.022, 0]), B(1.02, 0.04, 0.52, '#3b8fe3', [0, 0.024, 0]))
    k.solid.push(C(0.3, 0.22, 0.2, '#6b4a34', [0.1, 0.14, 0.08], 12), C(0.44, 0.44, 0.03, '#6b4a34', [0.1, 0.24, 0.08], 14), C(0.27, 0.27, 0.02, '#3a2c28', [0.1, 0.255, 0.08], 12))
    for (let i = 0; i < 5; i++) k.solid.push(C(0.055, 0.055, 0.018, '#ffd23f', [0.1 + Math.cos(i * 1.9) * 0.13, 0.27 + (i % 2) * 0.012, 0.08 + Math.sin(i * 1.9) * 0.13], 8, [0.2 * (i % 3), 0, 0]))
    k.solid.push(C(0.03, 0.035, 1.0, DARKWOOD, [-0.55, 0.5, -0.25], 6), B(0.5, 0.4, 0.05, '#fff8e4', [-0.55, 1.1, -0.25]), B(0.56, 0.05, 0.07, DARKWOOD, [-0.55, 1.32, -0.25]))
    k.solid.push(S(0.07, '#ff4f6d', [-0.62, 1.03, -0.21], [1, 0.8, 0.4], 0), B(0.03, 0.2, 0.03, '#ff4f6d', [-0.56, 1.13, -0.21]), B(0.12, 0.04, 0.03, '#ff4f6d', [-0.5, 1.22, -0.21]))
  },

  stehtisch: (k) => {
    k.solid.push(C(0.34, 0.4, 0.08, IRON, [0, 0.04, 0], 12), C(0.05, 0.05, 1.1, IRON, [0, 0.6, 0], 6), C(0.52, 0.52, 0.07, WOOD, [0, 1.16, 0], 14))
    k.solid.push(C(0.09, 0.075, 0.17, '#d9534a', [-0.2, 1.28, 0.08], 8), C(0.09, 0.075, 0.17, '#fff8e4', [0.22, 1.28, -0.06], 8))
    k.solid.push(B(0.14, 0.22, 0.14, IRON, [0.02, 1.3, 0.26]))
    k.glow.push(B(0.1, 0.14, 0.1, WARM, [0.02, 1.31, 0.26]))
  },

  tannenbaum: (k) => {
    k.solid.push(C(0.16, 0.2, 0.6, DARKWOOD, [0, 0.3, 0], 8), C(0.5, 0.42, 0.3, '#d9534a', [0, 0.15, 0], 10))
    const tiers: [number, number, number][] = [
      [1.25, 1.5, 1.0],
      [1.0, 1.4, 1.85],
      [0.74, 1.3, 2.65],
      [0.46, 1.1, 3.4],
    ]
    tiers.forEach(([r, h, y], ti) => {
      k.solid.push(K(r, h, ti % 2 ? '#3f8f5f' : '#34805a', [0, y, 0], 12))
      const n = Math.round(r * 7)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ti
        k.glow.push(bulb([Math.cos(a) * r * 0.72, y - h * 0.28, Math.sin(a) * r * 0.72], i + ti, 0.1))
      }
    })
    k.glow.push(S(0.2, '#ffd23f', [0, 4.15, 0], [1, 1, 0.45], 0))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2
      k.glow.push(K(0.1, 0.34, '#ffd23f', [Math.cos(a) * 0.26, 4.15 + Math.sin(a) * 0.26, 0], 4, [0, 0, a - Math.PI / 2]))
    }
  },

  /** Lichterketten über dem Markt: drei Masten, dazwischen bunte Lämpchen */
  lichterkette: (k) => {
    const poles: P3[] = [
      [-4.2, 3.3, -1.4],
      [4.6, 3.3, -3.2],
      [3.4, 3.3, 3.2],
      [-3.2, 3.3, 3.6],
    ]
    for (const [x, y, z] of poles) k.solid.push(C(0.07, 0.09, y, DARKWOOD, [x, y / 2, z], 7), S(0.11, '#ffd23f', [x, y + 0.06, z], 1, 0))
    lights(k, poles[0], poles[1], 12, 0.55)
    lights(k, poles[1], poles[2], 9, 0.45, 2)
    lights(k, poles[2], poles[3], 10, 0.5, 4)
    lights(k, poles[3], poles[0], 8, 0.4, 1)
    lights(k, poles[0], poles[2], 13, 0.7, 3)
  },

  /** Drei schmale Altstadthäuser mit Läden, Erkern und warmen Fenstern */
  stadtzeile: (k) => {
    const houses: { x: number; w: number; h: number; wall: string; roof: string; shut: string; rh: number }[] = [
      { x: -2.9, w: 2.75, h: 5.2, wall: '#f3dfb4', roof: '#9a5a44', shut: '#5f8f6a', rh: 1.5 },
      { x: 0, w: 2.9, h: 6.3, wall: '#f7ece0', roof: '#7d4a3c', shut: '#7a5a8c', rh: 1.7 },
      { x: 2.9, w: 2.75, h: 5.5, wall: '#e9c9a0', roof: '#8a5240', shut: '#4f7f9a', rh: 1.4 },
    ]
    for (const h of houses) {
      const d = 2.7
      k.solid.push(B(h.w, h.h, d, h.wall, [h.x, h.h / 2, 0]))
      k.solid.push(B(h.w + 0.06, 0.5, d + 0.06, '#cdbb98', [h.x, 0.25, 0]))
      k.solid.push(prism(h.w + 0.3, h.rh, d + 0.5, h.roof, [h.x, h.h, 0]))
      k.solid.push(B(0.32, 0.8, 0.32, '#c9b99a', [h.x + h.w * 0.25, h.h + h.rh * 0.75, -0.4]))
      // Erdgeschoss: Tür und Schaufenster
      k.solid.push(B(0.72, 1.55, 0.08, '#8a5f3c', [h.x - h.w * 0.24, 1.0, d / 2 + 0.03]))
      k.solid.push(B(1.0, 1.1, 0.08, '#fffaf0', [h.x + h.w * 0.18, 1.3, d / 2 + 0.03]))
      k.glow.push(B(0.86, 0.94, 0.08, WARM, [h.x + h.w * 0.18, 1.3, d / 2 + 0.06]))
      // obere Stockwerke
      const floors = Math.floor((h.h - 2.4) / 1.45)
      for (let f = 0; f < floors; f++) {
        const y = 3.05 + f * 1.45
        for (const sx of [-1, 1]) {
          const x = h.x + sx * h.w * 0.23
          k.solid.push(B(0.62, 0.86, 0.06, '#fffaf0', [x, y, d / 2 + 0.02]))
          k.glow.push(B(0.48, 0.72, 0.06, (f + (sx > 0 ? 1 : 0)) % 3 === 0 ? '#bcd3e6' : WARM, [x, y, d / 2 + 0.045]))
          k.solid.push(B(0.05, 0.72, 0.03, '#fffaf0', [x, y, d / 2 + 0.085]))
          for (const sd of [-1, 1]) k.solid.push(B(0.2, 0.86, 0.05, h.shut, [x + sd * 0.42, y, d / 2 + 0.04]))
        }
      }
      // Wandlaterne
      k.solid.push(B(0.05, 0.05, 0.5, IRON, [h.x - h.w / 2 + 0.2, 2.35, d / 2 + 0.25]))
      k.solid.push(K(0.14, 0.12, IRON, [h.x - h.w / 2 + 0.2, 2.28, d / 2 + 0.5], 4))
      k.glow.push(B(0.16, 0.22, 0.16, WARM, [h.x - h.w / 2 + 0.2, 2.12, d / 2 + 0.5]))
    }
  },

  laterne: (k) => {
    k.solid.push(C(0.16, 0.2, 0.25, IRON, [0, 0.12, 0], 8), C(0.055, 0.07, 2.7, IRON, [0, 1.5, 0], 7), B(0.36, 0.05, 0.36, IRON, [0, 2.86, 0]), K(0.28, 0.24, IRON, [0, 3.34, 0], 4, [0, Math.PI / 4, 0]))
    k.glow.push(B(0.26, 0.4, 0.26, WARM, [0, 3.06, 0]))
  },

  /** Holzterrasse mit Geländer, Bank und Lichterkette: der Blick über die Stadt */
  terrasse: (k) => {
    const W = 5.6
    const D = 3.8
    for (let i = 0; i < 8; i++) k.solid.push(B(W / 8 - 0.04, 0.14, D, i % 2 ? '#c2925c' : '#b98552', [-W / 2 + (i + 0.5) * (W / 8), 0.07, 0]))
    // Geländer an drei Seiten (zum Meer und seitlich)
    const posts: [number, number][] = []
    for (let i = 0; i <= 6; i++) posts.push([-W / 2 + (i * W) / 6, -D / 2])
    for (let i = 1; i <= 3; i++) posts.push([-W / 2, -D / 2 + (i * D) / 4], [W / 2, -D / 2 + (i * D) / 4])
    for (const [x, z] of posts) k.solid.push(B(0.13, 1.05, 0.13, DARKWOOD, [x, 0.6, z]))
    k.solid.push(B(W + 0.1, 0.1, 0.16, DARKWOOD, [0, 1.12, -D / 2]), B(W, 0.07, 0.07, DARKWOOD, [0, 0.62, -D / 2]))
    for (const sx of [-1, 1]) k.solid.push(B(0.16, 0.1, D * 0.78, DARKWOOD, [(sx * W) / 2, 1.12, -D * 0.11]), B(0.07, 0.07, D * 0.78, DARKWOOD, [(sx * W) / 2, 0.62, -D * 0.11]))
    // Bank
    k.solid.push(B(1.7, 0.09, 0.5, WOOD, [1.2, 0.6, 0.9]), B(1.7, 0.45, 0.07, WOOD, [1.2, 0.95, 1.14], [0.18, 0, 0]))
    for (const x of [0.5, 1.9]) k.solid.push(B(0.1, 0.46, 0.45, DARKWOOD, [x, 0.37, 0.9]))
    // Masten mit Lichterkette
    const a: P3 = [-W / 2, 3.1, D / 2 - 0.1]
    const b: P3 = [W / 2, 3.1, D / 2 - 0.1]
    const c: P3 = [W / 2, 3.1, -D / 2]
    const d: P3 = [-W / 2, 3.1, -D / 2]
    for (const [x, y, z] of [a, b, c, d]) k.solid.push(C(0.06, 0.07, y - 0.14, '#e9d38a', [x, y / 2 + 0.07, z], 6))
    lights(k, a, b, 9, 0.5)
    lights(k, d, c, 9, 0.5, 2)
    lights(k, a, c, 11, 0.6, 4)
  },

  /** Seepromenade: Geländer, Bank mit Blick aufs Wasser, zwei Laternen, zwei Schwäne */
  promenade: (k) => {
    const L = 8.4
    for (let i = 0; i <= 7; i++) k.solid.push(B(0.12, 0.95, 0.12, IRON, [-L / 2 + (i * L) / 7, 0.47, -1.0]))
    k.solid.push(B(L + 0.1, 0.09, 0.14, IRON, [0, 0.96, -1.0]), B(L, 0.05, 0.05, IRON, [0, 0.55, -1.0]))
    // Bank (schaut zum Wasser)
    k.solid.push(B(1.8, 0.09, 0.5, WOOD, [-2.2, 0.48, 0.4]), B(1.8, 0.46, 0.07, WOOD, [-2.2, 0.84, 0.66], [0.18, 0, 0]))
    for (const x of [-2.95, -1.45]) k.solid.push(B(0.1, 0.46, 0.45, IRON, [x, 0.24, 0.4]))
    for (const x of [-4.4, 4.4]) {
      k.solid.push(C(0.06, 0.08, 2.6, IRON, [x, 1.3, -0.9], 7), S(0.07, IRON, [x, 2.92, -0.9], 1, 0))
      k.glow.push(S(0.2, WARM, [x, 2.68, -0.9], 1, 1))
    }
    // Schwäne im flachen Wasser
    for (const [x, z, r] of [
      [2.6, -7.2, 0.4],
      [3.9, -8.4, -0.8],
    ]) {
      const c = Math.cos(r)
      const s = Math.sin(r)
      k.solid.push(S(0.42, '#ffffff', [x, -0.36, z], [1.25, 0.6, 0.85], 1))
      k.solid.push(C(0.075, 0.1, 0.62, '#ffffff', [x + c * 0.42, 0.0, z - s * 0.42], 6, [0, 0, -0.25 * c]))
      k.solid.push(S(0.12, '#ffffff', [x + c * 0.5, 0.36, z - s * 0.5], 1, 0), K(0.05, 0.16, '#ff8a3d', [x + c * 0.64, 0.33, z - s * 0.64], 5, [0, 0, -Math.PI / 2 * c]))
    }
  },

  segelboot: (k) => boat(k, '#fff8e4', '#3b6f9c'),
  segelboot2: (k) => boat(k, '#f3e8d2', '#d9534a'),
  /** Arons Segelboot am Steg (ohne Boje) */
  segelboot3: (k) => boat(k, '#fff8e4', '#2fa84f', false),

  /** Wasserfontäne weit draußen */
  fontaene: (k) => {
    k.solid.push(C(0.9, 1.1, 0.16, '#d9d2c2', [0, 0.02, 0], 12))
    k.solid.push(K(0.34, 6.4, '#eefaff', [0, 3.3, 0], 8))
    k.solid.push(K(0.6, 2.6, '#ffffff', [0, 1.4, 0], 8))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const r = 0.35 + (i % 3) * 0.28
      k.solid.push(S(0.22 - (i % 3) * 0.04, '#ffffff', [Math.cos(a) * r, 6.2 - (i % 3) * 0.9, Math.sin(a) * r], 1, 0))
    }
  },

  /** Hoher Turm mit Kugel und rot-weißer Spitze */
  fernsehturm: (k) => {
    k.solid.push(C(1.0, 1.25, 0.5, '#d8d2c6', [0, 0.25, 0], 12))
    k.solid.push(C(0.3, 0.62, 8.6, '#e6e2d8', [0, 4.6, 0], 12))
    k.solid.push(S(1.05, '#cfd6dd', [0, 9.3, 0], 1, 2))
    k.solid.push(C(1.08, 1.08, 0.24, '#8b96a3', [0, 9.25, 0], 18))
    k.glow.push(C(1.09, 1.09, 0.08, '#fff3c4', [0, 9.5, 0], 18))
    k.solid.push(C(0.22, 0.3, 1.2, '#e6e2d8', [0, 10.7, 0], 8))
    for (let i = 0; i < 5; i++) k.solid.push(C(0.07, 0.07, 0.5, i % 2 ? '#ffffff' : '#d9534a', [0, 11.55 + i * 0.5, 0], 6))
    k.glow.push(S(0.1, '#ff4f6d', [0, 14.1, 0], 1, 0))
  },

  /** Runder Wasserturm aus Sandstein mit grüner Kuppel */
  wasserturm: (k) => {
    k.solid.push(C(2.1, 2.3, 0.5, '#cdb28c', [0, 0.25, 0], 16))
    k.solid.push(C(1.55, 1.75, 4.4, '#e3c79b', [0, 2.7, 0], 16))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      k.solid.push(B(0.3, 4.2, 0.2, '#d4b584', [Math.cos(a) * 1.62, 2.7, Math.sin(a) * 1.62], [0, -a + Math.PI / 2, 0]))
      k.glow.push(B(0.34, 0.9, 0.06, '#bcd3e6', [Math.cos(a + 0.39) * 1.66, 3.4, Math.sin(a + 0.39) * 1.66], [0, -(a + 0.39) + Math.PI / 2, 0]))
    }
    k.solid.push(C(2.0, 1.6, 0.5, '#d4b584', [0, 5.1, 0], 16), C(1.85, 1.95, 1.5, '#e9d1a8', [0, 6.1, 0], 16), C(2.05, 2.05, 0.2, '#cdb28c', [0, 6.9, 0], 16))
    k.solid.push(tint(place(new THREE.SphereGeometry(1.95, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, 6.98, 0], s: [1, 0.72, 1] }), '#6fa58f'))
    k.solid.push(C(0.3, 0.36, 0.6, '#e9d1a8', [0, 8.6, 0], 8), K(0.4, 0.6, '#6fa58f', [0, 9.2, 0], 8), S(0.13, '#ffd23f', [0, 9.6, 0], 1, 0))
  },

  /** Musikpavillon: runde Bühne, sechs Säulen, Spitzdach */
  pavillon: (k) => {
    k.solid.push(C(2.4, 2.55, 0.3, '#e8dcc2', [0, 0.15, 0], 18), C(2.15, 2.15, 0.16, '#d6c6a8', [0, 0.38, 0], 18))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const x = Math.cos(a) * 1.9
      const z = Math.sin(a) * 1.9
      k.solid.push(C(0.1, 0.12, 2.6, '#fffaf0', [x, 1.76, z], 8), S(0.14, '#fffaf0', [x, 3.08, z], 1, 0))
      k.glow.push(bulb([Math.cos(a + 0.52) * 2.0, 3.0, Math.sin(a + 0.52) * 2.0], i, 0.1))
    }
    k.solid.push(C(2.3, 2.3, 0.2, '#fffaf0', [0, 3.16, 0], 18), K(2.55, 1.5, '#6c5bd6', [0, 4.0, 0], 12), S(0.2, '#ffd23f', [0, 4.85, 0], 1, 0))
    // Notenständer
    k.solid.push(C(0.03, 0.03, 1.1, IRON, [0.3, 1.0, 0.2], 5), B(0.5, 0.36, 0.03, '#fff8e4', [0.3, 1.6, 0.2], [-0.3, 0.4, 0]))
  },

  /** Maibaum: weiß-blauer Stamm, Kranz mit Bändern, Schilder an Querbalken */
  maibaum: (k) => {
    k.solid.push(C(0.34, 0.4, 0.3, '#cdbb98', [0, 0.15, 0], 10))
    for (let i = 0; i < 20; i++) k.solid.push(C(0.1, 0.1, 0.44, i % 2 ? '#4d8fd1' : '#ffffff', [0, 0.5 + i * 0.44, 0], 8, [0, i * 0.5, 0]))
    for (const [y, w] of [
      [4.3, 2.6],
      [5.6, 2.0],
      [6.9, 1.4],
    ]) {
      k.solid.push(B(w, 0.08, 0.08, DARKWOOD, [0, y, 0]))
      for (const sx of [-1, 1]) k.solid.push(B(0.42, 0.5, 0.05, sx > 0 ? '#4d8fd1' : '#ffffff', [(sx * w) / 2.3, y + 0.34, 0]), B(0.2, 0.2, 0.06, sx > 0 ? '#ffffff' : '#4d8fd1', [(sx * w) / 2.3, y + 0.34, 0.01], [0, 0, Math.PI / 4]))
    }
    k.solid.push(tint(place(new THREE.TorusGeometry(0.75, 0.12, 6, 16), { p: [0, 8.2, 0], r: [Math.PI / 2, 0, 0] }), '#3f8f5f'))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      k.solid.push(B(0.07, 0.9, 0.02, i % 2 ? '#4d8fd1' : '#ffffff', [Math.cos(a) * 0.75, 7.75, Math.sin(a) * 0.75]))
    }
    k.solid.push(K(0.16, 0.5, '#3f8f5f', [0, 9.5, 0], 8))
  },

  /** Biertisch mit zwei Bänken, Krügen und einer Brezel */
  biertisch: (k) => {
    k.solid.push(B(2.2, 0.07, 0.75, '#e0a85e', [0, 0.78, 0]))
    for (const z of [-0.75, 0.75]) k.solid.push(B(2.2, 0.06, 0.3, '#e0a85e', [0, 0.46, z]))
    for (const x of [-0.85, 0.85]) {
      k.solid.push(B(0.06, 0.76, 0.6, '#5f8f6a', [x, 0.39, 0]))
      for (const z of [-0.75, 0.75]) k.solid.push(B(0.06, 0.44, 0.26, '#5f8f6a', [x, 0.22, z]))
    }
    for (const [x, z] of [
      [-0.5, 0.12],
      [0.45, -0.1],
    ]) {
      k.solid.push(C(0.12, 0.11, 0.3, '#f6e2a0', [x, 0.97, z], 9), C(0.125, 0.125, 0.07, '#ffffff', [x, 1.14, z], 9), tint(place(new THREE.TorusGeometry(0.09, 0.022, 5, 8), { p: [x + 0.14, 0.97, z], r: [0, 0, 0] }), '#f6e2a0'))
    }
    k.solid.push(tint(place(new THREE.TorusGeometry(0.12, 0.04, 5, 10), { p: [0, 0.84, 0.18], r: [Math.PI / 2, 0, 0] }), '#b9783f'))
  },

  // ------------------------------------------------------------ Kollersee

  /** Zwei Fahrräder, aneinandergelehnt, mit Korb */
  fahrraeder: (k) => {
    bike(k, 0, 0, 0.12, '#3f8f8a')
    bike(k, 0.25, 0.55, -0.16, '#d9534a')
    k.solid.push(B(0.34, 0.24, 0.26, '#c98b4a', [0.92, 0.98, 0.0]), S(0.09, '#ffd23f', [0.92, 1.12, 0.0], 1, 0))
  },

  /** Picknickdecke am Ufer: Karos, Korb, Kissen und eine Gitarre */
  picknick: (k) => {
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) k.solid.push(B(0.6, 0.04, 0.6, (i + j) % 2 ? '#fff8e4' : '#e8564a', [-1.2 + i * 0.6, 0.05, -0.9 + j * 0.6]))
    k.solid.push(C(0.3, 0.26, 0.3, '#c98b4a', [1.0, 0.22, -0.6], 10), tint(place(new THREE.TorusGeometry(0.26, 0.03, 4, 10, Math.PI), { p: [1.0, 0.36, -0.6] }), '#8a5f3c'))
    k.solid.push(S(0.1, '#e8564a', [0.9, 0.42, -0.55], 1, 0), S(0.1, '#8fd16a', [1.08, 0.42, -0.66], 1, 0))
    k.solid.push(B(0.5, 0.14, 0.5, '#ffd23f', [-0.9, 0.14, -0.5], [0, 0.4, 0]), B(0.5, 0.14, 0.5, '#3f8f8a', [-0.3, 0.14, 0.55], [0, -0.3, 0]))
    // Gitarre, schräg auf der Decke
    k.solid.push(S(0.3, '#e0a85e', [0.5, 0.2, 0.5], [1, 0.3, 0.85]), S(0.23, '#e0a85e', [0.14, 0.2, 0.62], [1, 0.3, 0.85]), C(0.08, 0.08, 0.02, '#3a2c28', [0.34, 0.3, 0.55], 8))
    k.solid.push(B(0.9, 0.05, 0.08, '#6b3a1e', [-0.42, 0.24, 0.8], [0, 0.32, 0]), B(0.2, 0.06, 0.12, '#3a2c28', [-0.92, 0.24, 0.96], [0, 0.32, 0]))
    // zwei Gläser
    k.solid.push(C(0.06, 0.05, 0.14, '#bfe6f2', [0.7, 0.14, -0.1], 7), C(0.06, 0.05, 0.14, '#bfe6f2', [0.9, 0.14, 0.05], 7))
  },

  /** Badesteg aus Holz, der ins Wasser führt (Richtung −z) */
  badesteg: (k) => {
    for (let i = 0; i < 12; i++) k.solid.push(B(1.5, 0.08, 0.5, i % 2 ? '#c2925c' : '#b98552', [0, 0.3, 1.6 - i * 0.54]))
    for (const z of [1.4, -1.4, -4.2]) for (const x of [-0.72, 0.72]) k.solid.push(C(0.09, 0.1, 1.5, DARKWOOD, [x, -0.3, z], 6))
    // Leiter am Ende, Handtuch und Laterne
    for (const x of [-0.3, 0.3]) k.solid.push(B(0.05, 1.1, 0.05, '#c9ced6', [x, 0.2, -4.6]))
    k.solid.push(B(0.6, 0.05, 0.05, '#c9ced6', [0, 0.7, -4.6]), B(0.5, 0.05, 0.9, '#ffd23f', [-0.4, 0.37, -2.4], [0, 0.2, 0]), B(0.5, 0.055, 0.14, '#fff8e4', [-0.4, 0.372, -2.4], [0, 0.2, 0]))
    k.solid.push(B(0.16, 0.26, 0.16, IRON, [0.55, 0.47, 1.2]))
    k.glow.push(B(0.11, 0.16, 0.11, WARM, [0.55, 0.47, 1.2]))
  },

  /** Schilf am Ufer */
  schilf: (k) => {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4
      const r = 0.25 + (i % 5) * 0.28
      const h = 1.3 + (i % 4) * 0.3
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r * 0.7
      k.solid.push(C(0.022, 0.03, h, '#7fae5a', [x, h / 2 - 0.2, z], 4, [0, 0, (i % 3 - 1) * 0.07]))
      if (i % 2 === 0) k.solid.push(C(0.05, 0.05, 0.3, '#7a4a2c', [x - (i % 3 - 1) * 0.05, h - 0.3, z], 5))
    }
  },

  /** Kleines Ruderboot auf dem Wasser */
  ruderboot: (k) => {
    const y = -0.42
    const shape = new THREE.Shape()
    shape.moveTo(-1.3, 0)
    shape.quadraticCurveTo(-0.8, 0.55, 0.3, 0.52)
    shape.quadraticCurveTo(1.1, 0.4, 1.5, 0)
    shape.quadraticCurveTo(1.1, -0.4, 0.3, -0.52)
    shape.quadraticCurveTo(-0.8, -0.55, -1.3, 0)
    k.solid.push(tint(place(new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: false, curveSegments: 5 }), { p: [0, y, 0], r: [-Math.PI / 2, 0, 0] }), '#3f8f8a'))
    k.solid.push(tint(place(new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 5 }), { p: [0, y + 0.4, 0], r: [-Math.PI / 2, 0, 0], s: [1.04, 1.06, 1] }), '#fff8e4'))
    k.solid.push(B(0.24, 0.05, 0.9, WOOD, [-0.3, y + 0.38, 0]), B(0.24, 0.05, 0.8, WOOD, [0.6, y + 0.38, 0]))
    for (const s of [-1, 1]) k.solid.push(B(0.06, 0.04, 1.5, '#e0a85e', [0.1, y + 0.52, s * 0.8], [s * 0.25, 0, 0]), B(0.16, 0.03, 0.4, '#e0a85e', [0.1, y + 0.34, s * 1.6], [s * 0.25, 0, 0]))
  },

  // ------------------------------------------------------------ Botanischer Garten

  /** Rosenbogen über dem Weg */
  rosenbogen: (k) => {
    const R = 1.7
    const H = 2.1
    for (const sx of [-1, 1]) {
      for (const z of [-0.3, 0.3]) k.solid.push(B(0.08, H, 0.08, '#fffaf0', [sx * R, H / 2, z]))
      k.solid.push(S(0.5, '#5fa05c', [sx * R, 0.4, 0], [1, 0.9, 1]))
    }
    for (const z of [-0.3, 0.3]) k.solid.push(tint(place(new THREE.TorusGeometry(R, 0.045, 4, 14, Math.PI), { p: [0, H, z] }), '#fffaf0'))
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI
      const x = Math.cos(a) * R
      const y = H + Math.sin(a) * R
      k.solid.push(S(0.26, i % 2 ? '#5fa05c' : '#4f9a5a', [x, y, 0], [1, 0.8, 1.6], 0))
      k.solid.push(S(0.1, ['#ff8fa8', '#ffffff', '#ff4f6d'][i % 3], [x * 1.02, y + 0.08, (i % 2 ? 1 : -1) * 0.3], 1, 0))
    }
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) k.solid.push(S(0.09, ['#ff8fa8', '#ff4f6d', '#ffffff'][i % 3], [sx * (R + 0.04), 0.5 + i * 0.36, (i % 2 ? 1 : -1) * 0.34], 1, 0))
  },

  /** Koi-Teich: Steinrand, Wasser, Seerosen, kleine Brücke am Rand */
  koiteich: (k) => {
    k.solid.push(C(2.5, 2.6, 0.16, '#3f8fb8', [0, 0.05, 0], 20))
    k.solid.push(C(2.1, 2.1, 0.165, '#5fb1d6', [0.2, 0.052, -0.1], 18))
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      k.solid.push(S(0.34 + (i % 3) * 0.06, i % 2 ? '#cfc8b8' : '#b9b2a4', [Math.cos(a) * 2.6, 0.12, Math.sin(a) * 2.6], [1, 0.55, 1], 0))
    }
    // Seerosen
    for (const [x, z, c] of [
      [-1.2, 0.8, '#ff9fbf'],
      [0.9, 1.3, '#ffffff'],
      [1.4, -0.8, '#ff9fbf'],
      [-0.5, -1.4, '#ffffff'],
      [-1.6, -0.5, '#ffd23f'],
    ] as [number, number, string][]) {
      k.solid.push(C(0.3, 0.3, 0.03, '#4f9a5a', [x, 0.15, z], 8))
      k.solid.push(K(0.1, 0.16, c, [x + 0.06, 0.24, z - 0.04], 6), S(0.045, '#ffd23f', [x + 0.06, 0.3, z - 0.04], 1, 0))
    }
    // Schild
    k.solid.push(B(0.05, 0.7, 0.05, DARKWOOD, [-2.5, 0.35, 1.7]), B(0.6, 0.34, 0.04, '#fff8e4', [-2.5, 0.8, 1.7], [-0.2, 0.6, 0]))
  },

  /** Hibiskus: runder Busch mit großen roten Blüten */
  hibiskus: (k) => {
    k.solid.push(S(0.85, '#4f9a5a', [0, 0.8, 0], [1, 0.95, 1]), S(0.55, '#5fa05c', [0.5, 1.3, 0.2], 1), S(0.5, '#5fa05c', [-0.45, 1.25, -0.25], 1))
    ;[
      [0.2, 1.5, 0.7],
      [-0.6, 1.0, 0.55],
      [0.8, 0.95, 0.35],
      [-0.2, 1.75, 0.1],
      [0.75, 1.6, -0.1],
      [-0.85, 1.4, -0.1],
      [0.1, 0.8, 0.88],
    ].forEach(([x, y, z]) => {
      k.solid.push(K(0.2, 0.2, '#e8334a', [x, y, z], 6, [Math.PI / 2 - 0.3, 0, 0]), C(0.02, 0.02, 0.22, '#ffd23f', [x, y + 0.03, z + 0.12], 4, [Math.PI / 2 - 0.3, 0, 0]))
    })
    nameSign(k, 1.05, 0.8)
  },

  /** Bananenstaude im Freien */
  banane: (k) => {
    k.solid.push(C(0.16, 0.24, 2.2, '#8fae5a', [0, 1.1, 0], 7))
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9
      k.solid.push(B(1.8, 0.04, 0.55, i % 2 ? '#4fa05c' : '#5fb06a', [Math.cos(a) * 0.82, 2.55 - (i % 3) * 0.18, Math.sin(a) * 0.82], [0, -a, -0.5]))
    }
    k.solid.push(S(0.16, '#ffd23f', [0.2, 1.9, 0.2], [0.8, 1.6, 0.8], 0), S(0.5, '#5fa05c', [0.5, 0.35, 0.4], [1, 0.7, 1]))
    nameSign(k, 0.95, 0.9)
  },

  /** Farnbeet mit Holzrand */
  farnbeet: (k) => {
    k.solid.push(C(1.0, 1.05, 0.22, '#8a6a4a', [0, 0.11, 0], 10), C(0.9, 0.9, 0.24, '#5a4030', [0, 0.12, 0], 10))
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52
      const r = 0.3 + (i % 3) * 0.2
      k.solid.push(B(0.75, 0.03, 0.2, i % 2 ? '#4f9a5a' : '#6fbf5a', [Math.cos(a) * r, 0.5 + (i % 4) * 0.08, Math.sin(a) * r], [0, -a, 0.55]))
    }
    nameSign(k, 1.0, 0.75)
  },

  /** Lavendel in drei Reihen */
  lavendelbeet: (k) => {
    k.solid.push(B(2.0, 0.2, 1.5, '#8a6a4a', [0, 0.1, 0]), B(1.85, 0.22, 1.35, '#5a4030', [0, 0.11, 0]))
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const x = -0.7 + i * 0.46
        const z = -0.45 + j * 0.45
        k.solid.push(S(0.22, '#7fae7a', [x, 0.36, z], [1, 0.8, 1], 0))
        for (let s = 0; s < 3; s++) k.solid.push(C(0.035, 0.03, 0.4, (i + j + s) % 2 ? '#9b7fe0' : '#b79cff', [x + (s - 1) * 0.1, 0.72, z + ((s * 7) % 3 - 1) * 0.07], 4, [0, 0, (s - 1) * 0.2]))
      }
    nameSign(k, 1.2, 0.85)
  },

  // ------------------------------------------------------------ Mannheim

  /** Tisch draußen beim Peruaner: Teller, Gläser, Windlicht, Lichterkette */
  lokaltisch: (k) => {
    k.solid.push(B(1.5, 0.07, 0.9, '#f2b8c6', [0, 0.82, 0]))
    for (const [x, z] of [
      [-0.65, -0.35],
      [0.65, -0.35],
      [-0.65, 0.35],
      [0.65, 0.35],
    ])
      k.solid.push(B(0.06, 0.8, 0.06, IRON, [x, 0.4, z]))
    for (const s of [-1, 1]) {
      k.solid.push(B(0.5, 0.06, 0.5, '#5f8f6a', [s * 1.15, 0.5, 0]), B(0.06, 0.6, 0.5, '#5f8f6a', [s * 1.4, 0.8, 0]))
      for (const z of [-0.2, 0.2]) k.solid.push(B(0.05, 0.5, 0.05, IRON, [s * 0.95, 0.25, z]), B(0.05, 0.5, 0.05, IRON, [s * 1.38, 0.25, z]))
    }
    // Tacos auf Tellern, zwei Gläser
    for (const s of [-1, 1]) {
      k.solid.push(C(0.24, 0.2, 0.035, '#8fbf9f', [s * 0.38, 0.875, 0.05], 10))
      for (const dz of [-0.09, 0.09]) k.solid.push(S(0.1, '#e9c46a', [s * 0.38, 0.93, 0.05 + dz], [1.2, 0.6, 0.5], 0), S(0.045, dz > 0 ? '#e8564a' : '#8fd16a', [s * 0.38, 0.98, 0.05 + dz], 1, 0))
      k.solid.push(C(0.06, 0.045, 0.17, '#fff3b8', [s * 0.12, 0.94, -0.28], 7))
    }
    k.solid.push(C(0.07, 0.07, 0.12, '#4a6355', [0, 0.91, 0.25], 7))
    k.glow.push(K(0.03, 0.09, '#ffb84d', [0, 1.0, 0.25], 5))
    // zwei Masten mit Lichterkette
    const a: P3 = [-2.0, 2.7, -0.9]
    const b: P3 = [2.0, 2.7, -0.9]
    for (const [x, y, z] of [a, b]) k.solid.push(C(0.05, 0.07, y, DARKWOOD, [x, y / 2, z], 6))
    lights(k, a, b, 9, 0.5)
    // Kübel mit Pflanze
    k.solid.push(C(0.3, 0.24, 0.45, '#e08a5b', [2.0, 0.22, 0.7], 9), S(0.42, '#5fa05c', [2.0, 0.78, 0.7], [1, 1.1, 1]))
  },

  // ------------------------------------------------------------ München

  /** Kakaozeremonie: Kissen im Kreis, niedriger Tisch mit Kanne, Tassen, Kerzen und Blüten */
  zeremonie: (k) => {
    k.solid.push(C(2.3, 2.3, 0.04, '#e9c9a0', [0, 0.04, 0], 20), C(1.5, 1.5, 0.045, '#b5483f', [0, 0.045, 0], 18), C(0.95, 0.95, 0.05, '#e9c46a', [0, 0.05, 0], 16))
    ;['#d9534a', '#ffb13d', '#7a5a8a', '#3f8f8a', '#ffd23f', '#f2b8c6'].forEach((c, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.5
      k.solid.push(C(0.38, 0.4, 0.16, c, [Math.cos(a) * 1.85, 0.13, Math.sin(a) * 1.85], 10))
    })
    // Tischchen mit Kanne und Tassen
    k.solid.push(C(0.55, 0.55, 0.06, DARKWOOD, [0, 0.33, 0], 12), C(0.1, 0.14, 0.3, DARKWOOD, [0, 0.17, 0], 7))
    k.solid.push(C(0.15, 0.19, 0.3, '#7a4a2c', [0, 0.51, 0], 9), K(0.15, 0.12, '#7a4a2c', [0, 0.72, 0], 9), S(0.035, '#e9c46a', [0, 0.8, 0], 1, 0), C(0.03, 0.04, 0.2, '#7a4a2c', [0.2, 0.56, 0], 5, [0, 0, -0.9]))
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.6
      k.solid.push(C(0.07, 0.055, 0.1, '#fff8e4', [Math.cos(a) * 0.38, 0.41, Math.sin(a) * 0.38], 7), C(0.055, 0.055, 0.02, '#5a3420', [Math.cos(a) * 0.38, 0.455, Math.sin(a) * 0.38], 7))
    }
    // Kerzen und Blüten im Kreis
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const x = Math.cos(a) * 1.15
      const z = Math.sin(a) * 1.15
      if (i % 2) {
        k.solid.push(C(0.06, 0.06, 0.16, '#fff3d6', [x, 0.14, z], 7))
        k.glow.push(K(0.03, 0.09, '#ffb84d', [x, 0.27, z], 5))
      } else k.solid.push(S(0.09, ['#ff9fbf', '#ffd23f'][(i / 2) % 2], [x, 0.11, z], [1, 0.5, 1], 0))
    }
  },

  /** Tanzfläche: Holzboden, vier Masten mit Lichtern, Lautsprecher */
  tanzboden: (k) => {
    for (let i = 0; i < 8; i++) k.solid.push(B(0.7, 0.1, 5.4, i % 2 ? '#c2925c' : '#b98552', [-2.45 + i * 0.7, 0.05, 0]))
    const poles: P3[] = [
      [-2.9, 3.2, -2.9],
      [2.9, 3.2, -2.9],
      [2.9, 3.2, 2.9],
      [-2.9, 3.2, 2.9],
    ]
    for (const [x, y, z] of poles) k.solid.push(C(0.06, 0.08, y, DARKWOOD, [x, y / 2, z], 6))
    lights(k, poles[0], poles[1], 9, 0.5)
    lights(k, poles[1], poles[2], 9, 0.5, 2)
    lights(k, poles[2], poles[3], 9, 0.5, 4)
    lights(k, poles[3], poles[0], 9, 0.5, 1)
    lights(k, poles[0], poles[2], 12, 0.8, 3)
    // Lautsprecher
    k.solid.push(B(0.7, 1.1, 0.6, '#3f3a36', [2.3, 0.65, -2.5], [0, -0.6, 0]), C(0.22, 0.22, 0.04, '#6b6560', [2.06, 0.5, -2.28], 10, [Math.PI / 2, 0, -0.6]), C(0.12, 0.12, 0.04, '#6b6560', [2.06, 0.95, -2.28], 8, [Math.PI / 2, 0, -0.6]))
  },

  /** Bahnsteig: Uhr am Mast, Schild und zwei Koffer */
  bahnhof: (k) => {
    k.solid.push(C(0.07, 0.09, 3.2, IRON, [0, 1.6, 0], 7), C(0.45, 0.45, 0.22, IRON, [0, 3.45, 0], 14, [Math.PI / 2, 0, 0]))
    for (const z of [0.115, -0.115]) k.glow.push(C(0.38, 0.38, 0.01, '#fffaf0', [0, 3.45, z], 14, [Math.PI / 2, 0, 0]))
    for (const z of [0.125, -0.125]) k.solid.push(B(0.04, 0.26, 0.01, IRON, [0, 3.56, z]), B(0.2, 0.04, 0.01, IRON, [0.08, 3.45, z]))
    k.solid.push(B(1.5, 0.36, 0.06, '#3b6f9c', [0, 2.5, 0]), B(1.3, 0.1, 0.07, '#ffffff', [0, 2.5, 0]))
    k.solid.push(B(0.55, 0.75, 0.3, '#d9a441', [0.75, 0.42, 0.3], [0, 0.3, 0]), B(0.2, 0.05, 0.05, IRON, [0.75, 0.84, 0.3], [0, 0.3, 0]), B(0.42, 0.5, 0.26, '#b5483f', [1.25, 0.28, -0.05], [0, -0.2, 0]))
    // Bank
    k.solid.push(B(1.5, 0.08, 0.45, WOOD, [-1.3, 0.5, 0]), B(1.5, 0.4, 0.06, WOOD, [-1.3, 0.82, -0.22], [-0.15, 0, 0]))
    for (const x of [-1.95, -0.65]) k.solid.push(B(0.08, 0.5, 0.4, IRON, [x, 0.25, 0]))
  },

  /** Parkbank am Spazierweg mit Kinderwagen */
  /** Bank am Fluss: zwei Kissen, dahinter ein Strauch, davor ein Herz im Kies */
  uferbank: (k) => {
    k.solid.push(B(1.9, 0.09, 0.52, WOOD, [0, 0.5, 0]), B(1.9, 0.5, 0.07, WOOD, [0, 0.88, -0.27], [-0.18, 0, 0]))
    for (const x of [-0.82, 0.82]) k.solid.push(B(0.1, 0.5, 0.46, IRON, [x, 0.25, 0]), B(0.08, 0.08, 0.5, IRON, [x, 0.74, -0.02]))
    k.solid.push(B(0.42, 0.12, 0.36, '#ff6f88', [-0.45, 0.6, 0.02], [0, 0.2, 0]), B(0.42, 0.12, 0.36, '#ffd23f', [0.45, 0.6, 0.02], [0, -0.15, 0]))
    k.solid.push(S(0.55, '#5fb06a', [-1.5, 0.45, -0.5], [1, 0.8, 1]), S(0.4, '#6fbf5a', [-1.15, 0.35, -0.75], [1, 0.8, 1]))
    // Herz aus hellen Kieseln
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const hx = 0.32 * Math.pow(Math.sin(a), 3)
      const hz = -(0.26 * Math.cos(a) - 0.1 * Math.cos(2 * a) - 0.04 * Math.cos(3 * a))
      k.solid.push(S(0.055, '#fff8e4', [hx, 0.03, 1.15 + hz], [1, 0.5, 1], 0))
    }
  },
  /** flache Steine zum Hüpfenlassen */
  ufersteine: (k) => {
    ;[
      [0, 0, 0.26, '#b9b4ab'],
      [0.42, 0.18, 0.2, '#cfcabf'],
      [-0.36, 0.3, 0.17, '#a9a49b'],
      [0.12, -0.38, 0.15, '#d9d4c9'],
      [-0.5, -0.2, 0.13, '#bfbab0'],
      [0.6, -0.3, 0.12, '#a9a49b'],
    ].forEach(([x, z, r, c]) => k.solid.push(S(r as number, c as string, [x as number, 0.04, z as number], [1.2, 0.32, 1], 1)))
    k.solid.push(S(0.14, '#d9d4c9', [0.05, 0.13, 0.02], [1.15, 0.3, 1], 1), S(0.1, '#ff9db0', [0.06, 0.2, 0.03], [1.1, 0.3, 1], 1))
  },
  parkbank: (k) => {
    k.solid.push(B(1.8, 0.09, 0.5, WOOD, [0, 0.5, 0]), B(1.8, 0.46, 0.07, WOOD, [0, 0.86, -0.26], [-0.18, 0, 0]))
    for (const x of [-0.78, 0.78]) k.solid.push(B(0.1, 0.5, 0.45, IRON, [x, 0.25, 0]))
    // Kinderwagen
    const x = 1.7
    k.solid.push(B(0.8, 0.4, 0.5, '#3f4a5e', [x, 0.75, 0.3]), tint(place(new THREE.SphereGeometry(0.4, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), { p: [x - 0.2, 0.92, 0.3], s: [1, 1, 0.62] }), '#3f4a5e'))
    k.solid.push(B(0.05, 0.6, 0.05, IRON, [x + 0.5, 1.05, 0.3], [0, 0, -0.5]), B(0.05, 0.05, 0.5, IRON, [x + 0.65, 1.3, 0.3]))
    for (const [dx, dz] of [
      [-0.3, 0.05],
      [0.3, 0.05],
      [-0.3, 0.55],
      [0.3, 0.55],
    ])
      k.solid.push(C(0.16, 0.16, 0.05, '#2f2c2a', [x + dx, 0.16, 0.3 - 0.25 + dz - 0.05], 10, [Math.PI / 2, 0, 0]))
    k.solid.push(B(0.5, 0.06, 0.4, '#fff8e4', [x + 0.05, 0.96, 0.3]))
    k.solid.push(C(0.06, 0.08, 2.6, IRON, [-1.6, 1.3, -0.4], 7))
    k.glow.push(S(0.2, WARM, [-1.6, 2.7, -0.4], 1, 1))
  },

  // ------------------------------------------------------------ Arons Insel

  /** Einfache Bank zum Hinsetzen (Sitzfläche am Ursprung, Blick nach +z) */
  bank: (k) => {
    k.solid.push(B(1.8, 0.09, 0.5, WOOD, [0, 0.5, 0]), B(1.8, 0.46, 0.07, WOOD, [0, 0.86, -0.26], [-0.18, 0, 0]))
    for (const x of [-0.78, 0.78]) k.solid.push(B(0.1, 0.5, 0.45, IRON, [x, 0.25, 0]))
  },

  /** Fußballtor mit Netz und Ball davor */
  tor: (k) => {
    for (const x of [-1.5, 1.5]) k.solid.push(C(0.05, 0.05, 1.3, '#fff8e4', [x, 0.65, 0], 6))
    k.solid.push(B(3.1, 0.1, 0.1, '#fff8e4', [0, 1.3, 0]))
    for (const x of [-1.5, 1.5]) k.solid.push(B(0.06, 0.06, 1.0, '#fff8e4', [x, 1.3, -0.5]), C(0.04, 0.04, 1.3, '#fff8e4', [x, 0.65, -1.0], 6))
    // Netz: dünne Stäbe
    for (let i = 0; i <= 10; i++) k.solid.push(B(0.015, 1.25, 0.015, '#e6e0d2', [-1.5 + i * 0.3, 0.63, -1.0]))
    for (let j = 0; j <= 4; j++) k.solid.push(B(3.0, 0.015, 0.015, '#e6e0d2', [0, 0.1 + j * 0.3, -1.0]), B(0.015, 0.015, 1.0, '#e6e0d2', [-1.5 + j * 0.75, 1.28, -0.5]))
    k.solid.push(S(0.2, '#fff8e4', [0.6, 0.2, 1.8], 1, 1), S(0.12, '#2f2c2a', [0.6, 0.2, 1.98], [1, 1, 0.3], 0))
  },

  /** Würstchenstand vom Fest */
  wuerstchenstand: (k) => {
    k.solid.push(B(2.2, 0.9, 1.0, '#d9534a', [0, 0.45, 0]), B(2.4, 0.08, 1.2, WOOD, [0, 0.94, 0]))
    for (const x of [-1.05, 1.05]) k.solid.push(B(0.08, 2.2, 0.08, DARKWOOD, [x, 1.1, -0.4]))
    k.solid.push(prism(2.6, 0.6, 1.5, '#fff8e4', [0, 2.2, 0]))
    for (let i = 0; i < 4; i++) k.solid.push(B(0.3, 0.3, 0.02, i % 2 ? '#d9534a' : '#fff8e4', [-0.9 + i * 0.6, 2.05, 0.75]))
    // Grillplatte mit Würstchen
    k.solid.push(B(0.9, 0.06, 0.5, IRON, [0.3, 1.01, 0]))
    for (let i = 0; i < 3; i++) k.solid.push(C(0.05, 0.05, 0.4, '#c9743f', [0.0 + i * 0.3, 1.09, 0], 6, [Math.PI / 2, 0, 0]))
    k.solid.push(C(0.1, 0.08, 0.14, '#ffd23f', [-0.7, 1.06, 0.1], 8))
  },

  /** Schlauchboot mit Außenbordmotor (auf dem Wasser) */
  schlauchboot: (k) => {
    const y = -0.3
    k.solid.push(tint(place(new THREE.TorusGeometry(0.9, 0.3, 6, 14), { p: [0, y + 0.3, 0], r: [Math.PI / 2, 0, 0], s: [1.6, 1, 1] }), '#8c8c8c'))
    k.solid.push(B(2.6, 0.1, 1.5, '#3f4a5e', [0, y + 0.2, 0]))
    k.solid.push(B(0.5, 0.4, 0.3, '#2f2c2a', [-1.6, y + 0.55, 0]), C(0.04, 0.04, 0.5, IRON, [-1.6, y + 0.1, 0], 6))
    k.solid.push(B(0.2, 0.3, 0.1, '#ffd23f', [0.8, y + 0.6, 0]))
    k.solid.push(B(0.3, 0.05, 0.7, WOOD, [0.3, y + 0.45, 0]))
  },

  /** Klettergerüst: Holzpfosten, Sprossen, Plattform oben, rote Rutsche, Kletternetz */
  klettergeruest: (k) => {
    const P = '#e8564a'
    const RAIL = '#3b8fe3'
    for (const [x, z] of [[-1.0, -1.0], [1.0, -1.0], [-1.0, 1.0], [1.0, 1.0]]) k.solid.push(B(0.16, 2.6, 0.16, P, [x, 1.3, z]))
    k.solid.push(B(2.3, 0.1, 2.3, '#3f9a3a', [0, 1.9, 0]))
    for (const z of [-1.08, 1.08]) k.solid.push(B(2.3, 0.06, 0.06, RAIL, [0, 2.5, z]), B(2.3, 0.06, 0.06, RAIL, [0, 2.2, z]))
    k.solid.push(B(0.06, 0.06, 2.3, RAIL, [1.08, 2.5, 0]), B(0.06, 0.06, 2.3, RAIL, [1.08, 2.2, 0]))
    // Sprossen zum Hochklettern (links)
    for (let i = 0; i < 5; i++) k.solid.push(C(0.035, 0.035, 2.0, '#ffd23f', [-1.1, 0.35 + i * 0.36, 0], 6, [Math.PI / 2, 0, 0]))
    // Rutsche nach vorn
    k.solid.push(B(0.7, 0.06, 3.2, '#e8564a', [0, 1.05, 2.4], [0.55, 0, 0]), B(0.06, 0.16, 3.2, '#b53d33', [-0.35, 1.12, 2.4], [0.55, 0, 0]), B(0.06, 0.16, 3.2, '#b53d33', [0.35, 1.12, 2.4], [0.55, 0, 0]))
    k.solid.push(B(0.7, 0.08, 0.5, '#e8564a', [0, 0.14, 3.95]))
    // Kletternetz hinten
    for (let i = 0; i < 6; i++) k.solid.push(B(0.03, 1.9, 0.03, '#2f2c2a', [-0.75 + i * 0.3, 0.95, -1.5], [0.25, 0, 0]))
    for (let i = 0; i < 5; i++) k.solid.push(B(1.6, 0.03, 0.03, '#2f2c2a', [0, 0.2 + i * 0.4, -1.5 - (0.2 + i * 0.4) * 0.26]))
    // Fähnchen oben
    k.solid.push(C(0.02, 0.02, 0.8, IRON, [0.9, 2.9, -0.9], 6), B(0.4, 0.22, 0.02, '#ffd23f', [1.12, 3.15, -0.9]))
  },

  /** SUP-Brett mit Paddel am Ufer */
  sup: (k) => {
    k.solid.push(B(0.8, 0.12, 3.0, '#59b7ee', [0, 0.08, 0]), B(0.6, 0.13, 2.0, '#fff8e4', [0, 0.085, 0.2]))
    k.solid.push(K(0.4, 0.5, '#59b7ee', [0, 0.08, 1.75], 4, [Math.PI / 2, Math.PI / 4, 0]))
    k.solid.push(C(0.025, 0.025, 1.9, '#2f2c2a', [0.6, 0.18, 0.2], 6, [Math.PI / 2 - 0.1, 0, 0]), B(0.18, 0.02, 0.4, '#ffd23f', [0.6, 0.2, 1.3]))
  },

  /** Kilometerschild „1000“ */
  kmschild: (k) => {
    k.solid.push(C(0.06, 0.08, 2.4, DARKWOOD, [0, 1.2, 0], 7), B(1.4, 0.7, 0.07, '#ffd23f', [0, 2.2, 0]), B(1.5, 0.08, 0.1, DARKWOOD, [0, 2.6, 0]))
    // „1000“ aus Klötzchen
    const d = '#2f2c2a'
    k.solid.push(B(0.08, 0.4, 0.02, d, [-0.45, 2.2, 0.05]))
    for (const x of [-0.15, 0.15, 0.45]) k.solid.push(B(0.22, 0.4, 0.02, d, [x, 2.2, 0.05]), B(0.1, 0.24, 0.025, '#ffd23f', [x, 2.2, 0.05]))
  },

  /** Sandplatz, wo das Klettergerüst stand: Sand, Schaufel, ein Rest Holz */
  sandplatz: (k) => {
    k.solid.push(C(2.4, 2.6, 0.08, '#e8cf8a', [0, 0.04, 0], 16))
    k.solid.push(B(0.6, 0.12, 0.6, '#fff8e4', [-1.2, 0.12, 0.6]), B(0.6, 0.12, 0.6, '#59b7ee', [-0.6, 0.12, 0.9]))
    k.solid.push(C(0.03, 0.03, 0.8, DARKWOOD, [0.8, 0.4, -0.5], 6, [0.5, 0, 0]), B(0.2, 0.3, 0.03, '#d9534a', [0.8, 0.1, -0.2]))
    k.solid.push(C(0.09, 0.09, 1.0, WOOD, [1.4, 0.1, 0.8], 6, [0, 0.6, Math.PI / 2]))
  },

  /** Zelt mit Pfütze davor */
  zelt: (k) => {
    k.solid.push(prism(2.4, 1.6, 2.8, '#3f8f8a', [0, 0, 0]))
    k.solid.push(prism(0.9, 0.9, 0.2, '#2f6f6a', [0, 0, 1.45]))
    k.solid.push(B(1.6, 0.12, 0.2, '#fff8e4', [0, 0.06, 1.5]))
    k.solid.push(tint(place(new THREE.CircleGeometry(0.9, 12), { p: [1.9, 0.015, 1.4], r: [-Math.PI / 2, 0, 0], s: [1.3, 1, 1] }), '#7fb8d6'))
    for (const x of [-1.5, 1.5]) k.solid.push(C(0.02, 0.02, 0.9, '#e6e0d2', [x, 0.4, 1.2], 4, [0, 0, x > 0 ? -0.6 : 0.6]))
  },

  /** Grill mit Glut und Würstchen */
  grill: (k) => {
    k.solid.push(C(0.42, 0.3, 0.3, '#2f2c2a', [0, 0.72, 0], 12), C(0.46, 0.46, 0.04, '#2f2c2a', [0, 0.89, 0], 12))
    for (const a of [0, 2.1, 4.2]) k.solid.push(C(0.025, 0.025, 0.6, IRON, [Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3], 5))
    for (let i = 0; i < 3; i++) k.solid.push(C(0.05, 0.05, 0.4, '#c9743f', [-0.2 + i * 0.2, 0.95, 0], 6, [Math.PI / 2, 0, 0]))
    k.glow.push(C(0.3, 0.3, 0.03, '#ff7a2a', [0, 0.84, 0], 12))
    k.solid.push(C(0.04, 0.04, 0.5, WOOD, [0.5, 1.0, 0.3], 5, [0, 0, -0.9]))
  },

  /** Campingtisch mit zwei Stühlen */
  campingtisch: (k) => {
    k.solid.push(B(1.2, 0.05, 0.7, '#fff8e4', [0, 0.72, 0]))
    for (const [x, z] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) k.solid.push(C(0.025, 0.025, 0.7, IRON, [x, 0.36, z], 5))
    for (const z of [-0.8, 0.8]) k.solid.push(B(0.5, 0.05, 0.5, '#3b8fe3', [0, 0.45, z]), B(0.5, 0.5, 0.05, '#3b8fe3', [0, 0.72, z + (z > 0 ? 0.25 : -0.25)]))
    k.solid.push(C(0.08, 0.07, 0.16, '#d9534a', [-0.3, 0.83, 0.1], 8), C(0.08, 0.07, 0.16, '#ffd23f', [0.3, 0.83, -0.1], 8))
  },

  /** Der große Familien-Van (Anreise): lang, dunkelgrau, mit aufgeklapptem Dachzelt und Leiter */
  auto: (k) => {
    k.solid.push(B(4.4, 0.9, 1.9, '#4a4f58', [0, 0.78, 0]), B(3.6, 0.8, 1.8, '#4a4f58', [-0.2, 1.6, 0]), B(0.6, 0.5, 1.7, '#4a4f58', [2.0, 1.3, 0], [0, 0, -0.5]))
    // Fenster rundherum, Scheinwerfer, Räder
    k.solid.push(B(3.3, 0.5, 1.84, '#59b7ee', [-0.2, 1.65, 0]), B(0.5, 0.5, 1.72, '#59b7ee', [2.0, 1.4, 0], [0, 0, -0.5]))
    for (const x of [-1.4, 1.4]) for (const z of [-1.0, 1.0]) k.solid.push(C(0.36, 0.36, 0.24, '#2f2c2a', [x, 0.36, z], 12, [Math.PI / 2, 0, 0]), C(0.18, 0.18, 0.26, '#c9ced6', [x, 0.36, z], 10, [Math.PI / 2, 0, 0]))
    k.glow.push(B(0.05, 0.18, 0.34, WARM, [2.22, 0.9, 0.6]), B(0.05, 0.18, 0.34, WARM, [2.22, 0.9, -0.6]))
    k.solid.push(B(0.05, 0.14, 0.3, '#d9534a', [-2.22, 0.9, 0.6]), B(0.05, 0.14, 0.3, '#d9534a', [-2.22, 0.9, -0.6]), S(0.1, '#c9ced6', [2.24, 1.1, 0], 1, 0))
    // Dachzelt: Bodenplatte, aufgeklappter Deckel wie ein Dach, Stoff dazwischen, Leiter hinten
    k.solid.push(B(2.6, 0.12, 1.5, '#2f2c2a', [-0.6, 2.06, 0]))
    k.solid.push(B(2.6, 0.08, 1.5, '#1f3a5a', [-0.6, 2.85, 0], [0, 0, 0.42]))
    k.solid.push(prism(2.5, 0.75, 1.45, '#e9a23b', [-0.6, 2.12, 0]))
    k.solid.push(B(0.6, 0.5, 0.04, '#bfe6f2', [-1.5, 2.45, 0.74]), B(0.6, 0.5, 0.04, '#bfe6f2', [-1.5, 2.45, -0.74]))
    k.glow.push(S(0.09, WARM, [-0.4, 2.5, 0], 1, 0))
    for (const z of [-0.3, 0.3]) k.solid.push(C(0.03, 0.03, 2.2, IRON, [-2.4, 1.05, z], 6, [0, 0, 0.35]))
    for (let i = 0; i < 5; i++) k.solid.push(B(0.04, 0.04, 0.6, IRON, [-2.75 + i * 0.18, 0.2 + i * 0.48, 0]))
    k.solid.push(S(0.18, '#d9534a', [0.6, 2.2, -0.3], 1, 0), S(0.16, '#3f9a3a', [0.9, 2.2, 0.2], 1, 0))
  },

  /** Gondel der Seilbahn auf einer Stütze */
  gondel: (k) => {
    k.solid.push(C(0.1, 0.14, 3.6, IRON, [0, 1.8, 0], 7), B(1.4, 0.08, 0.08, IRON, [0, 3.6, 0]))
    k.solid.push(B(0.03, 0.03, 8, '#5a5f68', [0, 3.6, 0]))
    k.solid.push(B(0.04, 0.6, 0.04, IRON, [0.5, 3.2, 0]))
    k.solid.push(B(0.9, 0.9, 0.8, '#d9534a', [0.5, 2.45, 0]), B(0.92, 0.4, 0.82, '#bfe6f2', [0.5, 2.55, 0]), prism(0.9, 0.2, 0.8, '#2f2c2a', [0.5, 2.9, 0]))
  },

  /** Zwei Kanus auf dem Ufer, Paddel dabei */
  kanus: (k) => {
    for (const [z, c] of [[-0.5, '#ffd23f'], [0.5, '#d9534a']] as [number, string][]) {
      k.solid.push(S(1.4, c, [0, 0.25, z], [1, 0.22, 0.28], 1), S(1.3, '#2f2c2a', [0, 0.36, z], [1, 0.05, 0.2], 1))
      k.solid.push(C(0.02, 0.02, 1.6, '#e0a85e', [0.4, 0.45, z + 0.3], 5, [0, 0.3, Math.PI / 2]), B(0.14, 0.02, 0.3, '#2f2c2a', [1.2, 0.45, z + 0.55]))
    }
  },

  /** Bojen der Rennstrecke (auf dem Wasser) */
  bojen: (k) => {
    for (let i = 0; i < 6; i++) k.solid.push(S(0.2, i % 2 ? '#d9534a' : '#ffd23f', [-5 + i * 2, -0.1, 0], [1, 0.6, 1], 1), K(0.12, 0.3, '#fff8e4', [-5 + i * 2, 0.12, 0], 6))
  },

  /** Siegerpodest mit 1, 2, 3 */
  podest: (k) => {
    k.solid.push(B(0.9, 0.9, 0.9, '#ffd23f', [0, 0.45, 0]), B(0.9, 0.6, 0.9, '#c9ced6', [-0.9, 0.3, 0]), B(0.9, 0.4, 0.9, '#c9743f', [0.9, 0.2, 0]))
    k.solid.push(B(0.1, 0.4, 0.03, '#2f2c2a', [0, 0.45, 0.46]), B(0.3, 0.1, 0.03, '#2f2c2a', [-0.9, 0.3, 0.46]), B(0.3, 0.1, 0.03, '#2f2c2a', [-0.9, 0.45, 0.46]), B(0.3, 0.1, 0.03, '#2f2c2a', [0.9, 0.2, 0.46]), B(0.3, 0.1, 0.03, '#2f2c2a', [0.9, 0.33, 0.46]))
    k.solid.push(C(0.35, 0.35, 0.02, '#ffd23f', [0, 1.4, -0.3], 12, [Math.PI / 2, 0, 0]), C(0.04, 0.04, 1.0, IRON, [0, 1.4, -0.3], 5))
  },

  /** Kleines Klötzchen-Auto der Fahrschule */
  spielauto: (k) => {
    k.solid.push(B(1.5, 0.4, 0.9, '#d9534a', [0, 0.45, 0]), B(0.8, 0.4, 0.8, '#ffd23f', [-0.1, 0.85, 0]), B(0.7, 0.3, 0.7, '#59b7ee', [-0.1, 0.9, 0]))
    for (const x of [-0.5, 0.5]) for (const z of [-0.48, 0.48]) k.solid.push(C(0.2, 0.2, 0.12, '#2f2c2a', [x, 0.2, z], 8, [Math.PI / 2, 0, 0]))
    for (let i = 0; i < 4; i++) k.solid.push(C(0.09, 0.09, 0.08, '#d9534a', [-0.55 + i * 0.37, 0.69, 0.25], 8), C(0.09, 0.09, 0.08, '#d9534a', [-0.55 + i * 0.37, 0.69, -0.25], 8))
    k.glow.push(B(0.05, 0.14, 0.2, WARM, [0.76, 0.5, 0.3]), B(0.05, 0.14, 0.2, WARM, [0.76, 0.5, -0.3]))
  },

  /** Ampel aus Klötzchen (grün leuchtet) */
  ampel: (k) => {
    k.solid.push(B(0.2, 0.2, 0.2, '#3f4a5e', [0, 0.1, 0]), C(0.05, 0.05, 2.0, IRON, [0, 1.1, 0], 6), B(0.4, 1.0, 0.3, '#2f2c2a', [0, 2.4, 0]))
    k.solid.push(C(0.12, 0.12, 0.05, '#7a2b2b', [0, 2.75, 0.16], 8, [Math.PI / 2, 0, 0]), C(0.12, 0.12, 0.05, '#8a6a1a', [0, 2.4, 0.16], 8, [Math.PI / 2, 0, 0]))
    k.glow.push(C(0.12, 0.12, 0.05, '#7fdc8a', [0, 2.05, 0.16], 8, [Math.PI / 2, 0, 0]))
  },

  /** Stoppschild */
  stoppschild: (k) => {
    k.solid.push(C(0.04, 0.05, 1.9, IRON, [0, 0.95, 0], 6), C(0.4, 0.4, 0.04, '#d9534a', [0, 2.0, 0], 8, [Math.PI / 2, 0, 0]), B(0.5, 0.1, 0.05, '#fff8e4', [0, 2.0, 0.02]))
  },

  /** Haufen bunter Bausteine */
  bausteine: (k) => {
    const cs = ['#d9534a', '#ffd23f', '#3b8fe3', '#7fdc8a', '#fff8e4']
    for (let i = 0; i < 9; i++) {
      const c = cs[i % cs.length]
      const x = Math.cos(i * 2.4) * 0.6
      const z = Math.sin(i * 2.4) * 0.6
      const y = 0.2 + (i % 3) * 0.3
      k.solid.push(B(0.6, 0.3, 0.3, c, [x, y, z], [0, i * 0.7, 0]))
      for (const dx of [-0.15, 0.15]) k.solid.push(C(0.07, 0.07, 0.08, c, [x + Math.cos(i * 0.7) * dx, y + 0.19, z - Math.sin(i * 0.7) * dx], 8))
    }
  },

  /** Die Concorde auf dem Dach des Museums (hoch über dem Haus) */
  concorde: (k) => {
    const y = 7.6
    const w = '#f4f4f4'
    k.solid.push(C(0.35, 0.5, 7.0, w, [0, y, 0], 10, [Math.PI / 2, 0, 0]), K(0.35, 2.2, w, [0, y, -4.6], 10, [-Math.PI / 2, 0, 0]))
    // Delta-Flügel
    const s = new THREE.Shape()
    s.moveTo(0, -1.5)
    s.lineTo(3.2, 3.2)
    s.lineTo(0, 3.0)
    s.lineTo(-3.2, 3.2)
    s.lineTo(0, -1.5)
    k.solid.push(tint(place(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), { p: [0, y - 0.3, 0], r: [Math.PI / 2, 0, 0] }), w))
    k.solid.push(B(0.12, 1.4, 1.6, w, [0, y + 0.8, 2.6]))
    for (const x of [-1.6, 1.6]) k.solid.push(C(0.25, 0.25, 1.6, '#c9ced6', [x, y - 0.5, 2.2], 8, [Math.PI / 2, 0, 0]))
    k.solid.push(B(0.3, 0.6, 0.3, '#2f2c2a', [0, y - 0.4, -3.3]))
    // Stützen
    for (const [x, z] of [[-1.4, 1.5], [1.4, 1.5], [0, -2.4]]) k.solid.push(C(0.12, 0.16, y - 0.7, IRON, [x, (y - 0.7) / 2, z], 6))
    k.solid.push(B(0.6, 0.3, 0.3, '#3b8fe3', [0, y + 0.2, -1.5]))
  },

  /** U-Boot auf dem Trockenen */
  uboot: (k) => {
    const g = '#5a5f68'
    k.solid.push(C(0.9, 0.9, 5.0, g, [0, 1.2, 0], 12, [Math.PI / 2, 0, 0]), S(0.9, g, [0, 1.2, 2.5], [1, 1, 1.4], 1), S(0.9, g, [0, 1.2, -2.5], [1, 1, 1.2], 1))
    k.solid.push(B(1.0, 1.1, 1.6, g, [0, 2.4, 0.2]), C(0.04, 0.04, 1.0, IRON, [0.2, 3.4, 0.4], 5), B(0.08, 0.08, 1.2, '#2f2c2a', [-0.2, 3.3, 0.2]))
    k.solid.push(tint(place(new THREE.TorusGeometry(0.5, 0.06, 6, 12), { p: [0, 1.2, -3.5] }), IRON))
    for (const z of [-1.4, 0.3, 1.6]) k.solid.push(tint(place(new THREE.TorusGeometry(0.14, 0.03, 4, 10), { p: [0.92, 1.4, z], r: [0, Math.PI / 2, 0] }), '#ffd23f'))
    for (const z of [-1.8, 1.8]) k.solid.push(B(0.5, 0.3, 0.6, '#2f2c2a', [0, 0.15, z]))
    k.solid.push(B(2.0, 0.08, 0.5, WOOD, [-1.6, 0.4, 0.6], [0, 0, 0.35]))
  },

  /** Oldtimer in der Autohalle */
  oldtimer: (k) => {
    k.solid.push(B(2.8, 0.5, 1.3, '#d9534a', [0, 0.55, 0]), B(1.3, 0.55, 1.2, '#d9534a', [-0.4, 1.05, 0]), B(1.2, 0.3, 1.1, '#bfe6f2', [-0.4, 1.1, 0]))
    k.solid.push(C(0.25, 0.25, 0.3, '#c9ced6', [1.4, 0.55, 0], 8, [0, 0, Math.PI / 2]))
    for (const x of [-0.9, 0.9]) for (const z of [-0.7, 0.7]) k.solid.push(C(0.3, 0.3, 0.18, '#2f2c2a', [x, 0.3, z], 10, [Math.PI / 2, 0, 0]), C(0.14, 0.14, 0.2, '#ffd23f', [x, 0.3, z], 8, [Math.PI / 2, 0, 0]))
    k.glow.push(C(0.12, 0.12, 0.05, WARM, [1.42, 0.7, 0.45], 8, [0, 0, Math.PI / 2]), C(0.12, 0.12, 0.05, WARM, [1.42, 0.7, -0.45], 8, [0, 0, Math.PI / 2]))
  },
}

/** Kleines Namensschild für Pflanzen */
function nameSign(k: Kit, x: number, z: number) {
  k.solid.push(B(0.04, 0.5, 0.04, DARKWOOD, [x, 0.25, z]), B(0.44, 0.26, 0.04, '#fff8e4', [x, 0.56, z], [-0.3, 0, 0]), B(0.3, 0.03, 0.045, '#8a6a4a', [x, 0.58, z + 0.005], [-0.3, 0, 0]))
}

/** Fahrrad: zwei Räder, Rahmen, Lenker, Sattel */
function bike(k: Kit, x: number, z: number, lean: number, color: string) {
  const part: Geo[] = []
  for (const wx of [-0.55, 0.55]) part.push(tint(place(new THREE.TorusGeometry(0.34, 0.03, 4, 12), { p: [wx, 0.37, 0] }), '#2f2c2a'), C(0.04, 0.04, 0.06, '#c9ced6', [wx, 0.37, 0], 6, [Math.PI / 2, 0, 0]))
  part.push(B(0.75, 0.05, 0.05, color, [-0.1, 0.78, 0], [0, 0, 0.05]), B(0.62, 0.05, 0.05, color, [-0.24, 0.57, 0], [0, 0, 0.72]), B(0.6, 0.05, 0.05, color, [0.18, 0.56, 0], [0, 0, -0.85]))
  part.push(B(0.05, 0.62, 0.05, color, [0.47, 0.7, 0], [0, 0, 0.28]), B(0.05, 0.5, 0.05, color, [-0.42, 0.62, 0], [0, 0, -0.5]))
  part.push(B(0.06, 0.06, 0.5, '#2f2c2a', [0.38, 1.03, 0]), B(0.26, 0.06, 0.14, '#5a4636', [-0.48, 0.9, 0]))
  for (const g of part) k.solid.push(place(g, { p: [x, 0, z], r: [lean, 0, 0] }))
}

/** Marktbude: Theke, Rückwand, gestreiftes Dach, Lichter an der Dachkante, Ware auf der Theke */
function stall(k: Kit, stripe: string, goods: string[]) {
  const W = 2.9
  const D = 1.9
  k.solid.push(B(W, 0.95, 0.5, WOOD, [0, 0.48, D / 2 - 0.25]), B(W + 0.2, 0.08, 0.7, '#d9a96b', [0, 0.98, D / 2 - 0.22]))
  k.solid.push(B(W, 2.2, 0.1, '#c2925c', [0, 1.1, -D / 2]))
  for (const sx of [-1, 1]) {
    k.solid.push(B(0.1, 2.2, D, '#b98552', [(sx * W) / 2, 1.1, 0]))
    k.solid.push(B(0.13, 2.35, 0.13, DARKWOOD, [(sx * W) / 2, 1.18, D / 2]))
  }
  // gestreiftes Satteldach (First entlang x)
  const n = 8
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? '#fffaf0' : stripe
    const x = -W / 2 - 0.2 + (i + 0.5) * ((W + 0.4) / n)
    for (const sz of [-1, 1]) k.solid.push(B((W + 0.4) / n, 0.07, 1.45, col, [x, 2.62, sz * 0.62], [sz * 0.48, 0, 0]))
  }
  k.solid.push(B(W + 0.44, 0.1, 0.1, DARKWOOD, [0, 2.96, 0]))
  for (let i = 0; i <= 10; i++) k.glow.push(bulb([-W / 2 - 0.15 + (i * (W + 0.3)) / 10, 2.22 - Math.sin((i / 10) * Math.PI) * 0.08, 1.26], i))
  // Schild und Ware
  k.solid.push(B(1.5, 0.36, 0.06, '#fff8e4', [0, 2.05, D / 2 + 0.02]))
  goods.forEach((c, i) => {
    const x = -0.95 + i * 0.95
    k.solid.push(C(0.17, 0.14, 0.24, c, [x, 1.14, D / 2 - 0.2], 9), S(0.14, i % 2 ? '#fff8e4' : '#b9783f', [x + 0.36, 1.12, D / 2 - 0.3], [1, 0.7, 1], 0))
  })
  k.glow.push(B(0.2, 0.26, 0.2, WARM, [W / 2 - 0.3, 1.9, D / 2 - 0.3]))
}

/** Segelboot an der Boje: Rumpf, Mast, Baum mit grauer Persenning (liegt im Wasser) */
function boat(k: Kit, hull: string, stripe: string, buoy = true) {
  const y = -0.45
  const shape = new THREE.Shape()
  shape.moveTo(-1.9, 0)
  shape.quadraticCurveTo(-1.2, 0.72, 0.4, 0.66)
  shape.quadraticCurveTo(1.7, 0.5, 2.3, 0)
  shape.quadraticCurveTo(1.7, -0.5, 0.4, -0.66)
  shape.quadraticCurveTo(-1.2, -0.72, -1.9, 0)
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.62, bevelEnabled: false, curveSegments: 6 })
  k.solid.push(tint(place(g, { p: [0, y - 0.14, 0], r: [-Math.PI / 2, 0, 0] }), hull))
  const g2 = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 6 })
  k.solid.push(tint(place(g2, { p: [0, y + 0.42, 0], r: [-Math.PI / 2, 0, 0], s: [1.03, 1.05, 1] }), stripe))
  k.solid.push(C(0.05, 0.06, 4.6, '#d9c9a3', [0.35, y + 2.9, 0], 6))
  k.solid.push(C(0.04, 0.04, 2.3, '#d9c9a3', [-0.75, y + 1.12, 0], 6, [0, 0, Math.PI / 2]))
  // Persenning über dem Baum
  k.solid.push(prism(2.4, 0.5, 0.95, '#9aa3ad', [-0.7, y + 0.62, 0]))
  // Boje
  if (buoy) k.solid.push(S(0.22, '#ff8a3d', [3.1, y + 0.06, 0.4], 1, 1))
  // ohne Boje heißt: Arons Boot, das fährt – also Segel hoch (Großsegel hinten, Fock vorn)
  if (!buoy) {
    const tri = (pts: [number, number][]) => {
      const sh = new THREE.Shape()
      sh.moveTo(pts[0][0], pts[0][1])
      for (const [x, yy] of pts.slice(1)) sh.lineTo(x, yy)
      sh.closePath()
      return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false })
    }
    k.solid.push(tint(place(tri([[0.28, y + 1.2], [-2.0, y + 1.2], [0.28, y + 4.9]]), { p: [0, 0, -0.025] }), '#fff8e4'))
    k.solid.push(tint(place(tri([[0.45, y + 1.3], [2.05, y + 1.3], [0.45, y + 4.2]]), { p: [0, 0, -0.025] }), '#ff8a3d'))
    k.solid.push(B(0.3, 0.16, 0.05, '#ff4f6d', [0.5, y + 5.2, 0]))
  }
}

function build(defs: PieceDef[], site: Site) {
  const kit: Kit = { solid: [], glow: [] }
  for (const d of defs) {
    const fn = BUILD[d.kind]
    if (!fn) continue
    const part: Kit = { solid: [], glow: [] }
    fn(part)
    // was auf einem Hügel steht, steht auf dessen Höhe
    const at = fromSite(site, d.x, d.z)
    const y = site.q.berg ? bergAt(at.x, at.z) : 0
    for (const g of part.solid) kit.solid.push(place(g, { p: [d.x, y, d.z], r: [0, d.rot ?? 0, 0] }))
    for (const g of part.glow) kit.glow.push(place(g, { p: [d.x, y, d.z], r: [0, d.rot ?? 0, 0] }))
  }
  return { solid: kit.solid.length ? fuse(kit.solid) : null, glow: kit.glow.length ? fuse(kit.glow) : null }
}

let glowMat: THREE.Material | null = null
export const glowMaterial = () => (glowMat ??= applyCurve(new THREE.MeshBasicMaterial({ vertexColors: true })))

/** Alle Kulissen eines Viertels (im Koordinatensystem des Hauses) */
export function Quarter({ site }: { site: Site }) {
  const geo = useMemo(() => build(site.q.pieces, site), [site])
  return (
    <>
      {geo.solid && <mesh geometry={geo.solid} material={toon('#ffffff', { vertexColors: true, season: 'snow' })} castShadow receiveShadow />}
      {geo.glow && <mesh geometry={geo.glow} material={glowMaterial()} />}
    </>
  )
}
