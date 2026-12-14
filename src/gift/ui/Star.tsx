import { useEffect, useState } from 'react'
import { chime, pop, sparkle } from '../../audio/sound'
import { starScene } from '../actions'
import { bump, today } from '../inventory'
import { runtime } from '../runtime'
import { spiel } from '../story'
import { busy, useGift } from '../store'

/** Sternschnuppe gesehen: ein Knopf lädt zum Wünschen ein, dann schreibt er seinen Wunsch auf */
/** die Lichtspur einer Sternschnuppe: zieht einmal quer über den oberen Bildrand */
export function StarStreak() {
  const n = useGift((s) => s.starFx)
  const [show, setShow] = useState(0)
  useEffect(() => {
    if (!n) return
    setShow(n)
    const id = window.setTimeout(() => setShow(0), 1700)
    return () => window.clearTimeout(id)
  }, [n])
  if (!show) return null
  return (
    <div className={`star-streak ${show % 2 ? 'left' : ''}`} key={show} aria-hidden>
      <i />
    </div>
  )
}

export function StarWish() {
  const star = useGift((s) => s.star)
  const open = useGift((s) => s.starOpen)
  const quiet = useGift((s) => busy(s))
  const [text, setText] = useState('')
  // der Knopf bleibt nur eine Weile stehen
  useEffect(() => {
    if (!star) return
    const id = window.setTimeout(() => useGift.getState().star === star && !useGift.getState().starOpen && useGift.setState({ star: 0 }), 30000)
    return () => window.clearTimeout(id)
  }, [star])
  const T = spiel.sternschnuppe
  if (open) {
    const close = () => {
      pop(0.9)
      setText('')
      useGift.setState({ starOpen: false, star: 0 })
    }
    const send = () => {
      const wish = text.trim()
      if (!wish) return
      const s = useGift.getState()
      useGift.setState({ starOpen: false, star: 0, starWishes: [...s.starWishes, { date: today(), text: wish.slice(0, 120) }] })
      setText('')
      sparkle()
      chime([1046.5, 1318.5, 1568, 2093], 0.12, 0.09)
      runtime.fx.push({ kind: 'funkeln', x: runtime.player.x, y: 2.6, z: runtime.player.z, n: 14 })
      window.setTimeout(() => {
        useGift.setState({ card: { icon: 'stern', kicker: T.titel, title: wish.slice(0, 120), text: `${spiel.anna.name}: „${T.danach}“`, onEnd: () => bump('sternschnuppe') } })
      }, 700)
    }
    return (
      <div className="sheet-layer star-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
        <div className="sheet star-sheet">
          <div className="nameplate">{T.titel}</div>
          <p className="star-q">{T.frage}</p>
          <textarea className="star-input" value={text} maxLength={120} rows={3} placeholder={T.platz} onChange={(e) => setText(e.target.value)} />
          <button className="sheet-close" disabled={!text.trim()} onClick={send}>
            {T.senden}
          </button>
          <button className="star-skip" onClick={close}>
            {T.lieber}
          </button>
        </div>
      </div>
    )
  }
  if (!star || quiet) return null
  return (
    <button
      className="star-chip"
      onClick={() => {
        pop(1.4)
        starScene()
      }}
    >
      <span aria-hidden>★</span> {T.knopf}
      <small>Tippen!</small>
    </button>
  )
}
