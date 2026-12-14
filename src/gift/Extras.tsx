import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { EXTRA_BENCHES, bikeColor, trashLeft } from './extras'
import { fuse, place, tint, type Geo } from './geo'
import { runtime } from './runtime'
import { useGift } from './store'
import { heightAt } from './world'

const solid = () => toon('#ffffff', { vertexColors: true })
type P3 = [number, number, number]
const B = (w: number, h: number, d: number, color: string, p: P3, r: P3 = [0, 0, 0]) => tint(place(new THREE.BoxGeometry(w, h, d), { p, r }), color)
const C = (r0: number, r1: number, h: number, color: string, p: P3, seg = 10, r: P3 = [0, 0, 0]) => tint(place(new THREE.CylinderGeometry(r0, r1, h, seg), { p, r }), color)
const S = (rad: number, color: string, p: P3, s: P3 | number = 1) => tint(place(new THREE.IcosahedronGeometry(rad, 1), { p, s }), color)
const IRON = '#4a4f58'

// ---------------------------------------------------------------- Motorrad

/** Rahmen, Sitz, Lenker, Auspuff: alles, was nicht die Lackfarbe hat (Blick nach +z) */
function frameGeo() {
  const parts: Geo[] = [
    // Rahmen und Motor
    B(0.26, 0.2, 1.1, IRON, [0, 0.52, 0.05]),
    B(0.4, 0.36, 0.5, '#2f2c2a', [0, 0.42, 0.05]),
    C(0.07, 0.07, 0.5, '#c9ced6', [0.2, 0.36, -0.1], 8, [0, 0, Math.PI / 2]),
    // Auspuff
    C(0.06, 0.07, 0.9, '#c9ced6', [0.24, 0.32, -0.45], 8, [Math.PI / 2, 0, 0]),
    // Sitz
    B(0.34, 0.12, 0.62, '#2f2c2a', [0, 0.72, -0.3]),
    // Gabel und Lenker
    C(0.035, 0.035, 0.7, '#c9ced6', [-0.12, 0.6, 0.72], 6, [0.45, 0, 0]),
    C(0.035, 0.035, 0.7, '#c9ced6', [0.12, 0.6, 0.72], 6, [0.45, 0, 0]),
    C(0.03, 0.03, 0.74, IRON, [0, 0.98, 0.58], 6, [0, 0, Math.PI / 2]),
    B(0.1, 0.06, 0.06, '#2f2c2a', [-0.36, 0.98, 0.58]),
    B(0.1, 0.06, 0.06, '#2f2c2a', [0.36, 0.98, 0.58]),
    // Scheinwerfer und Rücklicht
    C(0.11, 0.11, 0.1, '#fff6c9', [0, 0.84, 0.74], 10, [Math.PI / 2, 0, 0]),
    B(0.14, 0.06, 0.04, '#ff4f6d', [0, 0.62, -0.72]),
    // Fußrasten
    B(0.2, 0.03, 0.08, IRON, [-0.26, 0.28, 0.0]),
    B(0.2, 0.03, 0.08, IRON, [0.26, 0.28, 0.0]),
  ]
  return fuse(parts)
}
/** Tank und Schutzbleche: tragen die Lackfarbe */
function paintGeo() {
  return fuse([
    S(0.2, '#fff', [0, 0.78, 0.18], [1, 0.75, 1.5]),
    B(0.2, 0.08, 0.55, '#fff', [0, 0.86, -0.12]),
    tint(place(new THREE.TorusGeometry(0.33, 0.045, 5, 10, Math.PI), { p: [0, 0.44, 0.7], r: [0, Math.PI / 2, 0] }), '#fff'),
    tint(place(new THREE.TorusGeometry(0.33, 0.045, 5, 10, Math.PI), { p: [0, 0.44, -0.62], r: [0, Math.PI / 2, 0] }), '#fff'),
  ])
}
function wheelGeo() {
  return fuse([
    tint(place(new THREE.TorusGeometry(0.26, 0.07, 7, 14), { r: [0, Math.PI / 2, 0] }), '#2f2c2a'),
    C(0.2, 0.2, 0.06, '#c9ced6', [0, 0, 0], 12, [0, 0, Math.PI / 2]),
  ])
}

