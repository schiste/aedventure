export type PieceSlot = "head" | "shoulders" | "body" | "arms" | "belt" | "necklace" | "ring" | "legs"
export type SupplyKind = "bandage" | "glue"
export type KitCommand =
  | "bind"
  | "attack"
  | "chord"
  | "cycle"
  | "leave"
  | { challenge: { at: number } }
  | { release: { at: number; risk: boolean } }
  | { patch: number }
  | { mend: number }
  | { forge: PieceSlot }
  | { wear: number }
  | { stow: number }
  | { brew: SupplyKind }
  | { drop: SupplyKind }

export type WildFoe = "warren" | "nest"
export type ExchangeResult = "miss" | "hit" | "crit" | "glance"
export interface FieldBout {
  at: number
  foe: WildFoe
  left: [number, number]
  attack: number
  bite: number
  auto: boolean
  charges: number
  bind: number
  patch: number
  notes: number
  mine: ExchangeResult | null
  theirs: ExchangeResult | null
  plate: PieceSlot | null
}
export interface Equipment {
  bout?: FieldBout
  victories: number
  retreat: number | null
  won: number | null
  defeat: number | null
  trapped: boolean
  released: boolean
  last: { piece: PieceSlot } | { kit: SupplyKind } | null
}
export interface WardrobeEntry {
  serial: number | null
  slot: PieceSlot
  capacity: number
  worn: boolean
  wear: number
  canEquip: boolean
  repair: number
  /** Field hex where earned or found; null for workshop-made equipment. */
  origin: number | null
}
export interface EquipmentOffer {
  gear: WardrobeEntry[]
  forge: [PieceSlot, number][]
  scrap: number
  bandages: number
  glue: number
  room: number
  fingers: number
  rest: number
  atBench: boolean
  fieldRepair: boolean
  mayUse: boolean
  mayChange: boolean
  automatic: boolean
  foe: WildFoe | null
  odds: number
  crit: number
  recharge: number
  sonic: boolean
  glueAmount: number
}
