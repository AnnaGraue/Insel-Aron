import * as THREE from 'three'
import { seasonUniform } from '../materials/curve'
import { runtime } from './runtime'
import { chapters, type Chapter } from './story'
import { currentChapter, searchChapter, useGift } from './store'
import { sites } from './world'

/**
 * Stimmung der Insel: Tageszeit (nach der Uhr des Handys), Jahreszeit (nach der Station,
 * die er gerade abläuft) und Wetter (wechselt über den Tag). Hier wird nur gerechnet;
 * Himmel, Licht, Wasser, Wolken und Flocken lesen die Werte aus `atmo`.
 */

export type Season = 'winter' | 'fruehling' | 'sommer' | 'herbst'
export type Weather = 'klar' | 'wolkig' | 'regen' | 'schnee'
export type Daytime = 'morgen' | 'tag' | 'abend' | 'nacht'

export const SEASON_NAME: Record<Season, string> = { winter: 'Winter', fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst' }
const WEATHER_NAME: Record<Weather, string> = { klar: 'klar', wolkig: 'Wolken', regen: 'Regen', schnee: 'Schnee' }
const DAY_NAME: Record<Daytime, string> = { morgen: 'Morgen', tag: 'Tag', abend: 'Abend', nacht: 'Nacht' }

/** Dezember bis Februar Winter, März und April Frühling, Mai bis August Sommer, danach Herbst */
export function seasonOfMonth(m: number): Season {
  if (m === 12 || m <= 2) return 'winter'
  if (m <= 4) return 'fruehling'
  if (m <= 8) return 'sommer'
  return 'herbst'
}
/** Jahreszeit einer Station: aus ihrem Datum, oder fest über `jahreszeit` im Kapitel */
export const chapterSeason = (ch: Chapter): Season => ch.jahreszeit ?? seasonOfMonth(Number(ch.datum.split('-')[1]) || 1)

// ---------------------------------------------------------------- zum Ausprobieren: ?zeit=nacht&saison=herbst&wetter=regen

const query = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
const HOURS: Record<string, number> = { morgen: 6.6, tag: 12, abend: 18.8, daemmerung: 20.4, nacht: 23.5 }
export const force: { hour: number | null; season: Season | null; weather: Weather | null } = {
  hour: query.has('zeit') ? (HOURS[query.get('zeit')!] ?? Number(query.get('zeit'))) : null,
  season: (query.get('saison') as Season | null) ?? null,
  weather: (query.get('wetter') as Weather | null) ?? null,
}

// ---------------------------------------------------------------- Tageszeit

interface Look {
  zenith: string
  middle: string
  horizon: string
  fog: string
  sun: string
  sunI: number
  hemiSky: string
  hemiGround: string
  hemiI: number
  water: string
  cloud: string
  stars: number
  glow: number
}
const NIGHT: Look = { zenith: '#0e1a3c', middle: '#1c2e5c', horizon: '#35477d', fog: '#2b3b6c', sun: '#9db7ff', sunI: 0.72, hemiSky: '#93aaf0', hemiGround: '#444a80', hemiI: 1.42, water: '#6f84c4', cloud: '#6b78a8', stars: 1, glow: 0 }
const DAWN: Look = { zenith: '#6fa6e6', middle: '#f3c9b0', horizon: '#ffd9a8', fog: '#f6d9c0', sun: '#ffd0a0', sunI: 1.15, hemiSky: '#f3e4e6', hemiGround: '#c9b6d0', hemiI: 1.85, water: '#f2e6ea', cloud: '#ffdccb', stars: 0, glow: 0.8 }
const DAY: Look = { zenith: '#58aef2', middle: '#9fd6ff', horizon: '#e3f3ff', fog: '#e3f3ff', sun: '#fff0d2', sunI: 1.45, hemiSky: '#e9f0ff', hemiGround: '#c8bde6', hemiI: 2.15, water: '#ffffff', cloud: '#ffffff', stars: 0, glow: 0 }
const GOLD: Look = { zenith: '#5b8fd8', middle: '#f7b98a', horizon: '#ffcf8f', fog: '#f8cfa0', sun: '#ffb070', sunI: 1.3, hemiSky: '#ffe6d0', hemiGround: '#c7a6c8', hemiI: 1.85, water: '#ffdccc', cloud: '#ffcdb2', stars: 0, glow: 1 }
const DUSK: Look = { zenith: '#2a3a78', middle: '#7a5c9a', horizon: '#e58a78', fog: '#8f6f9a', sun: '#c8a0d0', sunI: 0.8, hemiSky: '#b0a8e0', hemiGround: '#5a4a80', hemiI: 1.45, water: '#a39ad6', cloud: '#b08cae', stars: 0.5, glow: 0.5 }
/** Stunden → Aussehen; dazwischen wird weich überblendet */
const KEYS: [number, Look][] = [
  [0, NIGHT],
  [4.8, NIGHT],
  [6.3, DAWN],
  [8.3, DAY],
  [16.6, DAY],
  [18.6, GOLD],
  [20.3, DUSK],
  [21.6, NIGHT],
  [24, NIGHT],
]
const COLOR_KEYS = ['zenith', 'middle', 'horizon', 'fog', 'sun', 'hemiSky', 'hemiGround', 'water', 'cloud'] as const
type ColorKey = (typeof COLOR_KEYS)[number]

export function hourNow() {
  if (force.hour !== null && !Number.isNaN(force.hour)) return force.hour
  const d = new Date()
  return d.getHours() + d.getMinutes() / 60
}
/**
 * Stunde für den Himmel: Im Winter wird es früher dunkel und später hell, im Frühling und Herbst ein bisschen.
 * Sonst sähe er im Dezember abends nie die Sterne (und nie eine Sternschnuppe).
 */
export function skyHour() {
  const h = hourNow()
  if (force.hour !== null && !Number.isNaN(force.hour)) return h
  const season = seasonOfMonth(new Date().getMonth() + 1)
  const k = season === 'winter' ? 2 : season === 'sommer' ? 0 : 1
  return h >= 12 ? Math.min(23.99, h + k) : Math.max(0, h - k * 0.75)
}
export function daytime(h = skyHour()): Daytime {
  if (h < 5.5 || h >= 21) return 'nacht'
  if (h < 9) return 'morgen'
  if (h < 17.5) return 'tag'
  return 'abend'
}

// ---------------------------------------------------------------- Jahreszeit und Wetter

/** Welche Jahreszeit gilt gerade? Die der Station, die er abläuft; frei unterwegs die des Viertels, in dem er steht. */
export function seasonNow(): Season {
  if (force.season) return force.season
  const s = useGift.getState()
  const today = seasonOfMonth(new Date().getMonth() + 1)
  if (s.stage === 'intro') return chapters[0] ? chapterSeason(chapters[0]) : today
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) return chapterSeason(search)
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) return chapterSeason(ch)
  if (s.stage === 'brief') {
    // zwischen zwei Stationen bleibt es, wie es war, bis der Brief gelesen ist
    const last = chapters.filter((c) => s.done.includes(c.id)).pop()
    return last ? chapterSeason(last) : ch ? chapterSeason(ch) : today
  }
  // frei unterwegs: jedes Viertel hat seine Zeit, dazwischen ist heute
  const p = runtime.player
  for (const site of sites) if (s.done.includes(site.id) && Math.hypot(site.x - p.x, site.z - p.z) < 24) return chapterSeason(site.chapter)
  return today
}

