import { Vector3 } from 'three'
import type { Act } from './Figure'
import { DOCK_START } from './world'

/**
 * Werte, die sich jedes Bild ändern. Bewusst außerhalb von React,
 * damit nicht 60× pro Sekunde neu gerendert wird.
 */
export const runtime = {
  player: new Vector3(DOCK_START.x, 0, DOCK_START.z),
  playerYaw: Math.PI,
  speed: 0,
  /** Ziel nach Antippen */
  target: null as Vector3 | null,
  /** was beim Ankommen ausgelöst wird */
  pending: null as string | null,
  /** Daumen-Steuerung: x = rechts, y = nach vorn (je -1…1) */
  joy: { x: 0, y: 0, active: false },
  /** beim Sitzen auf Sofa, Bett oder Stuhl: Höhe der Figur über dem Boden (null = steht) */
  seatY: null as number | null,
  /** sitzt gerade auf dem Boden (Steg, Wiese): Figuren rutschen auf Bodenhöhe */
  floorSit: false,
  camYaw: Math.PI,
  /** Pfeiltasten: -1 = links herum, 1 = rechts herum */
  camTurn: 0,
  zoom: 1,
  recenter: false,
  /** bis wann die Automatik pausiert (nach Drehen von Hand) */
  manualUntil: 0,
  /** Kamerafahrt um einen Ort (beim Freischalten) */
  cine: null as { x: number; z: number; h: number; until: number } | null,
  /** Blickpunkt bei offener Sprechblase */
  focus: null as { x: number; z: number; h: number } | null,
  anna: { x: 0, z: 0, yaw: 0, moving: false, arrived: false },
  /** die anderen Leute auf der Insel: Kennung → wo sie gerade stehen (nur wer schon da ist) */
  /** die Freunde: Ort, ob sichtbar, ob sie gerade stehen, was sie tun (Index in `tun`) und mit wem sie reden */
  npcs: {} as Record<string, { x: number; z: number; shown: boolean; still?: boolean; tun?: number; chat?: string | null; room?: string }>,
  tapAt: null as Vector3 | null,
  tapTime: 0,
  time: 0,
  /** kurze Handlung (gießen, schütteln …): so lange steht er still */
  act: null as { kind: Act; until: number } | null,
  /** dorthin dreht er sich bei einer Handlung */
  faceTo: null as { x: number; z: number } | null,
  /** Spitze des Werkzeugs (Welt) */
  tip: new Vector3(),
  /** Bäume, die gerade wackeln: id → Startzeit (s) */
  shake: {} as Record<string, number>,
  /** Effekte, die auf die nächste Gelegenheit warten (Blätter, Tropfen, Funkeln) */
  fx: [] as { kind: 'blatt' | 'wasser' | 'funkeln' | 'erde' | 'spritzer' | 'apfel'; x: number; y: number; z: number; n: number; color?: number }[],
  /** Platz auf der Insel, an den man nach dem Haus zurückkommt */
  returnTo: { x: 0, z: 4.4, yaw: 0 },
  /** schwimmt er gerade? */
  swimming: false,
  /** sitzt er auf dem Motorrad? */
  riding: false,
  /** alle Freunde kommen hierher (Siegerehrung) */
  gather: null as { x: number; z: number; until: number } | null,
  /** wo das Motorrad geparkt steht */
  bike: { x: 2.7, z: 5.4, yaw: 2.5 },
  /** fährt Papa mit? (wartet am Steg oder sitzt hinten im Boot) */
  crew: null as null | 'papa',
  /** sitzt er in einem Boot? welches? */
  afloat: null as null | 'schlauchboot' | 'segelboot',
  /** wo die Boote liegen */
  boats: { schlauchboot: { x: 3.2, z: 67, yaw: 0 }, segelboot: { x: -3.8, z: 67.5, yaw: 0 } } as Record<'schlauchboot' | 'segelboot', { x: number; z: number; yaw: number }>,
  /** worauf er gerade sitzt (Motorrad, Roller Leonardo, Schneeschiebemaschine) */
  vehicle: 'motorrad' as 'motorrad' | 'roller' | 'schnee',
  /** wo die gebastelten Fahrzeuge geparkt stehen */
  parked: { roller: { x: 5.6, z: 5.6, yaw: 2.3 }, schnee: { x: 8.4, z: 5.2, yaw: 2.4 } } as Record<'roller' | 'schnee', { x: number; z: number; yaw: number }>,
  /**
   * Laufende Filmszene: Kamera fährt nah heran und wechselt je Satz die Einstellung.
   * spot = worum es geht · view = Blickrichtung, wenn beide in die Ferne schauen (dann sitzen sie nebeneinander)
   */
  film: null as { spot: { x: number; z: number; h: number }; indoor: boolean; view: number | null; selfie: boolean } | null,
  /** dorthin stellt sich Anna für die Szene (wird von Anna.tsx abgeholt) */
  annaPlace: null as { x: number; z: number } | null,
  /** was Anna gerade tut (gemeinsame Aktion) */
  annaAct: null as { kind: Act; until: number } | null,
  /** was Anna gerade von selbst tut (Gitarre, tanzen, aufs Wasser schauen …); er kann mitmachen */
  annaDo: null as { kind: Act; until: number; joined?: boolean } | null,
  /** nur zum Ausprobieren: sofort eine Sternschnuppe bzw. den Regenbogen zeigen */
  starNow: false,
  rainbow: false,
  /** Annas offener Tageswunsch (Kennung) – für die Gedankenblase */
  wish: null as string | null,
  /** gemeinsame Aktion: Anna kommt auf `dist` Meter heran, dann geht es los */
  duo: null as { dist: number; since: number; arrived: boolean; onArrive: () => void } | null,
  /** die beiden gehen Hand in Hand */
  handInHand: false,
  /** gelaufene Meter im Wettrennen */
  raceM: 0,
  /** freie Zeit seit der letzten Mission (Sekunden, nur während er wirklich spielt) */
  rest: 0,
  /** nach so vielen Sekunden freier Zeit kommt Anna von selbst und winkt */
  callAfter: 240,

}
