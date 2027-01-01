export interface ResourceSnapshot {
  bassline: number
  basslineCap: number
  chorus: number
  chorusCap: number
  harmonics: number
  harmonicsCap: number
  stone: number
  stoneCap: number
  baseStoneStock: number
  water: number
  waterCap: number
  baseWaterStock: number
  vibes: number
  vibesCap: number
  lifetimeGenerated: number
  lifetimeSpent: number
}

export interface RosterSnapshot {
  heroAssigned: boolean
  heroRoleId: string
  totalCrew: number
  crewByRole: Record<string, number>
}

export interface HeroProgressSnapshot {
  drummerLevel: number
  drummerXp: number
  vocalistLevel: number
  vocalistXp: number
  synthLevel: number
  synthXp: number
}

export interface WoundTrackSnapshot {
  majorWoundsMax: number
  lightWoundsPerMajor: number
  woundUnitsTaken: number
}

export interface ForcedReturnSnapshot {
  phase: 'return_to_bubble_edge' | 'return_to_studio' | 'recover_at_studio'
  totalSeconds: number
  remainingSeconds: number
  viralLoadRatioOnTrigger: number
}

export interface HeroSurvivalSnapshot {
  sustain: number
  viralLoadRatio: number
  location: 'studio' | 'bubble' | 'outside_bubble'
  requiredTimeToReenterBubbleSeconds: number
  returnToStudioSeconds: number
  /** Seconds left of the walk home after an outdoor action; positive means still outside. */
  returnJourneySeconds: number
  pointOfNoReturnRatio: number
  secondsUntilForcedReturn: number
  echoScars: number
  debuffTier: number
  workEfficiencyMultiplier: number
  movementSpeedMultiplier: number
  encounterRateMultiplier: number
  wounds: WoundTrackSnapshot
  forcedReturn: ForcedReturnSnapshot | null
  /** One-time exposure buffs, and whether the static has taken him. */
  exposure: ExposureSnapshot
}

/**
 * A character's exposure buffs. `viralLoadRatio` beside this is the spent
 * fraction of the budget they size, so there is one clock, not two.
 */
export interface ExposureSnapshot {
  /** While true the character is short the authored withheld hours. */
  untestedImmunity: boolean
  /** While true the next exhaustion restores protection instead of killing. */
  provingRestoreAvailable: boolean
  /** Protection reached zero with no restore left. The run is over. */
  fatal: boolean
}

/** One line of ink dialogue with the presentation tags authored beside it. */
export interface InkLineSnapshot {
  text: string
  /** Raw `key:value` tags: `speaker`, `mood`, `sfx`, `camera`. */
  tags: string[]
}

/** One presented ink choice. `index` is what the command sends back. */
export interface InkChoiceSnapshot {
  index: number
  text: string
  /** The authored choice id whose effects apply, when the beat declares one. */
  choiceId: string | null
}

/**
 * The ink scene for the active beat, when that beat has a knot. Beats without
 * one render from the catalog's `body`, so ink adoption is beat by beat.
 */
export interface InkSceneSnapshot {
  beatId: string
  lines: InkLineSnapshot[]
  choices: InkChoiceSnapshot[]
}

export interface NarrativeSnapshot {
  activeBeatId: string | null
  completedBeatIds: string[]
  choiceByBeat: Record<string, string>
  /** Arbitrary author-defined story variables. Rust owns writes; TS may explain them. */
  qualities?: Record<string, number>
  /** Present only while the active beat is rendered by ink. */
  inkScene?: InkSceneSnapshot | null
  /**
   * The append-only log of consequential acts.
   *
   * Rust has always serialised this; the type did not declare it, so nothing in
   * the browser could read it. It is the source of truth for standing, which is
   * folded from it on read rather than stored, so a tuning change takes effect on
   * an existing save without rewriting it.
   */
  log?: NarrativeLogSnapshot
  /**
   * Arcs the log currently recognises. Derived from the log, carried here so
   * dialogue and the browser can name what the player built without either
   * re-running the sifter.
   */
  arcs?: NarrativeArcsSnapshot
  /**
   * When each storylet last fired, so cooldowns survive a save. Unlike `arcs`
   * this cannot be derived: the log records what the player did, not what the
   * game chose to show them about it.
   */
  castHistory?: { lastCast: [string, number][] }
  /**
   * The storylet the narrative engine most recently cast, if any.
   *
   * This is the salience-ranked storylet pool, not the authored beat spine that
   * `activeBeatId` names. `cast()` was previously unreachable from the runtime,
   * so this was always absent.
   */
  cast?: NarrativeCastSnapshot | null
}

export interface NarrativeCastSnapshot {
  storyletId: string
  /** The ink knot the storylet resolves to. */
  knot: string
  /** Entities filling each role, in the knot's parameter order. */
  roles: string[]
  salience: number
}

export interface NarrativeArcsSnapshot {
  matches: unknown[]
  pending: unknown[]
  seenFirstSlot: unknown[]
}

export interface NarrativeLogSnapshot {
  events: unknown[]
  nextId: number
  knowledge: Record<string, unknown>
}

export interface CrystalCircleSnapshot {
  baseSlots: number
  slotCapacityLevel: number
  outputLevel: number
  storageLevel: number
  fieldPolishLevel: number
  removingMossUnlocked: boolean
  removingMossCompleted: boolean
}

export interface ProcessingJobSnapshot {
  recipeId: string
  stationId: string
  totalWorkSeconds: number
  remainingWorkSeconds: number
}

export interface ProcessingSnapshot {
  resonanceCalibrationLevel: number
  mixCalibrationLevel: number
  workshopToolingLevel: number
  workshopWaterCondensersLevel: number
  researchChorusRoutingLevel: number
  researchHarmonicStudyLevel: number
  activeJobs: Record<string, ProcessingJobSnapshot>
}

export type ExpeditionRisk = 'low' | 'medium' | 'high'

export interface ExpeditionJobSnapshot {
  id: number
  targetId: string
  assignedCrew: number
  durationSeconds: number
  remainingSeconds: number
  risk: ExpeditionRisk
}

export interface ExpeditionReportSnapshot {
  id: number
  targetId: string
  assignedCrew: number
  durationSeconds: number
  risk: ExpeditionRisk
  stoneGained: number
  waterGained: number
  vibesGained: number
  echoShardsGained: number
  signalScrapGained: number
  harmonicResidueGained: number
  wounds: number
  clues: number
  dungeonLeads: number
}

export interface ExpeditionSnapshot {
  activeJobs: ExpeditionJobSnapshot[]
  completedReports: ExpeditionReportSnapshot[]
  nextJobId: number
  totalWounds: number
  totalClues: number
  totalDungeonLeads: number
}

export type CrystalTuningTrack = 'bassline' | 'chorus' | 'harmonics'
export type StationSpecializationPath = 'balanced' | 'conversion' | 'field' | 'extraction'

export interface ResonanceMaterialSnapshot {
  echoShards: number
  signalScrap: number
  harmonicResidue: number
}

export interface CrystalTuningSnapshot {
  basslineLevel: number
  chorusLevel: number
  harmonicsLevel: number
}

export interface ResonanceJobSnapshot {
  recipeId: string
  stationId: string
  totalWorkSeconds: number
  remainingWorkSeconds: number
}

export interface ResonanceReportSnapshot {
  recipeId: string
  stationId: string
  tuningTrack: CrystalTuningTrack | null
  tuningAmount: number
  expeditionSupportAmount: number
}

