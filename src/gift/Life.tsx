import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { StaticMerge } from '../scene/StaticMerge'
import { TagBoard } from '../scene/TagBoard'
import { hasApples } from './actions'
import { G } from './config'
import { appleGeo, flowerBaseGeo, petalsGeo, shellGeo, sproutGeo } from './flora'
import { ball, box, cone, fuse, place, tint, tube } from './geo'
import { findsLeft, isVeg, plotStage } from './inventory'
import { runtime } from './runtime'
import { useGift } from './store'
import { GARDEN, beds, fencePosts, heightAt, plots, polar, sites, trees } from './world'
import { WEED_SPOTS, WILD_MAX, growWeeds } from './garden'

const dummy = new THREE.Object3D()
const col = new THREE.Color()
const WILT = new THREE.Color('#b9a47a')
const BLOOMS = [0xff4f6d, 0xffd23f, 0xff9fbf, 0xb79cff, 0xff8a3d]
const solid = () => toon('#ffffff', { vertexColors: true })

// ---------------------------------------------------------------- Blumenbeete

/** Beete lassen den Kopf hängen, bis sie gegossen werden */
function Beds() {
  const petals = useRef<THREE.InstancedMesh>(null)
  const bases = useRef<THREE.InstancedMesh>(null)
  const drops = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(
    () => ({
      petals: petalsGeo('kelch'),
      base: flowerBaseGeo(false),
      soil: place(new THREE.CylinderGeometry(1.25, 1.35, 0.1, 18), { p: [0, 0.02, 0] }),
      drop: fuse([tint(place(ball(0.13, 10, 8), {}), '#59b7ee'), tint(place(cone(0.105, 0.2, 10), { p: [0, 0.15, 0] }), '#59b7ee')]),
    }),
    [],
  )
  const flowers = useMemo(() => beds.flatMap((b) => b.flowers.map((f) => ({ f, bed: b.id }))), [])
  const k = useMemo(() => beds.map(() => -1), [])
  const soils = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = soils.current
    if (!m) return
    beds.forEach((b, i) => {
      dummy.position.set(b.x, heightAt(b.x, b.z), b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [])
  useFrame(({ clock }, dt) => {
    const s = useGift.getState()
    const t = clock.elapsedTime
    const P = petals.current
    const B = bases.current
    if (!P || !B) return
    let dirty = false
    beds.forEach((b, bi) => {
      const target = s.beds.includes(b.id) ? 1 : 0
      if (k[bi] === target) return
      k[bi] = k[bi] < 0 ? target : THREE.MathUtils.damp(k[bi], target, 5, dt)
      if (Math.abs(k[bi] - target) < 0.004) k[bi] = target
      dirty = true
      flowers.forEach(({ f, bed }, i) => {
        if (bed !== b.id) return
        const kk = k[bi]
        // durstig: nach außen geknickt und fahl
        const droop = (1 - kk) * 1.05
        dummy.position.set(f.x, f.y, f.z)
        dummy.rotation.set(droop, f.rot, 0)
        dummy.scale.setScalar(f.s * (0.82 + 0.18 * kk) * (1 + Math.sin(kk * Math.PI) * 0.25))
        dummy.updateMatrix()
        P.setMatrixAt(i, dummy.matrix)
        B.setMatrixAt(i, dummy.matrix)
        P.setColorAt(i, col.setHex(f.color).lerp(WILT, (1 - kk) * 0.6))
      })
    })
    if (dirty) {
      P.instanceMatrix.needsUpdate = true
      B.instanceMatrix.needsUpdate = true
      if (P.instanceColor) P.instanceColor.needsUpdate = true
    }
    // Tropfen über durstigen Beeten, sobald er die Gießkanne hat
    const D = drops.current
    if (D) {
      const show = s.tools.includes('giesskanne')
      beds.forEach((b, i) => {
        const thirsty = show && !s.beds.includes(b.id)
        dummy.position.set(b.x, heightAt(b.x, b.z) + 1.45 + Math.sin(t * 2.4 + i) * 0.12, b.z)
        dummy.rotation.set(0, t * 1.2 + i, 0)
        dummy.scale.setScalar(thirsty ? 1 : 0)
        dummy.updateMatrix()
        D.setMatrixAt(i, dummy.matrix)
      })
      D.instanceMatrix.needsUpdate = true
    }
  })
  return (
    <>
      <instancedMesh ref={soils} args={[geo.soil, toon('#b98a5a'), beds.length]} frustumCulled={false} receiveShadow />
      <instancedMesh ref={petals} args={[geo.petals, solid(), flowers.length]} frustumCulled={false} />
      <instancedMesh ref={bases} args={[geo.base, solid(), flowers.length]} frustumCulled={false} />
      <instancedMesh ref={drops} args={[geo.drop, toon('#ffffff', { vertexColors: true, emissive: '#3b8fe3', emissiveIntensity: 0.35 }), beds.length]} frustumCulled={false} />
    </>
  )
}

// ---------------------------------------------------------------- Garten

const VEG_COLORS = [0xff8a3d, 0xe8564a, 0xffa23f]
const VEG_SCALE: [number, number, number][] = [
  [0.62, 1.35, 0.62],
  [0.95, 0.9, 0.95],
  [1.5, 1.0, 1.5],
]

function Garden() {
  const sprouts = useRef<THREE.InstancedMesh>(null)
  const bases = useRef<THREE.InstancedMesh>(null)
  const petals = useRef<THREE.InstancedMesh>(null)
  const veg = useRef<THREE.InstancedMesh>(null)
  const weeds = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(
    () => ({
      sprout: sproutGeo(),
      base: flowerBaseGeo(true),
      petals: petalsGeo('stern'),
      veg: tint(place(new THREE.IcosahedronGeometry(0.2, 1), { p: [0, 0.16, 0] }), '#ffffff'),
      // Löwenzahn: ein paar Blätter flach am Boden, in der Mitte ein gelber Kopf
      weed: fuse([
        ...[0, 1, 2, 3, 4].map((i) => tint(place(new THREE.ConeGeometry(0.09, 0.5, 4), { p: [Math.cos(i * 1.257) * 0.2, 0.1, Math.sin(i * 1.257) * 0.2], r: [Math.PI / 2 - 0.5, 0, 0], s: [1, 1, 0.35] }), i % 2 ? '#5d9a45' : '#6aa84f')).map((g, i) => place(g, { r: [0, -i * 1.257 + Math.PI / 2, 0] })),
        tint(place(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 5), { p: [0, 0.15, 0] }), '#6aa84f'),
        tint(place(new THREE.IcosahedronGeometry(0.1, 1), { p: [0, 0.33, 0], s: [1, 0.6, 1] }), '#ffd23f'),
      ]),
    }),
    [],
  )
  // die sechs Beete im Garten, dahinter die frei gepflanzten Blumen
  const N = plots.length + WILD_MAX
  const st = useRef({ next: 0, grow: Array.from({ length: N }, () => 0), weed: WEED_SPOTS.map(() => 0) })
  useFrame(({ clock }, dt) => {
    const S = sprouts.current
    const B = bases.current
    const P = petals.current
    const V = veg.current
    const W = weeds.current
    if (!S || !B || !P || !V || !W) return
    const s = useGift.getState()
    const now = Date.now()
    // Unkraut wächst nach der Uhr
    if (clock.elapsedTime > st.current.next) {
      st.current.next = clock.elapsedTime + 5
      growWeeds(now)
    }
    // nur so viele zeichnen, wie es Beete und frei gepflanzte Blumen gibt
    S.count = B.count = P.count = Math.min(N, plots.length + s.wild.length)
    for (let i = 0; i < N; i++) {
      const pl = i < plots.length ? plots[i] : null
      const wild = pl ? undefined : s.wild[i - plots.length]
      const data = pl ? s.plots[pl.id] : wild
      const at = pl ?? wild
      const stage = plotStage(data, now)
      const isV = isVeg(data?.art)
      // weiches Wachsen
      const size = [0, 0.9, 1.5, 1.15, 1.75][stage]
      st.current.grow[i] = THREE.MathUtils.damp(st.current.grow[i], size, 4, dt)
      const g = st.current.grow[i]
      const sway = Math.sin(clock.elapsedTime * 1.7 + i) * 0.05
      const y = pl ? 0.14 : at ? heightAt(at.x, at.z) + 0.02 : 0
      dummy.position.set(at ? at.x : 0, y, at ? at.z : 0)
      dummy.rotation.set(sway, i * 1.3, sway * 0.6)
      dummy.scale.setScalar(stage === 1 || stage === 2 ? g : 0)
      dummy.updateMatrix()
      S.setMatrixAt(i, dummy.matrix)
      dummy.scale.setScalar(stage >= 3 ? (isV ? g * 0.7 : g) : 0)
      dummy.updateMatrix()
      B.setMatrixAt(i, dummy.matrix)
      // Knospe: Blüte noch klein und grün
      dummy.scale.setScalar(isV ? 0 : stage === 4 ? g : stage === 3 ? g * 0.45 : 0)
      if (stage === 3) dummy.position.y += 0.22 * g
      dummy.updateMatrix()
      P.setMatrixAt(i, dummy.matrix)
      P.setColorAt(i, col.setHex(stage === 4 ? BLOOMS[(data?.art ?? 0) % BLOOMS.length] : 0x9fd36f))
      if (pl) {
        // Gemüse: erst klein und grün, dann reif und bunt
        const k = (data?.art ?? 10) - 10
        const vs = VEG_SCALE[k] ?? VEG_SCALE[0]
        const f = isV ? (stage === 4 ? 1 : stage === 3 ? 0.5 : 0) : 0
        dummy.position.set(pl.x, 0.12, pl.z)
        dummy.rotation.set(0, i * 1.3, 0)
        dummy.scale.set(vs[0] * f, vs[1] * f, vs[2] * f)
        dummy.updateMatrix()
        V.setMatrixAt(i, dummy.matrix)
        V.setColorAt(i, col.setHex(stage === 4 ? (VEG_COLORS[k] ?? VEG_COLORS[0]) : 0x8fc46a))
      }
    }
    WEED_SPOTS.forEach((w, i) => {
      st.current.weed[i] = THREE.MathUtils.damp(st.current.weed[i], s.weeds.on.includes(i) ? 1 : 0, 5, dt)
      dummy.position.set(w.x, 0.02, w.z)
      dummy.rotation.set(0, i * 2.3, Math.sin(clock.elapsedTime * 1.3 + i) * 0.04)
      dummy.scale.setScalar(st.current.weed[i] * (1 + (i % 3) * 0.12))
      dummy.updateMatrix()
      W.setMatrixAt(i, dummy.matrix)
    })
    S.instanceMatrix.needsUpdate = true
    B.instanceMatrix.needsUpdate = true
    P.instanceMatrix.needsUpdate = true
    V.instanceMatrix.needsUpdate = true
    W.instanceMatrix.needsUpdate = true
    if (P.instanceColor) P.instanceColor.needsUpdate = true
    if (V.instanceColor) V.instanceColor.needsUpdate = true
  })
  const wood = toon(PALETTE.holz)
  const soil = toon('#8a5f3c')
  return (
    <group>
      <StaticMerge>
        {plots.map((pl) => (
          <group key={pl.id} position={[pl.x, 0, pl.z]}>
            <mesh material={soil} position-y={0.06} scale={[1, 0.34, 1]} receiveShadow>
              <sphereGeometry args={[0.56, 12, 8]} />
            </mesh>
          </group>
        ))}
        {fencePosts.map((f, i) => {
          const n = fencePosts[i + 1]
          const len = n ? Math.hypot(n.x - f.x, n.z - f.z) : 0
          return (
            <group key={i}>
              <mesh material={wood} position={[f.x, 0.42, f.z]} castShadow>
                <cylinderGeometry args={[0.075, 0.09, 0.84, 7]} />
              </mesh>
              <mesh material={toon('#fff8e4')} position={[f.x, 0.87, f.z]}>
                <sphereGeometry args={[0.09, 8, 6]} />
              </mesh>
              {n && len < 2 && (
                <group position={[(f.x + n.x) / 2, 0, (f.z + n.z) / 2]} rotation-y={Math.atan2(n.x - f.x, n.z - f.z)}>
                  <mesh material={wood} position-y={0.62}>
                    <boxGeometry args={[0.06, 0.09, len]} />
                  </mesh>
                  <mesh material={wood} position-y={0.32}>
                    <boxGeometry args={[0.06, 0.09, len]} />
                  </mesh>
                </group>
              )}
            </group>
          )
        })}
      </StaticMerge>
      <group position={[GARDEN.x + 3.3, 0, GARDEN.z + 1.5]} rotation-y={Math.PI / 2}>
        <mesh material={toon('#a8713f')} position-y={0.5}>
          <cylinderGeometry args={[0.06, 0.07, 1, 6]} />
        </mesh>
        <TagBoard text="Garten" y={1.2} color={PALETTE.holz} />
      </group>
      <instancedMesh ref={sprouts} args={[geo.sprout, solid(), N]} frustumCulled={false} />
      <instancedMesh ref={bases} args={[geo.base, solid(), N]} frustumCulled={false} />
      <instancedMesh ref={petals} args={[geo.petals, solid(), N]} frustumCulled={false} />
      <instancedMesh ref={veg} args={[geo.veg, solid(), plots.length]} frustumCulled={false} />
      <instancedMesh ref={weeds} args={[geo.weed, solid(), WEED_SPOTS.length]} frustumCulled={false} />
    </group>
  )
}

// ---------------------------------------------------------------- Muscheln und Äpfel

/** Formen der Fundstücke (klein, bunt, je ein paar Dreiecke) */
const FIND_GEO: Record<string, () => THREE.BufferGeometry[]> = {
  muschel: () => [place(shellGeo(), { s: 1.7 })],
  schnecke: () => [
    tint(place(new THREE.IcosahedronGeometry(0.15, 1), { p: [0, 0.12, 0], s: [1, 0.9, 1] }), '#f4d9b0'),
    tint(place(new THREE.ConeGeometry(0.12, 0.2, 8), { p: [0.14, 0.2, 0], r: [0, 0, -1.1] }), '#e9b98a'),
    tint(place(new THREE.TorusGeometry(0.1, 0.025, 5, 10), { p: [0, 0.13, 0.12] }), '#d99a6c'),
  ],
  seestern: () => [
    tint(place(new THREE.IcosahedronGeometry(0.11, 0), { p: [0, 0.05, 0], s: [1, 0.5, 1] }), '#ff8a5c'),
    ...[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2
      return tint(place(new THREE.ConeGeometry(0.075, 0.3, 5), { p: [Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2], r: [Math.PI / 2, -a + Math.PI / 2, 0], s: [1, 1, 0.55] }), '#ff9d6e')
    }),
  ],
  seeglas: () => [tint(place(new THREE.IcosahedronGeometry(0.13, 0), { p: [0, 0.06, 0], s: [1.2, 0.5, 0.9] }), '#7fd9c4')],
  treibholz: () => [
    tint(place(new THREE.CylinderGeometry(0.07, 0.09, 0.75, 7), { p: [0, 0.08, 0], r: [0, 0, Math.PI / 2] }), '#d8c7a6'),
    tint(place(new THREE.CylinderGeometry(0.04, 0.05, 0.28, 6), { p: [0.12, 0.14, 0.1], r: [0.9, 0, 0.8] }), '#cdb991'),
  ],
  // vergraben: nur ein kleiner Sandhügel, das Glitzern kommt von den Teilchen
  perle: () => [tint(place(new THREE.IcosahedronGeometry(0.3, 1), { p: [0, -0.02, 0], s: [1, 0.3, 1] }), '#ecd9a6')],
  feder: () => [
    tint(place(new THREE.IcosahedronGeometry(0.2, 1), { p: [0, 0.07, 0], r: [0, 0, 0.15], s: [1.5, 0.12, 0.42] }), '#ffffff'),
    tint(place(new THREE.CylinderGeometry(0.012, 0.012, 0.66, 5), { p: [0, 0.075, 0], r: [0, 0, Math.PI / 2 + 0.15] }), '#d9d2c2'),
  ],
  pilz: () => [
    tint(place(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 8), { p: [0, 0.1, 0] }), '#fff3da'),
    tint(place(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, 0.18, 0], s: [1, 0.8, 1] }), '#e8564a'),
    ...[0, 1, 2, 3].map((i) => tint(place(new THREE.IcosahedronGeometry(0.03, 0), { p: [Math.cos(i * 1.7) * 0.09, 0.28 - (i % 2) * 0.03, Math.sin(i * 1.7) * 0.09] }), '#ffffff')),
  ],
  kleeblatt: () => [
    ...[0, 1, 2, 3].map((i) => tint(place(new THREE.IcosahedronGeometry(0.09, 1), { p: [Math.cos((i / 4) * Math.PI * 2) * 0.09, 0.14, Math.sin((i / 4) * Math.PI * 2) * 0.09], s: [1, 0.25, 1] }), '#4fae5a')),
    tint(place(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 5), { p: [0, 0.07, 0] }), '#4fae5a'),
  ],
  zapfen: () => [tint(place(new THREE.IcosahedronGeometry(0.13, 1), { p: [0, 0.1, 0], r: [0, 0, 1.2], s: [1.5, 1, 1] }), '#9a6a43')],
}