function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return ((h >>> 0) % 10000) / 10000
}
/** Das Wetter wechselt alle drei Stunden und ist an jedem Tag anders */
export function weatherFor(season: Season, when = new Date()): Weather {
  if (force.weather) return force.weather
  const r = hash(`${when.getFullYear()}-${when.getMonth()}-${when.getDate()}-${Math.floor(when.getHours() / 3)}-${season}`)
  if (season === 'winter') return r < 0.62 ? 'schnee' : r < 0.82 ? 'klar' : 'wolkig'
  if (season === 'fruehling') return r < 0.55 ? 'klar' : r < 0.83 ? 'wolkig' : 'regen'
  if (season === 'sommer') return r < 0.72 ? 'klar' : r < 0.9 ? 'wolkig' : 'regen'
  return r < 0.42 ? 'klar' : r < 0.74 ? 'wolkig' : 'regen'
}

// ---------------------------------------------------------------- der aktuelle, weich nachgeführte Stand

const col = () => new THREE.Color()
export const atmo = {
  zenith: col(),
  middle: col(),
  horizon: col(),
  fog: col(),
  sun: col(),
  hemiSky: col(),
  hemiGround: col(),
  /** Farbe, mit der das Meer abgedunkelt oder eingefärbt wird */
  water: col(),
  cloud: col(),
  sunI: 1.45,
  hemiI: 2.15,
  stars: 0,
  glow: 0,
  /** 0 = Tag, 1 = tiefe Nacht */
  night: 0,
  fogNear: 75,
  fogFar: 160,
  /** wie viele Wolken (0…1) */
  clouds: 0.5,
  // Flocken und Tropfen (0…1)
  snow: 0,
  rain: 0,
  petals: 0,
  leaves: 0,
  fireflies: 0,
  season: 'sommer' as Season,
  weather: 'klar' as Weather,
  ready: false,
}

const a = col()
const b = col()
const grey = col()
const target = { ...atmo, zenith: col(), middle: col(), horizon: col(), fog: col(), sun: col(), hemiSky: col(), hemiGround: col(), water: col(), cloud: col() }
const seasonMix = new THREE.Vector3()
let checked = -10

