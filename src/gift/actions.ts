import { chime, pop, shutter, sparkle } from '../audio/sound'
import { HOME } from './config'
import type { Act } from './Figure'
import { canFish, cast, line, pull } from './fishing'
import { groveKey } from './Garden'
import { WEED_SPOTS, pullWeed, waterWild } from './garden'
import { addItem, bump, checkStamps, equip, findsLeft, giveTool, isVeg, pendingToolGift, pickUp, plotStage, showCard, startAct, toast, today } from './inventory'
import { runtime } from './runtime'
import { FAMILY } from './Residents'
import { BOATS, BUOYS, type BoatId, VEHICLES, type VehicleId, benchFront, benches, boardBoat, boatHome, dismount, hasVehicle, honk, leaveBoat, mount, nextLine, parkedAt, partsLeft, pickPart, pickTrash, shoreNear, sitOnBench, trashLeft } from './extras'
import { awaken, fanfare, jingleFound, paper, pour, rustle, thanks, thud, squeak } from './sounds'
import { MEDALS, chapterById, chapters, datumText, isAronGame, memKey, memoriesOf, personById, spiel, splitText, type AronGameKind, type Chapter, type GameKind, type Line, type Medal, type Photo } from './story'
import { DUO, busy, currentChapter, duoAt, foundIn, levelInfo, searchChapter, useGift, type Choice, type DuoId, type Page } from './store'
import { THINGS, thingName } from './things'
import { BOARD, CRATE, PLAN_SPOTS, earn, eggReady, hasPlan, planById, usePlan } from './plans'
import { CAT, petCat } from './animals'
import { CHEST_SPOTS, MAILBOX, openGiftChest, openMailbox } from './post'
import { currentWish, wishHit, wishTold } from './wishes'
import { SPOTS, isleSpot, walkerAt, type PlaceId } from './vorfreude'
import { HOME_ROOM_OF, isHomeRoom, BRIDGE, DOOR, DOOR_STAND, ISLETS, OAK, STONE_RING, GARDEN, HOME_EXIT, HOME_SPAWN, TREASURE, beds, blocked, dist, holeSpots, memorySpots, fromSite, pieces, plantSpots, plots, resolvePosition, roomOfMemory, roomSpot, siteById, sites, spotByKey, trees, worldState, type Bed, type MemorySpot, type PlantSpot, type Site, type Tree, type Vec, PLAZA_SPOT } from './world'

/**
 * Alles, was im Spiel „passiert“: ansprechen, anschauen, Haus betreten,
 * Kapitel freischalten. Die Oberfläche ruft nur diese Funktionen auf.
 */

// ---------------------------------------------------------------- Dinge zum Antippen

export interface Interactable {
  id: string
  label: string
  x: number
  z: number
  /** Höhe und Breite fürs Antippen auf dem Bildschirm */
  h: number
  r: number
  /** hier stellt sich die Figur hin */
  stand: Vec
  /** lässt sich nicht antippen, nur über den Knopf auslösen (z. B. Bäume) */
  noPick?: boolean
}

/** Plätze für Bilderrahmen an der Rückwand (drei Reihen, von oben nach unten) */
export const FRAME_SLOTS = 9
export function frameSlot(i: number) {
  const col = i % 3
  const row = Math.floor(i / 3) % 3
  return { x: HOME.x - 2 + col * 2, y: 4.35 - row * 1.15, z: HOME.z - HOME.halfD + 0.12 }
}

/** Dinge in der Wohnung zum Anfassen (Raumkoordinaten); die Sätze dazu stehen in spiel.json */
const HOME_THINGS: Record<string, { room: string; x: number; z: number; h: number; r: number; stand: [number, number] }> = {
  couch: { room: 'home', x: -1.7, z: -2.45, h: 1.0, r: 0.8, stand: [-2.3, -1.65] },
  balkon: { room: 'home', x: -5.1, z: -1.5, h: 1.0, r: 0.8, stand: [-5.1, -0.5] },
  ente: { room: 'home', x: 12.4, z: -2.8, h: 0.9, r: 0.9, stand: [12.3, -1.8] },
  klamotten: { room: 'og1', x: 2.95, z: -1.4, h: 1.9, r: 1.0, stand: [2.0, -1.4] },
  bett: { room: 'og2', x: -1.3, z: -1.6, h: 0.9, r: 1.1, stand: [-1.3, 0.3] },
  lego: { room: 'og2', x: 1.9, z: -2.8, h: 1.0, r: 0.9, stand: [1.9, -1.4] },
  pokale: { room: 'og2', x: 3.1, z: -1.4, h: 1.6, r: 0.7, stand: [2.2, -0.9] },
  ball: { room: 'og2', x: -2.6, z: 1.9, h: 0.5, r: 0.5, stand: [-1.9, 1.9] },
  lampe: { room: 'og2', x: -2.6, z: -3.0, h: 1.0, r: 0.5, stand: [-2.0, -2.2] },
  trecker: { room: 'og2', x: 0.9, z: 1.9, h: 0.6, r: 0.6, stand: [0.9, 0.9] },
  spaghetti: { room: 'home', x: -0.65, z: 1.3, h: 1.1, r: 0.5, stand: [-0.65, 2.2] },
}
/** Sitzplätze im Haus: Sofa, Bett, Stühle. `y` ist die Höhe der Sitzfläche (Bänke draußen: 0.5) */
const SEATS: Record<string, { room: string; x: number; z: number; yaw: number; y: number }> = {
  sofa: { room: 'home', x: -0.4, z: -2.15, yaw: 0, y: 0.6 },
  liege: { room: 'home', x: -0.15, z: -1.2, yaw: -Math.PI / 2, y: 0.6 },
  stuhl1: { room: 'home', x: -1.5, z: 0.12, yaw: 0, y: 0.59 },
  stuhl2: { room: 'home', x: -0.25, z: 0.9, yaw: -Math.PI / 2, y: 0.59 },
  balkon1: { room: 'home', x: -6.0, z: -1.75, yaw: 0.5, y: 0.59 },
  balkon2: { room: 'home', x: -4.2, z: -1.75, yaw: -0.5, y: 0.59 },
  elternbett: { room: 'og1', x: -0.75, z: -0.8, yaw: 0, y: 0.74 },
  sessel: { room: 'og1', x: -2.3, z: 1.0, yaw: Math.PI / 2 + 0.3, y: 0.59 },
  aronbett: { room: 'og2', x: -1.3, z: -0.45, yaw: 0, y: 0.74 },
  schreibtischstuhl: { room: 'og2', x: 1.9, z: -1.9, yaw: 0, y: 0.59 },
}
/** Treppen: wo man steht, wohin es geht, und wo man oben bzw. unten ankommt (Raumkoordinaten) */
const STAIRS: { room: string; to: string; x: number; z: number; stand: [number, number]; label: string; arrive: [number, number] }[] = [
  { room: 'home', to: 'og1', x: 5.55, z: -0.5, stand: [5.55, 1.7], label: 'Nach oben', arrive: [-2.3, 1.6] },
  { room: 'og1', to: 'home', x: -2.3, z: 2.4, stand: [-2.3, 1.1], label: 'Nach unten', arrive: [5.55, 1.9] },
  { room: 'og1', to: 'og2', x: 2.3, z: 1.6, stand: [2.3, 3.0], label: 'Nach oben', arrive: [2.3, 0.3] },
  { room: 'og2', to: 'og1', x: 2.3, z: 1.6, stand: [2.3, 0.3], label: 'Nach unten', arrive: [2.3, 3.0] },
]

