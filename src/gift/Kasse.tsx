import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { HOME } from './config'
import { ball, box, cone, fuse, lathe, place, tint, tube, type Geo } from './geo'
import { BOARD, BOAT, COOP, CRATE, GOAL, JAR, PLAN_SPOTS, POOL, TRACK, TRAMP, eggReady } from './plans'
import { BUILD, type Kit } from './Quarters'
import { OAK } from './world'
import { spiel } from './story'
import { useGift } from './store'
import { heightAt } from './world'

/**
 * Alles Sichtbare rund um die Reisekasse: Brett und Glas in der Wohnung, Tauschkiste vor dem Haus
 * und die Dinge, die durch erfüllte Pläne dazukommen (je ein Netz, damit es bei wenigen Zeichenaufrufen bleibt).
 */

const WOOD = '#c98b4a'
const WOOD_D = '#a8713f'
const CREAM = '#fff8e4'
const CORAL = '#ff6f88'
const GOLD = '#ffd23f'
const NOTE = ['#fffdf3', '#ffe3ea', '#dcefff', '#fff3c4', '#e3f6d8', '#ffe9d1']

const solid = () => toon('#ffffff', { vertexColors: true })

/** Formen um einen Punkt drehen und dorthin schieben */
function at(parts: Geo[], x: number, z: number, rot = 0, y = 0): Geo[] {
  return parts.map((g) => place(g, { p: [x, y, z], r: [0, rot, 0] }))
}

function boardGeo(done: string[]): Geo[] {
  const parts: Geo[] = [
    // Staffelei
    tint(place(tube(0.035, 0.04, 2.0, 6), { p: [-0.5, 1.0, -0.12], r: [0.14, 0, 0.06] }), WOOD_D),
    tint(place(tube(0.035, 0.04, 2.0, 6), { p: [0.5, 1.0, -0.12], r: [0.14, 0, -0.06] }), WOOD_D),
    tint(place(tube(0.03, 0.035, 1.9, 6), { p: [0, 0.95, -0.42], r: [-0.3, 0, 0] }), WOOD_D),
    // Rahmen und Kork
    tint(place(box(1.3, 0.98, 0.07, 0.03), { p: [0, 1.5, 0] }), WOOD),
    tint(place(box(1.16, 0.84, 0.05, 0.02), { p: [0, 1.5, 0.025] }), '#d9b98a'),
    // Schild oben
    tint(place(box(0.8, 0.17, 0.05, 0.03), { p: [0, 2.06, 0.01], r: [0, 0, -0.03] }), '#ff8a3d'),
  ]
  const rows = Math.ceil(spiel.kasse.plaene.length / 3)
  spiel.kasse.plaene.forEach((p, i) => {
    const col = i % 3
    const row = Math.floor(i / 3)
    const x = -0.37 + col * 0.37
    // drei Reihen passen aufs Brett, wenn die Zettel etwas kleiner sind
    const step = Math.min(0.4, 0.8 / rows)
    const size = Math.min(0.3, step - 0.03)
    const y = 1.5 + (step * (rows - 1)) / 2 - row * step
    const ok = done.includes(p.id)
    parts.push(tint(place(box(size, size, 0.012, 0.004), { p: [x, y, 0.06], r: [0, 0, ((i * 7) % 5) * 0.05 - 0.1] }), NOTE[i % NOTE.length]))
    // Nadel; erfüllt: ein Herz statt der Nadel
    parts.push(tint(place(ball(ok ? 0.05 : 0.026, 8, 6), { p: [x, y + (ok ? 0 : size * 0.36), 0.075], s: ok ? [1, 1, 0.5] : 1 }), ok ? '#ff4f6d' : '#3b8fe3'))
  })
  return parts
}

function jarStand(fill: number): Geo[] {
  return [
    // Hocker
    tint(place(tube(0.3, 0.26, 0.07, 14), { p: [0, 0.53, 0] }), WOOD),
    ...[0, 1, 2].map((i) => tint(place(tube(0.03, 0.035, 0.52, 6), { p: [Math.cos(i * 2.1) * 0.19, 0.26, Math.sin(i * 2.1) * 0.19] }), WOOD_D)),
    // Taler im Glas und der Deckel
    tint(place(tube(0.165, 0.165, 0.02 + fill * 0.3, 14), { p: [0, 0.58 + (0.02 + fill * 0.3) / 2, 0] }), GOLD),
    tint(place(tube(0.15, 0.15, 0.06, 14), { p: [0, 1.03, 0] }), CORAL),
  ]
}

