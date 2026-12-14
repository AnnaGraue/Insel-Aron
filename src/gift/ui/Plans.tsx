import { pop } from '../../audio/sound'
import { fulfil, sell, valueOf } from '../plans'
import { spiel } from '../story'
import { useGift } from '../store'
import { THINGS, thingName } from '../things'
import { Icon } from './Icons'

/** Einmachglas mit Talern: füllt sich sichtbar */
function Jar({ taler, size = 96 }: { taler: number; size?: number }) {
  const fill = Math.min(1, taler / 120)
  const top = 50 - fill * 30
  return (
    <svg className="jar" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <clipPath id="jar-in">
          <path d="M17 20c-3 2-5 5-5 9v20a7 7 0 0 0 7 7h26a7 7 0 0 0 7-7V29c0-4-2-7-5-9Z" />
        </clipPath>
      </defs>
      <path d="M17 20c-3 2-5 5-5 9v20a7 7 0 0 0 7 7h26a7 7 0 0 0 7-7V29c0-4-2-7-5-9Z" fill="#eaf6ff" stroke="#b9d6ea" strokeWidth="2" />
      <g clipPath="url(#jar-in)">
        <rect x="10" y={top} width="44" height="60" fill="#ffd23f" />
        <path d={`M10 ${top}c6-4 10 3 16 0s10-4 16 0 8 2 12 0`} fill="none" stroke="#f0b000" strokeWidth="2.4" />
        {taler > 0 && [16, 26, 37, 46, 21, 41].map((x, i) => <ellipse key={i} cx={x} cy={52 - (i % 3) * 5} rx="5" ry="2" fill="#f0b000" opacity=".8" />)}
      </g>
      <path d="M18 24c-2 2-3 4-3 7v10" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".9" />
      <rect x="15" y="10" width="34" height="10" rx="4" fill="#ff6f88" />
      <rect x="15" y="16" width="34" height="4" rx="2" fill="#e0486a" />
      <path d="M32 41c-3.800-3-6-5.200-6-7.800 0-1.800 1.400-3 3-3 1.200 0 2.300.6 3 1.800.7-1.200 1.800-1.800 3-1.800 1.600 0 3 1.200 3 3 0 2.600-2.200 4.800-6 7.800Z" fill="#fff" opacity=".92" />
    </svg>
  )
}

/** Brett „Pläne für uns“: Annas Zettel, was es kostet, und der Knopf zum Erfüllen */
export function PlansSheet() {
  const open = useGift((s) => s.plansOpen)
  const taler = useGift((s) => s.taler)
  const plans = useGift((s) => s.plans)
  if (!open) return null
  const k = spiel.kasse
  const close = () => {
    pop(0.9)
    useGift.setState({ plansOpen: false })
  }
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet journey-sheet plans-sheet">
        <div className="nameplate">{k.tafel}</div>
        <div className="journey-scroll">
          <div className="kasse-top">
            <Jar taler={taler} />
            <div>
              <small>{k.name}</small>
              <b>
                {taler} <Icon id="taler" size={26} />
              </b>
              <em>{taler > 0 ? k.einleitung : k.leer}</em>
            </div>
          </div>
          <ul className="plan-list">
            {k.plaene.map((p, i) => {
              const done = plans.includes(p.id)
              const can = taler >= p.preis
              return (
                <li key={p.id} className={`plan ${done ? 'done' : ''}`} style={{ rotate: `${((i % 3) - 1) * 0.7}deg` }}>
                  <span className="plan-pin" aria-hidden />
                  <Icon id={'plan:' + p.id} size={50} />
                  <div className="plan-text">
                    <b>{p.name}</b>
                    <i>{done ? p.erfuellt : p.wunsch}</i>
                    {!done && (
                      <div className="plan-bar">
                        <span style={{ width: `${Math.min(100, (taler / p.preis) * 100)}%` }} />
                      </div>
                    )}
                  </div>
                  {done ? (
                    <span className="plan-stamp">erfüllt</span>
                  ) : can ? (
                    <button
                      className="plan-go"
                      onClick={() => {
                        pop(1.3)
                        fulfil(p.id)
                      }}
                    >
                      {k.erfuellen}
                    </button>
                  ) : (
                    <span className="plan-cost">
                      {p.preis} <Icon id="taler" size={18} />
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

/** Tauschkiste: Gesammeltes hineinlegen, Taler wandern in die Reisekasse */
export function TradeSheet() {
  const open = useGift((s) => s.tradeOpen)
  const taler = useGift((s) => s.taler)
  const bag = useGift((s) => s.bag)
  if (!open) return null
  const k = spiel.kasse
  const close = () => {
    pop(0.9)
    useGift.setState({ tradeOpen: false })
  }
  const items = Object.keys(bag).filter((id) => bag[id] > 0 && THINGS[id] && valueOf(id) > 0)
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet journey-sheet plans-sheet">
        <div className="nameplate">{k.kiste.name}</div>
        <div className="journey-scroll">
          <div className="kasse-top">
            <Jar taler={taler} size={74} />
            <div>
              <small>{k.name}</small>
              <b>
                {taler} <Icon id="taler" size={26} />
              </b>
              <em>{k.kiste.text}</em>
            </div>
          </div>
          {items.length ? (
            <ul className="trade-list">
              {items.map((id) => (
                <li key={id}>
                  <Icon id={id} size={40} />
                  <div>
                    <b>
                      {bag[id]} {thingName(id, bag[id])}
                    </b>
                    <span>
                      je {valueOf(id)} <Icon id="taler" size={15} />
                    </span>
                  </div>
                  <button className="trade-btn" onClick={() => sell(id, 1)}>
                    1
                  </button>
                  {bag[id] > 1 && (
                    <button className="trade-btn all" onClick={() => sell(id, bag[id])}>
                      Alle
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="bag-empty">{k.kiste.leer}</p>
          )}
          {items.length > 0 && <p className="trade-tip">{k.kiste.tipp}</p>}
        </div>
        <button className="sheet-close" onClick={close}>
          Fertig
        </button>
      </div>
    </div>
  )
}
