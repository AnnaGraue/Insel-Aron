import * as THREE from 'three'
import { applyCurve , type SeasonKind } from './curve'

let gradient: THREE.DataTexture | null = null

/** drei weiche Lichtstufen – der typische Toon-Look */
export function toonGradient() {
  if (!gradient) {
    gradient = new THREE.DataTexture(new Uint8Array([120, 200, 255]), 3, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.generateMipmaps = false
    gradient.needsUpdate = true
  }
  return gradient
}

let softGrad: THREE.DataTexture | null = null

/** weicher Verlauf für Figuren: runde Formen wirken wie aus Filz statt wie aus Plastik */
export function softGradient() {
  if (!softGrad) {
    softGrad = new THREE.DataTexture(new Uint8Array([138, 168, 214, 240, 255, 255]), 6, 1, THREE.RedFormat)
    softGrad.minFilter = THREE.LinearFilter
    softGrad.magFilter = THREE.LinearFilter
    softGrad.generateMipmaps = false
    softGrad.needsUpdate = true
  }
  return softGrad
}

const cache = new Map<string, THREE.Material>()

interface ToonOpts {
  emissive?: string
  emissiveIntensity?: number
  vertexColors?: boolean
  transparent?: boolean
  opacity?: number
  side?: THREE.Side
  /** Wind-Stärke (0 = still) */
  wind?: number
  /** weicher Lichtverlauf (Figuren) */
  soft?: boolean
  map?: THREE.Texture
  depthWrite?: boolean
  polygonOffset?: number
  alphaTest?: number
  /** je Instanz ausblendbar (siehe applyCurve) */
  fade?: boolean
  /** kachelnde Feinstruktur über die Welt */
  detail?: THREE.Texture
  detailSize?: number
  /** zeigt die Jahreszeit: Schnee, Herbstlaub, Frühlingsgrün (siehe curve.ts) */
  season?: SeasonKind
}

/** Geteiltes, gebogenes Toon-Material pro Farbe (spart Shader und Draw-Call-Wechsel). */
export function toon(color: string | number, opts: ToonOpts = {}): THREE.MeshToonMaterial {
  const { map, detail, ...rest } = opts
  const key = 't' + color + JSON.stringify(rest) + (map ? map.uuid : '') + (detail ? detail.uuid : '')
  let m = cache.get(key) as THREE.MeshToonMaterial | undefined
  if (!m) {
    m = applyCurve(
      new THREE.MeshToonMaterial({
        color,
        map: map ?? null,
        gradientMap: opts.soft ? softGradient() : toonGradient(),
        depthWrite: opts.depthWrite ?? true,
        polygonOffset: opts.polygonOffset !== undefined,
        polygonOffsetFactor: opts.polygonOffset ?? 0,
        polygonOffsetUnits: opts.polygonOffset ?? 0,
        alphaTest: opts.alphaTest ?? 0,
        emissive: opts.emissive ?? '#000000',
        emissiveIntensity: opts.emissiveIntensity ?? 1,
        vertexColors: opts.vertexColors ?? false,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
        side: opts.side ?? THREE.FrontSide,
      }),
      opts.wind ?? 0,
      { fade: opts.fade, detail, detailSize: opts.detailSize, season: opts.season },
    )
    cache.set(key, m)
  }
  return m
}

/** Unbeleuchtetes, gebogenes Material (Lichter, Fenster, Glanzpunkte). */
export function flat(color: string | number, opts: { transparent?: boolean; opacity?: number; additive?: boolean } = {}) {
  const key = 'b' + color + JSON.stringify(opts)
  let m = cache.get(key) as THREE.MeshBasicMaterial | undefined
  if (!m) {
    m = applyCurve(
      new THREE.MeshBasicMaterial({
        color,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
        blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: !opts.additive,
      }),
    )
    cache.set(key, m)
  }
  return m
}
