import { useEffect, useState } from 'react'
import { pop } from '../../audio/sound'
import { albumPages, annaNear, giveToAnna, showPhotos } from '../actions'
import { TASK_COINS, dailyTasks, taskProgress } from '../daily'
import { eatApple } from '../extras'
import { plantHere } from '../garden'
import { closeCard, equip, toast } from '../inventory'
import { ARON_GAME_KINDS, MEDALS, photoUrl, spiel } from '../story'
import { levelInfo } from '../store'
import { useGift } from '../store'
import { FISH, STAMPS, THINGS, TOOLS, TOOL_ORDER, thingName } from '../things'
import { TREE_NOTES } from '../world'
import { Icon } from './Icons'

type Tab = 'tasche' | 'sammlung' | 'stempel' | 'heute' | 'pokale'

/** Tasche: Werkzeuge und Gesammeltes · Sammlung: Fische und Zettel · Stempel: kleine Ziele */
export function Bag() {
  const open = useGift((s) => s.bagOpen)
  const tools = useGift((s) => s.tools)
  const tool = useGift((s) => s.tool)
  const bag = useGift((s) => s.bag)
  const fish = useGift((s) => s.fish)
  const notes = useGift((s) => s.notes)
  const hearts = useGift((s) => s.hearts)
  const taler = useGift((s) => s.taler)
  const plans = useGift((s) => s.plans)
  const chestGot = useGift((s) => s.chest.got)
  const done = useGift((s) => s.done)
  const mailRead = useGift((s) => s.mail.read)
  const starWishes = useGift((s) => s.starWishes)
  const outside = useGift((s) => s.scene === 'island')
  const counts = useGift((s) => s.counts)
  const tasksState = useGift((s) => s.tasks)
  const [tab, setTab] = useState<Tab>('tasche')
  const [pick, setPick] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  useEffect(() => {
    if (!open) {
      setPick(null)
      setNote(null)
    }
  }, [open])
  if (!open) return null
  const close = () => useGift.setState({ bagOpen: false })
  const items = Object.keys(bag).filter((id) => bag[id] > 0 && THINGS[id])
  const picked = pick && bag[pick] > 0 ? THINGS[pick] : null
  const near = annaNear()
  const anna = spiel.anna.name
  const stamped = STAMPS.filter((st) => hearts.includes('st:' + st.id)).length
  const zettel = notes.filter((n) => n.startsWith('z')).sort()
  const flaschen = notes.filter((n) => n.startsWith('f')).sort()
  const noteText = (id: string) => (id[0] === 'z' ? spiel.zettel : spiel.flaschenpost)[Number(id.slice(1))] ?? ''
  // Fotoalbum: füllt sich mit jeder gefundenen Erinnerung
  const album = tab === 'sammlung' ? albumPages(done, hearts) : []
  const albumOpen = album.flatMap((p) => p.fotos.filter((f) => f.offen).map((f) => f.foto))
  const albumAll = album.reduce((n, p) => n + p.fotos.length, 0)
  // Gutscheine: aus erfüllten Plänen, aus Truhen und aus dem Schatz
  const vouchers = [
    ...spiel.kasse.plaene.filter((pl) => pl.gutschein && plans.includes(pl.id)).map((pl) => pl.gutschein!),
    ...spiel.truhen.gutscheine.filter((g) => chestGot.includes(g.id)).map((g) => g.titel),
    ...(notes.includes('schatz') ? [spiel.schatz.gutschein] : []),
  ]
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet bag">
        <div className="bag-tabs" role="tablist">
          {(
            [
              ['tasche', 'Tasche'],
              ['sammlung', 'Sammlung'],
              ['stempel', `Sticker`],
              ['heute', spiel.aufgaben.titel],
              ['pokale', 'Pokale'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              className={`bag-tab ${tab === id ? 'on' : ''}`}
              onClick={() => {
                pop(1.2)
                setTab(id)
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'tasche' && (
          <>
            <div className="bag-label">Werkzeuge</div>
            <div className="bag-tools">
              {TOOL_ORDER.map((t) => {
                const have = tools.includes(t)
                return (
                  <button key={t} className={`slot tool-slot ${tool === t ? 'on' : ''}`} disabled={!have} onClick={() => equip(tool === t ? null : t)}>
                    {have ? <Icon id={t} size={46} /> : <span className="slot-q">?</span>}
                    <span className="slot-name">{have ? TOOLS[t].name : 'Kommt noch'}</span>
                    {tool === t && <span className="slot-badge">in der Hand</span>}
                  </button>
                )
              })}
            </div>
            <div className="bag-label">
              Gesammelt
              <span className="bag-taler">
                {taler} <Icon id="taler" size={20} />
              </span>
            </div>
            {items.length ? (
              <div className="bag-grid">
                {items.map((id) => (
                  <button
                    key={id}
                    className={`slot ${pick === id ? 'on' : ''}`}
                    onClick={() => {
                      pop(1.3)
                      setPick(pick === id ? null : id)
                    }}
                  >
                    <Icon id={id} size={40} />
                    <span className="slot-count">{bag[id]}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="bag-empty">Noch leer. Schüttel mal einen Baum oder lauf am Strand entlang.</p>
            )}
            {picked && pick && (
              <div className="bag-detail">
                <b>{thingName(pick)}</b>
                <span>{picked.text}</span>
                {pick === 'samen' && outside && tools.includes('schaufel') && (
                  <button
                    className="gift-btn"
                    onClick={() => {
                      useGift.setState({ bagOpen: false })
                      const hint = plantHere()
                      if (hint) toast(hint, 'samen')
                    }}
                  >
                    {spiel.garten2.hier}
                  </button>
                )}
                {pick === 'apfel' && outside && (
                  <button className="gift-btn" onClick={eatApple}>
                    {spiel.essen.tun}
                  </button>
                )}
                {picked.gift &&
                  (near ? (
                    <button className="gift-btn" onClick={() => giveToAnna(pick)}>
                      {anna} schenken
                    </button>
                  ) : (
                    <i>Geh zu {anna}, dann kannst du es ihr schenken.</i>
                  ))}
              </div>
            )}
          </>
        )}

        {tab === 'sammlung' && (
          <>
            <div className="bag-label">
              Unser Fotoalbum{albumAll ? ` ${albumOpen.length}/${albumAll}` : ''}
            </div>
            {album.length ? (
              album.map((page) => (
                <div className="album-page" key={page.id}>
                  <div className="album-ort">{page.ort}</div>
                  <div className="album-strip">
                    {page.fotos.map((f) =>
                      f.offen ? (
                        <button
                          key={f.foto.datei}
                          className="album-pic"
                          aria-label={f.foto.notiz}
                          onClick={() => {
                            pop(1.3)
                            const i = albumOpen.indexOf(f.foto)
                            useGift.setState({ bagOpen: false })
                            showPhotos([...albumOpen.slice(i), ...albumOpen.slice(0, i)])
                          }}
                        >
                          <img src={photoUrl(f.foto.datei)} alt="" loading="lazy" />
                        </button>
                      ) : (
                        <div key={f.foto.datei} className="album-pic leer">
                          ?
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="bag-empty">Hier kleben bald unsere Fotos: eins für jede Erinnerung, die du findest.</p>
            )}
            <div className="bag-label">
              Briefe von {anna} {mailRead.length}/{spiel.liebespost.briefe.length}
            </div>
            {mailRead.length ? (
              <div className="bag-grid">
                {mailRead.map((i) => (
                  <button
                    key={i}
                    className="slot"
                    onClick={() => {
                      pop(1.3)
                      useGift.setState({ bagOpen: false, love: i })
                    }}
                  >
                    <Icon id="brief" size={40} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="bag-empty">Manchmal liegt ein Brief im Briefkasten vor dem Haus.</p>
            )}
            {vouchers.length > 0 && (
              <>
                <div className="bag-label">Gutscheine (gelten in echt)</div>
                <div className="voucher-list">
                  {vouchers.map((v) => (
                    <div key={v} className="voucher">
                      <Icon id="gutschein" size={30} />
                      <span>{v}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {starWishes.length > 0 && (
              <>
                <div className="bag-label">{spiel.sternschnuppe.sammlung}</div>
                <div className="voucher-list">
                  {starWishes.map((w, i) => (
                    <div key={i} className="voucher wish">
                      <Icon id="stern" size={28} />
                      <span>{w.text}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className="bag-label">Fische</div>
            <div className="bag-grid fish-grid">
              {FISH.map((f) => {
                const n = fish[f.id] ?? 0
                return (
                  <div key={f.id} className="slot fish-slot">
                    <Icon id={'fisch:' + f.id} size={44} dim={!n} />
                    <span className="slot-name">{n ? f.name : '???'}</span>
                    {n > 1 && <span className="slot-count">{n}</span>}
                  </div>
                )
              })}
            </div>
            <div className="bag-label">
              Zettel aus den Bäumen {zettel.length}/{TREE_NOTES} · Flaschenpost {flaschen.length}/{spiel.flaschenpost.length}
            </div>
            {zettel.length + flaschen.length ? (
              <div className="bag-grid">
                {[...zettel, ...flaschen].map((id) => (
                  <button
                    key={id}
                    className={`slot ${note === id ? 'on' : ''}`}
                    onClick={() => {
                      pop(1.3)
                      setNote(note === id ? null : id)
                    }}
                  >
                    <Icon id={id[0] === 'z' ? 'zettel' : 'flasche'} size={40} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="bag-empty">Manche Bäume verstecken etwas. Und im Meer treibt manchmal eine Flasche.</p>
            )}
            {note && (
              <div className="bag-detail note">
                <span>{noteText(note)}</span>
              </div>
            )}
          </>
        )}

        {tab === 'heute' && (
          <div className="stamps">
            <div className="bag-label">
              {spiel.aufgaben.titel}
              <span className="bag-taler">
                +{TASK_COINS} <Icon id="taler" size={20} /> +1 <Icon id="herz" size={20} />
              </span>
            </div>
            {dailyTasks().map((t) => {
              const p = taskProgress(t, { counts, tasks: tasksState } as never)
              const ok = p >= t.n
              return (
                <div key={t.id} className={`stamp task ${ok ? 'have' : ''}`}>
                  <Icon id={t.icon} size={30} dim={!ok} />
                  <div>
                    <b>{t.text}</b>
                    <i className="task-bar">
                      <i style={{ width: `${Math.round((p / t.n) * 100)}%` }} />
                    </i>
                    <span>
                      {p} von {t.n}
                    </span>
                  </div>
                  {ok && <Icon id="stempel" size={26} />}
                </div>
              )
            })}
            {tasksState.done && <p className="bag-empty">{spiel.aufgaben.geschafft} {spiel.aufgaben.leer}</p>}
          </div>
        )}

        {tab === 'pokale' && (
          <div className="stamps">
            <div className="bag-label">
              {spiel.aufgaben.pokale}
              <span className="bag-taler">
                {hearts.length} <Icon id="herz" size={20} />
              </span>
            </div>
            <div className="stamp have">
              <Icon id="stern" size={30} />
              <div>
                <b>{spiel.levels[levelInfo(done.length, hearts.length).level]}</b>
                <span>
                  Level {levelInfo(done.length, hearts.length).level + 1} · {stamped} Sticker · {counts.muell ?? 0}× Müll · {((counts.fahrmeter ?? 0) / 1000).toFixed(1)} km Motorrad
                </span>
              </div>
            </div>
            {ARON_GAME_KINDS.map((k) => {
              const rank = counts['med:' + k] ?? 0
              const medal = rank ? MEDALS[rank - 1] : null
              return (
                <div key={k} className={`stamp ${medal ? 'have' : ''}`}>
                  <Icon id={medal ? 'medaille:' + medal : 'medaille:bronze'} size={30} dim={!medal} />
                  <div>
                    <b>{spiel.spiele[k].name}</b>
                    <span>{medal ? (medal === 'gold' ? 'Gold' : medal === 'silber' ? 'Silber' : 'Bronze') : spiel.aufgaben.ohne}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {tab === 'stempel' && (
          <div className="stamps">
            <div className="bag-label">
              Sticker
              <span className="bag-taler">
                {stamped} / {STAMPS.length}
              </span>
            </div>
            {STAMPS.map((st) => {
              const have = hearts.includes('st:' + st.id)
              return (
                <div key={st.id} className={`stamp ${have ? 'have' : ''}`}>
                  <Icon id={st.icon} size={30} dim={!have} />
                  <div>
                    <b>{st.name}</b>
                    <span>{st.text.replace('{anna}', anna)}</span>
                  </div>
                  {have && <Icon id="stempel" size={26} />}
                </div>
              )
            })}
          </div>
        )}

        <button className="sheet-close" onClick={close}>
          Zumachen
        </button>
      </div>
    </div>
  )
}

/** „Du hast … bekommen!“ – große Karte, Tippen schließt sie */
export function CardPop() {
  const card = useGift((s) => s.card)
  if (!card) return null
  return (
    <div className="overlay card-layer" onPointerUp={closeCard}>
      <div className={`got-card ${card.icon === 'zettel' || card.icon === 'flasche' || card.icon === 'gutschein' ? 'note' : ''}`}>
        <div className="got-rays" aria-hidden />
        <div className="got-icon">
          <Icon id={card.icon} size={132} />
        </div>
        {card.kicker && <div className="got-kicker">{card.kicker}</div>}
        <div className="got-title">{card.title}</div>
        <p className="got-text">{card.text}</p>
      </div>
      <div className="tap-hint">Tippen: weiter</div>
    </div>
  )
}

/** kurze Meldungen oben (z. B. „+3 Äpfel“) */
export function Toasts() {
  const toasts = useGift((s) => s.toasts)
  const bite = useGift((s) => s.fishing === 'biss')
  return (
    <>
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.icon && <Icon id={t.icon} size={26} />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      {bite && (
        <div className="bite" aria-hidden>
          !
        </div>
      )}
    </>
  )
}
