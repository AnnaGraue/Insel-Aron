import type { ReactNode } from 'react'
import { DUO } from '../store'
import { Icon } from './Icons'

/** ein Stern um den Nullpunkt, etwa 15 breit */
const HEART = 'M0.0 -7.2L1.8 -2.5L6.8 -2.2L2.9 1.0L4.2 5.8L0.0 3.1L-4.2 5.8L-2.9 1.0L-6.8 -2.2L-1.8 -2.5Z'

const Heart = ({ x, y, s = 1, rot = 0, fill = '#ffd23f', stroke }: { x: number; y: number; s?: number; rot?: number; fill?: string; stroke?: string }) => (
  <path d={HEART} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} fill={fill} stroke={stroke} strokeWidth={stroke ? 1.2 / s : 0} strokeLinejoin="round" />
)

/** Farben der zwölf Level: heller Rand, satter Grund */
export const LEVEL_COLORS: [string, string, string][] = [
  ['#dff7d5', '#9bdc82', '#4f9a3d'],
  ['#dcefff', '#8cc4f5', '#3b7fc4'],
  ['#d6f3f1', '#7fd3cc', '#2f8f8a'],
  ['#ffedd0', '#ffbf73', '#d9822b'],
  ['#e6e9f2', '#9aa6c4', '#3f4a5e'],
  ['#ffe3e0', '#ff8a7a', '#d9534a'],
  ['#e9f7d0', '#b9e46a', '#6fa31f'],
  ['#ffe3ea', '#ff9db0', '#e0486a'],
  ['#fff6c9', '#ffd23f', '#d99a00'],
  ['#ece0ff', '#c69bff', '#7a4fd6'],
  ['#ffe9c7', '#ffb347', '#c76b00'],
  ['#fff1b8', '#ffd23f', '#b8860b'],
]

/** das Bild in der Mitte: 0 Keimling, 1 Schmetterlinge, 2 zwei Tassen, 3 Häuschen, 4 zwei Herzen */
const ART: ReactNode[] = [
  // Neugier: ein Keimling schaut aus der Erde
  <g key="0">
    <ellipse cx="32" cy="47" rx="15" ry="5.5" fill="#b9814d" />
    <ellipse cx="32" cy="45.6" rx="12" ry="3.6" fill="#cf9a62" />
    <path d="M32 45.5C32 38 31 33 32.5 27" fill="none" stroke="#3f8f3a" strokeWidth="3" strokeLinecap="round" />
    <path d="M32 31C25 31 20.5 27 20 20.500000000000004 27 20.5 31.5 24.5 32 31Z" fill="#5fb850" />
    <path d="M32.5 28C39 27.500000000000004 43.5 23.5 44 17 37.5 17.5 33 21.5 32.5 28Z" fill="#7bcf63" />
    <Heart x={32} y={13} s={0.62} />
    <circle cx="22" cy="12.5" r="1.3" fill="#fff" />
    <circle cx="45.5" cy="11" r="1" fill="#fff" />
  </g>,
  // Kribbeln: Schmetterlinge im Bauch
  <g key="1">
    <path d="M14 46C20 40 23 44 27 38" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.5 4" />
    <g transform="translate(35 29) rotate(-14)">
      <Heart x={-6.2} y={-1} s={0.95} rot={-28} fill="#ff4f6d" />
      <Heart x={6.2} y={-1} s={0.95} rot={28} fill="#ff4f6d" />
      <Heart x={-4.6} y={6.4} s={0.5} rot={-150} fill="#ffd23f" />
      <Heart x={4.6} y={6.4} s={0.5} rot={150} fill="#ffd23f" />
      <rect x="-1.1" y="-6" width="2.2" height="14" rx="1.1" fill="#6b5434" />
      <path d="M-0.5-6C-1.500000000000001-9-3-10-4.5-10.5M0.5-6C1.5-9 3-10 4.5-10.5" fill="none" stroke="#6b5434" strokeWidth="1.1" strokeLinecap="round" />
    </g>
    <g transform="translate(19 20) rotate(18) scale(0.52)">
      <Heart x={-6.2} y={-1} s={0.95} rot={-28} fill="#fff" />
      <Heart x={6.2} y={-1} s={0.95} rot={28} fill="#fff" />
      <rect x="-1.1" y="-6" width="2.2" height="13" rx="1.1" fill="#6b5434" />
    </g>
    <circle cx="48" cy="46" r="1.4" fill="#fff" />
    <circle cx="14.5" cy="33" r="1.1" fill="#fff" />
  </g>,
  // Vertraut: zwei Tassen, der Dampf wird ein Herz
  <g key="2">
    <path d="M26 24C24 21 28 19.5 26 16.5M38 24C40 21 36 19.5 38 16.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    <Heart x={32} y={13.5} s={0.6} />
    <path d="M12.5 29H30V40C30 44.5 26.5 47.5 21.2 47.5 16 47.5 12.5 44.5 12.5 40Z" fill="#fffdf5" />
    <path d="M12.5 33.5C8 33 6.5 41 12.8 41.5" fill="none" stroke="#fffdf5" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M34 29H51.5V40C51.5 44.5 48 47.5 42.8 47.5 37.5 47.5 34 44.5 34 40Z" fill="#ff6f88" />
    <path d="M51.5 33.5C56 33 57.5 41 51.2 41.5" fill="none" stroke="#ff6f88" strokeWidth="2.6" strokeLinecap="round" />
    <ellipse cx="21.2" cy="29.6" rx="7.4" ry="1.8" fill="#9a6238" />
    <ellipse cx="42.8" cy="29.6" rx="7.4" ry="1.8" fill="#9a6238" />
    <Heart x={21.2} y={39} s={0.42} fill="#ff9db0" />
    <Heart x={42.8} y={39} s={0.42} fill="#fff" />
  </g>,
  // Zuhause: ein Häuschen mit Herz im Rauch
  <g key="3">
    <ellipse cx="32" cy="49" rx="19" ry="4.5" fill="#8fd16a" />
    <rect x="40" y="15" width="5" height="10" rx="1" fill="#c98b4a" />
    <Heart x={46.5} y={9.5} s={0.5} fill="#fff" />
    <circle cx="43.5" cy="12.5" r="1.2" fill="#fff" />
    <rect x="18" y="30" width="28" height="19" rx="2.5" fill="#fffdf5" />
    <path d="M13.5 32 32 15.5 50.5 32Z" fill="#ff5f7a" stroke="#ff5f7a" strokeWidth="3" strokeLinejoin="round" />
    <rect x="28" y="38" width="8" height="11" rx="2" fill="#c98b4a" />
    <circle cx="34" cy="44" r="0.9" fill="#ffd23f" />
    <rect x="20.5" y="35" width="5.5" height="5.5" rx="1.2" fill="#ffd23f" />
    <rect x="38" y="35" width="5.5" height="5.5" rx="1.2" fill="#ffd23f" />
    <Heart x={32} y={26.5} s={0.36} fill="#fff" />
  </g>,
  // Wir: zwei Herzen, eng beieinander
  <g key="4">
    <Heart x={25.5} y={31} s={2} rot={-12} fill="#ff4f6d" stroke="#fff" />
    <Heart x={39.5} y={34.5} s={1.6} rot={12} fill="#ff8aa0" stroke="#fff" />
    <path d="M20 24.500000000000004C21 21.5 23.5 20 26 20.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
    <path d="M46 14.5 47 17.5 50 18.5 47 19.5 46 22.5 45 19.5 42 18.5 45 17.5Z" fill="#fff" />
    <path d="M16 43.5 16.6 45.4 18.5 46 16.6 46.6 16 48.5 15.4 46.6 13.5 46 15.4 45.4Z" fill="#fff" />
    <circle cx="51" cy="44" r="1.3" fill="#fff" />
  </g>,
]

