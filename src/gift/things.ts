import type { ToolId } from './tools3d'

/**
 * Alles, was man auf der Insel finden, fangen und benutzen kann.
 * Texte hier sind neutrale Spieltexte. Alles, was Anna sagt oder schreibt, steht in `spiel.json`.
 */

export const TOOLS: Record<ToolId, { name: string; artikel: string; text: string }> = {
  giesskanne: { name: 'Gießkanne', artikel: 'eine', text: 'Nimm sie in die Hand und gieße Blumen, die den Kopf hängen lassen.' },
  angel: { name: 'Angel', artikel: 'eine', text: 'Stell dich an den Strand oder auf den Steg und wirf sie aus. Wenn der Schwimmer untertaucht: schnell einholen!' },
  schaufel: { name: 'Schaufel', artikel: 'eine', text: 'Damit pflanzt du Samen im Garten neben dem Haus. Blumen kannst du pflanzen, wo du willst.' },
}
export const TOOL_ORDER: ToolId[] = ['giesskanne', 'angel', 'schaufel']

export interface Thing {
  name: string
  plural: string
  text: string
  /** kann man Anna schenken */
  gift?: boolean
  /** so viele Taler gibt es dafür in der Tauschkiste */
  wert?: number
}

export interface Fish {
  id: string
  name: string
  artikel: string
  /** Satz beim Fangen */
  text: string
  /** Größe in cm (von, bis) */
  size: [number, number]
  /** wie oft er vorkommt */
  weight: number
  /** Schatten-Größe im Wasser */
  shadow: number
}

export const FISH: Fish[] = [
  { id: 'rotfeder', name: 'Rotfeder', artikel: 'eine', text: 'Klein, aber mit Stil.', size: [12, 22], weight: 30, shadow: 0.7 },
  { id: 'barsch', name: 'Barsch', artikel: 'einen', text: 'Guckt etwas barsch, ist aber ganz lieb.', size: [18, 34], weight: 25, shadow: 0.9 },
  { id: 'forelle', name: 'Forelle', artikel: 'eine', text: 'Die hat es faustdick hinter den Kiemen.', size: [25, 48], weight: 20, shadow: 1.05 },
  { id: 'karpfen', name: 'Karpfen', artikel: 'einen', text: 'Was für ein Brocken!', size: [40, 72], weight: 12, shadow: 1.35 },
  { id: 'hecht', name: 'Hecht', artikel: 'einen', text: 'Du toller Hecht, du.', size: [55, 98], weight: 8, shadow: 1.6 },
  { id: 'goldfisch', name: 'Goldfisch', artikel: 'einen', text: 'Wer hat den denn hier ausgesetzt?', size: [8, 15], weight: 4, shadow: 0.55 },
  { id: 'herzfisch', name: 'Herzfisch', artikel: 'einen', text: 'Den gibt es nur vor dieser Insel.', size: [14, 14], weight: 2, shadow: 0.8 },
]
export const fishById = new Map(FISH.map((f) => [f.id, f]))

