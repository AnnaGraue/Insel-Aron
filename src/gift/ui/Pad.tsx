import type { ReactNode } from 'react'
import { pop } from '../../audio/sound'
import { interact, interactables } from '../actions'
import { CAM } from '../config'
import { cycleTool } from '../inventory'
import { Icon } from './Icons'
import { runtime } from '../runtime'
import { busy, useGift } from '../store'

function Hold({ dir, label, children }: { dir: number; label: string; children: ReactNode }) {
  const stop = () => {
    if (runtime.camTurn === dir) runtime.camTurn = 0
  }
  return (
    <button
      className="pad-btn"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        runtime.camTurn = dir
        useGift.getState().markHint('kamera')
        pop(1.4)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

const Arrow = ({ flip = false }: { flip?: boolean }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M15 5 8 12l7 7" fill="none" stroke="#6b5434" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** Unten: Kamera drehen (halten), näher/weiter, zurück hinter die Figur. Darüber der Knopf zum Ansprechen. */
export function Pad() {
  const show = useGift((s) => !busy(s))
  const home = useGift((s) => s.scene === 'home')
  const near = useGift((s) => s.near)
  const hintCam = useGift((s) => s.stage !== 'intro' && !s.hints.includes('kamera'))
  const hintWalk = useGift((s) => !s.hints.includes('laufen'))
  const tool = useGift((s) => s.tool)
  const hasTools = useGift((s) => s.tools.length > 0)
  const fishing = useGift((s) => s.fishing)
  const hintRod = useGift((s) => s.tool === 'angel' && !s.hints.includes('angeln'))
  useGift((s) => s.bag)
  useGift((s) => s.annaTut)
  useGift((s) => s.plots)
  if (!show) return null
  const item = near ? interactables().find((i) => i.id === near) : null
  const zoom = (d: number) => {
    runtime.zoom = Math.min(CAM.zooms.length - 1, Math.max(0, runtime.zoom + d))
    useGift.getState().markHint('kamera')
    pop(d < 0 ? 1.5 : 1.0)
  }
  return (
    <>
      {item && (
        <button
          className={`action-btn g-action ${item.id === 'angeln' && fishing === 'biss' ? 'now' : ''}`}
          key={item.id + item.label}
          onClick={() => {
            pop(1.2)
            interact(item.id)
          }}
        >
          {item.label}
        </button>
      )}
      {!item && hintWalk && <div className="hint g-hint">Zieh mit dem Daumen, um zu laufen – oder tippe, wohin du willst</div>}
      {!item && !hintWalk && hintRod && !home && <div className="hint g-hint">Geh ans Wasser: am Strand oder auf dem Steg kannst du angeln</div>}
      {!home && (
        <div className="side-btns">
          {hasTools && (
            <button className="round-btn tool-btn" aria-label="Werkzeug wechseln" onClick={cycleTool}>
              <Icon id={tool ?? 'hand'} size={36} />
            </button>
          )}
          <button
            className="round-btn bag-btn"
            aria-label="Tasche"
            onClick={() => {
              pop(1.2)
              useGift.setState({ bagOpen: true })
            }}
          >
            <Icon id="tasche" size={36} />
          </button>
        </div>
      )}
      {!item && !hintWalk && hintCam && !home && <div className="hint g-hint">Mit den Pfeilen drehst du die Kamera</div>}
      {!home && (
        <div className="pad" role="group" aria-label="Kamera">
          <Hold dir={1} label="Kamera nach links drehen">
            <Arrow />
          </Hold>
          <button className="pad-btn" aria-label="Weiter weg" onClick={() => zoom(1)}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
              <path d="M6 12h12" stroke="#6b5434" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </button>
          <button
            className="pad-btn pad-center"
            aria-label="Kamera hinter die Figur"
            onClick={() => {
              runtime.recenter = true
              pop(1.2)
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden fill="none" stroke="#6b5434" strokeWidth="2.6" strokeLinecap="round">
              <circle cx="12" cy="12" r="5.2" />
              <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
            </svg>
          </button>
          <button className="pad-btn" aria-label="Näher ran" onClick={() => zoom(-1)}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
              <path d="M6 12h12M12 6v12" stroke="#6b5434" strokeWidth="3.4" strokeLinecap="round" />
            </svg>
          </button>
          <Hold dir={-1} label="Kamera nach rechts drehen">
            <Arrow flip />
          </Hold>
        </div>
      )}
    </>
  )
}

/** Sichtbarer Daumen-Kreis und der Pfeil zum Ziel; beide werden direkt aus der 3D-Szene bewegt */
export function TouchLayer() {
  return (
    <>
      <div id="joy-base" className="joy-base" aria-hidden>
        <div id="joy-knob" className="joy-knob" />
      </div>
      <div id="edge-arrow" className="edge-arrow" aria-hidden>
        <svg width="40" height="40" viewBox="0 0 24 24">
          <path d="M12 3 20 15h-5v6H9v-6H4Z" fill="#ff4f6d" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </div>
    </>
  )
}