export function interactables(): Interactable[] {
  const s = useGift.getState()
  if (s.scene === 'home') {
    const list: Interactable[] = s.room === 'og1' || s.room === 'og2' ? [] : [{ id: 'exit', label: 'Rausgehen', x: HOME_EXIT.x, z: HOME_EXIT.z, h: 0.4, r: 0.9, stand: HOME_EXIT }]
    // Treppen zwischen den Stockwerken, die Familie und Papas Werkbank
    for (const st of STAIRS) if (st.room === s.room) list.push({ id: 'treppe:' + st.to, label: st.label, x: HOME.x + st.x, z: HOME.z + st.z, h: 1.2, r: 0.9, stand: { x: HOME.x + st.stand[0], z: HOME.z + st.stand[1] } })
    for (const [id, n] of Object.entries(runtime.npcs)) {
      if (n.shown && n.room === s.room) list.push({ id: 'npc:' + id, label: (s.counts['rede:' + id] ?? 0) === 0 ? 'Hallo sagen' : 'Reden', x: n.x, z: n.z, h: 2.1, r: 0.55, stand: towards(n, runtime.player, 1.55) })
    }
    if (s.room === 'home') list.push({ id: 'basteln', label: spiel.bastel.tun, x: HOME.x + 8.3, z: HOME.z - 1.7, h: 1.3, r: 0.8, stand: { x: HOME.x + 9.3, z: HOME.z - 0.6 } })
    // ein Platz pro Spalte: von dort blättert man durch die ganze Bilderwand (auch über Möbel hinweg)
    roomFrames(s.room, s.done, s.hearts).forEach((fr, i) => {
      if (i >= 3) return
      const f = frameSlot(i)
      list.push({ id: 'foto:' + fr.id, label: 'Fotos anschauen', x: f.x, z: f.z, h: f.y + 0.5, r: 1.35, stand: { x: f.x, z: f.z + 2.4 } })
    })
    // noch nicht gefundene Erinnerungen: sie haben Vorrang vor Hinsetzen und Kleinkram am selben Möbel
    const fresh: Vec[] = []
    for (const m of memorySpots) {
      if (!m.inside || roomOfMemory(m) !== s.room || (!m.home && !s.done.includes(m.site.id))) continue
      const at = roomSpot(m)
      const found = s.hearts.includes(m.key)
      if (!found) fresh.push(at)
      list.push({ id: m.key, label: memoryLabel(m, s.hearts, s.stage === 'suche' && searchChapter(s)?.id === m.site.id ? 'Erinnerung' : 'Was ist das?'), x: at.x, z: at.z, h: 1.3, r: found ? 0.75 : 1.3, stand: towards(at, runtime.player, 1.45) })
    }
    const nearFresh = (x: number, z: number) => fresh.some((f) => Math.hypot(f.x - x, f.z - z) < 1.7)
    if (s.room === 'home') {
      // Brett „Pläne für uns“ mit der Reisekasse daneben
      const b = { x: HOME.x + BOARD.x, z: HOME.z + BOARD.z }
      list.push({ id: 'plaene', label: spiel.kasse.tafel, x: b.x, z: b.z, h: 1.8, r: 0.7, stand: { x: HOME.x + BOARD.stand.x, z: HOME.z + BOARD.stand.z } })
      for (const id of s.plans) {
        const sp = PLAN_SPOTS[id]
        if (sp?.home) list.push({ id: 'plan:' + id, label: planById.get(id)!.tun, x: sp.x, z: sp.z, h: sp.h, r: sp.r, stand: sp.stand })
      }
    }
    // Hinsetzen: Sofa, Bett, Stühle
    for (const [id, t] of Object.entries(SEATS)) {
      if (t.room !== s.room) continue
      const at = { x: HOME.x + t.x, z: HOME.z + t.z }
      if (nearFresh(at.x, at.z)) continue
      list.push({ id: 'sitz:' + id, label: spiel.baenke.tun, x: at.x, z: at.z, h: 0.9, r: 0.7, stand: { x: at.x + Math.sin(t.yaw) * 1.1, z: at.z + Math.cos(t.yaw) * 1.1 } })
    }
    // Kleinigkeiten in den Zimmern (je Stockwerk)
    for (const d of spiel.wohnung.dinge) {
      const t = HOME_THINGS[d.id]
      if (t && t.room === s.room && !nearFresh(HOME.x + t.x, HOME.z + t.z)) list.push({ id: 'ding:' + d.id, label: d.tun, x: HOME.x + t.x, z: HOME.z + t.z, h: t.h, r: t.r, stand: { x: HOME.x + t.stand[0], z: HOME.z + t.stand[1] } })
    }
    return list
  }
  const a = runtime.anna
  const p = runtime.player
  // im Wasser gibt es nichts zu tun außer schwimmen
  if (runtime.swimming) return []
  // im Boot: aussteigen am Ufer, zurück zum Steg, spielen an den Bojen
  if (runtime.afloat) {
    const list: Interactable[] = []
    if (shoreNear()) list.push({ id: 'aussteigen', label: spiel.boote.aussteigen, x: p.x, z: p.z, h: 1.2, r: 0.2, stand: { x: p.x, z: p.z } })
    for (const b of BUOYS) if (Math.abs(b.x - p.x) < 7 && Math.abs(b.z - p.z) < 7) list.push({ id: 'boje:' + b.kind, label: spiel.spiele[b.kind].tun, x: b.x, z: b.z, h: 1.2, r: 1.6, stand: { x: p.x, z: p.z } })
    list.push({ id: 'steg', label: spiel.boote.steg, x: p.x, z: p.z, h: 1.0, r: 0.2, stand: { x: p.x, z: p.z } })
    return list
  }
  const list: Interactable[] = [
    { id: 'anna', label: annaLabel(s), x: a.x, z: a.z, h: 2.1, r: 0.55, stand: towards(a, p, 1.55) },
    { id: 'door', label: 'Reingehen', x: DOOR.x, z: DOOR.z, h: 2.4, r: 0.7, stand: DOOR_STAND },
  ]
  // auf dem Motorrad: absteigen, hupen, Türen, Anna – sonst nichts
  if (runtime.riding) {
    list.push({ id: 'absteigen', label: spiel.motorrad.absteigen, x: p.x, z: p.z, h: 1.2, r: 0.2, stand: { x: p.x, z: p.z } })
    if (hasPlan('hupe') && runtime.vehicle === 'motorrad') list.push({ id: 'hupen', label: spiel.motorrad.hupen, x: p.x, z: p.z, h: 1.0, r: 0.2, stand: { x: p.x, z: p.z } })
    for (const site of sites) if (s.done.includes(site.id)) list.push({ id: 'tuer:' + site.id, label: 'Reingehen', x: site.door.x, z: site.door.z, h: 2.4, r: 0.7, stand: site.stand })
    return list
  }
  for (const v of VEHICLES) {
    if (!hasVehicle(v, s)) continue
    const b = parkedAt(v)
    if (Math.abs(b.x - p.x) < 8 && Math.abs(b.z - p.z) < 8) list.push({ id: v === 'motorrad' ? 'motorrad' : 'fahrzeug:' + v, label: spiel.motorrad.aufsteigen, x: b.x, z: b.z, h: 1.1, r: 0.8, stand: towards(b, p, 1.3) })
  }
  for (const id of BOATS) {
    const b = runtime.boats[id]
    if (Math.abs(b.x - p.x) < 9 && Math.abs(b.z - p.z) < 9) list.push({ id: 'boot:' + id, label: spiel.boote.einsteigen, x: b.x, z: b.z, h: 1.0, r: 1.7, stand: towards(b, p, 2.2) })
  }
  for (const t of trashLeft()) if (Math.abs(t.x - p.x) < 6 && Math.abs(t.z - p.z) < 6) list.push({ id: 'muell:' + t.id, label: spiel.muell.tun, x: t.x, z: t.z, h: 0.4, r: 0.35, stand: towards(t, p, 0.85) })
  for (const t of partsLeft()) if (Math.abs(t.x - p.x) < 6 && Math.abs(t.z - p.z) < 6) list.push({ id: 'teil:' + t.id, label: spiel.bastel.teil.tun, x: t.x, z: t.z, h: 0.4, r: 0.35, stand: towards(t, p, 0.85) })
  for (const b of benches) {
    if (Math.abs(b.x - p.x) > 8 || Math.abs(b.z - p.z) > 8) continue
    const f = benchFront(b, 0.9)
    list.push({ id: 'bank:' + b.id, label: spiel.baenke.tun, x: b.x, z: b.z, h: 0.9, r: 0.9, stand: f })
  }
  for (const site of sites) {
    if (s.done.includes(site.id)) list.push({ id: 'tuer:' + site.id, label: 'Reingehen', x: site.door.x, z: site.door.z, h: 2.4, r: 0.7, stand: site.stand })
    else list.push({ id: site.id, label: 'Was ist hier?', x: site.x, z: site.z, h: 1.6, r: 0.8, stand: site.stand })
  }
  for (const m of memorySpots) {
    if (m.inside || !s.done.includes(m.site.id)) continue
    list.push({ id: m.key, label: memoryLabel(m, s.hearts, 'Erinnerung'), x: m.x, z: m.z, h: 1.7, r: 0.5, stand: towards(m, p, 1.5) })
  }
  // Kleinigkeiten an den Kulissen der Viertel (sobald das Viertel aufgebaut ist): ohne Zeitbindung, immer wieder
  for (const site of sites) {
    if (!s.done.includes(site.id) || Math.abs(site.x - p.x) > 26 || Math.abs(site.z - p.z) > 26) continue
    for (const d of spiel.viertel[site.chapter.haus] ?? []) {
      const pc = pieces.find((x) => x.site === site && x.kind === d.an)
      if (!pc || Math.abs(pc.x - p.x) > 8 || Math.abs(pc.z - p.z) > 8) continue
      list.push({ id: 'vd:' + site.id + ':' + d.an, label: d.tun, x: pc.x, z: pc.z, h: Math.max(0.8, pc.h), r: Math.max(0.6, pc.r), stand: towards(pc, p, Math.max(0.6, pc.r) + 0.9) })
    }
  }
  // die anderen Leute auf der Insel
  for (const [id, n] of Object.entries(runtime.npcs)) {
    if (n.shown && !n.room) list.push({ id: 'npc:' + id, label: (s.counts['rede:' + id] ?? 0) === 0 ? 'Hallo sagen' : 'Reden', x: n.x, z: n.z, h: 2.1, r: 0.55, stand: towards(n, p, 1.55) })
  }
  // botanischer Garten: Pflanzen anschauen, Bäume pflanzen und gießen
  for (const pl of plantSpots) {
    if (!s.done.includes(pl.site.id) || Math.abs(pl.x - p.x) > 9 || Math.abs(pl.z - p.z) > 9) continue
    // am Teich: erst die Seerosen anschauen, danach kann er die Kois füttern
    const feed = pl.id === 'seerose' && s.notes.includes('p:seerose')
    list.push({ id: (feed ? 'koi:' : 'pflanze:') + pl.id, label: feed ? 'Kois füttern' : 'Was wächst hier?', x: pl.x, z: pl.z, h: 1.4, r: 0.8, stand: towards(pl, p, pl.id === 'seerose' ? 3.3 : 1.7) })
  }
  // Tauschkiste vor dem Haus und was durch erfüllte Pläne draußen steht
  if (Math.abs(CRATE.x - p.x) < 9 && Math.abs(CRATE.z - p.z) < 9) list.push({ id: 'tausch', label: spiel.kasse.kiste.name, x: CRATE.x, z: CRATE.z, h: 0.9, r: 0.6, stand: towards(CRATE, p, 1.35) })
  for (const id of s.plans) {
    const sp = PLAN_SPOTS[id]
    if (!sp || sp.home || Math.abs(sp.x - p.x) > 10 || Math.abs(sp.z - p.z) > 10) continue
    const label = id === 'huehner' && !eggReady(s) ? 'Hühner besuchen' : planById.get(id)!.tun
    list.push({ id: 'plan:' + id, label, x: sp.x, z: sp.z, h: sp.h, r: sp.r, stand: sp.stand })
  }
  // Aufgaben der Freunde: die Ziele, die noch offen sind
  for (const per of spiel.personen) {
    if (!per.aufgabe || (s.counts['auf:' + per.id] ?? 0) !== 1) continue
    TASK_SPOTS[per.id]?.forEach((at, i) => {
      if (s.counts[`auf:${per.id}:${i}`] || Math.abs(at.x - p.x) > 8 || Math.abs(at.z - p.z) > 8) return
      list.push({ id: `ziel:${per.id}:${i}`, label: per.aufgabe!.ziele[i].tun, x: at.x, z: at.z, h: 1.6, r: at.r, stand: towards(at, p, at.r + 0.9) })
    })
  }
  // Vorfreude-Orte: Schild lesen, Dinge ansehen, den Leuten winken
  for (const ort of spiel.vorfreude.orte) {
    const id = ort.id as PlaceId
    const c = ISLETS[id]
    if (!c || Math.abs(c.x - p.x) > 14 || Math.abs(c.z - p.z) > 14) continue
    for (const d of [{ id: 'schild', tun: ort.schild }, ...(ort.dinge ?? [])]) {
      const sp = SPOTS[id][d.id]
      if (!sp) continue
      const at = isleSpot(id, sp.at[0], sp.at[1])
      list.push({ id: `vor:${id}:${d.id}`, label: d.tun, x: at.x, z: at.z, h: Math.min(sp.h, 2), r: Math.max(0.5, sp.r), stand: towards(at, p, sp.r + 1.0) })
    }
    for (const l of ort.leute ?? []) {
      const w = walkerAt[l.id]
      if (w?.shown) list.push({ id: 'wink:' + l.id, label: l.tun || spiel.vorfreude.winken, x: w.x, z: w.z, h: 2.1, r: 0.55, stand: towards(w, p, 1.8) })
    }
  }
  // Straßenmusik am Marktplatz
  if (BUSK && s.done.includes(BUSK.site.id) && Math.abs(BUSK.x - p.x) < 8 && Math.abs(BUSK.z - p.z) < 8) list.push({ id: 'musik', label: spiel.strassenmusik.tun, x: BUSK.x, z: BUSK.z, h: 0.8, r: 0.6, stand: towards(BUSK, p, 1.5) })
  // Briefkasten am Haus und die Truhe, die ab und zu irgendwo steht
  if (s.stage !== 'intro' && Math.abs(MAILBOX.x - p.x) < 7 && Math.abs(MAILBOX.z - p.z) < 7) list.push({ id: 'post', label: s.mail.wait >= 0 ? spiel.liebespost.holen : 'Briefkasten', x: MAILBOX.x, z: MAILBOX.z, h: 1.3, r: 0.4, stand: towards(MAILBOX, p, 1.05) })
  const gc = CHEST_SPOTS[s.chest.spot]
  if (gc && Math.abs(gc.x - p.x) < 9 && Math.abs(gc.z - p.z) < 9) list.push({ id: 'gtruhe', label: spiel.truhen.oeffnen, x: gc.x, z: gc.z, h: 0.9, r: 0.6, stand: towards(gc, p, 1.35) })
  if (Math.abs(CAT.x - p.x) < 6 && Math.abs(CAT.z - p.z) < 6) list.push({ id: 'katze', label: spiel.tiere.streicheln, x: CAT.x, z: CAT.z, h: 0.6, r: 0.3, stand: towards(CAT, p, 0.95) })
  // kleine Extras: Schatztruhe am Leuchtturm, das X im Sand
  if (Math.abs(TREASURE.chest.x - p.x) < 9 && Math.abs(TREASURE.chest.z - p.z) < 9) list.push({ id: 'truhe', label: s.notes.includes('schatz') ? 'Truhe ansehen' : 'Truhe öffnen', x: TREASURE.chest.x, z: TREASURE.chest.z, h: 0.9, r: 0.6, stand: towards(TREASURE.chest, p, 1.35) })
  if (!s.notes.includes('schluessel') && Math.abs(TREASURE.mark.x - p.x) < 7 && Math.abs(TREASURE.mark.z - p.z) < 7) list.push({ id: 'kreuz', label: 'Beim X graben', x: TREASURE.mark.x, z: TREASURE.mark.z, h: 0.4, r: 0.6, stand: towards(TREASURE.mark, p, 0.95) })
  for (const h of holeSpots) {
    if (!s.done.includes(h.site.id)) continue
    const stage = plotStage(s.plots[groveKey(h.id)], Date.now(), true)
    if (stage < 2) list.push({ id: 'loch:' + h.id, label: stage === 0 ? 'Baum pflanzen' : 'Gießen', x: h.x, z: h.z, h: 0.8, r: 0.6, stand: towards(h, p, 1.25) })
  }
  // Fundstücke nur in der Nähe
  for (const f of findsLeft()) {
    if (Math.abs(f.x - p.x) < 5 && Math.abs(f.z - p.z) < 5) list.push({ id: 'fund:' + f.id, label: f.buried ? 'Im Sand graben' : 'Aufheben', x: f.x, z: f.z, h: 0.5, r: 0.35, stand: towards(f, p, 0.85) })
  }
  // Angeln geht vor allem anderen, solange die Schnur im Wasser ist
  if (line.phase !== 'aus') return [{ id: 'angeln', label: s.fishing === 'biss' ? 'Jetzt einholen!' : 'Einholen', x: p.x, z: p.z, h: 0, r: 9, stand: p, noPick: true }]
  if (s.tools.includes('giesskanne')) {
    for (const b of beds) if (!s.beds.includes(b.id)) list.push({ id: 'beet:' + b.id, label: 'Gießen', x: b.x, z: b.z, h: 0.7, r: 0.9, stand: towards(b, p, 1.5) })
  }
  const now = Date.now()
  for (const pl of plots) {
    const stage = plotStage(s.plots[pl.id], now)
    let label = ''
    if (stage === 0 && s.tools.includes('schaufel')) label = 'Pflanzen'
    else if (stage === 1 && s.tools.includes('giesskanne')) label = 'Gießen'
    else if (stage === 4) label = isVeg(s.plots[pl.id]?.art) ? 'Ernten' : 'Pflücken'
    if (label) list.push({ id: 'acker:' + pl.id, label, x: pl.x, z: pl.z, h: 0.6, r: 0.45, stand: towards(pl, p, 1.05) })
  }
  // Unkraut im Garten und frisch gepflanzte Blumen, die Wasser brauchen
  if (Math.abs(GARDEN.x - p.x) < 8 && Math.abs(GARDEN.z - p.z) < 8) {
    for (const i of s.weeds.on) {
      const w = WEED_SPOTS[i]
      list.push({ id: 'unkraut:' + i, label: spiel.garten2.unkraut, x: w.x, z: w.z, h: 0.5, r: 0.35, stand: towards(w, p, 0.95) })
    }
  }
  if (s.tools.includes('giesskanne')) {
    s.wild.forEach((w, i) => {
      if (!w.w && Math.abs(w.x - p.x) < 6 && Math.abs(w.z - p.z) < 6) list.push({ id: 'wild:' + i, label: 'Gießen', x: w.x, z: w.z, h: 0.5, r: 0.4, stand: towards(w, p, 1.05) })
    })
  }
  // Bäume nur in der Nähe (per Knopf)
  for (const t of trees) {
    if (Math.abs(t.x - p.x) < 4 && Math.abs(t.z - p.z) < 4) list.push({ id: 'baum:' + t.id, label: 'Schütteln', x: t.x, z: t.z, h: 2, r: 0.5 * t.s, stand: towards(t, p, 0.5 * t.s + 0.75), noPick: true })
  }
  if (s.tool === 'angel' && canFish()) list.push({ id: 'angeln', label: 'Auswerfen', x: p.x, z: p.z, h: 0, r: -2.2, stand: p, noPick: true })
  return list
}

/** die Fahrräder am See */

/** Was auf dem Knopf steht, wenn er bei Anna steht */
function annaLabel(s = useGift.getState()) {
  if (runtime.handInHand) return 'Rennen beenden'
  if (s.stage === 'intro') return 'Reden'
  if (s.stage === 'brief' && s.call === 'da') return `${spiel.anna.name} hat was für dich`
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch && runtime.anna.arrived && dist(runtime.anna, siteById.get(ch.id)!.wait) < 2.5) return 'Zuhören'
  // sie ist gerade mit etwas beschäftigt: er kann mitmachen
  const tut = runtime.annaDo && !runtime.annaDo.joined ? spiel.annaTut[runtime.annaDo.kind] : null
  if (tut) return tut.knopf
  return `${spiel.anna.name} ansprechen`
}

export function towards(from: Vec, to: Vec, d: number): Vec {
  const dx = to.x - from.x
  const dz = to.z - from.z
  const l = Math.hypot(dx, dz) || 1
  return { x: from.x + (dx / l) * d, z: from.z + (dz / l) * d }
}

