import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { IslandPlans } from './Kasse'
import { Vorfreude } from './Vorfreude'
import { Waymarks } from './Waymarks'
import { useEffect } from 'react'
import { Harbor } from '../scene/Harbor'
import { PALETTE } from '../config'
import { SKY } from '../scene/Sky'
import { StaticMerge } from '../scene/StaticMerge'
import { interact, interactables } from './actions'
import { Anna } from './Anna'
import { Garden } from './Garden'
import { Residents } from './Residents'
import { AtmosphereDriver, SkyDome, WeatherParticles } from './Atmosphere'
import { CameraRig } from './CameraRig'
import { Clouds } from './Clouds'
import { CAM, G } from './config'
import { Controls } from './Controls'
import { Fishing } from './Fishing'
import { Landmarks, Sea } from './Landmarks'
import { Life } from './Life'
import { Ground } from './Ground'
import { Rooms } from './Rooms'
import { Family } from './Family'
import { Hut } from './Hut'
import { Lights } from './Lights'
import { musicState } from './music'
import { Nature } from './Nature'
import { Player } from './Player'
import { runtime } from './runtime'
import { Sites } from './Sites'
import { useGift } from './store'
import { Animals } from './Animals'
import { SkyEvents } from './Sky'
import { Post } from './Post'
import { EdgeArrow, HeartTrail, HiddenHearts } from './Trail'
import { Boats, Buoys, ExtraBenches, HouseLights, Parts, Trash, Vehicles } from './Extras'
import * as world from './world'

const debug = typeof location !== 'undefined' && location.search.includes('debug')
if (debug) (window as unknown as Record<string, unknown>).__gift = { runtime, useGift, world, interact, interactables, musicState }

/** Mit ?debug: fps, Draw Calls, Dreiecke */
function DebugStats() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    ;(window as unknown as { __gift: Record<string, unknown> }).__gift.scene = scene
    ;(window as unknown as { __gift: Record<string, unknown> }).__gift.camera = camera
    ;(window as unknown as { __gift: Record<string, unknown> }).__gift.gl = gl
    const d = document.createElement('div')
    d.id = 'debug-stats'
    d.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;font:12px/1.3 monospace;background:rgba(0,0,0,.55);color:#fff;padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre'
    document.body.appendChild(d)
    return () => d.remove()
  }, [])
  useFrame(() => {
    const el = document.getElementById('debug-stats')
    const i = gl.info.render
    if (el) el.textContent = `${i.calls} calls\n${(i.triangles / 1000).toFixed(1)}k tris`
  })
  return null
}

export function Scene() {
  const island = useGift((s) => s.scene === 'island')
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: CAM.fov, near: 0.3, far: 900, position: [0, 6, G.radius + 20] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'none' }}
    >
      <fog attach="fog" args={[SKY.fog, 75, 160]} />
      <AtmosphereDriver />
      <Lights />
      <group visible={island}>
        <SkyDome />
        <Sea />
        <Clouds />
        <Ground />
        <StaticMerge>
          <Harbor radius={G.radius} length={G.dockLen} rowboat={false} />
        </StaticMerge>
        <Hut kind="home" wall="#fbeed3" roof={PALETTE.dach} accent="#6fa8c9" />
        <Landmarks />
        <Waymarks />
        <Vorfreude />
        <Nature />
        <Life />
        <Fishing />
        <Sites />
        <Garden />
        <IslandPlans />
        <Post />
        <Animals />
        <Vehicles />
        <Boats />
        <Buoys />
        <Parts />
        <HouseLights />
        <Trash />
        <ExtraBenches />
        <SkyEvents />
        <HeartTrail />
        <HiddenHearts />
        <WeatherParticles />
      </group>
      <Anna />
      <Residents />
      <Rooms />
      <Family />
      <Player />
      <CameraRig />
      <Controls />
      <EdgeArrow />
      {debug && <DebugStats />}
    </Canvas>
  )
}
