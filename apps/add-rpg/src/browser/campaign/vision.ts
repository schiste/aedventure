import { HEX_CLUES, type SimulationSnapshot } from "@aedventure/add-runtime-client"
import { corners } from "./world-hex"
export type Point = [number, number]

// These are observations, never a movement or Bubble permission. Re-evaluate
// on restore, consumption and retuning so a lost item cannot leave a stale pin.
export function clues(game: SimulationSnapshot) {
  const c = game.campaign!,
    book = c.discovery
  const notes = new Map<number, readonly [string, string]>()
  for (const {
    at: [q, r],
    when: w,
    text,
  } of HEX_CLUES) {
    const earned =
      "object" in w
        ? book?.[w.object]
        : "event" in w
          ? book?.done.some(([, event]) => event === w.event)
          : "skill" in w
            ? w.skill === "ear"
              ? book?.ear
              : (book?.charts ?? 0) >= 3
            : "stop" in w
              ? c.crossing?.visited.includes(w.stop)
              : w.story === "arrival"
                ? !c.crossing?.active
                : game.roster.totalCrew > 0
    if (earned) {
      const index = game.hexes.findIndex((h) => h.q === q && h.r === r)
      if (index >= 0) notes.set(index, text)
    }
  }
  return notes
}

// Sharp and blurred layers never overlap. Both masks follow the same camera.
export function sightPaths(sharp: Point[], near: Point[], memory: Point[], width: number) {
  const edge = corners(width)
  const draw = (pts: Point[]) =>
    pts
      .map(
        ([x, y]) => "M" + edge.map(([a, b]) => (x + a).toFixed(2) + " " + (y + b).toFixed(2)).join(" ") + "Z",
      )
      .join("")
  const path = (d: string) => "path('" + (d || "M0 0Z") + "')"
  const live = draw(sharp),
    faded = draw(memory)
  return { land: path(live + faded), clear: path(live), memory: path(faded), fog: path(draw(near)) }
}
