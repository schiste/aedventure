// Coordinates in pitches along the road bearing. The shared side is -0.5
// and the far side is +0.5. At departure even the soft fringe is outside.
// Clear the middle around 70% of the leg and let confirmed sight finish
// the fringe at the far side. Reuse the walk clock at every playback speed.
export function washEdge(fraction: number) {
  const t = Math.max(0, Math.min(1, fraction))
  // A slow compositor can skip the last frame before the worker replies.
  // Once the middle opens, ease most of the remaining paint forward.
  // Keep the feather moving right up to arrival without changing the clock.
  const tail = Math.max(0, (t - 0.7) / 0.3)
  const stroke = t + (1 - t) * 0.75 * tail * tail * (3 - 2 * tail)
  return -0.75 + 1.3 * stroke * Math.sqrt(stroke)
}
