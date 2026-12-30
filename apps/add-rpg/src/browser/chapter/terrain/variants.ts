// A tile's identity belongs to the world. The painting is chosen once from
// its position, never from time, campaign progress, locale, zoom or coverage.
export type Ground = { q: number; r: number; tileId: string }
export type PaintedCell = Ground & { variant: number }
export const variations = 12

export function grain(q: number, r: number, salt: number) {
  let n = Math.imul(q, 37793) ^ Math.imul(r, 57037) ^ Math.imul(salt, 104729)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function paintPlan(ground: readonly Ground[]): PaintedCell[] {
  const tiles = ground.map(({ q, r, tileId }) => ({ q, r, tileId, variant: -1 }))
  const families = new Map<string, Ground[][]>()
  // Scatter the first twelve of each family. For repeats favour the least
  // used illustrations, with a much stronger penalty inside two rings.
  const order = [...tiles].sort((a, b) => grain(a.q, a.r, 97) - grain(b.q, b.r, 97) || a.q - b.q || a.r - b.r)
  for (const tile of order) {
    const { q, r, tileId } = tile
    let used = families.get(tileId)
    if (!used) {
      used = Array.from({ length: variations }, () => [])
      families.set(tileId, used)
    }
    let best = Infinity
    for (const [index, slots] of used.entries()) {
      let cost = slots.length * 2 + grain(q, r, 32 + index)
      for (const other of slots) {
        const dq = q - other.q,
          dr = r - other.r
        const range = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr))
        cost += range === 1 ? 512 : range === 2 ? 32 : 12 / (range * range)
      }
      if (cost < best) {
        tile.variant = index
        best = cost
      }
    }
    used[tile.variant].push(tile)
  }
  return tiles
}
