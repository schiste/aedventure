import type { Dossier, InvestigationCommand, ReadingOffer } from "./investigations"
export * from "./investigations"

/** Ordinal in the fixed 240 × 160 survey, separate from the Studio's 127 indices. */
export type FieldLesson = "sustain" | "tempo" | "theory"
export type FieldWork = "investigate" | "explore" | "rest" | "harvest" | "trace" | "lift"
export type WalkingOrder =
  | { preview: { at: number; path: number[]; length: number } }
  | { go: { at: number; night: boolean } }
  | { arrive: { from: number; to: number; second: boolean } }
  | "halt"
  | { answer: { at: number; help: boolean } }
export type FrontierCommand =
  | { read: { at: number; page: number } }
  | { incident: { at: number; issue: number; epoch: number; help: boolean } }
  | { elect: { crank: boolean } }
  | { drill: { round: number; backup: boolean } }
  | { recover: { side: number } }
export interface FrontierBook {
  pages: number
  keeperReturn: boolean
  disc: boolean
  guardian: boolean | null
  wear: [number, number]
  backups: number
  drill: number
  colony: { bridge: boolean; animals: [number, number]; fed: boolean[]; births: number; migrated: number; queued: number; visit: [number, number] | null } | null
}
export interface FrontierOffer {
  available: number
  affordable: number
  home: boolean
  issue: number | null
  epoch: number
  recover: boolean
  copyCost: number
  recutCost: number
}
export type HorizonCommand =
  | { frontier: FrontierCommand }
  | { soundcheck: import("./index").RoomTake }
  | { itinerary: WalkingOrder }
  | { step: { from: number; to: number; limit: boolean } }
  | { start: { at: number; work: FieldWork } }
  | { answer: { at: number; choice: number } }
  | { resolve: { at: number; face: boolean } }
  | { train: FieldLesson }
  | { inquiry: InvestigationCommand }
  | { mark: { at: number; destination: number | null } }
  | { local: { at: number; from: number; to: number; limit: boolean } }
  | { search: { at: number; section: number } }
  | { rescue: { at: number } }
  | { abandon: { at: number } }

export interface FieldEntry {
  cell: number
  visits: number
  disturbances: number
  traveller: boolean
  surveyed: boolean
  searched: boolean
  settled: boolean
  solved: boolean
  attempts: number
  taken: number
  grade: number
  last: number
  stores: number
  finds: number[]
}
export interface Horizon {
  walk?: {
    start: number
    path: number[]
    index: number
    roads: number
    active: boolean
    night: boolean
    away: number
    pause: "spokes" | "sack" | "wind" | "ferryman" | "hide" | "chorus" | null
    second: boolean
    halt: boolean
    load: number
    seconds: number
  }
  receipt?: {
    start: number
    end: number
    count: number
    away: number
    reason: "waymark" | "cancelled" | "protection" | "encounter" | "gate"
  }
  trail: number[]
  destination?: number | null
  addresses?: number[]
  section?: number | null
  records: FieldEntry[]
  archive?: { at: number; series: number }[]
  task?: { at: number; work: FieldWork; total: number; left: number } | null
  encounter?: number | null
  diverted: boolean
  packs: number
  notes: number
  tempo: number
  theory: number
  stamina: number
  beaten: number
  discoveries: number
  legs: number
  frontier?: FrontierBook
  dossier?: Dossier
}
export interface HorizonStep {
  to: number
  limit: boolean
  allowed: boolean
  road: boolean
  river: boolean
  flooded?: boolean
  seconds: number
  load: number
}
export type Weather = "clear" | "rain" | "downpour" | "fog" | "wind" | "heat" | "frost" | "snow" | "storm"
export interface Forecast {
  year: number
  season: "spring" | "summer" | "autumn" | "winter"
  day: number
  hour: number
  daylight: boolean
  weather: Weather
  next: Weather
  changesIn: number
}
export interface HorizonOffer {
  forecast: Forecast
  harvestCap: number
  at: number
  outside: boolean
  steps: HorizonStep[]
  work: { work: FieldWork; seconds: number; cost: number }[]
  record: FieldEntry
  stock: number
  harvestGrade: number
  puzzle?: number | null
  hazard: number
  rescue?: number | null
  levelCost: number
  canMarch: boolean
  find?: {
    series: number
    number: number | null
    total: number
    slot: import("./equipment").PieceSlot
    lesson: FieldLesson
    locked: boolean
    stage: number
  }
  frontier?: FrontierOffer
  reading?: ReadingOffer
  wilderness?: import("./depths").Wilderness
  district?: {
    here: number
    water: number[]
    sites: number[]
    paths: ({ limit: boolean; allowed: boolean; seconds: number; load: number; path: number[] } | null)[]
  } | null
}
