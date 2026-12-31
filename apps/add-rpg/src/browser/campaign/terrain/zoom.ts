// CSS pixels per 3 km world step. The 500 m targets and grid must appear
// together, even on a phone. Smaller, non-interactive signs can come later.
export const localPitch = 245
export const townPitch = 165
export const zoomStep = 1.25

export function labelPitch(kind: string, index: number) {
  if (kind === "village" || kind === "town" || kind === "city") return townPitch
  if (kind === "castle" || kind === "watermill" || kind === "windmill") return 215
  // Keep the density stable under pans. The index comes from the fixed atlas.
  if (kind === "hamlet") return 270 + (index % 4) * 55
  return kind.startsWith("wayside") ? 480 : 355
}

export function fadeAt(px: number, start: number, span: number) {
  const t = Math.max(0, Math.min(1, (px - start) / span))
  return t * t * (3 - 2 * t)
}

// Bound total magnification over time, including many small trackpad events
// or one large page scroll. No queued zoom after the player lifts a finger.
export function wheelZoom() {
  const limit = Math.log(1.18)
  let available = limit
  let last = 0
  let direction = 0
  return ({ deltaY, deltaMode, timeStamp }: Pick<WheelEvent, "deltaY" | "deltaMode" | "timeStamp">) => {
    if (!deltaY) return 1
    const sign = Math.sign(deltaY)
    if (sign !== direction) available = limit
    else available = Math.min(limit, available + limit * Math.max(0, timeStamp - last) / 120)
    direction = sign
    last = timeStamp
    const pixels = Math.abs(deltaY) * (deltaMode === 1 ? 16 : deltaMode === 2 ? 120 : 1)
    const amount = Math.min(available, pixels * 0.0015)
    available -= amount
    return Math.exp(-sign * amount)
  }
}
