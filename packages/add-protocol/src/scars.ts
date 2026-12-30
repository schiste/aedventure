export type EchoScar =
  | "echo_scar_deeper_voice"
  | "echo_scar_tinnitus_bloom"
  | "echo_scar_metronome_heart"
  | "echo_scar_filter_sneeze"
  | "echo_scar_bone_conduction"
  | "echo_scar_muffled_world"
  | "echo_scar_hairline_fracture"
  | "echo_scar_echo_laugh"
  | "echo_scar_glass_teeth"
  | "echo_scar_static_fingers"
  | "echo_scar_pulse_memory"
  | "echo_scar_low_battery_miracle"
  | "echo_scar_rhythm_sickness"
  | "echo_scar_salt_and_snow"
  | "echo_scar_polite_panic"

export interface Scars {
  stacks: Partial<Record<EchoScar, number>>
  offers: EchoScar[]
  pending: number
  turn: number
  doses: number
  muffled: boolean
}

export type ScarCommand =
  | { select: { kind: EchoScar; turn: number } }
  | "brew"
  | { treat: { kind: EchoScar; stacks: number } }
