import { useEffect, useRef, useState, type ReactNode } from 'react'
import { chime, pop, sparkle } from '../../audio/sound'
import { thud } from '../sounds'
import { spiel, type AronGameKind, type Medal } from '../story'
import { Shell, finish } from './Games'

/**
 * Arons Spiele: eins je Station. Jedes dauert unter einer Minute, hat ganz kurze Hinweise
 * und endet immer mit einer Medaille (Bronze, Silber oder Gold). Verlieren kann man nicht.
 */

const grade = (score: number, silver: number, gold: number): Medal => (score >= gold ? 'gold' : score >= silver ? 'silber' : 'bronze')
const MEDAL_NAME: Record<Medal, string> = { bronze: 'Bronze', silber: 'Silber', gold: 'Gold' }
const MEDAL_COLOR: Record<Medal, string> = { bronze: '#c9743f', silber: '#c9ced6', gold: '#ffd23f' }

/** Medaille am Ende: wird kurz groß gezeigt, dann geht es weiter */
function MedalBadge({ medal }: { medal: Medal }) {
  return (
    <g className="drop">
      <rect x="0" y="0" width="200" height="150" fill="#fff" opacity="0.6" />
      <circle cx="100" cy="75" r="30" fill={MEDAL_COLOR[medal]} stroke="#fff" strokeWidth="4" />
      <text x="100" y="82" textAnchor="middle" fontSize="20" fontWeight="800" fill="#3a2c28" fontFamily="Fredoka, sans-serif">
        {MEDAL_NAME[medal]}
      </text>
    </g>
  )
}

/** Hinweis mit Medaille: ganz kurz */
const doneHint = (medal: Medal) => (medal === 'gold' ? 'Gold! Du bist der Beste.' : medal === 'silber' ? 'Silber! Fast perfekt.' : 'Bronze! Nochmal?')

function useTicker(on: boolean, ms: number, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!on) return
    const t = window.setInterval(() => ref.current(), ms)
    return () => window.clearInterval(t)
  }, [on, ms])
}

const Scoreboard = ({ now, max }: { now: number; max: number }) => (
  <div className="game-rounds">
    {Array.from({ length: max }, (_, i) => (
      <i key={i} className={i < now ? 'on' : ''} />
    ))}
  </div>
)

const title = (k: AronGameKind) => spiel.spiele[k].name

// ---------------------------------------------------------------- Torschuss (Miniballer)

const ZONES = ['Links', 'Mitte', 'Rechts']
const SHOTS = 5