export interface ResonanceSnapshot {
  materials: ResonanceMaterialSnapshot
  tuning: CrystalTuningSnapshot
  expeditionSupportLevel: number
  activeJobs: Record<string, ResonanceJobSnapshot>
  completedReports: ResonanceReportSnapshot[]
  stationSpecializations: Record<string, StationSpecializationPath>
}

export interface BaseSnapshot {
  studioRestored: boolean
  studioRestoreUnlocked: boolean
  bunksCapacity: number
  occupantCount: number
  freeBunks: number
  missingBunks: number
  firePitBuilt: boolean
  resonanceChamberBuilt: boolean
  mixConsoleBuilt: boolean
  workshopBuilt: boolean
  researchBoothBuilt: boolean
  tutorialInvestigated: boolean
  tutorialExplored: boolean
  waterCollectionUnlocked: boolean
  skins: number
  overcrowdedSeconds: number
  badVibesMultiplier: number
  effectiveBadVibesRate: number
  crewEfficiencyMultiplier: number
}

export interface RecruitTravelSnapshot {
  totalSeconds: number
  remainingSeconds: number
}

export interface RecruitmentSnapshot {
  totalRecruitedThisRun: number
  instantRecruitsUsed: number
  pendingRecruits: RecruitTravelSnapshot[]
  nextRecruitCost: number
}

export interface PowerSnapshot {
  requestedUpkeepPerSecond: number
  activeUpkeepPerSecond: number
  lifeSupportUpkeepPerSecond: number
  brownoutActive: boolean
  brownoutSeverity: number
  activeStaffCount: number
  harmonicsTier: number
  basslineGenerationPerSecond: number
  chorusGenerationPerSecond: number
  harmonicsGenerationPerSecond: number
  harmonicsEfficiencyMultiplier: number
  basslineOutputMultiplier: number
  chorusOutputMultiplier: number
  harmonicsOutputMultiplier: number
  fieldMultiplier: number
}

export interface StationSnapshot {
  requestedEnabled: boolean
  isPowered: boolean
  powerOrder: number
}

export interface ConstructionSnapshot {
  optionId: string
  resourceId: string | null
  totalWorkSeconds: number
  remainingWorkSeconds: number
  totalCost: number
  spentCost: number
  perWorkerCostPerSecond: number
  /**
   * Seconds the Hero's current staffing needs to finish this job, computed by
   * the sim at start. `null` when nobody is assigned, or when the job predates
   * this field (older saves).
   */
  estimatedCompletionSeconds: number | null
}

/**
 * The two numbers a build ETA is made of, both authoritative.
 *
 * The browser used to recompute both — `baseDuration × tooling` and the crew
 * throughput — and its copy of the duration left out the construction-speed perk
 * the sim divides by, so a perked builder saw a build time that was too long.
 * Dividing `remainingWorkSeconds` by this throughput is now correct because
 * `remainingWorkSeconds` and `constructionDurationSeconds` come from the same
 * place.
 */
export interface ConstructionEstimateSnapshot {
  /** Staffing-weighted build work produced per runtime second, 0 when idle. */
  workerThroughputPerSecond: number
  /** Authoritative duration for an option id, from balance, tooling, and perks. */
  durationSecondsByOption: Record<string, number>
}

export interface WorldActionSnapshot {
  actionId: string
  totalSeconds: number
  remainingSeconds: number
}

export interface BubbleSnapshot {
  stabilizedRing: number
  frontierProgress: number
  targetRing: number
  targetFrontierProgress: number
  holdSecondsRemaining: number
  degradeSecondsAccumulated: number
  stabilizedHexes: number
  reachFromBase: number
  fieldBudget: number
  activeCoverageCost: number
  nextRingCost: number
}

export interface ObjectiveSnapshot {
  reachObjectiveTarget: number
  reachObjectiveMet: boolean
  survivorCaveDistance: number
  recruitmentRangeTiles: number
  recruitmentEnabled: boolean
  survivorCaveInBubble: boolean
  /** The active quest objective id (lowest-sequence incomplete), or null. */
  activeObjectiveId: string | null
  /** Completed quest objective ids, in completion order. */
  completedObjectiveIds: string[]
}

export interface HexSnapshot {
  q: number
  r: number
  distance: number
  tileId: string
  state: 'inactive' | 'converting' | 'stabilized' | 'blocked'
  progress: number
}

export interface HexCoordSnapshot {
  q: number
  r: number
}

/**
 * A structured event produced by the command/tick that yielded this snapshot.
 * Typed counterpart to the `notes` log — consumers (moment driver, audio,
 * telemetry) match on `kind` instead of parsing note strings. Ephemeral: it
 * reflects only the last frame and is never persisted in saves.
 */
export type AddGameEvent =
  | { kind: "construction_completed"; optionId: string; label: string }
  | { kind: "processing_completed"; recipeId: string; label: string }
  | { kind: "expedition_completed"; targetId: string; label: string }
  | { kind: "resonance_completed"; recipeId: string; label: string }
  | { kind: "world_action_completed"; actionId: string; label: string }
  | { kind: "recruits_arrived"; count: number }
  | { kind: "beat_activated"; beatId: string }
  | { kind: "forced_return_triggered" }
  | { kind: "hero_recovered" }
  | { kind: "contamination_revealed" }
  | { kind: "contamination_fatal" }
  | { kind: "cinematic_started"; cinematicId: string }
  | { kind: "cinematic_completed"; cinematicId: string; skipped: boolean }
  | { kind: "bubble_frontier_collapsed" }
  | { kind: "recruitment_gate_opened" }
  | { kind: "effect_rejected"; reason: string }
  | { kind: "hero_leveled_up"; track: string; level: number }
  | { kind: "combat_resolved"; creatureId: string; outcome: "victory" | "retreat" }
  | { kind: "objective_completed"; objectiveId: string }
  | {
      kind: "starting_area_discovered"
      center: { q: number; r: number }
      radius: number
      revealed: number
    }

export interface CombatLogEntrySnapshot {
  round: number
  heroDamage: number
  creatureDamage: number
  heroHp: number
  creatureHp: number
}

export interface CombatJobSnapshot {
  creatureId: string
  creatureLabel: string
  locationKey: string
  lootItem: string | null
  lootQty: number
  creatureHp: number
  creatureHpMax: number
  heroHp: number
  heroHpMax: number
  round: number
  roundTimer: number
  xpReward: number
  threat: number
  log: CombatLogEntrySnapshot[]
}

/**
 * What the Hero believes the static is doing to him. Authoritative and saved:
 * the first fill is survived and teaches him he is immune, the second ends the
 * run. Distinct from `heroSurvival.viralLoadRatio`, which is the real thing.
 */
/** What a cinematic beat is made of; the player component switches on it. */
export type CinematicMedia = 'none' | 'image' | 'video' | 'text'

/** What ends a beat. `media_end` keeps `seconds` as a backstop. */
export type CinematicAdvance = 'auto' | 'input' | 'media_end'

/** Playback position. Saved, so a reload resumes mid-cutscene. */
export interface ActiveCinematicSnapshot {
  cinematicId: string
  beatIndex: number
  beatElapsedSeconds: number
}

/** One authored beat, as the catalog publishes it. */
export interface CinematicBeatDef {
  id: string
  media: CinematicMedia
  assetId: string
  copy: string
  advance: CinematicAdvance
  seconds: number
}

