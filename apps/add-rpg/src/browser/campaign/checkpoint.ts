import { hasCampaignPayload } from "./storage"

/**
 * An offline advance is indivisible. Before sending the order, store its
 * exact interval next to its input. After the worker replies the new save
 * replaces both keys in one atomic setItem. A killed worker can repeat the
 * same interval, extended to the new return time under one cap, without
 * starting from its partially applied output.
 */
export interface Checkpoint {
  at: number
  payload: string
  until?: number
  receipt?: number
  acknowledged?: number
}

export function readCheckpoint(raw: string): Checkpoint {
  const record: Checkpoint = JSON.parse(raw)
  if (!Number.isSafeInteger(record.at) || record.at < 0 || !hasCampaignPayload(record.payload))
    throw new Error("Unrecognized campaign save")
  if (record.until !== undefined && (!Number.isSafeInteger(record.until) || record.until < record.at))
    throw new Error("Unrecognized offline interval")
  if (record.receipt !== undefined && (!Number.isFinite(record.receipt) || record.receipt <= 0))
    throw new Error("Unrecognized return receipt")
  if (record.acknowledged !== undefined &&
      (record.receipt !== undefined || !Number.isSafeInteger(record.acknowledged) || record.acknowledged <= 0))
    throw new Error("Unrecognized return acknowledgement")
  return record
}

export function stageAbsence(record: Checkpoint, now: number) {
  const until = Math.max(record.until ?? 0, now, record.at)
  return {
    staged: JSON.stringify({ ...record, until }),
    elapsed: (until - record.at) / 1000,
    until,
  }
}
