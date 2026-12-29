export type Reading = "share" | "seal"
export type InvestigationCommand =
  | { compare: { file: number; choice: number } }
  | { sign: { reading: Reading; parts: number } }

export interface Dossier {
  guesses: ({ choice: number; linked: boolean } | null)[]
  reading?: Reading | null
  paid: number
}

export interface ReadingOffer {
  home: boolean
  parts: number
  share: number
  seal: number
}
