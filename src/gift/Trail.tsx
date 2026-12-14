import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { curveDrop } from '../materials/curve'
import { flat, toon } from '../materials/toon'
import { missionTarget } from './actions'
import { runtime } from './runtime'
import { starGeometry } from './shapes'
import { useGift } from './store'
import { dist, heartSpots, heightAt, route, samplePath, type Vec } from './world'

const N = 14
const dummy = new THREE.Object3D()
const v = new THREE.Vector3()

/** Herzspur: zeigt den Weg zum aktuellen Ziel */
export function HeartTrail() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const st = useRef({ next: 0, pts: [] as Vec[] })
  useFrame(({ clock }) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime
    const s = st.current
    if (t > s.next) {
      s.next = t + 0.3
      const target = missionTarget()
      const game = useGift.getState()
      const hide = !target || game.phase !== 'play' || !!game.unlock || dist(runtime.player, target) < 4.5
      s.pts = hide ? [] : samplePath(runtime.player, route(runtime.player, target), 2.7, 2.4, N)
    }
    for (let i = 0; i < N; i++) {
      const p = s.pts[i]
      if (!p) dummy.scale.setScalar(0)
      else {
        const wave = Math.sin(t * 4 - i * 0.75)
        dummy.position.set(p.x, heightAt(p.x, p.z) + 0.75 + wave * 0.1, p.z)
        dummy.rotation.set(0, t * 1.2 + i, 0)
        dummy.scale.setScalar(0.34 + Math.max(0, wave) * 0.12)
      }
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[starGeometry(), flat('#ffd23f'), N]} frustumCulled={false} />
}

/** Kleine Herzen, die abseits der Wege versteckt sind */
export function HiddenHearts() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const scale = useMemo(() => heartSpots.map(() => 1), [])
  useFrame(({ clock }, dt) => {
    const mesh = ref.current
    if (!mesh) return
    const t = clock.elapsedTime
    const found = useGift.getState().hearts
    heartSpots.forEach((h, i) => {
      scale[i] = THREE.MathUtils.damp(scale[i], found.includes(h.id) ? 0 : 1, 8, dt)
      dummy.position.set(h.x, heightAt(h.x, h.z) + 0.95 + Math.sin(t * 2 + i) * 0.14, h.z)
      dummy.rotation.set(0, t * 1.5 + i, 0)
      dummy.scale.setScalar(0.5 * scale[i])
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  if (!heartSpots.length) return null
  return <instancedMesh ref={ref} args={[starGeometry(), toon('#ffd23f', { emissive: '#f6a23a', emissiveIntensity: 0.45 }), heartSpots.length]} frustumCulled={false} castShadow />
}

/** Pfeil am Bildrand, wenn das Ziel nicht im Bild ist (steuert ein HTML-Element) */
export function EdgeArrow() {
  useFrame(({ camera, size }) => {
    const el = document.getElementById('edge-arrow')
    if (!el) return
    const target = missionTarget()
    const game = useGift.getState()
    if (!target || game.phase !== 'play' || game.dialog || game.unlock || game.photos || game.reward || game.letter) {
      el.style.opacity = '0'
      return
    }
    v.set(target.x, heightAt(target.x, target.z) + 1.2 - curveDrop(target.x, target.z), target.z).project(camera)
    let x = v.x
    let y = v.y
    if (v.z > 1) {
      x = -x
      y = -y
    }
    const inside = v.z <= 1 && Math.abs(x) < 0.82 && y > -0.5 && y < 0.72
    if (inside) {
      el.style.opacity = '0'
      return
    }
    const m = Math.max(Math.abs(x) / 0.8, Math.abs(y) / 0.62, 1e-3)
    const ex = (x / m) * 0.8
    const ey = Math.max(-0.42, (y / m) * 0.62)
    el.style.opacity = '1'
    el.style.left = ((ex + 1) / 2) * size.width + 'px'
    el.style.top = ((1 - ey) / 2) * size.height + 'px'
    el.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(x, y)}rad)`
  })
  return null
}