/** Das Motorrad: steht geparkt herum oder fährt unter ihm; die Räder drehen sich mit */
export function Motorrad() {
  const plans = useGift((s) => s.plans)
  const group = useRef<THREE.Group>(null)
  const front = useRef<THREE.Mesh>(null)
  const back = useRef<THREE.Mesh>(null)
  const frame = useMemo(frameGeo, [])
  const paint = useMemo(paintGeo, [])
  const wheel = useMemo(wheelGeo, [])
  const paintMat = useMemo(() => toon(bikeColor(plans)), [plans])
  const st = useRef({ lean: 0, spin: 0, puff: 0 })
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const s = st.current
    if (runtime.riding) {
      const p = runtime.player
      g.position.set(p.x, p.y, p.z)
      const lean = -runtime.joy.x * Math.min(1, runtime.speed / 6) * 0.35
      s.lean = THREE.MathUtils.damp(s.lean, lean, 6, dt)
      g.rotation.set(0, runtime.playerYaw, s.lean, 'YXZ')
      s.spin += (runtime.speed / 0.26) * dt
      // kleine Staubwölkchen bei Fahrt
      s.puff += dt
      if (runtime.speed > 3 && s.puff > 0.16) {
        s.puff = 0
        runtime.fx.push({ kind: 'erde', x: p.x - Math.sin(runtime.playerYaw) * 0.7, y: 0.1, z: p.z - Math.cos(runtime.playerYaw) * 0.7, n: 1, color: 0xe8dcc0 })
      }
    } else {
      const b = runtime.bike
      g.position.set(b.x, heightAt(b.x, b.z), b.z)
      s.lean = THREE.MathUtils.damp(s.lean, 0.22, 6, dt)
      g.rotation.set(0, b.yaw, s.lean, 'YXZ')
    }
    if (front.current) front.current.rotation.x = s.spin
    if (back.current) back.current.rotation.x = s.spin
  })
  return (
    <group ref={group}>
      <mesh geometry={frame} material={solid()} castShadow />
      <mesh geometry={paint} material={paintMat} castShadow />
      <mesh ref={front} geometry={wheel} material={solid()} position={[0, 0.33, 0.7]} castShadow />
      <mesh ref={back} geometry={wheel} material={solid()} position={[0, 0.33, -0.62]} castShadow />
    </group>
  )
}

// ---------------------------------------------------------------- Müll

const TRASH_GEO: Record<string, () => Geo[]> = {
  dose: () => [C(0.09, 0.09, 0.26, '#c9ced6', [0, 0.09, 0], 10, [0, 0, Math.PI / 2 + 0.3]), C(0.092, 0.092, 0.1, '#d9534a', [0, 0.09, 0], 10, [0, 0, Math.PI / 2 + 0.3])],
  flasche: () => [C(0.07, 0.07, 0.3, '#4fae5a', [0, 0.07, 0], 8, [0, 0.4, Math.PI / 2]), C(0.03, 0.05, 0.12, '#4fae5a', [0.2, 0.07, -0.08], 8, [0, 0.4, Math.PI / 2])],
  tuete: () => [S(0.17, '#f4f1ea', [0, 0.1, 0], [1, 0.6, 1.3]), S(0.06, '#f4f1ea', [0.18, 0.12, 0.12], [1, 0.6, 1])],
  papier: () => [B(0.3, 0.02, 0.22, '#fff8e4', [0, 0.012, 0], [0, 0.3, 0]), B(0.22, 0.025, 0.08, '#ff9fbf', [0.02, 0.014, 0.02], [0, 0.3, 0])],
}

/** Alles, was heute noch herumliegt, als ein Netz; es funkelt ab und zu in der Nähe */
export function Trash() {
  const taken = useGift((s) => s.shells)
  const geo = useMemo(() => {
    void taken
    const parts = trashLeft().flatMap((t) => TRASH_GEO[t.kind]().map((g) => place(g, { p: [t.x, heightAt(t.x, t.z) + 0.02, t.z], r: [0, t.rot, 0], s: 1.3 })))
    return parts.length ? fuse(parts) : null
  }, [taken])
  useEffect(() => () => geo?.dispose(), [geo])
  const st = useRef({ next: 0 })
  useFrame(({ clock }) => {
    if (clock.elapsedTime < st.current.next) return
    st.current.next = clock.elapsedTime + 1.1
    const p = runtime.player
    for (const t of trashLeft()) {
      if (Math.abs(t.x - p.x) > 18 || Math.abs(t.z - p.z) > 18) continue
      if (Math.random() < 0.45) runtime.fx.push({ kind: 'funkeln', x: t.x, y: heightAt(t.x, t.z) + 0.2, z: t.z, n: 1 })
    }
  })
  if (!geo) return null
  return <mesh geometry={geo} material={solid()} castShadow />
}

// ---------------------------------------------------------------- Bänke außerhalb der Viertel

export function benchGeo(): Geo[] {
  const WOOD = '#b98552'
  return [B(1.8, 0.09, 0.5, WOOD, [0, 0.5, 0]), B(1.8, 0.46, 0.07, WOOD, [0, 0.86, -0.26], [-0.18, 0, 0]), B(0.1, 0.5, 0.45, IRON, [-0.78, 0.25, 0]), B(0.1, 0.5, 0.45, IRON, [0.78, 0.25, 0])]
}

export function ExtraBenches() {
  const geo = useMemo(() => fuse(EXTRA_BENCHES.flatMap((b) => benchGeo().map((g) => place(g, { p: [b.x, heightAt(b.x, b.z), b.z], r: [0, b.rot, 0] })))), [])
  return <mesh geometry={geo} material={solid()} castShadow receiveShadow />
}
