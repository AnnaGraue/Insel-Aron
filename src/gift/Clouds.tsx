import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { atmo } from './atmosphere'
import { fuse, place, tint } from './geo'

/** Schönwetterwolken: ein paar weiche Haufen, die langsam um die Insel ziehen */
export function Clouds() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const group = useRef<THREE.Group>(null)
  const geo = useMemo(() => {
    const blobs: [number, number, number, number][] = [
      [0, 0, 0, 1],
      [1.25, -0.12, 0.1, 0.78],
      [-1.3, -0.16, -0.1, 0.72],
      [0.55, 0.5, -0.2, 0.7],
      [-0.5, 0.42, 0.2, 0.62],
      [2.2, -0.3, 0, 0.5],
      [-2.15, -0.32, 0.1, 0.46],
    ]
    const g = fuse(blobs.map(([x, y, z, r], i) => place(new THREE.IcosahedronGeometry(r, i ? 1 : 2), { p: [x, y, z], s: [1, 0.78, 0.9] })))
    // unten flach und leicht bläulich, oben strahlend weiß
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < -0.42) pos.setY(i, -0.42 + (pos.getY(i) + 0.42) * 0.25)
    tint(g, '#ffffff')
    const col = g.getAttribute('color')
    const lo = new THREE.Color('#cfe4fb')
    const hi = new THREE.Color('#ffffff')
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      c.lerpColors(lo, hi, THREE.MathUtils.smoothstep(pos.getY(i), -0.45, 0.35))
      col.setXYZ(i, c.r, c.g, c.b)
    }
    return g
  }, [])
  const material = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), [])
  const list = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        // die ersten neun sind immer da, die übrigen ziehen bei Wolkenwetter auf
        const a = ((i % 9) / 9) * Math.PI * 2 + (i % 3) * 0.23 + (i >= 9 ? 0.36 : 0)
        const r = 230 + (i % 4) * 30
        return { x: Math.sin(a) * r, y: -8 + ((i * 37) % 5) * 6 + (i >= 9 ? 26 : 0), z: Math.cos(a) * r, s: 16 + ((i * 53) % 7) * 2.4, rot: a + Math.PI / 2 }
      }),
    [],
  )
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const d = new THREE.Object3D()
    list.forEach((c, i) => {
      d.position.set(c.x, c.y, c.z)
      d.rotation.set(0, c.rot, 0)
      d.scale.set(c.s, c.s * 0.8, c.s)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [list])
  useFrame(({ clock }) => {
    if (group.current) group.current.rotation.y = clock.elapsedTime * 0.004
    material.color.copy(atmo.cloud)
    if (ref.current) ref.current.count = Math.round(9 + 9 * THREE.MathUtils.clamp((atmo.clouds - 0.5) * 2, 0, 1))
  })
  return (
    <group ref={group}>
      <instancedMesh ref={ref} args={[geo, material, list.length]} frustumCulled={false} />
    </group>
  )
}