export interface CinematicDef {
  id: string
  label: string
  skippable: boolean
  /** Hold the world still while it plays. See the Rust `CinematicDef`. */
  freezeWorld: boolean
  replay: 'once' | 'always'
  beats: CinematicBeatDef[]
}

export interface CinematicSnapshot {
  active: ActiveCinematicSnapshot | null
  /** Ids seen through to the end, skipped ones included. */
  seen: readonly string[]
}

export type CampaignScene = "arrival" | "reply" | "departure" | "threshold" | "cistern" |
  "gallery" | "fight" | "archive" | "home" | "retreat" | "council"
export * from "./town"
export * from "./depths"
export * from "./region"
export * from "./horizon"
export * from "./scars"
export * from "./equipment"
import type { Equipment, EquipmentOffer, KitCommand } from "./equipment"
import type { ScarCommand, Scars } from "./scars"
import type { Horizon, HorizonOffer, HorizonCommand } from "./horizon"
import type { Town, TownCommand } from "./town"
import type { Depths, DepthsCommand } from "./depths"
import type { Region, RegionCommand } from "./region"
export type ReelMetric = "after" | "side" | "crew" | "vote" | "share" | "keep" | "population" | "memory" | "holdings" | "clears" | "automation" | "allies" | "rebellions" | "rings" | "cycle"
export interface Chronicle {
  springs: number
  coils: number
  takes: {reel: number; side: number; cycle: number}[]
  open: number[]
  missing: {reel: number; key: ReelMetric; value: number; target: number}[]
  total: number
}
export type FieldCommand = {relay:number} | {walk:{cell:number; exposed:boolean}} | "recall"
export type DiscoveryVerb = 'chart'|'strip'|'coppice'|'draw'|'repair'|'listen'|'share'|'trade'|'rescue'|'archive'|'enter'|'steps'|'channel'|'brace'|'trace'|'sing'|'unwind'|'return'|'bank'|'send'
export type LocationSource = 'walk'|'wire'|'lamp'|'ear'|'timber'|'traveller'|'register'|'tracking'|'crew'|'scout'
export interface DiscoveryBook {
  located?: [number,LocationSource][]
  done: [number,DiscoveryVerb][]
  run: {id:number;room:number;mirrored:boolean;cache:boolean}|null
  timber:number
  wire:number
  charts:number
  ear:boolean
  lamp:boolean
  key:boolean
  mills:number[]
  delivered:number
  elapsed:number
}
export type FootCommand =
  | {discover:{parent:number;section:number;verb:DiscoveryVerb}}
  | {move:{from:number; cell:number; exposed:boolean; limit:boolean; rescue:boolean}}
  | {local:{parent:number; from:number; section:number; exposed:boolean; limit:boolean}}
export type FootRoute = {
  path:number[]
  seconds:number
  limit:boolean
  exposed:boolean
  allowed:boolean
  rescue:boolean
}
export interface FootRoutes {
  discovery:{section:number;choices:[DiscoveryVerb,string|null][];mills:number}
  from:number
  routes:(FootRoute|null)[]
  trailhead:number
  sections:(FootRoute|null)[]
}
export interface AcousticField {
  position?:number
  local?:number
  relays: number[]
  powered: number[]
  layers: number[]
  costs: number[]
  walk: {path:number[]; cursor:number; progress:number; returning:boolean; exposed:boolean; cargo:number; forced:boolean} | null
  finds: number[]
  last: {cell:number;forced:boolean;cargo:number} | null
  endurance: number
}
/** First journey from Bresme. All IDs and legal next steps come from Rust. */
export type CrossingCommand = "start" | "prologue" | "leave" | { go: { from: number; to: number } }
export interface Crossing {
  /** Inside the grotto. The threshold is part of the Bresme cell. */
  inside: boolean
  scaredOfEverything: boolean
  stops: [number, number][]
  active: boolean
  at: number
  /** Locations actually visited, in journal order. */
  visited: number[]
  trail: number[]
  /** Only paths[at] may have a next step, after leaving the grotto. */
  paths: number[][]
}
export type OpeningCommand = "investigate" | "explore" | "clean" | "gatherStone" | "restore" |
  "bass" | "chorus" | "firePit" | "vibes"
export interface HearingChoice {case:number;second:boolean;cycle:number}
export interface Hearings {
  receipts:{choice:HearingChoice;event:number;shift:number}[]
  available:{case:number;cost:number}[]
  ready:boolean
}
export interface FairChoice {ticket:number;second:boolean;packed:boolean}
export interface Hall {
 receipts:(FairChoice & {host:number;generation:number})[]
 offered:number
 pastShifts:number
 packed:[boolean,boolean]
 ready:boolean
 host:number
 generation:number
 inherited?:FairChoice & {host:number;generation:number}
 upheld?:boolean
}
export type RecorderCommand={listen:boolean}|{compare:{leaf:number;answer:number}}|{premiere:boolean}|{playback:boolean}|{keep:{at:number;episode:number;linger:boolean}}|"wind"
export type StagePart="bass"|"voice"|"keys"
export interface RoomTake {at:number;part:StagePart}
export interface FieldClip {at:number;venue?:number;episode:number;covered:boolean;linger:boolean}
export interface FieldRecorder {
  listening:boolean
  pending:FieldClip|null
  records:FieldClip[]
  rooms?:RoomTake[]
  premiere?:boolean
  playback:boolean
  alpha:number
  correction:boolean
  wait:number
  counts:number[]
  quiet:number
  windings:number
  safe:boolean
  ready:boolean
}
export type CampaignAction = CampaignKey
  | { acknowledge: number }
  | {compose:[number,number]}
  | {recorder:RecorderCommand}
  | {fair:FairChoice}
  | {hearing:HearingChoice}
  | {fairTradition:{receipt:number;uphold:boolean}}
  | { opening: OpeningCommand }
  | { crossing: CrossingCommand }
  | { field: FieldCommand }
  | { foot: FootCommand }
  | { record: {reel: number; side: number} }
  | { town: TownCommand }
  | { depths: DepthsCommand }
  | { horizon: HorizonCommand }
  | { workshop: WorkshopCommand }
  | { mastering: MasteringCommand }
  | { career: { focus: HeroBand } | { perk: HeroPerk } }
  | { scar: ScarCommand }
  | { kit: KitCommand }
  | { tenant: "attack" | "observe" | "offer" | "challenge" | "parry" | "yield" | "dress" }
  | { region: RegionCommand }
  | { census: {plan:[number,number,number,boolean]} | {compare:[number,boolean]} | {survey:number} | {visit:number} | {send:number} | {quarry:number} | "pause" | "repair" | "collect" }
export type CampaignKey = "begin" | "play" | "restore" | "recruit" | "choir" | "overtone" |
  "flywheel" | "storage" | "polish" | "watch" | "gather" | "patrol" | "reserveMore" |
  "reserveLess" | "travel" | "cross" | "descend" | "listen" | "salvage" | "return" |
  "strike" | "echo" | "auto" | "manual" | "share" | "keep" | "tune" | "repeat" | "loft" | "stay" | "charter" | "seize"
