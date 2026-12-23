import { useFrame } from '@react-three/fiber'
import { HomePlans } from './Kasse'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { frameSlot, roomFrames } from './actions'
import { FLAT, HOME } from './config'
import { fuse, place, tint } from './geo'
import { B, C, DARKWOOD, IRON, K, S, WOOD, glowMaterial, lights, type Kit } from './Quarters'
import { runtime } from './runtime'
import { heartGeometry } from './shapes'
import { photoUrl } from './story'
import { useGift } from './store'
import { HOME_SPOTS, memorySpots, roomOfMemory, roomSpot, siteById } from './world'

/** Bilderrahmen an der Rückwand: zeigt ein Foto (oder ein Herz, solange das Foto fehlt) */
export function Frame({ file, index }: { file?: string; index: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    if (!file) return
    let alive = true
    let loaded: THREE.Texture | null = null
    new THREE.TextureLoader().load(
      photoUrl(file),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        // Ausschnitt in der Mitte, passend zum Rahmen (1.05 × 0.72)
        const img = t.image as { width: number; height: number }
        const want = 1.05 / 0.72
        const have = img.width / img.height
        if (have > want) {
          t.repeat.set(want / have, 1)
          t.offset.set((1 - want / have) / 2, 0)
        } else {
          t.repeat.set(1, have / want)
          t.offset.set(0, (1 - have / want) * 0.62)
        }
        loaded = t
        if (alive) setTex(t)
        else t.dispose()
      },
      undefined,
      () => undefined,
    )
    return () => {
      alive = false
      loaded?.dispose()
    }
  }, [file])
  const f = frameSlot(index)
  const tilt = ((index * 37) % 7) / 7 - 0.5
  return (
    <group position={[f.x - HOME.x, f.y, f.z - HOME.z]} rotation-z={tilt * 0.12}>
      <mesh material={toon('#ffffff')} castShadow>
        <boxGeometry args={[1.25, 1.0, 0.08]} />
      </mesh>
      {tex ? (
        <mesh position={[0, 0.06, 0.045]}>
          <planeGeometry args={[1.05, 0.72]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      ) : (
        <>
          <mesh position={[0, 0.06, 0.045]} material={flat('#ffe3ea')}>
            <planeGeometry args={[1.05, 0.72]} />
          </mesh>
          <mesh geometry={heartGeometry()} material={flat(PALETTE.koralle)} position={[0, 0.06, 0.07]} scale={[0.4, 0.4, 0.1]} />
        </>
      )}
    </group>
  )
}

// ---------------------------------------------------------------- Einrichtungen

interface Theme {
  floor: string
  floor2: string
  pattern: 'dielen' | 'kacheln'
  wall: string
  side: string
  /** Farbe der unteren Wandverkleidung (oder keine) */
  sockel?: string
  rug?: string
  /** eigene Wände und Böden (die Wohnung hat mehrere Zimmer) */
  shell?: (k: Kit) => void
  build: (k: Kit) => void
}

const chair = (k: Kit, x: number, z: number, rot: number, color: string) => {
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  k.solid.push(C(0.3, 0.3, 0.08, color, [x, 0.55, z], 10), C(0.04, 0.04, 0.55, DARKWOOD, [x, 0.27, z], 6), C(0.22, 0.26, 0.05, DARKWOOD, [x, 0.03, z], 8))
  k.solid.push(B(0.56, 0.6, 0.07, color, [x - s * 0.28, 0.95, z - c * 0.28], [0, rot, 0]))
}

const plant = (k: Kit, x: number, z: number, h = 1) => {
  k.solid.push(C(0.36, 0.26, 0.6, '#e08a5b', [x, 0.3, z], 10))
  k.solid.push(S(0.52 * h, '#5fb06a', [x, 1.1 * h, z]), S(0.36 * h, '#4fa05c', [x + 0.3, 0.85 * h, z + 0.1]), S(0.38 * h, '#6fbf5a', [x - 0.26, 0.9 * h, z - 0.1]))
}

const floorLamp = (k: Kit, x: number, z: number) => {
  k.solid.push(C(0.3, 0.34, 0.12, DARKWOOD, [x, 0.06, z], 10), C(0.05, 0.05, 1.8, DARKWOOD, [x, 0.95, z], 6))
  k.glow.push(C(0.26, 0.42, 0.5, '#ffe39a', [x, 1.95, z], 12))
}

const sofa = (k: Kit, x: number, z: number, color: string, dark: string) => {
  k.solid.push(B(2.6, 0.5, 1.0, color, [x, 0.35, z]), B(2.6, 0.9, 0.36, dark, [x, 0.75, z - 0.36]))
  for (const sx of [-1, 1]) k.solid.push(B(0.36, 0.6, 1.0, dark, [x + sx * 1.24, 0.58, z]))
  k.solid.push(B(0.56, 0.48, 0.24, PALETTE.gold, [x - 0.6, 0.8, z - 0.1], [-0.3, 0, 0]), B(0.56, 0.48, 0.24, PALETTE.koralle, [x + 0.5, 0.8, z - 0.1], [-0.3, 0, 0]))
}

/** die riesige Couch: breit, mit Liegefläche rechts und vielen Kissen */
const bigCouch = (k: Kit, color: string, dark: string) => {
  k.solid.push(B(3.3, 0.5, 1.05, color, [-1.0, 0.35, -2.45]), B(3.3, 0.95, 0.36, dark, [-1.0, 0.78, -2.83]))
  k.solid.push(B(0.34, 0.62, 1.05, dark, [-2.72, 0.58, -2.45]), B(1.05, 0.5, 1.5, color, [0.12, 0.35, -1.3]), B(0.3, 0.62, 2.5, dark, [0.74, 0.58, -1.75]))
  ;[
    [PALETTE.gold, -2.1, 0],
    [PALETTE.koralle, -1.35, 0.1],
    ['#fff3d6', -0.55, -0.08],
    ['#b79cff', 0.2, 0.06],
  ].forEach(([c, x, tilt]) => k.solid.push(B(0.56, 0.48, 0.24, c as string, [x as number, 0.84, -2.55], [-0.3, 0, tilt as number])))
  // Decke über der Liegefläche
  k.solid.push(B(0.95, 0.08, 1.0, '#d9a441', [0.1, 0.63, -1.05], [0.04, 0, 0]))
}

/** Wände und Böden der Wohnung: Wohnküche in der Mitte, links der Balkon, rechts drei Zimmer */
function flatShell(k: Kit) {
  const CREAM = '#fff6e6'
  const SIDE = '#f4ead6'
  const TRIM = '#fffaf0'
  // ---- Wohnküche
  k.solid.push(B(7.2, 0.3, 7.2, '#d9b98a', [0, -0.15, 0]))
  for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) k.solid.push(B(0.05, 0.02, 6.8, '#c9a676', [x, 0.005, 0]))
  k.solid.push(B(7.2, 5.8, 0.3, CREAM, [0, 2.9, -3.45]), B(6.6, 0.3, 0.06, '#e7cfa2', [0, 0.16, -3.28]))
  // linke Wand mit der offenen Balkontür
  const [d0, d1] = FLAT.door
  k.solid.push(B(0.3, 5.8, d0 + 3.6, SIDE, [-3.45, 2.9, (d0 - 3.6) / 2]), B(0.3, 5.8, 3.6 - d1, SIDE, [-3.45, 2.9, (d1 + 3.6) / 2]))
  k.solid.push(B(0.3, 2.6, d1 - d0, SIDE, [-3.45, 4.5, (d0 + d1) / 2]), B(0.36, 0.1, d1 - d0 + 0.2, TRIM, [-3.45, 3.2, (d0 + d1) / 2]))
  for (const z of [d0, d1]) k.solid.push(B(0.36, 3.2, 0.1, TRIM, [-3.45, 1.6, z]))
  // ---- Trennwände: hinten zu, vorn der Durchgang
  const len = FLAT.gap + 3.6
  for (const x of [3.45, 7.65, 11.05]) k.solid.push(B(0.3, 5.8, len, SIDE, [x, 2.9, FLAT.gap - len / 2]), B(0.38, 5.8, 0.12, TRIM, [x, 2.9, FLAT.gap]))
  k.solid.push(B(0.3, 5.8, 7.2, SIDE, [FLAT.x1, 2.9, 0]))
  // ---- Flur mit Treppe: helle Dielen, warme Wand
  k.solid.push(B(3.9, 0.3, 7.2, '#e8d2ac', [5.55, -0.15, 0]), B(3.9, 5.8, 0.3, '#fff1d6', [5.55, 2.9, -3.45]), B(3.9, 0.3, 0.06, TRIM, [5.55, 0.16, -3.28]))
  for (const x of [4.6, 5.55, 6.5]) k.solid.push(B(0.05, 0.02, 6.8, '#d9bf94', [x, 0.005, 0]))
  // ---- Garage: grauer Betonboden, helle Wand, Rolltor hinten
  k.solid.push(B(3.1, 0.3, 7.2, '#b9bcc2', [9.35, -0.15, 0]), B(3.1, 5.8, 0.3, '#e3e6ea', [9.35, 2.9, -3.45]), B(3.1, 0.3, 0.06, '#8d9299', [9.35, 0.16, -3.28]))
  k.solid.push(B(2.7, 2.5, 0.06, '#9aa0a8', [9.35, 1.55, -3.27]))
  for (let i = 0; i < 7; i++) k.solid.push(B(2.7, 0.04, 0.03, '#7d838c', [9.35, 0.45 + i * 0.36, -3.235]))
  // ---- Bad: Kacheln am Boden und halbhoch an der Wand
  k.solid.push(B(2.3, 0.3, 7.2, '#f4f7f6', [12.35, -0.15, 0]), B(2.3, 5.8, 0.3, '#eef8f5', [12.35, 2.9, -3.45]), B(2.3, 1.7, 0.06, '#9fd6c9', [12.35, 0.85, -3.28]), B(2.3, 0.08, 0.1, TRIM, [12.35, 1.74, -3.26]))
  for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) k.solid.push(B(0.74, 0.02, 0.74, '#bfe6dc', [11.6 + i * 0.76, 0.005, -3.0 + j * 0.76]))
  // ---- Balkon: Holzboden, Geländer, dahinter Himmel und Dächer
  const [b0, b1] = FLAT.deck
  const bx = (FLAT.x0 - 3.6) / 2
  const bw = -3.6 - FLAT.x0
  k.solid.push(B(bw, 0.3, b1 - b0, '#c9a676', [bx, -0.15, (b0 + b1) / 2]))
  for (let i = 1; i < 8; i++) k.solid.push(B(0.04, 0.02, b1 - b0 - 0.1, '#b08d5e', [FLAT.x0 + i * (bw / 8), 0.005, (b0 + b1) / 2]))
  const RAIL = '#4a6355'
  for (const z of [b0 + 0.05, b1 - 0.05]) {
    k.solid.push(B(bw, 0.07, 0.07, RAIL, [bx, 1.12, z]), B(bw, 0.05, 0.05, RAIL, [bx, 0.12, z]))
    for (let i = 0; i <= 10; i++) k.solid.push(B(0.035, 1.0, 0.035, RAIL, [FLAT.x0 + 0.05 + i * ((bw - 0.1) / 10), 0.62, z]))
  }
  k.solid.push(B(0.07, 0.07, b1 - b0, RAIL, [FLAT.x0 + 0.05, 1.12, (b0 + b1) / 2]), B(0.05, 0.05, b1 - b0, RAIL, [FLAT.x0 + 0.05, 0.12, (b0 + b1) / 2]))
  for (let i = 1; i < 13; i++) k.solid.push(B(0.035, 1.0, 0.035, RAIL, [FLAT.x0 + 0.05, 0.62, b0 + i * ((b1 - b0) / 13)]))
  // Himmel als Kulisse hinter dem Geländer, davor Sonne, Wolken und die Dächer der Stadt
  k.glow.push(B(bw + 2.2, 6.4, 0.1, '#bfe6ff', [bx - 1.1, 2.9, b0 - 0.9]))
  k.glow.push(S(0.42, '#ffe39a', [bx + 0.7, 4.7, b0 - 0.8], [1, 1, 0.2], 2))
  for (const [x, y, s] of [
    [bx - 0.9, 4.1, 1],
    [bx + 0.2, 3.3, 0.7],
  ])
    k.glow.push(S(0.34 * s, '#ffffff', [x, y, b0 - 0.8], [1.9, 0.8, 0.2]), S(0.26 * s, '#ffffff', [x + 0.5 * s, y - 0.06, b0 - 0.8], [1.6, 0.8, 0.2]))
  ;[
    ['#f6dcb4', -3.0, 1.2, 0.8],
    ['#e8a88a', -2.15, 1.9, 0.8],
    ['#f2c1a0', -1.25, 1.5, 0.9],
    ['#e8a88a', -0.35, 2.1, 0.8],
    ['#f6dcb4', 0.5, 1.3, 0.9],
    ['#eab79a', 1.25, 1.8, 0.7],
  ].forEach(([c, dx, h, w]) => {
    k.glow.push(B(w as number, h as number, 0.1, c as string, [bx + (dx as number), (h as number) / 2 - 0.2, b0 - 0.7]))
    k.glow.push(K((w as number) * 0.72, 0.5, '#c9735a', [bx + (dx as number), (h as number) + 0.05, b0 - 0.7], 4, [0, Math.PI / 4, 0]))
  })
}

