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
import { SPOTS, WALKERS, isleRot, isleSpot, walkerAt, type PlaceId } from './vorfreude'
import { ISLETS, heightAt } from './world'

/**
 * Die Vorfreude-Orte: zwei kleine Inseln in der Ferne.
 * Je Insel ein Netz (plus Lichter); die Leute werden nur gezeichnet, wenn die Kamera in der Nähe ist.
 */

/** Altbau in Berlin: hohe Fassade, Balkone, Lichter in den Fenstern */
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

/** Haus der Eltern bei Avignon: ockerfarben, Ziegeldach, blaue Fensterläden */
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

/** Tiny House im Bau: Anhänger, Ständerwerk, zwei halb verkleidete Wände, Leiter, Bretterstapel */
function tinyHouse(k: Kit) {
  const FRAME = '#e0b77a'
  const CLAD = '#c98b4a'
  k.solid.push(B(3.4, 0.2, 1.8, '#5a5f68', [0, 0.62, 0]), B(1.1, 0.1, 0.12, '#5a5f68', [2.2, 0.55, 0]), C(0.07, 0.07, 0.5, '#5a5f68', [2.7, 0.3, 0], 6))
  for (const x of [-0.9, 0.9]) for (const z of [-0.95, 0.95]) k.solid.push(C(0.34, 0.34, 0.2, '#2f2c2a', [x, 0.34, z], 12, [Math.PI / 2, 0, 0]), C(0.14, 0.14, 0.22, '#c9ced6', [x, 0.34, z], 8, [Math.PI / 2, 0, 0]))
  k.solid.push(B(3.3, 0.08, 1.7, FRAME, [0, 0.76, 0]))
  // Ständer und Rähm
  for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) for (const z of [-0.8, 0.8]) k.solid.push(B(0.09, z < 0 ? 2.3 : 1.9, 0.09, FRAME, [x, 0.8 + (z < 0 ? 1.15 : 0.95), z]))
  k.solid.push(B(3.3, 0.09, 0.09, FRAME, [0, 3.12, -0.8]), B(3.3, 0.09, 0.09, FRAME, [0, 2.72, 0.8]))
  for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) k.solid.push(B(0.08, 0.08, 1.75, FRAME, [x, 2.96, 0], [0.245, 0, 0]))
  // Rückwand fertig verkleidet, linke Wand halb
  for (let i = 0; i < 7; i++) k.solid.push(B(3.3, 0.3, 0.05, i % 2 ? CLAD : '#d39a58', [0, 0.97 + i * 0.31, -0.86]))
  for (let i = 0; i < 4; i++) k.solid.push(B(0.05, 0.3, 1.6, i % 2 ? CLAD : '#d39a58', [-1.66, 0.97 + i * 0.31, 0]))
  // Fensterrahmen in der Vorderseite, Leiter, Bretterstapel, Werkzeugkiste, Herz am Balken
  k.solid.push(B(0.9, 0.07, 0.1, '#fffaf0', [0.4, 1.3, 0.8]), B(0.9, 0.07, 0.1, '#fffaf0', [0.4, 2.2, 0.8]))
  for (const sx of [-1, 1]) k.solid.push(B(0.05, 2.9, 0.05, DARKWOOD, [-1.0 + sx * 0.22, 1.42, 1.45], [-0.32, 0, 0]))
  for (let i = 0; i < 6; i++) k.solid.push(B(0.44, 0.04, 0.05, DARKWOOD, [-1.0, 0.4 + i * 0.42, 1.8 - i * 0.14]))
  for (let i = 0; i < 4; i++) k.solid.push(B(2.0, 0.07, 0.24, i % 2 ? FRAME : WOOD, [0.6, 0.06 + i * 0.075, 2.0 + (i % 2) * 0.04], [0, 0.08 * (i % 3), 0]))
  k.solid.push(B(0.5, 0.26, 0.26, '#d9453f', [2.1, 0.13, 1.7], [0, 0.4, 0]), B(0.3, 0.04, 0.05, '#2f2c2a', [2.1, 0.3, 1.7], [0, 0.4, 0]), S(0.1, '#ff4f6d', [1.6, 2.2, 0.86], [1, 1, 0.4], 0))
}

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
  if (id === 'berlin') {
    put(BUILD.fernsehturm, sp.turm.at[0], sp.turm.at[1], 0, 0.8)
    put(altbau, sp.haus.at[0], sp.haus.at[1], -0.25)
    put(BUILD.tannenbaum, sp.baum.at[0], sp.baum.at[1], 0, 0.72)
    put(BUILD.laterne, 4.9, 2.2)
    put(BUILD.laterne, -4.6, 2.8)
  } else {
    put(mas, sp.haus.at[0], sp.haus.at[1], 0.3)
    put(tinyHouse, sp.tiny.at[0], sp.tiny.at[1], -0.45)
    put(BUILD.lavendelbeet, sp.lavendel.at[0], sp.lavendel.at[1], 0.3)
    put(BUILD.lavendelbeet, sp.lavendel.at[0] - 2.2, sp.lavendel.at[1] + 0.7, 0.3)
    put((k) => zypresse(k, 1), -6.0, -1.0)
    put((k) => zypresse(k, 0.85), 0.6, -4.6)
    put((k) => zypresse(k, 1.1), 5.6, -2.9)
  }
  return { solid: fuse(solid), glow: glow.length ? fuse(glow) : null }
}