export interface CampaignOffer {
  action: CampaignKey
  enabled: boolean
  bass: number
  chorus: number
  rings: number
}
export type HeroBand="drummer"|"vocalist"|"synth"
export type HeroPerk="scavenger"|"steadyHands"|"crystalAttuned"|"fieldMedic"
export type WorkshopRoom = "bench" | "chamber" | "console" | "booth" | "circle"
export type WorkshopDuty = "band" | "stone" | "water"
export type WorkshopPlan =
  | "buildBench" | "buildConsole" | "buildBooth" | "bunks" | "plumbing" | "staging" | "relay"
  | "calibrate" | "balance" | "tools" | "condenser" | "routing" | "study"
  | "overtone" | "carrier" | "lattice" | "attune"
export type WorkshopCommand =
  | { duty: WorkshopDuty }
  | { make: WorkshopPlan }
  | { power: { room: WorkshopRoom; on: boolean } }
  | { path: { room: WorkshopRoom; path: StationSpecializationPath } }
export interface WorkshopQuote {
  plan: WorkshopPlan
  room: WorkshopRoom | null
  price: [string,number][]
  level: number | null
  time: number
  remaining: number | null
  limit: "away" | "busy" | "dark" | "stock" | "done" | null
}
export interface WorkshopMachine {
  room: WorkshopRoom
  switch: boolean
  cost: number
  on: boolean
  powered: boolean
  path: StationSpecializationPath
  paths: StationSpecializationPath[]
}
export type TuningMode = "natural" | "reach" | "reprise"
export type MasteringCommand = "master" | "refine" | { restore: WorkshopRoom } |
  "shelter" | "provisions" | "keepLocal" | "sendFirst" | { focus: TuningMode }
  | { place: [[number, number], boolean | null] }
  | { exchange: [[number, number], number | null] | null }
export interface TuningPlan {
  teachers: [number, number][]
  exchange: [[number, number], number | null] | null
  lesson: { teacher: [number, number]; gear: number | null; strain: number; cycle: number; absence: number | null } | null
  extraStrain: number
  recoverySeconds: number
  manifest: [[number, number], boolean, boolean | null][]
  vulnerable: [number, number] | null
  strain: number
  block: "work" | "party" | "exchange" | "traveller" | "places" | "road" | "reserve" | "wait" | "empty" | null
  people: number
  sheltered: number
  away: number
  missing: number
  places: number
  beds: number
  bedGain: number
  shelterCost: number
  canBuild: boolean
  provisionsCost: number
  canProvision: boolean
  sendFirst: boolean
  standing: number
  lastExchange: number
  food: number
  returns: number
  mode: TuningMode
  selected: TuningMode
  reach: boolean
  reachBonus: number
  affinity: [string,number] | null
  reprise: boolean
  road: number
  target: number
  costs: number[]
  nextCosts: number[]
  phase: "evacuating" | "silence" | "restart" | "returning" | null
  left: number
  duration: number
  shutdown: number
  travel: number
  rate: number
}
export interface TuningOffer {
  current:number
  next:number
  mastery:number
  earned:number
  points:number[]
  plan:TuningPlan
  attendance:number
  elapsed:number
  wait:number
  peak:number
  depth:number
  carried:number
  fragments:number
  refinement:number
  fairTraditions:number
  investment:number
  masterPrice:number
  refinePrice:number
  shellPrice:number
  shells:WorkshopRoom[]
  open:boolean
  shellsAfter:number
  teams:number
}

export interface WorkshopOffer {
  present: boolean
  duty: WorkshopDuty
  canDraw: boolean
  jobs: WorkshopQuote[]
  rooms: WorkshopMachine[]
}

export type EscapeAdvice =
  | { kind: "sheltered" | "cutOff" }
  | { kind: "route"; first: { q: number; r: number }; steps: number; seconds: number; spare: number }

export interface CareerOffer{
  escape?: EscapeAdvice
  stationed:boolean
  changeable:HeroBand[]
  available:HeroPerk[]
  next:number
  factor:number
  points:number
  endurance:number
  recovery:number
}
export type WorldEntity = "bag" | { inhabitant: [number, number] } | "hero" | "studio" | "council" | { worker: [number, number] }
  | { workplace: [number, number] } | { family: string } | { resident: [number, number] } | { settlement: [number, number] }
  | { colony: number } | { cell: number } | { gear: number } | { expedition: [number, number] }
export type HarvestSource = "specialist" | "regional" | "terrain" | "report" | "weather" | "season" | "daylight"
export type WorldOutcome = "survey" | "report" | "challenge" | "victory" | "retreat" | "rescue"
  | { council: ["stay" | "charter" | "seize", number] } | { recording: [number, number, number] }
  | { retuned: number } | { exchange: number }
  | "succession" | "patrol" | { hearing: number } | { region: [import("./region").RegionDispatch["event"], number] }
  | { return: number } | { rest: number }
  | { harvest: { base: number; terms: [HarvestSource, number][]; result: number } }
export interface WorldEvent {
  id: number
  at: number
  outcome: WorldOutcome
  participants: WorldEntity[]
  witnesses: WorldEntity[]
  cause?: number
}

export interface CampaignSnapshot {
  census?: {
    nextPupil?: number
    plan?: [number,number,boolean]
    lastTrip?: [number,number,number,number]
    apprentices?: [number,number,number,number][]
    count:number; waves:number[][]; contacts:number[][]; lessons?: [number,number,number][]; selected:number; period:number; partial:number
    shift:number; wear:number; vein:number; stone:number; produced:number; tutored:number; skills:number[]; delivered:number; letters:number; due:number; accounts:number; copy:boolean
  }
  world?: {
    elapsed: number
    events: WorldEvent[]
    archive?: WorldEvent[]
    links: {
      subject: WorldEntity
      role: "family" | "predecessor" | "origin" | "ally" | "partner" | "employer" | "assignedTo" | "owner" | "governs" | "custodian"
      target: WorldEntity
    }[]
  }
  /** Permanent items carried by the Hero, independent of consumable loot. */
  inventory: string[]
  /** Full sight in 3 km hexes. The Studio can see only after first arrival. */
  vision: { heroRadius: number; studioRadius: number | null }
  /** 3 km world hex indices in first-visit order, excluding the opening road. */
  diary: number[]
  opening?: { voiced: boolean; tended: boolean; invitation: number }
  crewArrival: number
  crossing?: Crossing | null
  chronicle: Chronicle
  ledger: {
    bass: number
    chorus: number
    turns: number
    shifts: number
    supplies: number
    memories: number
    trust: number
    holdings: number
    quarry: number
    strikes: number
    stoodDown: boolean
  }
  field: AcousticField
  discovery?: DiscoveryBook
  scars?: Scars
  equipment?: Equipment
  town: Town
  depths: Depths
  horizon?: Horizon
  recorder?:FieldRecorder
  fair?:Hall
  hearings?:Hearings
  career?:{ focus:HeroBand;changes:number;rest:number;grace:number }
  tenant?: {
    fate: "neighbours" | "kitchen" | "peace" | null
    watched:boolean
    rounds:number
    countdown:number
    defended:boolean
    attack:number
    taps:number
    strikes:number
    bites:number
    cycles:number
    landed:boolean|null
    bite:boolean
    tolerated:boolean
    tradition:boolean
  }
  region: Region
  scene: CampaignScene
  cycle: number
  journeys: number
  memory: number
  shared: number
  kept: number
  orders: "watch" | "gather" | "patrol"
  reserve: number
  cooldown: number
  automation: boolean
  overtone: boolean
  auto: boolean
  deep: boolean
  route: CampaignScene[]
  room: number
  cargo: number
  lastHaul: number
  absence?: {
    id: number; elapsed: number; start: number; open: boolean; cap: number; rate: number
    mandate?: [CampaignSnapshot["orders"], Region["policy"], number]
  }
  lastOffline: number
  lastPatrols: number
  patrolTime: number
  lastChoice: "keep" | "share" | null
  allies: number
  rebellions: number
  decision: "stay" | "charter" | "seize" | null
}

