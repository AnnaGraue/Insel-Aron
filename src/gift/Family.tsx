import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Figure, makePose, type Act } from './Figure'
import { G, HOME } from './config'
import { boatSeatY } from './extras'
import { runtime } from './runtime'
import { personById } from './story'
import { useGift } from './store'

/**
 * Die Familie im Haus: Mama sitzt im Wohnzimmer auf der Couch, Papa steht in der Garage an der Werkbank.
 * Beide stehen in `runtime.npcs`, damit man sie ansprechen kann (siehe talkToPerson in actions.ts).
 */
const AT_HOME: { id: string; room: string; x: number; z: number; y: number; yaw: number; acts: Act[] }[] = [
  { id: 'mama', room: 'home', x: -1.9, z: -2.15, y: 0.1, yaw: 0, acts: ['sitzen'] },
  { id: 'papa', room: 'home', x: 9.05, z: -1.6, y: 0, yaw: -Math.PI / 2, acts: ['halten', 'schauen', 'halten', 'strecken'] },
]

function Member({ id, room, x, z, y, yaw, acts }: (typeof AT_HOME)[number]) {
  const person = personById.get(id)
  const pose = useMemo(makePose, [])
  const st = useRef({ pageKey: '', pageAt: 0 })
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const game = useGift.getState()
    const slot = (runtime.npcs[id] ??= { x: 0, z: 0, shown: false })
    const crew = id === 'papa' && runtime.crew === 'papa' && game.scene === 'island'
    const here = (game.scene === 'home' && game.room === room) || crew
    slot.room = crew ? undefined : room
    slot.shown = here
    slot.still = true
    pose.visible = here
    if (!here) return
    let px = HOME.x + x
    let pz = HOME.z + z
    let py = y
    let fixedYaw = yaw
    if (crew) {
      if (runtime.afloat) {
        // hinten im Boot, mit Blick nach vorn
        px = runtime.player.x - Math.sin(runtime.playerYaw) * 1.05
        pz = runtime.player.z - Math.cos(runtime.playerYaw) * 1.05
        py = boatSeatY() + Math.sin(t * 1.25) * 0.06
        fixedYaw = runtime.playerYaw
      } else {
        px = 1.0
        pz = G.radius + G.dockLen - 2.2
        py = 0.2
        fixedYaw = Math.PI / 2
      }
    }
    slot.x = px
    slot.z = pz
    slot.tun = Math.floor(t / 9) % acts.length
    pose.x = px
    pose.y = py
    pose.z = pz
    const inBoat = crew && !!runtime.afloat
    const near = !inBoat && Math.hypot(runtime.player.x - px, runtime.player.z - pz) < 4.5
    pose.yaw = near ? Math.atan2(runtime.player.x - px, runtime.player.z - pz) : fixedYaw
    pose.lookAt = near ? runtime.player : null
    const page = game.dialog?.pages[game.dialog.index]
    const mine = !!page && page.wer === id
    pose.act = mine ? (page.sie ?? null) : inBoat ? 'sitzen' : crew ? (t % 7 < 1.5 ? 'zeigen' : null) : near ? (acts[0] === 'sitzen' ? 'sitzen' : null) : acts[Math.floor(t / 9) % acts.length]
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
  // Papa auch draußen, wenn er zum Boot mitkommt (das weiß nur runtime, darum immer rendern)
  void home
  return (
    <>
      {AT_HOME.map((m) => (
        <Member key={m.id} {...m} />
      ))}
    </>
  )
}
