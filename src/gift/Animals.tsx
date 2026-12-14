import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { CAT, DUCKS, RABBITS } from './animals'
import { atmo } from './atmosphere'
import { ball, cone, fuse, place, tint, tube, type Geo } from './geo'
import { runtime } from './runtime'
import { GARDEN, beds, heightAt, type Vec } from './world'

/**
 * Tiere auf der Insel: die Katze vor dem Haus (zum Streicheln), Schmetterlinge über den Beeten,
 * Vögel am Himmel, Enten auf dem Teich und Hasen auf ihrer Wiese.
 * Jede Art ist ein einziges Netz mit Instanzen und nur zu sehen, wenn er in der Nähe ist.
 */

const dummy = new THREE.Object3D()
const col = new THREE.Color()
const solid = () => toon('#ffffff', { vertexColors: true })
const WATER_Y = -0.45

function catGeo(): Geo {
  const fur = '#f2a65a'
  const cream = '#fff1dc'
  return fuse([
    tint(place(ball(0.2, 10, 8), { p: [0, 0.24, 0], s: [1, 1.2, 1.05] }), fur),
    tint(place(ball(0.12, 8, 6), { p: [0, 0.22, 0.12] }), cream),
    tint(place(ball(0.16, 10, 8), { p: [0, 0.54, 0.06], s: [1.08, 0.95, 1] }), fur),
    tint(place(cone(0.06, 0.11, 4), { p: [-0.09, 0.69, 0.05], r: [0, 0, 0.25] }), fur),
    tint(place(cone(0.06, 0.11, 4), { p: [0.09, 0.69, 0.05], r: [0, 0, -0.25] }), fur),
    tint(place(ball(0.05, 6, 5), { p: [-0.07, 0.05, 0.17] }), cream),
    tint(place(ball(0.05, 6, 5), { p: [0.07, 0.05, 0.17] }), cream),
    tint(place(tube(0.028, 0.04, 0.36, 5), { p: [0.2, 0.06, -0.06], r: [Math.PI / 2, 0, 0.9] }), fur),
    tint(place(ball(0.022, 5, 4), { p: [-0.06, 0.56, 0.2] }), '#3b2f2a'),
    tint(place(ball(0.022, 5, 4), { p: [0.06, 0.56, 0.2] }), '#3b2f2a'),
    tint(place(ball(0.018, 5, 4), { p: [0, 0.51, 0.215] }), '#ff8fa6'),
  ])
}

function rabbitGeo(): Geo {
  const fur = '#c9a27e'
  return fuse([
    tint(place(ball(0.16, 9, 7), { p: [0, 0.17, 0], s: [1, 0.92, 1.3] }), fur),
    tint(place(ball(0.11, 8, 6), { p: [0, 0.31, 0.17] }), fur),
    tint(place(tube(0.024, 0.03, 0.2, 5), { p: [-0.04, 0.47, 0.13], r: [-0.25, 0, 0.12] }), fur),
    tint(place(tube(0.024, 0.03, 0.2, 5), { p: [0.04, 0.47, 0.13], r: [-0.25, 0, -0.12] }), fur),
    tint(place(ball(0.055, 6, 5), { p: [0, 0.2, -0.21] }), '#fffaf0'),
    tint(place(ball(0.016, 5, 4), { p: [-0.07, 0.34, 0.24] }), '#3b2f2a'),
    tint(place(ball(0.016, 5, 4), { p: [0.07, 0.34, 0.24] }), '#3b2f2a'),
  ])
}

function duckGeo(): Geo {
  return fuse([
    tint(place(ball(0.2, 9, 6), { p: [0, 0.08, 0], s: [1, 0.7, 1.45] }), '#f5efe2'),
    tint(place(cone(0.1, 0.16, 5), { p: [0, 0.16, -0.27], r: [-0.9, 0, 0], s: [1, 1, 0.5] }), '#e6dcc8'),
    tint(place(ball(0.1, 8, 6), { p: [0, 0.3, 0.2] }), '#3f8f6b'),
    tint(place(cone(0.045, 0.12, 5), { p: [0, 0.28, 0.33], r: [Math.PI / 2, 0, 0], s: [1.3, 1, 0.6] }), '#ff9a3d'),
    tint(place(ball(0.014, 5, 4), { p: [-0.06, 0.33, 0.26] }), '#22262b'),
    tint(place(ball(0.014, 5, 4), { p: [0.06, 0.33, 0.26] }), '#22262b'),
  ])
}