const PLAN_GEO: Record<string, () => Geo[]> = {
  chips: () => [
    // niedriges Tischchen mit Chips-Schale und zwei Gläsern
    tint(place(box(0.9, 0.07, 0.55, 0.03), { p: [0, 0.3, 0] }), WOOD),
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => tint(place(tube(0.03, 0.03, 0.28, 6), { p: [sx * 0.38, 0.14, sz * 0.2] }), WOOD_D))),
    tint(
      place(
        lathe(
          [
            [0.08, 0],
            [0.2, 0.1],
            [0.22, 0.16],
          ],
          12,
        ),
        { p: [-0.12, 0.34, 0] },
      ),
      CORAL,
    ),
    tint(place(ball(0.17, 8, 6), { p: [-0.12, 0.47, 0], s: [1, 0.45, 1] }), GOLD),
    tint(place(ball(0.06, 6, 4), { p: [-0.05, 0.53, 0.05], s: [1.2, 0.4, 1] }), '#ffe07a'),
    tint(place(tube(0.05, 0.04, 0.13, 8), { p: [0.24, 0.4, -0.1] }), '#bfe6ff'),
    tint(place(tube(0.05, 0.04, 0.13, 8), { p: [0.3, 0.4, 0.1] }), '#bfe6ff'),
  ],
  kakao: () => [
    // Tablett mit Kakaodose und zwei Tassen
    tint(place(box(0.62, 0.03, 0.34, 0.012), { p: [0, 0.015, 0] }), WOOD_D),
    tint(place(tube(0.09, 0.09, 0.22, 10), { p: [-0.2, 0.14, -0.04] }), '#7a4a2a'),
    tint(place(tube(0.095, 0.095, 0.03, 10), { p: [-0.2, 0.26, -0.04] }), GOLD),
    tint(place(tube(0.075, 0.06, 0.12, 10), { p: [0.03, 0.09, 0.04] }), CREAM),
    tint(place(tube(0.062, 0.062, 0.01, 10), { p: [0.03, 0.15, 0.04] }), '#7a4a2a'),
    tint(place(tube(0.075, 0.06, 0.12, 10), { p: [0.21, 0.09, -0.02] }), CORAL),
    tint(place(tube(0.062, 0.062, 0.01, 10), { p: [0.21, 0.15, -0.02] }), '#7a4a2a'),
  ],
  stange: () => [
    tint(place(tube(0.36, 0.4, 0.05, 18), { p: [0, 0.025, 0] }), '#8a8f96'),
    tint(place(tube(0.035, 0.035, 3.3, 10), { p: [0, 1.65, 0] }), '#dfe5ec'),
    tint(place(ball(0.07, 8, 6), { p: [0, 3.32, 0] }), '#ffd23f'),
  ],
  balkon: () => {
    // zwei Blumenkästen am Geländer, darüber eine kleine Lichterkette
    const parts: Geo[] = []
    const cols = ['#ff4f6d', '#ffd23f', '#b79cff', '#ffffff', '#ff8a3d']
    for (const z of [-0.5, 0.5]) {
      parts.push(tint(place(box(0.24, 0.2, 0.86, 0.03), { p: [-0.1, 1.0, z] }), '#e08a5b'))
      for (let i = 0; i < 5; i++) {
        parts.push(tint(place(ball(0.1, 6, 4), { p: [-0.1 + (i % 2) * 0.06, 1.2 + (i % 3) * 0.04, z - 0.32 + i * 0.16] }), cols[(i + (z > 0 ? 2 : 0)) % cols.length]))
        parts.push(tint(place(ball(0.09, 6, 4), { p: [-0.02, 1.12, z - 0.34 + i * 0.17], s: [1, 0.7, 1] }), '#5fb06a'))
      }
    }
    for (const z of [-2.2, 1.6]) parts.push(tint(place(tube(0.025, 0.03, 1.5, 6), { p: [-0.14, 1.85, z] }), '#4a6355'))
    for (let i = 0; i <= 9; i++) {
      const t = i / 9
      parts.push(tint(place(ball(0.07, 6, 4), { p: [-0.14, 2.55 - Math.sin(t * Math.PI) * 0.35, -2.2 + t * 3.8] }), cols[i % cols.length]))
    }
    return parts
  },
  musikzimmer: () => [
    // Keyboard auf dem Ständer, Mikrofon, kleiner Verstärker
    tint(place(tube(0.025, 0.025, 1.3, 6), { p: [0, 0.42, 0], r: [0.75, 0, 0] }), '#3a3f47'),
    tint(place(tube(0.025, 0.025, 1.3, 6), { p: [0, 0.42, 0], r: [-0.75, 0, 0] }), '#3a3f47'),
    tint(place(box(0.36, 0.09, 1.25, 0.02), { p: [0, 0.88, 0] }), '#2f2c2a'),
    tint(place(box(0.2, 0.025, 1.15, 0.005), { p: [0.06, 0.935, 0] }), '#fffdf3'),
    ...[-0.45, -0.3, -0.1, 0.05, 0.2, 0.4].map((z) => tint(place(box(0.11, 0.03, 0.045, 0.005), { p: [0.02, 0.95, z] }), '#2f2c2a')),
    tint(place(ball(0.03, 6, 4), { p: [-0.12, 0.94, 0.5] }), '#ff4f6d'),
    tint(place(tube(0.16, 0.18, 0.03, 10), { p: [0.2, 0.015, -0.9] }), '#3a3f47'),
    tint(place(tube(0.018, 0.018, 1.45, 6), { p: [0.2, 0.74, -0.9] }), '#8a8f96'),
    tint(place(ball(0.06, 8, 6), { p: [0.27, 1.5, -0.9] }), '#3a3f47'),
    tint(place(box(0.42, 0.46, 0.5, 0.03), { p: [-0.08, 0.23, 0.98] }), '#3a2c28'),
    tint(place(box(0.02, 0.34, 0.4, 0.005), { p: [0.135, 0.23, 0.98] }), '#e9c877'),
    tint(place(ball(0.035, 6, 4), { p: [-0.08, 0.48, 0.85] }), GOLD),
    // Notenblatt an der Wand
    tint(place(box(0.02, 0.5, 0.38, 0.004), { p: [-0.36, 1.9, -0.1] }), '#fffdf3'),
    ...[0, 1, 2].map((i) => tint(place(box(0.022, 0.02, 0.3, 0.002), { p: [-0.355, 2.02 - i * 0.12, -0.1] }), '#2f2c2a')),
  ],
  zuerich: () => [
    // Umzugskartons mit kleinem Schweizer Kreuz, obenauf der Schlüssel
    tint(place(box(0.72, 0.5, 0.56, 0.02), { p: [0, 0.25, 0] }), '#d2a56d'),
    tint(place(box(0.74, 0.06, 0.12, 0.01), { p: [0, 0.48, 0] }), '#f1e6cf'),
    tint(place(box(0.56, 0.42, 0.46, 0.02), { p: [0.04, 0.71, -0.02], r: [0, 0.3, 0] }), '#c9975c'),
    tint(place(box(0.5, 0.36, 0.44, 0.02), { p: [-0.62, 0.18, 0.2], r: [0, -0.35, 0] }), '#dcb27c'),
    tint(place(box(0.2, 0.2, 0.012, 0.004), { p: [-0.12, 0.27, 0.285] }), '#e8564a'),
    tint(place(box(0.13, 0.04, 0.014, 0.002), { p: [-0.12, 0.27, 0.29] }), '#ffffff'),
    tint(place(box(0.04, 0.13, 0.014, 0.002), { p: [-0.12, 0.27, 0.29] }), '#ffffff'),
    tint(place(tube(0.06, 0.06, 0.015, 10), { p: [0.0, 0.935, 0.02] }), GOLD),
    tint(place(box(0.16, 0.014, 0.03, 0.004), { p: [0.12, 0.935, 0.02] }), GOLD),
    tint(place(ball(0.03, 6, 4), { p: [0.3, 0.6, 0.29], s: [1, 1, 0.3] }), '#ff4f6d'),
  ],
  weltreise: () => [
    // Koffer mit Aufklebern, obenauf ein Strohhut
    tint(place(box(0.78, 0.5, 0.3, 0.06), { p: [0, 0.27, 0] }), WOOD),
    tint(place(box(0.8, 0.07, 0.32, 0.02), { p: [0, 0.27, 0] }), WOOD_D),
    tint(place(box(0.09, 0.09, 0.02, 0.01), { p: [0, 0.3, 0.16] }), GOLD),
    tint(place(tube(0.012, 0.012, 0.22, 5), { p: [0, 0.57, 0], r: [0, 0, Math.PI / 2] }), WOOD_D),
    tint(place(ball(0.07, 8, 6), { p: [-0.22, 0.4, 0.155], s: [1, 1, 0.2] }), '#ff4f6d'),
    tint(place(box(0.13, 0.09, 0.012, 0.005), { p: [0.2, 0.16, 0.155], r: [0, 0, 0.2] }), '#69c3ee'),
    tint(place(tube(0.23, 0.23, 0.015, 14), { p: [0.12, 0.53, 0] }), '#f3dca0'),
    tint(place(ball(0.12, 10, 6), { p: [0.12, 0.55, 0], s: [1, 0.7, 1] }), '#f3dca0'),
    tint(place(tube(0.123, 0.123, 0.03, 14), { p: [0.12, 0.56, 0] }), CORAL),
  ],
}