type LocalWords = [string, string]
export interface CommunityReport {
  id:string
  at:[number,number]
  name:LocalWords
  intro:LocalWords
  culture:LocalWords
  met:boolean
  school:[direction:number,edition:number,author:number,cycle:number]
  status:[stock:number,custom:number,mandate:number,dissent:number,ballot:number,cycles:number,research:number,threshold:number,innovation:number,festival:number,speaker:number,reputation:number]
  people:[LocalWords,[age:number,task:number,order:number,skill:number,loyalty:number,ambition:number,knows:number,teacher:number,land:number,edition:number,stage:0|1|2]][]
  habitats:[LocalWords,number,number][]
  vaults:[LocalWords,[active:number,depth:number,vigor:number,health:number,runs:number,clears:number]][]
}

export interface SimulationSnapshot {
  communities?: CommunityReport[]
  campaign?: CampaignSnapshot
  storyChoices?: {id:string; key:number; revision:number; title:[string,string]; story:[string,string]; label:[string,string]; enabled:boolean}[]
  campaignActions?: CampaignOffer[]
  /** Round trip before a disruption. Indexed by destination hex, absent in legacy games. */
  bresmeAccess?: {
    path: number[]
    protectedSteps: number
    exposedSteps: number
    safeLimit: number
    requiredRing: number
    recruitReady: boolean
    travelReady: boolean
    crewSeconds: number
    seconds: number
    hours: number
    nextBass: number
    recruitmentBass: number
  }
  tuning?: TuningOffer | null
  equipment?: EquipmentOffer | null
  workshop?: WorkshopOffer | null
  career?: CareerOffer
  horizon?: HorizonOffer
  footRoutes?:FootRoutes
  fieldPlans?: ({ path: number[]; exposed: boolean; seconds: number; cargo: number } | null)[]
  schemaVersion: number
  /** Content catalog identity this save was authored against (see save migration). */
  catalogVersion: number
  /** Structured events from the last applied command/tick (ephemeral, not saved). */
  events: AddGameEvent[]
  /** Rust-evaluated outcomes keyed by the stable command-picker ID. */
  commandAvailability: CommandAvailabilitySnapshot
  /** The in-progress auto-battler skirmish, or null when not fighting. */
  activeCombat: CombatJobSnapshot | null
  clockSeconds: number
  resources: ResourceSnapshot
  roster: RosterSnapshot
  heroProgress: HeroProgressSnapshot
  heroSurvival: HeroSurvivalSnapshot
  cinematics: CinematicSnapshot
  narrative: NarrativeSnapshot
  crystalCircle: CrystalCircleSnapshot
  processing: ProcessingSnapshot
  expeditions: ExpeditionSnapshot
  resonance: ResonanceSnapshot
  base: BaseSnapshot
  power: PowerSnapshot
  stations: Record<string, StationSnapshot>
  recruitment: RecruitmentSnapshot
  bubble: BubbleSnapshot
  objectives: ObjectiveSnapshot
  discoveredCells: HexCoordSnapshot[]
  heroMap: HexCoordSnapshot
  hexes: HexSnapshot[]
  activeConstruction: ConstructionSnapshot | null
  /** Authoritative build estimates, so the browser never re-derives them. */
  construction?: ConstructionEstimateSnapshot
  activeWorldAction: WorldActionSnapshot | null
  notes: string[]
  /** Open dungeon doors, keyed by `${dungeonId}:${x}:${y}`. */
  openDoors: string[]
  /** Perk ids the Hero has learned. */
  acquiredPerks: string[]
  /** Hero inventory: item id -> quantity. */
  inventory: Record<string, number>
  /** Resolved per-location facts (looted containers, cleared creatures),
   * keyed `${mapId}:${x}:${y}`. */
  clearedLocations: string[]
  /** Items dropped on the ground: `${mapId}:${x}:${y}` -> (item id -> qty). */
  droppedItems: Record<string, Record<string, number>>
}

export type BlockerId = BlockerDef['kind']

export interface CommandOutcomeSnapshot {
  accepted: boolean
  blocker: BlockerId | null
  events: AddGameEvent[]
}

export type CommandAvailabilitySnapshot = Record<string, CommandOutcomeSnapshot>

export interface ResourceDef {
  id: string
  schemaId: string
  label: string
  category: 'band' | 'material' | 'run_scoped_pool'
  baseCap: number
  capBehavior: 'overflow_lost' | 'blocked_at_cap'
  startsAt: number
}

export interface RoleDef {
  id: string
  schemaId: string
  label: string
  slotPool: 'crystal_circle' | 'fire_pit' | 'base'
  heroAllowed: boolean
  crewAllowed: boolean
  maxCrewSlots: number | null
  uiSection: string
  uiOrder: number
}

export interface StationDef {
  id: string
  schemaId: string
  label: string
  category: 'crystal' | 'social' | 'power' | 'tuning' | 'crafting' | 'research'
  chorusUpkeepPerSecond: number
  manualPower: boolean
  startsRequested: boolean
  requirements: RequirementDef[]
  uiOrder: number
}

export interface TileDef {
  id: string
  schemaId: string
  label: string
  terrain: 'plains' | 'river' | 'scrub' | 'ridge' | 'mountain'
  feature: 'none' | 'base' | 'survivor_cave'
  impedance: number
  isBlocker: boolean
  /**
   * How much of the static this tile keeps off you, 0..1.
   *
   * 0 is open ground and costs full exposure; 1 would stop the clock entirely.
   * Shelter is what turns a crossing from a countdown into a rhythm: somewhere
   * to wait out the worst of it without walking all the way home.
   */
  shelterRatio: number
  tags: TileTag[]
  floraIds: string[]
  structureIds: string[]
  dungeonIds: string[]
  areaIds: string[]
  buildingCapacity: number
}

export type TileTag =
  | 'base'
  | 'sanctuary'
  | 'construction_anchor'
  | 'open_ground'
  | 'water_source'
  | 'easy_propagation'
  | 'brush'
  | 'harvestable'
  | 'elevated'
  | 'high_impedance'
  | 'blocker'
  | 'wall'
  | 'landmark'
  | 'recruitment_source'

export interface FloraDef {
  id: string
  schemaId: string
  label: string
  kind: 'reeds' | 'scrub'
  tags: TileTag[]
}

export interface StructureDef {
  id: string
  schemaId: string
  label: string
  kind: 'crystal_circle' | 'base' | 'cave'
  tags: TileTag[]
}

export interface RequirementDef {
  kind: 'flag_set' | 'flag_unset'
  flag_id: string
}

export interface EffectDef {
  kind:
    | 'set_flag'
    | 'add_bunks'
    | 'add_skins'
    | 'increment_crystal_track'
    | 'increment_processing_track'
    | 'grant_resource'
    | 'spend_resource'
    | 'set_quality'
    | 'add_quality'
    | 'complete_beat'
    | 'note'
    | 'emit_act'
  flag_id?: string
  value?: boolean
  amount?: number
  /** grant_resource / spend_resource */
  resource_id?: string
  /** set_quality / add_quality */
  key?: string
  /** complete_beat */
  beat_id?: string
  /** note */
  text?: string
  /** emit_act: the act recorded in the narrative log */
  act_id?: string
  /** emit_act: whom it was done to, when the act has a single subject */
  target?: string
  track?:
    | 'slot_capacity'
    | 'output'
    | 'storage'
    | 'field_polish'
    | 'resonance_calibration'
    | 'mix_calibration'
    | 'workshop_tooling'
    | 'workshop_water_condensers'
    | 'research_chorus_routing'
    | 'research_harmonic_study'
}

