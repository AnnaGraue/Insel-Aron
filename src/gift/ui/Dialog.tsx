import { useEffect, useRef, useState } from 'react'
import { blip, pop } from '../../audio/sound'
import { hush, speak } from '../../audio/voice'
import { nameOf } from '../story'
import { useGift } from '../store'

const PITCH: Record<string, number> = { anna: 1.22, aron: 1.08, erzaehler: 0 }
/** jede Person hat ihre eigene Stimmlage */
function pitchOf(wer: string) {
  if (wer in PITCH) return PITCH[wer]
  let h = 0
  for (const c of wer) h = (h * 31 + c.charCodeAt(0)) % 997
  return 0.74 + (h % 50) / 100
}

/**
 * Sprechblase mit Namensschild. Tippen: Text sofort ganz zeigen – nochmal tippen: weiter.
 * Bei Fragen erscheinen die Antworten als Knöpfe.
 */
export function DialogBubble() {
  const dialog = useGift((s) => s.dialog)
  const advance = useGift((s) => s.advance)
  const choose = useGift((s) => s.choose)
  const film = useGift((s) => s.film)
  const page = dialog?.pages[dialog.index]
  const [shown, setShown] = useState(0)
  const bubble = useRef<HTMLDivElement>(null)
  const pageKey = dialog ? `${dialog.pages.length}-${dialog.index}-${page?.text}` : ''
  const first = dialog?.index === 0

  useEffect(() => {
    setShown(0)
    if (!page) {
      hush()
      return
    }
    const st = useGift.getState().settings
    const spoken = st.sound && st.voice && speak(page.text, page.wer)
    const pitch = spoken ? 0 : pitchOf(page.wer)
    let raf = 0
    let start = 0
    let last = 0
    const tick = (now: number) => {
      if (!start) start = now
      const n = Math.min(page.text.length, Math.floor(((now - start - 110) / 1000) * 40))
      if (n > last) {
        for (let i = last; i < n; i++) if (pitch && /[\p{L}]/u.test(page.text[i]) && i % 2 === 0) blip(page.text[i], pitch)
        last = n
        setShown(n)
      }
      if (n < page.text.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      if (spoken) hush()
    }
  }, [pageKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!bubble.current || !page) return
    bubble.current.animate(
      first
        ? [{ transform: 'translateY(40px) scale(0.6)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.04)', opacity: 1 }, { transform: 'none' }]
        : [{ transform: 'scale(0.97, 1.03)' }, { transform: 'scale(1.02, 0.98)' }, { transform: 'none' }],
      { duration: first ? 380 : 220, easing: 'cubic-bezier(.3,1.5,.5,1)' },
    )
  }, [pageKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!dialog || !page) return null
  const complete = shown >= page.text.length
  const name = nameOf(page.wer)
  const onTap = () => {
    if (!complete) return setShown(page.text.length)
    if (page.choices) return
    pop(0.8)
    advance()
  }
  return (
    <div className={`dialog-layer g-dialog ${film ? 'in-film' : ''}`} onPointerUp={onTap} role="dialog" aria-live="polite">
      {page.choices && complete && (
        <div className="choices">
          {page.choices.map((c, i) => (
            <button
              key={c.text}
              className="choice"
              style={{ animationDelay: `${i * 90}ms` }}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => {
                pop(1.3)
                choose(i)
              }}
            >
              {c.text}
            </button>
          ))}
        </div>
      )}
      <div ref={bubble} className={`bubble ${name ? '' : 'narrator'}`}>
        {name && <div className={`nameplate who-${page.wer}`}>{name}</div>}
        {page.tag && <div className="date-tag">{page.tag}</div>}
        <p className={name ? 'bubble-text' : 'bubble-title'}>
          {page.text.slice(0, shown)}
          <span className="ghost">{page.text.slice(shown)}</span>
        </p>
        {complete && !page.choices && <div className="next-arrow" aria-hidden />}
      </div>
    </div>
  )
}
