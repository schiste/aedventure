import { selectAddMapScaleForMode } from "@aedventure/add-runtime-client"

// Strategic world scale, shared by every projection of the same axial cells.
// Pitch is screen or SVG units between neighbors. Zoom may change pitch,
// never the distance, orientation, adjacency or physical size of a hex.
export const HEX_KM = selectAddMapScaleForMode("overworld_hex").metersPerCell! / 1000
export const WORLD_RADIUS = 6

type Point = [number, number]
export function center(q: number, r: number, pitch = 1): Point {
  return [(q + r / 2) * pitch, (r * Math.sqrt(3) * pitch) / 2]
}

// East through north-east, clockwise. The two corners at indices i and
// (i+1)%6 bound the edge shared with the neighbor in directions[i].
export const directions: Point[] = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
]

export function corners(pitch = 1): Point[] {
  const x = pitch / 2
  const y = pitch / Math.sqrt(3)
  return [
    [x, -y / 2],
    [x, y / 2],
    [0, y],
    [-x, y / 2],
    [-x, -y / 2],
    [0, -y],
  ]
}

export function outline(pitch = 1) {
  return "M" + corners(pitch).join(" ") + "Z"
}