/** Balkon, Schlafzimmer, Annas Zimmer und Bad einrichten */
function flatRooms(k: Kit) {
  // ---- Balkon: zwei Stühle, Tischchen mit Gläsern, Pflanzen
  k.solid.push(C(0.42, 0.42, 0.05, '#fff8e4', [-5.1, 0.74, -1.5], 14), C(0.04, 0.05, 0.72, IRON, [-5.1, 0.37, -1.5], 6), C(0.24, 0.28, 0.04, IRON, [-5.1, 0.02, -1.5], 10))
  k.solid.push(C(0.06, 0.05, 0.14, '#ffd98a', [-5.25, 0.84, -1.45], 8), C(0.06, 0.05, 0.14, '#ff9db0', [-4.95, 0.84, -1.55], 8))
  chair(k, -6.0, -1.75, 0.5, '#ff8a3d')
  chair(k, -4.2, -1.75, -0.5, '#3b8fe3')
  plant(k, -6.2, 0.95, 1.1)
  k.solid.push(C(0.2, 0.15, 0.3, '#e08a5b', [-3.95, 0.15, 1.15], 8), S(0.26, '#6fbf5a', [-3.95, 0.5, 1.15]), S(0.07, '#ff4f6d', [-3.85, 0.72, 1.2], 1, 0), S(0.06, '#ffd23f', [-4.05, 0.68, 1.1], 1, 0))
  // ---- Flur: Treppe nach oben (geht hinten durch die Decke), Garderobe, Schuhregal, Spiegel
  stairs(k, 5.55, 0.9, 1)
  k.solid.push(B(1.4, 0.06, 0.08, WOOD, [4.1, 1.75, -3.22]))
  ;['#d9534a', '#3b8fe3', '#ffd23f'].forEach((c, i) => {
    const x = 3.65 + i * 0.45
    k.solid.push(S(0.04, IRON, [x, 1.72, -3.18], 1, 0), B(0.34, 0.75, 0.16, c, [x, 1.3, -3.14], [0, 0, (i - 1) * 0.06]))
  })
  k.solid.push(B(1.1, 0.5, 0.42, WOOD, [4.1, 0.25, -3.0]), B(1.1, 0.04, 0.42, WOOD, [4.1, 0.27, -3.0]))
  ;['#2f2c2a', '#e8564a', '#ffffff', '#3b8fe3'].forEach((c, i) => k.solid.push(B(0.14, 0.11, 0.3, c, [3.7 + (i % 2) * 0.5, 0.06 + Math.floor(i / 2) * 0.27, -3.0], [0, 0.1, 0])))
  k.solid.push(B(0.06, 1.6, 0.9, DARKWOOD, [7.42, 1.6, -0.3]))
  k.glow.push(B(0.03, 1.44, 0.76, '#dff1ff', [7.39, 1.6, -0.3]))
  k.solid.push(C(0.9, 0.9, 0.03, '#d9534a', [5.4, 0.02, 1.9], 20), C(0.65, 0.65, 0.035, '#fff8e4', [5.4, 0.022, 1.9], 20))
  // ---- Garage: Werkbank links mit Schraubstock, Lochwand mit Werkzeug, Regal rechts, Reifen, Ölkanne
  k.solid.push(B(0.9, 0.08, 2.6, '#d9a05b', [8.3, 0.92, -1.7]), B(0.8, 0.84, 2.5, '#6b4a35', [8.3, 0.45, -1.7]))
  for (const z of [-2.6, -1.7, -0.8]) k.solid.push(B(0.03, 0.05, 0.3, '#e2c078', [8.72, 0.65, z]))
  k.solid.push(B(0.3, 0.26, 0.4, IRON, [8.3, 1.09, -2.6]), C(0.03, 0.03, 0.5, '#c9ced6', [8.3, 1.12, -2.6], 6, [Math.PI / 2, 0, 0]))
  k.solid.push(B(0.06, 1.5, 2.6, '#d2b48c', [7.84, 2.1, -1.7]))
  for (let i = 0; i < 24; i++) k.solid.push(S(0.025, '#8d7055', [7.88, 1.45 + Math.floor(i / 6) * 0.42, -2.85 + (i % 6) * 0.46], 1, 0))
  // Hammer, Säge, Schraubenschlüssel, Zange an der Lochwand
  k.solid.push(B(0.05, 0.6, 0.06, WOOD, [7.9, 1.9, -2.7]), B(0.08, 0.14, 0.26, IRON, [7.9, 2.24, -2.7]))
  k.solid.push(B(0.03, 0.9, 0.14, '#c9ced6', [7.9, 2.0, -2.2], [0, 0, 0.1]), B(0.06, 0.2, 0.1, '#d9534a', [7.9, 1.5, -2.22]))
  k.solid.push(B(0.03, 0.7, 0.08, '#c9ced6', [7.9, 1.95, -1.6]), B(0.03, 0.16, 0.18, '#c9ced6', [7.9, 2.34, -1.6]))
  k.solid.push(B(0.03, 0.5, 0.06, '#d9534a', [7.9, 1.9, -1.1], [0, 0, 0.18]), B(0.03, 0.5, 0.06, '#d9534a', [7.9, 1.9, -1.0], [0, 0, -0.18]))
  k.solid.push(B(0.03, 0.42, 0.28, '#ffd23f', [7.9, 2.0, -0.55]))
  // Lampe über der Werkbank
  k.solid.push(C(0.02, 0.02, 0.9, IRON, [8.3, 3.6, -1.7], 6), K(0.26, 0.22, IRON, [8.3, 3.05, -1.7], 10, [Math.PI, 0, 0]))
  k.glow.push(S(0.13, '#ffe39a', [8.3, 3.0, -1.7]))
  // Regal rechts mit Kisten und Farbeimern
  for (const y of [0.4, 1.2, 2.0]) k.solid.push(B(0.6, 0.05, 3.0, WOOD, [10.7, y, -1.4]))
  for (const x of [10.45, 10.95]) k.solid.push(B(0.05, 2.3, 0.05, IRON, [x, 1.15, -2.85]), B(0.05, 2.3, 0.05, IRON, [x, 1.15, 0.05]))
  ;[
    ['#e8564a', 10.7, 0.62, -2.5, 0.44],
    ['#3b8fe3', 10.7, 0.62, -1.7, 0.44],
    ['#ffd23f', 10.7, 0.62, -0.7, 0.44],
    ['#c98b4a', 10.7, 1.42, -2.4, 0.4],
    ['#c98b4a', 10.7, 1.42, -1.5, 0.4],
    ['#8fd16a', 10.7, 2.22, -2.3, 0.4],
    ['#b79cff', 10.7, 2.22, -0.9, 0.4],
  ].forEach(([c, x, y, z, w]) => k.solid.push(B(0.46, w as number, w as number, c as string, [x as number, y as number, z as number])))
  k.solid.push(C(0.16, 0.16, 0.3, '#c9ced6', [10.7, 1.4, -0.5], 10), C(0.16, 0.16, 0.3, '#c9ced6', [10.7, 2.2, -1.8], 10))
  // Reifenstapel, Ölkanne, Werkzeugkiste auf dem Boden
  for (let i = 0; i < 3; i++) k.solid.push(tint(place(new THREE.TorusGeometry(0.34, 0.14, 7, 14), { p: [10.4, 0.15 + i * 0.28, 2.0], r: [Math.PI / 2, 0, 0] }), '#2f2c2a'))
  k.solid.push(C(0.14, 0.16, 0.4, '#d9534a', [9.9, 0.2, -2.9], 10), C(0.03, 0.03, 0.3, '#d9534a', [10.02, 0.45, -2.8], 6, [0, 0, -0.7]))
  k.solid.push(B(0.7, 0.3, 0.4, '#d9534a', [8.6, 0.15, 1.0]), B(0.72, 0.06, 0.42, '#b53d33', [8.6, 0.33, 1.0]), B(0.2, 0.04, 0.08, IRON, [8.6, 0.38, 1.0]))
  // Ölfleck und Fußmatte
  k.solid.push(C(0.5, 0.5, 0.01, '#9a9ea6', [9.6, 0.004, 0.2], 14, [0, 0.3, 0]))
  // ---- Bad: Wanne mit Ente, Duschvorhang, Waschbecken mit Spiegel, Klo, Handtücher
  k.solid.push(B(2.1, 0.62, 0.9, '#ffffff', [12.35, 0.31, -2.8]), B(1.9, 0.04, 0.7, '#8fd3ee', [12.35, 0.6, -2.8]))
  for (const [x, z, r] of [
    [11.9, -2.9, 0.16],
    [12.2, -2.65, 0.12],
    [12.75, -2.95, 0.15],
    [12.95, -2.7, 0.1],
  ])
    k.solid.push(S(r, '#ffffff', [x, 0.66, z], [1, 0.6, 1]))
  k.solid.push(S(0.1, '#ffd23f', [12.45, 0.68, -2.75], [1, 0.8, 1.2]), S(0.065, '#ffd23f', [12.45, 0.79, -2.68]), K(0.03, 0.07, '#ff8a3d', [12.45, 0.78, -2.6], 5, [Math.PI / 2, 0, 0]))
  k.solid.push(C(0.02, 0.02, 2.2, IRON, [12.35, 2.6, -2.35], 6, [0, 0, Math.PI / 2]))
  for (let i = 0; i < 5; i++) k.solid.push(B(0.15, 1.9, 0.04, i % 2 ? '#ffffff' : '#ff9db0', [11.38 + i * 0.15, 1.63, -2.35]))
  k.solid.push(C(0.03, 0.03, 0.5, IRON, [13.1, 2.2, -3.15], 6), C(0.11, 0.07, 0.06, IRON, [13.1, 2.42, -2.95], 8))
  // Waschbecken an der rechten Wand
  k.solid.push(C(0.09, 0.12, 0.85, '#ffffff', [13.2, 0.43, -0.85], 8), B(0.5, 0.16, 0.66, '#ffffff', [13.22, 0.92, -0.85]), B(0.34, 0.03, 0.46, '#8fd3ee', [13.2, 1.0, -0.85]), C(0.02, 0.02, 0.18, IRON, [13.4, 1.08, -0.85], 6))
  k.solid.push(B(0.06, 0.95, 0.72, DARKWOOD, [13.47, 1.95, -0.85]))
  k.glow.push(B(0.03, 0.83, 0.6, '#dff1ff', [13.44, 1.95, -0.85]))
  k.solid.push(C(0.05, 0.04, 0.12, '#ff9db0', [13.3, 1.06, -0.62], 6), B(0.02, 0.14, 0.02, '#3b8fe3', [13.3, 1.17, -0.64], [0.2, 0, 0.2]), B(0.02, 0.14, 0.02, '#ff8a3d', [13.3, 1.17, -0.6], [-0.2, 0, -0.2]))
  // Klo
  k.solid.push(C(0.22, 0.18, 0.42, '#ffffff', [13.0, 0.21, 0.75], 10), C(0.25, 0.25, 0.05, '#ffffff', [13.0, 0.45, 0.75], 12), B(0.22, 0.5, 0.52, '#ffffff', [13.36, 0.6, 0.75]))
  // Handtücher an der linken Wand, Badematte, Pflanze
  k.solid.push(B(0.05, 0.05, 1.2, IRON, [11.24, 1.7, -0.9]))
  ;['#ff9db0', '#7fd9c4'].forEach((c, i) => k.solid.push(B(0.07, 0.8, 0.42, c, [11.27, 1.3, -1.2 + i * 0.6])))
  k.solid.push(B(1.1, 0.04, 0.7, '#ff9db0', [12.2, 0.02, -1.85]), C(0.16, 0.12, 0.24, '#e08a5b', [11.45, 0.12, 0.6], 8), S(0.24, '#5fb06a', [11.45, 0.45, 0.6]))
  // Lichterkette durch die Zimmer
  lights(k, [3.6, 5.3, 3.2], [13.5, 5.3, 3.2], 18, 0.5)
}

/** Treppe: Stufen von vorn (z) nach hinten hoch, mit Geländer; `dir` = 1 steigt nach hinten an */
function stairs(k: Kit, x: number, z0: number, dir: number) {
  for (let i = 0; i < 9; i++) {
    const z = z0 - i * 0.44 * dir
    k.solid.push(B(1.5, 0.28, 0.46, WOOD, [x, 0.14 + i * 0.3, z]), B(1.54, 0.04, 0.5, '#e0b47a', [x, 0.3 + i * 0.3, z]))
  }
  for (const sx of [-0.72, 0.72]) {
    for (let i = 0; i < 5; i++) k.solid.push(B(0.05, 1.0, 0.05, DARKWOOD, [x + sx, 0.8 + i * 0.6, z0 - i * 0.88 * dir]))
    k.solid.push(B(0.07, 0.07, 3.9, DARKWOOD, [x + sx, 1.9, z0 - 1.76 * dir], [Math.atan2(2.4, 3.52) * dir, 0, 0]))
  }
}

/** Treppenloch mit Geländer: hier geht es nach unten */
function stairsDown(k: Kit, x: number, z: number) {
  k.solid.push(B(1.6, 0.02, 1.9, '#3a2c28', [x, 0.01, z]))
  for (let i = 0; i < 4; i++) k.solid.push(B(1.5, 0.06, 0.3, '#e0b47a', [x, -0.02 - i * 0.02, z - 0.7 + i * 0.44]))
  for (const sx of [-0.8, 0.8]) {
    k.solid.push(B(0.06, 0.06, 1.9, DARKWOOD, [x + sx, 1.0, z]))
    for (let i = 0; i < 4; i++) k.solid.push(B(0.04, 1.0, 0.04, DARKWOOD, [x + sx, 0.5, z - 0.85 + i * 0.56]))
  }
  k.solid.push(B(1.6, 0.06, 0.06, DARKWOOD, [x, 1.0, z - 0.95]))
  for (let i = 0; i < 4; i++) k.solid.push(B(0.04, 1.0, 0.04, DARKWOOD, [x - 0.6 + i * 0.4, 0.5, z - 0.95]))
}

/** großes Bett mit Decke und zwei Kissen */
function bed(k: Kit, x: number, z: number, blanket: string, w = 2.4) {
  k.solid.push(B(w, 0.36, 2.7, WOOD, [x, 0.2, z]), B(w - 0.1, 0.26, 2.6, '#fff8e4', [x, 0.5, z]), B(w + 0.1, 1.3, 0.16, DARKWOOD, [x, 0.75, z - 1.27]))
  k.solid.push(B(w - 0.06, 0.16, 1.75, blanket, [x, 0.66, z + 0.4]), B(w - 0.06, 0.17, 0.3, '#fff8e4', [x, 0.67, z - 0.55]))
  if (w > 1.6) for (const dx of [-0.55, 0.55]) k.solid.push(B(0.85, 0.2, 0.5, '#ffffff', [x + dx, 0.72, z - 0.95], [0.18, 0, 0]))
  else k.solid.push(B(0.85, 0.2, 0.5, '#ffffff', [x, 0.72, z - 0.95], [0.18, 0, 0]))
}

/** Fenster mit Vorhängen an der Rückwand */
function windowBack(k: Kit, x: number, curtain: string) {
  k.solid.push(B(1.9, 1.5, 0.08, '#fffaf0', [x, 3.2, -3.27]), B(0.3, 1.9, 0.07, curtain, [x - 1.1, 3.1, -3.2]), B(0.3, 1.9, 0.07, curtain, [x + 1.1, 3.1, -3.2]), B(2.7, 0.06, 0.1, DARKWOOD, [x, 4.1, -3.2]))
  k.glow.push(B(1.7, 1.3, 0.04, '#cfe8ff', [x, 3.2, -3.235]))
  k.solid.push(B(0.05, 1.3, 0.05, '#fffaf0', [x, 3.2, -3.2]), B(1.7, 0.05, 0.05, '#fffaf0', [x, 3.2, -3.2]))
}