/** Alles, was heute zum Aufheben herumliegt: ein einziges Netz, neu gebaut, wenn etwas fehlt */
function Finds() {
  const taken = useGift((s) => s.shells)
  const geo = useMemo(() => {
    void taken
    const parts = findsLeft().flatMap((f) => (FIND_GEO[f.buried ? 'perle' : f.kind] ?? FIND_GEO.muschel)().map((g) => place(g, { p: [f.x, heightAt(f.x, f.z) + 0.015, f.z], r: [0, f.rot, 0], s: 1.25 })))
    return parts.length ? fuse(parts) : null
  }, [taken])
  useEffect(() => () => geo?.dispose(), [geo])
  const st = useRef({ next: 0 })
  useFrame(({ clock }) => {
    if (clock.elapsedTime < st.current.next) return
    st.current.next = clock.elapsedTime + 0.9
    // was in der Nähe liegt, glitzert ab und zu (Vergrabenes deutlich öfter)
    const p = runtime.player
    for (const f of findsLeft()) {
      if (Math.abs(f.x - p.x) > 16 || Math.abs(f.z - p.z) > 16) continue
      if (f.buried || Math.random() < 0.35) runtime.fx.push({ kind: 'funkeln', x: f.x, y: heightAt(f.x, f.z) + 0.15, z: f.z, n: f.buried ? 2 : 1 })
    }
  })
  if (!geo) return null
  return <mesh geometry={geo} material={solid()} castShadow />
}