/** in der Wohnung: Brett, Glas und was die erfüllten Pläne bringen */
export function HomePlans() {
  const plans = useGift((s) => s.plans)
  const taler = useGift((s) => s.taler)
  const level = Math.round(Math.min(1, taler / 120) * 12)
  const geo = useMemo(() => {
    const parts: Geo[] = [...at(boardGeo(plans), BOARD.x, BOARD.z, BOARD.rot), ...at(jarStand(level / 12), JAR.x, JAR.z)]
    for (const id of plans) {
      const sp = PLAN_SPOTS[id]
      const build = PLAN_GEO[id]
      if (!sp?.home || !build) continue
      // die Kakao-Ecke steht auf dem Sideboard
      parts.push(...at(build(), sp.x - HOME.x, sp.z - HOME.z, id === 'weltreise' ? 0.25 : 0, id === 'kakao' ? 0.92 : 0))
    }
    return fuse(parts)
  }, [plans, level])
  const glass = useMemo(() => toon('#cfeaff', { transparent: true, opacity: 0.38, depthWrite: false }), [])
  return (
    <>
      <mesh geometry={geo} material={solid()} castShadow receiveShadow />
      <mesh material={glass} position={[JAR.x, 0.79, JAR.z]}>
        <cylinderGeometry args={[0.2, 0.2, 0.44, 16]} />
      </mesh>
    </>
  )
}

