/** The Common Yard. The Rust snapshot contains every price and work report. */
export type TownBuilding = "garden" | "yard" | "forge" | "depot" | "school" | "loft" | "belfry"
export type TownTech = "irrigation" | "clockwork" | "apprenticeship" | "reflectors"
export type TownStatus =
  | "empty"
  | "exposed"
  | "paused"
  | "housing"
  | "vacant"
  | "resting"
  | "missing"
  | "full"
  | "running"
export type TownCommand =
  | { build: { lot: number; kind: TownBuilding } }
  | { improve: number }
  | { remove: number }
  | { pause: number }
  | { automate: number }
  | { move: { source: number; target: number } }
  | { assign: { person: number; lot: number | null } }
  | "invite"
  | "pack"
  | "festival"
  | "record"
  | { train: number }
  | { succeed: number }
  | { help: number }
  | { study: TownTech }
  | { vote: { question: number; first: boolean } }

export interface TownCost {
  bass: number
  chorus: number
  food: number
  scrap: number
  gears: number
  notes: number
  supplies: number
}

export interface TownQuote {
  command: TownCommand
  cost: TownCost
  affordable: boolean
}

export interface TownSite {
  kind: TownBuilding | null
  level: number
  automated: boolean
  paused: boolean
  ring: number
  status: TownStatus
  linked: boolean
  output: number
}

export interface TownResident {
  generation: number
  affinity: TownBuilding | null
  post: number | null
  skill: number
  hunger: number
  fatigue: number
}

export interface Town {
  sites: TownSite[]
  residents: TownResident[]
  supplies: number
  food: number
  scrap: number
  gears: number
  notes: number
  trust: number
  shifts: number
  progress: number
  cooldown: number
  tech: TownTech[]
  votes: boolean[]
  lineages: number[]
  quotes: TownQuote[]
  plans: { kind: TownBuilding; cost: TownCost; affordable: boolean }[]
  beds: number
  shiftSeconds: number
  nextVote: number
}
