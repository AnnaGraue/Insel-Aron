import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { EXTRA_BENCHES, bikeColor, parkedAt, partsLeft, trashLeft, type VehicleId } from './extras'
import { hasPlan } from './plans'
import { BUOYS, type BoatId } from './extras'
import { BUILD, type Kit } from './Quarters'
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

// ---------------------------------------------------------------- Roller Leonardo (neongrün)

const NEON = '#39ff14'
function rollerFrameGeo() {
  return fuse([
    // Trittbrett
    B(0.3, 0.06, 1.0, '#2f2c2a', [0, 0.2, -0.1]),
    // Lenkstange und Lenker
    C(0.035, 0.035, 1.05, '#c9ced6', [0, 0.68, 0.5], 6, [0.22, 0, 0]),
    C(0.03, 0.03, 0.6, IRON, [0, 1.16, 0.4], 6, [0, 0, Math.PI / 2]),
    B(0.1, 0.06, 0.06, '#2f2c2a', [-0.3, 1.16, 0.4]),
    B(0.1, 0.06, 0.06, '#2f2c2a', [0.3, 1.16, 0.4]),
    // Klingel und Rücklicht
    S(0.04, '#ffd23f', [0.14, 1.2, 0.42]),
    B(0.1, 0.05, 0.03, '#ff4f6d', [0, 0.3, -0.62]),
  ])
}
function rollerPaintGeo() {
  return fuse([
    B(0.28, 0.04, 0.95, '#fff', [0, 0.24, -0.1]),
    tint(place(new THREE.TorusGeometry(0.2, 0.04, 5, 10, Math.PI), { p: [0, 0.26, 0.5], r: [0, Math.PI / 2, 0] }), '#fff'),
    tint(place(new THREE.TorusGeometry(0.2, 0.04, 5, 10, Math.PI), { p: [0, 0.26, -0.62], r: [0, Math.PI / 2, 0] }), '#fff'),
    // Sattel
    B(0.26, 0.08, 0.36, '#fff', [0, 0.78, -0.3]),
    C(0.03, 0.03, 0.5, '#fff', [0, 0.5, -0.3], 6),
  ])
}
function rollerWheelGeo() {
  return fuse([tint(place(new THREE.TorusGeometry(0.15, 0.05, 7, 14), { r: [0, Math.PI / 2, 0] }), '#2f2c2a'), C(0.11, 0.11, 0.05, '#c9ced6', [0, 0, 0], 12, [0, 0, Math.PI / 2])])
}

// ---------------------------------------------------------------- Schneeschiebemaschine

function snowFrameGeo() {
  return fuse([
    // Wanne und Motorhaube
    B(0.9, 0.4, 1.3, IRON, [0, 0.5, 0]),
    B(0.8, 0.3, 0.6, '#2f2c2a', [0, 0.85, 0.3]),
    // Sitz und Lenkrad
    B(0.5, 0.1, 0.5, '#2f2c2a', [0, 0.74, -0.35]),
    B(0.5, 0.4, 0.08, '#2f2c2a', [0, 0.98, -0.6]),
    C(0.16, 0.16, 0.04, IRON, [0, 1.08, 0.05], 12, [0.9, 0, 0]),
    C(0.025, 0.025, 0.3, '#c9ced6', [0, 0.95, 0.12], 6, [0.9, 0, 0]),
    // Auspuff und Rundumleuchte
    C(0.04, 0.04, 0.5, '#c9ced6', [0.35, 1.1, 0.2], 8),
    C(0.07, 0.07, 0.12, '#ff9a1f', [-0.3, 1.1, 0.25], 10),
    // Arme zur Schaufel
    B(0.06, 0.06, 0.7, IRON, [-0.38, 0.35, 0.95]),
    B(0.06, 0.06, 0.7, IRON, [0.38, 0.35, 0.95]),
  ])
}
function snowPaintGeo() {
  return fuse([
    B(0.96, 0.08, 1.36, '#fff', [0, 0.72, 0]),
    // die große Schaufel vorn, leicht gewölbt gedacht: zwei Platten
    B(1.5, 0.5, 0.08, '#fff', [0, 0.3, 1.3], [-0.35, 0, 0]),
    B(1.5, 0.16, 0.1, '#fff', [0, 0.1, 1.38]),
    B(0.1, 0.5, 0.4, '#fff', [-0.74, 0.3, 1.15]),
    B(0.1, 0.5, 0.4, '#fff', [0.74, 0.3, 1.15]),
  ])
}
function snowWheelGeo() {
  return fuse([tint(place(new THREE.TorusGeometry(0.22, 0.1, 7, 12), { r: [0, Math.PI / 2, 0] }), '#2f2c2a'), C(0.14, 0.14, 0.12, '#ffd23f', [0, 0, 0], 10, [0, 0, Math.PI / 2])])
}

