import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Figure, makePose, type Act } from './Figure'
import { HOME } from './config'
import { runtime } from './runtime'
import { personById } from './story'
import { useGift } from './store'

/**
 * Die Familie im Haus: Mama sitzt im Wohnzimmer auf der Couch, Papa steht in der Garage an der Werkbank.
 * Beide stehen in `runtime.npcs`, damit man sie ansprechen kann (siehe talkToPerson in actions.ts).
 */
const AT_HOME: { id: string; room: string; x: number; z: number; yaw: number; acts: Act[] }[] = [
  { id: 'mama', room: 'home', x: -1.9, z: -2.3, yaw: 0, acts: ['sitzen'] },
  { id: 'papa', room: 'home', x: 9.05, z: -1.6, yaw: -Math.PI / 2, acts: ['halten', 'schauen', 'halten', 'strecken'] },
]

function Member({ id, room, x, z, yaw, acts }: (typeof AT_HOME)[number]) {
  const person = personById.get(id)
  const pose = useMemo(makePose, [])
  const st = useRef({ pageKey: '', pageAt: 0 })
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const game = useGift.getState()
    const slot = (runtime.npcs[id] ??= { x: 0, z: 0, shown: false })
    const here = game.scene === 'home' && game.room === room
    slot.room = room
    slot.shown = here
    slot.still = true
    pose.visible = here
    if (!here) return
    const px = HOME.x + x
    const pz = HOME.z + z
    slot.x = px
    slot.z = pz
    slot.tun = Math.floor(t / 9) % acts.length
    pose.x = px
    pose.y = 0
    pose.z = pz
    const near = Math.hypot(runtime.player.x - px, runtime.player.z - pz) < 4.5
    pose.yaw = near ? Math.atan2(runtime.player.x - px, runtime.player.z - pz) : yaw
    pose.lookAt = near ? runtime.player : null
    const page = game.dialog?.pages[game.dialog.index]
    const mine = !!page && page.wer === id
    pose.act = mine ? (page.sie ?? null) : near ? (acts[0] === 'sitzen' ? 'sitzen' : null) : acts[Math.floor(t / 9) % acts.length]
    pose.emote = mine ? (page.gefuehl ?? null) : (game.counts['rede:' + id] ?? 0) === 0 && near ? 'hallo' : null
    const now = performance.now()
    const key = mine ? game.dialog!.index + ':' + page.text : ''
    if (key !== st.current.pageKey) {
      st.current.pageKey = key
      st.current.pageAt = now
    }
    pose.talk = mine && now - st.current.pageAt < page.text.length * 25 + 200
    pose.wave = !mine && near && t % 6 < 1.4
  })
  if (!person) return null
  return <Figure look={person.look} pose={pose} lite />
}

export function Family() {
  const home = useGift((s) => s.scene === 'home')
  if (!home) return null
  return (
    <>
      {AT_HOME.map((m) => (
        <Member key={m.id} {...m} />
      ))}
    </>
  )
}
