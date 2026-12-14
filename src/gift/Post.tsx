import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { buildChest } from './Landmarks'
import { CHEST_SPOTS, MAILBOX, syncPost } from './post'
import { runtime } from './runtime'
import { heartGeometry } from './shapes'
import { useGift } from './store'
import { toon } from '../materials/toon'
import { heightAt } from './world'

/**
 * Annas Post: Liegt ein Brief im Kasten, schwebt ein Herz darüber.
 * Und ab und zu steht irgendwo auf der Wiese eine kleine Truhe, die funkelt.
 */
export function Post() {
  const waiting = useGift((s) => s.mail.wait >= 0 && s.stage !== 'intro')
  const spot = useGift((s) => s.chest.spot)
  const heart = useRef<THREE.Mesh>(null)
  const st = useRef({ sync: 2, glint: 0 })
  const chest = useMemo(() => buildChest(), [])
  const solid = toon('#ffffff', { vertexColors: true, season: 'snow' })
  const red = toon('#ff4f6d')
  const at = CHEST_SPOTS[spot]
  const y0 = heightAt(MAILBOX.x, MAILBOX.z)

  useFrame(({ clock }, dt) => {
    const s = st.current
    s.sync -= dt
    if (s.sync <= 0) {
      s.sync = 4
      syncPost()
    }
    const h = heart.current
    if (h) {
      const t = clock.elapsedTime
      h.position.y = y0 + 2.25 + Math.sin(t * 2.4) * 0.09
      h.rotation.y = t * 1.4
    }
    // die Truhe funkelt, damit er sie von Weitem entdeckt
    if (at) {
      s.glint -= dt
      if (s.glint <= 0 && Math.hypot(at.x - runtime.player.x, at.z - runtime.player.z) < 34) {
        s.glint = 1.5
        runtime.fx.push({ kind: 'funkeln', x: at.x, y: heightAt(at.x, at.z) + 1.1, z: at.z, n: 3 })
      }
    }
  })

  return (
    <>
      {waiting && <mesh ref={heart} geometry={heartGeometry()} material={red} position={[MAILBOX.x, y0 + 2.25, MAILBOX.z]} scale={0.42} />}
      {at && (
        <group position={[at.x, heightAt(at.x, at.z) - 0.02, at.z]} rotation-y={Math.atan2(-at.x, -at.z) + Math.PI} scale={0.85}>
          <mesh geometry={chest.body} material={solid} castShadow />
          <mesh geometry={chest.lid} material={solid} position={[0, 0.5, -0.33]} castShadow />
        </group>
      )}
    </>
  )
}