export function interact(id: string) {
  const s = useGift.getState()
  if (busy(s)) return
  runtime.target = null
  runtime.pending = null
  if (id === 'angeln') return line.phase === 'aus' ? cast() : pull()
  if (runtime.act) return
  if (id === 'motorrad') return mount()
  if (id.startsWith('boot:')) return boardBoat(id.slice(5) as BoatId)
  if (id === 'aussteigen') return leaveBoat()
  if (id === 'steg') return boatHome()
  if (id.startsWith('boje:')) {
    const b = BUOYS.find((x) => x.kind === id.slice(5))
    if (b) return playGame(b.kind, { x: b.x, z: b.z, h: 1.0 })
    return
  }
  if (id.startsWith('fahrzeug:')) return mount(id.slice(9) as VehicleId)
  if (id.startsWith('teil:')) return pickPart(id.slice(5))
  if (id === 'absteigen') return dismount()
  if (id === 'hupen') return honk()
  if (id.startsWith('muell:')) return pickTrash(id.slice(6))
  if (id.startsWith('bank:')) return sitOnBench(id.slice(5), (text, focus) => say([{ wer: 'erzaehler', text }], focus))
  if ((id === 'door' || id.startsWith('tuer:')) && runtime.riding) dismount(true)
  if (id === 'anna') return talkToAnna()
  if (id.startsWith('npc:')) return FAMILY.includes(id.slice(4)) ? openFamily(id.slice(4) as 'mama' | 'papa') : talkToPerson(id.slice(4))
  if (id.startsWith('vd:')) return doQuarterThing(id.slice(3))
  if (id.startsWith('koi:')) return feedKois(id.slice(4))
  if (id === 'plaene') return useGift.setState({ plansOpen: true })
  if (id === 'tausch') return useGift.setState({ tradeOpen: true })
  if (id.startsWith('plan:')) {
    const sp = PLAN_SPOTS[id.slice(5)]
    return usePlan(id.slice(5), (text) => say([{ wer: 'erzaehler', text }], sp ? { x: sp.x, z: sp.z, h: sp.h } : null))
  }
  if (id.startsWith('ding:')) return touchThing(id.slice(5))
  if (id.startsWith('sitz:')) return sitAt(id.slice(5))
  if (id.startsWith('treppe:')) return goFloor(id.slice(7))
  if (id === 'basteln') return openWorkshop()
  if (id === 'musik') return busk()
  if (id.startsWith('vor:')) return lookAhead(id.split(':')[1] as PlaceId, id.split(':')[2])
  if (id.startsWith('wink:')) return waveTo(id.slice(5))
  if (id.startsWith('ziel:')) return visitTarget(id.split(':')[1], Number(id.split(':')[2]))
  if (id === 'truhe') return openChest()
  if (id === 'post') return openMailbox((text) => say([{ wer: 'erzaehler', text }], { x: MAILBOX.x, z: MAILBOX.z, h: 1.3 }))
  if (id === 'gtruhe') return openGiftChest()
  if (id === 'katze') return petCat()
  if (id === 'kreuz') return digKey()
  if (id.startsWith('pflanze:')) {
    const pl = plantSpots.find((x) => x.id === id.slice(8))
    return pl && lookAtPlant(pl)
  }
  if (id.startsWith('loch:')) {
    const h = holeSpots.find((x) => x.id === id.slice(5))
    return h && plantTree(h)
  }
  if (id.startsWith('beet:')) {
    const b = beds.find((x) => x.id === id.slice(5))
    return b && waterBed(b)
  }
  if (id.startsWith('acker:')) return workPlot(id.slice(6))
  if (id.startsWith('unkraut:')) return pullWeed(Number(id.slice(8)))
  if (id.startsWith('wild:')) return waterWild(Number(id.slice(5)))
  if (id.startsWith('baum:')) {
    const t = trees.find((x) => x.id === id.slice(5))
    return t && shakeTree(t)
  }
  if (id === 'door') return enterRoom('home')
  if (id.startsWith('tuer:')) return enterRoom(id.slice(5))
  if (id === 'exit') return leaveRoom()
  if (id.startsWith('fund:')) return pickUp(id.slice(5))
  if (id.startsWith('foto:')) {
    const all = roomFrames(s.room, s.done, s.hearts)
    const at = all.findIndex((f) => f.id === id.slice(5))
    // nur die Bilder dieses Rahmens und der beiden darunter und darüber (dieselbe Spalte)
    if (at >= 0) showPhotos(all.filter((_, i) => i % 3 === at % 3).flatMap((f) => f.fotos))
    return
  }
  const spot = spotByKey.get(id)
  if (spot) return openMemory(spot)
  const site = siteById.get(id)
  if (site) lookAtSite(site)
}

// ---------------------------------------------------------------- Sprechen

function toPages(lines: Line[]): Page[] {
  return lines.flatMap((l) => {
    const parts = splitText(l.text)
    return parts.map((text, i): Page => {
      const last = i === parts.length - 1
      const page: Page = { wer: l.wer, text, gefuehl: last ? l.gefuehl : undefined, bild: l.bild, sie: l.sie, er: l.er }
      // Aron darf antworten: die Reaktion kommt von derselben Person
      if (last && l.antworten) page.choices = l.antworten.map((a) => ({ text: a.text, reply: toPages([{ wer: l.wer, text: a.reaktion, gefuehl: a.gefuehl }]) }))
      return page
    })
  })
}
const annaSays = (text: string, gefuehl?: Line['gefuehl']) => toPages([{ wer: 'anna', text, gefuehl }])

export function say(pages: Page[], focus: { x: number; z: number; h: number } | null, onEnd?: () => void) {
  if (!pages.length) return onEnd?.()
  runtime.focus = focus
  runtime.target = null
  useGift.setState({ dialog: { pages, index: 0, onEnd } })
}

const annaFocus = () => ({ x: runtime.anna.x, z: runtime.anna.z, h: 2 })

/** der Reihe nach durch eine Liste von Sätzen: jedes Mal der nächste */
export function nextOf<T = string>(key: string, list: T[]): T {
  const s = useGift.getState()
  const n = s.counts['z:' + key] ?? 0
  useGift.setState({ counts: { ...s.counts, ['z:' + key]: n + 1 } })
  return list[n % list.length]
}

// ---------------------------------------------------------------- Filmszenen

interface FilmOpts {
  /** Anna stellt sich dazu (Standard: ja) */
  anna?: boolean
  /** beide schauen in diese Richtung in die Ferne */
  view?: number | null
  selfie?: boolean
  /** hier stellt er sich hin (statt dicht vor die Sache), zum Beispiel vor ein Haus */
  stand?: Vec
}

/** Wo sich Anna für eine Szene hinstellt: neben die Sache, ihm zugewandt */
function annaMark(spot: Vec, view: number | null, gap = 0.84): Vec {
  const p = runtime.player
  if (view !== null) return { x: p.x + Math.cos(view) * gap, z: p.z - Math.sin(view) * gap }
  const dx = p.x - spot.x
  const dz = p.z - spot.z
  const l = Math.hypot(dx, dz) || 1
  let best: Vec = { x: spot.x, z: spot.z }
  let bestScore = -Infinity
  for (const sg of [1, -1]) {
    const c = Math.cos(1.25 * sg)
    const sn = Math.sin(1.25 * sg)
    const want = { x: spot.x + ((dx * c - dz * sn) / l) * 1.4, z: spot.z + ((dx * sn + dz * c) / l) * 1.4 }
    const at = { ...want }
    resolvePosition(at, 0.4, (id) => useGift.getState().done.includes(id))
    // lieber dort, wo nichts im Weg steht und niemand anderes steht
    let score = -dist(at, want) * 3
    for (const n of Object.values(runtime.npcs)) if (n.shown) score -= Math.max(0, 1.3 - dist(n, at)) * 4
    score -= Math.max(0, 1.1 - dist(at, p)) * 6
    if (score > bestScore) {
      bestScore = score
      best = at
    }
  }
  return best
}

/**
 * Eine Szene wie ein kleiner Film: kurze Blende, dann rückt die Kamera nah heran und wechselt je Satz
 * die Einstellung (auf sie, auf ihn, auf beide, auf den Ort). Anna stellt sich dazu.
 */
export function film(pages: Page[], spot: { x: number; z: number; h: number }, opts: FilmOpts = {}, onEnd?: () => void) {
  if (!pages.length) return onEnd?.()
  const s = useGift.getState()
  if (s.settings.reducedMotion) return say(pages, spot, onEnd)
  runtime.target = null
  runtime.pending = null
  useGift.setState({ fade: true })
  window.setTimeout(() => {
    const indoor = useGift.getState().scene === 'home'
    const p = runtime.player
    const view = opts.view ?? null
    // er steht gut vor der Sache oder vor dem, mit dem er spricht
    if (opts.stand) {
      const at = { ...opts.stand }
      resolvePosition(at, 0.45, (id) => useGift.getState().done.includes(id))
      p.x = at.x
      p.z = at.z
      runtime.playerYaw = Math.atan2(spot.x - p.x, spot.z - p.z)
    } else if (view === null) {
      const d = dist(p, spot)
      const want = opts.anna === false ? 1.7 : 1.55
      if (d < 1.25 || d > want + 0.5) {
        const at = towards(spot, d > 0.05 ? p : { x: spot.x, z: spot.z + 1 }, want)
        resolvePosition(at, 0.45, (id) => useGift.getState().done.includes(id))
        p.x = at.x
        p.z = at.z
      }
    }
    // Anna stellt sich dazu
    if (opts.anna !== false) runtime.annaPlace = annaMark(spot, view, opts.selfie ? 0.56 : 0.84)
    runtime.handInHand = false
    runtime.film = { spot, indoor, view, selfie: !!opts.selfie }
    useGift.setState({ film: true })
    say(pages, spot, () => {
      runtime.film = null
      useGift.setState({ film: false })
      onEnd?.()
    })
    window.setTimeout(() => useGift.setState({ fade: false }), 150)
  }, 210)
}

/** beide setzen sich und schauen in die Ferne (vom Berg, am Strand …) */
function viewScene(lines: Line[], onEnd?: () => void, toward?: Vec, seat?: Vec, floor = !seat) {
  const p = runtime.player
  if (seat) p.set(seat.x, p.y, seat.z)
  // ohne Bank sitzt man auf dem Boden (Wiese, Stegplanken)
  runtime.floorSit = floor
  runtime.seatY = floor ? -0.44 : null
  // ohne Ziel: aufs Meer hinaus
  const to = toward ?? { x: p.x * 2, z: p.z * 2 }
  let yaw = Math.atan2(to.x - p.x, to.z - p.z)
  if (!toward) {
    // … aber nur, wenn dort nichts die Sicht verstellt
    let best = Infinity
    for (const d of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const y = yaw + d
      const sx = Math.sin(y)
      const sz = Math.cos(y)
      let sc = blocked(p.x - sx * 5.4, p.z - sz * 5.4, p.x + sx * 9, p.z + sz * 9) * 10 + Math.abs(d)
      // nicht gegen eine Hauswand schauen
      for (const site of sites) {
        const hx = site.x - p.x
        const hz = site.z - p.z
        const hd = Math.hypot(hx, hz)
        if (hd < 16 && (hx * sx + hz * sz) / (hd || 1) > 0.7) sc += 25
      }
      if (sc < best) {
        best = sc
        yaw = y
      }
    }
  }
  const ux = Math.sin(yaw)
  const uz = Math.cos(yaw)
  film(toPages(lines), { x: p.x + ux * 16, z: p.z + uz * 16, h: 1 }, { view: yaw }, () => {
    runtime.floorSit = false
    runtime.seatY = null
    onEnd?.()
  })
}
/**
 * Sternschnuppe gesehen: Ist Anna in der Nähe, setzen sie sich zusammen hin und schauen in den Himmel;
 * beim letzten Satz zieht noch eine vorbei. Danach schreibt er seinen Wunsch auf.
 */
export function starScene() {
  const s = useGift.getState()
  const wish = () => useGift.setState({ starOpen: true })
  if (s.scene !== 'island' || s.stage === 'intro' || busy(s) || runtime.swimming || dist(runtime.anna, runtime.player) > 34) return wish()
  const lines = spiel.sternschnuppe.szene
  let fired = false
  const stop = useGift.subscribe((g) => {
    if (fired || !g.dialog || g.dialog.index < lines.length - 1) return
    fired = true
    useGift.setState({ starFx: g.starFx + 1 })
    chime([1568, 2093, 2637, 3136], 0.06, 0.045)
  })
  viewScene(lines, () => {
    stop()
    wish()
  })
}
/** vom Berg aus: über das Viertel hinweg zum Wasser */
/** Aussichtsplatz einer Erinnerung: die Terrasse im Viertel (Bank), sonst das Ende des Badestegs (auf den Planken), sonst der Platz selbst */
function viewSpot(m: MemorySpot): { lines: Line[]; seat?: Vec; toward: Vec; floor: boolean } {
  const q = m.site.q
  const terr = q.pieces.find((pc) => pc.kind === 'terrasse')
  if (terr) return { lines: spiel.aussicht, seat: fromSite(m.site, terr.x - 0.2, terr.z - 0.3), toward: fromSite(m.site, 1.5, -2.5), floor: false }
  const pier = q.pieces.find((pc) => pc.kind === 'badesteg')
  if (pier) {
    const r = pier.rot ?? 0
    const end = (d: number) => fromSite(m.site, pier.x - Math.sin(r) * d, pier.z - Math.cos(r) * d)
    return { lines: spiel.aussichtSteg, seat: end(3.6), toward: end(30), floor: true }
  }
  return { lines: spiel.aussichtSteg, toward: { x: m.x * 2 - m.site.x, z: m.z * 2 - m.site.z }, floor: true }
}

// ---------------------------------------------------------------- Anna

