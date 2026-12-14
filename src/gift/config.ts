// Stellschrauben für „Arons Insel“

export const G = {
  /** Rand der Wiese */
  radius: 40,
  /** Rundweg */
  ring: 26,
  /** Abstand der Häuschen von der Mitte */
  siteR: 54,
  pathHalf: 1.5,
  plaza: 7.2,
  /** begehbar bis ans Wasser (Abstand von der Wiesenkante) */
  walk: 2.9,
  /** ab hier ist Wasser zum Angeln (Abstand von der Wiesenkante) */
  water: 4.9,
  /** der Steg reicht über den Strand bis ins tiefe Wasser, wo die Boote liegen */
  dockLen: 28,
  /** so weit kann er hinausschwimmen */
  swim: 97,
  /** halbe Kantenlänge der Bodenkarte: Land, Strand und die kleinen Inseln */
  span: 90,
} as const

export const CAM = {
  fov: 50,
  /** drei Zoom-Stufen: nah, normal, weit */
  zooms: [
    { dist: 8.5, height: 4.8 },
    { dist: 13, height: 8.2 },
    { dist: 20, height: 14.5 },
  ],
  lookHeight: 1.4,
  lookAhead: 3,
  /** wie schnell die Kamera von selbst in Laufrichtung dreht (rad/s bei 90° zur Seite), beim Antippen */
  yawFollow: 1.0,
  /** … und mit dem Daumen-Knüppel: gemächlicher, damit Seitwärtslaufen ein weiter Bogen wird */
  yawFollowJoy: 0.3,
  /** Drehen mit den Pfeiltasten (rad/s) */
  turnSpeed: 2.0,
  /** so lange lässt die Automatik nach dem Drehen von Hand die Finger von der Kamera (s) */
  manualHold: 3,
} as const

export const PLAYER = {
  speed: 5.6,
  /** beim Schwimmen */
  swimSpeed: 3.3,
  radius: 0.45,
  interact: 2.5,
} as const

/** Innenraum liegt weit weg von der Insel */
export const HOME = { x: 0, z: -400, halfW: 3.3, halfD: 3.3 } as const
/**
 * Die Wohnung ist breiter als die anderen Häuser (Maße relativ zu HOME, Wandmitten):
 * links der Balkon, in der Mitte die Wohnküche, rechts Schlafzimmer, Annas Zimmer und Bad.
 */
export const FLAT = {
  x0: -6.75,
  x1: 13.65,
  /** bis hierhin reichen die Trennwände von hinten; davor ist der Durchgang */
  gap: 1.3,
  /** Balkontür in der linken Wand */
  door: [-1.3, 0.3],
  /** Balkon: von hinten bis vorn */
  deck: [-2.6, 1.6],
  rooms: [
    { id: 'balkon', x0: -6.75, x1: -3.45 },
    { id: 'wohnen', x0: -3.45, x1: 3.45 },
    { id: 'schlafen', x0: 3.45, x1: 7.65 },
    { id: 'anna', x0: 7.65, x1: 11.05 },
    { id: 'bad', x0: 11.05, x1: 13.65 },
  ],
} as const