const APPLE_AT: [number, number, number][] = [
  [0.78, 1.72, 0.55],
  [-0.7, 1.95, 0.35],
  [0.15, 1.6, -0.92],
]

function Apples() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(appleGeo, [])
  const fruit = useMemo(() => trees.filter((t) => t.fruit), [])
  const st = useRef({ next: 0 })
  useFrame(({ clock }) => {
    const m = ref.current
    if (!m || clock.elapsedTime < st.current.next) return
    st.current.next = clock.elapsedTime + 0.4
    const shaken = useGift.getState().shaken
    const now = Date.now()
    fruit.forEach((t, ti) => {
      const on = hasApples(t, shaken, now)
      APPLE_AT.forEach(([x, y, z], j) => {
        const c = Math.cos(t.rot)
        const sn = Math.sin(t.rot)
        dummy.position.set(t.x + (x * c + z * sn) * t.s, t.y + y * t.s, t.z + (-x * sn + z * c) * t.s)
        dummy.rotation.set(0, j, 0)
        dummy.scale.setScalar(on ? 1.15 : 0)
        dummy.updateMatrix()
        m.setMatrixAt(ti * 3 + j, dummy.matrix)
      })
    })
    m.instanceMatrix.needsUpdate = true
  })
  if (!fruit.length) return null
  return <instancedMesh ref={ref} args={[geo, solid(), fruit.length * 3]} frustumCulled={false} castShadow />
}

