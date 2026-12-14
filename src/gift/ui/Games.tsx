import { useEffect, useRef, useState, type ReactNode } from 'react'
import { chime, pop, sparkle } from '../../audio/sound'
import { pour, thud } from '../sounds'
import { isAronGame, spiel, type OldGameKind } from '../story'
import { ARON_GAMES } from './GamesAron'
import { useGift } from '../store'

/**
 * Kleine Spiele zu einzelnen Erinnerungen: Gitarre am See, Bagels belegen, Kakaozeremonie,
 * Pfeffer mahlen, tanzen. Keins davon kann man verlieren. Die Beschriftungen hier sind neutrale
 * Spieltexte; alles, was Anna dazu sagt, steht in `spiel.json`.
 */

export const finish = (result?: string[]) => useGift.getState().game?.onDone(result)

export function Shell({ title, hint, children, done, doneLabel = 'Weiter', onDone }: { title: string; hint: string; children: ReactNode; done: boolean; doneLabel?: string; onDone: () => void }) {
  return (
    <div className="sheet-layer game-layer">
      <div className="sheet game">
        <div className="nameplate">{title}</div>
        {children}
        <div className="game-hint" key={hint}>
          {hint}
        </div>
        {done && (
          <button className="sheet-close game-done" onClick={onDone}>
            {doneLabel}
          </button>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Gitarre

const STRINGS = [196, 246.94, 293.66, 392]
const STRING_COLORS = ['#ff8a3d', '#ffd23f', '#7fdc8a', '#59b7ee']
const MELODY = [
  [0, 2, 3],
  [3, 2, 1, 2],
  [0, 1, 2, 3, 2],
]
const pluck = (i: number) => chime([STRINGS[i], STRINGS[i] * 2], 0.012, 0.13, 'triangle')

function Guitar() {
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<'zeigen' | 'spielen' | 'fast' | 'gut' | 'fertig'>('zeigen')
  const [lit, setLit] = useState(-1)
  const [pos, setPos] = useState(0)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  // die Melodie vorspielen
  useEffect(() => {
    if (phase !== 'zeigen') return
    const seq = MELODY[round]
    seq.forEach((s, i) =>
      later(
        () => {
          setLit(s)
          pluck(s)
        },
        600 + i * 560,
      ),
    )
    later(
      () => {
        setLit(-1)
        setPos(0)
        setPhase('spielen')
      },
      600 + seq.length * 560 + 150,
    )
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      timers.current = []
    }
  }, [phase, round])

  const tap = (i: number) => {
    if (phase !== 'spielen') return
    pluck(i)
    setLit(i)
    later(() => setLit(-1), 220)
    if (MELODY[round][pos] !== i) {
      setPhase('fast')
      later(() => setPhase('zeigen'), 900)
      return
    }
    if (pos + 1 < MELODY[round].length) return setPos(pos + 1)
    if (round + 1 < MELODY.length) {
      later(() => {
        setRound(round + 1)
        setPhase('zeigen')
      }, 700)
      setPhase('gut')
      return
    }
    // geschafft: ein ganzer Akkord
    later(() => chime([196, 246.94, 293.66, 392, 493.88, 587.33], 0.07, 0.12, 'triangle'), 350)
    later(sparkle, 700)
    setPhase('fertig')
  }
  const hint = {
    zeigen: 'Hör zu …',
    spielen: `Jetzt du: zupf die Saiten nach (${pos}/${MELODY[round].length})`,
    fast: 'Fast! Hör nochmal hin …',
    gut: 'Schön! Es geht weiter …',
    fertig: 'Der See ist ganz still. Nur ihr zwei und die Gitarre.',
  }[phase]
  return (
    <Shell title="Gitarre am See" hint={hint} done={phase === 'fertig'} onDone={() => finish()}>
      <div className="game-rounds">
        {MELODY.map((_, i) => (
          <i key={i} className={i < round || phase === 'fertig' ? 'on' : i === round ? 'now' : ''} />
        ))}
      </div>
      <div className={`guitar ${phase}`}>
        <div className="guitar-hole" />
        {STRINGS.map((_, i) => (
          <button key={i} className={`string ${lit === i ? 'lit' : ''}`} style={{ ['--c' as string]: STRING_COLORS[i] }} onPointerDown={() => tap(i)} aria-label={`Saite ${i + 1}`}>
            <span />
          </button>
        ))}
      </div>
    </Shell>
  )
}

// ---------------------------------------------------------------- Bagel

interface Topping {
  name: string
  color: string
  /** Form der Schicht */
  art: 'creme' | 'scheiben' | 'streu' | 'ei'
  extra?: string
}
const BAGEL_STEPS: { frage: string; wahl: Topping[] }[] = [
  {
    frage: 'Welcher Bagel darf es sein?',
    wahl: [
      { name: 'Sesam', color: '#f6e2a0', art: 'streu' },
      { name: 'Mohn', color: '#3a3340', art: 'streu' },
      { name: 'Körner', color: '#8a6a4a', art: 'streu' },
    ],
  },
  {
    frage: 'Was streichst du drauf?',
    wahl: [
      { name: 'Frischkäse', color: '#fffaf0', art: 'creme' },
      { name: 'Avocado', color: '#a8cf6a', art: 'creme' },
      { name: 'Hummus', color: '#e3c58a', art: 'creme' },
    ],
  },
  {
    frage: 'Und obendrauf?',
    wahl: [
      { name: 'Lachs', color: '#ff9a7a', art: 'scheiben' },
      { name: 'Spiegelei', color: '#ffffff', art: 'ei', extra: '#ffc93d' },
      { name: 'Tomate-Mozzarella', color: '#e8564a', art: 'scheiben', extra: '#fffaf0' },
    ],
  },
  {
    frage: 'Das fancy Extra?',
    wahl: [
      { name: 'Granatapfel', color: '#c9304a', art: 'streu' },
      { name: 'Rucola', color: '#5fa05c', art: 'streu' },
      { name: 'Blaubeeren', color: '#4a5a9c', art: 'streu' },
    ],
  },
]

function BagelArt({ picks, closed }: { picks: Topping[]; closed: boolean }) {
  const [seeds, spread, top, extra] = picks
  const dots = (color: string, y: number, n: number, rx: number, r = 2.6) =>
    Array.from({ length: n }, (_, i) => <circle key={i} cx={100 + Math.cos(i * 2.4) * rx * (0.35 + ((i * 37) % 60) / 100)} cy={y + Math.sin(i * 1.7) * 4} r={r} fill={color} />)
  return (
    <svg viewBox="0 0 200 170" className="game-art">
      <ellipse cx="100" cy="146" rx="86" ry="16" fill="#8fbf4a" />
      <ellipse cx="100" cy="142" rx="74" ry="12" fill="#a6d262" />
      {/* untere Hälfte */}
      <path d="M40 126c0-12 26-20 60-20s60 8 60 20c0 10-26 16-60 16s-60-6-60-16Z" fill="#d9a05b" />
      <ellipse cx="100" cy="121" rx="58" ry="13" fill="#f3d9a4" />
      {spread && <path className="drop" d="M44 118c4-12 30-16 56-16s52 4 56 16c-6 9-30 11-56 11s-50-2-56-11Z" fill={spread.color} />}
      {top?.art === 'scheiben' && (
        <g className="drop">
          {[-34, -10, 14, 36].map((dx, i) => (
            <ellipse key={i} cx={100 + dx} cy={110 - (i % 2) * 3} rx="20" ry="8" fill={top.extra && i % 2 ? top.extra : top.color} />
          ))}
        </g>
      )}
      {top?.art === 'ei' && (
        <g className="drop">
          <path d="M52 110c4-12 28-14 48-12s44 2 48 12c-8 10-28 10-48 10s-42 0-48-10Z" fill={top.color} />
          <ellipse cx="104" cy="106" rx="15" ry="8" fill={top.extra} />
        </g>
      )}
      {extra && <g className="drop">{dots(extra.color, 100, 13, 56, extra.name === 'Rucola' ? 4.2 : 3.2)}</g>}
      {/* obere Hälfte */}
      {closed && (
        <g className="drop lid">
          <path d="M42 92c0-26 26-40 58-40s58 14 58 40c-8 8-30 10-58 10s-50-2-58-10Z" fill="#d9a05b" />
          <path d="M56 80c6-14 24-20 44-20" stroke="#f0c98a" strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="100" cy="62" rx="12" ry="5" fill="#b98146" />
          {seeds && dots(seeds.color, 76, 16, 50, 2.2)}
        </g>
      )}
    </svg>
  )
}

function Bagel() {
  const [picks, setPicks] = useState<Topping[]>([])
  const [closed, setClosed] = useState(false)
  const step = BAGEL_STEPS[picks.length]
  const pick = (t: Topping) => {
    pop(1 + picks.length * 0.15)
    const next = [...picks, t]
    setPicks(next)
    if (next.length >= BAGEL_STEPS.length)
      window.setTimeout(() => {
        setClosed(true)
        thud(1.4)
        window.setTimeout(sparkle, 250)
      }, 450)
  }
  return (
    <Shell title="Bagel-Küche" hint={step ? step.frage : closed ? `${picks.map((p) => p.name).join(' · ')}` : 'Deckel drauf …'} done={closed} doneLabel="Servieren" onDone={() => finish(picks.map((p) => p.name))}>
      <BagelArt picks={picks} closed={closed} />
      {step && (
        <div className="game-choices">
          {step.wahl.map((t) => (
            <button key={t.name} onClick={() => pick(t)}>
              <i style={{ background: t.color }} />
              {t.name}
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Kakaozeremonie

function Cacao() {
  const [fill, setFill] = useState(0)
  const [warm, setWarm] = useState(false)
  const [wish, setWish] = useState('')
  const [sips, setSips] = useState(0)
  const phase = fill < 3 ? 'giessen' : !warm ? 'waermen' : !wish ? 'wunsch' : sips < 3 ? 'trinken' : 'fertig'
  const level = Math.max(0, fill - sips) / 3
  const tapCup = () => {
    if (phase === 'waermen') {
      setWarm(true)
      chime([392, 523.25], 0.12, 0.09)
    } else if (phase === 'trinken') {
      setSips(sips + 1)
      pop(0.7 + sips * 0.1)
      if (sips + 1 >= 3) window.setTimeout(sparkle, 300)
    }
  }
  const hint = {
    giessen: 'Schenk dir warmen Kakao ein',
    waermen: 'Leg beide Hände um die Tasse (tippe sie an)',
    wunsch: 'Wofür trinkst du diesen Kakao?',
    trinken: `Auf ${wish}! Trink in drei ruhigen Schlucken (${sips}/3)`,
    fertig: `Auf ${wish}. Warm bis in die Zehen.`,
  }[phase]
  return (
    <Shell title="Kakaozeremonie" hint={hint} done={phase === 'fertig'} onDone={() => finish([wish])}>
      <svg viewBox="0 0 200 170" className={`game-art cacao ${warm ? 'warm' : ''}`} onPointerDown={tapCup}>
        <ellipse cx="100" cy="150" rx="80" ry="12" fill="#e9c9a0" />
        {[30, 170].map((x) => (
          <g key={x}>
            <rect x={x - 6} y="118" width="12" height="28" rx="3" fill="#fff3d6" />
            <path className="flame" d={`M${x} 100c5 7 5 12 0 16c-5-4-5-9 0-16Z`} fill="#ffb84d" />
          </g>
        ))}
        {[52, 148].map((x, i) => (
          <circle key={x} cx={x} cy="150" r="6" fill={i ? '#ffd23f' : '#ff9fbf'} />
        ))}
        {level > 0 && warm && (
          <g className="steam">
            <path d="M84 52c-8-10 8-14 0-26" />
            <path d="M100 48c-8-10 8-14 0-26" />
            <path d="M116 52c-8-10 8-14 0-26" />
          </g>
        )}
        <path d="M142 80c20-2 24 30 0 30" fill="none" stroke="#d9b98a" strokeWidth="12" strokeLinecap="round" />
        <path d="M142 80c20-2 24 30 0 30" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
        <path d="M58 70h84v36c0 24-18 38-42 38s-42-14-42-38Z" fill="#ffffff" stroke="#d9b98a" strokeWidth="3" />
        <clipPath id="cup">
          <path d="M62 72h76v34c0 22-16 34-38 34s-38-12-38-34Z" />
        </clipPath>
        <rect className="cacao-level" clipPath="url(#cup)" x="58" width="84" y={140 - level * 62} height="80" fill="#6b3a22" />
        <rect clipPath="url(#cup)" x="58" width="84" y={140 - level * 62} height="5" fill="#8a5232" opacity={level > 0 ? 1 : 0} />
        <path d="M86 118c-5-4-8-7-8-11 0-3 2-5 5-5 2 0 3 1 4 3 1-2 2-3 4-3 3 0 5 2 5 5 0 4-3 7-10 11Z" fill="#ff4f6d" opacity={warm ? 0.9 : 0} transform="translate(13 2)" />
      </svg>
      {phase === 'giessen' && (
        <div className="game-choices one">
          <button
            onClick={() => {
              pour()
              setFill(fill + 1)
            }}
          >
            Einschenken
          </button>
        </div>
      )}
      {phase === 'wunsch' && (
        <div className="game-choices">
          {spiel.kakao.wuensche.map((w) => (
            <button
              key={w}
              onClick={() => {
                chime([523.25, 659.25, 783.99], 0.1, 0.09)
                setWish(w)
              }}
            >
              {w}
            </button>
          ))}
        </div>
      )}
      {phase === 'trinken' && (
        <div className="game-choices one">
          <button onClick={tapCup}>Ein Schluck</button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Pfeffermühle

function Mill() {
  const [turns, setTurns] = useState(0)
  const need = 6
  const done = turns >= need
  const turn = () => {
    if (done) return
    thud(1.9 + (turns % 2) * 0.3)
    setTurns(turns + 1)
    if (turns + 1 >= need) window.setTimeout(sparkle, 250)
  }
  return (
    <Shell title="Tomate-Mozzarella" hint={done ? 'Fertig. Sieht aus wie im Restaurant.' : `Dreh die große Pfeffermühle (${turns}/${need})`} done={done} doneLabel="Servieren" onDone={() => finish()}>
      <svg viewBox="0 0 200 170" className="game-art" onPointerDown={turn}>
        <ellipse cx="92" cy="138" rx="84" ry="20" fill="#e9a23b" />
        <ellipse cx="92" cy="134" rx="70" ry="15" fill="#f3b85a" />
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse key={i} cx={38 + i * 13.5} cy={132 - Math.sin(i * 0.4) * 3} rx="15" ry="9" fill={i % 2 ? '#fffaf0' : '#e8564a'} stroke={i % 2 ? '#eadfc8' : '#c9423a'} strokeWidth="1.5" />
        ))}
        {[60, 92, 124].map((x) => (
          <path key={x} d={`M${x} 124c4-6 10-6 12 0c-4 3-8 3-12 0Z`} fill="#5fa05c" />
        ))}
        {Array.from({ length: turns * 7 }, (_, i) => (
          <circle key={i} className="drop" cx={40 + ((i * 53) % 104)} cy={124 + ((i * 29) % 16)} r="1.5" fill="#2f2a26" />
        ))}
        <g className="mill" key={turns} style={{ transformOrigin: '150px 60px' }}>
          <path d="M138 96l-6-30c-1-8 6-12 6-22 0-8 4-12 12-12s12 4 12 12c0 10 7 14 6 22l-6 30Z" fill="#26221f" />
          <circle cx="150" cy="24" r="10" fill="#26221f" />
          <circle cx="150" cy="13" r="3.5" fill="#c9ced6" />
          <path d="M142 50c2 8 0 22-2 34" stroke="#4a443e" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      </svg>
      {!done && (
        <div className="game-choices one">
          <button onClick={turn}>Drehen</button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- Tanzen

const MOVES = [
  { name: 'Links', sign: '←' },
  { name: 'Arme hoch', sign: '↑' },
  { name: 'Drehen', sign: '⟳' },
  { name: 'Rechts', sign: '→' },
]
const DANCE = [0, 3, 1, 2, 0, 3, 2, 1]
const DRUM = [196, 261.63, 329.63, 392]

function Dance() {
  const [pos, setPos] = useState(0)
  const [last, setLast] = useState(-1)
  const done = pos >= DANCE.length
  const tap = (i: number) => {
    if (done) return
    if (DANCE[pos] !== i) return pop(0.6)
    thud(1 + i * 0.15)
    chime([DRUM[i], DRUM[i] * 1.5], 0.05, 0.08, 'triangle')
    setLast(i)
    setPos(pos + 1)
    if (pos + 1 >= DANCE.length) window.setTimeout(sparkle, 250)
  }
  return (
    <Shell title="Ecstatic Dance" hint={done ? 'Barfuß, verschwitzt, glücklich.' : `Tanz mit: tippe die Bewegung, die leuchtet (${pos}/${DANCE.length})`} done={done} onDone={() => finish()}>
      <svg viewBox="0 0 200 150" className="game-art">
        {[20, 60, 100, 140, 180].map((x, i) => (
          <circle key={x} className="flame" cx={x} cy={18 + (i % 2) * 8} r="6" fill={['#ffd23f', '#ff4f6d', '#59b7ee', '#7fdc8a', '#c69bff'][i]} />
        ))}
        <ellipse cx="100" cy="138" rx="70" ry="9" fill="#c2925c" />
        <g className={`dancer move${last}`} key={pos}>
          <circle cx="100" cy="52" r="17" fill="#f3c9a5" />
          <path d="M84 48c0-14 8-20 16-20s16 6 16 20c-6-8-26-8-32 0Z" fill="#7a5236" />
          <rect x="86" y="68" width="28" height="38" rx="12" fill="#3b8fe3" />
          <path className="arm-l" d="M88 76l-20 14" stroke="#3b8fe3" strokeWidth="9" strokeLinecap="round" />
          <path className="arm-r" d="M112 76l20 14" stroke="#3b8fe3" strokeWidth="9" strokeLinecap="round" />
          <path d="M94 104v26M106 104v26" stroke="#4c5a78" strokeWidth="9" strokeLinecap="round" />
        </g>
      </svg>
      {!done && (
        <div className="game-choices four">
          {MOVES.map((m, i) => (
            <button key={m.name} className={DANCE[pos] === i ? 'lit' : ''} onPointerDown={() => tap(i)} aria-label={m.name}>
              <b>{m.sign}</b>
              {m.name}
            </button>
          ))}
        </div>
      )}
    </Shell>
  )
}

const OLD_GAMES: Record<OldGameKind, () => ReactNode> = { gitarre: Guitar, bagel: Bagel, kakao: Cacao, mahlen: Mill, tanzen: Dance }

export function GamePop() {
  const game = useGift((s) => s.game)
  if (!game) return null
  const View = isAronGame(game.kind) ? ARON_GAMES[game.kind] : OLD_GAMES[game.kind]
  return <View />
}
