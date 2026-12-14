import { useEffect, useRef } from 'react'
import { pop } from '../../audio/sound'
import { missionTarget } from '../actions'
import { G } from '../config'
import { runtime } from '../runtime'
import { allMemories, personById, spiel } from '../story'
import { currentChapter, useGift } from '../store'
import { BRIDGE, ISLETS, OAK, STONE_RING, TREASURE, bergs, groundAt, memorySpots, nature, pavings, pieces, polar, route, sampleField, seaR, sites, worldField, type Vec } from '../world'

const C = { deep: '#4fb0e6', sea: '#69c3ee', sand: '#f5e3b3', grass: '#9bd873', path: '#f6e7bd', wood: '#c98b4a', coral: '#ff4f6d', gold: '#ffd23f', text: '#6b5434', cream: '#fff8e4', blue: '#3b8fe3' }

function heart(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath()
  g.moveTo(x, y + s * 0.9)
  g.bezierCurveTo(x - s * 0.3, y + s * 0.6, x - s, y + s * 0.2, x - s, y - s * 0.3)
  g.bezierCurveTo(x - s, y - s * 0.8, x - s * 0.2, y - s * 0.9, x, y - s * 0.35)
  g.bezierCurveTo(x + s * 0.2, y - s * 0.9, x + s, y - s * 0.8, x + s, y - s * 0.3)
  g.bezierCurveTo(x + s, y + s * 0.2, x + s * 0.3, y + s * 0.6, x, y + s * 0.9)
  g.fill()
}

/** so viele Meter zeigt die große Karte vom Mittelpunkt bis zum Rand */
const EXTENT = 87
let landPic: HTMLCanvasElement | null = null
/** Land, Strand, Fluss und flaches Wasser als Bild, einmal aus der Landform berechnet */
function landImage() {
  if (landPic) return landPic
  const n = 420
  const cv = document.createElement('canvas')
  cv.width = cv.height = n
  const g = cv.getContext('2d')!
  const img = g.createImageData(n, n)
  const f = worldField()
  const put = (o: number, hex: string, shade = 1) => {
    const v = parseInt(hex.slice(1), 16)
    img.data[o] = Math.min(255, (v >> 16) * shade)
    img.data[o + 1] = Math.min(255, ((v >> 8) & 255) * shade)
    img.data[o + 2] = Math.min(255, (v & 255) * shade)
    img.data[o + 3] = 255
  }
  const step = (EXTENT * 2) / n
  for (let j = 0; j < n; j++) {
    const z = ((j + 0.5) / n - 0.5) * EXTENT * 2
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * EXTENT * 2
      const land = sampleField(f.land, f, x, z)
      const river = sampleField(f.inland, f, x, z)
      const o = (j * n + i) * 4
      if (river < 0.1 && land < 4) put(o, river < -0.9 ? '#58b7ea' : '#7fd0f2')
      else if (land < 0 && river > 1) {
        // Wiese: Licht von links oben, so bekommen Hügel und der Berg eine Form
        const slope = (groundAt(x - step, z - step) - groundAt(x + step, z + step)) / (step * 2)
        const patch = Math.sin(x * 0.21 + z * 0.13) * Math.sin(z * 0.19 - x * 0.07) * 0.035
        const rim = land > -1.6 ? 0.06 : 0
        put(o, C.grass, 1 + Math.max(-0.2, Math.min(0.2, slope * 0.55)) + patch + rim)
      } else if (land < 2.6) put(o, river <= 1 && land < 0 ? '#e9dcae' : C.sand, land > 1.7 ? 0.97 : 1)
      else if (land < 4.6) put(o, '#9fdcf5')
      else if (land < 10.5) put(o, C.sea)
    }
  }
  g.putImageData(img, 0, 0)
  landPic = cv
  return cv
}

/**
 * Zeichnet die Insel von oben (Norden oben). Dieselbe Funktion für kleine und große Karte:
 * die große zeigt alles, die kleine den Ausschnitt um ihn herum.
 */
