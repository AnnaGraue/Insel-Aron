import { pop } from '../../audio/sound'
import { buildProject } from '../extras'
import { spiel } from '../story'
import { useGift } from '../store'
import { Icon } from './Icons'

/** Papas Bastelliste in der Garage: welche Projekte es gibt, wie viele Teile fehlen, und der Knopf zum Bauen */
export function BastelSheet() {
  const open = useGift((s) => s.bastelOpen)
  const teile = useGift((s) => s.bag.teil ?? 0)
  const plans = useGift((s) => s.plans)
  if (!open) return null
  const b = spiel.bastel
  const close = () => {
    pop(0.9)
    useGift.setState({ bastelOpen: false })
  }
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet journey-sheet plans-sheet bastel-sheet">
        <div className="nameplate">{b.name}</div>
        <div className="journey-scroll">
          <div className="kasse-top">
            <Icon id="teil" size={74} />
            <div>
              <small>{b.teil.name}e in der Tasche</small>
              <b>
                {teile} <Icon id="teil" size={26} />
              </b>
              <em>{teile > 0 ? b.los.split('.')[0] + '?' : b.intro[1].text}</em>
            </div>
          </div>
          <ul className="plan-list">
            {b.projekte.map((p, i) => {
              const done = plans.includes(p.id)
              const can = teile >= p.teile
              return (
                <li key={p.id} className={`plan ${done ? 'done' : ''}`} style={{ rotate: `${((i % 3) - 1) * 0.7}deg` }}>
                  <span className="plan-pin" aria-hidden />
                  <Icon id={'plan:' + p.id} size={50} />
                  <div className="plan-text">
                    <b>{p.name}</b>
                    <i>{done ? p.fertig : p.text}</i>
                    {!done && (
                      <div className="plan-bar">
                        <span style={{ width: `${Math.min(100, (teile / p.teile) * 100)}%` }} />
                      </div>
                    )}
                  </div>
                  {done ? (
                    <span className="plan-stamp">gebaut</span>
                  ) : can ? (
                    <button
                      className="plan-go"
                      onClick={() => {
                        pop(1.3)
                        buildProject(p.id)
                      }}
                    >
                      Bauen
                    </button>
                  ) : (
                    <span className="plan-cost">
                      {teile}/{p.teile} <Icon id="teil" size={18} />
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
        <button className="sheet-close" onClick={close}>
          Weiter
        </button>
      </div>
    </div>
  )
}