/** Einmal pro Bild: Ziel bestimmen und weich dorthin gleiten */
export function updateAtmosphere(dt: number, indoor: boolean) {
  // Tageszeit
  const h = ((skyHour() % 24) + 24) % 24
  let i = 1
  while (i < KEYS.length - 1 && KEYS[i][0] <= h) i++
  const [h0, l0] = KEYS[i - 1]
  const [h1, l1] = KEYS[i]
  const t = THREE.MathUtils.smoothstep((h - h0) / (h1 - h0 || 1), 0, 1)
  for (const k of COLOR_KEYS) (target[k as ColorKey] as THREE.Color).copy(a.set(l0[k])).lerp(b.set(l1[k]), t)
  target.sunI = l0.sunI + (l1.sunI - l0.sunI) * t
  target.hemiI = l0.hemiI + (l1.hemiI - l0.hemiI) * t
  target.stars = l0.stars + (l1.stars - l0.stars) * t
  target.glow = l0.glow + (l1.glow - l0.glow) * t
  const night = 1 - THREE.MathUtils.clamp((target.hemiI - NIGHT.hemiI) / (DAY.hemiI - NIGHT.hemiI), 0, 1)

  // Jahreszeit und Wetter: nur alle halbe Sekunde neu bestimmen
  if (runtime.time - checked > 0.5 || runtime.time < checked) {
    checked = runtime.time
    atmo.season = seasonNow()
    atmo.weather = weatherFor(atmo.season)
  }
  const { season, weather } = atmo
  // Wetter färbt den Himmel
  const dull = weather === 'regen' ? 0.62 : weather === 'wolkig' ? 0.34 : weather === 'schnee' ? 0.42 : season === 'winter' ? 0.1 : 0
  if (dull > 0) {
    for (const k of ['zenith', 'middle', 'horizon', 'fog'] as const) {
      const c = target[k]
      const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15
      grey.setRGB(l * 0.92 + 0.04, l * 0.96 + 0.04, l + 0.06)
      c.lerp(grey, dull)
    }
    target.stars *= 1 - dull
    target.glow *= 1 - dull
  }
  target.sunI *= weather === 'regen' ? 0.62 : weather === 'wolkig' ? 0.82 : weather === 'schnee' ? 0.86 : 1
  target.hemiI *= weather === 'regen' ? 0.9 : 1
  target.fogNear = weather === 'regen' ? 48 : weather === 'schnee' ? 55 : 75
  target.fogFar = weather === 'regen' ? 125 : weather === 'schnee' ? 135 : 160
  target.clouds = weather === 'regen' ? 1 : weather === 'wolkig' ? 0.85 : weather === 'schnee' ? 0.7 : 0.5
  target.snow = weather === 'schnee' ? 1 : season === 'winter' ? 0.1 : 0
  target.rain = weather === 'regen' ? 1 : 0
  target.petals = season === 'fruehling' ? (weather === 'regen' ? 0.2 : 0.75) : 0
  target.leaves = season === 'herbst' ? 0.75 : 0
  target.fireflies = season !== 'winter' && weather !== 'regen' ? night : 0

  // weich nachführen (beim ersten Bild sofort)
  const k = atmo.ready ? 1 - Math.exp(-dt * 1.6) : 1
  for (const key of COLOR_KEYS) (atmo[key as ColorKey] as THREE.Color).lerp(target[key as ColorKey] as THREE.Color, k)
  for (const key of ['sunI', 'hemiI', 'stars', 'glow', 'fogNear', 'fogFar', 'clouds', 'snow', 'rain', 'petals', 'leaves', 'fireflies'] as const) atmo[key] += (target[key] - atmo[key]) * k
  atmo.night += (night - atmo.night) * k
  seasonMix.x += ((season === 'winter' ? 1 : 0) - seasonMix.x) * k
  seasonMix.y += ((season === 'herbst' ? 1 : 0) - seasonMix.y) * k
  seasonMix.z += ((season === 'fruehling' ? 1 : 0) - seasonMix.z) * k
  atmo.ready = true
  // im Haus liegt kein Schnee auf den Möbeln
  if (indoor) seasonUniform.value.set(0, 0, 0, 0)
  else seasonUniform.value.set(seasonMix.x, seasonMix.y, seasonMix.z, 0)
}

/** kurzer Text für die Anzeige oben, z. B. „Winter · Schnee · Abend“ */
export function atmoLabel() {
  const season = seasonNow()
  const w = weatherFor(season)
  return `${SEASON_NAME[season]} · ${w === 'klar' ? DAY_NAME[daytime()] : `${WEATHER_NAME[w]} · ${DAY_NAME[daytime()]}`}`
}
