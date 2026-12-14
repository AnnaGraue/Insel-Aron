import { useMemo } from 'react'
import * as THREE from 'three'
import { Water } from '../scene/Water'
import { toon } from '../materials/toon'
import { atmo } from './atmosphere'
import { G } from './config'
import { fuse, type Geo } from './geo'
import { B, C, DARKWOOD, K, S, WARM, WOOD, glowMaterial } from './Quarters'
import { useGift } from './store'
import { BRIDGE, ISLETS, TREASURE, bridgeY, heightAt, worldField } from './world'

/**
 * Was zur Landschaft gehört und kein Viertel ist: die Holzbrücke über den Fluss,
 * der Leuchtturm auf der kleinen Insel im Osten, die Bank auf der Herzinsel,
 * die Schatztruhe neben dem Leuchtturm und das X am Strand, unter dem ihr Schlüssel liegt.
 */
export function buildBridge() {
  const parts: Geo[] = []
  const n = 17
  for (let i = 0; i < n; i++) {
    const x = -BRIDGE.half + ((i + 0.5) / n) * BRIDGE.half * 2
    const slope = Math.atan2(bridgeY(x + 0.2) - bridgeY(x - 0.2), 0.4)
    parts.push(B(0.5, 0.09, 3.3, i % 2 ? WOOD : '#c4935e', [x, bridgeY(x) - 0.045, 0], [0, 0, slope]))
  }
  for (const side of [-1, 1]) {
    const z = side * 1.62
    const xs = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6]
    xs.forEach((x, i) => {
      parts.push(C(0.075, 0.085, 1.05, DARKWOOD, [x, bridgeY(x) + 0.5, z], 6))
      parts.push(S(0.11, DARKWOOD, [x, bridgeY(x) + 1.05, z], 1, 0))
      if (!i) return
      const x0 = xs[i - 1]
      const dy = bridgeY(x) - bridgeY(x0)
      const len = Math.hypot(x - x0, dy)
      for (const h of [0.5, 0.92]) parts.push(B(len, 0.07, 0.07, WOOD, [(x + x0) / 2, (bridgeY(x) + bridgeY(x0)) / 2 + h, z], [0, 0, Math.atan2(dy, x - x0)]))
    })
    // Pfähle im Wasser
    for (const x of [-2.3, 2.3]) parts.push(C(0.14, 0.16, 2.2, DARKWOOD, [x, bridgeY(x) - 1.15, side * 1.35], 7))
  }
  return fuse(parts)
}

function buildLighthouse() {
  const solid: Geo[] = []
  const glow: Geo[] = []
  solid.push(C(1.45, 1.7, 0.9, '#cfc8ba', [0, 0.35, 0], 12))
  const bands = ['#fff8e4', '#e8564a', '#fff8e4', '#e8564a', '#fff8e4']
  bands.forEach((color, i) => {
    const r0 = 1.25 - i * 0.1
    solid.push(C(r0 - 0.1, r0, 1.2, color, [0, 1.4 + i * 1.2, 0], 12))
  })
  solid.push(B(0.6, 1.0, 0.12, DARKWOOD, [0, 1.3, 1.22]))
  solid.push(C(1.1, 1.0, 0.16, '#4a4f58', [0, 6.88, 0], 12))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    solid.push(C(0.03, 0.03, 0.5, '#4a4f58', [Math.cos(a) * 1.02, 7.2, Math.sin(a) * 1.02], 4))
  }
  glow.push(C(0.55, 0.55, 0.85, WARM, [0, 7.4, 0], 10))
  solid.push(K(0.82, 0.8, '#e8564a', [0, 8.22, 0], 12))
  solid.push(S(0.12, '#ffd23f', [0, 8.7, 0], 1, 0))
  return { solid: fuse(solid), glow: fuse(glow) }
}

function buildBench() {
  return fuse([
    B(1.5, 0.1, 0.5, WOOD, [0, 0.46, 0]),
    B(1.5, 0.5, 0.08, WOOD, [0, 0.82, -0.24], [-0.15, 0, 0]),
    B(0.1, 0.46, 0.46, DARKWOOD, [-0.62, 0.23, 0]),
    B(0.1, 0.46, 0.46, DARKWOOD, [0.62, 0.23, 0]),
    // Wimpel mit Herzfarbe
    C(0.04, 0.05, 2.4, DARKWOOD, [1.5, 1.2, -0.3], 6),
    B(0.62, 0.36, 0.03, '#ff4f6d', [1.83, 2.15, -0.3]),
  ])
}

const GOLD = '#ffd23f'

