import * as THREE from 'three'
import { curveDrop } from '../materials/curve'
import { interactables, type Interactable } from './actions'
import { heightAt } from './world'

const ray = new THREE.Raycaster()
const p = new THREE.Vector3()
const v = new THREE.Vector3()

/** Wo trifft ein Tipp auf den (gebogenen, hügeligen) Boden? */
export function groundHit(camera: THREE.Camera, ndc: THREE.Vector2): THREE.Vector3 | null {
  ray.setFromCamera(ndc, camera)
  const o = ray.ray.origin
  const d = ray.ray.direction
  const f = (t: number) => {
    p.copy(o).addScaledVector(d, t)
    return p.y - heightAt(p.x, p.z) + curveDrop(p.x, p.z)
  }
  let prev = 0
  for (let t = 0.5; t < 220; t += 0.5) {
    if (f(t) <= 0) {
      let a = prev
      let b = t
      for (let i = 0; i < 14; i++) {
        const m = (a + b) / 2
        if (f(m) > 0) a = m
        else b = m
      }
      f(b)
      return new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z)
    }
    prev = t
  }
  return null
}

/**
 * Tipp über dem Horizont (Himmel, Baumkronen): kein Bodenpunkt – dann gilt die Richtung.
 * Liefert einen Punkt `ahead` Meter vor `from` in Blickrichtung des Tipps.
 */
export function directionHit(camera: THREE.Camera, ndc: THREE.Vector2, from: THREE.Vector3, ahead = 12): THREE.Vector3 | null {
  ray.setFromCamera(ndc, camera)
  const d = ray.ray.direction
  const len = Math.hypot(d.x, d.z)
  if (len < 0.05) return null
  const x = from.x + (d.x / len) * ahead
  const z = from.z + (d.z / len) * ahead
  return new THREE.Vector3(x, heightAt(x, z), z)
}

/** Etwas zum Antippen unter dem Finger? Geprüft auf dem Bildschirm, inklusive Biegung. */
export function pickInteractable(camera: THREE.Camera, ndc: THREE.Vector2, width: number, height: number): Interactable | null {
  let best: Interactable | null = null
  let bestScore = Infinity
  for (const s of interactables()) {
    if (s.noPick) continue
    const y0 = heightAt(s.x, s.z) - curveDrop(s.x, s.z)
    v.set(s.x, y0 + s.h * 0.5, s.z).project(camera)
    if (v.z > 1) continue
    const cx = v.x
    const cy = v.y
    v.set(s.x, y0 + s.h, s.z).project(camera)
    const halfH = Math.abs(v.y - cy) * (height / 2)
    const radiusPx = Math.max(30, halfH * 1.05)
    const dx = (ndc.x - cx) * (width / 2)
    const dy = (ndc.y - cy) * (height / 2)
    const d = Math.hypot(dx, dy)
    if (d < radiusPx && d / radiusPx < bestScore) {
      bestScore = d / radiusPx
      best = s
    }
  }
  return best
}