// ---------------------------------------------------------------- draußen

function crateGeo(): Geo[] {
  const parts: Geo[] = [tint(place(box(1.0, 0.62, 0.7, 0.04), { p: [0, 0.33, 0] }), WOOD)]
  // Latten und offener Deckel
  for (const y of [0.16, 0.33, 0.5]) parts.push(tint(place(box(1.03, 0.035, 0.73, 0.01), { p: [0, y, 0] }), WOOD_D))
  parts.push(tint(place(box(1.02, 0.06, 0.72, 0.02), { p: [0, 0.92, -0.42], r: [-1.05, 0, 0] }), WOOD))
  // was schon drin liegt
  parts.push(tint(place(ball(0.14, 8, 6), { p: [-0.25, 0.66, 0.05] }), '#e8564a'))
  parts.push(tint(place(ball(0.12, 8, 6), { p: [0.05, 0.66, -0.1], s: [1.2, 0.6, 1] }), '#f4d9b0'))
  parts.push(tint(place(ball(0.11, 8, 6), { p: [0.3, 0.66, 0.1] }), '#7fd9c4'))
  // Schild mit Taler
  parts.push(tint(place(tube(0.035, 0.04, 1.25, 6), { p: [0.78, 0.62, 0] }), WOOD_D))
  parts.push(tint(place(box(0.5, 0.42, 0.05, 0.03), { p: [0.78, 1.32, 0] }), CREAM))
  parts.push(tint(place(tube(0.13, 0.13, 0.03, 16), { p: [0.78, 1.32, 0.04], r: [Math.PI / 2, 0, 0] }), GOLD))
  parts.push(tint(place(ball(0.05, 8, 6), { p: [0.78, 1.32, 0.06], s: [1, 1, 0.4] }), '#ff4f6d'))
  return parts
}