function talkToAnna() {
  const s = useGift.getState()
  if (runtime.handInHand) return letGo(true)
  if (s.stage === 'intro') {
    // erst die Begrüßung am Steg, dann geht sie voraus zum Haus
    if (!s.tour) return film(toPages(spiel.intro), { ...annaFocus(), h: 2 }, { anna: false }, () => useGift.setState({ tour: 1 }))
    if (dist(runtime.anna, PLAZA_SPOT) > 3) return say(toPages([{ wer: 'anna', text: spiel.rundgang.gleich, gefuehl: 'note' }]), annaFocus())
    // vor dem Haus erklärt sie kurz alles und gibt ihm den ersten Brief
    return film(toPages(spiel.rundgang.seiten), { ...annaFocus(), h: 2 }, { anna: false }, () => {
      useGift.setState({ stage: 'brief', tour: 0 })
      giveLetter()
    })
  }
  // sie ist zu ihm gekommen, weil sie etwas Neues hat
  if (s.stage === 'brief' && s.call === 'da') return offerMission(true)
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) {
    const site = siteById.get(ch.id)!
    if (runtime.anna.arrived && dist(runtime.anna, site.wait) < 2.5) return chapterTalk(ch, site)
  }
  // steht noch ein Geschenk aus?
  if (offerToolGift()) return
  if (runtime.annaDo && !runtime.annaDo.joined && spiel.annaTut[runtime.annaDo.kind]) return joinAnna()
  // ihr Wunsch für heute: Den sagt sie ihm einmal, danach steht er oben im Menü
  const w = currentWish()
  if (w && !s.tw.told) {
    wishTold()
    return say(toPages([{ wer: 'anna', text: spiel.tageswunsch.frage, gefuehl: 'frage' }, { wer: 'anna', text: w.wunsch, gefuehl: 'herz' }]), annaFocus(), () => useGift.setState({ duoOpen: true }))
  }
  pop(1.3)
  useGift.setState({ duoOpen: true })
}

/** Was er tut, wenn er bei Annas Beschäftigung mitmacht */
const JOIN: Record<string, Act> = { gitarre: 'wiegen', tanzen: 'tanzen', yoga: 'yoga', strecken: 'strecken', trinken: 'trinken', sitzen: 'sitzen', schauen: 'schauen' }

/** Anna tut gerade etwas von selbst – er macht einfach mit */
function joinAnna() {
  const d = runtime.annaDo
  if (!d) return
  const kind = d.kind
  const ms = kind === 'gitarre' ? 7000 : kind === 'strecken' ? 3600 : 5200
  d.joined = true
  d.until = performance.now() + ms + 400
  const a = runtime.anna
  const side = kind === 'sitzen' || kind === 'schauen' || kind === 'trinken'
  // daneben sitzen und in dieselbe Richtung schauen – oder ihr zugewandt mitmachen
  startAct(JOIN[kind] ?? 'freude', ms, side ? { x: runtime.player.x + Math.sin(a.yaw) * 6, z: runtime.player.z + Math.cos(a.yaw) * 6 } : a)
  if (side) {
    // er rückt neben sie (auf die Seite, von der er kommt)
    const px = Math.cos(a.yaw)
    const pz = -Math.sin(a.yaw)
    const sgn = (runtime.player.x - a.x) * px + (runtime.player.z - a.z) * pz >= 0 ? 1 : -1
    const to = { x: a.x + px * sgn * 0.95, z: a.z + pz * sgn * 0.95 }
    const safe = { ...to }
    resolvePosition(safe, 0.3, (id) => useGift.getState().done.includes(id))
    if (dist(safe, to) < 0.25) {
      const from = { x: runtime.player.x, z: runtime.player.z }
      const t0 = performance.now()
      const glide = () => {
        const k = Math.min(1, (performance.now() - t0) / 420)
        const e = k * k * (3 - 2 * k)
        runtime.player.x = from.x + (to.x - from.x) * e
        runtime.player.z = from.z + (to.z - from.z) * e
        if (k < 1) requestAnimationFrame(glide)
      }
      glide()
    }
  }
  chime([523.3, 659.3, 784], 0.1, 0.07)
  if (kind === 'tanzen') for (let i = 0; i < 4; i++) window.setTimeout(() => runtime.fx.push({ kind: 'funkeln', x: a.x, y: 2.2, z: a.z, n: 4 }), 500 + i * 1100)
  window.setTimeout(() => {
    if (runtime.annaDo === d) runtime.annaDo = null
    if (busy()) return
    const w = wishHit('mit')
    const lines = spiel.annaTut[kind].danach
    say(annaSays(w ? w.danke : nextOf('tut:' + kind, lines), kind === 'gitarre' ? 'note' : 'herz'), annaFocus(), () => bump('mitmachen'))
  }, ms)
}

/** Anna gibt ihm den Brief zur nächsten Station */
function giveLetter() {
  const s = useGift.getState()
  const ch = currentChapter(s)
  if (s.stage !== 'brief' || !ch) return
  useGift.setState({ call: null })
  runtime.rest = 0
  runtime.annaAct = { kind: 'geben', until: performance.now() + 1100 }
  paper()
  window.setTimeout(() => useGift.setState({ letter: ch }), 420)
}

/** Lust auf die nächste Mission? Er entscheidet. `called` = sie ist von selbst gekommen */
export function offerMission(called = false) {
  const s = useGift.getState()
  if (s.stage !== 'brief' || !currentChapter(s)) return
  useGift.setState({ duoOpen: false })
  const p = spiel.pause
  const later = () => {
    // sie lässt ihn in Ruhe und kommt später noch einmal
    useGift.setState({ call: null })
    runtime.rest = 0
    runtime.callAfter = 360
  }
  const ask: Page = {
    wer: 'anna',
    text: nextOf(called ? 'ruf' : 'angebot', called ? p.ruf : p.angebot),
    gefuehl: 'frage',
    choices: [
      { text: p.ja, reply: annaSays(p.uebergabe, 'herz'), run: giveLetter },
      { text: p.spaeter, reply: annaSays(nextOf('spaeter', p.spaeterAntwort), 'lachen'), run: later },
    ],
  }
  film([ask], annaFocus(), { anna: false })
}

/** „Reden“: je nach Lage ein Hinweis zur Mission oder ein freies Gespräch */
function talkFree() {
  const s = useGift.getState()
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) return say(annaSays(nextOf('unterwegs', spiel.unterwegs), 'note'), annaFocus())
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) {
    const left = memorySpots.filter((m) => m.site.id === search.id && !s.hearts.includes(m.key))
    const next = left[0]
    const onlyInside = left.length > 0 && left.every((m) => m.inside)
    const onlyHome = left.length > 0 && left.every((m) => m.home)
    const text = onlyHome ? spiel.suche.zuhause : onlyInside ? spiel.suche.drinnen : next && !next.inside ? `Als Nächstes: ${next.mem.titel}. Die Sterne zeigen dir den Weg.` : nextOf('suche', spiel.suche.draussen)
    return say(annaSays(text, 'note'), annaFocus())
  }
  // freies Gespräch: abwechselnd ein längeres über eine Station, die er schon kennt, und der Satz des Tages
  const open = spiel.gespraeche.filter((g) => s.done.includes(g.ab))
  const n = s.counts['z:frei'] ?? 0
  useGift.setState({ counts: { ...s.counts, 'z:frei': n + 1 } })
  if (open.length && n % 3 !== 2) return film(toPages(open[(n - Math.floor(n / 3)) % open.length].zeilen), annaFocus(), { anna: false })
  let { date, idx } = s.daily
  if (date !== today()) {
    idx = (idx + 1) % spiel.tagessaetze.length
    date = today()
    useGift.setState({ daily: { date, idx } })
  }
  film(annaSays(spiel.tagessaetze[Math.max(0, idx)], 'herz'), annaFocus(), { anna: false })
}

/** Wettrennen abbrechen oder beenden */
function letGo(sayIt: boolean) {
  if (!runtime.handInHand) return
  runtime.handInHand = false
  if (sayIt) say(annaSays(nextOf('handEnde', spiel.zusammen.handEnde), 'lachen'), annaFocus())
}

/** Ziel! Nach 100 Metern ist das Rennen vorbei */
export function raceEnd() {
  if (!runtime.handInHand) return
  runtime.handInHand = false
  runtime.raceM = 0
  fanfare()
  runtime.fx.push({ kind: 'funkeln', x: runtime.player.x, y: 2.2, z: runtime.player.z, n: 12 })
  startAct('freude', 1400)
  bump('rennen')
  window.setTimeout(() => !busy() && say(annaSays(nextOf('handEnde', spiel.zusammen.handEnde), 'lachen'), annaFocus()), 300)
}

/** Anna kommt heran, dann läuft `run`; `done` gibt die Steuerung wieder frei */
function duoStart(id: string, gap: number, run: (done: () => void) => void) {
  // nur draußen bei Anna: Im Haus käme sie nie an, und die Aktion bliebe hängen
  if (useGift.getState().scene !== 'island') return useGift.setState({ duoOpen: false })
  useGift.setState({ duoOpen: false, duo: id })
  runtime.handInHand = false
  runtime.target = null
  runtime.pending = null
  runtime.duo = {
    dist: gap,
    since: performance.now(),
    arrived: false,
    onArrive: () =>
      run(() => {
        runtime.duo = null
        runtime.annaAct = null
        useGift.setState({ duo: null })
      }),
  }
}
function both(er: Act, sie: Act, ms: number) {
  const until = performance.now() + ms
  runtime.act = { kind: er, until }
  runtime.faceTo = { x: runtime.anna.x, z: runtime.anna.z }
  runtime.annaAct = { kind: sie, until }
}
const between = () => ({ x: (runtime.anna.x + runtime.player.x) / 2, z: (runtime.anna.z + runtime.player.z) / 2 })
/** danach sagt Anna etwas dazu, die Kamera ganz nah */
const afterDuo = (text: string, gefuehl: Line['gefuehl'], counter: string, id: DuoId) => {
  bump(counter)
  const w = wishHit('duo', id)
  film(annaSays(w ? w.danke : text, w ? 'herz' : gefuehl), annaFocus(), { anna: false })
}
/** nach einer Szene zu zweit: War das ihr Wunsch, bedankt sie sich noch */
const wishAfter = (id: DuoId) => {
  const w = wishHit('duo', id)
  if (w) window.setTimeout(() => !busy() && say(annaSays(w.danke, 'herz'), annaFocus()), 500)
}

/** Auswahl „Zusammen“: was die beiden miteinander tun */
export function together(id: DuoId) {
  const s = useGift.getState()
  const lv = levelInfo(s.done.length, s.hearts.length).level
  const def = DUO.find((d) => d.id === id)
  if (!def || def.level > lv) return
  pop(1.3)
  if (id === 'reden') {
    useGift.setState({ duoOpen: false })
    return talkFree()
  }
  if (id === 'schenken') return useGift.setState({ duoOpen: false, bagOpen: true })
  if (id === 'hand') {
    useGift.setState({ duoOpen: false })
    runtime.handInHand = true
    runtime.raceM = 0
    chime([659.3, 784, 987.8], 0.09, 0.09)
    bump('hand')
    return toast(nextOf('hand', spiel.zusammen.hand), 'hand')
  }
  if (id === 'sitzen') {
    useGift.setState({ duoOpen: false })
    return viewScene(spiel.zusammen.sitzen, () => {
      bump('sitzen')
      wishAfter('sitzen')
    })
  }
  if (id === 'selfie') {
    useGift.setState({ duoOpen: false })
    const at = between()
    window.setTimeout(() => {
      shutter()
      useGift.setState((st) => ({ flash: st.flash + 1 }))
    }, 1250)
    // die beiden drehen sich dorthin, wo vor ihnen Platz für die Kamera ist
    let view = runtime.camYaw + Math.PI
    let best = Infinity
    for (const d of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) {
      const y = runtime.camYaw + Math.PI + d
      const sc = blocked(at.x + Math.sin(y) * 3.7, at.z + Math.cos(y) * 3.7, at.x, at.z) * 10 + Math.abs(d)
      if (sc < best) {
        best = sc
        view = y
      }
    }
    return film(toPages([{ wer: 'anna', text: nextOf('selfie', spiel.zusammen.selfie), gefuehl: 'lachen', er: 'freude' }]), { ...at, h: 1.6 }, { anna: true, view, selfie: true }, () => {
      bump('selfie')
      wishAfter('selfie')
    })
  }
  if (id === 'kuss')
    return duoStart(id, 1.4, (done) => {
      both('high5', 'high5', 1300)
      const at = between()
      window.setTimeout(() => {
        thud(1.4)
        chime([784, 1046.5], 0.06, 0.1)
        runtime.fx.push({ kind: 'funkeln', x: at.x, y: 2.1, z: at.z, n: 10, color: 0xffe27a })
      }, 520)
      window.setTimeout(() => {
        done()
        afterDuo(nextOf('kuss', spiel.zusammen.kuss), 'lachen', 'kuss', 'kuss')
      }, 1400)
    })
  if (id === 'umarmen')
    return duoStart(id, 1.16, (done) => {
      both('umarmen', 'umarmen', 2300)
      chime([523.3, 659.3, 784], 0.14, 0.08)
      window.setTimeout(() => {
        done()
        afterDuo(nextOf('umarmen', spiel.zusammen.umarmen), 'herz', 'umarmen', 'umarmen')
      }, 2400)
    })
  if (id === 'tanzen')
    return duoStart(id, 1.3, (done) => {
      both('tanzen', 'tanzen', 4400)
      const tune = [523.3, 659.3, 784, 659.3, 880, 784, 659.3, 784, 1046.5, 880, 784, 659.3]
      chime(tune, 0.3, 0.08, 'triangle')
      const at = between()
      for (let i = 0; i < 4; i++) window.setTimeout(() => runtime.fx.push({ kind: 'funkeln', x: at.x, y: 2.2, z: at.z, n: 5 }), 400 + i * 1000)
      window.setTimeout(() => {
        done()
        afterDuo(nextOf('tanzen', spiel.zusammen.tanzen), 'note', 'duotanz', 'tanzen')
      }, 4500)
    })
  if (id === 'kopfstand')
    return duoStart(id, 1.5, (done) => {
      both('kopfstand', 'klatschen', 3200)
      const n = useGift.getState().counts['z:kopfstand'] ?? 0
      // jedes dritte Mal macht sie es nach
      const too = n % 3 === 2
      if (too) window.setTimeout(() => both('klatschen', 'kopfstand', 2600), 3300)
      window.setTimeout(
        () => {
          done()
          afterDuo(nextOf('kopfstand', spiel.zusammen.kopfstand), 'lachen', 'kopfstand', 'kopfstand')
        },
        too ? 6000 : 3300,
      )
    })
}

function chapterTalk(ch: Chapter, site: Site) {
  const n = memoriesOf(ch).length
  const pages = toPages(ch.geschichte.map((l) => ({ ...l, text: l.text.replace('{n}', NUMBERS[n] ?? String(n)) })))
  if (pages[0]) pages[0].tag = `${datumText(ch.datum)} · ${ch.ort}`
  if (ch.frage) {
    pages.push({
      wer: 'anna',
      text: ch.frage.text,
      gefuehl: 'frage',
      choices: ch.frage.antworten.map((a) => ({ text: a.text, reply: toPages([{ wer: 'anna', text: a.reaktion, gefuehl: a.gefuehl }]) })),
    })
  }
  film(pages, { x: site.x, z: site.z, h: site.height }, { anna: false, stand: site.stand }, () => unlockChapter(ch, site))
}

