import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { PALETTE } from '../config'
import { toon } from '../materials/toon'
import { TagBoard } from '../scene/TagBoard'
import { Figure, makePose } from './Figure'
import { fuse, place, type Geo } from './geo'
import { B, BUILD, C, DARKWOOD, K, S, WOOD, glowMaterial, prism, type Kit } from './Quarters'
import { runtime } from './runtime'
import { spiel } from './story'
import { ELDERS, SPOTS, isleRot, isleSpot, walkerAt, type PlaceId } from './vorfreude'
import { ISLETS, heightAt } from './world'

/**
 * Die kleinen Inseln in der Ferne: bei Oma und Opa im Norden, Italien im Süden.
 * Je Insel ein Netz (plus Lichter); Oma und Opa werden nur gezeichnet, wenn die Kamera in der Nähe ist.
 */

/** Omas und Opas Haus: hohe Fassade, Balkone, Lichter in den Fenstern */
function altbau(k: Kit) {
  k.solid.push(B(4.4, 4.9, 3.0, '#f1dfbf', [0, 2.45, 0]), B(4.6, 0.3, 3.2, '#d9c7a4', [0, 0.15, 0]), B(4.6, 0.22, 3.2, '#fffaf0', [0, 4.9, 0]))
  k.solid.push(prism(4.6, 1.1, 3.3, '#5f6b78', [0, 5.0, 0]))
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 3; i++) {
      const x = -1.35 + i * 1.35
      const y = 1.9 + row * 1.7
      k.solid.push(B(0.86, 1.16, 0.08, '#fffaf0', [x, y, 1.5]))
      k.glow.push(B(0.7, 1.0, 0.04, (i + row) % 2 ? '#ffe39a' : '#ffd98a', [x, y, 1.53]))
      k.solid.push(B(0.04, 1.0, 0.05, '#fffaf0', [x, y, 1.56]))
      if (row === 1 || i !== 1) k.solid.push(B(1.0, 0.07, 0.36, '#3a3f47', [x, y - 0.62, 1.68]), B(1.0, 0.4, 0.04, '#3a3f47', [x, y - 0.4, 1.86]), S(0.13, '#ff4f6d', [x - 0.3, y - 0.16, 1.78], 1, 0), S(0.13, '#5fb06a', [x + 0.25, y - 0.18, 1.78], 1, 0))
    }
  k.solid.push(B(0.9, 1.5, 0.1, '#7a4a3a', [0, 0.95, 1.52]), B(1.1, 0.14, 0.2, '#fffaf0', [0, 1.75, 1.55]), S(0.05, '#ffd23f', [0.3, 0.95, 1.6], 1, 0))
  k.solid.push(B(0.5, 0.9, 0.5, '#8a6a5a', [1.5, 6.0, -0.3]))
}

/** Ferienhaus in Italien: ockerfarben, Ziegeldach, blaue Fensterläden */
function mas(k: Kit) {
  k.solid.push(B(4.8, 2.9, 3.2, '#f1cf8e', [0, 1.45, 0]), B(5.0, 0.24, 3.4, '#d9b274', [0, 0.12, 0]))
  k.solid.push(prism(5.2, 1.3, 3.8, '#c9735a', [0, 2.9, 0]))
  for (const x of [-1.5, 1.5]) {
    k.solid.push(B(0.8, 1.0, 0.08, '#fffaf0', [x, 1.75, 1.6]))
    k.glow.push(B(0.64, 0.84, 0.04, '#ffe9b0', [x, 1.75, 1.63]))
    for (const sx of [-1, 1]) k.solid.push(B(0.36, 1.04, 0.06, '#5b8fc7', [x + sx * 0.6, 1.75, 1.63]))
    k.solid.push(B(0.9, 0.16, 0.24, '#c98b4a', [x, 1.12, 1.7]), S(0.14, '#ff4f6d', [x - 0.2, 1.3, 1.72], 1, 0), S(0.14, '#b79cff', [x + 0.2, 1.3, 1.72], 1, 0))
  }
  k.solid.push(B(0.95, 1.7, 0.1, '#5b8fc7', [0, 0.95, 1.6]), S(0.05, '#ffd23f', [0.3, 0.95, 1.68], 1, 0), B(0.5, 1.0, 0.5, '#d9b274', [-1.6, 3.9, -0.4]))
  // Weinranke über der Tür
  for (let i = 0; i < 7; i++) k.solid.push(S(0.17, i % 2 ? '#5fb06a' : '#6fbf5a', [-0.9 + i * 0.3, 2.0 + Math.sin(i * 1.3) * 0.08, 1.66], 1, 0))
}

