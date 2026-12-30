import { center, directions } from "../world-hex"
export const root = 23905
export function indexOf(q: number, r: number) {
  if (!Number.isInteger(q) || !Number.isInteger(r)) return -1
  const col = q + Math.floor(r / 2) + 144,
    row = r + 96
  return col >= 0 && col < 240 && row >= 0 && row < 160 ? row * 240 + col : -1
}
export function axial(i: number): [number, number] {
  const r = Math.floor(i / 240) - 96
  return [(i % 240) - 144 - Math.floor(r / 2), r]
}
export const xy = (i: number, scale = 1) => center(...axial(i), scale)
export function range(a: number, b: number) {
  const [q, r] = axial(a),
    [x, y] = axial(b)
  return Math.max(Math.abs(q - x), Math.abs(r - y), Math.abs(q + r - x - y))
}
export function adjacent(cell: number, face: number) {
  const [q, r] = axial(cell)
  const [u, v] = directions[face]
  return indexOf(q + u, r + v)
}
export function nearest(x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return -1
  const r = Math.round((2 * y) / Math.sqrt(3))
  // Keep the half-hex fringe on all four sides. Beyond it no candidate
  // can be valid. An extremely large row may not even increment by one.
  if (x < -145 || x > 96.5 || r < -97 || r > 64) return -1
  let best = -1,
    d = Infinity
  for (let n = r - 1; n <= r + 1; n++) {
    const q = Math.round(x - n / 2)
    const [u, v] = center(q, n)
    const cost = (x - u) ** 2 + (y - v) ** 2
    if (cost < d) {
      best = indexOf(q, n)
      d = cost
    }
  }
  return best
}
export type MapPass = {
  w: number
  h: number
  px: number
  sx: number
  sy: number
  at: number
  visited: Set<number>
  disk: Set<number>
  radius: number
  reveal: boolean
  paper: boolean
}
export interface Chart {
  trace: (from: number, to: number) => [number, number][]
  names: Map<number, string[]>
  grid: Uint8Array
  draw: (page: HTMLCanvasElement, v: MapPass) => void
}
