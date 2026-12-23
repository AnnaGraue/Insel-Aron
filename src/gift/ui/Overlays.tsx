import { useEffect, useRef, useState } from 'react'
import { pop, shutter, unlockAudio } from '../../audio/sound'
import { hush, speak, warmVoice } from '../../audio/voice'
import { levelUp, paper } from '../sounds'
import { closeLetter, closeReward, missionSteps } from '../actions'
import { closeLove } from '../post'
import { chapters, datumText, photoUrl, spiel } from '../story'
import { levelInfo, useGift } from '../store'
import { HeartIcon } from './Hud'
import { DuoChips, HeartRow, LevelEmblem } from './Level'

// ---------------------------------------------------------------- Start

export function StartScreen() {
  const phase = useGift((s) => s.phase)
  const fresh = useGift((s) => s.stage === 'intro')
  const done = useGift((s) => s.done.length)
  const hearts = useGift((s) => s.hearts.length)
  const [leaving, setLeaving] = useState(false)
  const [sure, setSure] = useState(false)
  // der Browser soll den Spielstand behalten, auch wenn lange nicht gespielt wird
  useEffect(() => {
    try {
      navigator.storage?.persist?.().catch(() => undefined)
    } catch {
      /* nicht überall vorhanden */
    }
  }, [])
  if (phase !== 'title') return null
  const go = () => {
    unlockAudio()
    warmVoice()
    pop()
    setLeaving(true)
    window.setTimeout(() => useGift.setState({ phase: 'play' }), 380)
  }
  const lv = levelInfo(done, hearts)
  return (
    <div className={`start ${leaving ? 'leaving' : ''}`}>
      <div className="start-card">
        <div className="start-kicker">{spiel.untertitel}</div>
        <h1 className="start-title g-title">
          {spiel.titel.split('').map((c, i) => (
            <span key={i} style={{ animationDelay: `${i * 70}ms` }}>
              {c === ' ' ? '\u00a0' : c}
            </span>
          ))}
        </h1>
      </div>
      <div className="start-actions">
        {!fresh && (
          <div className="start-save">
            Dein Spielstand: {spiel.levels[lv.level]} · {done} von {chapters.length} Orten
          </div>
        )}
        <button className="start-btn" onClick={go}>
          {fresh ? 'Ankommen' : 'Weiterspielen'}
        </button>
        {!fresh && (
          <button
            className="start-again"
            onClick={() => {
              if (!sure) return setSure(true)
              pop()
              useGift.getState().reset()
              window.location.reload()
            }}
          >
            {sure ? 'Wirklich? Alles geht verloren. Nochmal tippen' : 'Von vorn anfangen'}
          </button>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Post

/** Annas Brief: erst der Umschlag mit Siegel, ein Tipp öffnet ihn, dann liegt das Blatt da */
export function Letter() {
  const mission = useGift((s) => s.letter)
  const love = useGift((s) => s.love)
  const [step, setStep] = useState<'zu' | 'auf' | 'lesen'>('zu')
  useEffect(() => {
    setStep('zu')
  }, [mission, love])
  useEffect(() => {
    if (step !== 'auf') return
    const id = window.setTimeout(() => setStep('lesen'), 950)
    return () => window.clearTimeout(id)
  }, [step])
  const p = spiel.post
  const lp = spiel.liebespost
  const lb = love !== null ? lp.briefe[love] : null
  // ein Liebesbrief aus dem Briefkasten sieht genauso aus wie die Briefe zu den Stationen
  const letter = lb
    ? { ort: lp.ort, when: new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), anrede: lb.anrede, brief: lb.text, knopf: lp.knopf, close: closeLove }
    : mission
      ? { ort: mission.ort, when: datumText(mission.datum).replace(/^\d+\. /, ''), anrede: p.anrede, brief: mission.brief, knopf: p.knopf, close: closeLetter }
      : null
  if (!letter) return null
  const open = () => {
    if (step !== 'zu') return
    paper()
    pop(1.2)
    setStep('auf')
  }
  return (
    <div className={`overlay letter-layer step-${step}`} onPointerUp={open}>
      {step !== 'lesen' && (
        <>
          <div className="env">
            <div className="env-back" />
            <div className="env-paper" />
            <div className="env-front">
              <span className="env-for">{p.fuer}</span>
            </div>
            <div className="env-flap" />
            <div className="env-seal">
              <HeartIcon size={30} color="#fff" />
            </div>
          </div>
          <div className="tap-hint">{p.oeffnen}</div>
        </>
      )}
      {step === 'lesen' && (
        <div className="letter-wrap">
          <div className="letter">
            <div className="letter-tape" aria-hidden />
            <div className="letter-stamp" aria-hidden>
              <svg width="58" height="66" viewBox="0 0 58 66">
                <path
                  d="M4 2h50v4a3 3 0 0 0 0 6v4a3 3 0 0 0 0 6v4a3 3 0 0 0 0 6v4a3 3 0 0 0 0 6v4a3 3 0 0 0 0 6v4a3 3 0 0 0 0 6v2H4v-2a3 3 0 0 0 0-6v-4a3 3 0 0 0 0-6v-4a3 3 0 0 0 0-6v-4a3 3 0 0 0 0-6v-4a3 3 0 0 0 0-6v-4a3 3 0 0 0 0-6Z"
                  fill="#fff"
                  stroke="rgba(107,84,52,.18)"
                />
                <rect x="9" y="8" width="40" height="50" rx="3" fill="#bfe3ff" />
                <path d="M9 44c7-5 13 3 20-1s13-6 20 0v12a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3Z" fill="#3b8fe3" />
                <ellipse cx="29" cy="42" rx="14" ry="6" fill="#8fd16a" />
                <ellipse cx="29" cy="40.500000000000004" rx="10" ry="3.6" fill="#a9df88" />
                <path d="M29 34C22 28.5 23 22 26.5 22c1.500000000000001 0 2.2 1 2.5 2 .3-1 1-2 2.5-2C35 22 36 28.5 29 34Z" fill="#ff4f6d" />
                <circle cx="17" cy="16" r="3.5" fill="#ffd23f" />
              </svg>
            </div>
            <div className="letter-mark" aria-hidden>
              <span>{p.stempel}</span>
              <b>{letter.ort}</b>
              <span>{letter.when}</span>
            </div>
            <div className="letter-hello">{letter.anrede}</div>
            <p className="letter-text">{letter.brief}</p>
            <div className="letter-bye">
              {p.gruss}
              <HeartIcon size={20} />
            </div>
          </div>
          <button className="sheet-close letter-go" onClick={letter.close}>
            {letter.knopf}
          </button>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Foto

/** Polaroid: ploppt auf und entwickelt sich; Annas Satz steht darunter. Ein Tipp zeigt das nächste Bild. */
export function PhotoPop() {
  const photos = useGift((s) => s.photos)
  const [missing, setMissing] = useState(false)
  const photo = photos?.list[photos.index]
  // ein Tipp, der noch zum Dialog davor gehörte, soll kein Bild überspringen
  const shownAt = useRef(0)
  useEffect(() => {
    setMissing(false)
    shownAt.current = performance.now()
    if (photo) shutter()
  }, [photo])
  if (!photos || !photo) return null
  const last = photos.index >= photos.list.length - 1
  const next = () => {
    if (performance.now() - shownAt.current < 420) return
    pop(0.9)
    if (!last) useGift.setState({ photos: { ...photos, index: photos.index + 1 } })
    else {
      useGift.setState({ photos: null })
      photos.onEnd?.()
    }
  }
  return (
    <div className="overlay photo-layer" onPointerUp={next}>
      <div className="polaroid" key={photo.datei}>
        <div className="polaroid-face polaroid-front">
          <div className="polaroid-img">
            {missing ? (
              <div className="polaroid-missing">
                <HeartIcon size={54} color="#ff9db0" />
                <span>Foto folgt</span>
              </div>
            ) : (
              <img src={photoUrl(photo.datei)} alt="" draggable={false} onError={() => setMissing(true)} />
            )}
            <div className="develop" />
          </div>
          <div className="polaroid-caption">{photo.notiz || 'Weißt du noch?'}</div>
        </div>
      </div>
      <div className="tap-hint">
        {last ? 'Tippen: weiter' : 'Tippen: nächstes Bild'}
        {photos.list.length > 1 && ` · ${photos.index + 1}/${photos.list.length}`}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Belohnung

export function Reward() {
  const reward = useGift((s) => s.reward)
  const done = useGift((s) => s.done.length)
  const hearts = useGift((s) => s.hearts.length)
  useEffect(() => {
    if (reward?.levelUp) {
      const id = window.setTimeout(levelUp, reward.station ? 2300 : 400)
      return () => window.clearTimeout(id)
    }
  }, [reward])
  if (!reward) return null
  const lv = levelInfo(done, hearts)
  const plus = reward.plus ?? 1
  const last = lv.span === 0
  return (
    <div className="overlay reward-layer" onPointerUp={closeReward}>
      {reward.levelUp ? (
        <div className="reward level-up">
          <div className="reward-rays" aria-hidden />
          <div className="reward-why">
            <HeartIcon size={15} /> +{plus} · {reward.text}
          </div>
          <div className="reward-kicker">Neues Level</div>
          <div className="reward-emblem">
            <LevelEmblem level={lv.level} size={136} />
          </div>
          <div className="reward-title big">{reward.levelUp}</div>
          <div className="reward-say">{spiel.levelTexte[lv.level]}</div>
          {reward.neu && reward.neu.length > 0 && (
            <div className="reward-new">
              <small>Neu mit {spiel.anna.name}</small>
              <DuoChips level={lv.level} />
            </div>
          )}
        </div>
      ) : (
        <div className="reward">
          <div className="reward-heart">
            <HeartIcon size={112} />
            <span>+{plus}</span>
          </div>
          <div className="reward-title">{reward.text}</div>
          {reward.sub && <div className="reward-sub">{reward.sub}</div>}
          {last ? (
            <div className="reward-level">
              Level {lv.level + 1}: <b>{spiel.levels[lv.level]}</b>
            </div>
          ) : (
            <>
              <div className="reward-progress">
                <LevelEmblem level={lv.level} size={36} />
                <HeartRow have={lv.have} total={lv.span} size={15} fresh={Math.min(plus, lv.have)} />
                <LevelEmblem level={lv.level + 1} size={36} locked />
              </div>
              <div className="reward-next">
                Noch <b>{lv.toNext}</b> {lv.toNext === 1 ? 'Stern' : 'Sterne'} bis „{spiel.levels[lv.level + 1]}“
              </div>
            </>
          )}
        </div>
      )}
      <div className="tap-hint">Tippen: weiter</div>
    </div>
  )
}

// ---------------------------------------------------------------- Blende & Einstellungen

export function Fade() {
  const fade = useGift((s) => s.fade)
  return <div className={`fade ${fade ? 'on' : ''}`} aria-hidden />
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`toggle ${value ? 'on' : ''}`}
      role="switch"
      aria-checked={value}
      onClick={() => {
        onChange(!value)
        pop(value ? 0.8 : 1.2)
      }}
    >
      <span>{label}</span>
      <span className="knob" />
    </button>
  )
}

export function Settings() {
  const open = useGift((s) => s.settingsOpen)
  const settings = useGift((s) => s.settings)
  const setSetting = useGift((s) => s.setSetting)
  const [sure, setSure] = useState(false)
  if (!open) return null
  const close = () => {
    setSure(false)
    useGift.setState({ settingsOpen: false })
  }
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet">
        <div className="nameplate">Einstellungen</div>
        <Toggle label="Ton" value={settings.sound} onChange={(v) => setSetting('sound', v)} />
        <Toggle label="Musik" value={settings.music} onChange={(v) => setSetting('music', v)} />
        <Toggle
          label="Vorlesen"
          value={settings.voice}
          onChange={(v) => {
            setSetting('voice', v)
            if (v) speak('Ich lese dir jetzt alles vor.', 'anna')
            else hush()
          }}
        />
        <Toggle label="Kamera dreht von selbst mit" value={settings.autoCam} onChange={(v) => setSetting('autoCam', v)} />
        <Toggle label="Bewegung reduzieren" value={settings.reducedMotion} onChange={(v) => setSetting('reducedMotion', v)} />
        <button
          className="reset-btn"
          onClick={() => {
            if (!sure) return setSure(true)
            useGift.getState().reset()
            window.location.reload()
          }}
        >
          {sure ? 'Wirklich alles zurücksetzen? Nochmal tippen' : 'Von vorn beginnen'}
        </button>
        <button className="sheet-close" onClick={close}>
          Fertig
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Mission

/** Die laufende Mission als Liste: was ist geschafft, was ist dran, was kommt danach */
export function MissionSheet() {
  const open = useGift((s) => s.missionOpen)
  // neu rechnen, sobald sich am Spielstand etwas ändert
  useGift((s) => s.stage + s.done.length + ':' + s.hearts.length)
  if (!open) return null
  const m = missionSteps()
  const close = () => {
    pop(0.9)
    useGift.setState({ missionOpen: false })
  }
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet mission-sheet">
        <div className="nameplate">Mission: {m.title}</div>
        <ol className="steps">
          {m.steps.map((st, i) => (
            <li key={i} className={st.done ? 'done' : st.now ? 'now' : ''}>
              <span className="step-mark">{st.done ? '✓' : i + 1}</span>
              <div>
                <div className="step-text">{st.text}</div>
                {st.items && (
                  <ul className="step-items">
                    {st.items.map((it, j) => (
                      <li key={j} className={it.done ? 'done' : ''}>
                        <i>{it.done ? '✓' : '○'}</i> {it.text}
                        {it.tag && !it.done && <em>{it.tag}</em>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
        {m.finished.length > 0 && (
          <div className="steps-done">
            <b>Schon geschafft</b>
            {m.finished.map((f) => (
              <span key={f.ort}>
                ✓ {f.ort} · {f.info}
              </span>
            ))}
          </div>
        )}
        <button className="sheet-close" onClick={close}>
          Weiter
        </button>
      </div>
    </div>
  )
}
