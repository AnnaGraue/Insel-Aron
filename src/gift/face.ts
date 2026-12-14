import * as THREE from 'three'
import type { Look } from './story'

/**
 * Gesichter werden gezeichnet, nicht aus Kugeln gebaut: Augen mit Iris und Glanzpunkt,
 * Brauen, Mund, Wangenrot, Bart. Drei Lagen liegen als dünne Schalen auf dem Kopf:
 * Grundlage (fest), Augen (offen / zu / lachend), Mund (Lächeln / offen / staunend).
 * So kann die Figur blinzeln, sprechen und sich freuen, ohne dass etwas neu gezeichnet wird.
 */

/** Die Gesichts-Schale deckt diesen Ausschnitt der Kopfkugel ab (Winkel in Grad). */
export const FACE = { az: 100, top: 50, bottom: -62 } as const
const SIZE = 1024
/** Pixel pro Grad */
const PX = SIZE / (FACE.az * 2)
const PY = SIZE / (FACE.top - FACE.bottom)

/** Winkel auf dem Kopf (az: + = von vorn gesehen rechts, el: + = oben) → Pixel */
const X = (az: number) => (az + FACE.az) * PX
const Y = (el: number) => (FACE.top - el) * PY

export type EyeState = 'offen' | 'zu' | 'froh' | 'gross'
export type MouthState = 'laecheln' | 'offen' | 'oh' | 'grinsen'

export interface FaceSet {
  base: THREE.CanvasTexture
  eyes: Record<EyeState, THREE.CanvasTexture>
  mouth: Record<MouthState, THREE.CanvasTexture>
}

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d')!
  g.lineCap = 'round'
  g.lineJoin = 'round'
  return [c, g]
}

/** Kantenlänge der fertigen Textur; gezeichnet wird immer auf SIZE und dann verkleinert */
let OUT = SIZE

