import type { SimulationSnapshot } from "@aedventure/add-runtime-client"

// Mirror the worker's opening gate. Quick start deliberately skips the Studio jobs.
export function crystalAwake(game: SimulationSnapshot) {
  const c = game.chapter
  return !!c && !c.crossing?.active && (!c.opening || game.crystalCircle.removingMossCompleted)
}
