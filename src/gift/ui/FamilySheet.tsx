import { useEffect, useRef } from 'react'
import { pop } from '../../audio/sound'
import { familyAct } from '../actions'
import { spiel } from '../story'
import { useGift } from '../store'
import { Icon } from './Icons'

/** Bei Mama oder Papa: was die beiden zusammen tun. Jede Figur hat ihre eigenen Sachen. */
export function FamilySheet() {
  const who = useGift((s) => s.familyOpen)
  const fresh = useRef(0)
  useEffect(() => {
    if (who) fresh.current = performance.now()
  }, [who])
  if (!who) return null
  const f = spiel.familie[who]
  const name = who === 'mama' ? 'Mama' : 'Papa'
  const close = () => {
    pop(0.9)
    useGift.setState({ familyOpen: null })
  }
  return (
    <div className="sheet-layer duo-layer" onPointerUp={(e) => e.target === e.currentTarget && performance.now() - fresh.current > 350 && close()}>
      <div className="sheet duo-sheet">
        <div className={`nameplate who-${who}`}>{spiel.familie.titel.replace('{name}', name)}</div>
        <div className="duo-grid">
          {f.aktionen.map((a, i) => (
            <button key={a.id} className="duo-tile" style={{ animationDelay: `${i * 35}ms` }} onClick={() => performance.now() - fresh.current > 250 && familyAct(who, a.id)}>
              <span className="duo-ico">
                <Icon id={a.icon} size={44} />
              </span>
              <b>{a.name}</b>
            </button>
          ))}
        </div>
        <button className="sheet-close" onClick={close}>
          Zurück
        </button>
      </div>
    </div>
  )
}