function finish(c: HTMLCanvasElement) {
  let src = c
  if (OUT !== SIZE) {
    src = document.createElement('canvas')
    src.width = src.height = OUT
    const g = src.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(c, 0, 0, OUT, OUT)
    // die große Zeichenfläche gleich freigeben (Handys haben wenig Canvas-Speicher)
    c.width = c.height = 0
  }
  const t = new THREE.CanvasTexture(src)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const shade = (hex: string, f: number) => {
  const c = new THREE.Color(hex)
  c.multiplyScalar(f)
  return '#' + c.getHexString()
}
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()
const rgba = (hex: string, a: number) => {
  const c = new THREE.Color(hex)
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`
}

/** weicher Farbfleck */
function blob(g: CanvasRenderingContext2D, az: number, el: number, raz: number, rel: number, color: string, alpha: number) {
  const x = X(az)
  const y = Y(el)
  const rx = raz * PX
  const ry = rel * PY
  g.save()
  g.translate(x, y)
  g.scale(1, ry / rx)
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  gr.addColorStop(0, rgba(color, alpha))
  gr.addColorStop(0.55, rgba(color, alpha * 0.7))
  gr.addColorStop(1, rgba(color, 0))
  g.fillStyle = gr
  g.beginPath()
  g.arc(0, 0, rx, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

// ---------------------------------------------------------------- Grundlage

function drawBase(look: Look) {
  const [c, g] = canvas()
  const skin = look.haut
  const beard = look.bartFarbe ?? look.haare

  // Bart: kurzer Vollbart, weich auslaufend, mit feinen Stoppeln
  if (look.bart) {
    const [bc, bg] = canvas()
    bg.fillStyle = beard
    bg.beginPath()
    // von der Kotelette links über Wange, Kinn zur Kotelette rechts
    bg.moveTo(X(-100), Y(18))
    bg.lineTo(X(-76), Y(16))
    bg.bezierCurveTo(X(-64), Y(-6), X(-52), Y(-15), X(-34), Y(-16))
    bg.bezierCurveTo(X(-26), Y(-15), X(-22), Y(-12), X(-17), Y(-8.5))
    // Schnurrbart-Bogen
    bg.bezierCurveTo(X(-10), Y(-5.5), X(10), Y(-5.5), X(17), Y(-8.5))
    bg.bezierCurveTo(X(22), Y(-12), X(26), Y(-15), X(34), Y(-13))
    bg.bezierCurveTo(X(52), Y(-15), X(64), Y(-6), X(76), Y(16))
    bg.lineTo(X(100), Y(18))
    bg.lineTo(X(100), Y(-62))
    bg.lineTo(X(-100), Y(-62))
    bg.closePath()
    bg.fill()
    // Mundpartie freilassen
    bg.globalCompositeOperation = 'destination-out'
    bg.beginPath()
    bg.ellipse(X(0), Y(-19.5), 15.5 * PX, 5.8 * PY, 0, 0, Math.PI * 2)
    bg.fill()
    bg.globalCompositeOperation = 'source-over'
    // Stoppeln: viele kurze Striche in hell und dunkel
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    bg.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * SIZE
      const y = Y(18) + rnd() * (SIZE - Y(18))
      bg.strokeStyle = rnd() < 0.5 ? rgba(shade(beard, 0.72), 0.5) : rgba(mix(beard, '#ffe2b8', 0.45), 0.45)
      bg.lineWidth = 2.2
      bg.beginPath()
      bg.moveTo(x, y)
      bg.lineTo(x + (rnd() - 0.5) * 5, y + 5 + rnd() * 6)
      bg.stroke()
    }
    bg.globalCompositeOperation = 'source-over'
    g.save()
    g.filter = 'blur(7px)'
    g.globalAlpha = 0.72
    g.drawImage(bc, 0, 0)
    g.restore()
    g.globalAlpha = 0.4
    g.drawImage(bc, 0, 0)
    g.globalAlpha = 1
  }

  // Wangenrot
  blob(g, -33, -4, 13, 8.5, '#ff8f8f', look.bart ? 0.3 : 0.42)
  blob(g, 33, -4, 13, 8.5, '#ff8f8f', look.bart ? 0.3 : 0.42)

  // Sommersprossen
  if (look.sommersprossen) {
    let seed = 11
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    g.fillStyle = rgba(shade(skin, 0.72), 0.5)
    for (let i = 0; i < 46; i++) {
      const az = (rnd() - 0.5) * 78
      const el = 1 - Math.abs(az) * 0.08 + (rnd() - 0.5) * 9
      if (Math.abs(az) < 6 && el < 1) continue
      g.beginPath()
      g.arc(X(az), Y(el), 1.6 + rnd() * 1.6, 0, Math.PI * 2)
      g.fill()
    }
  }

  // Lippenring: kleiner silberner Ring an der Unterlippe
  if (look.lippenring) {
    g.strokeStyle = '#8f98a3'
    g.lineWidth = 5.5
    g.beginPath()
    g.arc(X(2.6), Y(-22.6), 5.5, -0.5, Math.PI + 0.5)
    g.stroke()
    g.strokeStyle = '#f4f6f9'
    g.lineWidth = 3
    g.beginPath()
    g.arc(X(2.6), Y(-22.6), 5.5, -0.5, Math.PI + 0.5)
    g.stroke()
  }

  // Nase: weicher Schatten unter der Nasenspitze (die Spitze selbst ist eine kleine Form)
  g.strokeStyle = rgba(shade(skin, 0.7), 0.55)
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(X(-4.2), Y(-5.2))
  g.quadraticCurveTo(X(0), Y(-7.6), X(4.2), Y(-5.2))
  g.stroke()

  // Augenbrauen
  const brow = look.brauen ?? shade(look.haare, 0.72)
  g.strokeStyle = brow
  for (const sd of [-1, 1]) {
    g.lineWidth = look.bart ? 9.5 : 7
    g.beginPath()
    g.moveTo(X(sd * 10.5), Y(25.2))
    g.quadraticCurveTo(X(sd * 20), Y(29.2), X(sd * 31), Y(25.4))
    g.stroke()
  }
  return finish(c)
}

// ---------------------------------------------------------------- Augen

function drawEyes(look: Look, state: EyeState) {
  const [c, g] = canvas()
  const iris = look.augen ?? '#6b4a2f'
  const lash = '#3a2a22'
  const fem = !look.bart
  for (const sd of [-1, 1]) {
    const cx = X(sd * 20.5)
    const cy = Y(11.5)
    const w = 9.6 * PX
    const h = (state === 'gross' ? 12.6 : 11.2) * PY
    if (state === 'zu' || state === 'froh') {
      // geschlossenes Auge: Bogen nach unten (zu) oder nach oben (lachend)
      g.strokeStyle = lash
      g.lineWidth = 9
      g.beginPath()
      if (state === 'zu') {
        g.moveTo(cx - w, cy + 2)
        g.quadraticCurveTo(cx, cy + h * 0.5, cx + w, cy + 2)
      } else {
        g.moveTo(cx - w, cy + h * 0.22)
        g.quadraticCurveTo(cx, cy - h * 0.62, cx + w, cy + h * 0.22)
      }
      g.stroke()
      if (fem) {
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(cx + sd * w, cy + (state === 'zu' ? 2 : h * 0.22))
        g.lineTo(cx + sd * (w + 9), cy + (state === 'zu' ? -4 : h * 0.22 + 8))
        g.stroke()
      }
      continue
    }
    // Augapfel
    g.save()
    g.beginPath()
    g.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2)
    g.fillStyle = '#fffdf8'
    g.fill()
    g.clip()
    // Schatten vom Oberlid
    g.fillStyle = 'rgba(120,90,80,0.18)'
    g.fillRect(cx - w, cy - h, w * 2, h * 0.42)
    // Iris und Pupille, leicht zur Mitte schauend
    const ix = cx - sd * 1.2 * PX
    const iy = cy + 0.8 * PY
    const ir = 7.5 * PX
    const gr = g.createRadialGradient(ix, iy + ir * 0.35, ir * 0.15, ix, iy, ir)
    gr.addColorStop(0, mix(iris, '#ffffff', 0.32))
    gr.addColorStop(0.62, iris)
    gr.addColorStop(1, shade(iris, 0.5))
    g.fillStyle = gr
    g.beginPath()
    g.ellipse(ix, iy, ir, ir * (PY / PX) * 1.08, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#241812'
    g.beginPath()
    g.ellipse(ix, iy, ir * 0.5, ir * 0.5 * (PY / PX) * 1.08, 0, 0, Math.PI * 2)
    g.fill()
    // Glanzpunkte
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.ellipse(ix + 2.6 * PX, iy - 3.4 * PY, 2.5 * PX, 2.7 * PY, 0, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.ellipse(ix - 2.9 * PX, iy + 3.2 * PY, 1.2 * PX, 1.3 * PY, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
    // Lidstrich oben, kräftig; unten ganz fein
    g.strokeStyle = lash
    g.lineWidth = fem ? 9 : 8
    g.beginPath()
    g.ellipse(cx, cy, w, h, 0, Math.PI * 1.05, Math.PI * 1.95)
    g.stroke()
    g.strokeStyle = rgba(lash, 0.3)
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(cx, cy, w, h, 0, Math.PI * 0.2, Math.PI * 0.8)
    g.stroke()
    if (fem) {
      // Wimpern außen
      g.strokeStyle = lash
      g.lineWidth = 5
      for (const [dx, dy, lx, ly] of [
        [0.93, -0.36, 10, -7],
        [0.7, -0.7, 7, -10],
      ]) {
        g.beginPath()
        g.moveTo(cx + sd * w * dx, cy + h * dy)
        g.lineTo(cx + sd * (w * dx + lx), cy + h * dy + ly)
        g.stroke()
      }
    }
    // Lidfalte
    g.strokeStyle = rgba(shade(look.haut, 0.68), 0.5)
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(cx, cy - 2.2 * PY, w * 0.95, h, 0, Math.PI * 1.2, Math.PI * 1.8)
    g.stroke()
  }
  return finish(c)
}

// ---------------------------------------------------------------- Mund

function drawMouth(look: Look, state: MouthState) {
  const [c, g] = canvas()
  const lip = look.bart ? '#b8695a' : '#d9756c'
  const line = '#7a3b32'
  const cx = X(0)
  const cy = Y(-19.5)
  const w = (state === 'grinsen' ? 13 : 11) * PX
  if (state === 'laecheln') {
    g.strokeStyle = line
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(cx - w, cy - 5)
    g.quadraticCurveTo(cx, cy + 15, cx + w, cy - 5)
    g.stroke()
    // Unterlippe angedeutet
    g.strokeStyle = rgba(lip, 0.55)
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(cx - w * 0.45, cy + 15)
    g.quadraticCurveTo(cx, cy + 20, cx + w * 0.45, cy + 15)
    g.stroke()
  } else if (state === 'oh') {
    g.fillStyle = '#7a2f35'
    g.strokeStyle = line
    g.lineWidth = 5
    g.beginPath()
    g.ellipse(cx, cy + 4, 4.6 * PX, 5 * PY, 0, 0, Math.PI * 2)
    g.fill()
    g.stroke()
  } else {
    // offener, lachender Mund mit Zähnen und Zunge
    const d = state === 'grinsen' ? 26 : 20
    g.save()
    g.beginPath()
    g.moveTo(cx - w, cy - 6)
    g.quadraticCurveTo(cx, cy + 1, cx + w, cy - 6)
    g.quadraticCurveTo(cx + w * 0.72, cy + d, cx, cy + d + 2)
    g.quadraticCurveTo(cx - w * 0.72, cy + d, cx - w, cy - 6)
    g.closePath()
    g.fillStyle = '#7a2f35'
    g.fill()
    g.clip()
    g.fillStyle = '#fffaf2'
    g.fillRect(cx - w, cy - 8, w * 2, 12)
    g.fillStyle = '#f0808a'
    g.beginPath()
    g.ellipse(cx, cy + d + 4, w * 0.55, 11, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
    g.strokeStyle = line
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(cx - w, cy - 6)
    g.quadraticCurveTo(cx, cy + 1, cx + w, cy - 6)
    g.quadraticCurveTo(cx + w * 0.72, cy + d, cx, cy + d + 2)
    g.quadraticCurveTo(cx - w * 0.72, cy + d, cx - w, cy - 6)
    g.stroke()
  }
  // Grübchen
  g.strokeStyle = rgba(line, 0.45)
  g.lineWidth = 4
  for (const sd of [-1, 1]) {
    g.beginPath()
    g.moveTo(cx + sd * (w + 5), cy - 11)
    g.quadraticCurveTo(cx + sd * (w + 9), cy - 5, cx + sd * (w + 4), cy + 1)
    g.stroke()
  }
  return finish(c)
}

const sets = new Map<string, FaceSet>()

/** Gesichts-Lagen einer Figur. `size`: Kantenlänge der Texturen (Hauptfiguren 768, Freunde 512). */
export function faceSet(look: Look, size = 768): FaceSet {
  const key = size + JSON.stringify(look)
  let s = sets.get(key)
  if (!s) {
    OUT = size
    s = {
      base: drawBase(look),
      eyes: { offen: drawEyes(look, 'offen'), zu: drawEyes(look, 'zu'), froh: drawEyes(look, 'froh'), gross: drawEyes(look, 'gross') },
      mouth: { laecheln: drawMouth(look, 'laecheln'), offen: drawMouth(look, 'offen'), oh: drawMouth(look, 'oh'), grinsen: drawMouth(look, 'grinsen') },
    }
    OUT = SIZE
    sets.set(key, s)
  }
  return s
}

const combos = new Map<string, THREE.CanvasTexture>()

/**
 * Ein fertiges Gesicht aus allen drei Lagen auf einer Textur – für Figuren im Hintergrund:
 * ein Netz statt drei. Entsteht erst, wenn der Ausdruck gebraucht wird.
 */
export function faceCombo(look: Look, eyes: EyeState, mouth: MouthState, size = 512) {
  const key = size + eyes + mouth + JSON.stringify(look)
  let t = combos.get(key)
  if (!t) {
    const set = faceSet(look, size)
    const c = document.createElement('canvas')
    c.width = c.height = size
    const g = c.getContext('2d')!
    for (const layer of [set.base, set.eyes[eyes], set.mouth[mouth]]) g.drawImage(layer.image as HTMLCanvasElement, 0, 0)
    t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    combos.set(key, t)
  }
  return t
}

/**
 * Kugelausschnitt für die Gesichts-Lagen: liegt hauchdünn über dem Kopf.
 * u läuft von links nach rechts, v von unten nach oben – passend zu den Zeichnungen.
 */
export function facePatch(radius: number, w = 40, h = 28) {
  const d = Math.PI / 180
  // three: phi 0 liegt bei -x, vorn (+z) ist phi = 90°
  const g = new THREE.SphereGeometry(radius, w, h, (90 - FACE.az) * d, FACE.az * 2 * d, (90 - FACE.top) * d, (FACE.top - FACE.bottom) * d)
  // u spiegeln: in der Zeichnung soll +az (von vorn gesehen rechts = +x) rechts sein
  const uv = g.getAttribute('uv')
  const pos = g.getAttribute('position')
  for (let i = 0; i < uv.count; i++) {
    const az = Math.atan2(pos.getX(i), pos.getZ(i)) / d
    const el = Math.asin(THREE.MathUtils.clamp(pos.getY(i) / radius, -1, 1)) / d
    uv.setXY(i, (az + FACE.az) / (FACE.az * 2), (el - FACE.bottom) / (FACE.top - FACE.bottom))
  }
  return g
}
