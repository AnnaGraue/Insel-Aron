import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { curveUniforms } from '../materials/curve'
import { toon } from '../materials/toon'
import { Figure, makePose, type Act } from './Figure'
import { spiel } from './story'
import type { ToolId } from './tools3d'

/**
 * Atelier (nur mit ?studio in der Adresse): beide Figuren aus der Nähe, um Aussehen und Bewegungen zu prüfen.
 * ?studio&dreh=40 dreht die Figuren, &act=giessen zeigt eine Handlung, &tool=angel ein Werkzeug, &geh=1 lässt sie laufen.
 */
const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')

function Stage() {
  const a = useMemo(makePose, [])
  const c = useMemo(makePose, [])
  useFrame(({ clock, camera }) => {
    curveUniforms.uCurve.value = 0
    const turn = q.has('dreh') ? (Number(q.get('dreh')) * Math.PI) / 180 : Math.sin(clock.elapsedTime * 0.5) * 0.5
    const zoom = Number(q.get('zoom') ?? 1)
    const h = Number(q.get('h') ?? 1.35)
    camera.position.set(0, h + 0.25, 4.6 / zoom)
    camera.lookAt(0, h, 0)
    a.x = -0.62
    c.x = 0.62
    a.yaw = turn + 0.12
    c.yaw = turn - 0.12
    const speed = q.has('geh') ? 5 : 0
    a.speed = c.speed = speed
    c.tool = (q.get('tool') as ToolId) ?? null
    c.act = (q.get('act') as Act) ?? null
    a.wave = q.has('wink')
    a.emote = (q.get('emote') as typeof a.emote) ?? null
    c.talk = q.has('rede')
  })
  return (
    <>
      <hemisphereLight args={['#e9f0ff', '#c8bde6', 2.15]} />
      <directionalLight color="#fff0d2" intensity={1.45} position={[-6, 10, 7]} castShadow />
      <mesh rotation-x={-Math.PI / 2} material={toon('#8ed066')} receiveShadow>
        <circleGeometry args={[6, 40]} />
      </mesh>
      <Figure look={spiel.anna.look} pose={a} />
      <Figure look={spiel.spieler.look} pose={c} />
    </>
  )
}

export function Studio() {
  return (
    <Canvas flat shadows="percentage" dpr={[1, 2]} camera={{ fov: 30, near: 0.2, far: 100 }} style={{ background: '#cfe9ff' }}>
      <Stage />
    </Canvas>
  )
}