const VEHICLE_GEO: Record<VehicleId, { frame: () => Geo; paint: () => Geo; wheel: () => Geo; wheels: [number, number, number][]; color: (plans: string[]) => string; lean: number; puff: number; puffColor: number }> = {
  motorrad: { frame: frameGeo, paint: paintGeo, wheel: wheelGeo, wheels: [[0, 0.33, 0.7], [0, 0.33, -0.62]], color: bikeColor, lean: 0.22, puff: 0.16, puffColor: 0xe8dcc0 },
  roller: { frame: rollerFrameGeo, paint: rollerPaintGeo, wheel: rollerWheelGeo, wheels: [[0, 0.2, 0.5], [0, 0.2, -0.62]], color: () => NEON, lean: 0.18, puff: 0.3, puffColor: 0xe8dcc0 },
  schnee: { frame: snowFrameGeo, paint: snowPaintGeo, wheel: snowWheelGeo, wheels: [[-0.5, 0.32, 0.45], [0.5, 0.32, 0.45], [-0.5, 0.32, -0.45], [0.5, 0.32, -0.45]], color: () => '#ff9a1f', lean: 0, puff: 0.07, puffColor: 0xffffff },
}

/** Ein Fahrzeug: steht geparkt herum oder fährt unter ihm; die Räder drehen sich mit */
export function Vehicle({ kind }: { kind: VehicleId }) {
  const plans = useGift((s) => s.plans)
  const spec = VEHICLE_GEO[kind]
  const group = useRef<THREE.Group>(null)
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([])
  const frame = useMemo(spec.frame, [spec])
  const paint = useMemo(spec.paint, [spec])
  const wheel = useMemo(spec.wheel, [spec])
  const paintMat = useMemo(() => toon(spec.color(plans)), [plans, spec])
  const st = useRef({ lean: 0, spin: 0, puff: 0 })
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const s = st.current
    if (runtime.riding && runtime.vehicle === kind) {
      const p = runtime.player
      g.position.set(p.x, p.y, p.z)
      const lean = -runtime.joy.x * Math.min(1, runtime.speed / 6) * (spec.lean > 0 ? 0.35 : 0.08)
      s.lean = THREE.MathUtils.damp(s.lean, lean, 6, dt)
      g.rotation.set(0, runtime.playerYaw, s.lean, 'YXZ')
      s.spin += (runtime.speed / 0.26) * dt
      // kleine Wölkchen bei Fahrt: Staub, bei der Schneemaschine fliegt Schnee von der Schaufel
      s.puff += dt
      if (runtime.speed > 3 && s.puff > spec.puff) {
        s.puff = 0
        const ahead = kind === 'schnee' ? 1.4 : -0.7
        const side = kind === 'schnee' ? (Math.random() - 0.5) * 1.6 : 0
        runtime.fx.push({ kind: 'erde', x: p.x + Math.sin(runtime.playerYaw) * ahead + Math.cos(runtime.playerYaw) * side, y: kind === 'schnee' ? 0.5 : 0.1, z: p.z + Math.cos(runtime.playerYaw) * ahead - Math.sin(runtime.playerYaw) * side, n: kind === 'schnee' ? 2 : 1, color: spec.puffColor })
      }
    } else {
      const b = parkedAt(kind)
      g.position.set(b.x, heightAt(b.x, b.z), b.z)
      s.lean = THREE.MathUtils.damp(s.lean, spec.lean, 6, dt)
      g.rotation.set(0, b.yaw, s.lean, 'YXZ')
    }
    for (const w of wheelRefs.current) if (w) w.rotation.x = s.spin
  })
  return (
    <group ref={group}>
      <mesh geometry={frame} material={solid()} castShadow />
      <mesh geometry={paint} material={paintMat} castShadow />
      {spec.wheels.map((p, i) => (
        <mesh key={i} ref={(m) => void (wheelRefs.current[i] = m)} geometry={wheel} material={solid()} position={p} castShadow />
      ))}
    </group>
  )
}

/** Das Motorrad und, wenn gebastelt, Roller Leonardo und die Schneeschiebemaschine */
export function Vehicles() {
  const plans = useGift((s) => s.plans)
  return (
    <>
      <Vehicle kind="motorrad" />
      {plans.includes('roller') && <Vehicle kind="roller" />}
      {plans.includes('schnee') && <Vehicle kind="schnee" />}
    </>
  )
}

// ---------------------------------------------------------------- Boote am Steg

/** eine Kulisse aus Quarters.tsx, gedreht: dort zeigt der Bug nach +x, hier fährt alles nach +z */
function boatPiece(kind: string): Geo {
  const k: Kit = { solid: [], glow: [] }
  BUILD[kind]?.(k)
  return fuse(k.solid.map((g) => place(g, { r: [0, -Math.PI / 2, 0] })))
}

