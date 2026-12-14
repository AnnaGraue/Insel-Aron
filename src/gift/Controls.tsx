import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pop } from '../audio/sound'
import { flat } from '../materials/toon'
import { interact } from './actions'
import { line, pull } from './fishing'
import { PLAYER } from './config'
import { directionHit, groundHit, pickInteractable } from './pick'
import { runtime } from './runtime'
import { busy, useGift } from './store'

const JOY_RADIUS = 54

/**
 * Steuerung mit einem Finger:
 * kurz tippen = dorthin laufen (oder etwas ansprechen), halten und ziehen = Daumen-Steuerung.
 */
export function Controls() {
  const { camera, gl } = useThree()

  useEffect(() => {
    const el = gl.domElement
    const base = document.getElementById('joy-base')
    const knob = document.getElementById('joy-knob')
    let down: { id: number; x: number; y: number; t: number } | null = null
    const showJoy = (on: boolean) => {
      if (base) base.style.opacity = on ? '1' : '0'
    }
    const release = () => {
      down = null
      runtime.joy.active = false
      runtime.joy.x = 0
      runtime.joy.y = 0
      showJoy(false)
    }
    const onDown = (e: PointerEvent) => {
      if (down || busy()) return
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* egal */
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      if (busy()) return release()
      const dx = e.clientX - down.x
      const dy = e.clientY - down.y
      const len = Math.hypot(dx, dy)
      if (!runtime.joy.active && len < 12) return
      if (!runtime.joy.active) {
        runtime.joy.active = true
        useGift.getState().markHint('laufen')
        if (base) {
          base.style.left = down.x + 'px'
          base.style.top = down.y + 'px'
        }
        showJoy(true)
      }
      const k = Math.min(1, len / JOY_RADIUS) / (len || 1)
      runtime.joy.x = dx * k
      runtime.joy.y = -dy * k
      if (knob) knob.style.transform = `translate(${runtime.joy.x * JOY_RADIUS}px, ${-runtime.joy.y * JOY_RADIUS}px)`
    }
    const onUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return
      const wasJoy = runtime.joy.active
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      const quick = performance.now() - down.t < 600
      release()
      if (wasJoy || moved > 14 || !quick || busy()) return
      // beim Angeln zählt jeder Tipp als „Einholen“
      if (line.phase !== 'aus') return pull()
      if (runtime.act) return
      const rect = el.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      const hit = pickInteractable(camera, ndc, rect.width, rect.height)
      const p = runtime.player
      if (hit) {
        runtime.tapAt = new THREE.Vector3(hit.x, 0, hit.z)
        if (Math.hypot(hit.x - p.x, hit.z - p.z) - hit.r < PLAYER.interact) {
          interact(hit.id)
        } else {
          runtime.target = new THREE.Vector3(hit.stand.x, 0, hit.stand.z)
          runtime.pending = hit.id
        }
      } else {
        // Tipp in den Himmel oder auf eine Baumkrone am Horizont: einfach in diese Richtung loslaufen
        const ground = groundHit(camera, ndc)
        const g = ground ?? directionHit(camera, ndc, p)
        if (!g) return
        runtime.target = g
        runtime.pending = null
        runtime.tapAt = ground ? g.clone() : null
      }
      runtime.tapTime = performance.now()
      pop(1.1)
      useGift.getState().markHint('laufen')
    }
    const onCancel = (e: PointerEvent) => {
      if (down && e.pointerId === down.id) release()
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    window.addEventListener('blur', release)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('blur', release)
    }
  }, [camera, gl])

  return <TapMarker />
}

/** kleiner Ring, der sich am Zielpunkt öffnet */
function TapMarker() {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(() => flat('#ffffff', { transparent: true, opacity: 0.9 }), [])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    const age = (performance.now() - runtime.tapTime) / 1000
    if (!runtime.tapAt || age > 0.6) {
      m.visible = false
      return
    }
    m.visible = true
    m.position.set(runtime.tapAt.x, runtime.tapAt.y + 0.06, runtime.tapAt.z)
    const k = age / 0.6
    m.scale.setScalar(0.4 + k * 1.1)
    ;(m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k)
  })
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} material={mat} visible={false}>
      <ringGeometry args={[0.55, 0.75, 32]} />
    </mesh>
  )
}