export function buildChest() {
  const body: Geo[] = [B(1.0, 0.5, 0.66, '#a8713f', [0, 0.25, 0]), B(1.04, 0.09, 0.7, GOLD, [0, 0.47, 0])]
  for (const x of [-0.32, 0.32]) body.push(B(0.1, 0.52, 0.7, GOLD, [x, 0.25, 0]))
  // der Schatz: Münzen und ein Herz, zu sehen, sobald der Deckel offen ist
  for (let i = 0; i < 7; i++) body.push(C(0.09, 0.09, 0.03, GOLD, [-0.3 + (i % 4) * 0.2, 0.53 + (i % 3) * 0.02, -0.12 + Math.floor(i / 4) * 0.2], 8))
  body.push(S(0.13, '#ff4f6d', [0.08, 0.6, 0.02], 1, 0))
  // Deckel: Drehpunkt hinten oben
  const lid: Geo[] = [B(1.0, 0.16, 0.66, '#c98b4a', [0, 0.08, 0.33]), B(0.9, 0.1, 0.5, '#c98b4a', [0, 0.2, 0.33]), B(1.04, 0.07, 0.7, GOLD, [0, 0.03, 0.33])]
  for (const x of [-0.32, 0.32]) lid.push(B(0.1, 0.27, 0.7, GOLD, [x, 0.125, 0.33]))
  lid.push(B(0.2, 0.22, 0.06, GOLD, [0, 0.02, 0.68]))
  return { body: fuse(body), lid: fuse(lid) }
}

/** das X im Sand */
function buildMark() {
  return fuse([B(1.15, 0.05, 0.2, '#e8564a', [0, 0, 0], [0, Math.PI / 4, 0]), B(1.15, 0.05, 0.2, '#e8564a', [0, 0.01, 0], [0, -Math.PI / 4, 0])])
}

export function Landmarks() {
  const geo = useMemo(() => ({ tower: buildLighthouse(), bench: buildBench(), chest: buildChest(), mark: buildMark() }), [])
  const open = useGift((s) => s.notes.includes('schatz'))
  const dug = useGift((s) => s.notes.includes('schluessel'))
  const ch = TREASURE.chest
  const mk = TREASURE.mark
  const solid = toon('#ffffff', { vertexColors: true, season: 'snow' })
  const t = ISLETS.turm
  const h = ISLETS.herz
  return (
    <>
      <group position={[t.x, heightAt(t.x, t.z) - 0.1, t.z]} rotation-y={Math.atan2(-t.x, -t.z)}>
        <mesh geometry={geo.tower.solid} material={solid} castShadow />
        <mesh geometry={geo.tower.glow} material={glowMaterial()} />
      </group>
      <group position={[ch.x, heightAt(ch.x, ch.z) - 0.02, ch.z]} rotation-y={Math.atan2(-ch.x, -ch.z)}>
        <mesh geometry={geo.chest.body} material={solid} castShadow />
        <mesh geometry={geo.chest.lid} material={solid} position={[0, 0.5, -0.33]} rotation-x={open ? -1.25 : 0} castShadow />
      </group>
      {!dug && <mesh geometry={geo.mark} material={solid} position={[mk.x, heightAt(mk.x, mk.z) + 0.04, mk.z]} rotation-y={0.3} />}
      <mesh geometry={geo.bench} material={solid} position={[h.x + 1.4, heightAt(h.x + 1.4, h.z + 1.6) - 0.03, h.z + 1.6]} rotation-y={Math.atan2(-h.x, -h.z)} castShadow />
    </>
  )
}

/** Das Meer kennt die Küstenlinie: Schaum und helles Wasser folgen Buchten, Halbinseln und dem Fluss */
export function Sea() {
  const field = useMemo(() => {
    const f = worldField()
    const data = new Uint16Array(f.n * f.n)
    for (let i = 0; i < data.length; i++) {
      // im Fluss und im Teich: ruhiges, flaches Wasser ohne Schaumkante
      const v = Math.max(f.land[i], Math.min(3.4, -f.inland[i]))
      data[i] = THREE.DataUtils.toHalfFloat(Math.min(30, Math.max(-10, v)))
    }
    const tex = new THREE.DataTexture(data, f.n, f.n, THREE.RedFormat, THREE.HalfFloatType)
    tex.minFilter = tex.magFilter = THREE.LinearFilter
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping
    tex.needsUpdate = true
    return { tex, half: f.half, hull: 82 }
  }, [])
  return <Water shore={G.radius} inner={0.5} ripples field={field} tint={atmo.water} fog={atmo.fog} />
}
