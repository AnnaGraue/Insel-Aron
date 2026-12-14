import '@fontsource/caveat/latin-600.css'
import '@fontsource/caveat/latin-700.css'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { keepAudioAwake, setSoundGate } from '../audio/sound'
import '../index.css'
import { App } from './App'
import { daytime } from './atmosphere'
import './gift.css'
import { startMusic } from './music'
import { runtime } from './runtime'
import { familyAct, finale, interact, interactables, together } from './actions'
import * as extras from './extras'
import './daily'
import { useGift } from './store'
import { Studio } from './Studio'
import { sites, isWater, groundAt } from './world'

setSoundGate(() => useGift.getState().settings.sound)
// Zum Prüfen im Browser: mit „#dev“ in der Adresse kommt man an Spielstand und Figur heran
if (location.hash.includes('dev')) (window as unknown as { insel: unknown }).insel = { runtime, useGift, sites, interact, interactables, extras, finale, together, isWater, groundAt, familyAct }
keepAudioAwake()
/** das Viertel, in dem er gerade steht (nur freigeschaltete): es färbt die Musik */
function placeNow(done: string[]) {
  const p = runtime.player
  let best: string | null = null
  let bd = 24
  for (const site of sites) {
    if (!done.includes(site.id)) continue
    const d = Math.hypot(site.x - p.x, site.z - p.z)
    if (d < bd) {
      bd = d
      best = site.id
    }
  }
  return best
}

startMusic(() => {
  const s = useGift.getState()
  const indoor = s.scene === 'home'
  return {
    on: s.settings.sound && s.settings.music,
    indoor,
    swim: runtime.swimming,
    time: daytime(),
    place: indoor ? null : placeNow(s.done),
    calm: !!s.dialog || s.film,
    duo: runtime.handInHand,
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.search.includes('studio') ? <Studio /> : <App />}
  </StrictMode>,
)
