import { Scene } from './Scene'
import { Bag, CardPop, Toasts } from './ui/Bag'
import { ProfileCard } from './ui/Friends'
import { PlansSheet, TradeSheet } from './ui/Plans'
import { BastelSheet } from './ui/Bastel'
import { FamilySheet } from './ui/FamilySheet'
import { DialogBubble } from './ui/Dialog'
import { Director, Hud } from './ui/Hud'
import { GamePop } from './ui/Games'
import { BigMap } from './ui/MapView'
import { Fade, Letter, MissionSheet, PhotoPop, Reward, Settings, StartScreen } from './ui/Overlays'
import { Pad, TouchLayer } from './ui/Pad'
import { StarStreak, StarWish } from './ui/Star'
import { FilmBars, JourneySheet, TogetherSheet } from './ui/Together'

export function App() {
  return (
    <div className="app">
      <Scene />
      <TouchLayer />
      <FilmBars />
      <Hud />
      <Pad />
      <DialogBubble />
      <Letter />
      <GamePop />
      <PhotoPop />
      <Reward />
      <CardPop />
      <ProfileCard />
      <Toasts />
      <Bag />
      <BigMap />
      <MissionSheet />
      <JourneySheet />
      <PlansSheet />
      <BastelSheet />
      <FamilySheet />
      <TradeSheet />
      <TogetherSheet />
      <StarStreak />
      <StarWish />
      <Settings />
      <StartScreen />
      <Fade />
      <Director />
    </div>
  )
}
