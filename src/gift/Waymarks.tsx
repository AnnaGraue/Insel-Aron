import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { toon } from '../materials/toon'
import { TagBoard } from '../scene/TagBoard'
import { fuse, place, tint, type Geo } from './geo'
import { buildBridge } from './Landmarks'
import { B, C, K, WOOD } from './Quarters'
import { runtime } from './runtime'
import { heartGeometry } from './shapes'
import { currentChapter, useGift } from './store'
import { BRIDGE, OAK, STONE_RING, heightAt, signposts } from './world'

const BARK = '#7a5a3c'
const STONE = '#b9b2a6'

/** dreht und verschiebt fertige Teile an ihren Platz in der Welt */
const at = (parts: Geo[], x: number, z: number, rot: number, dy = 0): Geo => place(fuse(parts), { p: [x, heightAt(x, z) + dy, z], r: [0, rot, 0] })

/** Wegweiser: Pfosten mit einem Pfeilbrett, das zum Ort zeigt (vor Ort zeigt −z nach außen) */
function signpost(): Geo[] {
  return [
    C(0.07, 0.1, 2.1, BARK, [0, 1.05, 0], 7),
    C(0.17, 0.2, 0.1, '#6b5434', [0, 0.05, 0], 7),
    B(0.36, 0.07, 1.0, '#fff8e4', [0, 1.72, -0.42]),
    K(0.3, 0.36, PALETTE.koralle, [0, 1.72, -1.08], 4, [-Math.PI / 2, Math.PI / 4, 0]),
  ]
}

/** An der großen Eiche (der Baum selbst steht bei den anderen Bäumen): ein Ast mit Schaukel und ein Herz in der Rinde */
function oakExtras(): Geo[] {
  return [
    C(0.15, 0.24, 2.6, BARK, [0, 3.05, 1.25], 6, [Math.PI / 2 - 0.12, 0, 0]),
    B(0.035, 2.3, 0.035, '#e9dcc0', [-0.36, 1.8, 2.05]),
    B(0.035, 2.3, 0.035, '#e9dcc0', [0.36, 1.8, 2.05]),
    B(0.92, 0.07, 0.3, WOOD, [0, 0.66, 2.05]),
    tint(place(heartGeometry().clone(), { p: [0, 1.5, 0.44], s: [0.2, 0.2, 0.1] }), PALETTE.koralle),
  ]
}

/** Steinkreis: sieben stehende Steine und in der Mitte eine flache Platte mit Herz */
function stoneRing(): Geo[] {
  const out: Geo[] = []
  STONE_RING.stones.forEach((st, i) => {
    const g = tint(place(new THREE.IcosahedronGeometry(0.55, 1), { p: [0, 0.78 * st.s, 0], r: [0.06 * (i % 3), 0, 0.05 * ((i % 4) - 1.5)], s: [0.85 * st.s, 1.75 * st.s, 0.6 * st.s] }), i % 2 ? STONE : '#a9a297')
    out.push(place(g, { p: [st.x, heightAt(st.x, st.z) - 0.06, st.z], r: [0, st.rot, 0] }))
  })
  const y = heightAt(STONE_RING.x, STONE_RING.z)
  out.push(C(0.95, 1.05, 0.2, '#c9c2b6', [STONE_RING.x, y + 0.08, STONE_RING.z], 9))
  out.push(tint(place(heartGeometry().clone(), { p: [STONE_RING.x, y + 0.2, STONE_RING.z], r: [-Math.PI / 2, 0, 0], s: [0.42, 0.42, 0.12] }), PALETTE.koralle))
  return out
}

/**
 * Merkpunkte, an denen er sich orientieren kann: Wegweiser an jeder Abzweigung,
 * die Schaukel an der großen Eiche und der Steinkreis. Zusammen mit der Brücke ist das ein einziges Netz.
 */
export function Waymarks() {
  // Brücke, Wegweiser, Schaukel und Steinkreis: zusammen ein einziges Netz
  const geo = useMemo(
    () =>
      fuse([
        place(buildBridge(), { p: [BRIDGE.x, 0, BRIDGE.z], r: [0, BRIDGE.rot, 0] }),
        ...signposts.map((sp) => at(signpost(), sp.x, sp.z, sp.rot, -0.03)),
        at(oakExtras(), OAK.x, OAK.z, OAK.rot, -0.05),
        ...stoneRing(),
      ]),
    [],
  )
  const done = useGift((s) => s.done)
  const goal = useGift((s) => (s.stage === 'weg' || s.stage === 'suche' ? (currentChapter(s)?.id ?? '') : ''))
  // Namen nur an den Wegweisern in der Nähe zeigen
  const [near, setNear] = useState('')
  const tick = useRef(0)
  useFrame(() => {
    if (tick.current++ % 20) return
    const p = runtime.player
    const key = signposts
      .map((sp, i) => (Math.hypot(sp.x - p.x, sp.z - p.z) < 34 ? i : -1))
      .filter((i) => i >= 0)
      .join(',')
    if (key !== near) setNear(key)
  })
  const show = near ? near.split(',').map(Number) : []
  const solid = toon('#ffffff', { vertexColors: true, season: 'snow' })
  return (
    <>
      <mesh geometry={geo} material={solid} castShadow receiveShadow />
      {show.map((i) => {
        const sp = signposts[i]
        if (!done.includes(sp.site.id) && goal !== sp.site.id) return null
        return (
          <group key={sp.site.id} position={[sp.x, heightAt(sp.x, sp.z), sp.z]}>
            <TagBoard text={sp.site.chapter.ort} y={2.6} color={PALETTE.holz} />
          </group>
        )
      })}
    </>
  )
}
