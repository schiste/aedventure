import type { RehearsalAuthor, TownPractice } from "./town-learning"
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
  | { governor: GovernorCommand }
  | { network: RegionNetworkCommand }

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
  statute?: [reason: number, turn: number, deliveries: number]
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
    | "appointed"
    | "empowered"
    | "limited"
    | "awayBallot"
    | "assembly"
    | "awayAssembly"
    | "dance"
    | "petition"
    | "ballot"
    | "renewed"
    | "kitchen"
    | "school"
    | "resettle"
    | "hearing"
    | "recall"
    | "secession"
    | "lesson"
    | "scout"
    | "claim"
    | "corridor"
    | "convoy"
    | "withdraw"
    | "station"
    | "embargo"
    | "federation"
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
  candidates?: GovernorCandidate[]
  governor?: RelayGovernor
  network?: RegionNetwork
}

export type RegionNetworkAction =
  | "scout" | "claim" | "found" | "treaty" | "convoy" | "research" | "guard" | "neutral" | "allied"
  | "federate" | "support" | "spy" | "sanction" | "lift"
export type RegionTactic =
  | "take" | "delegate" | "move" | "hold" | "screen" | "column" | "defend" | "focus" | "rally" | "retreat"
export type RegionMember = [household: number, generation: number]
export type RegionNetworkCommand =
  | { start: { site: number; seal: number; action: RegionNetworkAction; member: RegionMember; away: boolean } }
  | { order: { site: number; seal: number; stance: RegionTactic } }
export interface RegionNetworkOffer {
  action: RegionNetworkAction
  price: number
  turns: number
}
export interface RegionNetworkJob {
  site: number
  seal: number
  action: RegionNetworkAction
  member: RegionMember
  price: number
  left: number
  expiry: number
  away: boolean
  front?: {
    live: boolean
    elapsed: number
    position: number
    guard: number
    threat: number
    screen: boolean
    stance: RegionTactic
  }
}
export interface RegionNetwork {
  places: {
    seen: number | null
    claim: boolean
    blocked: boolean
    passage: number
    stores: number
    studied: boolean
    embargo: number
  }[]
  jobs: RegionNetworkJob[]
  seal: number
  returned: number
  stations: ("neutral" | "allied")[]
  offers?: RegionNetworkOffer[][]
  residents?: RegionMember[]
}

export type RegionOrigin = "loft" | "bell" | "ballot" | "charter" | "mutiny" | "daughter" | "governor"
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
  | { resettle: [RegionSeal, RehearsalAuthor] }
  | { delegate: { seal: RegionSeal; away: boolean } }
  | { archive: RegionSeal }
  | { reinforce: { seal: RegionSeal; neighbour: RegionNeighbour } }
  | { sponsor: { seal: RegionSeal; neighbour: RegionNeighbour } }
export interface RegionLetter {
  applicant?: RehearsalAuthor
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
  methods: number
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
  teacher?: {
    key: RehearsalAuthor
    practice: TownPractice
    turn: number
    dissident: boolean
    method: number
    pupil: RehearsalAuthor | null
  }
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
  methods: number
  labour: number
  daughters: number
  letter: RegionLetter | null
}

export type GovernorAction = "empower" | "hear" | "limit" | "recall" | { ballot: { away: boolean } } | { amend: { away: boolean } }
export type GovernorCommand =
  | { appoint: { site: number; household: number; generation: number } }
  | { order: { site: number; serial: number; action: GovernorAction } }

export interface GovernorCandidate {
  signer: NonNullable<RegionFounding["signer"]>
  skill: number
  ambition: number
}
export interface RelayGovernor extends GovernorCandidate {
  serial: number
  site: number
  stage: "supervised" | "free" | "dance" | "petition" | "vote"
  turns: number
  loyalty: number
  motion: number
  bonus: number
  away: boolean
  heard: number | null
}
