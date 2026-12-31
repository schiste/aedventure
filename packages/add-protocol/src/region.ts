import type { WorldEntity } from "./index"
import type { TownCreed, TownPolitics } from "./town"
/** Numeric stop indices are stable save IDs, in the order of REGION_PLACES. */
export type RegionPolicy = "hold" | "trade" | "expand" | "march"
export type RegionHolder = "free" | "studio" | "relay" | "ally" | "rebel"
export type RegionGoods = "none" | "supplies" | "bass" | "chorus"
export type RegionAction = "survey" | "settle" | "fortify" | "charter" | "envoy" | "exchange" | "strike"
export type RegionCommand =
  | { [K in RegionAction]: Record<K, number> }[RegionAction]
  | { policy: RegionPolicy }
  | { target: number | null }
  | { budget: number }
  | { reserve: number }
  | { branch: RegionBranchCommand }

export interface RegionOffer {
  command: RegionCommand
  bass: number
  supplies: number
  memory: number
}
export interface RegionSite {
  cell: number | null
  protected: boolean
  path: number[]
  charted: boolean
  holder: RegionHolder
  authority?: WorldEntity
  rank: number
  connected: boolean
  adjacent: boolean
  goods: RegionGoods
  offers: RegionOffer[]
  branch?: RegionBranch
}
export interface RegionDispatch {
  turn: number
  site: number
  event:
    | "chart"
    | "found"
    | "guard"
    | "pact"
    | "truce"
    | "parley"
    | "deal"
    | "siege"
    | "capture"
    | "mutiny"
    | "breach"
    | "patrol"
    | "parcel"
    | "archive"
    | "daughter"
}
export interface Region {
  sites: RegionSite[]
  routes: [number, number][]
  founded: boolean
  /** Shared-evidence household mandate; this is a small trade benefit. */
  mandate: boolean
  policy: RegionPolicy
  target: number | null
  reserve: number
  turn: number
  progress: number
  budget: number
  pressure: number
  dispatches: RegionDispatch[]
  pending?: RegionFounding[]
  delegation?: RegionDelegation
}

export type RegionOrigin = "loft" | "bell" | "ballot" | "charter" | "mutiny" | "daughter"
export type RegionNeed = "bread" | "roof" | "letter"
export type RegionHold =
  | "road"
  | "full"
  | "packs"
  | "reserve"
  | "stores"
  | "trade"
  | "target"
  | "march"
  | "busy"
  | "occupation"
  | "envoy"
export type RegionEnd = "done" | "cancel" | "road" | "reserves" | "stores" | "changed"
export interface RegionSeal {
  site: number
  serial: number
  delivered: number
  credit: number
  holder: RegionHolder
  rank: number
  reserve: number
}
export interface RegionNeighbour {
  site: number
  rank: number
}
export interface RegionParcel {
  supplies: number
  food: number
  scrap: number
  notes: number
}
export type RegionBranchCommand =
  | { help: RegionSeal }
  | { delegate: { seal: RegionSeal; away: boolean } }
  | { archive: RegionSeal }
  | { reinforce: { seal: RegionSeal; neighbour: RegionNeighbour } }
  | { sponsor: { seal: RegionSeal; neighbour: RegionNeighbour } }
export interface RegionLetter {
  seal: RegionSeal
  need: RegionNeed
  price: RegionParcel
  hold: RegionHold | null
  total: RegionParcel
  blocked: RegionHold | null
  reinforce: RegionNeighbour[]
  sponsor: RegionNeighbour[]
}
export interface RegionDelegation {
  seal: RegionSeal
  away: boolean
  total: number
  sent: number
  offline: number
  began: number
  last: number
  paid: RegionParcel
  limit: RegionParcel
  truce: boolean
  stop: RegionEnd | null
}
export interface RegionFounding {
  duo?: [string, string]
  ally: boolean
  cause: RegionOrigin
  signer: {
    household: number
    generation: number
    kin: string
    creed: TownCreed
    politics: TownPolitics
  } | null
}
export interface RegionBranch {
  origin: RegionFounding
  arrivals?: [number, RegionFounding][]
  lineage: number[]
  formed: number
  serial: number
  rebellions: number
  deals: number
  talks: number
  raids: number
  delivered: number
  credit: number
  records: number
  labour: number
  daughters: number
  letter: RegionLetter | null
}
