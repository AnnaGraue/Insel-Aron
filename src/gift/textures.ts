import * as THREE from 'three'

/**
 * Gemalte Oberflächen: Laub, Rinde, Schindeln, Holzbretter, Mauersteine und die Feinstruktur
 * des Bodens. Alles wird beim Start auf kleine Leinwände gezeichnet (keine Bilddateien) und
 * kachelt nahtlos. Die Bilder sind hell und fast farblos – die Farbe kommt vom Material.
 */

function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const grey = (v: number, a = 1) => `rgba(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)},${a})`

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

/** zeichnet etwas so, dass es über die Ränder hinweg nahtlos weitergeht */
function wrap(g: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, reach: number, draw: () => void) {
  for (const dx of [-w, 0, w]) {
    for (const dy of [-h, 0, h]) {
      if (x + dx < -reach || x + dx > w + reach || y + dy < -reach || y + dy > h + reach) continue
      g.save()
      g.translate(x + dx, y + dy)
      draw()
      g.restore()
    }
  }
}

function finish(c: HTMLCanvasElement, repeatX = 1, repeatY = 1, color = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeatX, repeatY)
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = 4
  return t
}

const cache = new Map<string, THREE.Texture>()
function once(key: string, make: () => THREE.Texture) {
  let t = cache.get(key)
  if (!t) cache.set(key, (t = make()))
  return t
}

/** Laub: viele überlappende Blätter mit Mittelrippe, dunkle Lücken dazwischen */
export const leafTex = () =>
  once('leaf', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(11)
    g.fillStyle = grey(0.66)
    g.fillRect(0, 0, S, S)
    for (let i = 0; i < 230; i++) {
      const x = r() * S
      const y = r() * S
      const len = 20 + r() * 16
      const wid = len * (0.42 + r() * 0.14)
      const rot = r() * Math.PI * 2
      const v = 0.8 + r() * 0.2
      wrap(g, S, S, x, y, 40, () => {
        g.rotate(rot)
        // Schatten unter dem Blatt
        g.fillStyle = grey(0.5, 0.45)
        g.beginPath()
        g.ellipse(2, 3, len / 2, wid / 2, 0, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = grey(v)
        g.beginPath()
        g.moveTo(-len / 2, 0)
        g.quadraticCurveTo(0, -wid, len / 2, 0)
        g.quadraticCurveTo(0, wid, -len / 2, 0)
        g.fill()
        // helle obere Hälfte, Mittelrippe
        g.fillStyle = grey(1, 0.35)
        g.beginPath()
        g.moveTo(-len / 2, 0)
        g.quadraticCurveTo(0, -wid, len / 2, 0)
        g.closePath()
        g.fill()
        g.strokeStyle = grey(0.62, 0.7)
        g.lineWidth = 1.2
        g.beginPath()
        g.moveTo(-len / 2 + 2, 0)
        g.lineTo(len / 2 - 2, 0)
        g.stroke()
      })
    }
    return finish(c)
  })

/** Nadelzweige für Tannen: Fächer aus kurzen Strichen */
export const needleTex = () =>
  once('needle', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(23)
    g.fillStyle = grey(0.7)
    g.fillRect(0, 0, S, S)
    g.lineCap = 'round'
    for (let i = 0; i < 120; i++) {
      const x = r() * S
      const y = r() * S
      const v = 0.78 + r() * 0.22
      const len = 26 + r() * 14
      const lean = (r() - 0.5) * 0.5
      wrap(g, S, S, x, y, 44, () => {
        g.rotate(lean)
        g.strokeStyle = grey(0.52, 0.5)
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(1, 2)
        g.lineTo(1, len + 2)
        g.stroke()
        g.strokeStyle = grey(v)
        g.lineWidth = 2.6
        for (let k = 0; k < 7; k++) {
          const yy = (k / 6) * len
          const reach = 5 + (k / 6) * 9
          g.beginPath()
          g.moveTo(0, yy)
          g.lineTo(-reach, yy + reach * 0.7)
          g.moveTo(0, yy)
          g.lineTo(reach, yy + reach * 0.7)
          g.stroke()
        }
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(0, len)
        g.stroke()
      })
    }
    return finish(c)
  })

/** Rinde: senkrechte, leicht wellige Furchen und ein paar Astaugen */
export const barkTex = () =>
  once('bark', () => {
    const W = 128
    const H = 256
    const [c, g] = canvas(W, H)
    const r = rng(5)
    g.fillStyle = grey(0.9)
    g.fillRect(0, 0, W, H)
    for (let i = 0; i < 26; i++) {
      const x = r() * W
      const y0 = r() * H
      const len = 50 + r() * 120
      const amp = 2 + r() * 4
      const v = r() < 0.7 ? 0.62 + r() * 0.12 : 1
      wrap(g, W, H, x, y0, 180, () => {
        g.strokeStyle = grey(v, 0.75)
        g.lineWidth = 2 + r() * 2.5
        g.lineCap = 'round'
        g.beginPath()
        for (let k = 0; k <= 12; k++) {
          const yy = (k / 12) * len
          const xx = Math.sin(k * 0.9 + i) * amp
          if (k) g.lineTo(xx, yy)
          else g.moveTo(xx, yy)
        }
        g.stroke()
      })
    }
    for (let i = 0; i < 3; i++) {
      const x = r() * W
      const y = r() * H
      wrap(g, W, H, x, y, 20, () => {
        g.strokeStyle = grey(0.58, 0.9)
        g.lineWidth = 2
        g.beginPath()
        g.ellipse(0, 0, 7, 10, 0, 0, Math.PI * 2)
        g.stroke()
        g.fillStyle = grey(0.7)
        g.beginPath()
        g.ellipse(0, 0, 3, 5, 0, 0, Math.PI * 2)
        g.fill()
      })
    }
    return finish(c)
  })