/** welches Bild zu welchem Level gehört: Große Liebe = zwei Herzen, Angekommen = Häuschen */
const ART_OF = [0, 1, 2, 3, 4, 2, 1, 3, 4, 0, 2, 4]

/** rundes Abzeichen eines Levels; `locked` = noch nicht erreicht (blass, mit Schloss) */
export function LevelEmblem({ level, size = 40, locked = false }: { level: number; size?: number; locked?: boolean }) {
  const i = Math.max(0, Math.min(LEVEL_COLORS.length - 1, level))
  const [light, base, deep] = LEVEL_COLORS[i]
  const id = 'lvg' + i
  const art = ART[ART_OF[i] ?? i]
  return (
    <svg className={`emblem ${locked ? 'locked' : ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <radialGradient id={id} cx="0.35" cy="0.28" r="0.9">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={base} />
        </radialGradient>
        <clipPath id={id + 'c'}>
          <circle cx="32" cy="32" r="26" />
        </clipPath>
      </defs>
      <circle cx="32" cy="33.5" r="30" fill={deep} opacity="0.35" />
      <circle cx="32" cy="32" r="30" fill="#fff" />
      <circle cx="32" cy="32" r="26.5" fill={`url(#${id})`} />
      <g clipPath={`url(#${id}c)`}>{art}</g>
      <circle cx="32" cy="32" r="26.5" fill="none" stroke={deep} strokeWidth="1.2" opacity="0.35" />
      {locked && (
        <g transform="translate(46 46)">
          <circle r="10" fill="#fff" />
          <rect x="-5" y="-2" width="10" height="8" rx="2" fill="#9c8a6a" />
          <path d="M-3-2V-4.5A3 3 0 0 1 3-4.5V-2" fill="none" stroke="#9c8a6a" strokeWidth="2" />
        </g>
      )}
    </svg>
  )
}

/**
 * Sterne bis zum nächsten Level: volle und leere, einzeln zu zählen.
 * `fresh` = so viele der vollen sind gerade neu dazugekommen (sie hüpfen herein).
 */
export function HeartRow({ have, total, size = 10, fresh = 0 }: { have: number; total: number; size?: number; fresh?: number }) {
  const cols = total > 9 ? Math.ceil(total / 2) : total
  return (
    <span className="heart-row" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap: Math.max(1.5, size * 0.18) }} role="img" aria-label={`${have} von ${total} Sternen`}>
      {Array.from({ length: total }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="-9 -8 18 16" className={i < have ? (i >= have - fresh ? 'full fresh' : 'full') : ''} style={i >= have - fresh && i < have ? { animationDelay: `${0.35 + (i - (have - fresh)) * 0.14}s` } : undefined}>
          <path d={HEART} />
        </svg>
      ))}
    </span>
  )
}

export const DUO_ICON: Record<string, string> = { reden: 'sprechen', kopfstand: 'kopfstand', schenken: 'geschenk', hand: 'hand', kuss: 'kuss', umarmen: 'umarmen', sitzen: 'bank', tanzen: 'note', selfie: 'kamera' }

/** was mit einem Level dazukommt: kleine Schildchen mit Bild */
export function DuoChips({ level, dim = false }: { level: number; dim?: boolean }) {
  const list = DUO.filter((d) => d.level === level)
  if (!list.length) return null
  return (
    <span className={`duo-chips ${dim ? 'dim' : ''}`}>
      {list.map((d) => (
        <span key={d.id}>
          <Icon id={DUO_ICON[d.id]} size={20} dim={dim} />
          {d.name}
        </span>
      ))}
    </span>
  )
}
