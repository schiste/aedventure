import { selectAddMapScaleForMode } from "@aedventure/add-runtime-client"

// Strategic world scale, shared by every projection of the same axial cells.
// Pitch is screen or SVG units between neighbors. Zoom may change pitch,
// never the distance, orientation, adjacency or physical size of a hex.
export const HEX_KM = selectAddMapScaleForMode("overworld_hex").metersPerCell! / 1000
export { WORLD_RADIUS, center, corners, directions, outline } from "./terrain/projection"
