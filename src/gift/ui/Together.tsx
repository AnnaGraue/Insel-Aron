import { useEffect, useRef } from 'react'
import { pop } from '../../audio/sound'
import { offerMission, together } from '../actions'
import { chapters, datumText, memoriesOf, allMemories, spiel } from '../story'
import { DUO, currentChapter, foundIn, levelInfo, levelSteps, useGift } from '../store'
import { STAMPS } from '../things'
import { heartSpots } from '../world'
import { currentWish } from '../wishes'
import { HeartIcon } from './Hud'
import { Icon } from './Icons'
import { FriendsList } from './Friends'
import { DUO_ICON, DuoChips, HeartRow, LevelEmblem } from './Level'

/** Bei Anna: was die beiden zusammen tun. Neues kommt mit jedem Level dazu. */
export function TogetherSheet() {
  const open = useGift((s) => s.duoOpen)
  const done = useGift((s) => s.done.length)
  const hearts = useGift((s) => s.hearts.length)
  // in der freien Zeit: Hier holt er sich die nächste Mission
  const mission = useGift((s) => s.stage === 'brief' && !!currentChapter(s))
  const wishId = useGift((s) => s.tw.id)
  const fresh = useRef(0)
  useEffect(() => {
    if (open) fresh.current = performance.now()
  }, [open])
  if (!open) return null
  const lv = levelInfo(done, hearts).level
  const wish = wishId ? currentWish() : null
  const close = () => {
    pop(0.9)
    useGift.setState({ duoOpen: false })
  }
  return (
    <div className="sheet-layer duo-layer" onPointerUp={(e) => e.target === e.currentTarget && performance.now() - fresh.current > 350 && close()}>
      <div className="sheet duo-sheet">
        <div className="nameplate who-anna">Mit {spiel.anna.name}</div>
        {mission && (
          <button className="duo-mission" onClick={() => performance.now() - fresh.current > 250 && (pop(1.3), offerMission())}>
            <span className="duo-mission-ico">
              <Icon id="brief" size={40} />
            </span>
            <span>
              <b>{spiel.pause.kachel}</b>
              <small>Neue Mission von {spiel.anna.name}</small>
            </span>
            <i aria-hidden>›</i>
          </button>
        )}
        {wish && (
          <div className="duo-wish">
            <Icon id="herz" size={30} />
            <span>
              <small>{spiel.tageswunsch.titel}</small>
              <b>{wish.kurz}</b>
            </span>
          </div>
        )}
        <div className="duo-grid">
          {DUO.map((d, i) => {
            const locked = d.level > lv
            return (
              <button
                key={d.id}
                className={`duo-tile ${locked ? 'locked' : ''}`}
                style={{ animationDelay: `${i * 35}ms` }}
                disabled={locked}
                onClick={() => performance.now() - fresh.current > 250 && together(d.id)}
              >
                <span className="duo-ico">
                  <Icon id={DUO_ICON[d.id]} size={44} dim={locked} />
                  {locked && (
                    <span className="duo-lock">
                      <Icon id="schloss" size={22} />
                    </span>
                  )}
                </span>
                <b>{d.name}</b>
                {locked && <small>ab „{spiel.levels[d.level]}“</small>}
              </button>
            )
          })}
        </div>
        <button className="sheet-close" onClick={close}>
          Zurück
        </button>
      </div>
    </div>
  )
}

/** Der Blitz beim Selfie. (Die dunklen Kino-Balken in Nahaufnahmen gibt es nicht mehr: Das Bild bleibt randlos.) */
export function FilmBars() {
  const flash = useGift((s) => s.flash)
  return flash > 0 ? <div className="selfie-flash" key={flash} aria-hidden /> : null
}

