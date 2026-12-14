import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Kleine Werkbank: Formen einfärben und zu einem einzigen Netz verschmelzen.
 * So besteht z. B. ein ganzer Oberkörper mit Jacke, Kragen, Knöpfen aus einem Draw Call.
 */
export type Geo = THREE.BufferGeometry

/** Farbe in die Eckpunkte schreiben; optional Verlauf von unten (dunkler) nach oben */
export function tint(g: Geo, hex: string | number, fade = 0): Geo {
  const c = new THREE.Color(hex)
  const pos = g.getAttribute('position')
  const a = new Float32Array(pos.count * 3)
  let lo = Infinity
  let hi = -Infinity
  if (fade) {
    for (let i = 0; i < pos.count; i++) {
      lo = Math.min(lo, pos.getY(i))
      hi = Math.max(hi, pos.getY(i))
    }
  }
  for (let i = 0; i < pos.count; i++) {
    const k = fade ? 1 - fade * (1 - (pos.getY(i) - lo) / (hi - lo || 1)) : 1
    a[i * 3] = c.r * k
    a[i * 3 + 1] = c.g * k
    a[i * 3 + 2] = c.b * k
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}

/** mehrere eingefärbte Formen zu einem Netz */
export function fuse(parts: Geo[], keepUv = false): Geo {
  const clean = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'color' && !(keepUv && name === 'uv')) g.deleteAttribute(name)
    if (!g.getAttribute('color')) tint(g, '#ffffff')
    return g
  })
  return mergeGeometries(clean)!
}

interface Place {
  p?: [number, number, number]
  r?: [number, number, number]
  s?: [number, number, number] | number
}
const m = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const v = new THREE.Vector3()
const sc = new THREE.Vector3()

/** Form verschieben / drehen / strecken (Reihenfolge: strecken, drehen, verschieben) */
export function place(g: Geo, { p = [0, 0, 0], r = [0, 0, 0], s = 1 }: Place): Geo {
  if (typeof s === 'number') sc.setScalar(s)
  else sc.set(s[0], s[1], s[2])
  m.compose(v.set(p[0], p[1], p[2]), q.setFromEuler(e.set(r[0], r[1], r[2])), sc)
  return g.applyMatrix4(m)
}

/** Feinheit runder Formen: 1 = voll, kleiner = weniger Dreiecke (für Figuren im Hintergrund) */
let detail = 1
export function withDetail<T>(q: number, fn: () => T): T {
  const before = detail
  detail = q
  try {
    return fn()
  } finally {
    detail = before
  }
}
const seg = (n: number, min = 5) => (detail === 1 ? n : Math.max(min, Math.round(n * detail)))

export const ball = (r: number, w = 16, h = 12) => new THREE.SphereGeometry(r, seg(w, 6), seg(h, 4))
export const tube = (r0: number, r1: number, h: number, n = 10) => new THREE.CylinderGeometry(r0, r1, h, seg(n))
export const pill = (r: number, len: number, seg = 10) => new THREE.CapsuleGeometry(r, len, 5, seg)
export const ring = (r: number, t: number, n = 18, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, seg(8, 4), seg(n, 8), arc)
/** Kasten mit runden Kanten; je kleiner die Rundung, desto weniger Flächen braucht sie (spart viele Dreiecke) */
export const box = (w: number, h: number, d: number, r = 0.03, n?: number) => {
  const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01)
  return new RoundedBoxGeometry(w, h, d, n ?? (rr <= 0.02 ? 1 : rr <= 0.05 ? 2 : 3), rr)
}
export const cone = (r: number, h: number, seg = 10) => new THREE.ConeGeometry(r, h, seg)
/** Drehkörper aus [Radius, Höhe]-Punkten */
export const lathe = (pts: [number, number][], n = 24) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg(n, 8),
  )

/** Textur-Koordinaten strecken (wie oft das Bild über die Form läuft) */
export function uvScale(g: Geo, su: number, sv: number): Geo {
  const uv = g.getAttribute('uv')
  if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  return g
}