export interface CostItemDef {
  item_id: string
  amount: number
}

export interface CostDef {
  kind: 'upfront' | 'upfront_bundle' | 'drain_per_worker_second' | 'time_only'
  resource_id?: string
  amount?: number
  costs?: CostItemDef[]
}

export interface DurationDef {
  kind: 'fixed' | 'crystal_level_scaled'
  seconds?: number
  track?: 'slot_capacity' | 'output' | 'storage' | 'field_polish'
  base_seconds?: number
  per_level_seconds?: number
}

export interface ConstructionOptionDef {
  id: string
  schemaId: string
  label: string
  group: 'crystal_upgrade' | 'base_project'
  cost: CostDef
  duration: DurationDef
  requirements: RequirementDef[]
  effects: EffectDef[]
  uiOrder: number
}

export interface ProcessingRecipeDef {
  id: string
  schemaId: string
  label: string
  stationId: string
  cost: CostDef
  duration: DurationDef
  requirements: RequirementDef[]
  effects: EffectDef[]
  maxLevel: number
  uiOrder: number
}

export interface WorldActionDef {
  id: string
  schemaId: string
  label: string
  durationSeconds: number
  heroOnly: boolean
  offlineProgress: boolean
  heroExposure: 'studio' | 'bubble' | 'outside_bubble'
  returnToBubbleSeconds: number
  returnToStudioSeconds: number
  requirements: RequirementDef[]
  effects: EffectDef[]
  uiOrder: number
}

export interface ExpeditionSupportDef {
  requiresStudioRestored: boolean
  requiresFirePit: boolean
}

export interface ExpeditionRewardDef {
  stone: number
  water: number
  vibes: number
  echoShards: number
  signalScrap: number
  harmonicResidue: number
  wounds: number
  clues: number
  dungeonLeads: number
}

export interface ExpeditionTargetDef {
  id: string
  schemaId: string
  label: string
  durationSeconds: number
  requiredCrew: number
  requiredBubbleReach: number
  support: ExpeditionSupportDef
  risk: ExpeditionRisk
  expectedLoot: ExpeditionRewardDef
  uiOrder: number
  playerHint: string
}

export interface ResonanceMaterialCostDef {
  materialId: string
  amount: number
}

export type ResonanceEffectDef =
  | { kind: 'increment_tuning'; track: CrystalTuningTrack; amount: number }
  | { kind: 'increment_expedition_support'; amount: number }

export interface ResonanceRecipeDef {
  id: string
  label: string
  stationId: string
  durationSeconds: number
  costs: ResonanceMaterialCostDef[]
  effect: ResonanceEffectDef
  uiOrder: number
  playerHint: string
}

export interface StoryBeatDef {
  id: string
  schemaId: string
  label: string
  body: string
  arc: string
  sequence: number
  worldActionId: string | null
  choices: StoryChoiceDef[]
  relatedIds: string[]
  progression?: StoryProgressionDef | null
  /** Storylet (QBN) fields — authored in content + consumed by the authoritative
   * Rust salience selector (a beat becomes active when all `preconditions` hold,
   * highest `priority` wins; a non-repeatable beat auto-resolves when all
   * `autoCompleteWhen` hold). The runtime snapshot omits them, so they are
   * optional here — the TS layer renders the active beat, it does not re-select. */
  preconditions?: ConditionDef[]
  autoCompleteWhen?: ConditionDef[]
  priority?: number
  repeatable?: boolean
  /** While active, prevent unrelated world actions until this beat resolves. If
   * `worldActionId` is set, only that action can proceed. If it is null, all
   * world actions wait on the beat. */
  blocksUnrelatedWorldActions?: boolean
  /** Effects applied once when the beat resolves (rewards/quality shifts). */
  onComplete?: EffectDef[]
  /** Effects applied when the beat first becomes active (fires once per
   * activation). */
  onActivate?: EffectDef[]
}

export type StoryPrimaryActionDef =
  | { kind: 'story_choice' }
  | { kind: 'preview_route_to_base' }
  | { kind: 'world_action'; actionId: string }
  | {
      kind: 'construction'
      optionId: string
      gatherRoleId: string | null
      buildRoleId: string | null
      crew: number | null
      waitSeconds: number
    }
  | { kind: 'assign_role'; roleId: string; crew: number | null; assignHero: boolean }
  | { kind: 'tick'; seconds: number }
  | { kind: 'recruit_from_survivor_cave'; vibesRoleId: string | null; waitSeconds: number }
  | { kind: 'none' }

export interface StoryProgressionDef {
  track: 'first_playable'
  stepId: string
  presentation: PresentationDef | null
  primaryAction: StoryPrimaryActionDef | null
  blockers: BlockerDef[]
  unlocks: UnlockDef[]
}

export interface StoryChoiceDef {
  id: string
  label: string
  response: string
  /** Effects applied when picked (the consequence). Authoring + Rust only; the
   * snapshot omits them. */
  effects?: EffectDef[]
}

/** A condition over game state, evaluated in the sim (`evaluate_condition`).
 * A condition array is implicitly AND. */
export type ConditionDef =
  | { kind: 'always' }
  | { kind: 'flag_set'; flag_id: string }
  | { kind: 'flag_unset'; flag_id: string }
  | { kind: 'resource_at_least'; resource_id: string; amount: number }
  | { kind: 'bubble_reach_at_least'; n: number }
  | { kind: 'clock_seconds_at_least'; seconds: number }
  | { kind: 'quality_at_least'; key: string; value: number }
  | { kind: 'beat_completed'; beat_id: string }
  | { kind: 'choice_made'; beat_id: string; option_id: string }
  | { kind: 'role_available'; role_id: string }
  | { kind: 'recruitment_enabled' }
  | { kind: 'recruited_any' }
  | { kind: 'hero_outside_bubble' }
  | { kind: 'hero_forced_return' }
  | { kind: 'hero_recovering' }
  | { kind: 'all'; conditions: ConditionDef[] }
  | { kind: 'any'; conditions: ConditionDef[] }
  | { kind: 'not'; condition: ConditionDef }

export interface FlagDef {
  id: string
  label: string
  group: string
}

export interface ModelDef {
  id: string
  label: string
  kind: 'cost' | 'duration' | 'progression' | 'bubble' | 'power' | 'recruitment' | 'vibes' | 'terrain' | 'storage'
}

export interface PersistenceDef {
  scope: 'save_slot' | 'run' | 'content'
  tuningAffinity: 'tuned' | 'detuned' | 'untuned'
  resetsOnTuning: boolean
}

export interface UnlockDef {
  kind: 'story' | 'construction' | 'power' | 'reach' | 'station' | 'processing'
  label: string
  relatedIds: string[]
}

export interface BlockerDef {
  kind:
    | 'missing_requirement'
    | 'missing_resource'
    | 'missing_power'
    | 'missing_staff'
    | 'blocked_at_cap'
    | 'busy'
    | 'inaccessible'
    | 'out_of_bubble'
    | 'occluded'
    | 'offline_disabled'
    | 'reach_locked'
  label: string
  relatedIds: string[]
}

