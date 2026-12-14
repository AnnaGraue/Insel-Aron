import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { chime } from '../audio/sound'
import { atmo, weatherFor } from './atmosphere'
import { today } from './inventory'
import { runtime } from './runtime'
import { busy, useGift } from './store'

const BOW = { x: -70, z: -80 }
const probe = new THREE.Vector3()

/** ob er heute schon einen Wunsch aufgeschrieben hat */
export const wishedToday = () => useGift.getState().starWishes.some((w) => w.date === today())

/**
 * Am Nachthimmel: ab und zu eine Sternschnuppe (die Lichtspur selbst zieht über das Bild, siehe ui/Star.tsx). Bei der ersten am Tag darf er sich etwas wünschen.
 * Und am Tag nach einem Regenschauer steht ein Regenbogen über der Insel.
 */
export function SkyEvents() {
  const camera = useThree((s) => s.camera)
  const bow = useRef<THREE.Mesh>(null)
  const st = useRef({ next: 35 + Math.random() * 40, bowCheck: 0, bowOn: false })

  const rainbow = useMemo(() => {
    const g = new THREE.RingGeometry(35, 40, 64, 6, 0, Math.PI)
    const bands = ['#b79cff', '#5b8fd8', '#58c7f2', '#8fd16a', '#ffd23f', '#ff8a3d', '#ff4f6d']
    const pos = g.getAttribute('position')
    const colors: number[] = []
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const k = (Math.hypot(pos.getX(i), pos.getY(i)) - 35) / 5
      c.set(bands[Math.min(6, Math.max(0, Math.round(k * 6)))])
      colors.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return { geo: g, mat: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }) }
  }, [])

  useFrame(({ clock }, dt) => {
    const s = st.current
    const game = useGift.getState()
    const outside = game.scene === 'island' && game.phase === 'play'

    // ------------------------------------------------ Sternschnuppe
    const dark = atmo.stars > 0.55
    if (outside && dark) {
      s.next -= dt
      if ((s.next <= 0 && !busy(game)) || runtime.starNow) {
        runtime.starNow = false
        s.next = 150 + Math.random() * 200
        useGift.setState((g) => ({ starFx: g.starFx + 1 }))
        chime([1568, 2093, 2637, 3136], 0.06, 0.045)
        // die erste des Tages: Er darf sich etwas wünschen
        if (!wishedToday() && !busy(game)) useGift.setState({ star: Date.now() })
      }
    }
    // ------------------------------------------------ Regenbogen (nach einem Schauer, am hellen Tag)
    s.bowCheck -= dt
    if (s.bowCheck <= 0) {
      s.bowCheck = 20
      const before = new Date(Date.now() - 3 * 3600 * 1000)
      s.bowOn = runtime.rainbow || (atmo.weather === 'klar' && atmo.season !== 'winter' && weatherFor(atmo.season, before) === 'regen')
    }
    const b = bow.current
    if (b) {
      const want = s.bowOn && outside && atmo.night < 0.25 ? 0.42 : 0
      rainbow.mat.opacity += (want - rainbow.mat.opacity) * Math.min(1, dt * 0.8)
      b.visible = rainbow.mat.opacity > 0.01
      if (b.visible) {
        // so hoch, dass der Bogen im sichtbaren Streifen Himmel steht
        const ndc = (y: number) => probe.set(BOW.x, y, BOW.z).project(camera).y
        const y0 = ndc(0)
        const y1 = ndc(30)
        const top = Math.abs(y1 - y0) > 1e-4 ? ((0.56 - y0) / (y1 - y0)) * 30 : 30
        const want = THREE.MathUtils.clamp(top, 8, 60) - 40
        b.position.y += (want - b.position.y) * Math.min(1, dt * 3)
      }
      void clock
    }
  })

  return (
    <>
      <mesh ref={bow} geometry={rainbow.geo} material={rainbow.mat} position={[BOW.x, -10, BOW.z]} rotation-y={Math.atan2(-BOW.x, -BOW.z)} visible={false} renderOrder={1} frustumCulled={false} />
    </>
  )
}
