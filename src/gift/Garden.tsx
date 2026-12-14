import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { fuse, place, tint } from './geo'
import { plotStage } from './inventory'
import { useGift } from './store'
import { holeSpots, pieces } from './world'

const dummy = new THREE.Object3D()
const KOI = ['#ff8a3d', '#ffffff', '#ff5a3d', '#ffd23f', '#ff8a3d', '#fff3e0', '#e8564a']

/** Kennung, unter der ein gepflanzter Baum im Spielstand liegt */
export const groveKey = (id: string) => 'hain:' + id

/** Kois im Teich des botanischen Gartens: ziehen gemächlich ihre Kreise */
function Kois() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const pond = useMemo(() => pieces.find((p) => p.kind === 'koiteich'), [])
  const open = useGift((s) => !!pond && s.done.includes(pond.site.id))
  const geo = useMemo(
    () =>
      fuse([
        tint(place(new THREE.IcosahedronGeometry(0.2, 1), { s: [0.5, 0.36, 1.25] }), '#ffffff'),
        tint(place(new THREE.ConeGeometry(0.12, 0.24, 4), { p: [0, 0, -0.32], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.3] }), '#ffffff'),
        tint(place(new THREE.IcosahedronGeometry(0.07, 0), { p: [0.03, 0.04, 0.08], s: [1, 0.5, 1.4] }), '#ffe2c4'),
      ]),
    [],
  )
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m || !pond) return
    const t = clock.elapsedTime
    for (let i = 0; i < KOI.length; i++) {
      const dir = i % 2 ? 1 : -1
      const r = 0.7 + (i % 4) * 0.36
      const a = dir * t * (0.32 + (i % 3) * 0.07) + i * 1.9
      const wob = Math.sin(t * 0.7 + i) * 0.18
      dummy.position.set(pond.x + Math.cos(a) * (r + wob), 0.13 + Math.sin(t * 1.3 + i) * 0.012, pond.z + Math.sin(a) * (r + wob))
      dummy.rotation.set(0, -a + (dir > 0 ? 0 : Math.PI) + Math.sin(t * 5 + i) * 0.12, 0)
      dummy.scale.setScalar(0.85 + (i % 3) * 0.18)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  const colors = useMemo(() => KOI.map((c) => new THREE.Color(c)), [])
  if (!pond || !open) return null
  return (
    <instancedMesh
      ref={(m) => {
        ref.current = m
        if (m && !m.instanceColor) colors.forEach((c, i) => m.setColorAt(i, c))
      }}
      args={[geo, toon('#ffffff', { vertexColors: true }), KOI.length]}
      frustumCulled={false}
    />
  )
}

/** Pflanzstellen im Garten: ein Erdhügel mit Setzling, aus dem nach dem Gießen ein Baum wächst */
function Grove() {
  const mounds = useRef<THREE.InstancedMesh>(null)
  const treesRef = useRef<THREE.InstancedMesh>(null)
  const done = useGift((s) => s.done)
  const k = useRef(holeSpots.map(() => 0))
  const geo = useMemo(
    () => ({
      mound: fuse([
        tint(place(new THREE.SphereGeometry(0.62, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), { s: [1, 0.34, 1] }), '#7a5a40'),
        tint(place(new THREE.TorusGeometry(0.66, 0.07, 4, 12), { r: [Math.PI / 2, 0, 0], p: [0, 0.03, 0] }), '#cfc8b8'),
      ]),
      tree: fuse([
        tint(place(new THREE.CylinderGeometry(0.13, 0.2, 1.9, 7), { p: [0, 0.95, 0] }), '#9a6a44'),
        tint(place(new THREE.IcosahedronGeometry(1.05, 1), { p: [0, 2.5, 0], s: [1, 0.92, 1] }), '#5fb06a'),
        tint(place(new THREE.IcosahedronGeometry(0.7, 1), { p: [0.55, 3.1, 0.2] }), '#6fc27a'),
        tint(place(new THREE.IcosahedronGeometry(0.62, 1), { p: [-0.6, 2.95, -0.25] }), '#52a55f'),
        ...[
          [0.7, 2.2, 0.6],
          [-0.5, 2.6, 0.8],
          [0.1, 3.4, 0.5],
          [-0.9, 2.3, 0.2],
          [0.9, 3.0, -0.3],
        ].map(([x, y, z]) => tint(place(new THREE.IcosahedronGeometry(0.13, 0), { p: [x, y, z] }), '#ff9fbf')),
      ]),
    }),
    [],
  )
  useFrame((_, dt) => {
    const game = useGift.getState()
    const now = Date.now()
    holeSpots.forEach((h, i) => {
      const open = game.done.includes(h.site.id)
      const stage = plotStage(game.plots[groveKey(h.id)], now, true)
      const size = [0, 0.22, 0.42, 0.7, 1][stage]
      k.current[i] = THREE.MathUtils.damp(k.current[i], open ? size : 0, 3, dt)
      if (mounds.current) {
        dummy.position.set(h.x, 0.02, h.z)
        dummy.rotation.set(0, i, 0)
        dummy.scale.setScalar(open ? 1 : 0.001)
        dummy.updateMatrix()
        mounds.current.setMatrixAt(i, dummy.matrix)
      }
      if (treesRef.current) {
        dummy.position.set(h.x, 0.1, h.z)
        dummy.rotation.set(0, i * 2.1, 0)
        dummy.scale.setScalar(Math.max(0.001, k.current[i]))
        dummy.updateMatrix()
        treesRef.current.setMatrixAt(i, dummy.matrix)
      }
    })
    if (mounds.current) mounds.current.instanceMatrix.needsUpdate = true
    if (treesRef.current) treesRef.current.instanceMatrix.needsUpdate = true
  })
  if (!holeSpots.length || !holeSpots.some((h) => done.includes(h.site.id))) return null
  return (
    <>
      <instancedMesh ref={mounds} args={[geo.mound, toon('#ffffff', { vertexColors: true }), holeSpots.length]} frustumCulled={false} receiveShadow />
      <instancedMesh ref={treesRef} args={[geo.tree, toon('#ffffff', { vertexColors: true }), holeSpots.length]} frustumCulled={false} castShadow />
    </>
  )
}

export function Garden() {
  return (
    <>
      <Kois />
      <Grove />
    </>
  )
}