const SEE = 64

function Walker({ index }: { index: number }) {
  const w = WALKERS[index]
  const pose = useMemo(makePose, [])
  const st = useRef({ init: false, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, pause: 1 + index * 1.3, n: index * 5 })
  useFrame(({ camera, clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    const c = ISLETS[w.place]
    const slot = (walkerAt[w.id] ??= { x: 0, z: 0, shown: false, waveUntil: 0 })
    const near = Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < SEE
    slot.shown = near
    pose.visible = near
    if (!near) return
    // nächstes Ziel: ein Platz vor den Häusern (immer dieselbe Runde, je Figur versetzt)
    const next = () => {
      s.n++
      const a = s.n * 2.399 + index
      const r = 1.6 + ((s.n * 37) % 10) * 0.28
      const to = isleSpot(w.place, Math.cos(a) * r * 1.25 + 0.6, 2.7 + Math.sin(a) * r * 0.6)
      s.tx = to.x
      s.tz = to.z
    }
    if (!s.init) {
      s.init = true
      next()
      s.x = s.tx
      s.z = s.tz
      next()
    }
    const p = runtime.player
    const playerDist = Math.hypot(p.x - s.x, p.z - s.z)
    const waving = clock.elapsedTime < slot.waveUntil
    let speed = 0
    if (waving || playerDist < 2.6) {
      s.yaw = Math.atan2(p.x - s.x, p.z - s.z)
    } else if (s.pause > 0) s.pause -= dt
    else {
      const dx = s.tx - s.x
      const dz = s.tz - s.z
      const d = Math.hypot(dx, dz)
      if (d < 0.25) {
        s.pause = 2 + ((s.n * 13) % 7) * 0.6
        next()
      } else {
        speed = 1.15
        s.x += (dx / d) * speed * dt
        s.z += (dz / d) * speed * dt
        s.yaw = Math.atan2(dx, dz)
      }
    }
    slot.x = s.x
    slot.z = s.z
    pose.x = s.x
    pose.y = heightAt(s.x, s.z)
    pose.z = s.z
    pose.yaw = s.yaw
    pose.speed = speed
    pose.wave = waving
    pose.emote = waving ? 'hallo' : null
    pose.lookAt = playerDist < 8 ? p : null
  })
  return <Figure look={w.look} pose={pose} lite />
}

export function Vorfreude() {
  const geo = useMemo(() => ({ berlin: buildPlace('berlin'), frankreich: buildPlace('frankreich') }), [])
  const solid = useMemo(() => toon('#ffffff', { vertexColors: true, season: 'snow' }), [])
  return (
    <>
      {(['berlin', 'frankreich'] as PlaceId[]).map((id) => {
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
      {WALKERS.map((w, i) => (
        <Walker key={w.id} index={i} />
      ))}
    </>
  )
}
