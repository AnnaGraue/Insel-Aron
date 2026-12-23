import spielJson from '../../data/insel/spiel.json'

/**
 * Inhalte des Geschenk-Spiels. Nichts davon steht im Code:
 * `spiel.json` = Figuren und feste Texte, `<jahr>.json` = Kapitel eines Jahres.
 * Ein neues Jahr ist einfach eine weitere Datei im selben Ordner.
 */
/** 'anna', 'aron', 'erzaehler' oder die Kennung einer Person aus `spiel.personen` */
export type Who = string
export type Emote = 'herz' | 'lachen' | 'rot' | 'note' | 'frage' | 'ruf' | 'punkte' | 'hallo' | 'wunsch'
export type Frisur = 'dutt' | 'kurz' | 'wuschel' | 'locken' | 'lang' | 'schulterlang'

export interface Look {
  haut: string
  haare: string
  frisur: Frisur
  oberteil: string
  schuhe: string
  groesse: number
  brille?: boolean
  bart?: boolean
  bartFarbe?: string
  /** Jacke mit Kapuze */
  kapuze?: boolean
  /** Schal: Hauptfarbe und Streifen */
  schal?: string[]
  ohrringe?: boolean
  nasenring?: boolean
  lippenring?: boolean
  sommersprossen?: boolean
  /** Augenfarbe */
  augen?: string
  brauen?: string
  hose?: string
  /** Art der Jacke: Steppjacke oder längerer Mantel */
  jacke?: 'steppjacke' | 'mantel'
  /** was unter der Jacke hervorschaut */
  shirt?: string
  /** Umhängetasche in dieser Farbe */
  tasche?: string
  /** Mütze in dieser Farbe */
  muetze?: string
  /** trägt ein Baby im Arm */
  baby?: boolean
  /** breitere Schultern (1 = normal) */
  breite?: number
}

export interface Answer {
  text: string
  reaktion: string
  gefuehl?: Emote
}

/** Kameraeinstellung in einer Szene: nah auf sie, nah auf ihn, beide, der Ort, weit, Blick in die Ferne */
export type Shot = 'sie' | 'er' | 'beide' | 'ort' | 'weit' | 'aussicht'
/** kleine Handlung einer Figur in einer Szene (siehe Figure.tsx) */
export type SceneAct = 'gitarre' | 'tanzen' | 'kuss' | 'high5' | 'umarmen' | 'kopfstand' | 'trinken' | 'telefon' | 'zeigen' | 'sitzen' | 'hand' | 'klatschen' | 'schnuppern' | 'freude' | 'yoga' | 'wiegen' | 'strecken' | 'schauen'

export interface Line {
  wer: Who
  text: string
  gefuehl?: Emote
  /** Kamera bei diesem Satz */
  bild?: Shot
  /** was Anna dabei tut */
  sie?: SceneAct
  /** was Aron dabei tut */
  er?: SceneAct
  /** Aron darf antworten */
  antworten?: Answer[]
}

export interface Photo {
  datei: string
  notiz: string
}

export type OldGameKind = 'gitarre' | 'bagel' | 'kakao' | 'mahlen' | 'tanzen'
/** Arons Spiele mit Bronze, Silber und Gold */
export type AronGameKind = 'torwurf' | 'slalom' | 'sup' | 'tacho' | 'grillen' | 'kanu' | 'fahrschule' | 'cockpit' | 'wellen' | 'regatta' | 'rettung' | 'rechnen'
export const ARON_GAME_KINDS: AronGameKind[] = ['torwurf', 'slalom', 'sup', 'tacho', 'grillen', 'kanu', 'fahrschule', 'cockpit', 'wellen', 'regatta', 'rettung', 'rechnen']
/** die Spiele auf dem Wasser: nur vom Boot aus, an den Bojen */
export const WATER_GAMES: AronGameKind[] = ['wellen', 'regatta', 'rettung']
export const isAronGame = (k: string): k is AronGameKind => (ARON_GAME_KINDS as string[]).includes(k)
export type Medal = 'bronze' | 'silber' | 'gold'
export const MEDALS: Medal[] = ['bronze', 'silber', 'gold']
export type GameKind = OldGameKind | AronGameKind