/** „Unsere Reise“: Level, was als Nächstes dazukommt, alle Stationen der Reihe nach und was er schon gesammelt hat */
export function JourneySheet() {
  const open = useGift((s) => s.journeyOpen)
  const doneIds = useGift((s) => s.done)
  const hearts = useGift((s) => s.hearts)
  const notes = useGift((s) => s.notes)
  const counts = useGift((s) => s.counts)
  const stage = useGift((s) => s.stage)
  if (!open) return null
  const lv = levelInfo(doneIds.length, hearts.length)
  const last = lv.level >= spiel.levels.length - 1
  const steps = levelSteps()
  const close = () => {
    pop(0.9)
    useGift.setState({ journeyOpen: false })
  }
  const memFound = allMemories.filter((m) => hearts.includes('er:' + m.id)).length
  const hidden = hearts.filter((h) => heartSpots.some((x) => x.id === h)).length
  const stamps = hearts.filter((h) => h.startsWith('st:')).length
  const friends = spiel.personen.filter((p) => (counts['rede:' + p.id] ?? 0) > 0).length
  const current = chapters.find((c) => !doneIds.includes(c.id))
  const facts: [string, string, string][] = [
    ['polaroid', `${memFound}/${allMemories.length}`, 'Erinnerungen'],
    ['herz', `${hidden}/${heartSpots.length}`, 'versteckte Sterne'],
    ['stempel', `${stamps}/${STAMPS.length}`, 'Stempel'],
    ['freunde', `${friends}/${spiel.personen.length}`, 'Freunde getroffen'],
    ['schatz', notes.includes('schatz') ? 'gefunden' : notes.includes('schluessel') ? 'Schlüssel da' : '?', 'Schatz'],
  ]
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet journey-sheet">
        <div className="nameplate">Unsere Reise</div>
        <div className="journey-scroll">
          <div className="journey-top">
            <LevelEmblem level={lv.level} size={92} />
            <div className="journey-level">
              <small>
                Level {lv.level + 1} von {spiel.levels.length}
              </small>
              <b>{spiel.levels[lv.level]}</b>
              <em>{spiel.levelTexte[lv.level]}</em>
            </div>
          </div>
          {!last && (
            <div className="journey-progress">
              <HeartRow have={lv.have} total={lv.span} size={17} />
              <span>
                Noch <b>{lv.toNext}</b> {lv.toNext === 1 ? 'Stern' : 'Sterne'} bis „{spiel.levels[lv.level + 1]}“
              </span>
            </div>
          )}
          {last && <div className="journey-progress"><span>Alle Level erreicht. Jetzt sammelst du nur noch für uns.</span></div>}
          <ol className="level-path">
            {spiel.levels.map((name, i) => (
              <li key={name} className={i < lv.level ? 'done' : i === lv.level ? 'now' : 'locked'}>
                <LevelEmblem level={i} size={50} locked={i > lv.level} />
                <div>
                  <b>
                    {name}
                    <small>{i < lv.level ? 'geschafft' : i === lv.level ? 'hier seid ihr' : `ab ${steps[i]} Sternen`}</small>
                  </b>
                  <em>{spiel.levelTexte[i]}</em>
                  <DuoChips level={i} dim={i > lv.level} />
                </div>
              </li>
            ))}
          </ol>
          <div className="heart-ways">
            <small>{spiel.herzen.titel}</small>
            {spiel.herzen.wege.map((w) => (
              <div key={w.text}>
                <Icon id={w.icon} size={26} />
                <span>{w.text}</span>
                <b>
                  +{w.plus}
                  <HeartIcon size={13} />
                </b>
              </div>
            ))}
          </div>
          <div className="journey-facts">
            {facts.map(([icon, n, label]) => (
              <div key={label}>
                <Icon id={icon} size={30} />
                <b>{n}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <FriendsList />
          <ol className="journey-line">
            {chapters.map((c, i) => {
              const done = doneIds.includes(c.id)
              const now = !done && current?.id === c.id && (stage === 'brief' || stage === 'weg')
              const secret = !done && !now
              const all = memoriesOf(c).length
              const found = foundIn(c, hearts)
              return (
                <li key={c.id} className={done ? (found >= all ? 'done full' : 'done') : now ? 'now' : 'secret'}>
                  <i>{done ? (found >= all ? '♥' : '✓') : i + 1}</i>
                  <div>
                    <small>{secret ? 'kommt noch' : datumText(c.datum).replace(/^\d+\. /, '')}</small>
                    <b>{secret ? 'Noch ein Geheimnis' : c.titel}</b>
                    {!secret && (
                      <span>
                        {c.ort} · {done ? `${found} von ${all} Erinnerungen` : 'dein nächstes Ziel'}
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
        <button className="sheet-close" onClick={close}>
          Weiter
        </button>
      </div>
    </div>
  )
}
