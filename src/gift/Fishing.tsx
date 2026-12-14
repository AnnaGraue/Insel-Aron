import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { applyCurve } from '../materials/curve'
import { flat, toon } from '../materials/toon'
import { line, shoal, updateFishing } from './fishing'
import { ball, fuse, place, tint, tube } from './geo'
import { runtime } from './runtime'
import { useGift } from './store'

const dummy = new THREE.Object3D()
const WATER_Y = -0.45
const a = new THREE.Vector3()
const b = new THREE.Vector3()

/** Fisch von oben: Körper und Schwanzflosse als flache Form */
function shadowGeo() {
  const s = new THREE.Shape()
  s.moveTo(0, 0.62)
  s.bezierCurveTo(0.3, 0.5, 0.34, -0.05, 0.1, -0.38)
  s.lineTo(0.3, -0.72)
  s.lineTo(0, -0.58)
  s.lineTo(-0.3, -0.72)
  s.lineTo(-0.1, -0.38)
  s.bezierCurveTo(-0.34, -0.05, -0.3, 0.5, 0, 0.62)
  const g = new THREE.ShapeGeometry(s, 8)
  g.rotateX(-Math.PI / 2)
  // Nase zeigt nach +z
  g.rotateY(Math.PI)
  return g
}

/** Fischschatten im Wasser, Schwimmer, Schnur und Wasserringe */
export function Fishing() {
  const fish = useRef<THREE.InstancedMesh>(null)
  const bobber = useRef<THREE.Group>(null)
  const bottle = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const geo = useMemo(
    () => ({
      shadow: shadowGeo(),
      bobber: fuse([
        tint(place(ball(0.11, 12, 10), {}), '#ffffff'),
        tint(place(new THREE.SphereGeometry(0.113, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), {}), '#e8473f'),
        tint(place(tube(0.012, 0.012, 0.2, 5), { p: [0, 0.16, 0] }), '#e8473f'),
      ]),
      bottle: fuse([
        tint(place(tube(0.11, 0.11, 0.34, 10), { p: [0, 0, 0] }), '#9fd9c0'),
        tint(place(ball(0.11, 10, 8), { p: [0, 0.17, 0], s: [1, 0.7, 1] }), '#9fd9c0'),
        tint(place(tube(0.045, 0.05, 0.14, 8), { p: [0, 0.3, 0] }), '#9fd9c0'),
        tint(place(tube(0.05, 0.045, 0.06, 8), { p: [0, 0.39, 0] }), '#b98a5a'),
        tint(place(tube(0.07, 0.07, 0.2, 8), { p: [0, 0, 0] }), '#fff8e4'),
      ]),
    }),
    [],
  )
  const cord = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(14 * 3), 3))
    const l = new THREE.Line(g, applyCurve(new THREE.LineBasicMaterial({ color: '#fffdf5', transparent: true, opacity: 0.9 })))
    l.frustumCulled = false
    l.visible = false
    return l
  }, [])
  const shadowMat = useMemo(() => flat('#1d4f8f', { transparent: true, opacity: 0.42 }), [])
  const ringMat = useMemo(() => flat('#ffffff', { transparent: true, opacity: 0.7 }), [])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = useGift.getState()
    if (s.scene !== 'island' || s.phase !== 'play') return
    updateFishing(t, dt)

    // ---------------------------------------------------- Schatten
    const m = fish.current
    let flasche: (typeof shoal)[number] | null = null
    if (m) {
      shoal.forEach((f, i) => {
        if (f.kind === 'flasche' && f.alpha > 0.05) flasche = f
        const wiggle = Math.sin(t * (f.state === 'schwimmt' ? 5 : 11) + i * 1.7) * 0.22
        dummy.position.set(f.x, WATER_Y + 0.025, f.z)
        dummy.rotation.set(0, f.yaw + wiggle, 0)
        const sc = f.scale * f.alpha * (f.kind === 'flasche' ? 0.5 : 1)
        dummy.scale.set(sc, 1, sc * (1 + Math.abs(wiggle) * 0.2))
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    }
    if (bottle.current) {
      const f = flasche as (typeof shoal)[number] | null
      bottle.current.visible = !!f
      if (f) {
        bottle.current.position.set(f.x, WATER_Y + 0.05 + Math.sin(t * 1.8) * 0.04, f.z)
        bottle.current.rotation.set(1.15 + Math.sin(t * 1.3) * 0.12, t * 0.3, 0.2)
        bottle.current.scale.setScalar(f.alpha)
      }
    }

    // ---------------------------------------------------- Schwimmer und Schnur
    const bob = bobber.current
    if (!bob) return
    const active = line.phase !== 'aus'
    const tip = runtime.tip
    let bx = line.x
    let by = WATER_Y + 0.06 + Math.sin(t * 2.4) * 0.025 - line.dip * 0.2
    let bz = line.z
    let show = active
    if (line.phase === 'wurf') {
      const k = (t - line.t - 0.3) / 0.65
      show = k > 0
      const kk = Math.min(1, Math.max(0, k))
      bx = tip.x + (line.x - tip.x) * kk
      bz = tip.z + (line.z - tip.z) * kk
      by = tip.y + (WATER_Y + 0.06 - tip.y) * kk + Math.sin(kk * Math.PI) * 1.6
    } else if (line.phase === 'zug') {
      const kk = Math.min(1, (t - line.t) / 0.5)
      bx = line.x + (tip.x - line.x) * kk
      bz = line.z + (tip.z - line.z) * kk
      by = WATER_Y + (tip.y - WATER_Y) * kk + Math.sin(kk * Math.PI) * 0.9
    }
    bob.visible = show
    bob.position.set(bx, by, bz)
    bob.rotation.z = Math.sin(t * 3) * 0.1 + line.dip * 0.5
    cord.visible = show
    if (show) {
      const pos = cord.geometry.getAttribute('position') as THREE.BufferAttribute
      a.copy(tip)
      b.set(bx, by + 0.12, bz)
      const sag = line.phase === 'biss' || line.phase === 'zug' ? 0.05 : 0.5
      for (let i = 0; i < 14; i++) {
        const k = i / 13
        pos.setXYZ(i, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * sag, a.z + (b.z - a.z) * k)
      }
      pos.needsUpdate = true
    }
    // Wasserringe um den Schwimmer
    if (ring.current) {
      const on = line.phase === 'warten' || line.phase === 'biss'
      ring.current.visible = on
      if (on) {
        const speed = line.phase === 'biss' ? 3.2 : 0.7
        const k = (t * speed) % 1
        ring.current.position.set(line.x, WATER_Y + 0.03, line.z)
        ring.current.scale.setScalar(0.4 + k * (line.phase === 'biss' ? 2.2 : 1.3))
        ringMat.opacity = 0.75 * (1 - k)
      }
    }
  })

  return (
    <>
      <instancedMesh ref={fish} args={[geo.shadow, shadowMat, shoal.length]} frustumCulled={false} renderOrder={2} />
      <group ref={bottle} visible={false}>
        <mesh geometry={geo.bottle} material={toon('#ffffff', { vertexColors: true })} />
      </group>
      <group ref={bobber} visible={false}>
        <mesh geometry={geo.bobber} material={toon('#ffffff', { vertexColors: true })} />
      </group>
      <primitive object={cord} />
      <mesh ref={ring} material={ringMat} rotation-x={-Math.PI / 2} visible={false} renderOrder={3}>
        <ringGeometry args={[0.42, 0.5, 28]} />
      </mesh>
    </>
  )
}