/** Dachschindeln in versetzten Reihen, jede ein wenig anders hell */
export const shingleTex = () =>
  once('shingle', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(31)
    const rows = 6
    const cols = 6
    const rh = S / rows
    const cw = S / cols
    g.fillStyle = grey(0.6)
    g.fillRect(0, 0, S, S)
    // von unten nach oben malen, damit jede Reihe die darunter überlappt
    for (let j = rows; j >= -1; j--) {
      for (let i = -1; i <= cols; i++) {
        const x = i * cw + (j % 2 ? cw / 2 : 0)
        const y = j * rh
        const v = 0.82 + r() * 0.18
        g.fillStyle = grey(0.45, 0.55)
        g.beginPath()
        g.roundRect(x + 1, y + 4, cw - 2, rh * 1.35, [0, 0, cw * 0.45, cw * 0.45])
        g.fill()
        g.fillStyle = grey(v)
        g.beginPath()
        g.roundRect(x + 1.5, y, cw - 3, rh * 1.3, [0, 0, cw * 0.45, cw * 0.45])
        g.fill()
        g.fillStyle = grey(1, 0.3)
        g.beginPath()
        g.roundRect(x + 5, y + rh * 0.55, cw - 14, rh * 0.5, cw * 0.3)
        g.fill()
      }
    }
    return finish(c)
  })

/** waagrechte Holzbretter mit Fugen, Maserung und Nägeln */
export const boardTex = () =>
  once('board', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(41)
    const rows = 4
    const rh = S / rows
    g.fillStyle = grey(0.95)
    g.fillRect(0, 0, S, S)
    for (let j = 0; j < rows; j++) {
      const y = j * rh
      const grad = g.createLinearGradient(0, y, 0, y + rh)
      grad.addColorStop(0, grey(1))
      grad.addColorStop(0.82, grey(0.96))
      grad.addColorStop(0.94, grey(0.84))
      grad.addColorStop(1, grey(0.7))
      g.fillStyle = grad
      g.fillRect(0, y, S, rh)
      // Maserung
      for (let k = 0; k < 7; k++) {
        const yy = y + 6 + r() * (rh - 18)
        const x0 = r() * S
        const len = 30 + r() * 80
        g.strokeStyle = grey(0.84, 0.5)
        g.lineWidth = 1
        for (const dx of [-S, 0, S]) {
          g.beginPath()
          g.moveTo(x0 + dx, yy)
          g.quadraticCurveTo(x0 + dx + len / 2, yy + (r() - 0.5) * 5, x0 + dx + len, yy)
          g.stroke()
        }
      }
      // Stoßfuge und Nägel
      const jx = ((j * 0.37 + 0.2) % 1) * S
      g.fillStyle = grey(0.76)
      g.fillRect(jx, y + 1, 2, rh - 5)
      g.fillStyle = grey(0.66)
      for (const nx of [jx - 8, jx + 10]) {
        g.beginPath()
        g.arc(nx, y + rh * 0.3, 1.8, 0, Math.PI * 2)
        g.arc(nx, y + rh * 0.68, 1.8, 0, Math.PI * 2)
        g.fill()
      }
    }
    return finish(c)
  })

/** heller Putz: feine Körnung, ein paar weiche Flecken */
export const plasterTex = () =>
  once('plaster', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(67)
    g.fillStyle = grey(0.97)
    g.fillRect(0, 0, S, S)
    for (let i = 0; i < 26; i++) {
      const x = r() * S
      const y = r() * S
      const rad = 18 + r() * 40
      wrap(g, S, S, x, y, rad, () => {
        g.fillStyle = grey(r() < 0.5 ? 1 : 0.9, 0.16)
        g.beginPath()
        g.ellipse(0, 0, rad, rad * 0.6, 0, 0, Math.PI * 2)
        g.fill()
      })
    }
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = grey(r() < 0.5 ? 0.86 : 1, 0.5)
      g.fillRect(r() * S, r() * S, 1.6, 1.6)
    }
    return finish(c)
  })

/** Ziegelmauer im Läuferverband mit hellen Fugen */
export const brickTex = () =>
  once('brick', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(71)
    g.fillStyle = grey(1)
    g.fillRect(0, 0, S, S)
    const rows = 8
    const rh = S / rows
    const bw = S / 4
    for (let j = 0; j < rows; j++) {
      for (let i = -1; i < 5; i++) {
        const x = i * bw + (j % 2 ? bw / 2 : 0)
        g.fillStyle = grey(0.72 + r() * 0.2)
        g.beginPath()
        g.roundRect(x + 2, j * rh + 2, bw - 4, rh - 4, 3)
        g.fill()
        g.fillStyle = grey(1, 0.22)
        g.fillRect(x + 5, j * rh + 4, bw - 12, 3)
      }
    }
    return finish(c)
  })

