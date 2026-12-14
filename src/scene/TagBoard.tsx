import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { applyCurve } from '../materials/curve'

function tagTexture(text: string, color: string) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  g.font = '600 64px Fredoka, Nunito, sans-serif'
  const w = Math.ceil(g.measureText(text).width) + 80
  c.width = 512
  c.height = 128
  const scale = Math.min(1, 500 / w)
  g.fillStyle = color
  const bw = w * scale
  const x0 = (512 - bw) / 2
  g.beginPath()
  g.roundRect(x0, 14, bw, 100, 50)
  g.fill()
  g.fillStyle = '#ffffff'
  g.font = `600 ${Math.round(64 * scale)}px Fredoka, Nunito, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 256, 68)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const spot = new THREE.Vector3()

/** Schwebendes Schild, das immer zur Kamera schaut („Du bist hier“, „Bald“) */
export function TagBoard({ text, y, x = 0, color, bob = false, far = 0 }: { text: string; y: number; x?: number; color: string; bob?: boolean; far?: number }) {
  const ref = useRef<THREE.Mesh>(null)
  const [mat, setMat] = useState<THREE.MeshBasicMaterial | null>(null)
  useEffect(() => {
    let alive = true
    let m: THREE.MeshBasicMaterial | null = null
    document.fonts
      .load('600 64px Fredoka')
      .catch(() => undefined)
      .then(() => {
        if (!alive) return
        m = applyCurve(new THREE.MeshBasicMaterial({ map: tagTexture(text, color), transparent: true, depthWrite: false }))
        setMat(m)
      })
    return () => {
      alive = false
      m?.map?.dispose()
      m?.dispose()
    }
  }, [text, color])
  useFrame(({ camera, clock }) => {
    const m = ref.current
    if (!m) return
    // aus großer Entfernung ist das Schild nicht mehr lesbar: dann wird es nicht gezeichnet
    if (far) {
      m.getWorldPosition(spot)
      m.visible = spot.distanceToSquared(camera.position) < far * far
      if (!m.visible) return
    }
    m.quaternion.copy(camera.quaternion)
    m.position.y = y + (bob ? Math.sin(clock.elapsedTime * 2) * 0.15 : 0)
  })
  if (!mat) return null
  return (
    <mesh ref={ref} material={mat} position={[x, y, 0]} renderOrder={4}>
      <planeGeometry args={[2.4, 0.6]} />
    </mesh>
  )
}
