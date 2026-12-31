// Replay the same earned save through the actual WASM importer. Only the
// bounded diagnostic notes describe delivery sizes instead of world state.
const assert = require("node:assert/strict")
const splits = [
  [0.5, 39.5, 100, 310, 3150],
  [1, 40, 599, 110, 1800, 1050],
  Array(10).fill(360),
]

function compare(a, b, path) {
  if (a === b) return
  if (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-6) return
  if (!a || !b || typeof a !== "object" || typeof b !== "object") {
    assert.equal(b, a, path)
    return
  }
  assert.equal(Array.isArray(a), Array.isArray(b), path)
  assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort(), path)
  for (const key of Object.keys(a)) compare(a[key], b[key], path + "." + key)
}

module.exports = function replay(Game, save, orders = ["watch", "gather", "patrol"]) {
  const g = new Game()
  try {
    for (const order of orders) {
      g.importSave(save)
      if (g.snapshot().campaign.orders !== order) assert(g.campaignAction(order).accepted, order)
      const initial = g.exportSave()
      function run(parts) {
        g.importSave(initial)
        for (const dt of parts) {
          g.runOfflineCatchup(dt)
          g.importSave(g.exportSave())
        }
        const state = JSON.parse(g.exportSave())
        delete state.notes
        return state
      }
      const expected = run([3600])
      for (const parts of splits) compare(expected, run(parts), order + "/" + parts.length)
    }
  } finally {
    g.free()
  }
}
