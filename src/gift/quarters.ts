/**
 * Die Viertel der Insel. Jedes Kapitel (eine Station) bekommt ein Viertel mit eigenem Haus,
 * Wahrzeichen und Plätzen, an denen Erinnerungen liegen können.
 *
 * Koordinaten sind „vor Ort“: Ursprung = Haus, +z zeigt zur Inselmitte (dort ist die Tür),
 * −z zum Meer, x quer dazu. `world.ts` rechnet sie in Inselkoordinaten um.
 */

export interface PieceDef {
  /** was dort steht (gebaut in Quarters.tsx) */
  kind: string
  x: number
  z: number
  rot?: number
  /** Platzbedarf / Hindernis-Radius; 0 = man kann durchlaufen */
  r?: number
  /** Höhe für die Kamera (hohe Hindernisse) */
  h?: number
  /** Bäume und Büsche halten diesen Abstand */
  clear?: number
}

export interface QuarterDef {
  /** Form des Hauses (siehe Hut.tsx) */
  hut: string
  wall: string
  roof: string
  accent: string
  /** Höhe des Hauses für die Kamera */
  height: number
  /** Einrichtung innen (siehe Rooms.tsx) */
  room: string
  pieces: PieceDef[]
  /** Plätze für Erinnerungen: Name → [x, z] */
  spots: Record<string, [number, number]>
  /** gepflasterte Flächen im Bodenbild */
  paving: { x: number; z: number; rx: number; rz: number }[]
  /** Himmelsrichtung auf der Insel in Grad: 0 = Süden (Steg), 90 = Westen, 180 = Norden, 270 = Osten */
  phi?: number
  /** Form der Halbinsel: Kreise [x, z, Radius] in Viertel-Koordinaten */
  land?: [number, number, number][]
  /** Pflanzen zum Anschauen: Kennung (siehe spiel.json) → [x, z] */
  plants?: Record<string, [number, number]>
  /** Stellen, an denen er einen Baum pflanzen kann */
  holes?: [number, number][]
  /** Hügel im Viertel: [x, z, Radius am Fuß, Höhe]; oben ist er flach */
  berg?: [number, number, number, number]
}

/** Halbinsel für Orte ohne eigene Form */
export const DEFAULT_LAND: [number, number, number][] = [[0, 10.2, 17]]
/** Richtungen für weitere Orte, die noch keinen festen Platz haben */
export const SPARE_PHI = [300, 132, 20, 340, 76, 176]

const SIGN: PieceDef = { kind: 'schild', x: -2.9, z: 5.1, r: 0.3 }