function coopGeo(): Geo[] {
  return [
    // Häuschen auf Stelzen mit Rampe
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => tint(place(tube(0.05, 0.06, 0.45, 6), { p: [sx * 0.6, 0.22, sz * 0.42] }), WOOD_D))),
    tint(place(box(1.5, 0.9, 1.1, 0.05), { p: [0, 0.9, 0] }), '#f6e2b8'),
    tint(place(cone(1.15, 0.62, 4), { p: [0, 1.66, 0], r: [0, Math.PI / 4, 0], s: [1.05, 1, 0.8] }), '#ff6f88'),
    tint(place(box(0.34, 0.42, 0.04, 0.03), { p: [0.2, 0.75, 0.56] }), '#7a5a40'),
    tint(place(box(0.3, 0.04, 0.8, 0.01), { p: [0.2, 0.28, 0.95], r: [0.55, 0, 0] }), WOOD),
    tint(place(ball(0.09, 8, 6), { p: [-0.35, 1.05, 0.56], s: [1, 1, 0.3] }), '#ff4f6d'),
    // Nest
    tint(place(tube(0.32, 0.26, 0.12, 12), { p: [-1.15, 0.06, 0.55] }), '#e9c877'),
  ]
}

function henGeo(): Geo {
  return fuse([
    tint(place(ball(0.2, 10, 8), { p: [0, 0.25, 0], s: [0.85, 0.85, 1.15] }), '#ffffff'),
    tint(place(ball(0.12, 8, 6), { p: [0, 0.46, 0.17] }), '#ffffff'),
    tint(place(cone(0.05, 0.11, 5), { p: [0, 0.45, 0.31], r: [Math.PI / 2, 0, 0] }), '#ff8a3d'),
    tint(place(ball(0.055, 6, 4), { p: [0, 0.58, 0.16], s: [0.5, 1, 1.3] }), '#e8564a'),
    tint(place(cone(0.1, 0.22, 5), { p: [0, 0.36, -0.24], r: [-0.9, 0, 0], s: [1, 1, 0.5] }), '#f1e6d2'),
    tint(place(tube(0.015, 0.015, 0.14, 4), { p: [-0.06, 0.07, 0] }), '#ff8a3d'),
    tint(place(tube(0.015, 0.015, 0.14, 4), { p: [0.06, 0.07, 0] }), '#ff8a3d'),
  ])
}

function boatGeo(): Geo[] {
  return [
    // Rumpf
    tint(place(ball(1, 14, 8), { p: [0, 0.1, 0], s: [0.75, 0.42, 1.9] }), WOOD),
    tint(place(box(1.1, 0.08, 2.9, 0.03), { p: [0, 0.34, 0] }), '#e0a85e'),
    tint(place(box(1.52, 0.1, 3.5, 0.04), { p: [0, 0.3, 0] }), CREAM),
    // Mast und Baum
    tint(place(tube(0.045, 0.06, 4.0, 8), { p: [0, 2.3, 0.3] }), WOOD_D),
    tint(place(tube(0.03, 0.03, 1.7, 6), { p: [0, 0.9, -0.55], r: [Math.PI / 2, 0, 0] }), WOOD_D),
    // Segel: groß und cremefarben, vorn ein kleines in Koralle
    tint(place(cone(1.0, 3.1, 3), { p: [0, 2.55, -0.5], r: [0, Math.PI / 2, 0], s: [0.04, 1, 1.05] }), CREAM),
    tint(place(cone(0.75, 2.5, 3), { p: [0, 2.2, 1.0], r: [0, -Math.PI / 2, 0], s: [0.04, 1, 1.0] }), CORAL),
    tint(place(cone(0.14, 0.3, 3), { p: [0.1, 4.4, 0.3], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.1] }), '#ff4f6d'),
  ]
}

const dummy = new THREE.Object3D()
const HENS = 3

/** eine Kulisse aus Quarters.tsx als Teile holen */
function piece(kind: string): Geo[] {
  const k: Kit = { solid: [], glow: [] }
  BUILD[kind]?.(k)
  return k.solid
}