const THEMES: Record<string, Theme> = {
  /** 1. Stock: Mamas und Papas Schlafzimmer mit Schrank, Lesesessel und der Treppe weiter nach oben */
  og1: {
    floor: '#e8d2ac',
    floor2: '#d9bf94',
    pattern: 'dielen',
    wall: '#dfeaf3',
    side: '#f4ead6',
    build: (k) => {
      bed(k, -0.75, -1.95, '#7fb7d9')
      for (const x of [-2.6, 1.1]) {
        k.solid.push(B(0.5, 0.55, 0.45, WOOD, [x, 0.28, -3.0]), C(0.03, 0.04, 0.22, IRON, [x, 0.66, -3.0], 6))
        k.glow.push(K(0.15, 0.2, '#ffd98a', [x, 0.86, -3.0], 10))
      }
      windowBack(k, -0.75, '#f2c1a0')
      // Kleiderschrank rechts, Lesesessel mit Lampe links vorn, Teppich
      k.solid.push(B(0.6, 2.5, 1.9, '#f1e6cf', [2.95, 1.25, -1.4]), B(0.03, 2.3, 0.03, DARKWOOD, [2.64, 1.25, -1.4]), S(0.04, IRON, [2.63, 1.3, -1.55], 1, 0), S(0.04, IRON, [2.63, 1.3, -1.25], 1, 0))
      chair(k, -2.3, 1.0, Math.PI / 2 + 0.3, '#5fb6a8')
      floorLamp(k, -2.9, 0.2)
      k.solid.push(B(0.4, 0.05, 0.3, '#d9534a', [-2.2, 0.58, 1.0], [0, 0.3, 0]))
      k.solid.push(C(1.1, 1.1, 0.03, '#f4d9b0', [0.2, 0.02, 0.9], 24), C(0.8, 0.8, 0.035, '#7fb7d9', [0.2, 0.022, 0.9], 24))
      // Bild über dem Bett: die Familie am Strand (ein Herz)
      k.solid.push(B(1.0, 0.75, 0.06, '#ffffff', [1.9, 2.4, -3.26]))
      k.glow.push(B(0.8, 0.55, 0.03, '#ffe3ea', [1.9, 2.4, -3.22]))
      // Treppe weiter nach oben (rechts vorn) und das Loch nach unten (links vorn)
      stairs(k, 2.3, 2.6, 1)
      stairsDown(k, -2.3, 2.4)
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** 2. Stock: Arons Zimmer mit Bett, Schreibtisch voller Bausteine, Pokalregal, Poster und Basketball */
  og2: {
    floor: '#e8d2ac',
    floor2: '#d9bf94',
    pattern: 'dielen',
    wall: '#dff3e6',
    side: '#f4ead6',
    build: (k) => {
      const BLUE = '#3b8fe3'
      bed(k, -1.3, -1.6, BLUE, 1.7)
      // Nachttisch mit der Planeten-Projektionslampe: schwarze Kuppel, Lichtpunkte, Universum an der Decke
      k.solid.push(B(0.5, 0.55, 0.45, WOOD, [-2.6, 0.28, -3.0]), C(0.14, 0.16, 0.06, '#2f2c2a', [-2.6, 0.59, -3.0], 14))
      k.solid.push(S(0.15, '#1e2233', [-2.6, 0.72, -3.0], [1, 0.8, 1]))
      for (let i = 0; i < 10; i++) {
        const a = i * 0.63
        k.glow.push(S(0.018, i % 3 ? '#9fd4ff' : '#ffd98a', [-2.6 + Math.cos(a) * 0.12, 0.74 + Math.sin(i * 1.7) * 0.06, -3.0 + Math.sin(a) * 0.12]))
      }
      // der Sternenhimmel an der Decke
      let seed = 7
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
      for (let i = 0; i < 46; i++) k.glow.push(S(0.025 + rnd() * 0.03, rnd() > 0.7 ? '#ffe39a' : '#bfe6ff', [-3.0 + rnd() * 6.0, 5.1 - rnd() * 0.25, -3.0 + rnd() * 5.6]))
      k.glow.push(S(0.26, '#f0b36a', [-0.6, 4.75, -1.2]), tint(place(new THREE.TorusGeometry(0.42, 0.03, 6, 24), { p: [-0.6, 4.75, -1.2], r: [1.2, 0.3, 0] }), '#ffe39a'))
      k.glow.push(S(0.18, '#e8564a', [1.6, 4.85, 0.4]), S(0.3, '#59b7ee', [-2.2, 4.9, 1.4]), S(0.12, '#bfe6ff', [2.3, 4.8, -2.2]))
      for (let i = 0; i < 14; i++) k.glow.push(S(0.012, '#ffffff', [-2.5 + i * 0.4, 4.95 + Math.sin(i * 0.9) * 0.05, 1.8 - i * 0.28]))
      // Schreibtisch mit Bausteinen und Lampe
      k.solid.push(B(1.8, 0.06, 0.8, '#d9a05b', [1.9, 0.78, -2.8]))
      for (const [x, z] of [
        [1.15, -3.1],
        [2.65, -3.1],
        [1.15, -2.5],
        [2.65, -2.5],
      ])
        k.solid.push(B(0.07, 0.76, 0.07, IRON, [x, 0.38, z]))
      ;[
        ['#e8564a', 1.4, -2.9, 0.22, 0.14],
        [BLUE, 1.75, -2.75, 0.14, 0.14],
        ['#ffd23f', 2.05, -3.0, 0.3, 0.14],
        ['#8fd16a', 1.55, -2.6, 0.14, 0.22],
        ['#e8564a', 2.4, -2.7, 0.14, 0.14],
        ['#ffd23f', 1.75, -2.75, 0.14, 0.14],
      ].forEach(([c, x, z, w, d], i) => k.solid.push(B(w as number, 0.12, d as number, c as string, [x as number, 0.87 + (i === 5 ? 0.12 : 0), z as number])))
      k.solid.push(C(0.03, 0.03, 0.5, IRON, [2.6, 1.05, -3.05], 6, [0.5, 0, 0]), K(0.14, 0.16, '#d9534a', [2.5, 1.3, -2.85], 8, [Math.PI, 0, 0]))
      k.glow.push(S(0.07, '#ffe39a', [2.5, 1.24, -2.85]))
      chair(k, 1.9, -1.9, 0, '#d9534a')
      // Pokalregal an der rechten Wand
      for (const y of [1.3, 2.0]) k.solid.push(B(0.4, 0.05, 1.6, WOOD, [3.1, y, -1.4]))
      for (let i = 0; i < 6; i++) {
        const z = -2.0 + (i % 3) * 0.6
        const y = i < 3 ? 1.33 : 2.03
        k.solid.push(C(0.12, 0.08, 0.05, '#2f2c2a', [3.1, y + 0.02, z], 8), C(0.03, 0.03, 0.12, '#ffd23f', [3.1, y + 0.1, z], 6), C(0.11, 0.07, 0.16, '#ffd23f', [3.1, y + 0.24, z], 10))
      }
      // Poster (Concorde) und 1000-km-Schild an der Rückwand
      k.solid.push(B(1.5, 1.0, 0.04, '#1f4f8f', [0.6, 3.1, -3.27]), B(1.1, 0.06, 0.03, '#ffffff', [0.6, 3.15, -3.24], [0, 0, 0.12]), K(0.08, 0.3, '#ffffff', [1.1, 3.2, -3.24], 4, [0, 0, -Math.PI / 2 + 0.12]))
      k.solid.push(B(0.7, 0.4, 0.04, '#ffd23f', [-1.3, 3.0, -3.27]), B(0.5, 0.06, 0.03, '#2f2c2a', [-1.3, 3.0, -3.24]))
      windowBack(k, 2.0, '#9fd6c9')
      // Fußball, Teppich, Bausteinkiste
      k.solid.push(S(0.24, '#ffffff', [-2.6, 0.24, 1.9]))
      for (const [dx, dy, dz] of [[0, 0.22, 0.1], [0.2, 0.08, 0.12], [-0.2, 0.1, 0.1], [0.1, -0.1, 0.22], [-0.12, -0.14, -0.18], [0.16, 0.12, -0.16], [-0.2, 0.05, -0.12]]) k.solid.push(S(0.06, '#2f2c2a', [-2.6 + dx, 0.24 + dy, 1.9 + dz], [1, 1, 0.5], 0))
      // grüner Spielzeug-Trecker mit großen Hinterrädern
      k.solid.push(B(0.5, 0.26, 0.9, '#3f9a3a', [0.9, 0.3, 1.9]), B(0.42, 0.34, 0.36, '#3f9a3a', [0.9, 0.6, 1.7]), B(0.36, 0.22, 0.3, '#bfe6ff', [0.9, 0.64, 1.7]), B(0.44, 0.04, 0.4, '#2f7a2c', [0.9, 0.79, 1.7]))
      k.solid.push(C(0.03, 0.03, 0.24, '#2f2c2a', [0.75, 0.55, 2.25], 6), C(0.05, 0.05, 0.06, '#2f2c2a', [0.75, 0.68, 2.25], 8), S(0.06, '#ffd23f', [0.9, 0.42, 2.37], [1, 1, 0.3], 0))
      for (const dx of [-0.3, 0.3]) k.solid.push(C(0.3, 0.3, 0.12, '#2f2c2a', [0.9 + dx, 0.3, 1.6], 14, [0, 0, Math.PI / 2]), C(0.14, 0.14, 0.13, '#ffd23f', [0.9 + dx, 0.3, 1.6], 10, [0, 0, Math.PI / 2]))
      for (const dx of [-0.26, 0.26]) k.solid.push(C(0.16, 0.16, 0.1, '#2f2c2a', [0.9 + dx, 0.16, 2.25], 12, [0, 0, Math.PI / 2]), C(0.07, 0.07, 0.11, '#ffd23f', [0.9 + dx, 0.16, 2.25], 8, [0, 0, Math.PI / 2]))
      k.solid.push(C(1.1, 1.1, 0.03, BLUE, [0.2, 0.02, 0.7], 24), C(0.8, 0.8, 0.035, '#fff8e4', [0.2, 0.022, 0.7], 24))
      k.solid.push(B(0.7, 0.4, 0.5, '#ffd23f', [2.8, 0.2, -0.3]), B(0.1, 0.1, 0.1, '#e8564a', [2.7, 0.45, -0.3]), B(0.1, 0.1, 0.1, BLUE, [2.9, 0.45, -0.4]))
      stairsDown(k, 2.3, 1.6)
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Café in Zürich: Theke mit Kaffeemaschine und Kuchen, runder Tisch mit dem goldenen Telefon */
  cafe: {
    floor: '#f3e3c4',
    floor2: '#d9a27a',
    pattern: 'kacheln',
    wall: '#fff3da',
    side: '#f9e7c6',
    sockel: '#5f8f6a',
    build: (k) => {
      // Theke
      k.solid.push(B(3.0, 1.0, 0.85, '#8a5f3c', [-1.15, 0.5, -2.55]), B(3.2, 0.1, 1.0, '#f1e6cf', [-1.15, 1.05, -2.5]))
      k.solid.push(B(0.8, 0.6, 0.5, '#c9ced6', [-2.1, 1.4, -2.6]), B(0.5, 0.12, 0.3, IRON, [-2.1, 1.16, -2.3]), C(0.08, 0.07, 0.14, '#fff8e4', [-2.1, 1.3, -2.28], 8))
      // Kuchen unter der Glasglocke
      k.solid.push(C(0.36, 0.36, 0.05, '#fff8e4', [-0.55, 1.13, -2.5], 14), C(0.26, 0.26, 0.2, '#f2c1c8', [-0.55, 1.26, -2.5], 12), S(0.05, '#e8564a', [-0.55, 1.4, -2.5], 1, 0))
      k.solid.push(C(0.09, 0.07, 0.15, '#d9534a', [0.05, 1.18, -2.35], 8), C(0.09, 0.07, 0.15, '#fff8e4', [0.3, 1.18, -2.5], 8))
      // Tafel an der Seitenwand
      k.solid.push(B(0.08, 1.3, 1.8, '#3f4a44', [-3.26, 2.3, -0.9]), B(0.1, 1.42, 0.08, WOOD, [-3.25, 2.3, -1.84]), B(0.1, 1.42, 0.08, WOOD, [-3.25, 2.3, 0.04]))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.02, 0.05, 1.1 - i * 0.18, '#fff8e4', [-3.2, 2.7 - i * 0.25, -0.9]))
      // runder Tisch mit zwei Stühlen
      k.solid.push(C(0.72, 0.72, 0.07, '#f1e6cf', [1.3, 0.92, -0.6], 16), C(0.07, 0.09, 0.9, IRON, [1.3, 0.45, -0.6], 8), C(0.4, 0.46, 0.06, IRON, [1.3, 0.03, -0.6], 12))
      chair(k, 0.2, -0.6, Math.PI / 2, '#5f8f6a')
      chair(k, 2.4, -0.6, -Math.PI / 2, '#5f8f6a')
      k.solid.push(C(0.09, 0.07, 0.14, '#fff8e4', [0.95, 1.03, -0.35], 8))
      plant(k, -2.6, 1.0)
      floorLamp(k, 2.8, -2.8)
      // kleine Lampen auf der Theke und Lichterkette
      k.solid.push(C(0.03, 0.05, 0.3, IRON, [-1.25, 1.25, -2.6], 6))
      k.glow.push(K(0.16, 0.2, '#ffd98a', [-1.25, 1.48, -2.6], 10))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Unser Haus, Erdgeschoss: Küchenzeile mit Pfannkuchen, Esstisch mit Hausaufgaben und Spielen, Balkontür mit Fußball */
  wohnung: {
    floor: '#d9b98a',
    floor2: '#c9a676',
    pattern: 'dielen',
    wall: '#fff6e6',
    side: '#f4ead6',
    shell: flatShell,
    build: (k) => {
      const GREEN = '#4a6355'
      // ---- Küche an der rechten Wand: grüne Fronten, Holzplatte
      k.solid.push(B(0.8, 0.92, 3.3, GREEN, [2.9, 0.46, -0.75]), B(0.9, 0.09, 3.4, '#d9a05b', [2.86, 0.965, -0.75]))
      for (const z of [-1.9, -0.75, 0.4]) k.solid.push(B(0.04, 0.05, 0.34, '#e2c078', [2.48, 0.72, z]))
      for (const z of [-1.32, -0.18]) k.solid.push(B(0.02, 0.84, 0.03, '#3d5347', [2.495, 0.46, z]))
      // Kühlschrank mit Fotos und Magneten
      k.solid.push(B(0.8, 2.2, 0.78, '#c9ced6', [2.9, 1.1, -2.9]), B(0.82, 0.03, 0.8, '#a9afb8', [2.9, 1.38, -2.9]), B(0.05, 0.5, 0.05, '#8f959e', [2.47, 1.75, -2.62]), B(0.05, 0.4, 0.05, '#8f959e', [2.47, 1.05, -2.62]))
      ;[
        ['#fff8e4', 1.95, -3.05],
        ['#ffd23f', 1.7, -2.84],
        ['#fff8e4', 1.62, -3.1],
        ['#ff9db0', 1.98, -2.8],
        ['#8fd16a', 1.2, -3.0],
        ['#fff8e4', 0.95, -2.86],
      ].forEach(([c, y, z]) => k.solid.push(B(0.02, 0.2, 0.17, c as string, [2.49, y as number, z as number])))
      // Spüle, Wasserkocher
      k.solid.push(B(0.5, 0.03, 0.62, '#c9ced6', [2.92, 1.015, -2.0]), C(0.025, 0.025, 0.3, IRON, [3.14, 1.16, -2.0], 6), C(0.12, 0.14, 0.26, '#c9ced6', [2.98, 1.14, -0.55], 10), C(0.05, 0.05, 0.03, '#2f2c2a', [2.98, 1.285, -0.55], 8))
      // Großer Topf Bolognese auf dem Herd, daneben die Kakaokanne
      k.solid.push(C(0.26, 0.24, 0.26, '#3a3f47', [2.78, 1.14, -1.05], 16), C(0.23, 0.23, 0.03, '#c43d2f', [2.78, 1.27, -1.05], 16), C(0.27, 0.27, 0.03, '#3a3f47', [2.78, 1.29, -1.05], 16, [0.35, 0, 0]))
      k.solid.push(B(0.08, 0.03, 0.12, '#3a3f47', [2.5, 1.2, -1.05]), B(0.08, 0.03, 0.12, '#3a3f47', [3.06, 1.2, -1.05]), C(0.02, 0.02, 0.4, '#d9a05b', [2.9, 1.42, -0.95], 6, [0.6, 0, 0.3]))
      k.solid.push(C(0.1, 0.12, 0.3, '#6b3a1e', [2.8, 1.16, -1.5], 10), C(0.04, 0.04, 0.08, '#6b3a1e', [2.8, 1.35, -1.5], 6), B(0.04, 0.16, 0.1, '#6b3a1e', [2.93, 1.2, -1.5]))
      // Obstschale mit Äpfeln und Bananen
      k.solid.push(C(0.3, 0.2, 0.1, '#3b8fe3', [2.8, 1.06, 0.2], 14))
      for (const [x, z, c] of [
        [2.72, 0.12, '#e8564a'],
        [2.9, 0.26, '#8fd16a'],
        [2.78, 0.32, '#e8564a'],
      ])
        k.solid.push(S(0.09, c as string, [x as number, 1.16, z as number], 1, 1))
      k.solid.push(B(0.3, 0.05, 0.08, '#ffd23f', [2.82, 1.2, 0.04], [0, 0.4, 0.2]))
      k.solid.push(C(0.09, 0.07, 0.1, '#fff8e4', [2.62, 1.06, -0.2], 10), C(0.09, 0.07, 0.1, '#8fbf4a', [3.02, 1.06, 0.62], 10))
      // Regal mit Gläsern über der Zeile
      k.solid.push(B(0.3, 0.06, 2.3, WOOD, [3.14, 2.25, -0.7]))
      ;['#e8564a', '#f6e2a0', '#8fbf4a', '#c98b4a', '#fff8e4'].forEach((c, i) => k.solid.push(C(0.1, 0.1, 0.26, c, [3.14, 2.41, -1.6 + i * 0.42], 8)))
      k.solid.push(C(0.12, 0.1, 0.16, '#e08a5b', [3.14, 2.36, 0.32], 8), S(0.17, '#5fb06a', [3.14, 2.56, 0.32]))
      // Glühbirnen an kurzen Wandarmen über der Arbeitsplatte
      for (const [z, y] of [
        [-1.5, 3.35],
        [0.1, 3.5],
      ]) {
        k.solid.push(B(0.75, 0.03, 0.03, IRON, [2.95, y + 0.62, z]), B(0.02, 0.5, 0.02, IRON, [2.6, y + 0.38, z]), C(0.05, 0.05, 0.08, IRON, [2.6, y + 0.16, z], 6))
        k.glow.push(S(0.15, '#ffe39a', [2.6, y, z]))
      }
      // bunt gestreiftes Tuch an der linken Wand
      ;['#d9534a', '#ffd23f', '#3b8fe3', '#5fb06a', '#ff8a3d', '#b79cff', '#1f8f8a', '#e8564a', '#ffd23f'].forEach((c, i) => k.solid.push(B(0.04, 2.7, 0.145, c, [-3.27, 2.1, 1.0 + i * 0.145])))
      // ---- Esstisch (Kork), zwei Stühle
      k.solid.push(B(2.0, 0.09, 1.1, '#b98a5e', [-1.5, 0.86, 0.9]))
      for (const [x, z] of [
        [-2.4, 0.45],
        [-0.6, 0.45],
        [-2.4, 1.35],
        [-0.6, 1.35],
      ])
        k.solid.push(B(0.09, 0.84, 0.09, DARKWOOD, [x, 0.42, z]))
      chair(k, -1.5, 0.12, 0, '#d9a441')
      chair(k, -0.25, 0.9, -Math.PI / 2, '#f1e6cf')
      // Hausaufgabenheft (offen) mit Stiften, Radiergummi und Lineal
      k.solid.push(B(0.56, 0.015, 0.4, '#fff8e4', [-2.1, 0.92, 0.95], [0, 0.12, 0]), B(0.02, 0.02, 0.4, '#d9534a', [-2.1, 0.925, 0.95], [0, 0.12, 0]))
      for (let i = 0; i < 5; i++) k.solid.push(B(0.22, 0.004, 0.012, '#bfe6f2', [-2.24, 0.93, 0.8 + i * 0.07], [0, 0.12, 0]), B(0.22, 0.004, 0.012, '#bfe6f2', [-1.96, 0.93, 0.8 + i * 0.07], [0, 0.12, 0]))
      ;['#3b8fe3', '#e8564a', '#ffd23f'].forEach((c, i) => k.solid.push(C(0.014, 0.014, 0.34, c, [-2.3 + i * 0.07, 0.935, 1.3], 6, [0, 0, Math.PI / 2 - 0.5 + i * 0.3])))
      k.solid.push(B(0.08, 0.03, 0.05, '#ff9db0', [-1.75, 0.93, 1.25]), B(0.5, 0.01, 0.06, '#ffd23f', [-2.0, 0.92, 0.6], [0, -0.1, 0]))
      // Uno-Kartenstapel, Würfel und ein kleines Klötzchen-Auto
      for (let i = 0; i < 8; i++) k.solid.push(B(0.16, 0.012, 0.24, i === 7 ? '#e8564a' : '#2f2c2a', [-1.5, 0.925 + i * 0.012, 0.62], [0, 0.3, 0]))
      k.solid.push(B(0.2, 0.012, 0.28, '#ffd23f', [-1.3, 0.92, 0.5], [0, -0.4, 0]), B(0.2, 0.012, 0.28, '#3b8fe3', [-1.25, 0.925, 0.58], [0, -0.2, 0]))
      k.solid.push(B(0.08, 0.08, 0.08, '#fff8e4', [-1.15, 0.95, 0.72], [0, 0.5, 0]), B(0.08, 0.08, 0.08, '#e8564a', [-1.05, 0.95, 0.9], [0, 0.2, 0]))
      k.solid.push(B(0.26, 0.09, 0.14, '#3b8fe3', [-0.95, 0.96, 1.2], [0, 0.6, 0]), B(0.14, 0.08, 0.12, '#ffd23f', [-0.97, 1.04, 1.2], [0, 0.6, 0]))
      for (const [x, z] of [
        [-1.05, 1.1],
        [-0.85, 1.3],
        [-1.05, 1.3],
        [-0.85, 1.1],
      ])
        k.solid.push(C(0.03, 0.03, 0.03, '#2f2c2a', [x, 0.925, z], 8, [0, 0, Math.PI / 2]))
      // Becher Kakao und ein Teller Spaghetti Bolognese für Aron
      k.solid.push(C(0.065, 0.055, 0.15, '#3b8fe3', [-0.6, 0.985, 0.9], 10), C(0.05, 0.05, 0.02, '#6b3a1e', [-0.6, 1.06, 0.9], 8))
      k.solid.push(C(0.24, 0.19, 0.035, '#fff8e4', [-0.65, 0.93, 1.3], 14), S(0.17, '#f1d27a', [-0.65, 0.96, 1.3], [1, 0.45, 1]), S(0.11, '#c43d2f', [-0.65, 1.02, 1.3], [1, 0.5, 1]), S(0.03, '#8fd16a', [-0.56, 1.07, 1.26], 1, 0))
      k.solid.push(C(0.012, 0.012, 0.3, IRON, [-0.4, 0.95, 1.3], 6, [0, 0, Math.PI / 2 + 0.2]))
      // ---- die riesige Couch, Teppich, Sideboard
      bigCouch(k, '#5fb6a8', '#4fa598')
      k.solid.push(B(2.8, 0.03, 1.3, '#e9c9a0', [-1.0, 0.02, -1.15]))
      for (let i = 0; i < 5; i++) k.solid.push(B(2.8, 0.035, 0.08, ['#d9534a', '#1f8f8a'][i % 2], [-1.0, 0.022, -1.65 + i * 0.25]))
      k.solid.push(B(1.5, 0.8, 0.5, WOOD, [1.4, 0.4, -3.02]), B(1.56, 0.06, 0.56, DARKWOOD, [1.4, 0.83, -3.02]))
      for (let i = 0; i < 5; i++) k.solid.push(B(0.07, 0.32, 0.26, ['#d9534a', '#3b8fe3', '#ffd23f', '#5fb6a8', '#b79cff'][i], [0.9 + i * 0.08, 1.02, -3.02]))
      k.solid.push(C(0.03, 0.05, 0.3, IRON, [1.85, 1.0, -3.0], 6))
      k.glow.push(K(0.17, 0.22, '#ffd98a', [1.85, 1.24, -3.0], 10))
      // ---- Balkontür links: offen, mit Vorhang; daneben der Fußball und Arons Schulranzen
      k.solid.push(B(0.07, 3.1, 0.34, '#f2c1a0', [-3.2, 1.6, 0.52]), B(0.1, 0.06, 2.3, DARKWOOD, [-3.2, 3.3, -0.4]))
      k.solid.push(S(0.22, '#ffffff', [-2.95, 0.22, -1.75], 1, 1), S(0.06, '#2f2c2a', [-2.78, 0.3, -1.68], 1, 0), S(0.05, '#2f2c2a', [-3.0, 0.4, -1.9], 1, 0), S(0.05, '#2f2c2a', [-2.85, 0.1, -1.95], 1, 0))
      k.solid.push(B(0.3, 0.46, 0.4, '#3b8fe3', [-3.0, 0.23, -2.4], [0, 0.3, 0]), B(0.32, 0.16, 0.42, '#2a6fc0', [-3.0, 0.4, -2.4], [0, 0.3, 0]), B(0.03, 0.3, 0.1, '#ffd23f', [-2.84, 0.24, -2.36], [0, 0.3, 0]))
      // Lichterkette, dann die anderen Zimmer
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
      flatRooms(k)
    },
  },
  /** Mannheim: kleines peruanisches Lokal mit Theke und bunten Tüchern */
  lokal: {
    floor: '#e9d3b0',
    floor2: '#c98b6a',
    pattern: 'kacheln',
    wall: '#fff3da',
    side: '#f6e2c0',
    sockel: '#1f8f8a',
    build: (k) => {
      // Theke mit Gläsern
      k.solid.push(B(3.0, 1.0, 0.85, '#8a5f3c', [-1.5, 0.5, -2.6]), B(3.2, 0.1, 1.0, '#e9c46a', [-1.5, 1.05, -2.55]))
      ;['#fff8e4', '#ffd23f', '#e8564a', '#8fbf4a'].forEach((c, i) => k.solid.push(C(0.08, 0.06, 0.2, c, [-2.5 + i * 0.6, 1.2, -2.5], 8)))
      // Regal mit Flaschen
      k.solid.push(B(2.6, 0.07, 0.3, DARKWOOD, [-1.5, 2.3, -3.2]))
      for (let i = 0; i < 7; i++) k.solid.push(C(0.07, 0.08, 0.36, ['#3f8f6d', '#6b3a1e', '#d9534a', '#e9c46a'][i % 4], [-2.6 + i * 0.36, 2.52, -3.2], 7))
      // gestreifte Tücher an der Wand
      ;['#d9534a', '#ffd23f', '#1f8f8a', '#ff8a3d', '#b79cff', '#d9534a', '#ffd23f', '#1f8f8a'].forEach((c, i) => k.solid.push(B(0.16, 1.5, 0.04, c, [1.0 + i * 0.16, 2.4, -3.27])))
      // zwei Tische
      for (const [x, z, col] of [
        [1.9, -0.4, '#f2b8c6'],
        [-2.3, 0.9, '#f2b8c6'],
      ] as [number, number, string][]) {
        k.solid.push(C(0.7, 0.7, 0.07, col, [x, 0.9, z], 16), C(0.07, 0.09, 0.88, IRON, [x, 0.45, z], 8), C(0.38, 0.44, 0.06, IRON, [x, 0.03, z], 12))
        k.solid.push(C(0.2, 0.16, 0.04, '#8fbf9f', [x - 0.2, 0.96, z + 0.1], 12), S(0.09, '#e9a23b', [x - 0.2, 1.0, z + 0.1], [1, 0.6, 1], 0), C(0.07, 0.05, 0.16, '#fff8e4', [x + 0.25, 1.02, z - 0.15], 8))
        k.glow.push(K(0.03, 0.09, '#ffb84d', [x + 0.05, 1.05, z + 0.3], 6))
        k.solid.push(C(0.06, 0.06, 0.1, '#4a6355', [x + 0.05, 0.98, z + 0.3], 8))
      }
      chair(k, 0.9, -0.4, Math.PI / 2, '#5f8f6a')
      chair(k, 2.9, -0.4, -Math.PI / 2, '#5f8f6a')
      chair(k, -2.3, -0.1, 0, '#5f8f6a')
      plant(k, 2.8, 2.2)
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** München: das Hotelzimmer mit roter Samtbank, Marmortisch und Frühstück */
  hotel: {
    floor: '#d6b488',
    floor2: '#c4a074',
    pattern: 'dielen',
    wall: '#cfd6d4',
    side: '#c3cbc9',
    rug: '#b5483f',
    build: (k) => {
      // rote Samtbank an der Rückwand, Kissen
      k.solid.push(B(3.0, 0.5, 0.95, '#9c3b34', [-1.8, 0.35, -2.6]), B(3.0, 0.95, 0.3, '#8a322c', [-1.8, 0.85, -2.98]))
      for (let i = 0; i < 6; i++) k.solid.push(B(0.03, 0.9, 0.31, '#7a2a25', [-3.05 + i * 0.5, 0.86, -2.975]))
      k.solid.push(B(0.6, 0.5, 0.22, '#f1e6cf', [-2.9, 0.82, -2.7], [-0.3, 0, 0.1]), B(0.55, 0.48, 0.22, '#3f3a36', [-0.75, 0.82, -2.7], [-0.3, 0, -0.1]))
      // Wandbord mit dem rosa Bild und einer Skulptur
      k.solid.push(B(3.2, 0.06, 0.24, WOOD, [-1.8, 1.36, -3.18]), B(1.0, 1.0, 0.06, '#2f2c2a', [-1.5, 1.9, -3.2], [-0.08, 0, 0]), B(0.9, 0.9, 0.07, '#f2b8a6', [-1.5, 1.9, -3.19], [-0.08, 0, 0]))
      k.solid.push(S(0.2, '#6b4a3f', [-1.42, 2.0, -3.14], [1, 1.1, 0.2]), B(0.42, 0.36, 0.04, '#b9cfc6', [-1.42, 1.66, -3.14], [-0.08, 0, 0]), C(0.1, 0.1, 0.02, '#ff8a5c', [-1.8, 2.12, -3.14], 10, [1.5, 0, 0]))
      k.solid.push(K(0.16, 0.5, '#bdb7ae', [-2.7, 1.64, -3.16], 5))
      // runder Marmortisch mit Frühstück
      k.solid.push(C(0.75, 0.75, 0.07, '#f2f0ec', [-1.9, 0.88, -1.0], 18), C(0.07, 0.09, 0.86, '#b08d57', [-1.9, 0.44, -1.0], 8), C(0.4, 0.46, 0.05, '#b08d57', [-1.9, 0.03, -1.0], 12))
      k.solid.push(C(0.22, 0.18, 0.04, '#6f7f6c', [-2.15, 0.94, -0.85], 12), S(0.1, '#f1c27a', [-2.2, 0.98, -0.85], [1, 0.5, 1], 0), S(0.04, '#e8564a', [-2.05, 0.99, -0.8], 1, 0), S(0.04, '#fff8e4', [-2.1, 0.99, -0.95], 1, 0))
      k.solid.push(C(0.2, 0.16, 0.04, '#6f7f6c', [-1.6, 0.94, -1.15], 12), S(0.09, '#ff8a3d', [-1.62, 1.02, -1.2], 1, 1), S(0.08, '#e8564a', [-1.5, 1.01, -1.08], 1, 1))
      k.solid.push(C(0.07, 0.08, 0.3, '#e9c46a', [-1.55, 1.07, -0.62], 8), C(0.05, 0.05, 0.22, '#f27a8a', [-2.25, 1.03, -1.3], 8), C(0.06, 0.05, 0.12, '#3f4a44', [-1.9, 0.98, -0.6], 8))
      // Bett rechts hinten
      k.solid.push(B(2.2, 0.5, 2.4, '#fff8e4', [2.3, 0.4, -2.2]), B(2.3, 0.3, 2.5, DARKWOOD, [2.3, 0.15, -2.2]), B(2.3, 1.2, 0.16, '#6f7f6c', [2.3, 0.9, -3.3]), B(2.2, 0.12, 1.3, '#b5483f', [2.3, 0.7, -1.7]))
      k.solid.push(B(0.8, 0.2, 0.5, '#ffffff', [1.75, 0.75, -2.95]), B(0.8, 0.2, 0.5, '#ffffff', [2.85, 0.75, -2.95]))
      // Balkonfenster links
      k.solid.push(B(0.08, 3.1, 1.8, '#fffaf0', [-3.27, 1.6, 0.6]), B(0.07, 3.2, 0.4, '#a79c8f', [-3.2, 1.7, 1.75]))
      k.glow.push(B(0.04, 2.8, 1.5, '#dff1ff', [-3.235, 1.6, 0.6]))
      k.solid.push(B(0.05, 2.8, 0.06, '#fffaf0', [-3.2, 1.6, 0.6]))
      floorLamp(k, 2.9, 1.2)
      plant(k, -2.8, 2.5, 0.9)
    },
  },
  /** Botanischer Garten: das Tropenhaus mit großen Blättern, Palme und einem kleinen Weg */
  tropenhaus: {
    floor: '#c9b08a',
    floor2: '#b89a72',
    pattern: 'kacheln',
    wall: '#dff1ea',
    side: '#d3eae2',
    build: (k) => {
      // Glaswand mit Sprossen
      for (let i = 0; i < 7; i++) k.solid.push(B(0.07, 5.6, 0.07, '#ffffff', [-3.1 + i * 1.03, 2.9, -3.26]))
      for (const y of [1.6, 3.2, 4.8]) k.solid.push(B(6.6, 0.07, 0.07, '#ffffff', [0, y, -3.26]))
      k.glow.push(B(6.5, 3.4, 0.03, '#e9fbff', [0, 3.6, -3.285]))
      // Beete links und rechts
      k.solid.push(B(2.2, 0.36, 1.7, '#8a6a4a', [-2.5, 0.18, -2.5]), B(2.0, 0.1, 1.5, '#5a4030', [-2.5, 0.37, -2.5]), B(2.0, 0.36, 2.0, '#8a6a4a', [2.5, 0.18, -2.3]), B(1.8, 0.1, 1.8, '#5a4030', [2.5, 0.37, -2.3]))
      // Bananenstaude: Stamm und große Blätter
      k.solid.push(C(0.14, 0.2, 2.6, '#8fae5a', [2.6, 1.7, -2.5], 8))
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05
        k.solid.push(B(1.7, 0.04, 0.5, i % 2 ? '#4fa05c' : '#5fb06a', [2.6 + Math.cos(a) * 0.75, 3.0 - (i % 3) * 0.16, -2.5 + Math.sin(a) * 0.75], [0, -a, -0.45]))
      }
      // Palme links
      k.solid.push(C(0.12, 0.17, 3.2, '#9a7a52', [-2.7, 2.0, -2.7], 7))
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9
        k.solid.push(B(1.5, 0.03, 0.28, '#3f9a5a', [-2.7 + Math.cos(a) * 0.68, 3.55, -2.7 + Math.sin(a) * 0.68], [0, -a, -0.6]))
      }
      // Monstera, Farne, bunte Blattpflanzen
      for (const [x, z, s, c] of [
        [-2.0, -2.1, 0.5, '#3f9a5a'],
        [-3.0, -1.9, 0.42, '#5fb06a'],
        [1.9, -1.7, 0.46, '#4fa05c'],
        [3.0, -1.6, 0.4, '#6fbf5a'],
        [2.2, -2.9, 0.5, '#3f9a5a'],
      ] as [number, number, number, string][])
        k.solid.push(S(s, c, [x, 0.4 + s * 0.8, z], [1, 0.8, 1]))
      for (const [x, z, c] of [
        [-1.7, -1.75, '#ff8a3d'],
        [-2.9, -2.6, '#e8564a'],
        [1.7, -2.3, '#ffd23f'],
        [3.0, -2.7, '#ff9db0'],
      ] as [number, number, string][])
        k.solid.push(S(0.12, c, [x, 1.15, z], 1, 0))
      // hängende Pflanze und Gießkanne
      k.solid.push(B(0.02, 1.6, 0.02, IRON, [0.2, 5.0, -2.9]), C(0.22, 0.16, 0.22, '#e08a5b', [0.2, 4.1, -2.9], 10), S(0.34, '#5fb06a', [0.2, 4.0, -2.9], [1, 1.5, 1]))
      k.solid.push(C(0.16, 0.14, 0.26, '#5fb8c9', [2.8, 0.14, 0.4], 10), C(0.03, 0.03, 0.34, '#3f95a8', [2.98, 0.24, 0.4], 6, [0, 0, -0.9]))
      // Bank und Schild
      k.solid.push(B(1.4, 0.08, 0.45, WOOD, [0.2, 0.5, -2.9]), B(0.08, 0.5, 0.4, DARKWOOD, [-0.4, 0.25, -2.9]), B(0.08, 0.5, 0.4, DARKWOOD, [0.8, 0.25, -2.9]))
      plant(k, -2.8, 1.2, 1.2)
      k.solid.push(B(0.05, 0.7, 0.05, DARKWOOD, [-1.2, 0.35, -1.6]), B(0.6, 0.34, 0.04, '#fff8e4', [-1.2, 0.8, -1.6], [-0.2, 0, 0]))
    },
  },
  /** Miniballer: das Vereinsheim mit Pokalvitrine, Kicker, Trikots an der Wand und Bällen */
  vereinsheim: {
    floor: '#e9d9b8',
    floor2: '#d9c49c',
    pattern: 'dielen',
    wall: '#fff6e4',
    side: '#f6ecd6',
    sockel: '#3f9a3a',
    rug: '#3f9a3a',
    build: (k) => {
      // Pokalvitrine (hier funkelt die Erinnerung)
      k.solid.push(B(1.3, 2.2, 0.6, '#f1e6cf', [1.6, 1.1, -2.0]), B(1.34, 0.08, 0.64, DARKWOOD, [1.6, 2.24, -2.0]))
      k.glow.push(B(1.1, 1.5, 0.04, '#dff4ff', [1.6, 1.35, -1.68]))
      k.solid.push(B(1.1, 0.05, 0.5, DARKWOOD, [1.6, 1.0, -2.0]), B(1.1, 0.05, 0.5, DARKWOOD, [1.6, 1.7, -2.0]))
      k.solid.push(C(0.14, 0.1, 0.06, '#3a2c28', [1.6, 1.06, -2.0], 10), C(0.05, 0.05, 0.14, PALETTE.gold, [1.6, 1.16, -2.0], 8), S(0.17, PALETTE.gold, [1.6, 1.38, -2.0], [1, 1.25, 1]), S(0.09, PALETTE.gold, [1.6, 1.6, -2.0], 1, 0))
      for (const x of [1.25, 1.95]) k.solid.push(C(0.1, 0.1, 0.03, x < 1.6 ? '#c9ced6' : '#c98b4a', [x, 1.78, -2.0], 12, [Math.PI / 2, 0, 0]), B(0.03, 0.2, 0.01, '#d9534a', [x, 1.92, -1.98]))
      // Kicker
      k.solid.push(B(1.5, 0.1, 0.9, '#3f9a3a', [-1.4, 0.82, -0.4]), B(1.56, 0.5, 0.08, WOOD, [-1.4, 0.9, -0.85]), B(1.56, 0.5, 0.08, WOOD, [-1.4, 0.9, 0.05]), B(0.08, 0.5, 0.95, WOOD, [-2.18, 0.9, -0.4]), B(0.08, 0.5, 0.95, WOOD, [-0.62, 0.9, -0.4]))
      for (const [x, z] of [[-2.1, -0.75], [-0.7, -0.75], [-2.1, -0.05], [-0.7, -0.05]]) k.solid.push(B(0.08, 0.8, 0.08, DARKWOOD, [x, 0.4, z]))
      for (let i = 0; i < 4; i++) {
        const x = -1.95 + i * 0.37
        k.solid.push(C(0.02, 0.02, 1.3, IRON, [x, 1.08, -0.4], 6, [Math.PI / 2, 0, 0]), S(0.03, '#2f2c2a', [x, 1.08, 0.25], 1, 0))
        for (let j = 0; j < 3; j++) k.solid.push(B(0.07, 0.16, 0.07, i % 2 ? '#e8564a' : '#5b8fc7', [x, 0.96, -0.72 + j * 0.3]))
      }
      k.solid.push(S(0.03, '#ffffff', [-1.3, 0.9, -0.3], 1, 0))
      // Trikots mit Nummern an der Rückwand
      ;[['#e8564a', -2.4], ['#ffffff', -1.6], ['#e8564a', -0.8]].forEach(([c, x], i) => {
        k.solid.push(B(0.6, 0.72, 0.04, c as string, [x as number, 2.5, -3.26]), B(0.9, 0.2, 0.04, c as string, [x as number, 2.76, -3.26]))
        k.solid.push(B(0.12, 0.3, 0.02, i % 2 ? '#2f2c2a' : '#ffffff', [(x as number) - 0.08, 2.45, -3.23]), B(0.12, 0.3, 0.02, i % 2 ? '#2f2c2a' : '#ffffff', [(x as number) + 0.1, 2.45, -3.23]))
      })
      // Wimpel über der Theke, Ergebnistafel an der Seite
      for (let i = 0; i < 7; i++) k.solid.push(K(0.12, 0.3, i % 2 ? '#ffd23f' : '#3f9a3a', [-2.7 + i * 0.6, 3.5, -3.1], 4, [Math.PI, 0, 0]))
      k.solid.push(B(0.06, 1.0, 1.5, '#1f3a2a', [-3.26, 2.3, 0.6]), B(0.02, 0.4, 0.14, '#ffffff', [-3.22, 2.3, 0.25], [0, 0, 0]), B(0.02, 0.4, 0.14, '#ffffff', [-3.22, 2.3, 0.95]), B(0.02, 0.05, 0.1, '#ffffff', [-3.22, 2.3, 0.6]))
      // Bank, Bälle, Schuhe
      k.solid.push(B(2.2, 0.08, 0.42, WOOD, [-1.5, 0.48, -2.9]), B(0.1, 0.46, 0.4, DARKWOOD, [-2.4, 0.24, -2.9]), B(0.1, 0.46, 0.4, DARKWOOD, [-0.6, 0.24, -2.9]))
      for (const [x, z] of [[2.6, 0.9], [2.2, 1.4]]) {
        k.solid.push(S(0.22, '#ffffff', [x, 0.22, z]))
        for (let i = 0; i < 5; i++) k.solid.push(S(0.06, '#2f2c2a', [x + Math.cos(i * 1.26) * 0.2, 0.22 + Math.sin(i * 0.9) * 0.14, z + Math.sin(i * 1.26) * 0.2], 1, 0))
      }
      k.solid.push(B(0.3, 0.14, 0.14, '#5b8fc7', [-1.9, 0.07, -2.5]), B(0.3, 0.14, 0.14, '#5b8fc7', [-1.5, 0.07, -2.45], [0, 0.3, 0]))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Neckar: der Bootsverleih mit Schwimmwesten, Paddeln, einem Kanu an der Wand und der Schwimm-Urkunde */
  bootsverleih: {
    floor: '#c9a676',
    floor2: '#b98f5e',
    pattern: 'dielen',
    wall: '#dfeaf3',
    side: '#d2e0ec',
    rug: '#5b8fc7',
    build: (k) => {
      // Schwimmwesten an Haken (die Erinnerung: die Weste vorn links auf dem Ständer)
      k.solid.push(B(3.0, 0.08, 0.1, DARKWOOD, [-1.6, 2.5, -3.24]))
      ;['#ff8a3d', '#e8564a', '#ffd23f', '#ff8a3d'].forEach((c, i) => {
        const x = -2.7 + i * 0.75
        k.solid.push(B(0.5, 0.62, 0.16, c, [x, 2.1, -3.15]), B(0.08, 0.5, 0.17, '#2f2c2a', [x, 2.1, -3.15]), B(0.44, 0.06, 0.18, '#2f2c2a', [x, 1.95, -3.15]), S(0.05, IRON, [x, 2.5, -3.17], 1, 0))
      })
      k.solid.push(C(0.05, 0.06, 1.7, DARKWOOD, [-1.8, 0.85, -1.6], 6), C(0.3, 0.34, 0.08, DARKWOOD, [-1.8, 0.04, -1.6], 10), B(0.56, 0.66, 0.34, '#ff8a3d', [-1.8, 1.4, -1.6]), B(0.1, 0.56, 0.36, '#2f2c2a', [-1.8, 1.4, -1.6]), S(0.18, '#ff8a3d', [-1.8, 1.8, -1.6], [1, 0.5, 1]))
      // Kanu an der rechten Wand, Paddel darunter
      k.solid.push(B(0.3, 0.42, 3.2, '#ffd23f', [3.15, 2.6, -0.6]), S(0.22, '#ffd23f', [3.15, 2.6, -2.2], [1, 1, 1.6]), S(0.22, '#ffd23f', [3.15, 2.6, 1.0], [1, 1, 1.6]), B(0.1, 0.3, 1.0, '#3a2c28', [3.0, 2.6, -0.6]))
      for (const z of [-1.5, -0.6, 0.3]) k.solid.push(B(0.05, 1.9, 0.06, '#e0a85e', [3.2, 1.0, z], [0, 0, 0.1]), B(0.05, 0.5, 0.22, '#5b8fc7', [3.13, 1.85, z], [0, 0, 0.1]))
      // Theke mit Glocke und Liste
      k.solid.push(B(2.2, 1.0, 0.7, WOOD, [1.5, 0.5, -2.6]), B(2.3, 0.08, 0.8, '#f1e6cf', [1.5, 1.04, -2.6]), S(0.09, PALETTE.gold, [2.2, 1.14, -2.5], [1, 0.8, 1]), B(0.4, 0.01, 0.5, '#fffaf0', [1.0, 1.09, -2.5], [0, 0.2, 0]))
      // die Schwimm-Urkunde gerahmt, Rettungsring
      k.solid.push(B(0.7, 0.9, 0.05, DARKWOOD, [1.5, 2.4, -3.26]), B(0.6, 0.8, 0.03, '#fffaf0', [1.5, 2.4, -3.22]), S(0.07, PALETTE.gold, [1.65, 2.15, -3.19], 1, 0))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.42, 0.03, 0.01, '#8a8f99', [1.5, 2.6 - i * 0.12, -3.2]))
      k.solid.push(C(0.42, 0.42, 0.1, '#fff8e4', [2.6, 2.3, -3.22], 16, [Math.PI / 2, 0, 0]), C(0.24, 0.24, 0.11, '#dfeaf3', [2.6, 2.3, -3.215], 14, [Math.PI / 2, 0, 0]))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.18, 0.18, 0.11, '#d9534a', [2.6 + Math.cos(i * 1.57 + 0.78) * 0.33, 2.3 + Math.sin(i * 1.57 + 0.78) * 0.33, -3.215]))
      // Badelatschen, Eimer, Seil
      k.solid.push(B(0.24, 0.04, 0.42, '#5fb8c9', [-2.6, 0.02, 1.2]), B(0.24, 0.04, 0.42, '#5fb8c9', [-2.3, 0.02, 1.25]), C(0.22, 0.18, 0.3, '#d9534a', [2.7, 0.15, 1.0], 10))
      k.solid.push(C(0.3, 0.3, 0.14, '#e0c98a', [-2.7, 0.07, -0.4], 12), C(0.14, 0.14, 0.16, '#c9a676', [-2.7, 0.07, -0.4], 10))
      lights(k, [-3.2, 5.2, 3.2], [3.2, 5.2, 3.2], 12, 0.45)
    },
  },
  /** Radweg: der Fahrradladen mit zwei Rädern, Werkbank, Helmen und dem großen Tacho */
  fahrradladen: {
    floor: '#d9d2c4',
    floor2: '#c9c1b2',
    pattern: 'kacheln',
    wall: '#fff3da',
    side: '#f6e9cf',
    sockel: '#e8564a',
    build: (k) => {
      const bike = (x: number, z: number, color: string) => {
        for (const dz of [-0.55, 0.55]) k.solid.push(C(0.4, 0.4, 0.05, '#2f2c2a', [x, 0.4, z + dz], 16, [0, 0, Math.PI / 2]), C(0.3, 0.3, 0.06, '#c9ced6', [x, 0.4, z + dz], 12, [0, 0, Math.PI / 2]))
        k.solid.push(B(0.05, 0.05, 0.8, color, [x, 0.68, z], [0.5, 0, 0]), B(0.05, 0.05, 0.6, color, [x, 0.62, z + 0.28], [-0.9, 0, 0]), B(0.05, 0.05, 0.5, color, [x, 0.85, z - 0.1], [0.2, 0, 0]))
        k.solid.push(B(0.05, 0.6, 0.05, color, [x, 0.7, z - 0.5], [0.25, 0, 0]), B(0.05, 0.5, 0.05, color, [x, 0.75, z + 0.42]))
        k.solid.push(B(0.3, 0.07, 0.2, '#3a2c28', [x, 1.02, z + 0.42]), B(0.5, 0.04, 0.04, '#3a2c28', [x, 1.05, z - 0.62]), C(0.11, 0.11, 0.03, '#2f2c2a', [x + 0.1, 0.4, z], 10, [0, 0, Math.PI / 2]))
      }
      bike(-2.2, -1.6, '#e8564a')
      bike(-1.0, -1.6, '#5b8fc7')
      for (const x of [-2.2, -1.0]) k.solid.push(B(0.5, 0.08, 0.3, IRON, [x, 0.06, -2.2]))
      // Werkbank mit Werkzeug, Schlauch und Pumpe
      k.solid.push(B(2.4, 0.1, 0.8, WOOD, [1.8, 0.95, -2.7]), B(2.4, 0.9, 0.7, '#8a5f3c', [1.8, 0.45, -2.75]))
      k.solid.push(B(0.3, 0.04, 0.06, IRON, [1.2, 1.02, -2.6], [0, 0.4, 0]), B(0.36, 0.04, 0.05, '#e8564a', [1.8, 1.02, -2.55], [0, -0.3, 0]), C(0.16, 0.16, 0.04, '#2f2c2a', [2.5, 1.02, -2.7], 14), C(0.05, 0.05, 0.04, '#c9ced6', [2.5, 1.02, -2.7], 8))
      k.solid.push(C(0.04, 0.05, 0.7, '#5b8fc7', [2.9, 0.35, -1.9], 8), B(0.3, 0.04, 0.04, '#2f2c2a', [2.9, 0.72, -1.9]))
      // Wandbrett mit Schlüsseln, Helme auf dem Regal
      k.solid.push(B(2.4, 0.06, 0.22, DARKWOOD, [1.8, 2.0, -3.2]))
      ;['#e8564a', '#ffd23f', '#5b8fc7', '#3f9a3a'].forEach((c, i) => k.solid.push(S(0.2, c, [0.9 + i * 0.6, 2.18, -3.15], [1, 0.75, 1.1]), B(0.2, 0.05, 0.3, c, [0.9 + i * 0.6, 2.05, -2.98])))
      for (let i = 0; i < 6; i++) k.solid.push(B(0.04, 0.3 + (i % 3) * 0.08, 0.04, IRON, [0.8 + i * 0.4, 2.65, -3.24]))
      // der große Tacho: 1000 km
      k.solid.push(C(0.55, 0.55, 0.06, '#2f2c2a', [-1.6, 2.6, -3.23], 24, [Math.PI / 2, 0, 0]), C(0.47, 0.47, 0.05, '#fff8e4', [-1.6, 2.6, -3.2], 24, [Math.PI / 2, 0, 0]))
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 1.25 - i * (Math.PI * 1.5) / 8
        k.solid.push(B(0.03, 0.1, 0.02, '#2f2c2a', [-1.6 + Math.cos(a) * 0.38, 2.6 + Math.sin(a) * 0.38, -3.17], [0, 0, a - Math.PI / 2]))
      }
      k.solid.push(B(0.04, 0.4, 0.02, '#e8564a', [-1.6 + 0.1, 2.72, -3.16], [0, 0, -0.9]), S(0.04, '#2f2c2a', [-1.6, 2.6, -3.15], 1, 0))
      k.glow.push(B(0.5, 0.16, 0.02, '#ffe39a', [-1.6, 2.32, -3.17]))
      // Reifenstapel, Flickzeug, Trinkflasche
      for (let i = 0; i < 4; i++) k.solid.push(C(0.36, 0.36, 0.12, '#2f2c2a', [2.6, 0.07 + i * 0.13, 1.0], 16), C(0.22, 0.22, 0.13, '#3a3a3a', [2.6, 0.07 + i * 0.13, 1.0], 12))
      k.solid.push(B(0.3, 0.1, 0.2, '#ffd23f', [-2.6, 0.05, 1.3]), C(0.06, 0.05, 0.28, '#5fb8c9', [-2.2, 0.14, 1.4], 8))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** San Marino: die Camping-Rezeption mit Landkarte, Zelt, Gaskartuschen, Kühlbox und Gondel-Poster */
  campingkiosk: {
    floor: '#d9b98a',
    floor2: '#c9a676',
    pattern: 'dielen',
    wall: '#fff6e4',
    side: '#f6ead0',
    sockel: '#ff8a3d',
    build: (k) => {
      // Rezeption mit Glocke, Schlüsselbrett
      k.solid.push(B(2.6, 1.0, 0.7, '#d9a05a', [-1.6, 0.5, -2.6]), B(2.7, 0.08, 0.8, '#f1e6cf', [-1.6, 1.04, -2.6]), S(0.09, PALETTE.gold, [-0.7, 1.14, -2.5], [1, 0.8, 1]))
      k.solid.push(B(0.5, 0.3, 0.02, '#fffaf0', [-2.3, 1.06, -2.5], [-1.2, 0.2, 0]), B(0.8, 0.5, 0.05, DARKWOOD, [-2.8, 2.0, -3.25]))
      for (let i = 0; i < 6; i++) k.solid.push(S(0.03, PALETTE.gold, [-3.05 + (i % 3) * 0.25, 2.1 - Math.floor(i / 3) * 0.2, -3.21], 1, 0))
      // Landkarte mit Weg und roter Nadel, Fahne von San Marino
      k.solid.push(B(1.7, 1.2, 0.04, '#e9f1d8', [-1.3, 2.5, -3.26]), B(1.76, 1.26, 0.03, DARKWOOD, [-1.3, 2.5, -3.27]))
      k.solid.push(B(0.6, 0.3, 0.02, '#bfe6f2', [-1.7, 2.3, -3.23]), B(0.3, 0.5, 0.02, '#c9b08a', [-1.0, 2.6, -3.23]))
      for (let i = 0; i < 5; i++) k.solid.push(B(0.18, 0.03, 0.02, '#d9534a', [-1.9 + i * 0.22, 2.3 + i * 0.1, -3.22], [0, 0, 0.45]))
      k.solid.push(S(0.06, '#d9534a', [-0.95, 2.8, -3.2], 1, 0), C(0.01, 0.01, 0.1, IRON, [-0.95, 2.74, -3.2], 4))
      k.solid.push(C(0.03, 0.03, 1.1, IRON, [0.4, 1.55, -3.1], 6), B(0.5, 0.17, 0.02, '#ffffff', [0.68, 2.0, -3.1]), B(0.5, 0.17, 0.02, '#5fb8c9', [0.68, 1.83, -3.1]))
      // kleines Zelt zum Angucken, Isomatte, Lampe
      k.solid.push(B(1.6, 0.06, 1.5, '#ff8a3d', [1.35, 0.5, -1.4], [0, 0, 0.95]), B(1.6, 0.06, 1.5, '#ff8a3d', [2.45, 0.5, -1.4], [0, 0, -0.95]), B(0.06, 0.06, 1.6, '#2f2c2a', [1.9, 0.98, -1.4]))
      k.solid.push(B(1.0, 0.1, 1.4, '#3f4a44', [1.9, 0.04, -1.4]), B(0.9, 0.08, 0.5, '#5b8fc7', [1.9, 0.12, -1.4]), B(0.4, 0.3, 0.3, '#ffd23f', [2.6, 0.15, -0.2]))
      k.glow.push(S(0.08, '#ffd98a', [1.9, 0.5, -0.5], 1, 0))
      // Regal mit Gaskartuschen, Dosen und Marshmallows
      k.solid.push(B(0.5, 2.2, 1.8, '#f1e6cf', [2.95, 1.1, 1.1]))
      for (let i = 0; i < 3; i++) k.solid.push(B(0.46, 0.04, 1.7, DARKWOOD, [2.95, 0.6 + i * 0.6, 1.1]))
      for (let i = 0; i < 4; i++) k.solid.push(C(0.1, 0.1, 0.34, '#5b8fc7', [2.95, 0.79, 0.45 + i * 0.4], 8))
      for (let i = 0; i < 5; i++) k.solid.push(C(0.09, 0.09, 0.22, i % 2 ? '#e8564a' : '#ffd23f', [2.95, 1.33, 0.4 + i * 0.35], 8))
      k.solid.push(B(0.3, 0.36, 0.5, '#fff8e4', [2.95, 2.0, 0.6]), S(0.08, '#ff9db0', [2.95, 2.0, 0.9], 1, 0), S(0.08, '#fff8e4', [2.95, 2.0, 1.1], 1, 0), S(0.08, '#ff9db0', [2.95, 2.0, 1.3], 1, 0))
      // Kühlbox und Klappstuhl, Gondel-Poster an der Seitenwand
      k.solid.push(B(0.7, 0.5, 0.45, '#1f8f8a', [-2.6, 0.25, 0.6]), B(0.72, 0.1, 0.47, '#fff8e4', [-2.6, 0.54, 0.6]))
      chair(k, -1.6, 1.2, Math.PI / 2 + 0.3, '#ff8a3d')
      k.solid.push(B(0.05, 1.3, 1.0, '#fffaf0', [-3.26, 2.3, 1.2]), B(0.03, 1.0, 0.8, '#bfe6f2', [-3.24, 2.35, 1.2]), B(0.03, 0.3, 0.26, '#d9534a', [-3.22, 2.4, 1.2]), B(0.03, 0.02, 0.9, IRON, [-3.21, 2.62, 1.2], [0.1, 0, 0]))
      k.solid.push(B(0.03, 0.4, 0.5, '#9fae6a', [-3.23, 1.9, 1.2]))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Kanu-Rennen: das Vereinsheim mit Medaillenwand, Pokalen, Kajak unter der Decke und Startnummern */
  kanuclub: {
    floor: '#e9d3b0',
    floor2: '#c98b6a',
    pattern: 'dielen',
    wall: '#e8f3e4',
    side: '#dcebd6',
    sockel: '#2f7a4a',
    rug: '#2f7a4a',
    build: (k) => {
      // Medaillenwand: Brett mit Bändern und Medaillen, davor die Säule mit dem Pokal (die Erinnerung)
      k.solid.push(B(2.0, 1.5, 0.05, '#2f3a30', [1.6, 2.5, -3.26]), B(2.06, 1.56, 0.04, WOOD, [1.6, 2.5, -3.27]))
      ;[PALETTE.gold, '#c9ced6', '#c98b4a', PALETTE.gold, PALETTE.gold, '#c9ced6', PALETTE.gold, '#c98b4a'].forEach((c, i) => {
        const x = 0.85 + (i % 4) * 0.5
        const y = 2.75 - Math.floor(i / 4) * 0.6
        k.solid.push(B(0.05, 0.3, 0.02, i % 2 ? '#d9534a' : '#2f7a4a', [x, y + 0.18, -3.23]), C(0.1, 0.1, 0.03, c, [x, y, -3.22], 12, [Math.PI / 2, 0, 0]))
        k.glow.push(C(0.05, 0.05, 0.01, '#fff3c4', [x, y, -3.2], 8, [Math.PI / 2, 0, 0]))
      })
      k.solid.push(B(0.9, 1.1, 0.9, '#f1e6cf', [1.6, 0.55, -1.6]), B(1.0, 0.08, 1.0, DARKWOOD, [1.6, 1.14, -1.6]))
      k.solid.push(C(0.16, 0.12, 0.06, '#3a2c28', [1.6, 1.21, -1.6], 10), C(0.05, 0.05, 0.16, PALETTE.gold, [1.6, 1.32, -1.6], 8), S(0.2, PALETTE.gold, [1.6, 1.58, -1.6], [1, 1.25, 1]), S(0.1, PALETTE.gold, [1.6, 1.84, -1.6], 1, 0))
      for (const sx of [-1, 1]) k.solid.push(C(0.05, 0.05, 0.3, PALETTE.gold, [1.6 + sx * 0.26, 1.58, -1.6], 8, [0, 0, sx * 0.5]))
      // Kajak unter der Decke, Paddel im Ständer
      k.solid.push(B(0.5, 0.3, 3.4, '#ffd23f', [-1.2, 3.6, -0.6]), S(0.25, '#ffd23f', [-1.2, 3.6, -2.3], [1, 1, 1.8]), S(0.25, '#ffd23f', [-1.2, 3.6, 1.1], [1, 1, 1.8]), B(0.3, 0.1, 0.8, '#2f2c2a', [-1.2, 3.78, -0.6]))
      for (const z of [-2.1, 0.9]) k.solid.push(B(0.02, 1.6, 0.02, IRON, [-1.2, 4.6, z]))
      k.solid.push(B(0.6, 0.1, 0.4, DARKWOOD, [-2.8, 0.05, -2.6]))
      for (let i = 0; i < 3; i++) k.solid.push(B(0.05, 2.1, 0.06, '#e0a85e', [-2.95 + i * 0.15, 1.05, -2.6 + (i - 1) * 0.08], [0, 0, 0.12]), B(0.05, 0.5, 0.24, i % 2 ? '#2f7a4a' : '#d9534a', [-2.95 + i * 0.15, 2.1, -2.6 + (i - 1) * 0.08], [0, 0, 0.12]))
      // Tisch mit Startnummern, Trinkflasche und Zeitnehmer
      k.solid.push(B(1.6, 0.08, 0.8, WOOD, [-1.6, 0.85, -2.6]), B(1.5, 0.8, 0.7, '#8a5f3c', [-1.6, 0.4, -2.6]))
      for (let i = 0; i < 3; i++) k.solid.push(B(0.3, 0.01, 0.38, '#ffffff', [-2.1 + i * 0.45, 0.9, -2.55], [0, (i - 1) * 0.2, 0]), B(0.12, 0.012, 0.16, '#2f2c2a', [-2.1 + i * 0.45, 0.9, -2.55]))
      k.solid.push(C(0.06, 0.05, 0.3, '#5fb8c9', [-1.0, 1.04, -2.75], 8), C(0.12, 0.12, 0.04, '#2f2c2a', [-2.2, 0.92, -2.85], 12, [Math.PI / 2, 0, 0]))
      // kleines Podest 1·2·3 und Vereinswimpel
      k.solid.push(B(0.6, 0.5, 0.6, WOOD, [-1.8, 0.25, 1.2]), B(0.6, 0.35, 0.6, WOOD, [-2.4, 0.17, 1.2]), B(0.6, 0.2, 0.6, WOOD, [-1.2, 0.1, 1.2]))
      k.solid.push(B(0.2, 0.2, 0.02, '#ffffff', [-1.8, 0.3, 1.51]), B(0.2, 0.16, 0.02, '#ffffff', [-2.4, 0.2, 1.51]), B(0.2, 0.12, 0.02, '#ffffff', [-1.2, 0.12, 1.51]))
      k.solid.push(K(0.3, 1.0, '#2f7a4a', [-3.1, 2.6, 0.4], 3, [Math.PI, 0, Math.PI / 2]), B(0.04, 0.35, 0.02, '#ffffff', [-3.05, 2.6, 0.4]))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Legoland: der Bausteine-Laden mit Regalen voller Kisten, Riesenstein, Ampel und dem Führerschein-Schalter */
  legoladen: {
    floor: '#fff6e4',
    floor2: '#ffd23f',
    pattern: 'kacheln',
    wall: '#fffaf0',
    side: '#f6f0e4',
    sockel: '#e8564a',
    build: (k) => {
      const COLS = ['#e8564a', '#ffd23f', '#5b8fc7', '#3f9a3a', '#ff8a3d', '#ffffff']
      // Regale links und hinten mit Kisten
      k.solid.push(B(0.5, 2.6, 2.6, '#f1e6cf', [-3.0, 1.3, -1.6]))
      for (let i = 0; i < 3; i++) {
        k.solid.push(B(0.46, 0.04, 2.5, DARKWOOD, [-3.0, 0.5 + i * 0.8, -1.6]))
        for (let j = 0; j < 4; j++) k.solid.push(B(0.42, 0.42, 0.52, COLS[(i * 4 + j) % 6], [-3.0, 0.74 + i * 0.8, -2.5 + j * 0.6]), B(0.1, 0.1, 0.1, '#ffffff', [-2.77, 0.74 + i * 0.8, -2.5 + j * 0.6]))
      }
      k.solid.push(B(2.0, 0.05, 0.3, DARKWOOD, [-1.5, 2.2, -3.15]), B(2.0, 0.05, 0.3, DARKWOOD, [-1.5, 2.9, -3.15]))
      for (let j = 0; j < 4; j++) k.solid.push(B(0.42, 0.5, 0.26, COLS[(j + 2) % 6], [-2.2 + j * 0.48, 2.47, -3.15]), B(0.42, 0.5, 0.26, COLS[(j + 4) % 6], [-2.2 + j * 0.48, 3.17, -3.15]))
      // Riesensteine zum Klettern: drei Steine mit Noppen
      ;[['#e8564a', -1.3, -1.4, 0], ['#5b8fc7', -1.3, -1.4, 1], ['#ffd23f', -0.6, -0.4, 0]].forEach(([c, x, z, lvl]) => {
        const y = 0.3 + (lvl as number) * 0.6
        k.solid.push(B(1.1, 0.6, 0.55, c as string, [x as number, y, z as number]))
        for (let i = 0; i < 4; i++) k.solid.push(C(0.1, 0.1, 0.08, c as string, [(x as number) - 0.4 + (i % 2) * 0.8, y + 0.34, (z as number) - 0.13 + Math.floor(i / 2) * 0.26], 10))
      })
      // Führerschein-Schalter (die Erinnerung): Theke, Ausweis, Stempel
      k.solid.push(B(1.4, 1.0, 0.7, '#5b8fc7', [1.6, 0.5, -2.0]), B(1.5, 0.1, 0.8, '#ffd23f', [1.6, 1.05, -2.0]))
      for (let i = 0; i < 3; i++) k.solid.push(C(0.1, 0.1, 0.08, '#ffd23f', [1.2 + i * 0.4, 1.14, -2.0], 10))
      k.solid.push(B(0.4, 0.26, 0.02, '#fff8e4', [1.5, 1.22, -1.75], [-0.6, 0.2, 0]), B(0.1, 0.12, 0.01, '#f3c9a5', [1.37, 1.25, -1.73], [-0.6, 0.2, 0]), B(0.18, 0.02, 0.01, '#2f2c2a', [1.6, 1.26, -1.72], [-0.6, 0.2, 0]))
      k.solid.push(C(0.06, 0.08, 0.12, '#2f2c2a', [2.1, 1.16, -2.1], 8), B(0.14, 0.04, 0.14, '#e8564a', [2.1, 1.12, -2.1]))
      k.solid.push(B(1.0, 0.5, 0.04, '#fffaf0', [1.6, 2.4, -3.26]), B(0.6, 0.08, 0.02, '#2f2c2a', [1.6, 2.5, -3.23]), B(0.4, 0.06, 0.02, '#2f2c2a', [1.6, 2.32, -3.23]))
      // Ampel und Stoppschild
      k.solid.push(C(0.04, 0.05, 1.6, IRON, [2.8, 0.8, 0.2], 8), B(0.24, 0.64, 0.2, '#2f2c2a', [2.8, 1.85, 0.2]))
      ;['#e8564a', '#ffd23f', '#3f9a3a'].forEach((c, i) => k.glow.push(S(0.07, c, [2.8, 2.05 - i * 0.2, 0.32], 1, 0)))
      k.solid.push(C(0.03, 0.03, 1.2, IRON, [2.6, 0.6, 1.4], 6), C(0.24, 0.24, 0.03, '#e8564a', [2.6, 1.3, 1.4], 8, [Math.PI / 2, 0, 0]), B(0.3, 0.06, 0.01, '#ffffff', [2.6, 1.3, 1.42]))
      // Spielauto vorn
      k.solid.push(B(0.7, 0.24, 0.4, '#e8564a', [-2.2, 0.3, 1.4]), B(0.4, 0.2, 0.36, '#bfe6f2', [-2.25, 0.5, 1.4]))
      for (const dx of [-0.24, 0.24]) for (const dz of [-0.22, 0.22]) k.solid.push(C(0.1, 0.1, 0.06, '#2f2c2a', [-2.2 + dx, 0.14, 1.4 + dz], 10, [Math.PI / 2, 0, 0]))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Technik-Museum: die Halle mit dem offenen Motor, Vitrine, Concorde-Modell, Propeller und Absperrseilen */
  museumshalle: {
    floor: '#cfd2d6',
    floor2: '#bfc3c9',
    pattern: 'kacheln',
    wall: '#e9ecef',
    side: '#dfe3e7',
    build: (k) => {
      // der Motor auf dem Tisch (die Erinnerung): Block, Zylinder, Schwungrad, Rohre
      k.solid.push(B(1.5, 0.08, 1.0, '#6b7079', [1.6, 0.9, -1.6]), B(0.1, 0.9, 0.1, '#6b7079', [1.0, 0.45, -2.0]), B(0.1, 0.9, 0.1, '#6b7079', [2.2, 0.45, -2.0]), B(0.1, 0.9, 0.1, '#6b7079', [1.0, 0.45, -1.2]), B(0.1, 0.9, 0.1, '#6b7079', [2.2, 0.45, -1.2]))
      k.solid.push(B(0.9, 0.5, 0.5, '#8a9099', [1.55, 1.2, -1.6]), B(0.3, 0.36, 0.4, '#5f646c', [2.1, 1.12, -1.6]))
      for (let i = 0; i < 4; i++) k.solid.push(C(0.09, 0.09, 0.28, '#c9ced6', [1.25 + i * 0.2, 1.58, -1.6], 10), C(0.04, 0.04, 0.16, '#3a3f47', [1.25 + i * 0.2, 1.78, -1.6], 6))
      k.solid.push(C(0.3, 0.3, 0.06, '#3a3f47', [1.05, 1.2, -1.6], 18, [0, 0, Math.PI / 2]), C(0.03, 0.03, 0.9, '#c98b4a', [1.6, 1.5, -1.3], 6, [0, 0, Math.PI / 2]), C(0.03, 0.03, 0.5, '#c98b4a', [2.0, 1.4, -1.3], 6))
      k.glow.push(S(0.06, '#ff8a3d', [1.9, 1.5, -1.3], 1, 0))
      // Absperrpfosten mit rotem Seil um den Motor
      for (const [x, z] of [[0.7, -2.4], [2.5, -2.4], [0.7, -0.8], [2.5, -0.8]]) k.solid.push(C(0.05, 0.06, 0.9, PALETTE.gold, [x, 0.45, z], 8), C(0.12, 0.14, 0.04, PALETTE.gold, [x, 0.02, z], 10), S(0.06, PALETTE.gold, [x, 0.92, z], 1, 0))
      k.solid.push(B(1.8, 0.05, 0.05, '#b5483f', [1.6, 0.78, -2.4]), B(0.05, 0.05, 1.6, '#b5483f', [0.7, 0.78, -1.6]), B(0.05, 0.05, 1.6, '#b5483f', [2.5, 0.78, -1.6]))
      // Vitrine mit Modellauto und Schild
      k.solid.push(B(1.2, 1.0, 1.0, '#f1e6cf', [-1.8, 0.5, -2.3]), B(1.24, 0.06, 1.04, DARKWOOD, [-1.8, 1.03, -2.3]))
      k.glow.push(B(1.0, 0.8, 0.9, '#e4f3ff', [-1.8, 1.48, -2.3]))
      k.solid.push(B(0.56, 0.16, 0.26, '#d9534a', [-1.8, 1.16, -2.3]), B(0.3, 0.12, 0.22, '#bfe6f2', [-1.8, 1.3, -2.3]))
      for (const dx of [-0.2, 0.2]) for (const dz of [-0.14, 0.14]) k.solid.push(C(0.06, 0.06, 0.04, '#2f2c2a', [-1.8 + dx, 1.08, -2.3 + dz], 8, [Math.PI / 2, 0, 0]))
      k.solid.push(C(0.02, 0.02, 0.9, IRON, [-0.9, 0.45, -1.4], 6), B(0.4, 0.3, 0.03, '#fff8e4', [-0.9, 0.95, -1.4], [-0.5, 0, 0]), B(0.3, 0.02, 0.01, '#2f2c2a', [-0.9, 1.0, -1.37], [-0.5, 0, 0]))
      // Concorde-Modell unter der Decke
      k.solid.push(B(0.16, 0.16, 2.0, '#ffffff', [0, 3.9, -0.4]), S(0.1, '#ffffff', [0, 3.9, -1.5], [1, 1, 3.5]), B(1.6, 0.03, 0.7, '#ffffff', [0, 3.85, 0.2]), B(0.03, 0.4, 0.4, '#ffffff', [0, 4.1, 0.5]), B(0.14, 0.03, 0.5, '#d9534a', [0, 3.98, 0.1]))
      for (const z of [-1.0, 0.4]) k.solid.push(B(0.02, 1.3, 0.02, IRON, [0, 4.6, z]))
      // Propeller und U-Boot-Bild an der Rückwand, Fernglas-Poster an der Seite
      k.solid.push(B(2.2, 0.22, 0.06, '#7a4a3a', [-1.5, 2.7, -3.25], [0, 0, 0.35]), C(0.14, 0.14, 0.1, '#c9ced6', [-1.5, 2.7, -3.22], 12, [Math.PI / 2, 0, 0]))
      k.solid.push(B(1.1, 0.75, 0.05, DARKWOOD, [1.6, 2.6, -3.26]), B(1.0, 0.65, 0.03, '#1f3a5a', [1.6, 2.6, -3.22]), B(0.7, 0.2, 0.02, '#2f2c2a', [1.6, 2.5, -3.2]), B(0.14, 0.2, 0.02, '#2f2c2a', [1.5, 2.7, -3.2]))
      k.solid.push(B(0.05, 1.3, 1.0, '#fffaf0', [-3.26, 2.3, 0.8]), B(0.03, 1.0, 0.8, '#bfe6f2', [-3.24, 2.35, 0.8]), B(0.03, 0.12, 0.6, '#ffffff', [-3.22, 2.5, 0.8]))
      // Bank für Besucher
      k.solid.push(B(1.8, 0.08, 0.45, '#8a5f3c', [-1.6, 0.48, 1.2]), B(0.1, 0.46, 0.4, IRON, [-2.4, 0.24, 1.2]), B(0.1, 0.46, 0.4, IRON, [-0.8, 0.24, 1.2]))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Kollersee: Bootshaus mit Paddeln, Decken und einer Laterne */
  bootshaus: {
    floor: '#c9a676',
    floor2: '#b98f5e',
    pattern: 'dielen',
    wall: '#e9d3a8',
    side: '#dfc898',
    rug: '#3f8f8a',
    build: (k) => {
      // Bank mit Kissen und Decken
      k.solid.push(B(2.6, 0.5, 0.8, WOOD, [-1.8, 0.25, -2.75]), B(2.6, 0.08, 0.85, DARKWOOD, [-1.8, 0.54, -2.75]), B(0.7, 0.2, 0.6, '#ffd23f', [-2.6, 0.68, -2.75]), B(0.7, 0.2, 0.6, '#d9534a', [-1.1, 0.68, -2.75]))
      // Paddel an der Wand, Rettungsring
      for (const x of [0.4, 0.9]) k.solid.push(B(0.06, 2.2, 0.05, '#e0a85e', [x, 1.6, -3.24], [0, 0, x === 0.4 ? 0.12 : -0.12]), B(0.24, 0.6, 0.05, '#d9534a', [x + (x === 0.4 ? -0.16 : 0.16), 2.85, -3.24], [0, 0, x === 0.4 ? 0.12 : -0.12]))
      k.solid.push(C(0.5, 0.5, 0.1, '#fff8e4', [2.4, 2.6, -3.24], 16, [Math.PI / 2, 0, 0]), C(0.3, 0.3, 0.11, '#e9d3a8', [2.4, 2.6, -3.235], 14, [Math.PI / 2, 0, 0]))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.2, 0.2, 0.11, '#d9534a', [2.4 + Math.cos(i * 1.57 + 0.78) * 0.4, 2.6 + Math.sin(i * 1.57 + 0.78) * 0.4, -3.235]))
      // Kiste mit Laterne
      k.solid.push(B(1.1, 0.7, 0.8, DARKWOOD, [2.4, 0.35, -2.5]), C(0.12, 0.12, 0.05, IRON, [2.4, 0.73, -2.5], 8))
      k.glow.push(C(0.1, 0.1, 0.24, '#ffd98a', [2.4, 0.88, -2.5], 8))
      k.solid.push(K(0.14, 0.12, IRON, [2.4, 1.06, -2.5], 8))
      // Eistheke (die Erinnerung): Truhe mit Glasdeckel, bunte Eissorten, Waffeln, Eiskarte
      k.solid.push(B(1.6, 0.95, 0.8, '#fff8e4', [1.6, 0.48, -1.5]), B(1.66, 0.06, 0.86, '#5fb8c9', [1.6, 0.98, -1.5]))
      k.glow.push(B(1.5, 0.26, 0.7, '#e4f3ff', [1.6, 1.14, -1.5]))
      ;['#7a4a3a', '#f27a8a', '#ffe36a', '#8fd16a', '#bfe6f2', '#fff8e4'].forEach((c, i) => k.solid.push(B(0.4, 0.08, 0.3, c, [1.15 + (i % 3) * 0.45, 1.04, -1.65 + Math.floor(i / 3) * 0.34])))
      ;[['#7a4a3a', 2.55], ['#f27a8a', 2.75]].forEach(([c, x]) => k.solid.push(K(0.07, 0.3, '#e0a85e', [x as number, 1.2, -1.3], 8, [Math.PI, 0, 0]), S(0.1, c as string, [x as number, 1.4, -1.3], 1, 0)))
      k.solid.push(B(0.8, 0.6, 0.04, '#3f4a44', [1.6, 2.2, -3.24]), B(0.1, 0.1, 0.03, '#f27a8a', [1.3, 2.35, -3.21]), B(0.1, 0.1, 0.03, '#7a4a3a', [1.3, 2.2, -3.21]), B(0.1, 0.1, 0.03, '#ffe36a', [1.3, 2.05, -3.21]))
      for (let i = 0; i < 3; i++) k.solid.push(B(0.4, 0.03, 0.02, '#fff8e4', [1.72, 2.35 - i * 0.15, -3.21]))
      // SUP-Brett an der Wand, Handtücher
      k.solid.push(B(0.7, 0.08, 3.0, '#5fb8c9', [-2.95, 1.6, -0.6], [0, 0, 0.1]), B(0.4, 0.09, 1.6, '#fff8e4', [-2.95, 1.6, -0.6], [0, 0, 0.1]), B(0.06, 1.3, 0.05, '#e0a85e', [-2.6, 0.65, 0.9], [0, 0, 0.15]))
      k.solid.push(B(0.5, 0.14, 0.5, '#ffd23f', [2.6, 0.07, 1.0], [0, 0.4, 0]), B(0.5, 0.14, 0.5, '#d9534a', [2.6, 0.21, 1.0], [0, -0.2, 0]))
      lights(k, [-3.2, 5.2, 3.2], [3.2, 5.2, 3.2], 12, 0.45)
    },
  },
  zimmer: {
    floor: '#e4b97f',
    floor2: '#d6a96d',
    pattern: 'dielen',
    wall: '#fff3da',
    side: '#f9e7c6',
    rug: '#ff9db0',
    build: (k) => {
      sofa(k, -1.3, -2.45, '#5fb6a8', '#4fa598')
      floorLamp(k, 2.6, -2.4)
    },
  },
}

function roomShell(k: Kit, theme: Theme) {
  // Boden
  k.solid.push(B(7.2, 0.3, 7.2, theme.floor, [0, -0.15, 0]))
  if (theme.pattern === 'dielen') {
    for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) k.solid.push(B(0.05, 0.02, 6.8, theme.floor2, [x, 0.005, 0]))
  } else {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) k.solid.push(B(1.1, 0.02, 1.1, theme.floor2, [-2.75 + i * 1.1, 0.005, -2.75 + j * 1.1]))
  }
  if (theme.rug) {
    k.solid.push(C(1.8, 1.8, 0.03, theme.rug, [0.2, 0.02, 0.6], 28), C(1.3, 1.3, 0.035, '#fff8e4', [0.2, 0.022, 0.6], 28), C(1.12, 1.12, 0.04, theme.rug, [0.2, 0.024, 0.6], 28))
  }
  // Wände
  k.solid.push(B(7.2, 5.8, 0.3, theme.wall, [0, 2.9, -3.45]), B(0.3, 5.8, 7.2, theme.side, [-3.45, 2.9, 0]), B(0.3, 5.8, 7.2, theme.side, [3.45, 2.9, 0]))
  if (theme.sockel) {
    k.solid.push(B(6.62, 1.2, 0.06, theme.sockel, [0, 0.6, -3.28]), B(0.06, 1.2, 6.9, theme.sockel, [-3.28, 0.6, 0.15]), B(0.06, 1.2, 6.9, theme.sockel, [3.28, 0.6, 0.15]))
    k.solid.push(B(6.62, 0.08, 0.1, '#fffaf0', [0, 1.22, -3.26]))
  } else k.solid.push(B(6.6, 0.3, 0.06, '#e7cfa2', [0, 0.16, -3.28]))
}

function buildRoom(theme: Theme) {
  const k: Kit = { solid: [], glow: [] }
  if (theme.shell) theme.shell(k)
  else roomShell(k, theme)
  // Fußmatte am Ausgang
  k.solid.push(B(1.7, 0.06, 0.8, PALETTE.koralle, [0, 0.03, 3.0]))
  theme.build(k)
  return { solid: fuse(k.solid), glow: k.glow.length ? fuse(k.glow) : null }
}

/** Das goldene Telefon (oder ein anderes Erinnerungsstück) auf dem Tisch: wackelt, bis er es anschaut */
function Keepsake({ k }: { k: string }) {
  const spot = memorySpots.find((m) => m.key === k)!
  const at = roomSpot(spot)
  const phone = spot.mem.platz === 'telefon'
  const high = (spot.home ? HOME_SPOTS[spot.mem.platz]?.[2] : undefined) ?? 1.25
  const ref = useRef<THREE.Group>(null)
  const geo = useMemo(
    () =>
      fuse([
        B(0.44, 0.14, 0.3, '#ffd23f', [0, 0.07, 0]),
        C(0.11, 0.11, 0.03, '#fff3c4', [0, 0.15, 0.02], 10),
        B(0.56, 0.09, 0.1, '#ffc21a', [0, 0.27, 0]),
        S(0.085, '#ffc21a', [-0.25, 0.24, 0], 1, 1),
        S(0.085, '#ffc21a', [0.25, 0.24, 0], 1, 1),
        B(0.05, 0.1, 0.05, '#ffc21a', [-0.14, 0.19, 0]),
        B(0.05, 0.1, 0.05, '#ffc21a', [0.14, 0.19, 0]),
      ]),
    [],
  )
  const st = useRef({ next: 0 })
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    const found = useGift.getState().hearts.includes(k)
    const ring = !found && t % 2.4 < 1.1
    g.rotation.z = ring ? Math.sin(t * 46) * 0.09 : 0
    g.position.y = 0.97 + (ring ? Math.abs(Math.sin(t * 23)) * 0.04 : 0)
    if (!found && t > st.current.next) {
      st.current.next = t + 0.8
      runtime.fx.push({ kind: 'funkeln', x: at.x, y: high, z: at.z, n: 2 })
    }
  })
  return (
    <group ref={ref} position={[at.x - HOME.x, 0.97, at.z - HOME.z]} rotation-y={-0.5} visible={phone}>
      <mesh geometry={geo} material={toon('#ffffff', { vertexColors: true, emissive: '#ffb84d', emissiveIntensity: 0.35 })} castShadow />
    </group>
  )
}

function RoomInterior({ id }: { id: string }) {
  const site = siteById.get(id)
  const kind = id === 'home' ? 'wohnung' : id === 'og1' || id === 'og2' ? id : (site?.q.room ?? 'zimmer')
  const geo = useMemo(() => buildRoom(THEMES[kind] ?? THEMES.zimmer), [kind])
  useEffect(
    () => () => {
      geo.solid.dispose()
      geo.glow?.dispose()
    },
    [geo],
  )
  const done = useGift((s) => s.done)
  const hearts = useGift((s) => s.hearts)
  const frames = roomFrames(id, done, hearts)
  const inside = memorySpots.filter((m) => m.inside && roomOfMemory(m) === id && done.includes(m.site.id))
  return (
    <group position={[HOME.x, 0, HOME.z]}>
      <mesh>
        <boxGeometry args={[90, 60, 90]} />
        <meshBasicMaterial color="#3b2c4d" side={THREE.BackSide} />
      </mesh>
      <mesh geometry={geo.solid} material={toon('#ffffff', { vertexColors: true })} castShadow receiveShadow />
      {geo.glow && <mesh geometry={geo.glow} material={glowMaterial()} />}
      {frames.map((f, i) => (
        <Frame key={f.id} file={f.fotos[0]?.datei} index={i} />
      ))}
      {inside.map((m) => (
        <Keepsake key={m.key} k={m.key} />
      ))}
      {id === 'home' && <HomePlans />}
    </group>
  )
}

/** Das Innere der Stadthäuser: immer nur das, in dem er gerade ist */
export function Rooms() {
  const scene = useGift((s) => s.scene)
  const room = useGift((s) => s.room)
  if (scene !== 'home') return null
  return <RoomInterior key={room} id={room} />
}