function lookAtSite(site: Site) {
  const s = useGift.getState()
  const focus = { x: site.x, z: site.z, h: site.height }
  if (!s.done.includes(site.id)) {
    const ch = currentChapter(s)
    if (s.stage === 'weg' && ch?.id === site.id && runtime.anna.arrived) return chapterTalk(ch, site)
    return say([{ wer: 'erzaehler', text: spiel.ortGesperrt }], { ...focus, h: 1.6 })
  }
}

const NUMBERS = ['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn']

// ---------------------------------------------------------------- Erinnerungen finden

const GAME_LABEL: Record<GameKind, string> = { gitarre: 'Gitarre spielen', bagel: 'Bagel machen', kakao: 'Kakao trinken', mahlen: 'Pfeffer mahlen', tanzen: 'Tanzen', torwurf: spiel.spiele.torwurf.tun, slalom: spiel.spiele.slalom.tun, sup: spiel.spiele.sup.tun, tacho: spiel.spiele.tacho.tun, grillen: spiel.spiele.grillen.tun, kanu: spiel.spiele.kanu.tun, fahrschule: spiel.spiele.fahrschule.tun, cockpit: spiel.spiele.cockpit.tun, rechnen: spiel.spiele.rechnen.tun, wellen: spiel.spiele.wellen.tun, regatta: spiel.spiele.regatta.tun, rettung: spiel.spiele.rettung.tun }
function memoryLabel(m: MemorySpot, hearts: string[], fresh: string) {
  if (!hearts.includes(m.key)) return fresh
  if (m.mem.extra === 'aussicht') return 'Aussicht genießen'
  if (m.mem.extra === 'klingel') return 'Klingeln'
  return m.mem.spiel ? GAME_LABEL[m.mem.spiel] : 'Anschauen'
}

/** Medaille für ein Spiel merken (nur, wenn sie besser ist als die alte); die erste Goldmedaille bringt einen Stern */
export function awardMedal(kind: AronGameKind, medal: Medal) {
  const s = useGift.getState()
  const rank = MEDALS.indexOf(medal) + 1
  const had = s.counts['med:' + kind] ?? 0
  if (rank > had) useGift.setState({ counts: { ...s.counts, ['med:' + kind]: rank } })
  toast(`${spiel.spiele[kind].name}: ${medal === 'gold' ? 'Gold' : medal === 'silber' ? 'Silber' : 'Bronze'}`, 'medaille:' + medal)
  bump('spiel')
  if (medal === 'gold') {
    bump('gold')
    window.setTimeout(() => collectHeart('med:' + kind), 900)
  }
}

/** Ein kleines Spiel starten; danach sagt Anna etwas dazu */
function playGame(kind: GameKind, focus: { x: number; z: number; h: number } | null, onEnd?: () => void, fertig?: string[]) {
  useGift.setState({
    game: {
      kind,
      onDone: (result) => {
        useGift.setState({ game: null })
        let text = fertig ?? (isAronGame(kind) ? [spiel.spiele[kind].fertig[0]] : spiel[kind].fertig)
        if (isAronGame(kind)) {
          const medal = (MEDALS as string[]).includes(result?.[0] ?? '') ? (result![0] as Medal) : 'bronze'
          const rank = MEDALS.indexOf(medal)
          text = fertig ?? [spiel.spiele[kind].fertig[rank]]
          awardMedal(kind, medal)
        } else if (kind === 'bagel') {
          const b = spiel.bagel
          const likeThen = !!result && ['Frischkäse', 'Lachs', 'Granatapfel'].every((x) => result.includes(x))
          text = [likeThen ? b.wieDamals : nextOf('bagel', b.fertig)]
          addItem('bagel')
          bump('bagel')
        } else bump(kind)
        chime([659.3, 880, 1174.7], 0.1, 0.1)
        const mood = kind === 'tanzen' || kind === 'mahlen' ? 'lachen' : 'herz'
        const pages = toPages(text.map((t, i) => ({ wer: 'anna', text: t, gefuehl: i === 0 ? mood : undefined, bild: i === 0 ? 'sie' : 'beide' }) as Line))
        if (focus && runtime.film === null && dist(runtime.anna, focus) < 4 && useGift.getState().scene === 'island') film(pages, focus, { anna: false }, onEnd)
        else say(pages, focus, onEnd)
      },
    },
  })
}

/** Vorfreude-Orte: das Schild und die Dinge dort erzählen nur einen kleinen Satz */
function lookAhead(place: PlaceId, thing: string) {
  const ort = spiel.vorfreude.orte.find((o) => o.id === place)
  const sp = SPOTS[place]?.[thing]
  if (!ort || !sp) return
  const at = isleSpot(place, sp.at[0], sp.at[1])
  const lines = thing === 'schild' ? ort.saetze : (ort.dinge?.find((d) => d.id === thing)?.saetze ?? [])
  if (!lines.length) return
  const focus = { x: at.x, z: at.z, h: Math.min(sp.h, 2) }
  // das Schild liest er ganz, bei den Dingen wechselt der Satz
  if (thing === 'schild') say(lines.map((text) => ({ wer: 'erzaehler', text }) as Page), focus)
  else say([{ wer: 'erzaehler', text: nextOf(`vor:${place}:${thing}`, lines) }], focus)
}

/** Oma und Opa begrüßen: sie winken und sagen jedes Mal etwas anderes */
function waveTo(id: string) {
  const w = walkerAt[id]
  const l = spiel.vorfreude.orte.flatMap((o) => o.leute ?? []).find((l) => l.id === id)
  if (!w || !l?.saetze.length) return
  w.waveUntil = runtime.time + 3.2
  startAct('freude', 1200, w)
  bump('hallo')
  window.setTimeout(() => say([{ wer: id, text: nextLine('wink:' + id, l.saetze), gefuehl: 'herz' }], { x: w.x, z: w.z, h: 1.9 }), 500)
}

/** der Hut am Marktplatz */
const BUSK = pieces.find((pc) => pc.kind === 'strassenhut')

/** Straßenmusik: Anna spielt, er macht mit; einmal am Tag klimpert es danach im Hut */
function busk() {
  if (!BUSK) return
  const t = spiel.strassenmusik
  const focus = { x: BUSK.x, z: BUSK.z, h: 1.2 }
  if (dayOf(useGift.getState().shaken.musik ?? 0) === dayOf(Date.now())) return say([{ wer: 'erzaehler', text: nextOf('musik', t.voll) }], focus)
  film(toPages(t.start), focus, {}, () =>
    playGame(
      'gitarre',
      focus,
      () => {
        useGift.setState((st) => ({ shaken: { ...st.shaken, musik: Date.now() } }))
        runtime.fx.push({ kind: 'funkeln', x: BUSK.x, y: 0.5, z: BUSK.z, n: 10 })
        earn(t.taler)
        bump('musik')
      },
      t.fertig,
    ),
  )
}

/** Couch, Bett, Kleiderstange …: ein kleiner Satz dazu */
/** auf Sofa, Bett oder Stuhl setzen: Figur auf die Sitzfläche, kurz verweilen */
function sitAt(id: string) {
  const t = SEATS[id]
  if (!t || runtime.act) return
  const x = HOME.x + t.x
  const z = HOME.z + t.z
  runtime.player.set(x, t.y - 0.5, z)
  runtime.playerYaw = t.yaw
  runtime.seatY = t.y - 0.5
  startAct('sitzen', 4200, { x: x + Math.sin(t.yaw) * 4, z: z + Math.cos(t.yaw) * 4 })
  bump('sitz')
  window.setTimeout(() => say([{ wer: 'erzaehler', text: nextLine('sitz', spiel.wohnung.sitzen) }], { x: x + Math.sin(t.yaw) * 2, z: z + Math.cos(t.yaw) * 2, h: 1.0 }), 500)
}

function touchThing(id: string) {
  const d = spiel.wohnung.dinge.find((x) => x.id === id)
  const t = HOME_THINGS[id]
  if (!d || !t) return
  if (id === 'ente') squeak()
  say([{ wer: 'erzaehler', text: nextOf('ding:' + id, d.saetze) }], { x: HOME.x + t.x, z: HOME.z + t.z, h: t.h })
}

/** Eine Erinnerung im Viertel oder im Haus: erst die Szene mit Anna, dann (falls dabei) ein kleines Spiel oder die Aussicht, dann die Fotos */
function openMemory(m: MemorySpot) {
  const s = useGift.getState()
  const first = !s.hearts.includes(m.key)
  const at = m.inside ? roomSpot(m) : m
  const focus = { x: at.x, z: at.z, h: 1.5 }
  const kind = m.mem.spiel
  // schon gefunden: das Spiel geht jederzeit wieder (Bagels machen, Gitarre spielen …), die Aussicht auch
  if (!first && kind) return playGame(kind, focus)
  if (!first && m.mem.extra === 'aussicht') {
    const v = viewSpot(m)
    return viewScene(v.lines, undefined, v.toward, v.seat, v.floor)
  }
  if (!first && m.mem.extra === 'klingel') return ringBell(m)
  const pages = toPages(m.mem.text)
  if (pages[0]) pages[0].tag = `${m.site.chapter.ort} · ${m.mem.titel}`
  if (first) {
    sparkle()
    runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.2, z: at.z, n: 12 })
  }
  const photos = () => showPhotos(m.mem.fotos, () => first && foundMemory(m))
  const after = () => {
    if (kind) return playGame(kind, focus, photos)
    if (m.mem.extra === 'aussicht') {
      const v = viewSpot(m)
      return viewScene(
        v.lines,
        () => {
          bump('aussicht')
          photos()
        },
        v.toward,
        v.seat,
        v.floor,
      )
    }
    photos()
  }
  film(pages, focus, {}, after)
}

// ---------------------------------------------------------------- Leute, Pflanzen, Bäume

function talkToPerson(id: string) {
  const p = personById.get(id)
  const at = runtime.npcs[id]
  if (!p || !at) return
  const s = useGift.getState()
  const n = s.counts['rede:' + id] ?? 0
  const spot = { x: at.x, z: at.z, h: 2 }
  const count = (key: string, v: number) => useGift.setState({ counts: { ...useGift.getState().counts, [key]: v } })
  const says = (text: string, gefuehl?: Line['gefuehl']) => toPages([{ wer: id, text, gefuehl }])
  count('rede:' + id, n + 1)
  bump('hallo')

  // erste Begegnung: Begrüßung (ist Anna in der Nähe, stellt sie vor), danach der Steckbrief
  if (n === 0) {
    const annaNear = s.scene === 'island' && dist(runtime.anna, runtime.player) < 11
    const hello = toPages(p.gespraeche[0])
    if (hello[0]) hello[0].tag = `${p.name} · ${p.rolle}`
    const pages = [...(annaNear ? annaSays(nextOf('vorstellen', spiel.freunde.vorstellen).replace('{name}', p.name), 'lachen') : []), ...hello]
    return film(pages, spot, { anna: annaNear }, () => {
      useGift.setState({ profile: id })
      bump('leute')
    })
  }

  // danach entscheidet er, worüber sie reden
  const f = spiel.freunde
  const w = p.wunsch
  const wish = s.counts['wunsch:' + id] ?? 0
  const have = s.bag[w.ding] ?? 0
  const what = `${w.anzahl} ${thingName(w.ding, w.anzahl)}`
  const rest = p.gespraeche.slice(1)
  const told = s.counts['gesch:' + id] ?? 0
  const a = p.aufgabe
  const task = s.counts['auf:' + id] ?? 0
  const seen = a ? a.ziele.filter((_, i) => s.counts[`auf:${id}:${i}`]).length : 0
  const mood = task === 2 && a ? [a.danach, w.danach, ...p.geht] : wish === 2 ? [w.danach, ...p.geht] : p.geht
  const asked = s.counts['geht:' + id] ?? 0
  const choices: Choice[] = [
    { text: f.fragen.geht, reply: says(mood[asked % mood.length], 'lachen'), run: () => count('geht:' + id, asked + 1) },
    { text: f.fragen.tun, reply: says(p.tun[(at.tun ?? 0) % p.tun.length].text) },
  ]
  if (rest.length) choices.push({ text: f.fragen.erzaehl, reply: toPages(rest[told % rest.length]), run: () => count('gesch:' + id, told + 1) })
  if (wish === 0) {
    const ask = says(w.frage, 'frage')
    ask[ask.length - 1].choices = [
      {
        text: f.ja,
        reply: says(w.ja, 'lachen'),
        run: () => {
          count('wunsch:' + id, 1)
          toast(`Gemerkt: ${what} für ${p.name}`, w.ding)
        },
      },
      { text: f.nein, reply: says(f.neinAntwort) },
    ]
    choices.push({ text: f.fragen.wunsch, reply: ask })
  } else if (wish === 1 && have >= w.anzahl) {
    choices.push({ text: `${f.bringen} ${what}`, reply: toPages(w.danke.map((text, i) => ({ wer: id, text, gefuehl: i ? 'herz' : 'lachen' }))), run: () => grantWish(id) })
  } else if (wish === 1) {
    choices.push({ text: `${f.fehlt} ${what} (${have}/${w.anzahl})`, reply: says(f.fehltAntwort) })
  } else if (a && task === 0) {
    // nach dem Wunsch: eine kleine Aufgabe in der Welt
    const ask = says(a.frage, 'frage')
    ask[ask.length - 1].choices = [
      {
        text: f.ja,
        reply: says(a.ja, 'lachen'),
        run: () => {
          count('auf:' + id, 1)
          toast(`${f.aufgabe.gemerkt} ${p.name}`, 'freunde')
        },
      },
      { text: f.nein, reply: says(f.neinAntwort) },
    ]
    choices.push({ text: f.fragen.aufgabe, reply: ask })
  } else if (a && task === 1 && seen < a.ziele.length) {
    choices.push({ text: `${a.ziele[0].tun} (${seen}/${a.ziele.length})`, reply: says(a.fehlt) })
  } else if (a && task === 1) {
    const danke = toPages(a.danke.map((text, i) => ({ wer: id, text, gefuehl: i ? 'herz' : 'lachen' })))
    let reply = danke
    if (a.wahl) {
      reply = says(a.wahl.frage, 'frage')
      reply[reply.length - 1].choices = a.wahl.antworten.map((w2) => ({ text: w2.text, reply: [...says(w2.reaktion, 'lachen'), ...danke], run: () => grantTask(id) }))
    }
    choices.push({ text: a.fertig, reply, run: a.wahl ? undefined : () => grantTask(id) })
  } else {
    choices.push({ text: f.fragen.tschuess, reply: says(nextOf('tschuess', f.tschuessAntwort), 'lachen') })
  }
  const hello: Page = { wer: id, text: at.chat ? nextOf('gestoert', f.gestoert) : p.hallo[n % p.hallo.length], gefuehl: 'lachen', tag: `${p.name} · ${p.rolle}`, choices }
  film([hello], spot, { anna: false })
}