export const THINGS: Record<string, Thing> = {
  apfel: { name: 'Apfel', plural: 'Äpfel', text: 'Frisch vom Baum geschüttelt.', gift: true, wert: 1 },
  muschel: { name: 'Muschel', plural: 'Muscheln', text: 'Am Strand gefunden. Wenn du sie ans Ohr hältst, rauscht das Meer.', gift: true, wert: 2 },
  blume: { name: 'Blume', plural: 'Blumen', text: 'Selbst gepflanzt, gegossen und gepflückt.', gift: true, wert: 3 },
  schnecke: { name: 'Schneckenhaus', plural: 'Schneckenhäuser', text: 'Leer, aber hübsch gedreht.', gift: true, wert: 2 },
  seestern: { name: 'Seestern', plural: 'Seesterne', text: 'Fünf Arme und kein bisschen eilig.', gift: true, wert: 3 },
  seeglas: { name: 'Seeglas', plural: 'Seeglas', text: 'Vom Meer rund und matt geschliffen.', gift: true, wert: 3 },
  treibholz: { name: 'Treibholz', plural: 'Treibholz', text: 'Weit gereist und glatt wie Seide.', gift: true, wert: 2 },
  perle: { name: 'Perle', plural: 'Perlen', text: 'Im Sand vergraben. Was für ein Fund!', gift: true, wert: 8 },
  feder: { name: 'Feder', plural: 'Federn', text: 'Federleicht. Wer die wohl verloren hat?', gift: true, wert: 2 },
  pilz: { name: 'Pilz', plural: 'Pilze', text: 'Stand ganz allein im Gras.', gift: true, wert: 2 },
  kleeblatt: { name: 'Kleeblatt', plural: 'Kleeblätter', text: 'Vier Blätter. Das bringt Glück.', gift: true, wert: 5 },
  zapfen: { name: 'Tannenzapfen', plural: 'Tannenzapfen', text: 'Riecht nach Wald.', gift: true, wert: 1 },
  teil: { name: 'Teil', plural: 'Teile', text: 'Für Papas Werkstatt. Damit bauen wir was.' },
  samen: { name: 'Samentütchen', plural: 'Samentütchen', text: 'Im Garten neben dem Haus einpflanzen. Oder gleich hier: Blumen wachsen überall auf der Wiese.' },
  bagel: { name: 'Bagel', plural: 'Bagels', text: 'Selbst belegt in unserer Küche.', gift: true },
  stiefel: { name: 'Alter Stiefel', plural: 'Alte Stiefel', text: 'Geangelt. Immerhin kein Loch im Wasser.', gift: true, wert: 1 },
  gemuese: { name: 'Gemüse', plural: 'Gemüse', text: 'Aus dem eigenen Beet. Schmeckt doppelt so gut.', gift: true, wert: 4 },
  ei: { name: 'Ei', plural: 'Eier', text: 'Von unseren eigenen Hühnern. Noch warm.', gift: true, wert: 5 },
  kakao: { name: 'Kakao', plural: 'Kakao', text: 'Selbst gemacht in der Kakao-Ecke. Am besten gleich verschenken.', gift: true },
  // Fische: je seltener, desto mehr Taler
  ...Object.fromEntries(FISH.map((f) => ['fisch:' + f.id, { name: f.name, plural: f.name, text: f.text, gift: true, wert: f.weight >= 20 ? 3 : f.weight >= 8 ? 5 : f.weight >= 4 ? 8 : 15 }])),
}

/** Bild-Kennung für ein Ding (siehe ui/Icons.tsx) */
export const iconOf = (id: string) => (id.startsWith('fisch:') ? id : id)

export const thingName = (id: string, n = 1) => {
  const t = THINGS[id]
  return t ? (n === 1 ? t.name : t.plural) : id
}

// ---------------------------------------------------------------- Stempel

export interface StampCheck {
  counts: Record<string, number>
  beds: number
  bedsMax: number
  kinds: number
  notes: number
  notesMax: number
  herzfisch: boolean
}

export interface Stamp {
  id: string
  name: string
  text: string
  icon: string
  ok: (s: StampCheck) => boolean
}

const c = (s: StampCheck, k: string) => s.counts[k] ?? 0

