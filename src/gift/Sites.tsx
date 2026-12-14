import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { TagBoard } from '../scene/TagBoard'
import { fuse, place, tint } from './geo'
import { Hut } from './Hut'
import { Quarter } from './Quarters'
import { runtime } from './runtime'
import { heartGeometry } from './shapes'
import { currentChapter, useGift } from './store'
import { heightAt, memorySpots, sites, type Site } from './world'

const easeOutBack = (k: number) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2)

/** Noch nicht geweckt: blasser Umriss und ein Schild mit Fragezeichen */
function Sleeping({ target }: { target: boolean }) {
  const ghost = useRef<THREE.Group>(null)
  const marker = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ghost.current) ghost.current.scale.setScalar(1 + Math.sin(t * 1.4) * 0.015)
    if (marker.current) {
      marker.current.position.y = 5.3 + Math.abs(Math.sin(t * 2.6)) * 0.5
      marker.current.rotation.y = t * 1.6
    }
  })
  // in Filmszenen stünde das Nebelhaus nur im Bild
  const film = useGift((s) => s.film)
  const mist = toon('#ffffff', { transparent: true, opacity: 0.38 })
  return (
    <group>
      <group ref={ghost} visible={!film}>
        <RoundedBox args={[4, 2.4, 3.4]} radius={0.3} smoothness={2} position-y={1.3} material={mist} />
        <mesh material={mist} position-y={3.35} rotation-y={Math.PI / 4}>
          <coneGeometry args={[3.35, 1.9, 4]} />
        </mesh>
      </group>
      {/* Schild */}
      <group position={[0.2, 0, 2.6]}>
        <mesh material={toon('#a8713f')} position-y={0.6}>
          <cylinderGeometry args={[0.07, 0.08, 1.2, 6]} />
        </mesh>
        <TagBoard text="?" y={1.45} color={PALETTE.holz} far={72} />
      </group>
      {target && (
        <group ref={marker} position-y={5.3}>
          <mesh geometry={heartGeometry()} material={flat(PALETTE.gold)} scale={1.1} />
        </group>
      )}
    </group>
  )
}

function SiteView({ site }: { site: Site }) {
  const open = useGift((s) => s.done.includes(site.id))
  const target = useGift((s) => s.stage === 'weg' && currentChapter(s)?.id === site.id)
  const grow = useRef<THREE.Group>(null)
  const sign = site.q.pieces.find((p) => p.kind === 'schild')
  useFrame(() => {
    const u = useGift.getState().unlock
    if (grow.current) {
      let k = 1
      if (u?.id === site.id) {
        const age = (performance.now() - u.at - 350) / 950
        k = age <= 0 ? 0.001 : age >= 1 ? 1 : Math.max(0.001, easeOutBack(age))
      }
      grow.current.scale.set(k, k * (1 + (1 - Math.min(1, k)) * 0.3), k)
    }
  })
  return (
    <group position={[site.x, 0, site.z]} rotation-y={site.rot}>
      {open ? (
        <group ref={grow}>
          <Hut kind={site.q.hut} wall={site.q.wall} roof={site.q.roof} accent={site.q.accent} />
          <Quarter site={site} />
          {sign && (
            <group position={[sign.x, 0, sign.z]}>
              <TagBoard text={site.chapter.ort} y={1.75} color={PALETTE.koralle} far={72} />
            </group>
          )}
        </group>
      ) : (
        <Sleeping target={target} />
      )}
    </group>
  )
}

const dummy = new THREE.Object3D()
const col = new THREE.Color()
const GOLD = new THREE.Color('#ffd23f')
const WHITE = new THREE.Color('#ffffff')

/** Erinnerungen im Viertel: goldene Fotos, die sich drehen, bis er sie gefunden hat */
function Memories() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(() => memorySpots.filter((m) => !m.inside), [])
  const geo = useMemo(
    () =>
      fuse([
        tint(place(new THREE.BoxGeometry(0.62, 0.74, 0.05), {}), '#ffffff'),
        tint(place(new THREE.BoxGeometry(0.5, 0.5, 0.07), { p: [0, 0.07, 0] }), '#ffe9c4'),
        tint(place(heartGeometry().clone(), { p: [0, 0.07, 0], s: [0.3, 0.3, 0.14] }), '#ff4f6d'),
      ]),
    [],
  )
  const st = useRef({ k: spots.map(() => 0), next: 0 })
  useFrame(({ clock }, dt) => {
    const m = ref.current
    if (!m) return
    const t = clock.elapsedTime
    const game = useGift.getState()
    const sparkle = t > st.current.next
    if (sparkle) st.current.next = t + 0.7
    spots.forEach((sp, i) => {
      // in der Filmszene steht das Foto den Gesichtern nicht im Weg
      const inShot = !!runtime.film && Math.hypot(sp.x - runtime.player.x, sp.z - runtime.player.z) < 3
      const awake = game.done.includes(sp.site.id) && game.unlock?.id !== sp.site.id && !inShot
      const found = game.hearts.includes(sp.key)
      const k = (st.current.k[i] = THREE.MathUtils.damp(st.current.k[i], awake ? 1 : 0, inShot ? 14 : 6, dt))
      const y = heightAt(sp.x, sp.z)
      if (found) {
        dummy.position.set(sp.x, y + 1.05, sp.z)
        dummy.rotation.set(-0.12, t * 0.5 + i, 0)
        dummy.scale.setScalar(0.7 * k)
        m.setColorAt(i, WHITE)
      } else {
        dummy.position.set(sp.x, y + 1.45 + Math.sin(t * 2.2 + i) * 0.16, sp.z)
        dummy.rotation.set(0, t * 1.6 + i, Math.sin(t * 2 + i) * 0.1)
        dummy.scale.setScalar((1.05 + Math.sin(t * 4 + i) * 0.06) * k)
        m.setColorAt(i, col.copy(GOLD).lerp(WHITE, 0.25 + 0.25 * Math.sin(t * 5 + i)))
        if (sparkle && awake && Math.hypot(sp.x - runtime.player.x, sp.z - runtime.player.z) < 30) runtime.fx.push({ kind: 'funkeln', x: sp.x, y: y + 1.2, z: sp.z, n: 2 })
      }
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  if (!spots.length) return null
  return <instancedMesh ref={ref} args={[geo, toon('#ffffff', { vertexColors: true, emissive: '#ffb84d', emissiveIntensity: 0.3 }), spots.length]} frustumCulled={false} castShadow />
}

export function Sites() {
  return (
    <>
      {sites.map((s) => (
        <SiteView key={s.id} site={s} />
      ))}
      <Memories />
    </>
  )
}