/** Ein Boot: liegt am Steg (oder wo er ausgestiegen ist) oder fährt mit ihm; schaukelt leicht */
function Boat({ kind }: { kind: BoatId }) {
  const group = useRef<THREE.Group>(null)
  const geo = useMemo(() => boatPiece(kind === 'segelboot' ? 'segelboot3' : 'schlauchboot'), [kind])
  const st = useRef({ lean: 0, wake: 0 })
  useFrame(({ clock }, dt) => {
    const g = group.current
    if (!g) return
    const t = clock.elapsedTime
    const s = st.current
    const bob = Math.sin(t * 1.2 + (kind === 'segelboot' ? 1 : 0)) * 0.06
    if (runtime.afloat === kind) {
      const p = runtime.player
      g.position.set(p.x, bob, p.z)
      const lean = -runtime.joy.x * Math.min(1, runtime.speed / 4) * 0.12
      s.lean = THREE.MathUtils.damp(s.lean, lean, 4, dt)
      g.rotation.set(Math.sin(t * 0.9) * 0.03 - Math.min(0.08, runtime.speed * 0.012), runtime.playerYaw, s.lean + Math.sin(t * 0.7) * 0.03, 'YXZ')
      // Kielwasser
      s.wake += dt
      if (runtime.speed > 1.5 && s.wake > 0.12) {
        s.wake = 0
        runtime.fx.push({ kind: 'spritzer', x: p.x - Math.sin(runtime.playerYaw) * 1.3, y: -0.3, z: p.z - Math.cos(runtime.playerYaw) * 1.3, n: 2 })
      }
    } else {
      const b = runtime.boats[kind]
      g.position.set(b.x, bob, b.z)
      s.lean = THREE.MathUtils.damp(s.lean, 0, 4, dt)
      g.rotation.set(Math.sin(t * 0.9) * 0.03, b.yaw, Math.sin(t * 0.7) * 0.04, 'YXZ')
    }
  })
  return (
    <group ref={group}>
      <mesh geometry={geo} material={toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide })} castShadow />
    </group>
  )
}

export function Boats() {
  return (
    <>
      <Boat kind="schlauchboot" />
      <Boat kind="segelboot" />
    </>
  )
}

/** Bojen für die Wasserspiele: rot-weiß, mit Fähnchen, schaukeln */
export function Buoys() {
  const group = useRef<THREE.Group>(null)
  const geo = useMemo(
    () =>
      fuse([
        C(0.45, 0.35, 0.5, '#ff4f6d', [0, 0.1, 0], 12),
        C(0.47, 0.45, 0.22, '#ffffff', [0, 0.46, 0], 12),
        C(0.35, 0.47, 0.22, '#ff4f6d', [0, 0.68, 0], 12),
        C(0.04, 0.04, 1.2, IRON, [0, 1.3, 0], 6),
        B(0.5, 0.3, 0.03, '#ffd23f', [0.25, 1.75, 0]),
      ]),
    [],
  )
  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    const t = clock.elapsedTime
    g.children.forEach((c, i) => {
      c.position.y = -0.1 + Math.sin(t * 1.1 + i * 2) * 0.08
      c.rotation.set(Math.sin(t * 0.8 + i) * 0.08, t * 0.1 + i, Math.sin(t * 0.6 + i) * 0.08)
    })
  })
  return (
    <group ref={group}>
      {BUOYS.map((b) => (
        <mesh key={b.kind} geometry={geo} material={solid()} position={[b.x, -0.1, b.z]} castShadow />
      ))}
    </group>
  )
}

// ---------------------------------------------------------------- Teile für die Werkstatt

const PART_GEO: Record<string, () => Geo[]> = {
  schraube: () => [C(0.05, 0.05, 0.34, '#c9ced6', [0, 0.05, 0], 6, [0, 0, Math.PI / 2]), C(0.09, 0.09, 0.06, '#c9ced6', [0.2, 0.05, 0], 6, [0, 0, Math.PI / 2])],
  zahnrad: () => [C(0.17, 0.17, 0.05, '#8f959e', [0, 0.03, 0], 8), C(0.06, 0.06, 0.07, '#5a5f68', [0, 0.03, 0], 8), ...[0, 1, 2, 3, 4, 5].map((i) => B(0.08, 0.05, 0.08, '#8f959e', [Math.cos((i / 6) * Math.PI * 2) * 0.19, 0.03, Math.sin((i / 6) * Math.PI * 2) * 0.19], [0, -(i / 6) * Math.PI * 2, 0]))],
  brett: () => [B(0.6, 0.05, 0.16, '#c98f55', [0, 0.03, 0]), B(0.6, 0.052, 0.02, '#a8713f', [0, 0.03, 0.03])],
  feder: () => [tint(place(new THREE.TorusGeometry(0.1, 0.025, 6, 12), { p: [0, 0.1, 0], r: [0, 0, Math.PI / 2] }), '#c9ced6'), tint(place(new THREE.TorusGeometry(0.1, 0.025, 6, 12), { p: [0.1, 0.1, 0], r: [0, 0, Math.PI / 2] }), '#c9ced6'), tint(place(new THREE.TorusGeometry(0.1, 0.025, 6, 12), { p: [-0.1, 0.1, 0], r: [0, 0, Math.PI / 2] }), '#c9ced6')],
  rad: () => [tint(place(new THREE.TorusGeometry(0.17, 0.05, 7, 12), { p: [0, 0.05, 0], r: [Math.PI / 2, 0, 0] }), '#2f2c2a'), C(0.11, 0.11, 0.04, '#ffd23f', [0, 0.05, 0], 10)],
}