/** Kleine Ziele nebenbei. Jeder Sticker bringt einen Stern. */
export const STAMPS: Stamp[] = [
  { id: 'giess1', name: 'Erster Schluck', text: 'Ein Beet gegossen', icon: 'giesskanne', ok: (s) => s.beds >= 1 },
  { id: 'giess6', name: 'Grüner Daumen', text: 'Sechs Beete gegossen', icon: 'giesskanne', ok: (s) => s.beds >= 6 },
  { id: 'giessAlle', name: 'Alles blüht', text: 'Alle Beete der Insel gegossen', icon: 'blume', ok: (s) => s.beds >= s.bedsMax },
  { id: 'baum1', name: 'Rüttler', text: 'Einen Baum geschüttelt', icon: 'baum', ok: (s) => c(s, 'schuetteln') >= 1 },
  { id: 'baum15', name: 'Baumflüsterer', text: '15 Bäume geschüttelt', icon: 'baum', ok: (s) => c(s, 'schuetteln') >= 15 },
  { id: 'apfel6', name: 'Apfelernte', text: 'Sechs Äpfel gesammelt', icon: 'apfel', ok: (s) => c(s, 'apfel') >= 6 },
  { id: 'zettel', name: 'Zettelwirtschaft', text: 'Alle Zettel in den Bäumen gefunden', icon: 'zettel', ok: (s) => s.notes >= s.notesMax },
  { id: 'fisch1', name: 'Petri Heil', text: 'Den ersten Fisch gefangen', icon: 'angel', ok: (s) => c(s, 'fisch') >= 1 },
  { id: 'fisch4', name: 'Fischkenner', text: 'Vier verschiedene Fische gefangen', icon: 'fisch:forelle', ok: (s) => s.kinds >= 4 },
  { id: 'herzfisch', name: 'Großer Fang', text: 'Den Herzfisch gefangen', icon: 'fisch:herzfisch', ok: (s) => s.herzfisch },
  { id: 'flasche', name: 'Flaschenpost', text: 'Eine Flaschenpost herausgefischt', icon: 'flasche', ok: (s) => c(s, 'flasche') >= 1 },
  { id: 'muschel5', name: 'Strandläufer', text: 'Fünf Dinge am Strand aufgehoben', icon: 'muschel', ok: (s) => c(s, 'muschel') >= 5 },
  { id: 'fund12', name: 'Sammler', text: 'Zwölf Fundstücke aufgehoben', icon: 'seestern', ok: (s) => c(s, 'fund') >= 12 },
  { id: 'perle', name: 'Schatzsucher', text: 'Eine Perle aus dem Sand gegraben', icon: 'perle', ok: (s) => c(s, 'perle') >= 1 },
  { id: 'schwimm1', name: 'Seepferdchen', text: 'Zum ersten Mal geschwommen', icon: 'welle', ok: (s) => c(s, 'schwimmen') >= 1 },
  { id: 'schwimm300', name: 'Freischwimmer', text: '300 Meter geschwommen', icon: 'welle', ok: (s) => c(s, 'meter') >= 300 },
  { id: 'pflanz1', name: 'Gärtner', text: 'Etwas im Garten gepflanzt', icon: 'samen', ok: (s) => c(s, 'pflanzen') >= 1 },
  { id: 'strauss', name: 'Blumenstrauß', text: 'Drei eigene Blumen gepflückt', icon: 'blume', ok: (s) => c(s, 'pfluecken') >= 3 },
  { id: 'schenk1', name: 'Großzügig', text: '{anna} etwas geschenkt', icon: 'geschenk', ok: (s) => c(s, 'schenken') >= 1 },
  { id: 'leute4', name: 'Gute Gesellschaft', text: 'Mit vier Freunden auf der Insel geredet', icon: 'geschenk', ok: (s) => c(s, 'leute') >= 4 },
  { id: 'wunsch1', name: 'Gern geschehen', text: 'Einem Freund einen Wunsch erfüllt', icon: 'freunde', ok: (s) => c(s, 'wunsch') >= 1 },
  { id: 'wunsch4', name: 'Auf dich ist Verlass', text: 'Vier Wünsche von Freunden erfüllt', icon: 'freunde', ok: (s) => c(s, 'wunsch') >= 4 },
  { id: 'schenk5', name: 'Aufmerksam', text: '{anna} fünfmal etwas geschenkt', icon: 'geschenk', ok: (s) => c(s, 'schenken') >= 5 },
  { id: 'kuss1', name: 'High five', text: '{anna} ein High five gegeben', icon: 'kuss', ok: (s) => c(s, 'kuss') >= 1 },
  { id: 'hand100', name: 'Sprinter', text: '100 Meter Wettrennen mit {anna}', icon: 'hand', ok: (s) => c(s, 'handmeter') >= 100 },
  { id: 'kopfstand', name: 'Kopfüber', text: 'Einen Kopfstand für {anna} gemacht', icon: 'kopfstand', ok: (s) => c(s, 'kopfstand') >= 1 },
  { id: 'duotanz', name: 'Tanzbär', text: 'Mit {anna} getanzt, einfach so', icon: 'note', ok: (s) => c(s, 'duotanz') >= 1 },
  { id: 'selfie', name: 'Bitte lächeln', text: 'Ein Selfie zu zweit gemacht', icon: 'kamera', ok: (s) => c(s, 'selfie') >= 1 },
  { id: 'aussicht', name: 'Gipfelglück', text: 'Oben auf dem Berg die Aussicht genossen', icon: 'berg', ok: (s) => c(s, 'aussicht') >= 1 },
  { id: 'taler30', name: 'Sparfuchs', text: '30 Münzen für die Werkstatt verdient', icon: 'taler', ok: (s) => c(s, 'taler') >= 30 },
  { id: 'plan1', name: 'Handwerker', text: 'Etwas in der Werkstatt gebaut', icon: 'taler', ok: (s) => c(s, 'plan') >= 1 },
  { id: 'unkraut8', name: 'Unkraut-Schreck', text: 'Achtmal Unkraut gerupft', icon: 'unkraut', ok: (s) => c(s, 'unkraut') >= 8 },
  { id: 'ernte3', name: 'Eigene Ernte', text: 'Dreimal Gemüse geerntet', icon: 'gemuese', ok: (s) => c(s, 'ernte') >= 3 },
  { id: 'tw1', name: 'Gedankenleser', text: '{anna} einen Tageswunsch erfüllt', icon: 'herz', ok: (s) => c(s, 'tageswunsch') >= 1 },
  { id: 'tw5', name: 'Wunscherfüller', text: 'Fünf Tageswünsche erfüllt', icon: 'herz', ok: (s) => c(s, 'tageswunsch') >= 5 },
  { id: 'mit3', name: 'Immer dabei', text: 'Dreimal bei {anna} mitgemacht', icon: 'note', ok: (s) => c(s, 'mitmachen') >= 3 },
  { id: 'brief1', name: 'Post ist da', text: 'Eine Postkarte aus dem Briefkasten geholt', icon: 'brief', ok: (s) => c(s, 'liebesbrief') >= 1 },
  { id: 'truhe1', name: 'Glückspilz', text: 'Eine Truhe mit einem Gutschein gefunden', icon: 'gutschein', ok: (s) => c(s, 'truhe') >= 1 },
  { id: 'katze3', name: 'Katzenfreund', text: 'Die Katze vor dem Haus dreimal gestreichelt', icon: 'herz', ok: (s) => c(s, 'katze') >= 3 },
  { id: 'stern1', name: 'Sternschnuppe', text: 'Dir bei einer Sternschnuppe etwas gewünscht', icon: 'stern', ok: (s) => c(s, 'sternschnuppe') >= 1 },
  { id: 'muell10', name: 'Saubermann', text: 'Zehnmal Müll aufgehoben', icon: 'muell', ok: (s) => c(s, 'muell') >= 10 },
  { id: 'muell50', name: 'Umwelt-Held', text: 'Fünfzigmal Müll aufgehoben', icon: 'muell', ok: (s) => c(s, 'muell') >= 50 },
  { id: 'bank3', name: 'Pausenprofi', text: 'Dreimal auf einer Bank gesessen', icon: 'bank', ok: (s) => c(s, 'bank') >= 3 },
  { id: 'essen3', name: 'Apfelesser', text: 'Drei Äpfel gegessen', icon: 'apfel', ok: (s) => c(s, 'essen') >= 3 },
  { id: 'fahrt500', name: 'Biker', text: '500 Meter Motorrad gefahren', icon: 'motorrad', ok: (s) => c(s, 'fahrmeter') >= 500 },
  { id: 'fahrt5000', name: 'Rennfahrer', text: '5 Kilometer Motorrad gefahren', icon: 'motorrad', ok: (s) => c(s, 'fahrmeter') >= 5000 },
  { id: 'spiel10', name: 'Spielernatur', text: 'Zehn Spiele gespielt', icon: 'medaille:silber', ok: (s) => c(s, 'spiel') >= 10 },
  { id: 'gold1', name: 'Goldjunge', text: 'Die erste Goldmedaille geholt', icon: 'medaille:gold', ok: (s) => c(s, 'gold') >= 1 },
  { id: 'gold8', name: 'Alles Gold', text: 'In jedem Spiel Gold geholt', icon: 'medaille:gold', ok: (s) => ['torwurf', 'slalom', 'sup', 'tacho', 'grillen', 'kanu', 'fahrschule', 'cockpit'].every((k) => (s.counts['med:' + k] ?? 0) >= 3) },
  { id: 'champion', name: 'Insel-Champion', text: 'Alle acht Stationen geschafft', icon: 'medaille:gold', ok: (s) => c(s, 'champion') >= 1 },
  { id: 'kapitaen', name: 'Kapitän', text: 'Mit dem Boot rausgefahren', icon: 'boot', ok: (s) => c(s, 'boot') >= 1 },
  { id: 'seebaer', name: 'Seebär', text: '500 Meter Boot gefahren', icon: 'boot', ok: (s) => c(s, 'bootmeter') >= 500 },
  { id: 'bastler', name: 'Bastler', text: 'Mit Papa etwas gebaut', icon: 'teil', ok: (s) => c(s, 'gebaut') >= 1 },
  { id: 'meister', name: 'Baumeister', text: 'Alle drei Projekte gebaut', icon: 'teil', ok: (s) => c(s, 'gebaut') >= 3 },
  { id: 'schatz', name: 'Schatzfinder', text: 'Die Truhe am Leuchtturm geöffnet', icon: 'schatz', ok: (s) => c(s, 'schatz') >= 1 },
]
