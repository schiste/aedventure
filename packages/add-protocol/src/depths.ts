/** A chapter side expedition. Positions use row-major indices on a 9 × 7 grid. */
export type DepthsRoute = "drift" | "bells" | "well"
export type DepthsGear = "mallet" | "cloak" | "flask"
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
export type DepthsCommand =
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
export type DepthsNote =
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

export interface DepthsFight {
  kind: "rat" | "bat" | "gate"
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
}