/** Jemand, der auf der Insel auftaucht und herumläuft, sobald er freigeschaltet ist */
export interface Person {
  id: string
  name: string
  look: Look
  /** ab wann: Kennung eines Kapitels (geschafft) oder einer Erinnerung ('er:<id>') */
  ab: string
  /** steht zuerst an diesem Platz im Viertel dieses Kapitels (siehe quarters.ts); läuft frei herum, sobald dort alles gefunden ist */
  ort?: string
  platz?: string
  /** Gespräche, der Reihe nach: das erste ist die Begrüßung, die anderen erzählt er auf „Erzähl mir was“ */
  gespraeche: Line[][]
  /** kurze Zeile unter dem Namen */
  rolle: string
  steckbrief: { zuhause: string; erkennst: string; liebt: string }
  /** Begrüßung, wenn er sie anspricht (wechselt) */
  hallo: string[]
  /** Antworten auf „Wie geht es dir?“ */
  geht: string[]
  /** womit die Person sich beschäftigt, und was sie dazu sagt */
  tun: { akt: SceneAct; text: string }[]
  /** kleiner Wunsch: er bringt etwas vorbei */
  wunsch: { frage: string; ding: string; anzahl: number; ja: string; danke: string[]; danach: string }
  /** kleine Aufgabe in der Welt (nach dem Wunsch): Ziele ablaufen, dann zurückkommen */
  aufgabe?: {
    frage: string
    ja: string
    /** die Ziele in der Welt; wo sie liegen, steht in actions.ts (TASK_SPOTS) */
    ziele: { tun: string; satz: string }[]
    fehlt: string
    fertig: string
    /** am Ende darf er noch etwas aussuchen */
    wahl?: { frage: string; antworten: { text: string; reaktion: string }[] }
    danke: string[]
    danach: string
  }
}

/** Eine einzelne Erinnerung, die er im Viertel (oder im Haus) findet */
export interface Memory {
  id: string
  titel: string
  /** Platz im Viertel, siehe quarters.ts (z. B. markt, see, aussicht) */
  platz: string
  /** liegt im Haus statt draußen */
  innen?: boolean
  /** liegt in der Wohnung (dem Zuhause in der Inselmitte); Platz siehe HOME_SPOTS in world.ts */
  zuhause?: boolean
  /** kleines Spiel, bevor das Foto kommt (siehe ui/Games.tsx) */
  spiel?: GameKind
  /** danach setzen sich beide und genießen die Aussicht */
  extra?: 'aussicht' | 'klingel'
  text: Line[]
  fotos: Photo[]
}

export interface Chapter {
  id: string
  /** Jahr-Monat-Tag oder nur Jahr-Monat */
  datum: string
  titel: string
  ort: string
  /** Art des Viertels und des Hauses, siehe quarters.ts */
  haus: string
  brief: string
  geschichte: Line[]
  frage?: { text: string; antworten: Answer[] }
  fotos: Photo[]
  erinnerungen?: Memory[]
  /** weitere Bilder, die nur im Haus an der Wand hängen (nicht Teil der Mission) */
  wand?: Photo[]
  /** nur wenn sie nicht zum Datum passen soll: 'winter', 'fruehling', 'sommer' oder 'herbst' */
  jahreszeit?: 'winter' | 'fruehling' | 'sommer' | 'herbst'
  /** noch ohne echte Inhalte: kommt in der Reihenfolge nach den fertigen Kapiteln */
  entwurf?: boolean
}

interface YearFile {
  jahr: number
  kapitel: Chapter[]
}

const years = import.meta.glob<YearFile>('../../data/insel/2*.json', { eager: true, import: 'default' })

export const chapters: Chapter[] = Object.values(years)
  .flatMap((y) => y.kapitel)
  .sort((a, b) => Number(!!a.entwurf) - Number(!!b.entwurf) || a.datum.localeCompare(b.datum))

