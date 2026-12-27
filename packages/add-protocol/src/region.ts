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
  rank: number
  connected: boolean
  adjacent: boolean
  goods: RegionGoods
  offers: RegionOffer[]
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
}
export interface Region {
  sites: RegionSite[]
  routes: [number, number][]
  founded: boolean
  policy: RegionPolicy
  target: number | null
  reserve: number
  turn: number
  progress: number
  budget: number
  pressure: number
  dispatches: RegionDispatch[]
}
