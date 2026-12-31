import type { TownNotebook, TownPractice, RehearsalOrder } from "./town-learning"
export * from "./town-learning"
import type { ExpeditionReportSnapshot } from "./index"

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
  | { rehearse: RehearsalOrder }
  | { build: { lot: number; kind: TownBuilding } }
  | { improve: number }
  | { remove: number }
  | { pause: number }
  | { automate: number }
  | { move: { source: number; target: number } }
  | { assign: { person: number; generation: number; lot: number | null } }
  | { evening: TownEveningOrder }
  | { dispatch: TownDispatchOrder }
  | { crew: TownCrewOrder }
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
  escort: boolean
  exposure: number
  practice: TownPractice
  generation: number
  affinity: TownBuilding | null
  post: number | null
  skill: number
  hunger: number
  fatigue: number
  shiftsWorked: number
  disclosed: boolean
}

export type TownProject = "drill" | "stylus" | "ballot"
export interface TownPlan {
  project: TownProject
  duo: [number, number]
}
export type TownEveningOrder =
  | { plan: TownPlan }
  | { start: TownPlan }
  | "cue"
  | { repeat: number }
  | { branch: boolean }

export type TownCreed = "piaf" | "brassens" | "trenet" | "brel" | "lectromusic"
export type TownPolitics = "neutral" | "opener" | "digger" | "earthbound" | "traditionalist" | "democrat"
export type TownTrait =
  | "selection"
  | "steady"
  | "pitch"
  | "apology"
  | "service"
  | "johnny"
  | "arts"
  | "lectured"
  | "essential"
  | "owl"
  | "debate"

export interface TownVoice {
  kin: string
  creed: TownCreed
  politics: TownPolitics
  traits: [TownTrait, TownTrait | null, TownTrait | null]
  trigger: TownProject
}
export interface TownEvening extends TownPlan {
  active: boolean
  work: number
  cued: boolean
  repeats: number
  completed: [number, number, number]
  branch: boolean | null
  latest:
    | (TownPlan & {
        generation: [number, number]
        first: boolean
        supplies: number
        gears: number
        notes: number
        memory: number
      })
    | null
  voices: TownVoice[]
  pace: {
    creed: number
    family: number
    politics: number
    habits: [number, number]
    branch: number
    rate: number
  }
  cost: TownCost
  target: number
  ring: number
  cue: number
  canCue: boolean
  canRepeat: boolean
  found: [boolean, boolean, boolean]
  hold: "escort" | "cover" | "whistle" | "gauge" | "materials" | "reserves" | "full" | null
}

export type TownTarget = "local" | "watch" | "ruins"
export type TownTeam = {
  bass: number
  chorus: number
  harmonics: number
  free: number
  members: [number | null, number | null, number | null]
}
export type TownCarriers = {
  roster: number
  packs: number
  search: number
  stone: number
  wire: number
  residue: number
}
export type TownBrief = {
  carriers?: TownCarriers
  target: TownTarget
  extra: boolean
  team: TownTeam
  craft: TownTrade | null
  duet: number
  limiting: number
  exposure: number
  recoverySeconds: number
  strain: number
  pathfinder:boolean
  dangerSense:boolean
  millis: number
}
export type TownDraft = {
  brief: TownBrief
  hold: TownDispatchHold | null
}
export type TownDispatchOrder =
  | { deploy: TownTarget }
  | { refit: TownTarget }
  | { power: TownTarget }
  | { send: { target: TownTarget; extra: boolean; team: TownTeam } }
  | { prepare: { target: TownTarget; extra: boolean; members: TownTeam["members"] } }
  | { assemble: { target: TownTarget; members: TownTeam["members"]; carriers: number } }
  | { lead: TownBrief }
  | { recall: TownTarget }
  | { rescue: {target:TownTarget;job:number} }
  | { repeat: { target: TownTarget; count: number } }
export type TownDispatchHold =
  | "exposure"
  | "crew"
  | "slots"
  | "packs"
  | "post"
  | "cover"
  | "power"
  | "paused"
  | "whistle"
  | "clockwork"
  | "watch"
  | "stores"
  | "timer"
  | "busy"
  | "fire"
export type TownReturn = "home" | "manual" | "cover" | "power" | "expired"
export interface TownPostPrice {
  stone: number
  water: number
  echoShards: number
  signalScrap: number
  harmonicResidue: number
  supplies: number
  gears: number
  notes: number
  chorus: number
}
export interface TownParty {
  team: TownTeam
  count: number
  supplies: number
  duration: number
  hold: TownDispatchHold | null
}
export interface TownDispatchJob {
  rescued:boolean
  brief?: TownBrief
  id: number
  team: TownTeam
  extra: boolean
  duration: number
  remaining: number
  reason: TownReturn
  fraction: number
  resting: boolean
  repeats: number
}
export interface TownDispatchRoute {
  target: TownTarget
  cell: number | null
  ring: number
  steps: number
  covered: boolean
  online: boolean
  deployed: boolean
  permanent: boolean
  paused: boolean
  lifetime: number
  job: TownDispatchJob | null
  draft?: TownDraft
  last: {
    team: TownTeam
    missedBassRate: number
    investigation?:number
    brief?: TownBrief
    reason: TownReturn
    report: ExpeditionReportSnapshot
    revealed: number[]
    stopped: boolean
  } | null
  completed: number
  upkeep: number
  nextUpkeep: number
  lifespan: number
  price: TownPostPrice
  lock: TownDispatchHold | null
  offers: [TownParty, TownParty]
  recall: number
  fraction: number
}
export interface TownDispatch {
  companySeats: number
  candidates: number[]
  routes: [TownDispatchRoute, TownDispatchRoute, TownDispatchRoute]
  slots: number
  available: number
  away: number
  automation: boolean
}

