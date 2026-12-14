import { useEffect, useRef, useState } from 'react'
import { chime, pop } from '../../audio/sound'
import { missionHint, missionSteps, missionText } from '../actions'
import { atmoLabel } from '../atmosphere'
import { spiel } from '../story'
import { toast } from '../inventory'
import { runtime } from '../runtime'
import { busy, currentChapter, levelInfo, useGift } from '../store'
import { HeartRow, LevelEmblem } from './Level'
import { MiniMap } from './MapView'

export function HeartIcon({ size = 18, color = '#ffd23f' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2.2l2.9 6.1 6.7.8-4.9 4.6 1.3 6.6L12 17l-6 3.3 1.3-6.6L2.4 9.1l6.7-.8Z" fill={color} stroke="#f6a23a" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  )
}

/** Oben: aktuelles Ziel, Herzen und Level, Karte, Einstellungen */
export function Hud() {
  const phase = useGift((s) => s.phase)
  const text = useGift((s) => missionText(s))
  const hint = useGift((s) => missionHint(s))
  const step = useGift((s) => {
    // zwischen zwei Missionen ist Pause: kein Schritt, kein Druck
    if (s.stage === 'brief' && s.phase === 'play') return s.call ? 'Anna hat was Neues' : 'Pause'
    const m = missionSteps(s)
    const at = m.steps.findIndex((st) => st.now)
    return at >= 0 && m.steps.length > 1 ? `Schritt ${at + 1} von ${m.steps.length}` : ''
  })
  // Jahreszeit, Wetter und Tageszeit: ab und zu nachsehen
  const [mood, setMood] = useState(atmoLabel)
  useEffect(() => {
    const id = window.setInterval(() => setMood(atmoLabel()), 1500)
    return () => window.clearInterval(id)
  }, [])
  const done = useGift((s) => s.done.length)
  const hearts = useGift((s) => s.hearts.length)
  const bump = useGift((s) => s.heartBump)
  const dim = useGift((s) => !!s.dialog || !!s.photos || !!s.reward || !!s.letter)
  const film = useGift((s) => s.film || !!s.duo)
  const pill = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (bump > 0) pill.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' })
  }, [bump])
  if (phase !== 'play') return null
  const lv = levelInfo(done, hearts)
  return (
    <div className={`hud-top g-hud ${dim ? 'dim' : ''} ${film ? 'film' : ''}`}>
      <div className="g-left">
        <button
          className="pill mission"
          key={text}
          aria-label="Mission ansehen"
          onClick={() => {
            pop(1.1)
            useGift.setState({ missionOpen: true })
          }}
        >
          <HeartIcon size={17} />
          <span className="mission-text">
            {step && <small>{step}</small>}
            {text}
            {hint && <em>{hint}</em>}
          </span>
          <span className="mission-more" aria-hidden>
            ›
          </span>
        </button>
        <button
          className={`pill level ${lv.toNext > 0 && lv.toNext <= 2 ? 'soon' : ''}`}
          ref={pill}
          id="heart-pill"
          aria-label="Unsere Reise ansehen"
          onClick={() => {
            pop(1.1)
            useGift.setState({ journeyOpen: true })
          }}
        >
          <LevelEmblem level={lv.level} size={38} />
          <span className="level-text">
            <span className="level-name">{spiel.levels[lv.level]}</span>
            {lv.span > 0 ? (
              <HeartRow have={lv.have} total={lv.span} size={9} />
            ) : (
              <b className="level-count">
                {done + hearts}
                <HeartIcon size={12} />
              </b>
            )}
          </span>
        </button>
        <div className="pill mood">{mood}</div>
      </div>
      <div className="g-right">
        <MiniMap />
        <button
          className="round-btn small-btn"
          aria-label="Einstellungen"
          onClick={() => {
            pop()
            useGift.setState({ settingsOpen: true })
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden fill="none" stroke="#6b5434" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9" />
          </svg>
        </button>
      </div>
    </div>
  )
}

/**
 * Zwischen den Missionen ist freie Zeit. Nichts startet von selbst: Er holt sich die nächste bei Anna.
 * Nach einer Weile (nur gespielte Zeit zählt) sucht sie ihn von sich aus, winkt – und wartet, bis er sie antippt.
 */
export function Director() {
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = useGift.getState()
      if (s.phase !== 'play' || s.stage !== 'brief' || !currentChapter(s)) {
        runtime.rest = 0
        if (s.call) useGift.setState({ call: null })
        return
      }
      if (document.visibilityState !== 'visible' || busy(s) || s.call) return
      runtime.rest += 1
      if (runtime.rest < runtime.callAfter) return
      useGift.setState({ call: 'kommt' })
      chime([523.3, 659.3], 0.16, 0.07)
      toast(s.scene === 'home' ? spiel.pause.klopfen : `${spiel.anna.name} sucht dich`, 'herz')
    }, 1000)
    return () => window.clearInterval(id)
  }, [])
  return null
}
