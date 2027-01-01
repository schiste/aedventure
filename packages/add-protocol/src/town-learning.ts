/** A claim is what a neighbour believes. Method possession and observed
 * readings are different fields, so retelling never fabricates a trial. */
export type RehearsalTheory = "unsure" | "hat" | "clasp"
// Residents use the fixed household slots. Musicians use elders.length + chair ID.
export type RehearsalAuthor = [practitioner: number, generation: number]
export type RehearsalSource =
  | "rehearsal"
  | "bresme"
  | "branch"
  | { story: number }
  | { guild: number }
  | { letter: [author: number, issue: number] }
  | { teacher: RehearsalAuthor }
  | { party: RehearsalAuthor }
  | { ensemble: [RehearsalAuthor, number, number] }
export interface TownPractice {
  available: boolean
  aptitudes: [number, number]
  methods: number
  versions: [low: number, high: number]
  sources: (RehearsalSource | null)[]
  recordings: number[]
  claim: RehearsalTheory
  origin: RehearsalAuthor
  heard: RehearsalAuthor | null
  proficiency: number
  teaching: number
  kin: RehearsalAuthor[] | null
}
export interface TownNotebook {
  custom: number
  family: {
    carers: RehearsalAuthor[]
    growth: number
    promoted: boolean[]
    study: [method: number, edition: number][]
  } | null
  visit: {
    teacher: RehearsalAuthor
    pupil: RehearsalAuthor
    mentor: RehearsalAuthor | null
    source: RehearsalAuthor
    claim: RehearsalTheory
    joined: boolean
    stayed: boolean
  } | null
  attempts: number
  session: {
    pair: RehearsalAuthor[]
    parents: number[]
    successes: number
    reliable: number
    approach: number
    variant: number
  } | null
  note: RehearsalTheory
  free: number
  cursor: number
  rumour: boolean
  grotto: number
  correction: RehearsalAuthor | null
  elders: number[]
}
export type RehearsalOrder =
  | { note: RehearsalTheory }
  | { foster: [RehearsalAuthor, RehearsalAuthor] }
  | { ensemble: [RehearsalAuthor, RehearsalAuthor] }
  | { echo: [RehearsalAuthor, RehearsalAuthor] }
  | { keepTeacher: RehearsalAuthor }
  | { trial: { player: number; generation: number; red: boolean; brass: boolean } }
  | { teach: { teacher: number; year: number; pupil: number; generation: number; method: number } }