/** Wunsch erfüllt: die Sachen wechseln die Tasche, dafür gibt es ein Herz für die Freundschaft */
function grantWish(id: string) {
  const p = personById.get(id)
  if (!p) return
  const s = useGift.getState()
  const w = p.wunsch
  if ((s.counts['wunsch:' + id] ?? 0) !== 1 || (s.bag[w.ding] ?? 0) < w.anzahl) return
  addItem(w.ding, -w.anzahl, true)
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = s.hearts.includes('fr:' + id) ? s.hearts : [...s.hearts, 'fr:' + id]
  const after = levelInfo(s.done.length, hearts.length).level
  useGift.setState({ hearts, heartBump: s.heartBump + 1, counts: { ...useGift.getState().counts, ['wunsch:' + id]: 2 } })
  thanks()
  const at = runtime.npcs[id]
  if (at) runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.4, z: at.z, n: 12 })
  const f = spiel.freunde.geschenk
  showCard({
    icon: 'freunde',
    kicker: f.titel,
    title: `${p.name} sagt Danke`,
    text: f.text,
    onEnd: () => {
      bump('wunsch')
      // ein Dankeschön für die Reisekasse
      earn(8)
      if (after > before) useGift.setState({ reward: { levelUp: spiel.levels[after], text: `Wunsch von ${p.name}`, neu: duoAt(after) } })
    },
  })
}

/** wo die Ziele der Aufgaben liegen (in der Reihenfolge von `aufgabe.ziele` in spiel.json) */
const TASK_SPOTS: Record<string, (Vec & { r: number; act: Act })[]> = {
  valle: ['laterne', 'laterne', 'tannenbaum'].map((kind, i) => {
    const pc = pieces.filter((x) => x.site.id === 'zuerich' && x.kind === kind)[kind === 'laterne' ? i : 0]
    return { x: pc?.x ?? 0, z: pc?.z ?? 0, r: 0.6 + (pc?.r ?? 0), act: 'freude' as Act }
  }),
  nick: [
    { x: OAK.x, z: OAK.z, r: 1.3, act: 'sitzen' },
    { x: STONE_RING.x, z: STONE_RING.z, r: 0.9, act: 'sitzen' },
    { x: BRIDGE.x, z: BRIDGE.z, r: 0.2, act: 'schauen' },
  ],
}

/** ein Ziel einer Aufgabe: kurzer Satz, Funkeln, und am Ende der Hinweis zurückzugehen */
function visitTarget(id: string, i: number) {
  const p = personById.get(id)
  const z = p?.aufgabe?.ziele[i]
  const at = TASK_SPOTS[id]?.[i]
  if (!p || !z || !at) return
  const s = useGift.getState()
  if ((s.counts['auf:' + id] ?? 0) !== 1 || s.counts[`auf:${id}:${i}`]) return
  useGift.setState({ counts: { ...s.counts, [`auf:${id}:${i}`]: 1 } })
  const n = p.aufgabe!.ziele.filter((_, k) => k === i || s.counts[`auf:${id}:${k}`]).length
  startAct(at.act, 1500, at)
  sparkle()
  runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.6, z: at.z, n: 14 })
  window.setTimeout(() => {
    say([{ wer: 'erzaehler', text: z.satz }], { x: at.x, z: at.z, h: 1.8 }, () => toast(n >= p.aufgabe!.ziele.length ? `${spiel.freunde.aufgabe.zurueck} ${p.name}` : `${n} von ${p.aufgabe!.ziele.length}`, 'freunde'))
  }, 900)
}

/** Aufgabe geschafft: noch ein Herz für die Freundschaft und ein paar Taler */
function grantTask(id: string) {
  const p = personById.get(id)
  const s = useGift.getState()
  if (!p?.aufgabe || (s.counts['auf:' + id] ?? 0) !== 1) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = s.hearts.includes('af:' + id) ? s.hearts : [...s.hearts, 'af:' + id]
  const after = levelInfo(s.done.length, hearts.length).level
  useGift.setState({ hearts, heartBump: s.heartBump + 1, counts: { ...s.counts, ['auf:' + id]: 2 } })
  thanks()
  const at = runtime.npcs[id]
  if (at) runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.4, z: at.z, n: 12 })
  const f = spiel.freunde.aufgabe
  showCard({
    icon: 'freunde',
    kicker: f.kicker,
    title: `${p.name} sagt Danke`,
    text: f.text,
    onEnd: () => {
      bump('aufgabe')
      earn(12)
      if (after > before) useGift.setState({ reward: { levelUp: spiel.levels[after], text: `Aufgabe von ${p.name}`, neu: duoAt(after) } })
    },
  })
}

/** Kois füttern: er wirft Futter, das Wasser spritzt, Anna freut sich (wenn sie in der Nähe ist) */
function feedKois(id: string) {
  const pl = plantSpots.find((x) => x.id === id)
  if (!pl) return
  startAct('werfen', 900, pl)
  window.setTimeout(() => {
    for (let i = 0; i < 3; i++) window.setTimeout(() => runtime.fx.push({ kind: 'spritzer', x: pl.x + (Math.random() - 0.5) * 2, y: 0.1, z: pl.z + (Math.random() - 0.5) * 2, n: 5 }), i * 260)
    pop(1.6)
    bump('koi')
    const near = dist(runtime.anna, runtime.player) < 9
    window.setTimeout(() => (near && !busy() ? say(annaSays(nextOf('koi', spiel.garten.koi), 'lachen'), annaFocus()) : toast('Die Kois kommen angeschwommen!', 'welle')), 750)
  }, 520)
}

/** Fahrradklingel am See */
function ringBell(at: Vec) {
  chime([1568, 1975.5, 1568, 1975.5], 0.11, 0.09, 'triangle')
  startAct('pfluecken', 500, at)
  runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.1, z: at.z, n: 8 })
  bump('klingel')
  if (dist(runtime.anna, runtime.player) < 9) window.setTimeout(() => !busy() && say(annaSays(nextOf('klingel', spiel.see.klingel), 'lachen'), annaFocus()), 600)
}

// ---------------------------------------------------------------- Schatzsuche

function digKey() {
  const at = TREASURE.mark
  startAct('graben', 1300, at)
  thud()
  window.setTimeout(() => thud(1.2), 450)
  runtime.fx.push({ kind: 'erde', x: at.x, y: 0.1, z: at.z, n: 8, color: 0xe6cf96 })
  window.setTimeout(() => {
    const st = useGift.getState()
    if (st.notes.includes('schluessel')) return
    useGift.setState({ notes: [...st.notes, 'schluessel'] })
    sparkle()
    runtime.fx.push({ kind: 'funkeln', x: at.x, y: 0.5, z: at.z, n: 10 })
    showCard({ icon: 'schluessel', kicker: 'Im Sand gefunden', title: 'Ein goldener Schlüssel', text: spiel.schatz.schluessel })
  }, 1050)
}

function openChest() {
  const s = useGift.getState()
  const at = TREASURE.chest
  const focus = { x: at.x, z: at.z, h: 1 }
  if (s.notes.includes('schatz')) return say([{ wer: 'erzaehler', text: spiel.schatz.offen }], focus)
  if (!s.notes.includes('schluessel')) {
    // jetzt weiß er, wonach er sucht: die Karte zeigt ein X
    if (!s.notes.includes('truhe')) useGift.setState({ notes: [...s.notes, 'truhe'] })
    return say(toPages([{ wer: 'erzaehler', text: spiel.schatz.zu }]), focus)
  }
  startAct('pfluecken', 900, at)
  sparkle()
  window.setTimeout(() => {
    const st = useGift.getState()
    useGift.setState({ notes: [...st.notes, 'schatz'] })
    chime([523.3, 659.3, 784, 1046.5, 1318.5], 0.11, 0.12, 'triangle')
    runtime.fx.push({ kind: 'funkeln', x: at.x, y: 0.9, z: at.z, n: 18 })
    startAct('freude', 1400)
    window.setTimeout(() => showCard({ icon: 'schatz', kicker: 'Schatz gefunden', title: spiel.schatz.titel, text: spiel.schatz.brief, onEnd: () => bump('schatz') }), 900)
  }, 800)
}

function lookAtPlant(pl: PlantSpot) {
  const info = spiel.pflanzen.find((x) => x.id === pl.id)
  if (!info) return
  const s = useGift.getState()
  const key = 'p:' + pl.id
  const fresh = !s.notes.includes(key)
  const pages = toPages([{ wer: 'anna', text: info.text, gefuehl: 'note' }])
  if (pages[0]) pages[0].tag = `${pl.site.chapter.ort} · ${info.name}`
  if (fresh) runtime.fx.push({ kind: 'funkeln', x: pl.x, y: 1.3, z: pl.z, n: 8 })
  say(pages, { x: pl.x, z: pl.z, h: 1.4 }, () => {
    if (!fresh) return
    const notes = [...useGift.getState().notes, key]
    useGift.setState({ notes })
    const seen = notes.filter((x) => x.startsWith('p:')).length
    bump('pflanzenschau')
    if (seen >= spiel.pflanzen.length) say(toPages([{ wer: 'anna', text: spiel.garten.alle, gefuehl: 'herz' }]), null)
    else toast(`${info.name} entdeckt (${seen}/${spiel.pflanzen.length})`, 'blume')
  })
}

function plantTree(h: PlantSpot) {
  const s = useGift.getState()
  const key = groveKey(h.id)
  const stage = plotStage(s.plots[key], Date.now(), true)
  if (stage === 0) {
    startAct('graben', 1300, h)
    thud()
    window.setTimeout(() => thud(1.2), 450)
    runtime.fx.push({ kind: 'erde', x: h.x, y: 0.1, z: h.z, n: 8 })
    window.setTimeout(() => {
      const st = useGift.getState()
      useGift.setState({ plots: { ...st.plots, [key]: { art: 0, t: Date.now(), w: 0 } } })
      pop(1.5)
      bump('baumpflanzen')
      say(toPages([{ wer: 'anna', text: spiel.garten.gepflanzt, gefuehl: 'herz' }]), { x: h.x, z: h.z, h: 1.2 }, () => toast('Jetzt braucht der Setzling Wasser.', 'giesskanne'))
    }, 1000)
    return
  }
  if (stage === 1) {
    if (s.tools.includes('giesskanne')) equip('giesskanne')
    startAct('giessen', 1500, h)
    pour()
    runtime.fx.push({ kind: 'wasser', x: h.x, y: 0, z: h.z, n: 12 })
    window.setTimeout(() => {
      const st = useGift.getState()
      const cur = st.plots[key]
      if (!cur) return
      useGift.setState({ plots: { ...st.plots, [key]: { ...cur, w: Date.now() } } })
      sparkle()
      runtime.fx.push({ kind: 'funkeln', x: h.x, y: 0.8, z: h.z, n: 10 })
      toast('Gegossen. Schau zu, wie er wächst!', 'giesskanne')
    }, 1150)
  }
}

function foundMemory(m: MemorySpot) {
  const s = useGift.getState()
  if (s.hearts.includes(m.key)) return
  const ch = m.site.chapter
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, m.key]
  const after = levelInfo(s.done.length, hearts.length).level
  const total = memoriesOf(ch).length
  const found = foundIn(ch, hearts)
  startAct('freude', 1400)
  if (found < total) jingleFound()
  if (found >= total) {
    // Abschluss der Station: das Bild des Ortes (falls noch nicht gesehen), ein Satz, dann die Belohnung
    const more = chapters.some((c) => !s.done.includes(c.id))
    const seen = new Set(memoriesOf(ch).flatMap((x) => x.fotos.map((f) => f.datei)))
    useGift.setState({ hearts, heartBump: s.heartBump + 1 })
    const finish = () => {
      fanfare()
      useGift.setState({
        stage: useGift.getState().stage === 'suche' ? (more ? 'brief' : 'frei') : useGift.getState().stage,
        reward: { levelUp: after > before ? spiel.levels[after] : null, text: `${ch.ort} ist geschafft!`, sub: `Alle ${NUMBERS[total] ?? total} Erinnerungen gefunden.`, neu: after > before ? duoAt(after) : undefined, station: ch.id },
      })
    }
    jingleFound()
    showPhotos(
      ch.fotos.filter((f) => !seen.has(f.datei)),
      () => say([{ wer: 'erzaehler', text: spiel.suche.geschafft.replace('{ort}', ch.ort) }], null, finish),
    )
    return
  }
  useGift.setState({ hearts, heartBump: s.heartBump + 1 })
  toast(`Erinnerung ${found} von ${total} in ${ch.ort}`, 'herz')
  if (after > before) useGift.setState({ reward: { levelUp: spiel.levels[after], text: m.mem.titel, neu: duoAt(after) } })
}

/** Bilder an der Wand: zuhause je Ort eins, in den anderen Häusern die gefundenen Erinnerungen */
export function roomFrames(room: string, done: string[], hearts: string[]): { id: string; fotos: Photo[] }[] {
  if (room === 'home')
    return done
      .map((id) => chapterById.get(id))
      .filter((c): c is Chapter => !!c)
      .slice(0, FRAME_SLOTS)
      .map((c) => {
        // je Ort ein Rahmen: das Bild des Ortes und alles, was in der Wohnung dazu gefunden wurde
        const mine = memoriesOf(c).filter((m) => m.fotos.length && hearts.includes(memKey(m.id)))
        const here = [...c.fotos, ...mine.filter((m) => m.zuhause).flatMap((m) => m.fotos)]
        return { id: c.id, fotos: here.length ? here : mine.flatMap((m) => m.fotos).slice(0, 1) }
      })
  const ch = chapterById.get(room)
  if (!ch) return []
  const found = memoriesOf(ch).filter((m) => !m.zuhause && m.fotos.length && hearts.includes(memKey(m.id)))
  // sind alle gefunden, hängen auch die übrigen Bilder des Ortes an der Wand
  const extra = found.length && foundIn(ch, hearts) >= memoriesOf(ch).length ? (ch.wand ?? []).map((p, i) => ({ id: 'wand' + i, fotos: [p] })) : []
  return [...found.map((m) => ({ id: m.id, fotos: m.fotos })), ...extra].slice(0, FRAME_SLOTS)
}

