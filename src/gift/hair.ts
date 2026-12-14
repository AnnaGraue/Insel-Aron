import * as THREE from 'three'
import type { Frisur } from './story'

/**
 * Frisuren als eine zusammenhängende, geformte Schale statt als Kugelhaufen.
 * Jede Strähne startet am Wirbel, liegt am Kopf an und fällt ab dem Haaransatz frei herunter.
 * Länge, Dicke und Schwung hängen von der Richtung ab (vorn = Stirn, Seiten, Nacken).
 */

const DEG = Math.PI / 180
const smooth = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

interface Style {
  /** bis zu welcher Höhe (Grad) die Haare am Kopf anliegen; az in Grad, 0 = vorn, ±180 = hinten */
  ansatz: (az: number) => number
  /** wie weit sie danach frei herunterhängen (in Kopfradien) */
  fall: (az: number) => number
  /** Dicke über dem Kopf (in Kopfradien); k = 0 am Wirbel … 1 am Ansatz */
  dicke: (az: number, k: number) => number
  /** Scheitel: -1 keiner, sonst Tiefe 0…1 */
  scheitel: number
  /** Strähnen rundherum */
  straehnen: number
  /** Strähnen drehen sich um den Wirbel (Wuschelkopf) */
  drall?: number
  /** wie stark die Spitzen nach außen (+) oder innen (−) schwingen */
  schwung: number
  /** dunklerer Ansatz, hellere Spitzen (0…1) */
  verlauf: number
  /** Wirbel nach vorn/hinten versetzt (Grad) */
  wirbel?: number
}

/** weiche Stufe um einen Winkel herum */
const bump = (az: number, at: number, width: number) => Math.exp(-(((az - at) / width) ** 2))
const absAz = (az: number) => Math.abs(az)

const STYLES: Record<Frisur, Style> = {
  // kurz an den Seiten, oben voller und locker nach oben-hinten gewuschelt
  wuschel: {
    ansatz: (az) => {
      const a = absAz(az)
      // hohe Stirn, Schläfen, knapp über dem Ohr, hinter dem Ohr tief in den Nacken
      let e: number
      if (a < 30) e = 47 - (a / 30) ** 2 * 4
      else if (a < 62) e = 43 - smooth(a, 30, 62) * 18
      else if (a < 98) e = 25 - smooth(a, 62, 98) * 8
      else e = 17 - smooth(a, 98, 150) * 46
      // unregelmäßige Kante statt Helm
      return e + (a < 70 ? 1.8 * Math.sin(az * DEG * 11 + 0.6) : 0)
    },
    fall: () => 0,
    dicke: (az, k) => {
      const a = absAz(az)
      const oben = 1 - smooth(k, 0.5, 0.98)
      const seiten = 0.05 + 0.03 * (1 - smooth(a, 40, 110))
      // Tolle: türmt sich über der Stirn auf, leicht zur Seite gekämmt
      const tolle = bump(az, 14, 52) * smooth(k, 0.45, 0.93) * 0.25
      const locken = 0.07 * Math.sin(az * DEG * 4 + k * 5 + 1) * Math.sin(k * 8 - az * DEG * 1.5) * (0.35 + oben)
      return seiten + oben * 0.17 + tolle + locken
    },
    scheitel: -1,
    straehnen: 17,
    drall: 2.6,
    schwung: 0.5,
    verlauf: 0.3,
    wirbel: -8,
  },
  kurz: {
    ansatz: (az) => {
      const a = absAz(az)
      if (a < 40) return 38
      if (a < 96) return 38 - smooth(a, 40, 96) * 22
      return 16 - smooth(a, 96, 150) * 44
    },
    fall: () => 0,
    dicke: (az, k) => 0.05 + (1 - smooth(k, 0.5, 1)) * 0.07 + bump(az, 0, 40) * smooth(k, 0.6, 0.95) * 0.08,
    scheitel: -1,
    straehnen: 0,
    schwung: 0.3,
    verlauf: 0.15,
  },
  // Mittelscheitel, vorn als Vorhang aus dem Gesicht, hinter den Ohren weich bis auf die Schultern
  schulterlang: {
    ansatz: (az) => {
      const a = absAz(az)
      // Vorhang: in der Mitte hoch, zu den Schläfen hin schnell tiefer
      if (a < 56) return 51 - 35 * Math.pow(a / 56, 1.5)
      if (a < 86) return 16 - smooth(a, 56, 86) * 6
      return 10 - smooth(a, 86, 120) * 18
    },
    fall: (az) => {
      const a = absAz(az)
      // vorn kein Fall, ab den Schläfen lang; hinten etwas kürzer als an den Seiten
      return smooth(a, 36, 82) * (1.3 - smooth(a, 120, 180) * 0.14)
    },
    dicke: (az, k) => {
      const a = absAz(az)
      return 0.07 + 0.045 * smooth(a, 20, 70) * smooth(k, 0.2, 0.8)
    },
    scheitel: 0.6,
    straehnen: 20,
    drall: 0,
    schwung: 0.22,
    verlauf: 0.75,
    wirbel: 4,
  },
  lang: {
    ansatz: (az) => {
      const a = absAz(az)
      if (a < 20) return 44
      if (a < 60) return 44 - smooth(a, 20, 60) * 30
      return 12 - smooth(a, 86, 120) * 18
    },
    fall: (az) => smooth(absAz(az), 44, 80) * 1.9,
    dicke: (az, k) => 0.08 + 0.04 * smooth(absAz(az), 20, 70) * smooth(k, 0.2, 0.8),
    scheitel: 0.7,
    straehnen: 13,
    schwung: 0.2,
    verlauf: 0.5,
  },
  dutt: {
    ansatz: (az) => {
      const a = absAz(az)
      if (a < 40) return 40
      if (a < 96) return 40 - smooth(a, 40, 96) * 26
      return 14 - smooth(a, 96, 150) * 40
    },
    fall: () => 0,
    dicke: () => 0.07,
    scheitel: 0.4,
    straehnen: 11,
    schwung: 0.2,
    verlauf: 0.3,
  },
  locken: {
    ansatz: (az) => {
      const a = absAz(az)
      if (a < 40) return 38
      if (a < 96) return 38 - smooth(a, 40, 96) * 26
      return 12 - smooth(a, 96, 150) * 36
    },
    fall: (az) => smooth(absAz(az), 50, 90) * 0.35,
    dicke: (az, k) => 0.13 + 0.06 * Math.sin(az * DEG * 8) * Math.sin(k * 11),
    scheitel: -1,
    straehnen: 0,
    schwung: 0.6,
    verlauf: 0.3,
  },
}

