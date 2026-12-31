import recordings from "./recordings.json"
export interface Recording {
  id: number
  title: string[]
  story: string[]
  takes: { label: string[]; kind: string; amount: number; after: string[] }[]
}
export const CAMPAIGN_REELS: readonly Recording[] = recordings