// ---------------------------------------------------------------- Kapitel freischalten

function unlockChapter(ch: Chapter, site: Site) {
  const s = useGift.getState()
  if (s.done.includes(ch.id)) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const done = [...s.done, ch.id]
  const after = levelInfo(done.length, s.hearts.length).level
  const more = chapters.some((c) => !done.includes(c.id))
  const quick = s.settings.reducedMotion
  const search = memoriesOf(ch).length > 0
  useGift.setState({ done, stage: search ? 'suche' : more ? 'brief' : 'frei', unlock: { id: ch.id, at: performance.now() } })
  runtime.cine = { x: site.x, z: site.z, h: site.height, until: runtime.time + (quick ? 1.2 : 3.4) }
  sparkle()
  awaken()
  window.setTimeout(
    () => {
      useGift.setState({ unlock: null })
      if (search) return say([{ wer: 'erzaehler', text: `${ch.ort} ist aufgewacht! Finde die ${memoriesOf(ch).length} Erinnerungen. Sie funkeln golden.` }], null)
      showPhotos(ch.fotos, () => {
        chime([784, 987.8, 1174.7, 1568], 0.1, 0.11)
        useGift.setState({ reward: { levelUp: after > before ? spiel.levels[after] : null, text: ch.titel, neu: after > before ? duoAt(after) : undefined, plus: 3 } })
      })
    },
    quick ? 1200 : 3400,
  )
}

/** Fotoalbum: je offenem Ort alle Fotos; `offen` = schon gefunden */
export function albumPages(done: string[], hearts: string[]): { id: string; ort: string; fotos: { foto: Photo; offen: boolean }[] }[] {
  return chapters
    .filter((c) => done.includes(c.id))
    .map((c) => {
      const mems = memoriesOf(c)
      const all = foundIn(c, hearts) >= mems.length
      const list = [
        ...c.fotos.map((foto) => ({ foto, offen: true })),
        ...mems.flatMap((m) => m.fotos.map((foto) => ({ foto, offen: hearts.includes(memKey(m.id)) }))),
        ...(c.wand ?? []).map((foto) => ({ foto, offen: all })),
      ]
      // jedes Bild nur einmal; ist es an einer Stelle schon offen, dann zählt das
      const fotos = list.filter((p, i) => list.findIndex((o) => o.foto.datei === p.foto.datei) === i).map((p) => ({ foto: p.foto, offen: list.some((o) => o.foto.datei === p.foto.datei && o.offen) }))
      return { id: c.id, ort: c.ort, fotos }
    })
    .filter((p) => p.fotos.length)
}

export function showPhotos(all: Photo[], onEnd?: () => void) {
  // jedes Bild nur einmal
  const list = all.filter((p, i) => all.findIndex((o) => o.datei === p.datei) === i)
  if (!list.length) return onEnd?.()
  useGift.setState({ photos: { list, index: 0, onEnd } })
}

export function closeReward() {
  pop(1.2)
  const s = useGift.getState()
  const station = s.reward?.station
  useGift.setState({ reward: null, heartBump: s.heartBump + 1 })
  // nach der letzten Station: Siegerehrung vor dem Haus
  if (station && useGift.getState().stage === 'frei' && !s.notes.includes('finale')) {
    window.setTimeout(finale, 400)
    return
  }
  const near = dist(runtime.anna, runtime.player) < 9 && s.scene === 'island'
  // nach einer Station ist Pause: Anna sagt es ihm (oder ein kurzer Hinweis)
  const rest = () => {
    if (!station || useGift.getState().stage !== 'brief' || busy()) return
    runtime.rest = 0
    runtime.callAfter = 240
    if (near) say(toPages(spiel.pause.start.map((text, i) => ({ wer: 'anna', text, gefuehl: i === 0 ? 'lachen' : undefined }) as Line)), annaFocus())
    else toast(`Freie Zeit! Wenn du weitermachen willst, sprich ${spiel.anna.name} an.`, 'herz')
  }
  // nach einem Kapitel hat Anna manchmal noch etwas dabei
  window.setTimeout(() => {
    if (busy()) return
    if (near && offerToolGift(rest)) return
    rest()
  }, 350)
}

/** Siegerehrung: alle kommen auf den Platz vor dem Haus, Feuerwerk, Anna ernennt ihn zum Champion */
const FIREWORK = [0xffe27a, 0xff6b8a, 0x6fd3ff, 0x9bf07a, 0xffb347, 0xe6a8ff]
export function finale() {
  const s = useGift.getState()
  if (s.notes.includes('finale')) return
  useGift.setState({ notes: [...s.notes, 'finale'] })
  const run = () => {
    const spot = { x: DOOR_STAND.x, z: DOOR_STAND.z + 2.6, h: 1.5 }
    runtime.gather = { x: spot.x, z: spot.z, until: performance.now() + 40000 }
    runtime.player.set(spot.x, 0, spot.z + 1.6)
    runtime.playerYaw = Math.PI
    runtime.anna.x = spot.x
    runtime.anna.z = spot.z - 0.3
    fanfare()
    let i = 0
    const burst = () => {
      if (i++ > 16) return
      const a = Math.random() * Math.PI * 2
      const r = 3 + Math.random() * 5
      runtime.fx.push({ kind: 'funkeln', x: spot.x + Math.cos(a) * r, y: 3.5 + Math.random() * 3, z: spot.z + Math.sin(a) * r, n: 24, color: FIREWORK[i % FIREWORK.length] })
      chime([523, 784, 1046.5], 0.05, 0.08)
      window.setTimeout(burst, 500 + Math.random() * 400)
    }
    window.setTimeout(burst, 800)
    const pages = toPages(spiel.finale.rede.map((text, k) => ({ wer: 'anna', text, gefuehl: k === spiel.finale.rede.length - 1 ? 'herz' : 'lachen' }) as Line))
    film(pages, spot, {}, () => {
      fanfare()
      showCard({
        icon: 'medaille:gold',
        kicker: 'Siegerehrung',
        title: spiel.finale.titel,
        text: spiel.finale.text,
        onEnd: () => {
          bump('champion')
          earn(50)
          checkStamps()
          window.setTimeout(() => toast(spiel.finale.danach, 'herz'), 600)
        },
      })
    })
  }
  if (useGift.getState().scene !== 'island') {
    leaveRoom()
    window.setTimeout(run, 900)
  } else run()
}

/** Anna schenkt das nächste Werkzeug, wenn eins an der Reihe ist */
function offerToolGift(then?: () => void) {
  const gift = pendingToolGift()
  if (!gift) return false
  say(toPages([{ wer: 'anna', text: gift.text, gefuehl: 'herz' }]), annaFocus(), () => giveTool(gift.werkzeug, then))
  return true
}

// ---------------------------------------------------------------- Gießen, Pflanzen, Schütteln

function waterBed(b: Bed) {
  equip('giesskanne')
  startAct('giessen', 1500, b)
  pour()
  runtime.fx.push({ kind: 'wasser', x: b.x, y: 0, z: b.z, n: 14 })
  window.setTimeout(() => {
    const s = useGift.getState()
    if (s.beds.includes(b.id)) return
    useGift.setState({ beds: [...s.beds, b.id] })
    sparkle()
    runtime.fx.push({ kind: 'funkeln', x: b.x, y: 0.5, z: b.z, n: 10 })
    toast(`Das Beet blüht wieder (${s.beds.length + 1}/${beds.length})`, 'blume')
    checkStamps()
  }, 1150)
}

function workPlot(id: string) {
  const s = useGift.getState()
  const pl = plots.find((x) => x.id === id)
  if (!pl) return
  const stage = plotStage(s.plots[id])
  if (stage === 0) {
    if (!(s.bag.samen > 0)) return say([{ wer: 'erzaehler', text: 'Du hast keine Samen mehr. Schüttel ein paar Bäume!' }], null)
    const plant = (veg: boolean) => {
      equip('schaufel')
      startAct('graben', 1300, pl)
      thud()
      window.setTimeout(() => thud(1.2), 450)
      runtime.fx.push({ kind: 'erde', x: pl.x, y: 0.1, z: pl.z, n: 8 })
      window.setTimeout(() => {
        const st = useGift.getState()
        addItem('samen', -1, true)
        useGift.setState({ plots: { ...st.plots, [id]: { art: veg ? 10 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 5), t: Date.now(), w: 0 } } })
        pop(1.5)
        toast('Gepflanzt! Jetzt braucht es Wasser.', 'samen')
        bump('pflanzen')
      }, 1000)
    }
    // Blumen (blühen schnell, zum Verschenken) oder Gemüse (braucht länger, bringt mehr)
    const g = spiel.garten2
    return say(
      [
        {
          wer: 'erzaehler',
          text: g.frage,
          choices: [
            { text: g.blume, reply: [], run: () => plant(false) },
            { text: g.gemuese, reply: [], run: () => plant(true) },
          ],
        },
      ],
      { x: pl.x, z: pl.z, h: 0.8 },
    )
  }
  if (stage === 1) {
    equip('giesskanne')
    startAct('giessen', 1500, pl)
    pour()
    runtime.fx.push({ kind: 'wasser', x: pl.x, y: 0, z: pl.z, n: 12 })
    window.setTimeout(() => {
      const st = useGift.getState()
      const cur = st.plots[id]
      if (!cur) return
      useGift.setState({ plots: { ...st.plots, [id]: { ...cur, w: Date.now() } } })
      sparkle()
      toast('Gegossen. Schau später wieder vorbei!', 'giesskanne')
    }, 1150)
    return
  }
  if (stage === 4) {
    startAct('pfluecken', 700, pl)
    window.setTimeout(() => {
      const st = useGift.getState()
      const rest = { ...st.plots }
      delete rest[id]
      useGift.setState({ plots: rest })
      runtime.fx.push({ kind: 'funkeln', x: pl.x, y: 0.5, z: pl.z, n: 6 })
      pop(1.6)
      if (isVeg(st.plots[id]?.art)) {
        addItem('gemuese', 2)
        bump('ernte')
      } else {
        addItem('blume')
        bump('pfluecken')
      }
    }, 450)
  }
}

/** Äpfel wachsen nach (ms) */
const APPLE_MS = 8 * 60_000
export const hasApples = (t: Tree, shaken: Record<string, number>, now = Date.now()) => t.fruit && now - (shaken[t.id] ?? 0) > APPLE_MS

function dayOf(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function shakeTree(t: Tree) {
  const s = useGift.getState()
  startAct('schuetteln', 950, t)
  runtime.shake[t.id] = runtime.time
  rustle()
  runtime.fx.push({ kind: 'blatt', x: t.x, y: t.y + (t.pine ? 2.2 : 2.3) * t.s, z: t.z, n: 9, color: t.pine ? 0x4e9b6c : t.color })
  const last = s.shaken[t.id] ?? 0
  const mark = () => useGift.setState((st) => ({ shaken: { ...st.shaken, [t.id]: Date.now() } }))
  window.setTimeout(() => {
    bump('schuetteln')
    if (hasApples(t, s.shaken)) {
      mark()
      runtime.fx.push({ kind: 'apfel', x: t.x, y: t.y + 2.1 * t.s, z: t.z, n: 3 })
      window.setTimeout(() => thud(1.6), 380)
      window.setTimeout(() => {
        addItem('apfel', 3)
        bump('apfel', 3)
      }, 1100)
      return
    }
    if (t.note >= 0 && !s.notes.includes('z' + t.note)) {
      useGift.setState((st) => ({ notes: [...st.notes, 'z' + t.note] }))
      sparkle()
      startAct('freude', 1500)
      useGift.setState({
        card: { icon: 'zettel', kicker: 'Aus dem Baum gefallen', title: `Ein Zettel von ${spiel.anna.name}`, text: spiel.zettel[t.note] ?? '…', onEnd: checkStamps },
      })
      return
    }
    // sonst: einmal am Tag fällt vielleicht etwas herunter
    if (t.fruit || dayOf(last) === today()) return
    mark()
    const r = Math.random()
    if (r < 0.3) {
      pop(1.4)
      addItem('samen')
    }
  }, 480)
}

// ---------------------------------------------------------------- Schenken

/** Kann er Anna gerade etwas geben? */
export const annaNear = () => useGift.getState().scene === 'island' && dist(runtime.anna, runtime.player) < 4.2

export function giveToAnna(item: string) {
  const s = useGift.getState()
  if (!(s.bag[item] > 0) || !THINGS[item]?.gift || !annaNear()) return
  useGift.setState({ bagOpen: false })
  addItem(item, -1, true)
  startAct('geben', 1200, runtime.anna)
  const key = item.startsWith('fisch:') ? 'fisch' : item
  const w = wishHit('gib', key)
  const text = w ? w.danke : (spiel.danke[key] ?? spiel.danke.sonst)
  window.setTimeout(() => {
    chime([659.3, 880, 1318.5], 0.1, 0.1)
    say(toPages([{ wer: 'anna', text, gefuehl: item === 'stiefel' ? 'lachen' : 'herz' }]), annaFocus(), () => bump('schenken'))
  }, 500)
}

export function closeLetter() {
  pop(1.1)
  useGift.setState({ letter: null, stage: 'weg' })
}

/** kleines Herz am Wegesrand eingesammelt */
export function collectHeart(id: string) {
  const s = useGift.getState()
  if (s.hearts.includes(id)) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, id]
  const after = levelInfo(s.done.length, hearts.length).level
  chime([880, 1174.7, 1568], 0.07, 0.1)
  useGift.setState({ hearts, heartBump: s.heartBump + 1 })
  if (after > before && !busy(s)) useGift.setState({ reward: { levelUp: spiel.levels[after], text: 'Stern gefunden', neu: duoAt(after) } })
}