const cache = new Map<string, THREE.BufferGeometry>()

/**
 * Baut die Haar-Schale. Kopfmitte im Ursprung, Kopfradius `R`.
 * Die Farbe steckt in den Eckpunkten (Ansatz dunkler, Spitzen heller, Rillen zwischen den Strähnen).
 */
export function hairGeometry(frisur: Frisur, R: number, hex: string, lite = false): THREE.BufferGeometry {
  const key = `${frisur}-${R}-${hex}-${lite}`
  const hit = cache.get(key)
  if (hit) return hit
  const st = STYLES[frisur] ?? STYLES.kurz
  const NA = lite ? 54 : 104
  const NK = lite ? 8 : 12 // Ringe am Kopf
  const NF = lite ? 7 : 10 // Ringe im freien Fall
  const pos: number[] = []
  const col: number[] = []
  const base = new THREE.Color(hex)
  const root = base.clone().multiplyScalar(1 - 0.42 * st.verlauf)
  const tip = base.clone().lerp(new THREE.Color('#ffffff'), 0.22 * st.verlauf)
  const tmp = new THREE.Color()
  const wirbel = (st.wirbel ?? 0) * DEG
  const rows = NK + NF + 2
  // Frisur mit frei fallenden Haaren?
  let hangs = false
  for (let az = -180; az < 180; az += 10) if (st.fall(az) > 0.05) hangs = true

  for (let ia = 0; ia <= NA; ia++) {
    const az = (ia / NA) * 360 - 180
    const a = az * DEG
    const e0 = st.ansatz(az)
    const fall = Math.max(0, st.fall(az))
    const strandAt = (k: number) => (st.straehnen ? 0.5 + 0.5 * Math.cos(a * st.straehnen + k * (st.drall ?? 0) * 3) : 1)
    let strand = strandAt(1)
    let lx = 0
    let ly = 0
    let lz = 0
    let lastR = R
    for (let ir = 0; ir < rows; ir++) {
      let x: number
      let y: number
      let z: number
      let shadeK: number
      if (ir <= NK) {
        const k = ir / NK
        strand = strandAt(k)
        // vom Wirbel (leicht versetzt) hinunter zum Ansatz
        const el = (90 - (90 - e0) * k) * DEG
        let th = st.dicke(az, k)
        // Scheitel: Rinne von vorn nach hinten über den Kopf
        if (st.scheitel >= 0) {
          const side = Math.abs(Math.sin(a)) * Math.cos(el)
          th *= 1 - st.scheitel * 0.75 * (1 - smooth(side, 0, 0.16))
        }
        th *= 0.76 + 0.24 * strand * smooth(k, 0.1, 0.5)
        const r = R * (1 + Math.max(0.012, th))
        // Wirbel versetzen: oben etwas nach vorn/hinten kippen
        const tilt = wirbel * (1 - k)
        const cy = Math.sin(el)
        const ch = Math.cos(el)
        x = Math.sin(a) * ch * r
        y = cy * r
        z = Math.cos(a) * ch * r
        if (tilt) {
          const y2 = y * Math.cos(tilt) - z * Math.sin(tilt)
          const z2 = y * Math.sin(tilt) + z * Math.cos(tilt)
          y = y2
          z = z2
        }
        lastR = r
        lx = x
        ly = y
        lz = z
        shadeK = k * (fall > 0 ? 0.45 : 1)
      } else if (ir <= NK + NF) {
        const f = (ir - NK) / NF
        if (hangs) {
          // freier Fall: gerade nach unten, mit weichem Schwung an den Spitzen
          const len = fall * R
          const out = (Math.sin(f * Math.PI * 0.9) * 0.05 * R + st.schwung * R * 0.22 * f * f * (0.6 + 0.4 * strand)) * Math.min(1, fall * 3)
          const hx = Math.sin(a)
          const hz = Math.cos(a)
          // Haare fallen hinter den Ohren und über die Schultern leicht nach vorn
          x = lx + hx * out
          y = ly - len * f
          z = lz + hz * out + smooth(Math.abs(az), 50, 110) * (1 - smooth(Math.abs(az), 110, 170)) * f * 0.16 * R
        } else {
          // kein Fall: die Kante rollt sich zum Kopf hin ein, damit nichts „schwebt“
          const el = (e0 - f * 5) * DEG
          const r = lastR + (R * 0.992 - lastR) * smooth(f, 0.1, 1)
          x = Math.sin(a) * Math.cos(el) * r
          y = Math.sin(el) * r
          z = Math.cos(a) * Math.cos(el) * r
          const tilt = 0
          void tilt
        }
        shadeK = hangs ? 0.45 + 0.55 * f : 1
        if (ir === NK + NF) {
          lx = x
          ly = y
          lz = z
        }
      } else {
        // Abschluss: Spitzen biegen nach innen um (Dicke der Haare)
        const l = Math.hypot(lx, lz) || 1
        if (hangs && fall < 0.25) {
          // kurze Strähnen vorn: Kante legt sich an den Kopf
          const el = (e0 - 4) * DEG
          const mixK = 1 - fall / 0.25
          const hx2 = Math.sin(a) * Math.cos(el) * R * 0.992
          const hy2 = Math.sin(el) * R * 0.992
          const hz2 = Math.cos(a) * Math.cos(el) * R * 0.992
          x = lx + (hx2 - lx) * mixK - (lx / l) * 0.16 * R * (1 - mixK)
          y = ly + (hy2 - ly) * mixK
          z = lz + (hz2 - lz) * mixK - (lz / l) * 0.16 * R * (1 - mixK)
        } else {
          const inward = hangs ? 0.16 * R : 0
          x = lx - (lx / l) * inward
          y = ly + (hangs ? 0.05 * R : 0)
          z = lz - (lz / l) * inward
        }
        shadeK = 1
      }
      pos.push(x, y, z)
      tmp.copy(root).lerp(tip, smooth(shadeK, 0, 1))
      const groove = st.straehnen ? 0.8 + 0.2 * strand : 1
      const fleck = 1 + 0.035 * Math.sin(a * 23 + ir * 1.7)
      tmp.multiplyScalar(groove * fleck)
      col.push(tmp.r, tmp.g, tmp.b)
    }
  }
  const idx: number[] = []
  for (let ia = 0; ia < NA; ia++) {
    for (let ir = 0; ir < rows - 1; ir++) {
      const p0 = ia * rows + ir
      const p1 = (ia + 1) * rows + ir
      idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  // Naht bei ±180° glätten
  const n = g.getAttribute('normal')
  for (let ir = 0; ir < rows; ir++) {
    const a = ir
    const b = NA * rows + ir
    const nx = n.getX(a) + n.getX(b)
    const ny = n.getY(a) + n.getY(b)
    const nz = n.getZ(a) + n.getZ(b)
    const l = Math.hypot(nx, ny, nz) || 1
    n.setXYZ(a, nx / l, ny / l, nz / l)
    n.setXYZ(b, nx / l, ny / l, nz / l)
  }
  cache.set(key, g)
  return g
}