export type TownTrack = "drummer" | "vocalist" | "synth"
export type TownTrade =
  | "digger"
  | "healer"
  | "teacher"
  | "engineer"
  | "builder"
  | "farmer"
  | "midwife"
  | "guard"
  | "cartographer"
export type TownLeadership = "pragmatist" | "protector" | "judge" | "manipulator"
export type TownPost = "crystal" | "hearth" | "reserve"
export type TownGate = "full" | "travel" | "fire" | "route" | "capacity" | "vibes"

export type TownBooking = {
  serial: number
  first: number
  count: number
  quote: number
  instant: number
  standing: { reserve: number; away: boolean } | null
}
export type TownBatch = {
  serial: number
  totals: number[]
  maximum: number
  scheduled: number
  quick: number
  timed: number
  standing: boolean
}
export type TownIntakeEnd = "done" | "cancel" | "road" | "authority" | "beds" | "terms"
export type TownIntake = {
  booking: TownBooking
  checked: number
  sent: number
  arrived: number
  lost: number
  paid: number
  offline: number
  stop: TownIntakeEnd | null
}
export type TownDuetStory =
  | "wristband"
  | "needle"
  | "spoons"
  | "spare"
  | "sixHours"
  | "rock"
  | "archive"
  | "light"
  | "copy"
  | "loaf"
  | "rota"
  | "double"
  | "school"
  | "debate"
  | "garden"
export type TownDuetChoice = "meal" | "lesson"
export type TownDuet = {
  a: number
  b: number
  story: TownDuetStory
  played: number
  required: number
  ending: TownDuetChoice | null
  left: number
  length: number
  food: number
  notes: number
  now: number
  repaired: number
  practice: number
}
export type ShiftTerms = {
  plan: "tales" | "salvage" | "rota"
  food: number
  vibes: number
  song: number
  scrap: number
}
export type TownCrewOrder =
  | { meet: ShiftTerms }
  | "light"
  | "floor"
  | { invite: { over: boolean } }
  | { referral: number }
  | { enroll: TownBooking }
  | { closeBook: number }
  | { respond: { a: number; b: number; story: TownDuetStory; ending: TownDuetChoice } }
  | { learn: number }
  | { focus: { member: number; track: TownTrack } }
  | { seat: { member: number; post: TownPost } }
  | { pair: { a: number; b: number } }
  | { unpair: number }
  | { lead: { member: number; promise: TownLeadership } }
  | { review: number }

export interface TownPerson {
  rehearsal: TownPractice
  generation: number
  repertoire: number
  id: number
  track: TownTrack
  post: TownPost
  partner: number | null
  trip: number | null
  levels: [number, number, number]
  xp: [number, number, number]
  earned: number
  lessons: number
  trips: number
  changed: boolean
  cooldown: number
  grace: number
  trial: number | null
  score: number
  reconciled: boolean
  voice: {
    name: string
    family: string
    trade: TownTrade
    specialty: TownTrack
    creed: TownCreed
    politics: TownPolitics
    traits: [TownTrait, TownTrait | null, TownTrait | null]
  }
  needed: number
  base: number
  bond: number
  practice: number
  story?: { story: TownDuetStory; ending: TownDuetChoice; partner: string }
  trade: number
  traits: number
  factor: number
  exposure: number
  recovery: number
}
export interface TownBand {
  minutes?: {
    witness: string
    missing: number
    terms: ShiftTerms[]
    choice: ShiftTerms["plan"] | null
    finished: number
    heard: number
    rescued: number
    lifted: number
  }
  members: TownPerson[]
  scenes?: TownDuet[]
  next: number
  ticket: number | null
  guest?: [number, number]
  referral?: [number, string]
  batch?: TownBatch
  intake?: TownIntake
  passengers?: { id: number; name: string; remaining: number }[]
  lost: number
  floors: number
  manual: boolean
  promise: TownLeadership | null
  departed: number
  gate: TownGate | null
  instant: number
  cost: number
  arrival: number
  over: boolean
  chairs: number
  hearth: number
  lesson: number
  trial: number
  worth: number
  switch: number
  grace: number
  lightCost: number
  floorCost: number
  lessonGears: number
  lessonNotes: number
  nextBunks: number
  pressure: number
  doubling: number
  hearthLevels: [number, number, number]
  harmony: number
  reunion: number
}

export type TownChairLine = {
  generation: number
  record: {
    name: string
    generation: number
    track: TownTrack
    level: number
    trips: number
    post: TownPost
    away: boolean
  } | null
}
export interface Town {
  notebook: TownNotebook
  editions?: [method: number, revision: number, first: number, year: number, partner: number, generation: number, school: number, source: number, context: number][]
  retired?: [[number,number],TownPractice][]
  chairLines?: TownChairLine[]
  band?: TownBand
  evening?: TownEvening
  dispatch?: TownDispatch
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