/** Teile, die heute noch herumliegen; sie blitzen in der Nähe, damit er sie findet */
export function Parts() {
  const taken = useGift((s) => s.shells)
  const geo = useMemo(() => {
    void taken
    const parts = partsLeft().flatMap((t) => PART_GEO[t.kind]().map((g) => place(g, { p: [t.x, heightAt(t.x, t.z) + 0.02, t.z], r: [0, t.rot, 0], s: 1.4 })))
    return parts.length ? fuse(parts) : null
  }, [taken])
  useEffect(() => () => geo?.dispose(), [geo])
  const st = useRef({ next: 0 })
  useFrame(({ clock }) => {
    if (clock.elapsedTime < st.current.next) return
    st.current.next = clock.elapsedTime + 0.9
    const p = runtime.player
    for (const t of partsLeft()) {
      if (Math.abs(t.x - p.x) > 22 || Math.abs(t.z - p.z) > 22) continue
      if (Math.random() < 0.6) runtime.fx.push({ kind: 'funkeln', x: t.x, y: heightAt(t.x, t.z) + 0.3, z: t.z, n: 2, color: 0xfff2a8 })
    }
  })
  if (!geo) return null
  return <mesh geometry={geo} material={solid()} castShadow />
}

// ---------------------------------------------------------------- Lichterketten ums Haus

const BULB_COLORS = ['#ff4f6d', '#ffd23f', '#4fd1ff', '#7bea6a', '#ff9ad5', '#ffffff']
/** Punkte entlang einer Kante, leicht durchhängend */
function along(a: [number, number, number], b: [number, number, number], n: number, sag: number) {
  const out: [number, number, number][] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t])
  }
  return out
}
/** Bunte Lichter rund um das Dach des Hauses und der Garage, blinken im Takt */
export function HouseLights() {
  const on = useGift((s) => hasPlan('lichter', s))
  const pts = useMemo(() => {
    const y = 8.05
    const hx = 2.95
    const hz = 2.65
    const gy = 3.2
    const list: [number, number, number][] = [
      ...along([-hx, y, hz], [hx, y, hz], 12, 0.18),
      ...along([hx, y, hz], [hx, y, -hz], 10, 0.15).slice(1),
      ...along([hx, y, -hz], [-hx, y, -hz], 12, 0.18).slice(1),
      ...along([-hx, y, -hz], [-hx, y, hz], 10, 0.15).slice(1, -1),
      // Garage
      ...along([2.9, gy, 2.3], [6.1, gy, 2.3], 7, 0.1),
      ...along([6.1, gy, 2.3], [6.1, gy, -2.3], 9, 0.12).slice(1),
      ...along([6.1, gy, -2.3], [2.9, gy, -2.3], 7, 0.1).slice(1),
    ]
    return list
  }, [])
  const wire = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, y, z]) => [x, y + 0.08, z]), 3))
    return g
  }, [pts])
  const mesh = useRef<THREE.InstancedMesh>(null)
  const bulb = useMemo(() => new THREE.SphereGeometry(0.11, 8, 6), [])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const colors = useMemo(() => pts.map((_, i) => new THREE.Color(BULB_COLORS[i % BULB_COLORS.length])), [pts])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    const m = mesh.current
    if (!m) return
    pts.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      m.setColorAt(i, colors[i])
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [pts, colors, dummy, on])
  const dim = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m || !on) return
    const step = Math.floor(clock.elapsedTime * 2.5) % 3
    pts.forEach((_, i) => {
      const lit = i % 3 === step || Math.floor(clock.elapsedTime / 6) % 2 === 1
      m.setColorAt(i, lit ? colors[i] : dim.copy(colors[i]).multiplyScalar(0.35))
    })
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  if (!on) return null
  return (
    <group>
      <lineSegments geometry={wire}>
        <lineBasicMaterial color="#3b3b3b" />
      </lineSegments>
      <instancedMesh ref={mesh} args={[bulb, mat, pts.length]} frustumCulled={false} />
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
