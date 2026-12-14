import { pop } from '../../audio/sound'
import { personHere } from '../Residents'
import { spiel, type Look, type Person } from '../story'
import { useGift } from '../store'
import { thingName } from '../things'
import { HeartIcon } from './Hud'
import { Icon } from './Icons'

/** kleines gezeichnetes Porträt aus den Farben der Figur */
export function Avatar({ look, size = 64, unknown = false }: { look: Look; size?: number; unknown?: boolean }) {
  if (unknown)
    return (
      <svg className="avatar" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="32" r="30" fill="#efe6cf" />
        <text x="32" y="43" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="700" fontSize="30" fill="#b9a988">
          ?
        </text>
      </svg>
    )
  const long = look.frisur === 'lang' || look.frisur === 'schulterlang'
  const curly = look.frisur === 'locken' || look.frisur === 'wuschel'
  const brow = look.brauen ?? look.haare
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <clipPath id="avc">
          <circle cx="32" cy="32" r="30" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="30" fill="#fff1cc" />
      <g clipPath="url(#avc)">
        {long && <path d={look.frisur === 'lang' ? 'M13 30C13 14 51 14 51 30V58H13Z' : 'M14 30C14 15 50 15 50 30V46H14Z'} fill={look.haare} />}
        <path d="M10 66C10 52 20 47 32 47s22 5 22 19Z" fill={look.oberteil} />
        {look.kapuze && <path d="M19 50C22 44 42 44 45 50 41 54 23 54 19 50Z" fill={look.oberteil} stroke="rgba(0,0,0,.12)" />}
        <rect x="27.5" y="40" width="9" height="9" rx="4" fill={look.haut} />
        <ellipse cx="32" cy="29.5" rx="15" ry="15.5" fill={look.haut} />
        {look.bart && <path d="M18.5 31C19 43 26 46.5 32 46.5S45 43 45.500000000000004 31C42 35 37 36.5 32 36.5S22 35 18.5 31Z" fill={look.bartFarbe ?? look.haare} />}
        {curly ? (
          <g fill={look.haare}>
            <circle cx="20" cy="19" r="7.5" />
            <circle cx="29" cy="14.500000000000002" r="8" />
            <circle cx="39" cy="15.5" r="7.5" />
            <circle cx="46" cy="21.5" r="6.5" />
            <circle cx="16.5" cy="26" r="5" />
          </g>
        ) : (
          <path d="M16.5 28C15 12 49 12 47.5 28 44 21 38 18.5 32 18.5S20 21 16.5 28Z" fill={look.haare} />
        )}
        <ellipse cx="25.5" cy="30.5" rx="2" ry="2.6" fill="#3b2f25" />
        <ellipse cx="38.5" cy="30.5" rx="2" ry="2.6" fill="#3b2f25" />
        <circle cx="26.2" cy="29.6" r="0.7" fill="#fff" />
        <circle cx="39.2" cy="29.6" r="0.7" fill="#fff" />
        <path d="M22.5 25.5q3-1.6 6 0M35.5 25.5q3-1.6 6 0" fill="none" stroke={brow} strokeWidth="1.5" strokeLinecap="round" />
        <ellipse cx="21.5" cy="35.5" rx="3" ry="1.8" fill="#ff9db0" opacity="0.55" />
        <ellipse cx="42.5" cy="35.5" rx="3" ry="1.8" fill="#ff9db0" opacity="0.55" />
        <path d="M28 37.5q4 3.4 8 0" fill="none" stroke={look.bart ? '#fff' : '#a8553f'} strokeWidth="1.7" strokeLinecap="round" />
        {look.brille && (
          <g fill="rgba(255,255,255,.25)" stroke="#4a3a2a" strokeWidth="1.5">
            <circle cx="25.5" cy="30.5" r="5" />
            <circle cx="38.5" cy="30.5" r="5" />
            <path d="M30.5 30.5h3" fill="none" />
          </g>
        )}
      </g>
      <circle cx="32" cy="32" r="29" fill="none" stroke="#fff" strokeWidth="3" />
    </svg>
  )
}

const wishState = (p: Person, counts: Record<string, number>) => counts['wunsch:' + p.id] ?? 0

/** Steckbrief: wer das ist, woran man ihn erkennt, was er mag und was er sich wünscht */
export function ProfileCard() {
  const id = useGift((s) => s.profile)
  const counts = useGift((s) => s.counts)
  const p = spiel.personen.find((x) => x.id === id)
  if (!p) return null
  const t = spiel.freunde.steckbrief
  const wish = wishState(p, counts)
  const close = () => {
    pop(0.9)
    useGift.setState({ profile: null })
  }
  return (
    <div className="overlay card-layer" onPointerUp={close}>
      <div className="profile">
        <div className="profile-pin" aria-hidden />
        <div className="profile-kicker">{(counts['rede:' + p.id] ?? 0) <= 1 ? t.kicker : 'Steckbrief'}</div>
        <div className="profile-head">
          <Avatar look={p.look} size={96} />
          <div>
            <b>{p.name}</b>
            <span>{p.rolle}</span>
          </div>
        </div>
        <dl>
          <dt>{t.zuhause}</dt>
          <dd>{p.steckbrief.zuhause}</dd>
          <dt>{t.erkennst}</dt>
          <dd>{p.steckbrief.erkennst}</dd>
          <dt>{t.liebt}</dt>
          <dd>{p.steckbrief.liebt}</dd>
          {wish > 0 && (
            <>
              <dt>{wish === 2 ? t.erfuellt : t.wunsch}</dt>
              <dd className={wish === 2 ? 'done' : ''}>
                <Icon id={p.wunsch.ding} size={22} /> {p.wunsch.anzahl} {thingName(p.wunsch.ding, p.wunsch.anzahl)}
                {wish === 2 && <HeartIcon size={15} />}
              </dd>
            </>
          )}
        </dl>
      </div>
      <div className="tap-hint">Tippen: weiter</div>
    </div>
  )
}

/** in „Unsere Reise“: alle Freunde, mit offenem Wunsch; ein Tipp zeigt den Steckbrief */
export function FriendsList() {
  const game = useGift()
  const here = spiel.personen.filter((p) => personHere(p, game))
  if (!here.length) return null
  return (
    <div className="friends">
      <small>Freunde auf der Insel</small>
      <div>
        {spiel.personen.map((p) => {
          const met = (game.counts['rede:' + p.id] ?? 0) > 0
          const present = here.includes(p)
          const wish = wishState(p, game.counts)
          return (
            <button
              key={p.id}
              disabled={!met}
              className={wish === 2 ? 'full' : ''}
              onClick={() => {
                pop(1.1)
                useGift.setState({ journeyOpen: false, profile: p.id })
              }}
            >
              <Avatar look={p.look} size={50} unknown={!met} />
              <b>{met ? p.name : present ? 'Wer ist da?' : '?'}</b>
              {wish === 1 && <i className="wish">Wunsch</i>}
              {wish === 2 && (
                <i className="heart">
                  <HeartIcon size={13} />
                </i>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