export const QUARTERS: Record<string, QuarterDef> = {
  /** Miniballer-Fest in Plochingen: Sportplatz mit Tor, Bank für den Besuch, Wimpel */
  miniballer: {
    phi: 30,
    land: [
      [0, 10.2, 17],
      [9.5, 4, 9.2],
      [-9, 4, 9],
    ],
    hut: 'ziegelhaus',
    wall: '#f4d9a8',
    roof: '#3b8fe3',
    accent: '#ff4f6d',
    height: 5.8,
    room: 'vereinsheim',
    pieces: [
      SIGN,
      { kind: 'wimpelkette', x: 0, z: 8.4, r: 0, clear: 3 },
      { kind: 'tor', x: 8.6, z: 1.6, rot: Math.PI / 2, r: 0, h: 2, clear: 3.2 },
      { kind: 'bank', x: -7.6, z: 4.2, rot: -0.6, r: 0.9, clear: 1.8 },
      { kind: 'wuerstchenstand', x: -9.4, z: -2.4, rot: 1.0, r: 1.5, h: 3, clear: 2.4 },
      { kind: 'laterne', x: 4.4, z: 7.2, r: 0.3, clear: 1 },
    ],
    spots: {
      tor: [6.4, 2.6],
      freunde: [-6.2, 5.4],
      pokal: [1.6, -1.6],
      mattis: [-5.4, 3.0],
      annika: [-8.2, 6.6],
    },
    paving: [{ x: 7.6, z: 1.6, rx: 5.2, rz: 4.2 }],
  },
  /** Neckar: Steg mit Schlauchboot, Schwimmweste, Urkunde am Ufer. Der Fluss der Insel fließt hier vorbei. */
  neckar: {
    phi: 140,
    land: [
      [0, 10.2, 14],
      [16.5, 11, 7],
    ],
    hut: 'cottage',
    wall: '#fff3da',
    roof: '#d9534a',
    accent: '#3b8fe3',
    height: 4.4,
    room: 'bootsverleih',
    pieces: [
      SIGN,
      { kind: 'bank', x: 8.9, z: 8.2, rot: Math.PI / 2, r: 0.9, clear: 1.8 },
      { kind: 'ufersteine', x: 5.7, z: 13.6, rot: 0.4, r: 0, clear: 1.2 },
      { kind: 'schlauchboot', x: 11.2, z: 12.6, rot: 0.6, r: 1.3, h: 1, clear: 2 },
      { kind: 'laterne', x: -4.4, z: 8.6, r: 0.3, clear: 1 },
      { kind: 'schilf', x: 10.0, z: 5.6, r: 0, clear: 1.2 },
      { kind: 'schilf', x: 7.2, z: 17.6, rot: 1.1, r: 0, clear: 1.2 },
      { kind: 'badesteg', x: -6.4, z: -8.2, rot: 0.3, r: 0, clear: 2.4 },
    ],
    spots: {
      boot: [9.2, 11.4],
      urkunde: [-5.2, -6.0],
      weste: [-1.8, -1.6],
    },
    paving: [],
  },
  /** Kollersee: SUP am Ufer, Badesteg, Picknick */
  see: {
    phi: 270,
    land: [
      [0, 10.2, 16.5],
      [-9.5, 3, 9.2],
      [9.5, 3.5, 8.8],
    ],
    hut: 'cottage',
    wall: '#c98b4a',
    roof: '#3f8f8a',
    accent: '#ffd23f',
    height: 4.4,
    room: 'bootshaus',
    pieces: [
      SIGN,
      { kind: 'sup', x: 5.8, z: -4.6, rot: 0.5, r: 0.8, clear: 2 },
      { kind: 'picknick', x: -5.4, z: 2.8, rot: -0.3, r: 0, clear: 2.6 },
      { kind: 'badesteg', x: -3.2, z: -8.6, r: 0, clear: 2.4 },
      { kind: 'schilf', x: -9.5, z: -5.6, r: 0, clear: 1.6 },
      { kind: 'schilf', x: 10.5, z: -4.6, rot: 1.3, r: 0, clear: 1.6 },
      { kind: 'ruderboot', x: 4.2, z: -13.2, rot: 0.7, r: 1.2, h: 1 },
    ],
    spots: {
      sup: [4.4, -2.8],
      steg: [-3.2, -9.4],
      eis: [1.6, -1.6],
    },
    paving: [],
  },
  /** Radweg: Tacho-Schild mit Fahrrad, das Klettergerüst mit Rutsche auf dem Sandplatz */
  rad: {
    phi: 345,
    land: [
      [0, 10.2, 16],
      [-8.5, 4, 9.4],
      [9, 5, 8],
    ],
    hut: 'cottage',
    wall: '#fbeed3',
    roof: '#4f9a3d',
    accent: '#ffd23f',
    height: 4.4,
    room: 'fahrradladen',
    pieces: [
      SIGN,
      { kind: 'fahrraeder', x: 6.4, z: 4.4, rot: 0.4, r: 1.0, clear: 2 },
      { kind: 'kmschild', x: 8.6, z: 6.8, rot: -0.4, r: 0.3, h: 3, clear: 1.2 },
      { kind: 'wegweiser', x: -3.4, z: 8.2, rot: 0.6, r: 0.3, clear: 1 },
      { kind: 'sandplatz', x: -8.2, z: 1.8, r: 0, clear: 3.2 },
      { kind: 'klettergeruest', x: -8.2, z: 1.6, rot: 0.2, r: 1.7, h: 2.8, clear: 3.2 },
      { kind: 'bank', x: -12.6, z: 5.2, rot: 0.9, r: 0.9, clear: 1.8 },
    ],
    spots: {
      tacho: [7.0, 6.6],
      geruest: [-8.2, 4.6],
    },
    paving: [{ x: 6.6, z: 6.2, rx: 3.6, rz: 2.4 }],
  },
  /** Campingplatz San Marino: Zelt, Grill, Auto mit Dachbox, Seilbahn auf den Berg */
  camping: {
    phi: 80,
    land: [
      [0, 10.2, 17.6],
      [17.5, 0, 13.5],
      [-9, 5, 10],
    ],
    berg: [19, -2, 8.6, 5],
    hut: 'chalet',
    wall: '#f3e4c8',
    roof: '#a4533f',
    accent: '#4f8a63',
    height: 6.2,
    room: 'campingkiosk',
    pieces: [
      SIGN,
      { kind: 'zelt', x: -7.4, z: 3.2, rot: 0.5, r: 1.8, h: 2.2, clear: 2.8 },
      { kind: 'grill', x: -3.6, z: -2.4, r: 0.6, clear: 1.6 },
      { kind: 'campingtisch', x: -6.4, z: -3.6, rot: 0.3, r: 1.0, clear: 2 },
      { kind: 'auto', x: 7.6, z: 7.4, rot: -0.4, r: 1.8, h: 2, clear: 2.8 },
      { kind: 'terrasse', x: 19, z: -2.3, r: 0, clear: 3.4 },
      { kind: 'fernrohr', x: 17.3, z: -3.5, r: 0.3, clear: 0.6 },
      { kind: 'gondel', x: 11.6, z: -5.4, rot: -0.4, r: 1.0, h: 4, clear: 2 },
      { kind: 'laterne', x: 2.4, z: 6.2, r: 0.3, clear: 1 },
    ],
    spots: {
      bus: [5.4, 9.2],
      zelt: [-5.2, 5.4],
      grill: [-2.4, -3.6],
      gondel: [19.5, -1.5],
      papa: [-4.6, -0.8],
      mama: [-8.8, -0.2],
    },
    paving: [
      { x: 6.8, z: 7.4, rx: 4.4, rz: 3.2 },
      { x: 13.2, z: 1.0, rx: 2.6, rz: 1.0 },
    ],
  },
  /** Kanu-Strecke: Bojen im Wasser, Kanus am Ufer, Siegerpodest */
  kanu: {
    phi: 225,
    land: [
      [0, 10.2, 17],
      [9.5, 4, 9.6],
      [-9.5, 4, 9.2],
    ],
    hut: 'altbau',
    wall: '#fff6e6',
    roof: '#5f4a43',
    accent: '#ffd23f',
    height: 7,
    room: 'kanuclub',
    pieces: [
      SIGN,
      { kind: 'kanus', x: 7.8, z: -3.6, rot: 0.2, r: 1.4, clear: 2.6 },
      { kind: 'bojen', x: -2.0, z: -13.0, r: 0, clear: 0 },
      { kind: 'podest', x: -7.2, z: 3.4, rot: 0.4, r: 1.6, h: 1.6, clear: 2.6 },
      { kind: 'badesteg', x: -1.2, z: -8.8, r: 0, clear: 2.4 },
      { kind: 'bank', x: 11.4, z: 4.6, rot: -1.0, r: 0.9, clear: 1.8 },
      { kind: 'wimpelkette', x: 0, z: 8.4, r: 0, clear: 3 },
    ],
    spots: {
      start: [-1.4, -6.6],
      zweier: [6.0, -1.6],
      podest: [-5.0, 5.2],
      medaillen: [1.6, -1.6],
      oma: [10.2, 6.4],
      opa: [12.8, 3.2],
    },
    paving: [{ x: -7.2, z: 3.4, rx: 3.2, rz: 3.2 }],
  },
  /** Fahrschule aus Klötzchen: kleines Auto, Ampel, Straße */
  bausteine: {
    phi: 310,
    land: [
      [0, 10.2, 15],
      [8, 4.5, 8.5],
    ],
    hut: 'stadthaus',
    wall: '#ffd23f',
    roof: '#d9534a',
    accent: '#3b8fe3',
    height: 7.2,
    room: 'legoladen',
    pieces: [
      SIGN,
      { kind: 'spielauto', x: 6.4, z: 3.2, rot: -0.5, r: 1.0, h: 1.2, clear: 2 },
      { kind: 'ampel', x: 3.2, z: 7.6, r: 0.3, h: 3, clear: 1 },
      { kind: 'ampel', x: 9.6, z: 7.2, rot: Math.PI, r: 0.3, h: 3, clear: 1 },
      { kind: 'stoppschild', x: -4.6, z: 5.8, rot: 0.4, r: 0.3, clear: 1 },
      { kind: 'bausteine', x: -8.4, z: 2.4, r: 1.2, h: 1.5, clear: 2 },
    ],
    spots: {
      auto: [5.0, 5.0],
      ampel: [3.2, 5.6],
      schein: [1.6, -1.6],
    },
    paving: [{ x: 6.4, z: 5.8, rx: 7, rz: 3 }],
  },
  /** Technik-Museum Sinsheim: Concorde auf dem Dach, U-Boot, Motorenhalle */
  museum: {
    phi: 180,
    land: [
      [0, 10.2, 17.6],
      [-9, 5, 10],
      [10, 3, 10],
    ],
    hut: 'gruenderzeit',
    wall: '#e8ecf2',
    roof: '#4a4f58',
    accent: '#ff4f6d',
    height: 7.4,
    room: 'museumshalle',
    pieces: [
      SIGN,
      { kind: 'concorde', x: 0, z: -3.0, r: 0, h: 10, clear: 0 },
      { kind: 'uboot', x: -9.4, z: 2.0, rot: 0.3, r: 2.2, h: 4, clear: 4 },
      { kind: 'oldtimer', x: 8.6, z: 4.6, rot: -0.6, r: 1.6, h: 1.6, clear: 2.4 },
      { kind: 'laterne', x: 4.2, z: 8.2, r: 0.3, clear: 1 },
      { kind: 'laterne', x: -4.2, z: 8.2, r: 0.3, clear: 1 },
    ],
    spots: {
      concorde: [3.0, 7.2],
      uboot: [-7.2, 5.2],
      motor: [1.6, -1.6],
      oldtimer: [6.6, 6.8],
    },
    paving: [{ x: 0, z: 6.0, rx: 10, rz: 3.4 }],
  },
  default: {
    hut: 'cottage',
    wall: '#fbeed3',
    roof: '#3b8fe3',
    accent: '#ff4f6d',
    height: 4.4,
    room: 'zimmer',
    pieces: [SIGN],
    spots: {},
    paving: [],
  },
}

export const quarterOf = (haus: string) => QUARTERS[haus] ?? QUARTERS.default