/** Eiswagen: Kasten mit Markise, zwei Rädern, Eiskugeln und Waffeln obendrauf */
function eiswagen(k: Kit) {
  k.solid.push(B(2.0, 1.0, 1.0, '#fff8e4', [0, 0.85, 0]), B(2.1, 0.08, 1.1, '#5fb8c9', [0, 1.38, 0]))
  for (const x of [-0.7, 0.7]) k.solid.push(C(0.34, 0.34, 0.14, '#2f2c2a', [x, 0.34, 0.55], 12, [Math.PI / 2, 0, 0]), C(0.12, 0.12, 0.16, '#c9ced6', [x, 0.34, 0.55], 8, [Math.PI / 2, 0, 0]))
  // Markise, rot-weiß gestreift
  for (let i = 0; i < 6; i++) k.solid.push(B(0.4, 0.05, 1.3, i % 2 ? '#d9534a' : '#fffaf0', [-1.0 + i * 0.4, 2.25, 0.1], [0.18, 0, 0]))
  for (const x of [-1.0, 1.0]) k.solid.push(C(0.03, 0.03, 0.9, IRON_, [x, 1.8, 0.5], 6))
  // Eisbehälter und drei Riesenwaffeln vorn
  ;['#7a4a3a', '#f27a8a', '#ffe36a', '#8fd16a'].forEach((c, i) => k.solid.push(B(0.36, 0.1, 0.4, c, [-0.66 + i * 0.44, 1.46, -0.1])))
  ;[['#7a4a3a', -0.5], ['#f27a8a', 0], ['#ffe36a', 0.5]].forEach(([c, x]) => {
    k.solid.push(K(0.11, 0.42, '#e0a85e', [x as number, 1.65, 0.62], 8, [Math.PI, 0, 0]))
    k.solid.push(S(0.14, c as string, [x as number, 1.95, 0.62], 1, 0))
  })
  k.solid.push(B(0.7, 0.3, 0.04, '#fffaf0', [0, 1.0, 0.52]), S(0.08, '#f27a8a', [-0.15, 1.0, 0.55], 1, 0), S(0.08, '#ffe36a', [0.12, 1.0, 0.55], 1, 0))
}
const IRON_ = '#6b7079'

/** Zypresse: schmal und dunkelgrün */
const zypresse = (k: Kit, s = 1) => k.solid.push(C(0.1, 0.14, 0.5, DARKWOOD, [0, 0.25, 0], 6), K(0.55 * s, 4.2 * s, '#3f7a52', [0, 0.4 + 2.1 * s, 0], 8), K(0.4 * s, 2.6 * s, '#4a8a5c', [0.05, 0.5 + 1.3 * s, 0.05], 7))

/** Holzschild mit Herz */
function schild(k: Kit) {
  k.solid.push(C(0.06, 0.08, 1.5, DARKWOOD, [0, 0.75, 0], 7), B(1.2, 0.56, 0.08, WOOD, [0, 1.35, 0.02]), B(1.08, 0.44, 0.04, '#fff8e4', [0, 1.35, 0.06]), S(0.08, '#ff4f6d', [0.42, 1.35, 0.09], [1, 1, 0.4], 0))
  for (let i = 0; i < 2; i++) k.solid.push(B(0.6, 0.035, 0.02, '#8a6a4a', [-0.16, 1.43 - i * 0.14, 0.085]))
}