export const memoriesOf = (c: Chapter) => c.erinnerungen ?? []
/** Kennung, unter der eine gefundene Erinnerung bei den Herzen gespeichert wird */
export const memKey = (id: string) => 'er:' + id
export const allMemories = chapters.flatMap(memoriesOf)

export const chapterById = new Map(chapters.map((c) => [c.id, c]))

/** ein gemeinsamer Plan am Brett: kostet Taler, bringt etwas Neues in die Welt */
export interface Plan {
  id: string
  name: string
  preis: number
  /** Annas Zettel am Brett */
  wunsch: string
  /** ihr Satz, wenn der Plan erfüllt ist */
  erfuellt: string
  /** Knopf am neuen Gegenstand */
  tun: string
  /** neutrale Sätze beim Benutzen */
  saetze?: string[]
  /** echter Gutschein, der dazugehört */
  gutschein?: string
}

export const spiel = spielJson as unknown as {
  titel: string
  untertitel: string
  spieler: { name: string; look: Look }
  anna: { name: string; look: Look }
  levels: string[]
  /** ein Satz je Level */
  levelTexte: string[]
  /** Erklärung, woher Herzen kommen */
  herzen: { titel: string; wege: { icon: string; text: string; plus: number }[] }
  /** Annas Briefe: Anrede, Gruß, Beschriftung */
  post: { anrede: string; gruss: string; oeffnen: string; knopf: string; stempel: string; fuer: string }
  intro: Line[]
  /** kleiner Rundgang vor dem Haus: Anna erklärt, wie alles geht */
  rundgang: { seiten: Line[]; ziel: string; tipp: string; schritt: string; gleich: string }
  unterwegs: string[]
  /** freie Zeit zwischen den Missionen: was Anna sagt, wenn er weitermachen will oder sie ihn ruft */
  pause: { start: string[]; angebot: string[]; ruf: string[]; ja: string; spaeter: string; spaeterAntwort: string[]; uebergabe: string; klopfen: string; kachel: string }
  tagessaetze: string[]
  ortGesperrt: string
  /** was Anna sagt, solange er im Viertel Erinnerungen sucht */
  suche: { draussen: string[]; drinnen: string; zuhause: string; geschafft: string }
  zuhause: { tuer: string; foto: string }
  /** was Anna zu seinen Bagels sagt */
  bagel: { fertig: string[]; wieDamals: string }
  personen: Person[]
  /** Vorfreude-Orte in der Ferne: Schild, Dinge zum Ansehen, Leute zum Winken */
  vorfreude: {
    winken: string
    orte: { id: string; name: string; schild: string; saetze: string[]; dinge?: { id: string; tun: string; saetze: string[] }[]; leute?: { id: string; name: string; tun: string; saetze: string[] }[] }[]
  }
  /** Straßenmusik am Marktplatz: einmal am Tag gibt es Taler in den Hut */
  strassenmusik: { tun: string; taler: number; start: Line[]; fertig: string[]; voll: string[] }
  /** Kleinigkeiten in der Wohnung: was er dort tun kann und was dann erzählt wird */
  wohnung: { dinge: { id: string; tun: string; saetze: string[] }[]; sitzen: string[] }
  /** Papas Werkstatt in der Garage: Teile sammeln, Projekte bauen */
  bastel: {
    name: string
    tun: string
    teil: { name: string; tun: string; danke: string[] }
    intro: Line[]
    fehlt: string
    los: string
    projekte: { id: string; name: string; teile: number; text: string; fertig: string; tun: string; saetze?: string[] }[]
  }
  /** Reisekasse, Tauschkiste und das Brett „Pläne für uns“ */
  kasse: {
    name: string
    tafel: string
    einleitung: string
    leer: string
    erfuellen: string
    kiste: { name: string; text: string; leer: string; tipp: string }
    gutschein: { kicker: string; text: string; von: string }
    plaene: Plan[]
  }
  garten2: { frage: string; blume: string; gemuese: string; unkraut: string; hier: string }
  /** Gespräche mit den Freunden: Fragen, die er stellen kann, und feste Sätze */
  freunde: {
    fragen: { geht: string; tun: string; erzaehl: string; wunsch: string; aufgabe: string; tschuess: string }
    bringen: string
    fehlt: string
    nein: string
    ja: string
    neinAntwort: string
    fehltAntwort: string
    tschuessAntwort: string[]
    vorstellen: string[]
    gestoert: string[]
    steckbrief: { kicker: string; zuhause: string; erkennst: string; liebt: string; wunsch: string; erfuellt: string }
    geschenk: { titel: string; text: string }
    aufgabe: { gemerkt: string; zurueck: string; kicker: string; text: string }
  }
  /** Pflanzen im botanischen Garten: was Anna dazu sagt */
  pflanzen: { id: string; name: string; text: string }[]
  gitarre: { fertig: string[] }
  kakao: { wuensche: string[]; fertig: string[] }
  tanzen: { fertig: string[] }
  mahlen: { fertig: string[] }
  /** Tagesaufgaben und Pokalschrank: Überschriften */
  aufgaben: { titel: string; geschafft: string; leer: string; pokale: string; ohne: string }
  /** das Motorrad vor dem Haus */
  /** Mama und Papa: eigene Aktionen, wie bei Anna */
  familie: {
    titel: string
    mama: { farbe: string; aktionen: { id: string; name: string; icon: string }[]; reden: Line[][]; hausaufgaben: Line[]; hausaufgabenFertig: [string, string, string]; geschichten: Line[][]; kuscheln: Line[] }
    papa: { farbe: string; aktionen: { id: string; name: string; icon: string }[]; reden: Line[][]; boot: Line[]; bootWartet: string; bootLos: string[]; bootAnSteg: Line[][]; bootEnde: string; witze: Line[][] }
  }
  /** Kleinigkeiten in den Vierteln: an einer Kulisse (`an` = kind) etwas tun */
  viertel: Record<string, { an: string; tun: string; akt: SceneAct | 'werfen' | 'halten' | 'schuetteln' | 'ziehen' | 'freude'; saetze: string[] }[]>
  /** Schlauchboot und Segelboot am Steg */
  boote: { einsteigen: string; aussteigen: string; steg: string; zurueck: string; ufer: string; boje: string; los: string[]; namen: Record<'schlauchboot' | 'segelboot', string> }
  motorrad: { zurueck: string; aufsteigen: string; absteigen: string; hupen: string; los: string[]; hupe: string[] }
  /** Müll auf der Wiese: Aufheben bringt eine Münze */
  muell: { tun: string; danke: string[]; muenze: number; voll: string }
  /** Bänke: Hinsetzen und einen kurzen Satz hören */
  baenke: { tun: string; saetze: string[] }
  /** Essen aus der Tasche */
  essen: { tun: string; apfel: string[] }
  /** Arons Spiele: Name, was man tun muss, und was Anna je Medaille sagt (Bronze, Silber, Gold) */
  spiele: Record<AronGameKind, { name: string; tun: string; fertig: [string, string, string] }>
  garten: { gepflanzt: string; alle: string; koi: string[] }
  see: { klingel: string[] }
  /** oben auf dem Berg: beide sitzen und schauen */
  aussicht: Line[]
  /** dieselbe Szene am Badesteg: Füße im Wasser */
  aussichtSteg: Line[]
  schatz: { zu: string; schluessel: string; titel: string; brief: string; offen: string; gutschein: string }
  /** was Anna bei den gemeinsamen Aktionen sagt */
  zusammen: { kuss: string[]; umarmen: string[]; hand: string[]; handEnde: string[]; kopfstand: string[]; tanzen: string[]; sitzen: Line[]; selfie: string[] }
  /** freie Gespräche mit Anna; 'ab' = erst, wenn dieses Kapitel geschafft ist */
  gespraeche: { ab: string; zeilen: Line[] }[]
  /** Werkzeuge, die Anna nach und nach schenkt */
  geschenke: { werkzeug: 'giesskanne' | 'angel' | 'schaufel'; text: string }[]
  /** was Anna sagt, wenn er ihr etwas schenkt */
  danke: Record<string, string>
  /** Liebesbriefe, die in Abständen im Briefkasten liegen */
  liebespost: { da: string; holen: string; leer: string[]; knopf: string; stempel: string; ort: string; gruss: string; herz: string; briefe: { anrede: string; text: string }[] }
  /** Truhen, die ab und zu irgendwo auf der Insel stehen: ein Gutschein (gilt in echt) und ein paar Taler */
  truhen: { hinweis: string; oeffnen: string; kicker: string; talerTitel: string; talerText: string; taler: number; talerLeer: number; gutscheine: { id: string; titel: string }[] }
  /** Sternschnuppe: Er darf sich etwas wünschen und den Wunsch aufschreiben */
  /** Siegerehrung nach der letzten Station */
  finale: { rede: string[]; titel: string; text: string; danach: string }
  sternschnuppe: { knopf: string; titel: string; frage: string; platz: string; senden: string; lieber: string; danach: string; sammlung: string; szene: Line[] }
  /** Tiere auf der Insel */
  tiere: { katze: string[]; streicheln: string }
  /** Annas Wunsch des Tages */
  tageswunsch: { titel: string; frage: string; erfuellt: string; taler: number; wuensche: DayWish[] }
  /** was Anna von selbst tut, wenn sie irgendwo stehen bleibt; er kann mitmachen */
  annaTut: Record<string, { knopf: string; danach: string[] }>
  /** Zettel in den Bäumen */
  zettel: string[]
  flaschenpost: string[]
}

