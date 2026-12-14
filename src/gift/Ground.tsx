import { useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { toon } from '../materials/toon'
import { G } from './config'
import { groundDetailTex } from './textures'
import { GARDEN, beds, groundAt, pathDistance, pavings, polar, sampleField, sites, worldField } from './world'

/** Kantenlänge der Bodenkarte in Metern (Land, Strand und die kleinen Inseln) */
const SPAN = G.span * 2
/** gemalt wird ein großes Bild, das in vier Kacheln zu je 1024 px auf den Boden kommt */
const SIZE = 2048
const TILE = SIZE / 2

function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Der ganze Boden als ein gemaltes Bild: Wiese mit Flickenmuster, Klee und Halmen,
 * Sandwege mit weichem Rand und Kieseln, Pflaster vor dem Haus, Strand mit nassem Saum.
 */
function paintGround() {
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  let g = c.getContext('2d')!
  const k = SIZE / SPAN // Pixel pro Meter
  const X = (x: number) => (x / SPAN + 0.5) * SIZE
  const Y = (z: number) => (z / SPAN + 0.5) * SIZE
  const rnd = rng(77)
  const dot = (x: number, z: number, r: number, color: string, alpha = 1, sy = 1) => {
    g.globalAlpha = alpha
    g.fillStyle = color
    g.beginPath()
    g.ellipse(X(x), Y(z), r * k, r * k * sy, 0, 0, Math.PI * 2)
    g.fill()
  }
  const f = worldField()
  const sd = (x: number, z: number) => sampleField(f.land, f, x, z)
  const wet = (x: number, z: number) => sampleField(f.inland, f, x, z)
  /** zufälliger Punkt im Bild */
  const anywhere = () => [(rnd() - 0.5) * SPAN, (rnd() - 0.5) * SPAN] as const
  const step = (v: number, a: number, b: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }

  // ---- Masken aus der Landform: Wiese, heller Saum, nasser Sand
  const M = 1024
  const layer = () => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = M
    const cg = cv.getContext('2d')!
    return { cv, cg, img: cg.createImageData(M, M) }
  }
  const mGrass = layer()
  const mSeam = layer()
  const mWet = layer()
  for (let j = 0; j < M; j++) {
    const z = ((j + 0.5) / M - 0.5) * SPAN
    for (let i = 0; i < M; i++) {
      const x = ((i + 0.5) / M - 0.5) * SPAN
      const land = sd(x, z)
      const o = (j * M + i) * 4
      if (land > 7) continue
      const river = Math.abs(x) < 56 && Math.abs(z) < 56 ? wet(x, z) : 99
      // welliger Wiesenrand
      const edge = Math.max(land - 0.25 - 0.3 * Math.sin(x * 1.3 + z * 0.4) - 0.2 * Math.sin(z * 2.1 - x * 0.7 + 1.3), 0.95 - river + 0.2 * Math.sin((x + z) * 1.7))
      mGrass.img.data[o + 3] = 255 * (1 - step(edge, -0.1, 0.1))
      mSeam.img.data[o + 3] = 255 * (1 - step(edge, 0.12, 0.32))
      mWet.img.data[o + 3] = 255 * Math.max(step(land, 2.6, 5.2) * 0.85, river < 0.9 ? step(0.9 - river, 0, 0.9) * 0.8 : 0)
    }
  }
  const mask = (m: ReturnType<typeof layer>, color: string) => {
    m.cg.putImageData(m.img, 0, 0)
    m.cg.globalCompositeOperation = 'source-in'
    m.cg.fillStyle = color
    m.cg.fillRect(0, 0, M, M)
    return m.cv
  }

  // ---- Strand
  g.fillStyle = PALETTE.sand
  g.fillRect(0, 0, SIZE, SIZE)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(mask(mWet, '#dcbf8a'), 0, 0, SIZE, SIZE)
  for (let i = 0; i < 14000; i++) {
    const [x, z] = anywhere()
    const d = sd(x, z)
    if (d < -1 || d > 6) continue
    dot(x, z, 0.05 + rnd() * 0.09, rnd() < 0.5 ? '#fff4d2' : '#dcc28a', 0.5 + rnd() * 0.4)
  }
  // angespülte Linien, immer entlang der Küste
  g.lineCap = 'round'
  for (let i = 0; i < 900; i++) {
    const [x, z] = anywhere()
    const d = sd(x, z)
    if (d < 2.1 || d > 3.9) continue
    const gx = sd(x + 0.5, z) - sd(x - 0.5, z)
    const gz = sd(x, z + 0.5) - sd(x, z - 0.5)
    const gl = Math.hypot(gx, gz) || 1
    const len = 0.5 + rnd() * 1.4
    g.globalAlpha = 0.35
    g.strokeStyle = '#fff6da'
    g.lineWidth = 0.1 * k
    g.beginPath()
    g.moveTo(X(x + (gz / gl) * len), Y(z - (gx / gl) * len))
    g.lineTo(X(x - (gz / gl) * len), Y(z + (gx / gl) * len))
    g.stroke()
  }

  // ---- Wiese
  g.globalAlpha = 1
  g.drawImage(mask(mSeam, '#d8d596'), 0, 0, SIZE, SIZE) // heller Saum zwischen Gras und Sand
  const meadow = document.createElement('canvas')
  meadow.width = meadow.height = SIZE
  const main = g
  g = meadow.getContext('2d')!
  const grass = g.createRadialGradient(X(0), Y(0), 6 * k, X(0), Y(0), 70 * k)
  grass.addColorStop(0, PALETTE.wiese)
  grass.addColorStop(0.2, '#8ed066')
  grass.addColorStop(0.6, '#8acd62')
  grass.addColorStop(1, '#93d168')
  g.fillStyle = grass
  g.fillRect(0, 0, SIZE, SIZE)
  // große weiche Flecken
  for (let i = 0; i < 520; i++) {
    const [x, z] = anywhere()
    if (sd(x, z) > 1) continue
    dot(x, z, 1.4 + rnd() * 3, rnd() < 0.5 ? '#a2dc78' : '#7cc257', 0.1, 0.7 + rnd() * 0.5)
  }
  // Halme und Klee
  for (let i = 0; i < 26000; i++) {
    const [x, z] = anywhere()
    if (sd(x, z) > 0.3 || pathDistance(x, z) < 0.5) continue
    const v = rnd()
    if (v < 0.62) {
      g.globalAlpha = 0.34
      g.strokeStyle = v < 0.3 ? '#69ad49' : '#b7e88e'
      g.lineWidth = 0.055 * k
      g.beginPath()
      g.moveTo(X(x - 0.1), Y(z - 0.12))
      g.lineTo(X(x), Y(z + 0.08))
      g.lineTo(X(x + 0.12), Y(z - 0.1))
      g.stroke()
    } else if (v < 0.93) {
      dot(x, z, 0.1 + rnd() * 0.08, '#74b951', 0.34)
    } else {
      dot(x, z, 0.075, rnd() < 0.5 ? '#fffbe8' : '#ffe98a', 0.85)
    }
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'destination-in'
  mGrass.cg.putImageData(mGrass.img, 0, 0)
  g.imageSmoothingQuality = 'high'
  g.drawImage(mGrass.cv, 0, 0, SIZE, SIZE)
  g = main
  g.globalAlpha = 1
  g.drawImage(meadow, 0, 0)

  // ---- Wege: dunkler Saum, Sand, heller Kern
  const ways = (grow: number) => {
    g.lineCap = 'round'
    g.lineJoin = 'round'
    const w = (m: number) => Math.max(0.01, m + grow * 2) * k
    g.lineWidth = w(G.pathHalf * 2)
    g.beginPath()
    g.arc(X(0), Y(0), G.ring * k, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.moveTo(X(0), Y(0))
    g.lineTo(X(0), Y(G.radius + 0.6))
    g.stroke()
    g.lineWidth = w(2.5)
    for (const s of sites) {
      const a = polar(s.phi, G.ring)
      const b = polar(s.phi, G.siteR - 3.2)
      g.beginPath()
      g.moveTo(X(a.x), Y(a.z))
      g.lineTo(X(b.x), Y(b.z))
      g.stroke()
    }
    g.beginPath()
    g.arc(X(0), Y(0), Math.max(0.1, G.plaza + grow) * k, 0, Math.PI * 2)
    for (const s of sites) {
      g.moveTo(X(s.stand.x) + (2.6 + grow) * k, Y(s.stand.z))
      g.arc(X(s.stand.x), Y(s.stand.z), Math.max(0.1, 2.6 + grow) * k, 0, Math.PI * 2)
    }
    g.fill()
  }
  g.globalAlpha = 0.5
  g.strokeStyle = g.fillStyle = '#79bb55'
  ways(0.34)
  g.globalAlpha = 1
  g.strokeStyle = g.fillStyle = '#e3cd97'
  ways(0.1)
  g.strokeStyle = g.fillStyle = PALETTE.weg
  ways(-0.08)
  g.globalAlpha = 0.55
  g.strokeStyle = g.fillStyle = '#f6e8bd'
  ways(-0.55)
  // ausgefranster Rand, Kiesel, Grasbüschel auf dem Weg
  for (let i = 0; i < 90000; i++) {
    const x = (rnd() - 0.5) * 126
    const z = (rnd() - 0.5) * 126
    const d = pathDistance(x, z)
    if (d > 0.3 || wet(x, z) < 1) continue
    const v = rnd()
    if (d > -0.16) dot(x, z, 0.14 + rnd() * 0.2, v < 0.55 ? '#e9d5a0' : '#86c861', 0.9)
    else if (v < 0.16) dot(x, z, 0.05 + rnd() * 0.07, v < 0.08 ? '#fbf1d0' : '#d3ba82', 0.9, 0.75)
    else if (v < 0.172 && d < -0.5) dot(x, z, 0.2 + rnd() * 0.18, '#dcc58c', 0.45, 0.7)
  }
  // Pflaster vor dem Haus: Steine in Ringen
  g.lineCap = 'round'
  for (let r = 1.3; r < G.plaza - 0.5; r += 1.02) {
    const n = Math.round((Math.PI * 2 * r) / 1.25)
    const off = rnd() * 6
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * Math.PI * 2
      g.globalAlpha = 0.5 + rnd() * 0.3
      g.strokeStyle = rnd() < 0.5 ? '#f8ecc6' : '#e6d3a1'
      g.lineWidth = 0.66 * k
      g.beginPath()
      g.arc(X(0), Y(0), r * k, a0, a0 + ((Math.PI * 2) / n) * 0.52)
      g.stroke()
    }
  }
  // Pflaster der Stadtviertel: helle Fläche mit Kopfsteinen in Reihen
  for (const pv of pavings) {
    const ell = (grow: number) => {
      g.beginPath()
      g.ellipse(X(pv.x), Y(pv.z), Math.max(0.1, pv.rx + grow) * k, Math.max(0.1, pv.rz + grow) * k, -pv.rot, 0, Math.PI * 2)
    }
    g.globalAlpha = 0.45
    g.fillStyle = '#79bb55'
    ell(0.3)
    g.fill()
    g.globalAlpha = 1
    g.fillStyle = '#d9c9a4'
    ell(0.08)
    g.fill()
    g.fillStyle = '#eadfc2'
    ell(-0.1)
    g.fill()
    g.save()
    ell(-0.16)
    g.clip()
    g.translate(X(pv.x), Y(pv.z))
    g.rotate(-pv.rot)
    const step = 0.62
    for (let iz = -Math.ceil(pv.rz / step); iz <= pv.rz / step; iz++) {
      for (let ix = -Math.ceil(pv.rx / step) - 1; ix <= pv.rx / step; ix++) {
        const ox = (ix + (iz & 1 ? 0.5 : 0)) * step
        const v = rnd()
        g.globalAlpha = 0.55 + v * 0.35
        g.fillStyle = v < 0.33 ? '#f6eed8' : v < 0.66 ? '#dccfae' : '#e7d9b6'
        g.beginPath()
        g.roundRect((ox + 0.05) * k, (iz * step + 0.05) * k, (step - 0.1) * k, (step - 0.1) * k, 0.12 * k)
        g.fill()
      }
    }
    g.restore()
  }
  g.globalAlpha = 1
  // Erde unter Garten und Beeten, damit sie nicht aufgesetzt wirken
  g.globalAlpha = 0.5
  g.fillStyle = '#c9b377'
  g.beginPath()
  g.ellipse(X(GARDEN.x), Y(GARDEN.z), 2.5 * k, 3.1 * k, 0, 0, Math.PI * 2)
  g.fill()
  for (const b of beds) dot(b.x, b.z, 1.7, '#74b951', 0.4)
  g.globalAlpha = 1

  // vier Kacheln zu je 1024 px
  const tiles: THREE.CanvasTexture[] = []
  for (let qz = 0; qz < 2; qz++) {
    for (let qx = 0; qx < 2; qx++) {
      const t = document.createElement('canvas')
      t.width = t.height = TILE
      t.getContext('2d')!.drawImage(c, qx * TILE, qz * TILE, TILE, TILE, 0, 0, TILE, TILE)
      const tex = new THREE.CanvasTexture(t)
      tex.flipY = false
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 4
      tiles.push(tex)
    }
  }
  return tiles
}

/** Netz für ein Viertel der Karte: überall dort, wo Land oder Strand ist */
function buildGround(qx: number, qz: number) {
  const f = worldField()
  const STEP = 1.25
  const n = Math.round(G.span / STEP)
  const x0 = (qx - 1) * G.span
  const z0 = (qz - 1) * G.span
  const index = new Int32Array((n + 1) * (n + 1)).fill(-1)
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const vert = (i: number, j: number) => {
    const key = j * (n + 1) + i
    if (index[key] < 0) {
      const x = x0 + i * STEP
      const z = z0 + j * STEP
      index[key] = pos.length / 3
      // Steg und Brücke schweben darüber – darunter bleibt der Boden
      pos.push(x, groundAt(x, z), z)
      uv.push(i / n, j / n)
    }
    return index[key]
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * STEP
      const z = z0 + (j + 0.5) * STEP
      if (sampleField(f.land, f, x, z) > 9.4) continue
      const a = vert(i, j)
      const b = vert(i + 1, j)
      const c = vert(i, j + 1)
      const d = vert(i + 1, j + 1)
      idx.push(a, c, b, b, c, d)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Wiese mit Wegen und sanften Hügeln, Halbinseln, Flussbett und Strand – vier Netze, vier gemalte Kacheln */
export function Ground() {
  const parts = useMemo(() => {
    const tiles = paintGround()
    return tiles.map((map, i) => ({ geo: buildGround(i % 2, Math.floor(i / 2)), mat: toon('#ffffff', { map, detail: groundDetailTex(), detailSize: 5, season: 'ground' }) }))
  }, [])
  return (
    <>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.geo} material={p.mat} receiveShadow />
      ))}
    </>
  )
}