export interface AccessRuleDef {
  kind:
    | 'base_only'
    | 'bubble_required'
    | 'hero_only'
    | 'hero_visited'
    | 'reach_required'
    | 'not_blocked'
    | 'power_network'
    | 'story_unlocked'
  label: string
  relatedIds: string[]
}

export interface FlowDef {
  itemId: string
  label: string
  direction: 'input' | 'output' | 'capacity' | 'pressure' | 'unlock'
  cadence:
    | 'passive'
    | 'per_second'
    | 'per_worker_second'
    | 'on_start'
    | 'on_complete'
    | 'while_powered'
    | 'while_staffed'
  relatedIds: string[]
}

export interface ModelRefDef {
  kind: 'cost' | 'duration' | 'progression' | 'bubble' | 'power' | 'recruitment' | 'vibes' | 'terrain' | 'storage'
  referenceId: string
  label: string
}

export interface PowerProfileDef {
  resourceId: string
  upkeepPerSecond: number
  manualPower: boolean
  startsRequested: boolean
  fallbackMode: 'always_on' | 'brownout_lifo' | 'manual_request' | 'immediate_off_outside_bubble'
}

export interface PresentationDef {
  shortLabel: string
  playerHint: string
  ctaCopy: string | null
  primaryRiskCopy: string | null
  displayPriority: number
  reveal: 'default' | 'advanced' | 'debug'
}

export type VisibilityConditionDef =
  | { kind: 'always' }
  | { kind: 'flag_set'; flag_id: string }
  | { kind: 'flag_unset'; flag_id: string }
  | { kind: 'resource_positive'; resource_id: string }
  | { kind: 'viral_load_positive' }
  | { kind: 'hero_outside_bubble' }
  | { kind: 'hero_forced_return' }
  | { kind: 'hero_recovering' }
  | { kind: 'echo_scars_positive' }
  | { kind: 'role_assigned'; role_id: string }
  | { kind: 'role_available'; role_id: string }
  | { kind: 'recruitment_enabled' }
  | { kind: 'recruitment_disabled' }
  | { kind: 'pending_recruits' }
  | { kind: 'recruited_any' }
  | { kind: 'brownout_active' }

export interface VisibilityDef {
  allOf: VisibilityConditionDef[]
  anyOf: VisibilityConditionDef[]
}

export interface UiElementDef {
  id: string
  label: string
  relatedIds: string[]
  visibility: VisibilityDef
  presentation: PresentationDef | null
}

export interface EntitySchemaDef {
  id: string
  entityKind:
    | 'resource'
    | 'role'
    | 'station'
    | 'construction_option'
    | 'processing_recipe'
    | 'world_action'
    | 'story_beat'
    | 'tile'
    | 'flora'
    | 'structure'
    | 'ui_surface'
  persistence: PersistenceDef | null
  unlocks: UnlockDef[]
  blockers: BlockerDef[]
  accessRules: AccessRuleDef[]
  power: PowerProfileDef | null
  flows: FlowDef[]
  modelRefs: ModelRefDef[]
  notes: string[]
  presentation: PresentationDef | null
  visibility: VisibilityDef | null
}

export interface ObjectiveDef {
  id: string
  label: string
  description: string
  sequence: number
  // conditions/rewards are sim-internal (serde-skip) and not surfaced here.
}

/** Runtime catalog identity for the generated combat/inventory catalogs. The
 * detailed authoring definitions remain in `content/{items,perks,creatures}`;
 * these fields make their stable IDs visible in snapshots and inspection. */
export interface ItemDef {
  id: string
  label: string
  stackable: boolean
  maxStack: number
  useEffect: { kind: string; amount: number } | null
}

export interface PerkDef {
  id: string
  label: string
  requires: string[]
  effects: { stat: string; multiplier: number }[]
}

export interface CreatureDef {
  id: string
  label: string
  hp: number
  attack: number
  threat: number
  xpReward: number
}

export interface CatalogSnapshot {
  resources: ResourceDef[]
  roles: RoleDef[]
  stations: StationDef[]
  constructionOptions: ConstructionOptionDef[]
  processingRecipes: ProcessingRecipeDef[]
  worldActions: WorldActionDef[]
  expeditionTargets: ExpeditionTargetDef[]
  resonanceRecipes: ResonanceRecipeDef[]
  storyBeats: StoryBeatDef[]
  objectives: ObjectiveDef[]
  items: ItemDef[]
  perks: PerkDef[]
  cinematics: CinematicDef[]
  creatures: CreatureDef[]
  flags: FlagDef[]
  models: ModelDef[]
  flora: FloraDef[]
  structures: StructureDef[]
  tiles: TileDef[]
  entitySchemas: EntitySchemaDef[]
  uiElements: UiElementDef[]
  balance: BalanceSnapshot
}

export interface BalanceSnapshot {
  bubble: BubbleBalance
  crystal: CrystalBalance
  power: PowerBalance
  progression: ProgressionBalance
  combat: CombatBalance
  survival: SurvivalBalance
  build: BuildBalance
  scavenge: ScavengeBalance
  firePit: FirePitBalance
  water: WaterBalance
  vibes: VibesBalance
  recruitment: RecruitmentBalance
  travel: TravelBalance
  notesLimit: number
}

export interface TravelBalance {
  /**
   * Game minutes one overworld hex crossing costs the Hero.
   *
   * This belongs in balance, not in a presentation adapter. The cost is
   * gameplay: it is what spends the Hero's exposure, because a game hour of
   * walking is an hour his protection does not cover. It used to live in
   * `packages/add-presentation/src/adapters/world-time.ts` as
   * `ADD_TRAVEL_GAME_MINUTES_PER_TILE`, where the browser read it and sent its
   * own `tick` — so the authoritative sim let anyone cross the whole map for
   * free by sending `moveHeroTo` without a tick. The sim now charges this
   * itself in `Simulation::move_hero_to`.
   */
  hexCrossingGameMinutes: number
  /** Steps one dungeon square costs, in game minutes. */
  dungeonStepGameMinutes: number
}

export interface BubbleBalance {
  holdSeconds: number
  degradeSecondsPerRing: number
  fieldKBase: number
}

export interface CrystalBalance {
  baseBasslineCap: number
  baseChorusCap: number
  baseHarmonicsCap: number
  basslineCapPerStorageLevel: number
  chorusCapPerStorageLevel: number
  harmonicsCapPerStorageLevel: number
  outputPerWorkerBase: number
  outputPerWorkerLevelBonus: number
  chorusPerWorkerBase: number
  chorusPerWorkerLevelBonus: number
  harmonicsPerWorkerBase: number
  harmonicsPerWorkerLevelBonus: number
  removingMossOutputMultiplier: number
  removingMossPassiveBasslinePerSecond: number
  fieldKBonusPerPolishLevel: number
  firePitCrewSlots: number
}