/** Ein Wunsch von Anna: gib = etwas schenken, duo = etwas zusammen tun, hand = Hand in Hand gehen, mit = bei ihr mitmachen */
export interface DayWish {
  id: string
  art: 'gib' | 'duo' | 'hand' | 'mit'
  /** welches Ding bzw. welche gemeinsame Aktion */
  was?: string
  /** erst ab diesem Level, mit diesem erfüllten Plan oder mit diesem Werkzeug */
  ab?: number
  plan?: string
  werkzeug?: 'giesskanne' | 'angel' | 'schaufel'
  kurz: string
  wunsch: string
  danke: string
}

export const personById = new Map(spiel.personen.map((p) => [p.id, p]))
export const nameOf = (wer: Who) => (wer === 'anna' ? spiel.anna.name : wer === 'aron' ? spiel.spieler.name : (personById.get(wer)?.name ?? spiel.vorfreude.orte.flatMap((o) => o.leute ?? []).find((l) => l.id === wer)?.name ?? ''))

/** Pfad zu einem Foto (liegt in public/insel/fotos) */
export const photoUrl = (datei: string) => `./insel/fotos/${datei}`

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
export function datumText(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return d ? `${d}. ${MONATE[m - 1]} ${y}` : `${MONATE[m - 1]} ${y}`
}

/** Lange Sätze auf Sprechblasen-Seiten verteilen (max. zwei Zeilen) */
export function splitText(text: string, max = 74): string[] {
  if (text.length <= max) return [text]
  const out: string[] = []
  let cur = ''
  for (const part of text.split(/(?<=[.!?…])\s+/)) {
    if (cur && (cur + ' ' + part).length > max) {
      out.push(cur)
      cur = part
    } else cur = cur ? cur + ' ' + part : part
  }
  if (cur) out.push(cur)
  return out.flatMap((s) => {
    if (s.length <= max) return [s]
    const words = s.split(' ')
    const lines: string[] = []
    let l = ''
    for (const w of words) {
      if (l && (l + ' ' + w).length > max) {
        lines.push(l)
        l = w
      } else l = l ? l + ' ' + w : w
    }
    if (l) lines.push(l)
    return lines
  })
}
