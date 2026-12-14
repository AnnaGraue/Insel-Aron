import * as THREE from 'three'

let heart: THREE.BufferGeometry | null = null
let star: THREE.BufferGeometry | null = null

/** kleiner, dicker Stern (Mitte im Ursprung, etwa 1 breit) */
export function starGeometry() {
  if (!star) {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5
      const r = i % 2 ? 0.24 : 0.55
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    }
    s.closePath()
    star = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 1 })
    star.translate(0, 0, -0.08)
  }
  return star
}

/** kleines, dickes Herz (Mitte im Ursprung, etwa 1 breit) */
export function heartGeometry() {
  if (!heart) {
    const s = new THREE.Shape()
    s.moveTo(0, -0.45)
    s.bezierCurveTo(-0.15, -0.3, -0.55, -0.05, -0.55, 0.22)
    s.bezierCurveTo(-0.55, 0.42, -0.4, 0.55, -0.25, 0.55)
    s.bezierCurveTo(-0.12, 0.55, -0.03, 0.47, 0, 0.36)
    s.bezierCurveTo(0.03, 0.47, 0.12, 0.55, 0.25, 0.55)
    s.bezierCurveTo(0.4, 0.55, 0.55, 0.42, 0.55, 0.22)
    s.bezierCurveTo(0.55, -0.05, 0.15, -0.3, 0, -0.45)
    heart = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 1, curveSegments: 5 })
    heart.translate(0, 0, -0.08)
  }
  return heart
}

const emoteCache = new Map<string, THREE.CanvasTexture>()

/** Gefühlszeichen über dem Kopf – selbst gezeichnet, damit es auf jedem Handy gleich aussieht */
export function emoteTexture(kind: string) {
  let t = emoteCache.get(kind)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fff8e4'
  g.strokeStyle = 'rgba(107,84,52,0.25)'
  g.lineWidth = 4
  if (kind === 'wunsch') {
    // Gedankenwolke: sie wünscht sich etwas
    const puffs: [number, number, number][] = [[40, 56, 26], [64, 40, 30], [90, 54, 26], [78, 70, 26], [50, 72, 24]]
    g.beginPath()
    for (const [x, y, r] of puffs) {
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, Math.PI * 2)
    }
    g.stroke()
    g.fill()
    for (const [x, y, r] of [[46, 104, 8], [36, 119, 5]]) {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
      g.stroke()
    }
  } else {
    g.beginPath()
    g.arc(64, 58, 50, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(50, 102)
    g.lineTo(64, 124)
    g.lineTo(78, 102)
    g.closePath()
    g.fill()
  }
  g.lineCap = 'round'
  g.lineJoin = 'round'
  if (kind === 'wunsch') {
    // kleines Herz mit Stern: ein Wunsch
    g.fillStyle = '#ff4f6d'
    g.save()
    g.translate(64, 57)
    g.scale(0.62, 0.62)
    g.translate(-64, -57)
    g.beginPath()
    g.moveTo(64, 88)
    g.bezierCurveTo(52, 76, 30, 62, 30, 46)
    g.bezierCurveTo(30, 32, 42, 26, 52, 26)
    g.bezierCurveTo(58, 26, 62, 30, 64, 36)
    g.bezierCurveTo(66, 30, 70, 26, 76, 26)
    g.bezierCurveTo(86, 26, 98, 32, 98, 46)
    g.bezierCurveTo(98, 62, 76, 76, 64, 88)
    g.fill()
    g.restore()
  } else if (kind === 'herz') {
    g.fillStyle = '#ff4f6d'
    g.beginPath()
    g.moveTo(64, 88)
    g.bezierCurveTo(52, 76, 30, 62, 30, 46)
    g.bezierCurveTo(30, 32, 42, 26, 52, 26)
    g.bezierCurveTo(58, 26, 62, 30, 64, 36)
    g.bezierCurveTo(66, 30, 70, 26, 76, 26)
    g.bezierCurveTo(86, 26, 98, 32, 98, 46)
    g.bezierCurveTo(98, 62, 76, 76, 64, 88)
    g.fill()
  } else if (kind === 'note') {
    g.fillStyle = g.strokeStyle = '#3b8fe3'
    g.lineWidth = 8
    g.beginPath()
    g.ellipse(48, 78, 13, 10, -0.4, 0, Math.PI * 2)
    g.ellipse(84, 68, 13, 10, -0.4, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.moveTo(58, 76)
    g.lineTo(58, 34)
    g.lineTo(94, 24)
    g.lineTo(94, 66)
    g.stroke()
  } else if (kind === 'lachen') {
    g.strokeStyle = '#f6a23a'
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(34, 50)
    g.lineTo(46, 38)
    g.lineTo(58, 50)
    g.moveTo(70, 50)
    g.lineTo(82, 38)
    g.lineTo(94, 50)
    g.stroke()
    g.fillStyle = '#f6a23a'
    g.beginPath()
    g.arc(64, 64, 22, 0.1 * Math.PI, 0.9 * Math.PI)
    g.closePath()
    g.fill()
  } else if (kind === 'rot') {
    g.strokeStyle = '#ff8fa6'
    g.lineWidth = 9
    for (const x of [40, 60, 80]) {
      g.beginPath()
      g.moveTo(x + 10, 40)
      g.lineTo(x - 6, 76)
      g.stroke()
    }
  } else if (kind === 'ruf') {
    // Ausrufezeichen: „Ich hab was für dich!“
    g.fillStyle = '#ff4f6d'
    g.beginPath()
    g.moveTo(54, 24)
    g.lineTo(74, 24)
    g.lineTo(69, 66)
    g.lineTo(59, 66)
    g.closePath()
    g.fill()
    g.beginPath()
    g.arc(64, 82, 8, 0, Math.PI * 2)
    g.fill()
  } else if (kind === 'hallo') {
    // kleiner Stern: jemand, den er noch nicht begrüßt hat
    g.fillStyle = '#f6a23a'
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 15 : 34
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2
      g.lineTo(64 + Math.cos(a) * r, 58 + Math.sin(a) * r)
    }
    g.closePath()
    g.fill()
  } else if (kind === 'punkte') {
    // drei Punkte: jemand erzählt gerade etwas
    g.fillStyle = '#6b5434'
    for (const x of [40, 64, 88]) {
      g.beginPath()
      g.arc(x, 58, 8, 0, Math.PI * 2)
      g.fill()
    }
  } else {
    g.fillStyle = '#6b5434'
    g.font = '700 76px Fredoka, Nunito, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('?', 64, 62)
  }
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  emoteCache.set(kind, t)
  return t
}
