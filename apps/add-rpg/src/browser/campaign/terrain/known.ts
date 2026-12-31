import type { DiscoveryBook } from "@aedventure/add-runtime-client"

// The worker keeps the sparse journal sorted by packed address. Read it
// directly during pans instead of rebuilding a full atlas on every tick.
export function firstSource(book: DiscoveryBook | undefined, parent: number, section: number) {
  const id = parent * 64 + section
  const rows = book?.located
  if (rows) {
    let low = 0, high = rows.length
    while (low < high) {
      const i = (low + high) >>> 1
      if (rows[i][0] === id) return rows[i][1]
      if (rows[i][0] < id) low = i + 1
      else high = i
    }
  }
  if (book?.run?.id === id || (!rows && book?.done.some(([at]) => at === id))) return "walk"
}

export function knownAt(book: DiscoveryBook | undefined, parent: number, section: number) {
  return firstSource(book, parent, section) !== undefined
}