/** Sockel aus runden Feldsteinen */
export const stoneTex = () =>
  once('stone', () => {
    const S = 256
    const [c, g] = canvas(S, S)
    const r = rng(53)
    g.fillStyle = grey(0.58)
    g.fillRect(0, 0, S, S)
    const rows = 4
    const rh = S / rows
    for (let j = 0; j < rows; j++) {
      let x = j % 2 ? -20 : 0
      while (x < S) {
        const w = 44 + r() * 34
        const v = 0.8 + r() * 0.2
        const y = j * rh
        for (const dx of [0, S]) {
          g.fillStyle = grey(v)
          g.beginPath()
          g.roundRect(x - dx + 3, y + 3, w - 6, rh - 6, 14)
          g.fill()
          g.fillStyle = grey(1, 0.35)
          g.beginPath()
          g.roundRect(x - dx + 8, y + 7, w - 22, rh * 0.3, 8)
          g.fill()
        }
        x += w
      }
    }
    return finish(c)
  })

/**
 * Feinstruktur des Bodens (5 m Kachel): Rot-Kanal = Wiese mit Dreiecks-Flicken und Halmen,
 * Grün-Kanal = feine Körnung für Sand und Wege. 0.5 heißt „unverändert“.
 */
export const groundDetailTex = () =>
  once('detail', () => {
    const S = 512
    const [ca, ga] = canvas(S, S)
    const [cb, gb] = canvas(S, S)
    const r = rng(67)
    // ---- Wiese
    ga.fillStyle = grey(0.5)
    ga.fillRect(0, 0, S, S)
    const cols = 8
    const rows = 9
    const cw = S / cols
    const rh = S / rows
    for (let j = 0; j < rows; j++) {
      for (let i = -1; i < cols; i++) {
        const x0 = i * cw + (j % 2 ? cw / 2 : 0)
        const y0 = j * rh
        for (const up of [0, 1]) {
          const v = r()
          if (v > 0.6) continue
          ga.fillStyle = v < 0.3 ? grey(0.62 + r() * 0.1, 0.9) : grey(0.4 - r() * 0.08, 0.9)
          for (const dx of [0, S]) {
            ga.beginPath()
            if (up) {
              ga.moveTo(x0 + dx + 3, y0 + 2)
              ga.lineTo(x0 + dx + cw - 3, y0 + 2)
              ga.lineTo(x0 + dx + cw / 2, y0 + rh - 3)
            } else {
              ga.moveTo(x0 + dx + cw, y0 + 3)
              ga.lineTo(x0 + dx + cw * 1.5 - 3, y0 + rh - 2)
              ga.lineTo(x0 + dx + cw / 2 + 3, y0 + rh - 2)
            }
            ga.closePath()
            ga.fill()
          }
        }
      }
    }
    ga.lineCap = 'round'
    for (let i = 0; i < 900; i++) {
      const x = r() * S
      const y = r() * S
      const light = r() < 0.5
      const h = 7 + r() * 9
      const lean = (r() - 0.5) * 8
      wrap(ga, S, S, x, y, 20, () => {
        ga.strokeStyle = light ? grey(0.68, 0.75) : grey(0.36, 0.7)
        ga.lineWidth = 1.6
        ga.beginPath()
        ga.moveTo(0, 0)
        ga.quadraticCurveTo(lean * 0.3, -h * 0.6, lean, -h)
        ga.stroke()
      })
    }
    // ---- Sand und Weg
    gb.fillStyle = grey(0.5)
    gb.fillRect(0, 0, S, S)
    for (let i = 0; i < 2600; i++) {
      const x = r() * S
      const y = r() * S
      const rad = 0.8 + r() * 2.2
      const v = r() < 0.5 ? 0.6 + r() * 0.1 : 0.4 - r() * 0.06
      wrap(gb, S, S, x, y, 6, () => {
        gb.fillStyle = grey(v, 0.85)
        gb.beginPath()
        gb.ellipse(0, 0, rad, rad * 0.75, 0, 0, Math.PI * 2)
        gb.fill()
      })
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * S
      const y = r() * S
      const len = 30 + r() * 50
      wrap(gb, S, S, x, y, 90, () => {
        gb.strokeStyle = grey(0.58, 0.5)
        gb.lineWidth = 2
        gb.beginPath()
        gb.moveTo(0, 0)
        gb.quadraticCurveTo(len / 2, 6, len, 0)
        gb.stroke()
      })
    }
    const a = ga.getImageData(0, 0, S, S)
    const b = gb.getImageData(0, 0, S, S)
    for (let i = 0; i < a.data.length; i += 4) a.data[i + 1] = b.data[i]
    ga.putImageData(a, 0, 0)
    void cb
    return finish(ca, 1, 1, false)
  })
