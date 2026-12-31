import type { CampaignAction } from "@aedventure/add-runtime-client"

export type Duty = "pathfinder" | "supplier" | "envoy" | "guard"
export type Order =
  | "join"
  | "leave"
  | "withdraw"
  | "collect"
  | { serve: Duty }
  | { study: number }
  | { challenge: number }
  | { accept: [number, number] }
  | { report: number }
  | { block: number }
  | { dispatch: number }
export interface Bulletin {
  lessons: [number, number][]
  outgoing: number
  player: number
  joined: boolean
  season: number
  posts: [number, Duty | null, number | null][]
  pending: number
  reward: number
  claimable: boolean
  challenge: [number, number] | null
  victories: number
  deliveries: number
  blocked: number[]
  dispatchReady: boolean
  eligible: boolean[]
  available: boolean
}
export type RemoteCommand =
  | "dismiss"
  | "resume"
  | "hold"
  | "tick"
  | { play: CampaignAction }
  | { manage: CampaignAction }
  | { guild: Order }
type Reply = { save: string; revision: number; accepted: boolean; absence: number; bulletin: Bulletin }

// The invitation never enters a local save, log, request URL or referrer.
// The host only accepts intent and a revision. The worker projects the reply.
export function openShared() {
  if (!new URLSearchParams(location.search).has("shared")) return
  const key = "aedventure.private.camp"
  const token = location.hash.slice(1) || sessionStorage.getItem(key)
  if (location.hash) history.replaceState(history.state, "", location.pathname + location.search)
  if (token) sessionStorage.setItem(key, token)
  let revision = 0
  return async (command: RemoteCommand): Promise<Reply> => {
    const body = JSON.stringify({ version: 1, revision, id: crypto.randomUUID(), command })
    const request = () =>
      fetch("/relay", {
        method: "POST",
        cache: "no-store",
        body,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + (token ?? ""),
        },
        signal: AbortSignal.timeout(12000),
      })
    const response = await request().catch(request)
    if (!response.ok)
      throw new Error(
        response.status === 409
          ? "Another device changed this camp. Reload."
          : "Shared camp unavailable. Reopen your invitation.",
      )
    const next = (await response.json()) as Reply
    revision = next.revision
    return next
  }
}