function buildPlace(id: PlaceId) {
  const solid: Geo[] = []
  const glow: Geo[] = []
  const rot = isleRot(id)
  /** ein Stück auf der Insel aufstellen: Ort, Drehung, Größe */
  const put = (build: (k: Kit) => void, lx: number, lz: number, turn = 0, s = 1) => {
    const k: Kit = { solid: [], glow: [] }
    build(k)
    const w = isleSpot(id, lx, lz)
    const at = { p: [w.x, heightAt(w.x, w.z) - 0.05, w.z] as [number, number, number], r: [0, rot + turn, 0] as [number, number, number], s }
    solid.push(...k.solid.map((g) => place(g, at)))
    glow.push(...k.glow.map((g) => place(g, at)))
  }
  const sp = SPOTS[id]
  put(schild, sp.schild.at[0], sp.schild.at[1])
  if (id === 'omaopa') {
    put(altbau, sp.haus.at[0], sp.haus.at[1], -0.25)
    put(BUILD.tannenbaum, sp.baum.at[0], sp.baum.at[1], 0, 0.8)
    put(BUILD.bank, sp.bank.at[0], sp.bank.at[1], Math.PI + 0.4)
    put(BUILD.laterne, 4.9, 2.2)
    put(BUILD.laterne, -4.6, 3.2)
  } else {
    put(mas, sp.haus.at[0], sp.haus.at[1], 0.3)
    put(eiswagen, sp.eis.at[0], sp.eis.at[1], -0.5)
    put(BUILD.lavendelbeet, sp.blumen.at[0], sp.blumen.at[1], 0.3)
    put(BUILD.lavendelbeet, sp.blumen.at[0] - 2.2, sp.blumen.at[1] + 0.7, 0.3)
    put((k) => zypresse(k, 1), -6.0, -1.0)
    put((k) => zypresse(k, 0.85), 0.6, -4.6)
    put((k) => zypresse(k, 1.1), 5.6, -2.9)
  }
  return { solid: fuse(solid), glow: glow.length ? fuse(glow) : null }
}

const SEE = 64

/** Oma oder Opa: stehen vor dem Haus, drehen sich zu ihm, winken nach dem Hallo */
function Elder({ index }: { index: number }) {
  const e = ELDERS[index]
  const pose = useMemo(makePose, [])
  const home = useMemo(() => isleSpot(e.place, e.at[0], e.at[1]), [e])
  const st = useRef({ yaw: isleRot(e.place) + (index ? -0.3 : 0.3) })
  useFrame(({ camera, clock }) => {
    const c = ISLETS[e.place]
    const slot = (walkerAt[e.id] ??= { x: home.x, z: home.z, shown: false, waveUntil: 0 })
    const near = Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < SEE
    slot.shown = near
    pose.visible = near
    if (!near) return
    const p = runtime.player
    const playerDist = Math.hypot(p.x - home.x, p.z - home.z)
    const waving = clock.elapsedTime < slot.waveUntil
    const want = playerDist < 7 ? Math.atan2(p.x - home.x, p.z - home.z) : isleRot(e.place) + (index ? -0.3 : 0.3)
    let d = want - st.current.yaw
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    st.current.yaw += d * 0.08
    slot.x = home.x
    slot.z = home.z
    pose.x = home.x
    pose.y = heightAt(home.x, home.z)
    pose.z = home.z
    pose.yaw = st.current.yaw
    pose.speed = 0
    pose.wave = waving
    pose.emote = waving ? 'hallo' : null
    pose.lookAt = playerDist < 8 ? p : null
  })
  return <Figure look={e.look} pose={pose} lite />
}

export function Vorfreude() {
  const geo = useMemo(() => ({ omaopa: buildPlace('omaopa'), italien: buildPlace('italien') }), [])
  const solid = useMemo(() => toon('#ffffff', { vertexColors: true, season: 'snow' }), [])
  return (
    <>
      {(['omaopa', 'italien'] as PlaceId[]).map((id) => {
        const sign = isleSpot(id, SPOTS[id].schild.at[0], SPOTS[id].schild.at[1])
        return (
          <group key={id}>
            <mesh geometry={geo[id].solid} material={solid} castShadow />
            {geo[id].glow && <mesh geometry={geo[id].glow!} material={glowMaterial()} />}
            <group position={[sign.x, heightAt(sign.x, sign.z), sign.z]}>
              <TagBoard text={spiel.vorfreude.orte.find((o) => o.id === id)?.name ?? id} y={2.5} color={PALETTE.holz} far={60} />
            </group>
          </group>
        )
      })}
      {ELDERS.map((e, i) => (
        <Elder key={e.id} index={i} />
      ))}
    </>
  )
}