/** zwei Flügel als flache Dreiecke; geflattert wird durch Stauchen */
function wingGeo(span: number, depth: number, lift: number): Geo {
  const g = new THREE.BufferGeometry()
  const v = [0, 0, depth, -span, lift, depth * 0.5, 0, 0, -depth, -span, lift, depth * 0.5, -span * 0.85, lift, -depth * 0.9, 0, 0, -depth, 0, 0, depth, 0, 0, -depth, span, lift, depth * 0.5, span, lift, depth * 0.5, 0, 0, -depth, span * 0.85, lift, -depth * 0.9]
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(v.length).fill(1), 3))
  g.computeVertexNormals()
  return g
}

const BUTTERFLIES = 10
const BIRDS = 6
const DUCK_N = 3
const RABBIT_N = 3
const FLY_COLORS = [0xffd23f, 0xffffff, 0xff9fbf, 0x9fd6ff, 0xff8a3d]

export function Animals() {
  const geo = useMemo(() => ({ cat: catGeo(), rabbit: rabbitGeo(), duck: duckGeo(), fly: wingGeo(0.17, 0.11, 0.02), bird: wingGeo(0.55, 0.14, 0.1) }), [])
  const wings = useMemo(() => toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), [])
  const dark = useMemo(() => toon('#4a5068', { side: THREE.DoubleSide }), [])
  const cat = useRef<THREE.Mesh>(null)
  const flies = useRef<THREE.InstancedMesh>(null)
  const birds = useRef<THREE.InstancedMesh>(null)
  const ducks = useRef<THREE.InstancedMesh>(null)
  const rabbits = useRef<THREE.InstancedMesh>(null)
  // Schmetterlinge bleiben bei Blumen: am Garten und über einigen Beeten
  const anchors = useMemo<Vec[]>(() => {
    const step = Math.max(1, Math.floor(beds.length / (BUTTERFLIES - 2)))
    const list: Vec[] = [GARDEN, { x: GARDEN.x + 1.5, z: GARDEN.z - 1 }]
    for (let i = 0; i < beds.length && list.length < BUTTERFLIES; i += step) list.push(beds[i])
    while (list.length < BUTTERFLIES) list.push(GARDEN)
    return list
  }, [])
  const st = useRef({ catYaw: 0.4 })

  useLayoutEffect(() => {
    const m = flies.current
    if (m) for (let i = 0; i < BUTTERFLIES; i++) m.setColorAt(i, col.setHex(FLY_COLORS[i % FLY_COLORS.length]))
    if (m?.instanceColor) m.instanceColor.needsUpdate = true
  }, [])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const p = runtime.player
    const near = (a: Vec, d: number) => Math.abs(a.x - p.x) < d && Math.abs(a.z - p.z) < d
    const day = atmo.night < 0.55
    const fair = atmo.rain < 0.3 && atmo.snow < 0.3

    // Katze: sitzt, atmet, dreht sich zu ihm, wenn er nah ist; beim Streicheln drückt sie sich in die Hand
    const c = cat.current
    if (c) {
      c.visible = near(CAT, 38)
      if (c.visible) {
        const d = Math.hypot(p.x - CAT.x, p.z - CAT.z)
        const want = d < 6 ? Math.atan2(p.x - CAT.x, p.z - CAT.z) : 0.4
        let diff = want - st.current.catYaw
        diff = Math.atan2(Math.sin(diff), Math.cos(diff))
        st.current.catYaw += diff * Math.min(1, dt * 2.5)
        const pet = Math.max(0, 1 - (runtime.time - (runtime.shake.katze ?? -9)) / 1.4)
        c.rotation.set(0, st.current.catYaw, Math.sin(t * 9) * 0.05 * pet)
        c.scale.set(1 + pet * 0.08, 1 + Math.sin(t * 1.8) * 0.018 - pet * 0.1, 1 + pet * 0.08)
      }
    }

    // Schmetterlinge: tagsüber bei gutem Wetter, nicht im Winter
    const f = flies.current
    if (f) {
      f.visible = day && fair && atmo.season !== 'winter' && anchors.some((a) => near(a, 30))
      if (f.visible) {
        for (let i = 0; i < BUTTERFLIES; i++) {
          const a = anchors[i]
          const ph = i * 1.7
          const x = a.x + Math.sin(t * 0.43 + ph) * 1.5 + Math.sin(t * 1.1 + ph * 2) * 0.4
          const z = a.z + Math.cos(t * 0.37 + ph * 1.3) * 1.5 + Math.cos(t * 0.9 + ph) * 0.4
          dummy.position.set(x, heightAt(x, z) + 0.75 + Math.sin(t * 1.7 + ph) * 0.3, z)
          dummy.rotation.set(0.5, t * 0.6 + ph, 0)
          dummy.scale.set(0.25 + 0.75 * Math.abs(Math.sin(t * 11 + ph)), 1, 1)
          dummy.updateMatrix()
          f.setMatrixAt(i, dummy.matrix)
        }
        f.instanceMatrix.needsUpdate = true
      }
    }

    // Vögel: zwei kleine Trupps kreisen hoch über der Insel
    const b = birds.current
    if (b) {
      b.visible = atmo.night < 0.75 && atmo.rain < 0.5
      if (b.visible) {
        for (let i = 0; i < BIRDS; i++) {
          const flock = i < 3 ? 0 : 1
          const k = i % 3
          const dir = flock ? -1 : 1
          const a = dir * t * (0.11 + flock * 0.03) + flock * 2.6 - dir * k * 0.09
          const r = 22 + flock * 11 + (k === 1 ? 1.6 : 0)
          dummy.position.set(Math.cos(a) * r, 9.4 + flock * 1.6 + Math.sin(t * 0.5 + i) * 0.4 - (k === 1 ? 0 : 0.3), Math.sin(a) * r)
          dummy.rotation.set(0, -a + (dir > 0 ? 0 : Math.PI), Math.sin(t * 0.7 + i) * 0.12)
          dummy.scale.set(1, Math.sin(t * 6.5 + i * 1.3) * 1.6, 1)
          dummy.updateMatrix()
          b.setMatrixAt(i, dummy.matrix)
        }
        b.instanceMatrix.needsUpdate = true
      }
    }

    // Enten: ziehen ruhig ihre Kreise auf dem Teich
    const dk = ducks.current
    if (dk) {
      dk.visible = near(DUCKS, 42)
      if (dk.visible) {
        for (let i = 0; i < DUCK_N; i++) {
          const a = t * 0.16 + i * 0.5
          const r = 1.5 + i * 0.75
          const x = DUCKS.x + Math.cos(a) * r
          const z = DUCKS.z + Math.sin(a) * r * 0.85
          dummy.position.set(x, WATER_Y + 0.03 + Math.sin(t * 1.6 + i * 2) * 0.02, z)
          dummy.rotation.set(Math.sin(t * 1.3 + i) * 0.05, -a, 0)
          dummy.scale.setScalar(i === 0 ? 1 : 0.72)
          dummy.updateMatrix()
          dk.setMatrixAt(i, dummy.matrix)
        }
        dk.instanceMatrix.needsUpdate = true
      }
    }

    // Hasen: hoppeln ein Stück, sitzen, hoppeln weiter
    const rb = rabbits.current
    if (rb) {
      rb.visible = near(RABBITS, 42) && atmo.snow < 0.6
      if (rb.visible) {
        for (let i = 0; i < RABBIT_N; i++) {
          // die Zeit läuft nur in den Hüpf-Phasen weiter: dazwischen sitzen sie still
          const cyc = t * 0.22 + i * 0.37
          const whole = Math.floor(cyc)
          const frac = cyc - whole
          const move = whole + Math.min(1, frac / 0.45)
          const hopping = frac < 0.45
          const a = move * (1.1 + i * 0.2) * (i % 2 ? -1 : 1) + i * 2.1
          const r = 1.3 + i * 0.75
          const x = RABBITS.x + Math.cos(a) * r
          const z = RABBITS.z + Math.sin(a) * r
          const hop = hopping ? Math.abs(Math.sin((frac / 0.45) * Math.PI * 3)) : 0
          dummy.position.set(x, heightAt(x, z) + hop * 0.2, z)
          dummy.rotation.set(-hop * 0.25, -a + (i % 2 ? Math.PI : 0), 0)
          dummy.scale.set(1, 1 + (hopping ? 0 : Math.sin(t * 2.2 + i) * 0.03), 1)
          dummy.updateMatrix()
          rb.setMatrixAt(i, dummy.matrix)
        }
        rb.instanceMatrix.needsUpdate = true
      }
    }
  })

  return (
    <>
      <mesh ref={cat} geometry={geo.cat} material={solid()} position={[CAT.x, heightAt(CAT.x, CAT.z), CAT.z]} castShadow />
      <instancedMesh ref={flies} args={[geo.fly, wings, BUTTERFLIES]} frustumCulled={false} />
      <instancedMesh ref={birds} args={[geo.bird, dark, BIRDS]} frustumCulled={false} />
      <instancedMesh ref={ducks} args={[geo.duck, solid(), DUCK_N]} frustumCulled={false} />
      <instancedMesh ref={rabbits} args={[geo.rabbit, solid(), RABBIT_N]} frustumCulled={false} castShadow />
    </>
  )
}