// ---------------------------------------------------------------- Haus

function swapScene(apply: () => void) {
  const quick = useGift.getState().settings.reducedMotion
  pop(0.7)
  useGift.setState({ fade: true })
  window.setTimeout(
    () => {
      apply()
      runtime.target = null
      runtime.pending = null
      runtime.speed = 0
      window.setTimeout(() => useGift.setState({ fade: false }), 160)
    },
    quick ? 60 : 330,
  )
}

/** Ein Haus betreten: 'home' oder die Kennung eines Ortes */
function enterRoom(room: string) {
  runtime.handInHand = false
  const site = siteById.get(room)
  swapScene(() => {
    worldState.interior = true
    worldState.room = site ? site.q.room : 'home'
    runtime.returnTo = site ? { x: site.stand.x, z: site.stand.z, yaw: site.rot } : { x: 0, z: 4.4, yaw: 0 }
    runtime.player.set(HOME_SPAWN.x, 0, HOME_SPAWN.z)
    runtime.playerYaw = Math.PI
    useGift.setState({ scene: 'home', room })
  })
}

/** Treppe: in ein anderes Stockwerk des Zuhauses */
function goFloor(to: string) {
  crewHome(false)
  const from = useGift.getState().room
  const st = STAIRS.find((x) => x.room === from && x.to === to)
  if (!st) return
  swapScene(() => {
    worldState.room = to
    runtime.player.set(HOME.x + st.arrive[0], 0, HOME.z + st.arrive[1])
    runtime.playerYaw = to === 'home' || st.arrive[1] > 1 ? Math.PI : 0
    useGift.setState({ room: to })
  })
  bump('treppe')
}

/** Papas Werkbank: die Bastelliste aufmachen */
function openWorkshop() {
  const s = useGift.getState()
  if (!s.notes.includes('bastel')) {
    useGift.setState({ notes: [...s.notes, 'bastel'] })
    const at = runtime.npcs.papa
    return film(toPages(spiel.bastel.intro), at ? { x: at.x, z: at.z, h: 2 } : { x: HOME.x + 8.3, z: HOME.z - 1.7, h: 1.3 }, { anna: false }, () => useGift.setState({ bastelOpen: true }))
  }
  useGift.setState({ bastelOpen: true })
}

function leaveRoom() {
  swapScene(() => {
    worldState.interior = false
    const r = runtime.returnTo
    runtime.player.set(r.x, 0, r.z)
    runtime.playerYaw = r.yaw
    runtime.camYaw = r.yaw + Math.PI
    useGift.setState({ scene: 'island' })
  })
}

// ---------------------------------------------------------------- Führung

/** Wohin soll er gerade laufen? */
export function missionTarget(): Vec | null {
  const s = useGift.getState()
  if (s.scene !== 'island') return null
  if (s.stage === 'intro') return { x: runtime.anna.x, z: runtime.anna.z }
  // sie ruft ihn: die Herzen führen zu ihr
  if (s.stage === 'brief' && s.call) return { x: runtime.anna.x, z: runtime.anna.z }
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) return siteById.get(ch.id)!.stand
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) {
    // die Erinnerungen der Reihe nach, so wie es damals war; liegt die nächste im Haus, dann zur Tür
    const m = memorySpots.find((x) => x.site.id === search.id && !s.hearts.includes(x.key))
    return m ? (m.home ? DOOR_STAND : m.inside ? m.site.stand : m) : null
  }
  return null
}

export function missionText(s = useGift.getState()): string {
  const search = searchChapter(s)
  if (s.scene === 'home') {
    if (s.stage === 'suche' && search && leftHere(search, s).length) return leftHere(search, s).length > 1 ? 'Hier drin warten Erinnerungen' : 'Hier drin wartet eine Erinnerung'
    if (s.stage === 'weg') return `Geh hinaus: ${spiel.anna.name} wartet draußen`
    if (s.stage === 'brief' && s.call) return spiel.pause.klopfen
    return isHomeRoom(s.room) ? 'Unser Zuhause' : (chapterById.get(s.room)?.ort ?? '')
  }
  if (s.stage === 'suche' && search) return `${search.ort}: ${foundIn(search, s.hearts)} von ${memoriesOf(search).length} Erinnerungen`
  if (s.stage === 'intro') return s.tour ? spiel.rundgang.ziel : `${spiel.anna.name} wartet am Steg auf dich`
  if (s.stage === 'brief') return s.call ? `${spiel.anna.name} sucht dich` : 'Freie Zeit'
  if (s.stage === 'weg') return `Folge den Sternen zu ${spiel.anna.name}`
  return 'Lauf herum, wie du magst'
}

/** Erinnerungen der laufenden Suche, die in dem Raum liegen, in dem er gerade steht */
function leftHere(search: Chapter, s = useGift.getState()) {
  return memoriesOf(search).filter((m) => !s.hearts.includes(memKey(m.id)) && (m.zuhause ? s.room === (HOME_ROOM_OF[m.platz] ?? 'home') : !!m.innen && s.room === search.id))
}

/** kurzer Hinweis unter dem Ziel: was genau ist als Nächstes zu tun? */
export function missionHint(s = useGift.getState()): string {
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) {
    const left = memoriesOf(search).filter((m) => !s.hearts.includes(memKey(m.id)))
    if (s.scene === 'home') {
      if (leftHere(search, s).length) return 'Schau dich um, was funkelt'
      // in einem anderen Stockwerk: sag ihm, wohin
      const rooms = left.filter((m) => m.zuhause).map((m) => HOME_ROOM_OF[m.platz] ?? 'home')
      if (rooms.includes('og2')) return s.room === 'home' ? 'Die Treppe hoch, bis ganz oben in dein Zimmer' : 'Noch eine Treppe hoch, in dein Zimmer'
      if (rooms.includes('og1')) return s.room === 'home' ? 'Die Treppe hoch, ins Schlafzimmer' : 'Die Treppe runter, ins Schlafzimmer'
      if (rooms.includes('home')) return 'Die Treppe runter, ins Wohnzimmer'
      return 'Draußen geht es weiter'
    }
    if (left.length && left.every((m) => m.zuhause)) return left.length === 1 ? 'Die letzte wartet bei uns zu Hause' : 'Der Rest wartet bei uns zu Hause'
    if (left.length && left.every((m) => m.innen || m.zuhause)) return left.every((m) => m.innen) && left.length === 1 ? 'Die letzte ist im Haus: geh durch die Tür' : 'Im Haus wartet noch etwas: geh durch die Tür'
    if (left.length === 1) return `Es fehlt noch: ${left[0].titel}`
    return `Als Nächstes: ${left[0].titel}`
  }
  if (s.stage === 'weg') return s.scene === 'home' ? '' : 'Sie läuft voraus und wartet am Haus'
  if (s.stage === 'brief') return s.call ? 'Sie winkt dir: tippe sie an' : `Lust auf mehr? Sprich ${spiel.anna.name} an`
  if (s.stage === 'intro') return s.tour ? spiel.rundgang.tipp : 'Tippe dorthin, wo du hinlaufen willst'
  return ''
}

/** „nach München“, aber „zum Kollersee“ */
const ZUM: Record<string, string> = { Kollersee: 'zum Kollersee', Marktplatz: 'zum Marktplatz', 'Botanischer Garten': 'in den botanischen Garten' }
const zuOrt = (ort: string) => ZUM[ort] ?? `nach ${ort}`

export interface MissionStep {
  text: string
  done: boolean
  /** das ist gerade dran */
  now: boolean
  items?: { text: string; done: boolean; tag?: string }[]
}
/** Die laufende Mission als klare Abfolge von Schritten */
export function missionSteps(s = useGift.getState()): { title: string; steps: MissionStep[]; finished: { ort: string; info: string }[] } {
  const finished = chapters
    .filter((c) => s.done.includes(c.id) && foundIn(c, s.hearts) >= memoriesOf(c).length)
    .map((c) => ({ ort: c.ort, info: memoriesOf(c).length ? `${memoriesOf(c).length} von ${memoriesOf(c).length} Erinnerungen` : 'besucht' }))
  if (s.stage === 'intro')
    return {
      title: 'Ankommen',
      steps: [
        { text: `Sprich mit ${spiel.anna.name} am Steg`, done: !!s.tour, now: !s.tour },
        { text: spiel.rundgang.schritt, done: false, now: !!s.tour },
      ],
      finished,
    }
  const ch = (s.stage === 'suche' ? searchChapter(s) : null) ?? currentChapter(s)
  if (!ch) return { title: 'Alles geschafft', steps: [{ text: 'Lauf herum, wie du magst: Sterne, Fundstücke und Sticker warten', done: false, now: true }], finished }
  const mems = memoriesOf(ch)
  const arrived = s.done.includes(ch.id)
  const steps: MissionStep[] = [
    { text: `${spiel.anna.name} ansprechen und ihren Brief lesen`, done: s.stage !== 'brief', now: s.stage === 'brief' },
    { text: `Mit ${spiel.anna.name} ${zuOrt(ch.ort)} laufen und ihr zuhören`, done: arrived, now: s.stage === 'weg' },
  ]
  if (mems.length)
    steps.push({
      text: `Erinnerungen finden (${foundIn(ch, s.hearts)} von ${mems.length})`,
      done: foundIn(ch, s.hearts) >= mems.length,
      now: s.stage === 'suche',
      items: mems.map((m) => ({ text: m.titel, done: s.hearts.includes(memKey(m.id)), tag: m.zuhause ? 'zu Hause' : m.innen ? 'im Haus' : undefined })),
    })
  if (mems.length) steps.push({ text: `${ch.ort} abschließen: danach ist freie Zeit`, done: false, now: false })
  return { title: ch.ort, steps, finished }
}

// ---------------------------------------------------------------- Kleinigkeiten in den Vierteln

/** an einer Kulisse etwas tun: kurze Bewegung, Funkeln, ein Satz */
function doQuarterThing(key: string) {
  const [siteId, kind] = key.split(':')
  const site = siteById.get(siteId)
  const d = site && (spiel.viertel[site.chapter.haus] ?? []).find((x) => x.an === kind)
  const pc = site && pieces.find((x) => x.site === site && x.kind === kind)
  if (!d || !pc || runtime.act) return
  startAct(d.akt as Act, 1100, pc)
  pop(1.2)
  runtime.fx.push({ kind: 'funkeln', x: pc.x, y: 0.9 + pc.h * 0.4, z: pc.z, n: 6 })
  bump('kleinigkeit')
  bump('vd:' + key)
  window.setTimeout(() => say([{ wer: 'erzaehler', text: nextLine('vd:' + key, d.saetze) }], { x: pc.x, z: pc.z, h: Math.max(0.8, pc.h * 0.6) }), 650)
}

// ---------------------------------------------------------------- Mama und Papa

const familyFocus = (who: 'mama' | 'papa') => {
  const n = runtime.npcs[who]
  return n ? { x: n.x, z: n.z, h: 2 } : { x: runtime.player.x, z: runtime.player.z, h: 2 }
}

/** bei Mama oder Papa: die Auswahl aufmachen (beim ersten Mal erst Hallo sagen) */
function openFamily(who: 'mama' | 'papa') {
  const s = useGift.getState()
  const n = s.counts['rede:' + who] ?? 0
  const p = personById.get(who)
  bump('hallo')
  // Papa wartet am Steg: kurz reden, dann einsteigen
  if (who === 'papa' && runtime.crew === 'papa' && s.scene === 'island') {
    useGift.setState({ counts: { ...useGift.getState().counts, ['rede:papa']: n + 1 } })
    return film(toPages(nextOf('papaSteg', spiel.familie.papa.bootAnSteg)), familyFocus(who), { anna: false })
  }
  if (n === 0 && p) {
    useGift.setState({ counts: { ...s.counts, ['rede:' + who]: 1 } })
    const hello = toPages([{ wer: who, text: p.hallo[0], gefuehl: 'lachen' }])
    hello[0].tag = `${p.name} · ${p.rolle}`
    return film(hello, familyFocus(who), { anna: false }, () => useGift.setState({ familyOpen: who }))
  }
  useGift.setState({ familyOpen: who })
}

/** was Aron mit Mama oder Papa macht */
export function familyAct(who: 'mama' | 'papa', action: string) {
  const s = useGift.getState()
  useGift.setState({ familyOpen: null, counts: { ...s.counts, ['rede:' + who]: (s.counts['rede:' + who] ?? 0) + 1 } })
  pop(1.3)
  const focus = familyFocus(who)
  const f = spiel.familie
  bump('familie:' + who + ':' + action)
  if (action === 'reden') {
    const lines = who === 'mama' ? f.mama.reden : f.papa.reden
    return film(toPages(nextOf('reden:' + who, lines)), focus, { anna: false })
  }
  if (who === 'mama') {
    if (action === 'hausaufgaben') return film(toPages(f.mama.hausaufgaben), focus, { anna: false }, () => playGame('rechnen', focus, undefined, undefined))
    if (action === 'vorlesen') return film(toPages(nextOf('vorlesen', f.mama.geschichten)), focus, { anna: false }, () => bump('vorlesen'))
    if (action === 'kuscheln') {
      startAct('umarmen', 2600, focus)
      chime([523.3, 659.3, 784], 0.14, 0.08)
      runtime.fx.push({ kind: 'funkeln', x: focus.x, y: 2.0, z: focus.z, n: 8, color: 0xff9db0 })
      return film(toPages(f.mama.kuscheln), focus, { anna: false }, () => bump('kuscheln'))
    }
  }
  if (who === 'papa') {
    if (action === 'basteln') return openWorkshop()
    if (action === 'witz') return film(toPages(nextOf('witz', f.papa.witze)), focus, { anna: false }, () => {
      startAct('freude', 1200)
      bump('witz')
    })
    if (action === 'boot') {
      if (runtime.crew === 'papa') return
      return film(toPages(f.papa.boot), focus, { anna: false }, () => {
        runtime.crew = 'papa'
        toast(f.papa.bootWartet, 'boot')
      })
    }
  }
}

/** Papa geht wieder in die Garage (wenn Aron ins Haus geht oder das Boot zurück am Steg liegt) */
export function crewHome(sayIt = true) {
  if (!runtime.crew) return
  runtime.crew = null
  if (sayIt) toast(spiel.familie.papa.bootEnde, 'boot')
}
