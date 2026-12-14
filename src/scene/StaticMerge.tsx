import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toon } from '../materials/toon'

/**
 * Fasst alle unbewegten Teile eines Modells nach Material zu je einem Mesh zusammen.
 * Aus 30 Einzelteilen werden so oft 4–6 Draw Calls.
 * Bewegte Teile markieren: userData={{ dynamic: true }} – die bleiben, wie sie sind.
 * Mit `bake` wandern die Farben aller schlichten Toon-Materialien in die Eckpunkte:
 * Dann wird aus allen einfarbigen Teilen zusammen ein einziger Draw Call.
 */
export function StaticMerge({ children, bake = false }: { children: ReactNode; bake?: boolean }) {
  const ref = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    root.updateWorldMatrix(true, true)
    const inv = root.matrixWorld.clone().invert()
    const groups = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean; receive: boolean; sources: THREE.Mesh[] }>()
    const baked = toon('#ffffff', { vertexColors: true })
    const plain = new Set([toon('#fefefe').customProgramCacheKey()])
    const visit = (o: THREE.Object3D) => {
      if (o.userData.dynamic) return
      const mesh = o as THREE.Mesh
      if (mesh.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(mesh.material)) {
        const mat = mesh.material as THREE.Material
        if (!mat.transparent && !(mat as THREE.MeshToonMaterial).map) {
          let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
          for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
          g.morphAttributes = {}
          g = g.applyMatrix4(inv.clone().multiply(mesh.matrixWorld))
          let key: THREE.Material = mat
          const tm = mat as THREE.MeshToonMaterial
          if (bake && tm.isMeshToonMaterial && plain.has(mat.customProgramCacheKey()) && tm.side === THREE.FrontSide && !tm.vertexColors && tm.emissive.getHex() === 0 && !tm.alphaTest) {
            const n = g.getAttribute('position').count
            const col = new Float32Array(n * 3)
            for (let i = 0; i < n; i++) tm.color.toArray(col, i * 3)
            g.setAttribute('color', new THREE.BufferAttribute(col, 3))
            key = baked
          }
          const mat2 = key
          let entry = groups.get(mat2)
          if (!entry) groups.set(mat2, (entry = { geos: [], cast: false, receive: false, sources: [] }))
          entry.geos.push(g)
          entry.cast ||= mesh.castShadow
          entry.receive ||= mesh.receiveShadow
          entry.sources.push(mesh)
        }
      }
      o.children.forEach(visit)
    }
    root.children.forEach(visit)
    const added: THREE.Mesh[] = []
    for (const [mat, e] of groups) {
      if (e.sources.length < 2 && mat !== baked) continue
      const merged = mergeGeometries(e.geos)
      if (!merged) continue
      const m = new THREE.Mesh(merged, mat)
      m.castShadow = e.cast
      m.receiveShadow = e.receive
      root.add(m)
      added.push(m)
      e.sources.forEach((s) => (s.visible = false))
    }
    return () => {
      added.forEach((m) => {
        root.remove(m)
        m.geometry.dispose()
      })
      groups.forEach((e) => e.sources.forEach((s) => (s.visible = true)))
    }
  }, [bake])
  return <group ref={ref}>{children}</group>
}
