import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { ISLAND, PALETTE } from '../config'
import { toon } from '../materials/toon'

/** Steg im Süden mit Ruderboot (in M5 startet hier die Zeitraffer-Reise) */
export function Harbor({ radius = ISLAND.radius, length = 9.5, rowboat = true }: { radius?: number; length?: number; rowboat?: boolean } = {}) {
  const boat = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (boat.current) {
      boat.current.position.y = -0.3 + Math.sin(t * 1.4) * 0.07
      boat.current.rotation.z = Math.sin(t * 1.1) * 0.05
      boat.current.rotation.x = Math.sin(t * 0.9) * 0.03
    }
  })
  const z0 = radius - 1
  const n = Math.max(2, Math.round(length / 0.95) + 1)
  const planks = Array.from({ length: n }, (_, i) => z0 + i * 0.95)
  const posts = Array.from({ length: Math.ceil(n / 4) + 1 }, (_, i) => Math.min(n - 1, i * 4))
  return (
    <group>
      {planks.map((z, i) => (
        <RoundedBox key={z} args={[2.8, 0.16, 0.82]} radius={0.05} smoothness={2} position={[0, 0.12 + (i % 2) * 0.01, z]} material={toon(i % 3 ? PALETTE.holz : '#bd8044')} castShadow receiveShadow />
      ))}
      {posts.map((i) => (
        <group key={i}>
          <mesh material={toon('#a8713f')} position={[-1.45, -0.3, z0 + i * 0.95]}>
            <cylinderGeometry args={[0.14, 0.14, 1.3, 6]} />
          </mesh>
          <mesh material={toon('#a8713f')} position={[1.45, -0.3, z0 + i * 0.95]}>
            <cylinderGeometry args={[0.14, 0.14, 1.3, 6]} />
          </mesh>
        </group>
      ))}
      {rowboat && (
      <group ref={boat} userData={{ dynamic: true }} position={[3.2, -0.3, z0 + 7.5]}>
        <mesh material={toon('#fff8e4')} scale={[0.95, 0.42, 1.9]} castShadow>
          <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        <mesh material={toon(PALETTE.koralle)} position-y={0.02} scale={[0.97, 0.12, 1.93]}>
          <cylinderGeometry args={[1, 1, 1, 18, 1, true]} />
        </mesh>
        <RoundedBox args={[1.5, 0.1, 0.4]} radius={0.04} smoothness={2} position={[0, 0.08, 0.2]} material={toon(PALETTE.holz)} />
      </group>
      )}
    </group>
  )
}