export function drawMap(g: CanvasRenderingContext2D, size: number, big: boolean, t: number) {
  const game = useGift.getState()
  const me = game.scene === 'home' ? { x: 0, z: 1.5 } : runtime.player
  const k = big ? (size / 2 - 4) / EXTENT : size / 2 / 38
  // die kleine Karte wandert mit
  const ox = big ? 0 : me.x
  const oz = big ? 0 : me.z
  const cx = size / 2 - ox * k
  const cy = size / 2 - oz * k
  const X = (v: Vec) => cx + v.x * k
  const Y = (v: Vec) => cy + v.z * k
  g.clearRect(0, 0, size, size)
  g.save()
  g.beginPath()
  if (big) g.roundRect(0, 0, size, size, 18)
  else g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  g.clip()
  g.fillStyle = C.deep
  g.fillRect(0, 0, size, size)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(landImage(), cx - EXTENT * k, cy - EXTENT * k, EXTENT * 2 * k, EXTENT * 2 * k)
  if (big) {
    g.strokeStyle = 'rgba(255,255,255,0.55)'
    g.lineWidth = 1.5
    for (let i = 0; i < 11; i++) {
      const a = i * 0.6 + 0.35
      const w = polar(a, seaR(a, 7 + (i % 3) * 1.6))
      const wx = X(w)
      const wy = Y(w) + Math.sin(t * 1.6 + i) * 1.2
      g.beginPath()
      g.moveTo(wx - 5, wy)
      g.quadraticCurveTo(wx - 2.5, wy - 3, wx, wy)
      g.quadraticCurveTo(wx + 2.5, wy + 3, wx + 5, wy)
      g.stroke()
    }
  }

  // gepflasterte Plätze der Viertel
  g.fillStyle = '#eadfc2'
  for (const pv of pavings) {
    g.beginPath()
    g.ellipse(X(pv), Y(pv), pv.rx * k, pv.rz * k, -pv.rot, 0, Math.PI * 2)
    g.fill()
  }

  // Wege
  const O = { x: 0, z: 0 }
  g.strokeStyle = C.path
  g.lineCap = 'round'
  g.lineWidth = Math.max(2.2, G.pathHalf * 2 * k)
  g.beginPath()
  g.arc(X(O), Y(O), G.ring * k, 0, Math.PI * 2)
  g.moveTo(X(O), Y(O) + G.plaza * k)
  g.lineTo(X(O), Y(O) + G.radius * k)
  for (const s of sites) {
    const a = polar(s.phi, G.ring)
    g.moveTo(X(a), Y(a))
    g.lineTo(X(s.stand), Y(s.stand))
  }
  g.stroke()
  g.fillStyle = C.path
  g.beginPath()
  g.arc(X(O), Y(O), G.plaza * k, 0, Math.PI * 2)
  g.fill()
  // Steg und Brücke
  g.strokeStyle = C.wood
  g.lineWidth = Math.max(2.5, 2.6 * k)
  g.lineCap = 'butt'
  g.beginPath()
  g.moveTo(X(O), Y(O) + (G.radius - 1) * k)
  g.lineTo(X(O), Y(O) + (G.radius + G.dockLen) * k)
  g.moveTo(X(BRIDGE) - BRIDGE.ux * BRIDGE.half * k, Y(BRIDGE) - BRIDGE.uz * BRIDGE.half * k)
  g.lineTo(X(BRIDGE) + BRIDGE.ux * BRIDGE.half * k, Y(BRIDGE) + BRIDGE.uz * BRIDGE.half * k)
  g.stroke()
  // Leuchtturm
  {
    const x = X(ISLETS.turm)
    const y = Y(ISLETS.turm)
    const s = big ? 1 : 0.7
    g.fillStyle = '#ffffff'
    g.fillRect(x - 2.6 * s, y - 6 * s, 5.2 * s, 9 * s)
    g.fillStyle = '#e8564a'
    g.fillRect(x - 2.6 * s, y - 3 * s, 5.2 * s, 2.6 * s)
    g.beginPath()
    g.moveTo(x - 3.6 * s, y - 6 * s)
    g.lineTo(x, y - 10 * s)
    g.lineTo(x + 3.6 * s, y - 6 * s)
    g.closePath()
    g.fill()
  }

  // Bäume als kleine Tupfen
  if (big) {
    for (const [list, color, r] of [
      [nature.trees, '#5cab52', 2.5],
      [nature.pines, '#3f8f63', 2.1],
    ] as const) {
      for (const tr of list) {
        g.fillStyle = 'rgba(60,90,50,0.18)'
        g.beginPath()
        g.arc(X(tr) + 0.8, Y(tr) + 1.1, r, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = color
        g.beginPath()
        g.arc(X(tr), Y(tr), r, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  // Merkpunkte: die große Eiche und der Steinkreis
  {
    const s = big ? 1 : 0.7
    g.fillStyle = 'rgba(60,90,50,0.22)'
    g.beginPath()
    g.arc(X(OAK) + 1, Y(OAK) + 1.4, 5.4 * s, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#3f8f47'
    g.beginPath()
    g.arc(X(OAK), Y(OAK), 5.4 * s, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#6fbf5a'
    g.beginPath()
    g.arc(X(OAK) - 1.2 * s, Y(OAK) - 1.4 * s, 2.6 * s, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#8f8a80'
    for (const st of STONE_RING.stones) {
      g.beginPath()
      g.arc(X(STONE_RING) + (st.x - STONE_RING.x) * Math.max(k, 1.6 * s), Y(STONE_RING) + (st.z - STONE_RING.z) * Math.max(k, 1.6 * s), 1.5 * s, 0, Math.PI * 2)
      g.fill()
    }
  }
  // Berge der offenen Viertel: Gipfel mit Schnee
  for (const b of bergs) {
    if (!game.done.includes(b.site.id)) continue
    const x = X(b)
    const y = Y(b)
    const s = big ? 1 : 0.7
    g.fillStyle = '#7fa890'
    g.beginPath()
    g.moveTo(x - 9 * s, y + 5 * s)
    g.lineTo(x - 1 * s, y - 8 * s)
    g.lineTo(x + 9 * s, y + 5 * s)
    g.closePath()
    g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.moveTo(x - 4 * s, y - 3 * s)
    g.lineTo(x - 1 * s, y - 8 * s)
    g.lineTo(x + 2.6 * s, y - 2.6 * s)
    g.lineTo(x - 0.6 * s, y - 4.2 * s)
    g.closePath()
    g.fill()
  }
  // Herzinsel
  g.fillStyle = 'rgba(255,79,109,0.85)'
  heart(g, X(ISLETS.herz), Y(ISLETS.herz), big ? 5 : 3.5)
  // Schatzsuche: Truhe und X erscheinen, sobald er die Truhe entdeckt hat
  if (game.notes.includes('truhe') || game.notes.includes('schluessel')) {
    const c = TREASURE.chest
    g.fillStyle = '#a8713f'
    g.fillRect(X(c) - 4.5, Y(c) - 2, 9, 5.5)
    g.fillStyle = C.gold
    g.fillRect(X(c) - 4.5, Y(c) - 3.6, 9, 2.4)
    if (!game.notes.includes('schluessel')) {
      const m = TREASURE.mark
      const r = (big ? 5 : 3.6) + Math.sin(t * 4) * 0.6
      g.strokeStyle = '#ffffff'
      g.lineCap = 'round'
      for (const [w, col] of [
        [5.2, '#ffffff'],
        [2.8, '#e8564a'],
      ] as const) {
        g.lineWidth = w
        g.strokeStyle = col
        g.beginPath()
        g.moveTo(X(m) - r, Y(m) - r)
        g.lineTo(X(m) + r, Y(m) + r)
        g.moveTo(X(m) + r, Y(m) - r)
        g.lineTo(X(m) - r, Y(m) + r)
        g.stroke()
      }
    }
  }

  // Weg zum Ziel
  const target = missionTarget()
  if (target) {
    g.strokeStyle = C.coral
    g.lineWidth = big ? 3 : 2
    g.lineCap = 'round'
    g.setLineDash(big ? [1, 8] : [1, 5])
    g.lineDashOffset = -t * 10
    g.beginPath()
    g.moveTo(X(runtime.player), Y(runtime.player))
    for (const p of route(runtime.player, target)) g.lineTo(X(p), Y(p))
    g.stroke()
    g.setLineDash([])
  }

  // Zuhause
  const hs = big ? 9 : 5.5
  const hx = X(O)
  const hy = Y(O)
  g.fillStyle = '#fbeed3'
  g.fillRect(hx - hs * 0.8, hy - hs * 0.2, hs * 1.6, hs * 1.1)
  g.fillStyle = '#e8564a'
  g.beginPath()
  g.moveTo(hx - hs * 1.15, hy - hs * 0.15)
  g.lineTo(hx, hy - hs * 1.2)
  g.lineTo(hx + hs * 1.15, hy - hs * 0.15)
  g.closePath()
  g.fill()

  // Wahrzeichen und Boote der offenen Viertel
  if (big) {
    for (const pc of pieces) {
      if (!game.done.includes(pc.site.id)) continue
      const x = X(pc)
      const y = Y(pc)
      if (pc.kind.startsWith('segelboot')) {
        g.fillStyle = '#ffffff'
        g.beginPath()
        g.moveTo(x, y - 7)
        g.lineTo(x + 5, y + 2)
        g.lineTo(x - 1, y + 2)
        g.closePath()
        g.fill()
        g.fillStyle = C.wood
        g.fillRect(x - 4.5, y + 2.5, 9.5, 2.4)
      } else if (pc.kind === 'tannenbaum') {
        g.fillStyle = '#3f9a5c'
        g.beginPath()
        g.moveTo(x, y - 7)
        g.lineTo(x + 4.5, y + 3)
        g.lineTo(x - 4.5, y + 3)
        g.closePath()
        g.fill()
        g.fillStyle = C.gold
        g.beginPath()
        g.arc(x, y - 7, 1.6, 0, Math.PI * 2)
        g.fill()
      } else if (pc.kind.startsWith('marktstand')) {
        g.fillStyle = '#e8564a'
        g.fillRect(x - 4, y - 3, 8, 3.2)
        g.fillStyle = C.cream
        g.fillRect(x - 4, y + 0.2, 8, 2.6)
      } else if (pc.kind === 'fernsehturm' || pc.kind === 'wasserturm' || pc.kind === 'maibaum' || pc.kind === 'pavillon' || pc.kind === 'fontaene') {
        g.fillStyle = pc.kind === 'fontaene' ? '#bfe8fb' : pc.kind === 'maibaum' ? '#4d8fd1' : '#c9ced6'
        g.strokeStyle = '#8f8778'
        g.lineWidth = 1.2
        g.beginPath()
        g.arc(x, y, pc.kind === 'pavillon' ? 4.5 : 3.2, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      }
    }
  }

  // Erinnerungen: golden, solange sie noch zu finden sind
  for (const m of memorySpots) {
    if (!game.done.includes(m.site.id)) continue
    const found = game.hearts.includes(m.key)
    if (!big && found) continue
    const at = m.inside ? m.site.door : m
    const x = X(at)
    const y = Y(at)
    if (found) {
      g.fillStyle = C.coral
      heart(g, x, y, 3.4)
    } else {
      const r = (big ? 4.6 : 2.8) + Math.sin(t * 4 + m.x) * 0.7
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.arc(x, y, r + 1.4, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = C.gold
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
  }

  // Häuschen
  const next = currentChapter(game)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const s of sites) {
    const open = game.done.includes(s.id)
    const x = X(s)
    const y = Y(s)
    const r = big ? 9.5 : 6
    if (next?.id === s.id && game.stage === 'weg') {
      g.strokeStyle = C.gold
      g.lineWidth = big ? 4 : 3
      g.beginPath()
      g.arc(x, y, r + 3 + Math.sin(t * 4) * 2, 0, Math.PI * 2)
      g.stroke()
    }
    g.fillStyle = open ? C.cream : '#d8d2c2'
    g.strokeStyle = open ? C.coral : '#b9b1a0'
    g.lineWidth = big ? 2.5 : 1.5
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    if (open) {
      // kleines Haus in den Farben des Viertels
      const u = r * 0.58
      g.fillStyle = s.q.wall
      g.fillRect(x - u * 0.72, y - u * 0.1, u * 1.44, u * 0.95)
      g.fillStyle = s.q.roof
      g.beginPath()
      g.moveTo(x - u, y - u * 0.05)
      g.lineTo(x, y - u * 0.95)
      g.lineTo(x + u, y - u * 0.05)
      g.closePath()
      g.fill()
      g.fillStyle = C.coral
      heart(g, x, y + u * 0.42, u * 0.3)
    } else {
      g.fillStyle = '#8f8778'
      g.font = `700 ${big ? 14 : 9}px Fredoka, sans-serif`
      g.fillText('?', x, y + 0.5)
    }
  }

  // Freunde, die schon auf der Insel sind
  if (big) {
    for (const [id, n] of Object.entries(runtime.npcs)) {
      if (!n.shown) continue
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.arc(X(n), Y(n), 4.2, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = personById.get(id)?.look.oberteil ?? '#8fd16a'
      g.beginPath()
      g.arc(X(n), Y(n), 2.9, 0, Math.PI * 2)
      g.fill()
    }
  }
  // Anna
  if (game.scene === 'island' || big) {
    const a = runtime.anna
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(X(a), Y(a), big ? 7 : 4.6, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = C.coral
    g.beginPath()
    g.arc(X(a), Y(a), big ? 5 : 3.2, 0, Math.PI * 2)
    g.fill()
    if (big) {
      g.font = '800 11px Nunito, sans-serif'
      g.fillStyle = C.coral
      g.fillText(spiel.anna.name, X(a), Y(a) - 14)
    }
  }
  // Ortsschilder: ganz oben und nach außen ins Wasser versetzt
  if (big) {
    for (const s of sites) {
      if (!game.done.includes(s.id)) continue
      const name = s.chapter.ort || s.chapter.titel
      g.font = '800 12px Nunito, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const w = g.measureText(name).width + 16
      const lx = Math.min(size - w / 2 - 4, Math.max(w / 2 + 4, X(s)))
      const ly = Math.min(size - 14, Math.max(14, Y(s) + (s.z > 0 ? 23 : -23)))
      g.fillStyle = C.cream
      g.strokeStyle = '#ff8a3d'
      g.lineWidth = 1.8
      g.beginPath()
      g.roundRect(lx - w / 2, ly - 10, w, 20, 10)
      g.fill()
      g.stroke()
      g.fillStyle = C.text
      g.fillText(name, lx, ly + 0.5)
    }
    // Vorfreude-Orte in der Ferne: kleiner und blasser, weil dort noch nichts zu tun ist
    for (const o of spiel.vorfreude.orte) {
      const c = ISLETS[o.id as keyof typeof ISLETS]
      if (!c) continue
      g.font = '700 10.5px Nunito, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const w = g.measureText(o.name).width + 12
      // im Norden neben die Insel (darunter stehen schon die Namen der Orte), im Süden darüber
      const north = c.z < 0
      const lx = Math.min(size - w / 2 - 4, Math.max(w / 2 + 4, X(c) - (north ? w / 2 + 13 : 0)))
      const ly = Math.min(size - 11, Math.max(11, Y(c) + (north ? 0 : -17)))
      g.globalAlpha = 0.9
      g.fillStyle = C.cream
      g.strokeStyle = '#c9b79a'
      g.lineWidth = 1.2
      g.beginPath()
      g.roundRect(lx - w / 2, ly - 8, w, 16, 8)
      g.fill()
      g.stroke()
      g.fillStyle = C.text
      g.fillText(o.name, lx, ly + 0.5)
      g.globalAlpha = 1
    }
  }
  // er selbst: Pfeil in Blickrichtung
  const p = me
  const yaw = game.scene === 'home' ? 0 : runtime.playerYaw
  g.save()
  g.translate(X(p), Y(p))
  g.rotate(Math.atan2(Math.sin(yaw), -Math.cos(yaw)))
  const a = big ? 9 : 6
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(0, -a - 2.5)
  g.lineTo(a * 0.8 + 2, a * 0.75 + 2)
  g.lineTo(0, a * 0.3 + 1)
  g.lineTo(-a * 0.8 - 2, a * 0.75 + 2)
  g.closePath()
  g.fill()
  g.fillStyle = C.blue
  g.beginPath()
  g.moveTo(0, -a)
  g.lineTo(a * 0.8, a * 0.75)
  g.lineTo(0, a * 0.3)
  g.lineTo(-a * 0.8, a * 0.75)
  g.closePath()
  g.fill()
  g.restore()
  g.restore()
}

function useMapCanvas(size: number, big: boolean, fps: number) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    c.width = size * dpr
    c.height = size * dpr
    const g = c.getContext('2d')
    if (!g) return
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 1000 / fps) return
      last = now
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawMap(g, size, big, now / 1000)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [size, big, fps])
  return ref
}

/** Kleine runde Karte oben rechts; antippen öffnet die große */
export function MiniMap() {
  const ref = useMapCanvas(96, false, 12)
  return (
    <button
      className="minimap"
      aria-label="Karte öffnen"
      onClick={() => {
        pop(1.2)
        useGift.getState().markHint('karte')
        useGift.setState({ mapOpen: true })
      }}
    >
      <canvas ref={ref} style={{ width: 96, height: 96 }} />
    </button>
  )
}

export function BigMap() {
  const open = useGift((s) => s.mapOpen)
  if (!open) return null
  return <BigMapSheet />
}

function BigMapSheet() {
  const size = Math.min(340, typeof window !== 'undefined' ? window.innerWidth - 48 : 340)
  const ref = useMapCanvas(size, true, 30)
  const done = useGift((s) => s.done.length)
  const found = useGift((s) => s.hearts.filter((h) => h.startsWith('er:')).length)
  const close = () => {
    pop(0.9)
    useGift.setState({ mapOpen: false })
  }
  return (
    <div className="sheet-layer map-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet map-sheet">
        <div className="nameplate">{spiel.titel}</div>
        <canvas ref={ref} className="map-canvas" style={{ width: size, height: size }} />
        <div className="map-legend">
          <span>
            <i className="dot me" /> Du
          </span>
          <span>
            <i className="dot anna" /> {spiel.anna.name}
          </span>
          <span>
            <i className="dot open" /> {done} von {sites.length} Orten
          </span>
          <span>
            <i className="dot mem" /> {found} von {allMemories.length} Erinnerungen
          </span>
        </div>
        <button className="sheet-close" onClick={close}>
          Zurück
        </button>
      </div>
    </div>
  )
}
