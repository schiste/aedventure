/** A campaign side expedition. Positions use row-major indices on a 9 × 7 grid. */
export type GalleryRoute = "cellar" | "garden" | "piaf" | "refuge" | "echo"
export type OutpostRoute = "faluns" | "beauval" | "quay"
export type DepthsRoute = "drift" | "bells" | "well" | GalleryRoute | OutpostRoute
export type DepthsGear =
  | "mallet"
  | "cloak"
  | "flask"
  | "cork"
  | "spore"
  | "needle"
  | "chalk"
  | "muffler"
  | "shell"
  | "whistle"
  | "ticket"
export type DepthsFind = "ordinary" | "hidden" | "decide" | "packed" | "spent"
export type DepthsTile =
  | "wall"
  | "floor"
  | "fork"
  | "gate"
  | "cache"
  | "spring"
  | "trap"
  | "rat"
  | "bat"
  | "open"
  | "niche"
  | "ratroach"
  | "reverb"
  | "glass"
  | "spores"
  | "rubble"
  | "lemur"
  | "panda"
  | "audit"
export type DepthsSubject =
  | "chitin"
  | "hare"
  | "lemur"
  | "leopard"
  | "panda"
  | "piranha"
  | "guardian"
  | "bouche"
  | "curator"
  | "porter"
  | "parrot"
  | "vulture"
export type DepthsStudy =
  | "open"
  | "close"
  | "watch"
  | "commit"
  | "strike"
  | "press"
  | "slip"
  | "bandage"
  | "glue"
  | "cut"
export type DepthsHit = "quiet" | "miss" | "block" | "light" | "major" | "critical" | "dodge"

export interface DepthsContest {
  profile: {
    majors: number
    lightPerMajor: number
    armour: number
    tempo: number
    crit: number
    load: number
    cadence: number[]
    alarm: number[]
  }
  seed: number
  turn: number
  foeWounds: number
  foePlate: number
  wounds: number
  load: number
  plate: number
  plateMax: number
  hit: number
  heavy: number
  crit: number
  danger: number
  bandages: number
  glues: number
  glueAmount: number
  power: number
  cooldown: number
  charges: number
  wait: number
  slips: number
  alarm: boolean
  next: number
  dealt: DepthsHit
  received: DepthsHit
}

export interface DepthsTrace {
  at: number
  subject: DepthsSubject
  phase: "clue" | "inspect" | "contest" | "report" | "closed"
  pages: number
  payment: DepthsGear | null
  encounter: DepthsContest | null
  sounding: number
  spring: number
}

export type WildFamily =
  | "burrow"
  | "roots"
  | "pipes"
  | "quarry"
  | "reed"
  | "cove"
  | "press"
  | "ferry"
  | "span"
  | "relay"
export interface Wilderness {
  at: number
  family: WildFamily
  surveyed: boolean
  searched: boolean
  risk: number
  item: string
  hasKey: boolean
  spare: boolean
  skill: "tempo" | "stamina" | "theory"
  rank: number
  unlocked: boolean
  returns: number
  cover: number
  road: boolean
  river: boolean
}
export interface WildRun {
  site: Wilderness
  quiet: boolean
  noise: number
  cover: number
  passes: number
}
export interface WildLog {
  tools: WildFamily[]
  returns: Partial<Record<number, number>>
  last?: WildFamily | null
  place?: number | null
}
export type BresmeStop = "threshold" | "cistern" | "gallery" | "archive"
export type AiguilleCase = "mistake" | "checked" | "promised" | "lesson" | "delivered"
export type DepthsCommand =
  | { aiguille: "claim" | "check" | "teach" | "promise" | "cancel" }
  | { help: BresmeStop }
  | { scout: { at: number; quiet: boolean } }
  | "hide"
  | { trace: DepthsStudy }
  | { annotate: DepthsSubject }
  | { enter: DepthsRoute }
  | { equip: DepthsGear }
  | { move: number }
  | "strike"
  | "guard"
  | "burst"
  | "heal"
  | "sound"
  | "auto"
  | "manual"
  | "withdraw"
  | "bank"
  | "deeper"
  | "seek"
  | "pack"
  | "use"
export type DepthsNote =
  | "skirt"
  | "hide"
  | "arrive"
  | "fork"
  | "cache"
  | "spring"
  | "trap"
  | "ambush"
  | "strike"
  | "guard"
  | "burst"
  | "heal"
  | "sound"
  | "kill"
  | "clear"
  | "locked"
  | "niche"
  | "packed"
  | "spent"
  | "glass"
  | "spores"
  | "rubble"

export interface DepthsFight {
  kind: "rat" | "bat" | "gate" | "ratroach" | "reverb" | "lemur" | "panda" | "audit"
  hp: number
  maxHp: number
  round: number
  incoming: number
}

export interface DepthsRun {
  route: DepthsRoute
  seed: number
  depth: number
  board: DepthsTile[]
  seen: boolean[]
  trail: boolean[]
  position: number
  hp: number
  maxHp: number
  attack: number
  focus: number
  tonics: number
  fork: boolean
  haul: number
  fight: DepthsFight | null
  auto: boolean
  elapsed: number
  note: DepthsNote
  dealt: number
  taken: number
  prize: DepthsGear
  find: DepthsFind
  seeking: boolean
  burstBonus: number
  guardBonus: number
  lightBonus: number
  focusBonus: number
  riposteBonus: number
  recoveryBonus: number
  gateBonus: number
  decoy: boolean
  trace: DepthsTrace | null
  wild?: WildRun
  inPlace: boolean
  duty?: BresmeStop
}

export interface Depths {
  attempts: number
  clears: number
  best: number
  relics: Record<DepthsGear, number>
  equipped: DepthsGear | null
  run: DepthsRun | null
  result: "none" | "bank" | "withdraw" | "defeat" | "scar"
  lastHaul: number
  lastPrize: DepthsGear | null
  lastSupplies: number
  lastWounds: number
  lastNotes: number
  lastRoute: DepthsRoute | null
  lastDuty?: BresmeStop
  wild?: WildLog
  replies?: Partial<Record<BresmeStop, number>>
  aiguille?: AiguilleCase
  archive: Partial<Record<DepthsSubject, number>>
  lastSubject: DepthsSubject | null
}