/** Trampolin: Ring auf Beinen, schwarze Matte */
function trampGeo(): Geo[] {
  const parts: Geo[] = [
    tint(place(new THREE.TorusGeometry(1.3, 0.09, 6, 18), { p: [0, 0.75, 0], r: [Math.PI / 2, 0, 0] }), '#3b8fe3'),
    tint(place(new THREE.CylinderGeometry(1.22, 1.22, 0.05, 18), { p: [0, 0.72, 0] }), '#2f2c2a'),
  ]
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    parts.push(tint(place(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6), { p: [Math.cos(a) * 1.2, 0.36, Math.sin(a) * 1.2] }), '#4a4f58'))
  }
  return parts
}
/** Baumhaus: Plattform mit Hütte oben in der Eiche, Leiter am Stamm */
function treehouseGeo(): Geo[] {
  const WOOD = '#b98552'
  const y = 3.3
  const parts: Geo[] = [
    tint(place(box(3.0, 0.16, 2.6), { p: [0, y, 0] }), WOOD),
    tint(place(box(2.0, 1.4, 1.8), { p: [0, y + 0.78, -0.2] }), '#d9b56a'),
    tint(place(cone(1.7, 0.9, 4), { p: [0, y + 1.9, -0.2], r: [0, Math.PI / 4, 0] }), '#d9534a'),
    tint(place(box(0.6, 0.8, 0.06), { p: [0, y + 0.5, 0.72] }), '#5a3d2c'),
    tint(place(box(0.5, 0.5, 0.06), { p: [0.9, y + 0.9, 0.72] }), '#bfe6f2'),
  ]
  for (const x of [-1.4, 1.4]) for (const z of [-1.2, 1.2]) parts.push(tint(place(box(0.08, 0.7, 0.08), { p: [x, y + 0.42, z] }), WOOD))
  for (const x of [-1.4, 1.4]) parts.push(tint(place(box(2.8, 0.06, 0.06), { p: [0, y + 0.78, x * 0.86] }), WOOD))
  // Leiter
  for (const x of [-0.25, 0.25]) parts.push(tint(place(box(0.06, y, 0.06), { p: [x, y / 2, 1.5], r: [0.2, 0, 0] }), WOOD))
  for (let i = 1; i < 8; i++) parts.push(tint(place(box(0.5, 0.05, 0.05), { p: [0, i * 0.42, 1.5 + (y / 2 - i * 0.42) * 0.2] }), WOOD))
  return parts
}
/** Pool: blaue Fläche mit hellem Rand und einer Leiter */
function poolGeo(): Geo[] {
  return [
    tint(place(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 20), { p: [0, 0.15, 0], s: [1, 1, 0.75] }), '#f4f1ea'),
    tint(place(new THREE.CylinderGeometry(2.1, 2.1, 0.06, 20), { p: [0, 0.3, 0], s: [1, 1, 0.75] }), '#59b7ee'),
    tint(place(box(0.05, 0.9, 0.05), { p: [2.0, 0.6, 0.3] }), '#c9ced6'),
    tint(place(box(0.05, 0.9, 0.05), { p: [2.0, 0.6, -0.3] }), '#c9ced6'),
    tint(place(box(0.05, 0.05, 0.6), { p: [2.0, 0.95, 0] }), '#c9ced6'),
    tint(place(ball(0.3, 8, 6), { p: [-0.8, 0.4, 0.4] }), '#ffd23f'),
  ]
}
/** Rennbahn: Startbogen mit Flagge und Pylonen drumherum */
function trackGeo(): Geo[] {
  const parts: Geo[] = [
    tint(place(box(0.14, 2.6, 0.14), { p: [-1.6, 1.3, 0] }), '#d9534a'),
    tint(place(box(0.14, 2.6, 0.14), { p: [1.6, 1.3, 0] }), '#d9534a'),
    tint(place(box(3.5, 0.5, 0.12), { p: [0, 2.5, 0] }), '#fff8e4'),
  ]
  for (let i = 0; i < 7; i++) parts.push(tint(place(box(0.5, 0.42, 0.13), { p: [-1.5 + i * 0.5, 2.5, 0.01] }), i % 2 ? '#2f2c2a' : '#fff8e4'))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    parts.push(tint(place(cone(0.22, 0.5, 8), { p: [Math.cos(a) * 5.5, 0.25, Math.sin(a) * 3.6 + 3.6] }), i % 2 ? '#ff8a3d' : '#fff8e4'))
  }
  return parts
}