export interface PowerBalance {
  lifeSupportFreeStaff: number
  lifeSupportUpkeepPerStaffPerSecond: number
  harmonicsContinuousBonusPerUnit: number
  harmonicsContinuousBonusCap: number
  harmonicsTierOneThreshold: number
  harmonicsTierTwoThreshold: number
  harmonicsTierThreeThreshold: number
  harmonicsTierBonus: number
  basslineGenerationBonusWeight: number
  chorusGenerationBonusWeight: number
  harmonicsGenerationBonusWeight: number
  resonanceChamberFieldBonus: number
  mixConsoleHarmonicsBonus: number
  mixConsoleBrownoutTolerance: number
  tierTwoBrownoutTolerance: number
  tierThreeBrownoutTolerance: number
  tierThreeUpkeepDiscount: number
  brownoutBasslinePenaltyWeight: number
  brownoutChorusPenaltyWeight: number
  brownoutHarmonicsPenaltyWeight: number
  brownoutFieldPenaltyWeight: number
  resonanceProcessingFieldBonusPerLevel: number
  mixProcessingHarmonicsBonusPerLevel: number
  mixProcessingBrownoutTolerancePerLevel: number
  researchChorusFreeStaffPerLevel: number
  researchHarmonicsThresholdReductionPerLevel: number
}

export interface ProgressionBalance {
  levelMultiplierA: number
  xp0: number
  xpGrowth: number
  xpPerLocationClear: number
  xpPerExpedition: number
  xpPerStoryBeat: number
}

export interface CombatBalance {
  baseAttack: number
  attackPerLevel: number
  baseHp: number
  hpPerLevel: number
  roundSeconds: number
  damageVariance: number
  woundUnitsPerHpLost: number
  defeatExtraWoundUnits: number
}

export interface SurvivalBalance {
  heroExposureGameHours: number
  normalHumanExposureGameHours: number
  heroUntestedImmunityReductionGameHours: number
  recoveryTimeSeconds1To0: number
  sustainBonusPerLevel: number
  tierOneThresholdRatio: number
  tierTwoThresholdRatio: number
  tierThreeThresholdRatio: number
  tierOneWorkEfficiencyMultiplier: number
  tierTwoWorkEfficiencyMultiplier: number
  tierThreeWorkEfficiencyMultiplier: number
  tierOneMovementSpeedMultiplier: number
  tierTwoMovementSpeedMultiplier: number
  tierThreeMovementSpeedMultiplier: number
  tierOneEncounterRateMultiplier: number
  tierTwoEncounterRateMultiplier: number
  tierThreeEncounterRateMultiplier: number
  recoveryBrownoutPenaltyWeight: number
  recoveryBrownoutStopThreshold: number
}

export interface ScavengeBalance {
  baseStockMax: number
  stockRatePerSecond: number
  ambientRatePerSecond: number
}

export interface FirePitBalance {
  baseVibesPerSecond: number
  staffVibesPerSecond: number
}

export interface WaterBalance {
  waterCap: number
  baseStockMax: number
  collectionRatePerSecond: number
  tileRegenPerSecond: number
  workshopWaterCapPerLevel: number
  workshopRegenBonusPerLevel: number
}

export interface BuildBalance {
  workshopToolingSpeedBonusPerLevel: number
}

export interface VibesBalance {
  negativeK: number
  badVibesBeta: number
  badVibesPow: number
  doublingTimeSeconds: number
  decayResetSeconds: number
}

export interface RecruitmentBalance {
  recruitTravelSeconds: number
  instantRecruitDelaySeconds: number
  goodVibesOptBase: number
  goodVibesOptStep: number
  t1Minutes: number
  t30TotalGoodVibes: number
  t500TotalGoodVibes: number
  t1000TotalGoodVibes: number
}

export type WorkerRequest =
  | { type: 'campaignAction'; action: CampaignAction }
  | { type: 'init' }
  | { type: 'reset' }
  | { type: 'tick'; seconds: number }
  | { type: 'offlineCatchup'; elapsedSeconds: number }
  | { type: 'chooseStoryOption'; beatId: string; optionId: string }
  | { type: 'chooseInkChoice'; beatId: string; index: number }
  | { type: 'completePreArrivalRoute' }
  | { type: 'startCinematic'; cinematicId: string }
  | { type: 'advanceCinematic' }
  | { type: 'skipCinematic' }
  | { type: 'assignHero'; assigned: boolean }
  | { type: 'setHeroRole'; roleId: string }
  | { type: 'setRoleCrew'; roleId: string; crew: number }
  | { type: 'setStationEnabled'; stationId: string; enabled: boolean }
  | { type: 'startWorldAction'; actionId: string }
  | { type: 'startConstruction'; optionId: string }
  | { type: 'startProcessing'; recipeId: string }
  | { type: 'startResonanceRecipe'; recipeId: string }
  | { type: 'setStationSpecialization'; stationId: string; path: StationSpecializationPath }
  | { type: 'startExpedition'; targetId: string; assignedCrew: number }
  | { type: 'clearExpeditionReports' }
  | { type: 'recruitFromSurvivorCave' }
  | { type: 'moveHeroTo'; q: number; r: number }
  | {
      /**
       * Record a narrative act: something someone did that the narrative log
       * sifts for standing, arcs and storylets from.
       *
       * `cost` and `need` default to 1.0; `witnesses` and `causes` default to
       * empty. A caller recording a plain act needs only `actId` and
       * `target`. `witnesses` is not authored by hand -- the engine's own
       * perception supplies who was present -- so it is empty for content that
       * is not the engine.
       */
      type: 'emitAct'
      actId: string
      target?: string
      cost?: number
      need?: number
      secrecy?: string
      witnesses?: string[]
      causes?: number[]
    }
  | { type: 'openDoor'; key: string }
  | { type: 'clearLocation'; key: string; lootItem?: string; lootQty: number }
  | { type: 'engage'; creatureId: string; key: string; lootItem?: string; lootQty: number }
  | { type: 'dropItem'; key: string; itemId: string; qty: number }
  | { type: 'pickUpLocation'; key: string }
  | { type: 'useItem'; itemId: string }
  | { type: 'acquirePerk'; perkId: string }
  | { type: 'spendBassline'; amount: number }
  | { type: 'setBalanceOverride'; path: string; value: number }
  | { type: 'resetBalanceOverrides' }
  | { type: 'importSave'; payload: string }
  | { type: 'exportSave' }

/**
 * A partial snapshot: only the top-level sections that changed since the last
 * full/merged snapshot. The client merges it shallowly over its held snapshot
 * (each changed section is replaced wholesale), reconstructing a full snapshot
 * for consumers. Keys are never removed (the schema is fixed).
 */
export type SnapshotDelta = Partial<SimulationSnapshot>

/** Optional timing the worker attaches to each event, to localise where sim cost goes. */
export interface WorkerEventTiming {
  /** Total time spent in the worker handling the request (ms). */
  workerMs?: number
  /** Time spent invoking the Rust/WASM runtime, excluding snapshot/diff work. */
  runtimeMs?: number
  /** Of which: time building the snapshot — the Rust→JS serialization (ms). */
  snapshotMs?: number
  /** Of which: time diffing the snapshot for the delta channel (ms). */
  diffMs?: number
  /** Absolute wall-clock ms (timeOrigin + now) when the worker received the request. */
  workerRecvAt?: number
  /** Absolute wall-clock ms (timeOrigin + now) when the worker posted this event. */
  workerPostAt?: number
}

export type WorkerEvent = (
  | { type: 'ready'; snapshot: SimulationSnapshot; catalog: CatalogSnapshot }
  | { type: 'snapshot'; snapshot: SimulationSnapshot }
  | { type: 'snapshotDelta'; changed: SnapshotDelta }
  | { type: 'save'; payload: string }
  | { type: 'error'; message: string }
) &
  WorkerEventTiming
