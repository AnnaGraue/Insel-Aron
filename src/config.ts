// Zentrale Stellschrauben. Alles, was „Gefühl“ ist, steht hier.

export const PALETTE = {
  meer: '#3b8fe3',
  wiese: '#8fd16a',
  gold: '#ffd23f',
  koralle: '#ff4f6d',
  creme: '#fff8e4',
  holz: '#c98b4a',
  text: '#6b5434',
  orange: '#f6a23a',
  weg: '#efdcab',
  sand: '#f5e3b3',
  dach: '#e8564a',
  leise: '#9fb0c8',
} as const

export const ISLAND = {
  /** Rand der Wiese */
  radius: 52,
  /** Radius des Rundwegs durch die Monate */
  ringRadius: 36,
  pathHalfWidth: 1.6,
  /** heller Platz rund ums Haus */
  plazaRadius: 7.5,
  /** ab hier beginnen die Monatsbereiche (innen ist Zuhause) */
  homeRadius: 16,
  /** halber Winkel des Hafen-Keils im Süden (Grad) */
  harborHalfAngle: 12,
  /** maximal begehbarer Radius */
  walkRadius: 50.5,
} as const

/**
 * Welche Monate schon Stationen zeigen (M2: alle).
 * Boden, Bäume und Schilder gibt es für alle Monate.
 */
export const CONTENT_MONTHS: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

export const CAMERA = {
  fov: 50,
  distance: 13,
  height: 8.2,
  lookHeight: 1.4,
  lookAhead: 3.5,
  /** wie schnell die Kamera sich in Laufrichtung dreht (rad/s) */
  yawFollow: 1.1,
  /** näher ran, wenn eine Sprechblase offen ist */
  focusDistance: 9,
  focusHeight: 5.2,
} as const

export const CURVE = {
  /** Stärke der „Rolling Log“-Biegung */
  strength: 0.0055,
  /** ab dieser Entfernung vor der Kamera beginnt die Biegung */
  startOffset: 12,
} as const

export const PLAYER = {
  speed: 5.4,
  radius: 0.45,
  interactDistance: 2.4,
} as const