// ---------------------------------------------------------------- Effekte

const MAX = 90
interface Bit {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  age: number
  life: number
  size: number
  g: number
  floor: number
  spin: number
  apple: boolean
}

/** Blätter, Wassertropfen, Funkeln, Erde, Spritzer – ein gemeinsamer Vorrat kleiner Teilchen */
function Particles() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const apples = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.09, 0), [])
  const apple = useMemo(appleGeo, [])
  const bits = useMemo(() => Array.from({ length: MAX }, () => ({ age: 9, life: 1 }) as Bit), [])
  const st = useRef({ i: 0 })
  useLayoutEffect(() => {
    for (let i = 0; i < MAX; i++) ref.current?.setColorAt(i, col.setHex(0xffffff))
  }, [])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const m = ref.current
    const A = apples.current
    if (!m || !A) return
    while (runtime.fx.length) {
      const f = runtime.fx.shift()!
      for (let n = 0; n < f.n; n++) {
        const idx = st.current.i++ % MAX
        const b = bits[idx]
        const a = Math.random() * Math.PI * 2
        const r = Math.random()
        b.age = 0
        b.apple = false
        b.spin = Math.random() * 6
        b.floor = heightAt(f.x, f.z)
        if (f.kind === 'blatt') {
          Object.assign(b, { x: f.x + Math.cos(a) * r * 1.1, y: f.y + (Math.random() - 0.3) * 0.9, z: f.z + Math.sin(a) * r * 1.1, vx: Math.cos(a) * 0.7, vy: 0.4, vz: Math.sin(a) * 0.7, life: 1.5 + r * 0.6, size: 1.1, g: 2.2 })
          m.setColorAt(idx, col.setHex(f.color ?? 0x6fbf5a))
        } else if (f.kind === 'wasser') {
          const tip = runtime.tip
          Object.assign(b, { x: tip.x, y: tip.y, z: tip.z, vx: (f.x - tip.x) * 1.6 + Math.cos(a) * 0.35, vy: 0.6, vz: (f.z - tip.z) * 1.6 + Math.sin(a) * 0.35, life: 0.75, size: 0.55, g: 7 })
          b.age = -n * 0.075
          m.setColorAt(idx, col.setHex(0x8fd6f7))
        } else if (f.kind === 'funkeln') {
          Object.assign(b, { x: f.x + Math.cos(a) * r * 0.9, y: f.y + r * 0.4, z: f.z + Math.sin(a) * r * 0.9, vx: 0, vy: 1.1 + r, vz: 0, life: 0.9, size: 0.7, g: 0 })
          m.setColorAt(idx, col.setHex(f.color ?? 0xffe27a))
        } else if (f.kind === 'erde') {
          Object.assign(b, { x: f.x, y: f.y, z: f.z, vx: Math.cos(a) * 1.3, vy: 2.2 + r, vz: Math.sin(a) * 1.3, life: 0.7, size: 0.8, g: 9 })
          m.setColorAt(idx, col.setHex(f.color ?? 0x8a5f3c))
        } else if (f.kind === 'spritzer') {
          Object.assign(b, { x: f.x, y: f.y, z: f.z, vx: Math.cos(a) * 1.4, vy: 2.4 + r * 1.6, vz: Math.sin(a) * 1.4, life: 0.6, size: 0.6, g: 9, floor: -9 })
          m.setColorAt(idx, col.setHex(0xffffff))
        } else {
          const [ax, ay, az] = APPLE_AT[n % 3]
          Object.assign(b, { x: f.x + ax, y: f.y - 0.3 + (ay - 1.7), z: f.z + az, vx: ax * 0.5, vy: 0.5, vz: az * 0.5, life: 1.05, size: 1.15, g: 12, apple: true })
        }
      }
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    let ai = 0
    bits.forEach((b, i) => {
      let scale = 0
      if (b.age < b.life) {
        b.age += dt
        if (b.age > 0) {
          b.vy -= b.g * dt
          b.x += b.vx * dt
          b.y += b.vy * dt
          b.z += b.vz * dt
          if (b.y < b.floor + 0.1) {
            b.y = b.floor + 0.1
            b.vy = b.apple ? Math.abs(b.vy) * 0.35 : 0
            b.vx *= 0.6
            b.vz *= 0.6
          }
          const k = b.age / b.life
          scale = b.size * (b.g === 0 ? Math.sin(k * Math.PI) : Math.min(1, (1 - k) * 4))
        }
      }
      dummy.position.set(b.x ?? 0, b.y ?? 0, b.z ?? 0)
      dummy.rotation.set(b.spin + b.age * 4, b.spin, b.age * 3)
      if (b.apple) {
        dummy.rotation.set(0, b.spin, 0)
        dummy.scale.setScalar(scale > 0 ? Math.min(1.15, scale * 3) : 0)
        dummy.updateMatrix()
        if (ai < 6) A.setMatrixAt(ai++, dummy.matrix)
        dummy.scale.setScalar(0)
      } else dummy.scale.set(scale, scale * (b.g === 2.2 ? 0.25 : 1), scale)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    for (; ai < 6; ai++) {
      dummy.scale.setScalar(0)
      dummy.updateMatrix()
      A.setMatrixAt(ai, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
    A.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={ref} args={[geo, toon('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.12 }), MAX]} frustumCulled={false} />
      <instancedMesh ref={apples} args={[apple, solid(), 6]} frustumCulled={false} />
    </>
  )
}

// ---------------------------------------------------------------- Kleinigkeiten am Weg

/** Briefkasten, Laternen an den Abzweigungen, Bank mit Blick aufs Meer */
function Props() {
  const lamp = useMemo(
    () =>
      fuse([
        tint(place(tube(0.07, 0.1, 2.3, 8), { p: [0, 1.15, 0] }), '#6b5434'),
        tint(place(tube(0.16, 0.12, 0.08, 8), { p: [0, 0.04, 0] }), '#5a4630'),
        tint(place(box(0.34, 0.06, 0.34, 0.02), { p: [0, 2.32, 0] }), '#5a4630'),
        tint(place(cone(0.26, 0.2, 4), { p: [0, 2.78, 0], r: [0, Math.PI / 4, 0] }), '#5a4630'),
      ]),
    [],
  )
  const glow = useMemo(() => place(box(0.26, 0.36, 0.26, 0.05, 1), { p: [0, 2.52, 0] }), [])
  const spots = useMemo(() => sites.map((s) => polar(s.phi + 0.105, G.ring + 2.3)), [])
  const lamps = useRef<THREE.InstancedMesh>(null)
  const glows = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    spots.forEach((p, i) => {
      dummy.position.set(p.x, heightAt(p.x, p.z), p.z)
      dummy.rotation.set(0, i, 0)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      lamps.current?.setMatrixAt(i, dummy.matrix)
      glows.current?.setMatrixAt(i, dummy.matrix)
    })
    if (lamps.current) lamps.current.instanceMatrix.needsUpdate = true
    if (glows.current) glows.current.instanceMatrix.needsUpdate = true
  }, [spots])
  const wood = toon(PALETTE.holz)
  return (
    <group>
      <instancedMesh ref={lamps} args={[lamp, solid(), spots.length]} frustumCulled={false} castShadow />
      <instancedMesh ref={glows} args={[glow, flat('#ffe9a8'), spots.length]} frustumCulled={false} />
      {/* Briefkasten: hier kommt Annas Post an */}
      <StaticMerge>
        <group position={[3.3, 0, 6.4]} rotation-y={-0.5}>
          <mesh material={toon('#a8713f')} position-y={0.55} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 1.1, 7]} />
          </mesh>
          <mesh material={toon(PALETTE.koralle)} position-y={1.26} rotation-x={Math.PI / 2} castShadow>
            <capsuleGeometry args={[0.24, 0.36, 4, 12]} />
          </mesh>
          <mesh material={toon('#d93f5c')} position={[0, 1.26, 0.36]}>
            <cylinderGeometry args={[0.2, 0.2, 0.04, 14]} />
          </mesh>
          <mesh material={toon(PALETTE.gold)} position={[0.27, 1.42, 0.1]}>
            <boxGeometry args={[0.03, 0.3, 0.12]} />
          </mesh>
          <mesh material={toon('#fff8e4')} position={[0, 1.27, 0.39]}>
            <boxGeometry args={[0.2, 0.03, 0.02]} />
          </mesh>
        </group>
        {/* Bank am Platz */}
        <group position={[-3.6, 0, 6.6]} rotation-y={0.45}>
          <mesh material={wood} position-y={0.45} castShadow>
            <boxGeometry args={[1.7, 0.09, 0.5]} />
          </mesh>
          <mesh material={wood} position={[0, 0.82, -0.24]} rotation-x={-0.18} castShadow>
            <boxGeometry args={[1.7, 0.45, 0.07]} />
          </mesh>
          {[-0.7, 0.7].map((x) => (
            <mesh key={x} material={toon('#a8713f')} position={[x, 0.22, 0]}>
              <boxGeometry args={[0.1, 0.45, 0.45]} />
            </mesh>
          ))}
        </group>
      </StaticMerge>
    </group>
  )
}

/** Alles, was auf der Insel lebt und sich verändert */
export function Life() {
  return (
    <>
      <Beds />
      <Garden />
      <Finds />
      <Apples />
      <Particles />
      <Props />
    </>
  )
}