/** vor dem Haus die Tauschkiste; dazu Hühner und Segelboot, wenn die Pläne erfüllt sind */
export function IslandPlans() {
  const plans = useGift((s) => s.plans)
  const hens = useRef<THREE.InstancedMesh>(null)
  const boat = useRef<THREE.Mesh>(null)
  const eggs = useRef<THREE.Mesh>(null)
  const hasHens = plans.includes('huehner')
  const hasBoat = plans.includes('segelboot')
  const geo = useMemo(() => {
    const parts = at(crateGeo(), CRATE.x, CRATE.z, -0.35, heightAt(CRATE.x, CRATE.z))
    if (hasHens) parts.push(...at(coopGeo(), COOP.x, COOP.z, COOP.rot, heightAt(COOP.x, COOP.z)))
    if (plans.includes('tor')) parts.push(...at(piece('tor'), GOAL.x, GOAL.z, GOAL.rot, heightAt(GOAL.x, GOAL.z)))
    if (plans.includes('trampolin')) parts.push(...at(trampGeo(), TRAMP.x, TRAMP.z, 0, heightAt(TRAMP.x, TRAMP.z)))
    if (plans.includes('baumhaus')) parts.push(...at(treehouseGeo(), OAK.x, OAK.z, OAK.rot, heightAt(OAK.x, OAK.z)))
    if (plans.includes('pool')) parts.push(...at(poolGeo(), POOL.x, POOL.z, 0.3, heightAt(POOL.x, POOL.z)))
    if (plans.includes('rennbahn')) parts.push(...at(trackGeo(), TRACK.x, TRACK.z, TRACK.rot, heightAt(TRACK.x, TRACK.z)))
    return fuse(parts)
  }, [hasHens, plans])
  const hen = useMemo(() => henGeo(), [])
  const sail = useMemo(() => fuse(boatGeo()), [])
  const eggGeo = useMemo(() => fuse([-0.08, 0.08].map((x, i) => tint(place(ball(0.075, 8, 6), { p: [x, 0.16, i * 0.05], s: [1, 1.25, 1] }), '#fff3df'))), [])
  const nest = useMemo(() => {
    const c = Math.cos(COOP.rot)
    const s = Math.sin(COOP.rot)
    const x = COOP.x - 1.15 * c + 0.55 * s
    const z = COOP.z + 1.15 * s + 0.55 * c
    return [x, heightAt(x, z), z] as [number, number, number]
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const m = hens.current
    if (m) {
      for (let i = 0; i < HENS; i++) {
        // gemächliche Runden ums Häuschen, mit Pausen zum Picken
        const a = t * (0.16 + i * 0.03) * (i % 2 ? -1 : 1) + i * 2.2
        const r = 1.9 + i * 0.45 + Math.sin(t * 0.4 + i) * 0.25
        const x = COOP.x + Math.cos(a) * r
        const z = COOP.z + Math.sin(a) * r
        const peck = Math.max(0, Math.sin(t * 0.9 + i * 1.7) - 0.55) * 2.2
        dummy.position.set(x, heightAt(x, z) + Math.abs(Math.sin(t * 7 + i)) * 0.03, z)
        dummy.rotation.set(peck * 0.5, -a + (i % 2 ? Math.PI : 0), 0)
        dummy.scale.setScalar(0.95 + i * 0.08)
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
      }
      m.instanceMatrix.needsUpdate = true
    }
    if (boat.current) {
      boat.current.position.y = -0.32 + Math.sin(t * 1.2) * 0.07
      boat.current.rotation.z = Math.sin(t * 0.9) * 0.04
      boat.current.rotation.x = Math.sin(t * 0.7 + 1) * 0.025
    }
    if (eggs.current) eggs.current.visible = eggReady()
  })
  return (
    <>
      <mesh geometry={geo} material={solid()} castShadow receiveShadow />
      {hasHens && <instancedMesh ref={hens} args={[hen, solid(), HENS]} frustumCulled={false} castShadow />}
      {hasHens && <mesh ref={eggs} geometry={eggGeo} material={solid()} position={nest} />}
      {hasBoat && <mesh ref={boat} geometry={sail} material={toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide })} position={[BOAT.x, -0.32, BOAT.z]} rotation-y={0.12} castShadow />}
    </>
  )
}
