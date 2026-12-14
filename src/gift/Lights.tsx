import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { atmo } from './atmosphere'
import { runtime } from './runtime'
import { useGift } from './store'

/** Warmes Himmelslicht + Sonne mit weichem Schatten, der der Figur folgt */
export function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  useEffect(() => {
    const l = sun.current
    if (!l) return
    l.shadow.mapSize.set(1024, 1024)
    const c = l.shadow.camera
    c.left = -20
    c.right = 20
    c.top = 20
    c.bottom = -20
    c.near = 1
    c.far = 90
    l.shadow.bias = -0.0004
    l.shadow.normalBias = 0.04
    l.shadow.radius = 3
  }, [])
  useFrame(() => {
    const l = sun.current
    if (!l) return
    const p = runtime.player
    l.position.set(p.x - 18, p.y + 34, p.z + 14)
    l.target.position.set(p.x, p.y, p.z)
    l.target.updateMatrixWorld()
    // draußen nach Tageszeit und Wetter; im Haus brennt immer warmes Licht
    const h = hemi.current
    if (!h) return
    if (useGift.getState().scene === 'island') {
      l.color.copy(atmo.sun)
      l.intensity = atmo.sunI
      h.color.copy(atmo.hemiSky)
      h.groundColor.copy(atmo.hemiGround)
      h.intensity = atmo.hemiI
    } else {
      l.color.set('#fff0d2')
      l.intensity = 1.45
      h.color.set('#e9f0ff')
      h.groundColor.set('#c8bde6')
      h.intensity = 2.15
    }
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#e9f0ff', '#c8bde6', 2.15]} />
      <directionalLight ref={sun} color="#fff0d2" intensity={1.45} castShadow />
    </>
  )
}