function Torwurf() {
  const [keeper, setKeeper] = useState(1)
  const [shot, setShot] = useState(0)
  const [goals, setGoals] = useState(0)
  const [ball, setBall] = useState<{ zone: number; goal: boolean } | null>(null)
  const done = shot >= SHOTS
  const medal = grade(goals, 3, 5)
  // der Torwart springt alle paar Momente woanders hin
  useTicker(!done, 700, () => setKeeper((k) => (k + 1 + Math.floor(Math.random() * 2)) % 3))
  const kick = (zone: number) => {
    if (done || ball) return
    const goal = zone !== keeper
    thud(1.2)
    setBall({ zone, goal })
    window.setTimeout(() => {
      if (goal) {
        chime([784, 1046.5], 0.06, 0.1)
        setGoals((g) => g + 1)
      } else pop(0.6)
      setBall(null)
      setShot((s) => s + 1)
      if (shot + 1 >= SHOTS) window.setTimeout(sparkle, 300)
    }, 550)
  }
  return (
    <Shell title={title('torwurf')} hint={done ? doneHint(medal) : `Schieß, wo der Torwart nicht ist! Tore: ${goals}`} done={done} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#8fd16a" />
        <rect x="20" y="20" width="160" height="70" fill="none" stroke="#fff" strokeWidth="5" />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={20 + i * 20} y1="20" x2={20 + i * 20} y2="90" stroke="#fff" strokeWidth="1" opacity="0.6" />
        ))}
        {Array.from({ length: 4 }, (_, i) => (
          <line key={i} x1="20" y1={20 + i * 18} x2="180" y2={20 + i * 18} stroke="#fff" strokeWidth="1" opacity="0.6" />
        ))}
        {!done && (
          <g className="keeper" style={{ transform: `translateX(${(keeper - 1) * 52}px)`, transition: 'transform 0.25s' }}>
            <circle cx="100" cy="48" r="11" fill="#f3c9a5" />
            <path d="M89 44c0-9 5-13 11-13s11 4 11 13c-4-5-18-5-22 0Z" fill="#6b4a35" />
            <rect x="88" y="58" width="24" height="26" rx="8" fill="#ffd23f" />
            <path d="M90 64l-16-10M110 64l16-10" stroke="#ffd23f" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}
        {ball && (
          <g className="drop">
            <circle cx={100 + (ball.zone - 1) * 56} cy={ball.goal ? 50 : 70} r="9" fill="#fff" stroke="#3a2c28" strokeWidth="2" />
          </g>
        )}
        {!ball && !done && <circle cx="100" cy="128" r="9" fill="#fff" stroke="#3a2c28" strokeWidth="2" />}
        {done && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={goals} max={SHOTS} />
      {!done && (
        <div className="game-choices">
          {ZONES.map((z, i) => (
            <button key={z} onPointerDown={() => kick(i)}>
              <b>{['↖', '↑', '↗'][i]}</b>
              {z}
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Bootsslalom (Neckar)

const GATES = 10
const LANES = [40, 100, 160]

function Slalom() {
  const [lane, setLane] = useState(1)
  const [gates, setGates] = useState<{ id: number; open: number; y: number; hit?: boolean }[]>([])
  const [passed, setPassed] = useState(0)
  const [spawned, setSpawned] = useState(0)
  const [over, setOver] = useState(false)
  const laneRef = useRef(1)
  laneRef.current = lane
  const medal = grade(passed, 6, 9)
  useTicker(!over, 50, () => {
    setGates((gs) => {
      let out = gs.map((g) => ({ ...g, y: g.y + 3.2 }))
      // am Boot vorbei? Dann zählen
      out = out.map((g) => {
        if (g.hit === undefined && g.y >= 112) {
          const ok = g.open === laneRef.current
          if (ok) {
            chime([659.3, 880], 0.04, 0.08)
            setPassed((p) => p + 1)
          } else pop(0.5)
          return { ...g, hit: ok }
        }
        return g
      })
      out = out.filter((g) => g.y < 170)
      if (!out.length && spawned >= GATES) {
        setOver(true)
        window.setTimeout(sparkle, 200)
      }
      return out
    })
  })
  useTicker(!over && spawned < GATES, 1150, () => {
    setGates((gs) => [...gs, { id: spawned, open: Math.floor(Math.random() * 3), y: -10 }])
    setSpawned((n) => n + 1)
  })
  return (
    <Shell title={title('slalom')} hint={over ? doneHint(medal) : `Fahr durch die Lücke! ${passed} von ${GATES}`} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#59b7ee" />
        <path d="M0 30q50 6 100 0t100 0M0 80q50 6 100 0t100 0M0 130q50 6 100 0t100 0" fill="none" stroke="#fff" strokeWidth="2" opacity="0.35" />
        {gates.map((g) =>
          LANES.map((x, i) =>
            i === g.open ? null : <circle key={g.id + ':' + i} cx={x} cy={g.y} r="8" fill={g.hit === false ? '#3a2c28' : i % 2 ? '#d9534a' : '#ffd23f'} stroke="#fff" strokeWidth="2" />,
          ),
        )}
        <g style={{ transform: `translateX(${LANES[lane] - 100}px)`, transition: 'transform 0.18s' }}>
          <ellipse cx="100" cy="122" rx="14" ry="20" fill="#8c8c8c" />
          <ellipse cx="100" cy="122" rx="8" ry="13" fill="#3f4a5e" />
          <circle cx="100" cy="118" r="5" fill="#f3c9a5" />
          <rect x="96" y="138" width="8" height="8" fill="#2f2c2a" />
        </g>
        {over && <MedalBadge medal={medal} />}
      </svg>
      {!over && (
        <div className="game-choices">
          <button onPointerDown={() => setLane((l) => Math.max(0, l - 1))}>
            <b>←</b>Links
          </button>
          <button className="lit" disabled>
            <b>⛵</b>Boot
          </button>
          <button onPointerDown={() => setLane((l) => Math.min(2, l + 1))}>
            <b>→</b>Rechts
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- SUP-Balance (Kollersee)

const SUP_MS = 14000

function Sup() {
  const [tilt, setTilt] = useState(0)
  const [wobbles, setWobbles] = useState(0)
  const [left, setLeft] = useState(SUP_MS)
  const drift = useRef(0.6)
  const start = useRef(Date.now())
  const over = left <= 0
  const medal = wobbles === 0 ? 'gold' : wobbles <= 2 ? 'silber' : 'bronze'
  useTicker(!over, 60, () => {
    drift.current += (Math.random() - 0.5) * 0.5
    drift.current = Math.max(-1.6, Math.min(1.6, drift.current))
    setTilt((t) => {
      const n = t + drift.current
      if (Math.abs(n) > 26) {
        pop(0.5)
        setWobbles((w) => w + 1)
        drift.current = 0
        return 0
      }
      return n
    })
    const l = SUP_MS - (Date.now() - start.current)
    if (l <= 0) window.setTimeout(sparkle, 100)
    setLeft(Math.max(0, l))
  })
  const lean = (d: number) => {
    if (over) return
    thud(0.8)
    setTilt((t) => t + d * 9)
    drift.current += d * 0.4
  }
  return (
    <Shell title={title('sup')} hint={over ? doneHint(medal) : `Bleib oben! Noch ${Math.ceil(left / 1000)} Sekunden`} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#bfe6f2" />
        <rect x="0" y="100" width="200" height="50" fill="#59b7ee" />
        <path d="M0 104q25 6 50 0t50 0 50 0 50 0" fill="none" stroke="#fff" strokeWidth="2" opacity="0.5" />
        <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: '100px 100px', transition: 'transform 0.08s' }}>
          <rect x="35" y="94" width="130" height="10" rx="5" fill="#ffd23f" />
          <circle cx="100" cy="52" r="12" fill="#f3c9a5" />
          <path d="M88 48c0-9 5-14 12-14s12 5 12 14c-4-5-20-5-24 0Z" fill="#d9b56a" />
          <rect x="86" y="62" width="28" height="30" rx="9" fill="#2fb28a" />
          <path d="M88 70l-22 16M112 70l22 16" stroke="#2fb28a" strokeWidth="7" strokeLinecap="round" />
          <path d="M116 60l10 44" stroke="#2f2c2a" strokeWidth="3" strokeLinecap="round" />
        </g>
        {over && <MedalBadge medal={medal} />}
      </svg>
      {!over && (
        <div className="game-choices">
          <button onPointerDown={() => lean(-1)}>
            <b>↙</b>Links
          </button>
          <button disabled>
            <b>{wobbles}</b>Platscher
          </button>
          <button onPointerDown={() => lean(1)}>
            <b>↘</b>Rechts
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- 1000 Kilometer (Rad)

const PEDAL_MS = 8000
const KM_PER_TAP = 25

function Tacho() {
  const [km, setKm] = useState(0)
  const [left, setLeft] = useState<number | null>(null)
  const [spin, setSpin] = useState(0)
  const start = useRef(0)
  const over = left !== null && left <= 0
  const medal = grade(km, 600, 1000)
  useTicker(left !== null && !over, 100, () => {
    const l = PEDAL_MS - (Date.now() - start.current)
    if (l <= 0) window.setTimeout(sparkle, 100)
    setLeft(Math.max(0, l))
  })
  const pedal = () => {
    if (over) return
    if (left === null) {
      start.current = Date.now()
      setLeft(PEDAL_MS)
    }
    thud(0.6 + Math.random() * 0.3)
    setKm((k) => k + KM_PER_TAP)
    setSpin((s) => s + 40)
  }
  const shown = Math.min(km, 1999)
  return (
    <Shell title={title('tacho')} hint={over ? doneHint(medal) : left === null ? 'Tipp ganz schnell aufs Pedal!' : `Treten! Noch ${Math.ceil(left / 1000)} Sekunden`} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#dff7d5" />
        <rect x="0" y="118" width="200" height="32" fill="#8fd16a" />
        <rect x="52" y="22" width="96" height="40" rx="10" fill="#fff" stroke="#3a2c28" strokeWidth="2" />
        <text x="100" y="50" textAnchor="middle" fontSize="24" fontWeight="800" fill={km >= 1000 ? '#d9822b' : '#3a2c28'} fontFamily="Fredoka, sans-serif">
          {shown} km
        </text>
        {[70, 130].map((cx) => (
          <g key={cx} style={{ transform: `rotate(${spin}deg)`, transformOrigin: `${cx}px 110px`, transition: 'transform 0.15s' }}>
            <circle cx={cx} cy="110" r="22" fill="none" stroke="#2f2c2a" strokeWidth="5" />
            {[0, 60, 120].map((a) => (
              <line key={a} x1={cx} y1="110" x2={cx + Math.cos((a * Math.PI) / 180) * 22} y2={110 + Math.sin((a * Math.PI) / 180) * 22} stroke="#c9ced6" strokeWidth="2" />
            ))}
          </g>
        ))}
        <path d="M70 110l30-32h30l-10 32M100 78l-12 32" fill="none" stroke="#d9534a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="100" cy="66" r="10" fill="#f3c9a5" />
        <path d="M90 62c0-7 4-11 10-11s10 4 10 11c-3-4-17-4-20 0Z" fill="#d9b56a" />
        {over && <MedalBadge medal={medal} />}
      </svg>
      {!over && (
        <div className="game-choices one">
          <button className="lit" onPointerDown={pedal}>
            <b>🚴</b>Treten!
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Grillen (San Marino)

const WURST = 4
/** Wurst: roh → genau richtig (Fenster) → verbrannt */
function Grillen() {
  const start = useRef(Date.now())
  const [heat, setHeat] = useState<number[]>(() => Array.from({ length: WURST }, (_, i) => -i * 28))
  const [state, setState] = useState<('grill' | 'teller' | 'kohle')[]>(Array(WURST).fill('grill'))
  const over = state.every((s) => s !== 'grill')
  const good = state.filter((s) => s === 'teller').length
  const medal = grade(good, 2, 4)
  useTicker(!over, 100, () =>
    setHeat((h) =>
      h.map((v, i) => {
        if (state[i] !== 'grill') return v
        // Hitze wächst mit der echten Zeit: 22 je Sekunde, jede Wurst kommt etwas später dran
        const n = ((Date.now() - start.current) / 1000) * 22 - i * 28
        if (n > 130) {
          setState((st) => {
            if (st[i] !== 'grill') return st
            pop(0.4)
            const c = [...st]
            c[i] = 'kohle'
            return c
          })
        }
        return n
      }),
    ),
  )
  const take = (i: number) => {
    if (state[i] !== 'grill') return
    const ok = heat[i] >= 70 && heat[i] <= 130
    setState((st) => {
      const c = [...st]
      c[i] = ok ? 'teller' : 'kohle'
      if (c.every((s) => s !== 'grill')) window.setTimeout(sparkle, 300)
      return c
    })
    if (ok) chime([784, 1046.5], 0.05, 0.1)
    else pop(0.5)
  }
  const color = (v: number) => (v < 70 ? '#f3a5a0' : v <= 130 ? '#c9743f' : '#3a2c28')
  return (
    <Shell title={title('grillen')} hint={over ? doneHint(medal) : 'Nimm die Wurst, wenn sie braun ist. Nicht schwarz!'} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#fff3da" />
        <rect x="20" y="40" width="160" height="70" rx="10" fill="#2f2c2a" />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1="28" y1={50 + i * 10} x2="172" y2={50 + i * 10} stroke="#5a5f68" strokeWidth="2" />
        ))}
        <ellipse cx="100" cy="128" rx="60" ry="12" fill="#fff" stroke="#c9ced6" strokeWidth="2" />
        {heat.map((v, i) => {
          const st = state[i]
          const x = 42 + i * 38
          if (st === 'teller') return <rect key={i} x={70 + i * 16} y="122" width="14" height="8" rx="4" fill="#c9743f" />
          return (
            <g key={i} onPointerDown={() => take(i)} style={{ cursor: 'pointer' }}>
              <rect x={x - 8} y="46" width="16" height="58" rx="8" fill={st === 'kohle' ? '#3a2c28' : color(Math.max(0, v))} stroke="#fff" strokeWidth="1.5" />
              {st === 'grill' && v >= 70 && v <= 130 && <circle cx={x} cy="36" r="4" fill="#ffd23f" className="flame" />}
            </g>
          )
        })}
        {over && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={good} max={WURST} />
      {!over && (
        <div className="game-choices four">
          {state.map((st, i) => (
            <button key={i} onPointerDown={() => take(i)} disabled={st !== 'grill'} className={st === 'grill' && heat[i] >= 70 && heat[i] <= 130 ? 'lit' : ''}>
              <b>{st === 'teller' ? '✓' : st === 'kohle' ? '✗' : '🌭'}</b>
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Kanu-Rennen

const STROKES = 20

function Kanu() {
  const [me, setMe] = useState(0)
  const [rival, setRival] = useState(0)
  const [last, setLast] = useState<number | null>(null)
  const [started, setStarted] = useState(false)
  const over = me >= STROKES
  const medal: Medal = rival < 15 ? 'gold' : rival < STROKES ? 'silber' : 'bronze'
  useTicker(started && !over, 460, () => setRival((r) => Math.min(STROKES, r + 1)))
  const paddle = (side: number) => {
    if (over) return
    if (!started) setStarted(true)
    if (last === side) {
      pop(0.5)
      return
    }
    thud(0.9)
    setLast(side)
    setMe((m) => {
      if (m + 1 >= STROKES) window.setTimeout(sparkle, 250)
      return m + 1
    })
  }
  const x = (n: number) => 20 + (n / STROKES) * 150
  return (
    <Shell title={title('kanu')} hint={over ? doneHint(medal) : 'Paddle links, rechts, links, rechts! Ganz schnell!'} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#59b7ee" />
        <line x1="175" y1="20" x2="175" y2="130" stroke="#fff" strokeWidth="3" strokeDasharray="6 4" />
        <g style={{ transform: `translateX(${x(me)}px)`, transition: 'transform 0.15s' }}>
          <ellipse cx="0" cy="55" rx="22" ry="7" fill="#ffd23f" />
          <circle cx="0" cy="48" r="6" fill="#f3c9a5" />
          <line x1={last === 0 ? -14 : 14} y1="40" x2={last === 0 ? -4 : 4} y2="62" stroke="#2f2c2a" strokeWidth="3" />
        </g>
        <g style={{ transform: `translateX(${x(rival)}px)`, transition: 'transform 0.4s' }}>
          <ellipse cx="0" cy="100" rx="22" ry="7" fill="#d9534a" />
          <circle cx="0" cy="93" r="6" fill="#f3c9a5" />
        </g>
        <text x="8" y="60" fontSize="9" fontWeight="800" fill="#fff" fontFamily="Fredoka, sans-serif">
          Du
        </text>
        {over && <MedalBadge medal={medal} />}
      </svg>
      {!over && (
        <div className="game-choices">
          <button className={last !== 0 ? 'lit' : ''} onPointerDown={() => paddle(0)}>
            <b>←</b>Links
          </button>
          <button disabled>
            <b>{me}</b>von {STROKES}
          </button>
          <button className={last !== 1 ? 'lit' : ''} onPointerDown={() => paddle(1)}>
            <b>→</b>Rechts
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Fahrschule (Legoland)

const LIGHTS = 8
const LIGHT_MS = 1300

function Fahrschule() {
  const [seq] = useState(() => Array.from({ length: LIGHTS }, () => (Math.random() < 0.55 ? 'gruen' : 'rot') as 'gruen' | 'rot'))
  const [pos, setPos] = useState(-1)
  const [answered, setAnswered] = useState(false)
  const [right, setRight] = useState(0)
  const [car, setCar] = useState(0)
  const over = pos >= LIGHTS
  const medal = grade(right, 5, 8)
  // die Ampel springt um; wer nicht reagiert, hat den Zug verpasst
  useTicker(!over, LIGHT_MS, () => {
    setPos((p) => p + 1)
    setAnswered(false)
    if (pos + 1 >= LIGHTS) window.setTimeout(sparkle, 200)
  })
  const act = (what: 'gas' | 'bremse') => {
    if (over || pos < 0 || answered) return
    setAnswered(true)
    const ok = (what === 'gas') === (seq[pos] === 'gruen')
    if (ok) {
      chime([659.3, 880], 0.04, 0.08)
      setRight((r) => r + 1)
      if (what === 'gas') setCar((c) => c + 1)
    } else pop(0.5)
  }
  const light = pos >= 0 && pos < LIGHTS ? seq[pos] : null
  return (
    <Shell title={title('fahrschule')} hint={over ? doneHint(medal) : 'Grün: Gas! Rot: Bremse!'} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#dff7d5" />
        <rect x="0" y="95" width="200" height="40" fill="#5a5f68" />
        <line x1="0" y1="115" x2="200" y2="115" stroke="#fff" strokeWidth="3" strokeDasharray="12 10" />
        <rect x="150" y="18" width="24" height="60" rx="6" fill="#2f2c2a" />
        <circle cx="162" cy="32" r="8" fill={light === 'rot' ? '#ff4f6d' : '#5a2b2b'} />
        <circle cx="162" cy="50" r="8" fill="#6b5a1a" />
        <circle cx="162" cy="66" r="8" fill={light === 'gruen' ? '#7fdc8a' : '#2b5a33'} />
        <rect x="159" y="78" width="6" height="18" fill="#2f2c2a" />
        <g style={{ transform: `translateX(${Math.min(car, 8) * 12}px)`, transition: 'transform 0.25s' }}>
          <rect x="20" y="96" width="44" height="18" rx="6" fill="#d9534a" />
          <rect x="28" y="84" width="24" height="14" rx="4" fill="#ffd23f" />
          <circle cx="30" cy="116" r="6" fill="#2f2c2a" />
          <circle cx="54" cy="116" r="6" fill="#2f2c2a" />
        </g>
        {over && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={Math.max(0, Math.min(LIGHTS, pos + 1))} max={LIGHTS} />
      {!over && (
        <div className="game-choices">
          <button onPointerDown={() => act('bremse')} className={light === 'rot' && !answered ? 'lit' : ''}>
            <b>🛑</b>Bremse
          </button>
          <button disabled>
            <b>{right}</b>richtig
          </button>
          <button onPointerDown={() => act('gas')} className={light === 'gruen' && !answered ? 'lit' : ''}>
            <b>🟢</b>Gas
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Cockpit (Museum)

const SWITCHES = ['#ff4f6d', '#ffd23f', '#7fdc8a', '#59b7ee']
const TONES = [392, 493.88, 587.33, 783.99]
const ROUNDS = [3, 4, 5]

function Cockpit() {
  const [round, setRound] = useState(0)
  const [seq, setSeq] = useState<number[]>(() => Array.from({ length: ROUNDS[0] }, () => Math.floor(Math.random() * 4)))
  const [phase, setPhase] = useState<'zeigen' | 'spielen' | 'fertig'>('zeigen')
  const [lit, setLit] = useState(-1)
  const [pos, setPos] = useState(0)
  const [errors, setErrors] = useState(0)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  const over = phase === 'fertig'
  const medal: Medal = errors === 0 ? 'gold' : errors <= 2 ? 'silber' : 'bronze'
  useEffect(() => {
    if (phase !== 'zeigen') return
    seq.forEach((s, i) =>
      later(
        () => {
          setLit(s)
          chime([TONES[s]], 0.02, 0.15, 'square')
        },
        500 + i * 520,
      ),
    )
    later(
      () => {
        setLit(-1)
        setPos(0)
        setPhase('spielen')
      },
      500 + seq.length * 520 + 100,
    )
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      timers.current = []
    }
  }, [phase, seq])
  const press = (i: number) => {
    if (phase !== 'spielen') return
    chime([TONES[i]], 0.02, 0.12, 'square')
    setLit(i)
    later(() => setLit(-1), 180)
    if (seq[pos] !== i) {
      pop(0.5)
      setErrors((e) => e + 1)
      setPos(0)
      later(() => setPhase('zeigen'), 500)
      return
    }
    if (pos + 1 >= seq.length) {
      if (round + 1 >= ROUNDS.length) {
        later(sparkle, 250)
        later(() => setPhase('fertig'), 300)
      } else {
        later(() => {
          setRound(round + 1)
          setSeq(Array.from({ length: ROUNDS[round + 1] }, () => Math.floor(Math.random() * 4)))
          setPhase('zeigen')
        }, 500)
      }
    }
    setPos(pos + 1)
  }
  return (
    <Shell title={title('cockpit')} hint={over ? doneHint(medal) : phase === 'zeigen' ? 'Schau genau hin!' : `Drück die Knöpfe nach! (${pos}/${seq.length})`} done={over} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#3f4a5e" />
        <path d="M20 20h160v30H20z" fill="#bfe6f2" opacity="0.8" />
        <rect x="20" y="60" width="160" height="80" rx="10" fill="#2f2c2a" />
        {SWITCHES.map((c, i) => (
          <g key={c} onPointerDown={() => press(i)}>
            <circle cx={50 + i * 33} cy="100" r="14" fill={c} opacity={lit === i ? 1 : 0.4} stroke={lit === i ? '#fff' : 'none'} strokeWidth="3" />
          </g>
        ))}
        {over && <MedalBadge medal={medal} />}
      </svg>
      <div className="game-rounds">
        {ROUNDS.map((_, i) => (
          <i key={i} className={i < round ? 'on' : i === round ? 'now' : ''} />
        ))}
      </div>
      {!over && (
        <div className="game-choices four">
          {SWITCHES.map((c, i) => (
            <button key={c} className={lit === i ? 'lit' : ''} onPointerDown={() => press(i)} aria-label={`Schalter ${i + 1}`}>
              <i style={{ background: c }} />
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Wellenreiten (Boje im Meer)

const WAVES = 6
/** Eine Welle rollt von links durchs Bild; tippe, wenn sie unter dem Boot ist */
function Wellen() {
  const [x, setX] = useState(-30)
  const [wave, setWave] = useState(0)
  const [hits, setHits] = useState(0)
  const [flash, setFlash] = useState<'hit' | 'miss' | null>(null)
  const speed = useRef(2.6)
  const done = wave >= WAVES
  const medal = grade(hits, 3, 5)
  useTicker(!done && !flash, 30, () => {
    setX((v) => {
      const n = v + speed.current
      if (n > 230) {
        // verpasst: die Welle ist durch
        setFlash('miss')
        pop(0.5)
        window.setTimeout(() => {
          setFlash(null)
          setWave((w) => w + 1)
        }, 450)
        return -30
      }
      return n
    })
  })
  const ride = () => {
    if (done || flash) return
    const hit = Math.abs(x - 100) < 20
    setFlash(hit ? 'hit' : 'miss')
    if (hit) {
      chime([659, 880], 0.06, 0.1)
      setHits((h) => h + 1)
    } else thud(0.8)
    window.setTimeout(() => {
      setFlash(null)
      setX(-30)
      speed.current = 2.6 + wave * 0.4
      setWave((w) => w + 1)
      if (wave + 1 >= WAVES) window.setTimeout(sparkle, 300)
    }, 450)
  }
  return (
    <Shell title={title('wellen')} hint={done ? doneHint(medal) : `Tipp, wenn die Welle unterm Boot ist! ${hits} von ${WAVES}`} done={done} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art" onPointerDown={ride}>
        <rect x="0" y="0" width="200" height="150" fill="#bfe6f2" />
        <circle cx="160" cy="30" r="12" fill="#ffd23f" />
        <rect x="0" y="80" width="200" height="70" fill="#4fb2e6" />
        {!done && <path d={`M${x - 30} 80q15-32 30 0t30 0`} fill="#7fd0f5" stroke="#fff" strokeWidth="3" />}
        <g className={flash === 'hit' ? 'drop' : ''} style={{ transform: flash === 'hit' ? 'translateY(-14px)' : 'none', transition: 'transform 0.2s' }}>
          <path d="M78 86h44l-6 12H84Z" fill="#8c8c8c" />
          <rect x="84" y="80" width="32" height="8" rx="3" fill="#3f4a5e" />
          <circle cx="100" cy="72" r="7" fill="#f3c9a5" />
          <rect x="93" y="79" width="14" height="10" rx="4" fill="#3bb2a0" />
        </g>
        {flash === 'miss' && <text x="100" y="60" textAnchor="middle" fontSize="16" fontWeight="800" fill="#3a2c28" fontFamily="Fredoka, sans-serif">Platsch!</text>}
        {done && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={hits} max={WAVES} />
      {!done && (
        <div className="game-choices">
          <button onPointerDown={ride}>
            <b>🌊</b>
            Jetzt!
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Regatta (Boje im Meer)

const WINDS = ['Links', 'Mitte', 'Rechts']
const LEGS = 8
/** Der Wind kommt von einer Seite: segel dorthin, bevor er dreht */
function Regatta() {
  const [wind, setWind] = useState(1)
  const [leg, setLeg] = useState(0)
  const [ok, setOk] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [timer, setTimer] = useState(100)
  const done = leg >= LEGS
  const medal = grade(ok, 5, 8)
  const next = (good: boolean) => {
    if (good) {
      chime([784, 1046.5], 0.06, 0.1)
      setOk((o) => o + 1)
    } else pop(0.6)
    window.setTimeout(() => {
      setPick(null)
      setWind((w) => (w + 1 + Math.floor(Math.random() * 2)) % 3)
      setTimer(100)
      setLeg((l) => l + 1)
      if (leg + 1 >= LEGS) window.setTimeout(sparkle, 300)
    }, 450)
  }
  useTicker(!done && pick === null, 50, () => {
    setTimer((t) => {
      if (t <= 0) {
        setPick(-1)
        next(false)
        return 0
      }
      return t - (2.2 + leg * 0.35)
    })
  })
  const sail = (i: number) => {
    if (done || pick !== null) return
    setPick(i)
    next(i === wind)
  }
  return (
    <Shell title={title('regatta')} hint={done ? doneHint(medal) : `Segel dahin, wo der Wind herkommt! ${ok} von ${LEGS}`} done={done} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#4fb2e6" />
        {!done && (
          <g style={{ transform: `translateX(${(wind - 1) * 60}px)`, transition: 'transform 0.2s' }}>
            <path d="M100 14c-10 0-14 6-14 10s4 10 14 10 14-6 14-10-4-10-14-10Z" fill="#fff" opacity=".9" />
            <path d="M100 40l-8-10h16Z" fill="#fff" />
            <path d="M92 22q8-6 16 0M92 28q8-6 16 0" fill="none" stroke="#bfe6f2" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {!done && <rect x="20" y="138" width={160 * (timer / 100)} height="6" rx="3" fill="#ffd23f" />}
        <g style={{ transform: `translateX(${((pick === null || pick < 0 ? 1 : pick) - 1) * 60}px)`, transition: 'transform 0.25s' }}>
          <path d="M80 110h40l-6 12H86Z" fill="#c98f55" />
          <path d="M100 60v50" stroke="#5a4634" strokeWidth="2.5" />
          <path d={pick === wind ? 'M100 62l24 44H100Z' : 'M100 62l16 44h-16Z'} fill="#fff8e4" />
          <path d="M98 70 84 100h14Z" fill="#ff8a3d" />
        </g>
        {done && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={ok} max={LEGS} />
      {!done && (
        <div className="game-choices">
          {WINDS.map((w, i) => (
            <button key={w} onPointerDown={() => sail(i)}>
              <b>{['◀', '▲', '▶'][i]}</b>
              {w}
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Enten-Rettung (Boje im Fluss)

const DUCKS = 5
/** Eine Ente treibt hin und her: wirf den Ring, wenn sie im Kreis ist */
function Rettung() {
  const [dx, setDx] = useState(20)
  const dir = useRef(1)
  const [duck, setDuck] = useState(0)
  const [saved, setSaved] = useState(0)
  const [ring, setRing] = useState<'hit' | 'miss' | null>(null)
  const done = duck >= DUCKS
  const medal = grade(saved, 3, 5)
  useTicker(!done && !ring, 30, () => {
    setDx((v) => {
      const sp = 2.2 + duck * 0.5
      let n = v + dir.current * sp
      if (n > 180 || n < 20) {
        dir.current *= -1
        n = Math.max(20, Math.min(180, n))
      }
      return n
    })
  })
  const throwRing = () => {
    if (done || ring) return
    const hit = Math.abs(dx - 100) < 22
    setRing(hit ? 'hit' : 'miss')
    if (hit) {
      chime([659, 880, 1046.5], 0.06, 0.1)
      setSaved((s) => s + 1)
    } else pop(0.5)
    window.setTimeout(() => {
      setRing(null)
      setDx(dir.current > 0 ? 20 : 180)
      setDuck((d) => d + 1)
      if (duck + 1 >= DUCKS) window.setTimeout(sparkle, 300)
    }, 550)
  }
  return (
    <Shell title={title('rettung')} hint={done ? doneHint(medal) : `Wirf den Ring, wenn die Ente im Kreis ist! ${saved} von ${DUCKS}`} done={done} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art" onPointerDown={throwRing}>
        <rect x="0" y="0" width="200" height="150" fill="#8fd16a" />
        <rect x="0" y="40" width="200" height="80" fill="#4fb2e6" />
        <path d="M0 48q25-8 50 0t50 0 50 0 50 0" fill="none" stroke="#7fd0f5" strokeWidth="3" />
        <circle cx="100" cy="80" r="26" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="6 5" opacity=".9" />
        {!done && (
          <g style={{ transform: `translateX(${dx - 100}px)` }}>
            <ellipse cx="100" cy="84" rx="13" ry="8" fill="#ffd23f" />
            <circle cx={dir.current > 0 ? 110 : 90} cy="74" r="7" fill="#ffd23f" />
            <path d={dir.current > 0 ? 'M116 74l8 2-8 3Z' : 'M84 74l-8 2 8 3Z'} fill="#ff8a3d" />
            <circle cx={dir.current > 0 ? 112 : 88} cy="72" r="1.5" fill="#3a2c28" />
          </g>
        )}
        {ring && <circle cx={ring === 'hit' ? dx : 100} cy="84" r="17" fill="none" stroke="#ff4f6d" strokeWidth="6" className="drop" />}
        <path d="M70 128h60l-6 12H76Z" fill="#8c8c8c" />
        <circle cx="100" cy="118" r="7" fill="#f3c9a5" />
        {done && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={saved} max={DUCKS} />
      {!done && (
        <div className="game-choices">
          <button onPointerDown={throwRing}>
            <b>⭕</b>
            Werfen!
          </button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Hausaufgaben mit Mama (Rechnen)

const TASKS_N = 6
type Task = { text: string; answer: number; options: number[] }
function makeTask(i: number): Task {
  const r = (n: number) => Math.floor(Math.random() * n)
  let a: number, b: number, answer: number, text: string
  const kind = i % 3
  if (kind === 0) {
    a = 10 + r(60)
    b = 1 + r(30)
    answer = a + b
    text = `${a} + ${b}`
  } else if (kind === 1) {
    a = 20 + r(70)
    b = 1 + r(Math.min(19, a - 1))
    answer = a - b
    text = `${a} − ${b}`
  } else {
    a = 2 + r(9)
    b = 2 + r(9)
    answer = a * b
    text = `${a} · ${b}`
  }
  const set = new Set([answer])
  while (set.size < 3) {
    const d = answer + (r(2) ? 1 : -1) * (1 + r(kind === 2 ? 4 : 3)) * (kind === 2 ? (r(2) ? a : 1) : 1)
    if (d > 0 && d !== answer) set.add(d)
  }
  return { text, answer, options: [...set].sort(() => Math.random() - 0.5) }
}

/** Sechs Rechenaufgaben, drei Antworten zur Auswahl; Mama nickt bei jeder richtigen */
function Rechnen() {
  const [tasks] = useState(() => Array.from({ length: TASKS_N }, (_, i) => makeTask(i)))
  const [i, setI] = useState(0)
  const [ok, setOk] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const done = i >= TASKS_N
  const medal = grade(ok, 4, 6)
  const task = tasks[Math.min(i, TASKS_N - 1)]
  const choose = (v: number) => {
    if (done || pick !== null) return
    setPick(v)
    const good = v === task.answer
    if (good) {
      chime([784, 1046.5], 0.06, 0.1)
      setOk((o) => o + 1)
    } else pop(0.6)
    window.setTimeout(() => {
      setPick(null)
      setI((n) => n + 1)
      if (i + 1 >= TASKS_N) window.setTimeout(sparkle, 300)
    }, 650)
  }
  return (
    <Shell title={title('rechnen')} hint={done ? doneHint(medal) : pick === null ? `Was kommt raus? ${ok} richtig` : pick === task.answer ? 'Richtig!' : `Hm. Es war ${task.answer}.`} done={done} onDone={() => finish([medal])}>
      <svg viewBox="0 0 200 150" className="game-art">
        <rect x="0" y="0" width="200" height="150" fill="#fff8e4" />
        {Array.from({ length: 7 }, (_, k) => (
          <line key={k} x1="0" y1={20 + k * 20} x2="200" y2={20 + k * 20} stroke="#bfe6f2" strokeWidth="1" />
        ))}
        <line x1="30" y1="0" x2="30" y2="150" stroke="#ff9db0" strokeWidth="1.5" />
        {!done && (
          <text x="110" y="82" textAnchor="middle" fontSize="34" fontWeight="800" fill="#3a2c28" fontFamily="Fredoka, sans-serif">
            {task.text} = {pick === null ? '?' : pick}
          </text>
        )}
        {pick !== null && !done && (
          <text x="175" y="40" textAnchor="middle" fontSize="26" fill={pick === task.answer ? '#4fae5a' : '#d9534a'} fontFamily="Fredoka, sans-serif" className="drop">
            {pick === task.answer ? '✓' : '✗'}
          </text>
        )}
        {done && <MedalBadge medal={medal} />}
      </svg>
      <Scoreboard now={ok} max={TASKS_N} />
      {!done && (
        <div className="game-choices">
          {task.options.map((v) => (
            <button key={v} onPointerDown={() => choose(v)}>
              <b>{v}</b>
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

export const ARON_GAMES: Record<AronGameKind, () => ReactNode> = { torwurf: Torwurf, slalom: Slalom, sup: Sup, tacho: Tacho, grillen: Grillen, kanu: Kanu, fahrschule: Fahrschule, cockpit: Cockpit, wellen: Wellen, regatta: Regatta, rettung: Rettung, rechnen: Rechnen }
