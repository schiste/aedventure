const assert = require("node:assert/strict")
const { readFileSync } = require("node:fs")
const path = require("node:path")
const { pathToFileURL } = require("node:url")
const wasm = path.resolve(__dirname, "../apps/add-rpg/src/generated/wasm/add-web-bindings")
const grid = readFileSync(path.resolve(__dirname, "../packages/add-content/src/content/expedition-grid.bin"))
const samples = [
  { route: "faluns", cell: 26526, item: "item.fossil", answer: 1 },
  { route: "beauval", cell: 25847, item: "item.keeper_key", answer: 0 },
  { route: "quay", cell: 9312, item: "item.platform_a", answer: 1 },
]
const xy = (id) => {
  const r = Math.floor(id / 240) - 96
  return { r, q: (id % 240) - 144 - Math.floor(r / 2) }
}
const id = ({ q, r }) => q + Math.floor(r / 2) + 144 + (r + 96) * 240

// A fixture at each actual destination saves replaying up to 77 hours of
// walking here. Build a valid breadcrumb trail backwards to the first
// campaign boundary. The runtime validates it again on import. Do not mark
// any location solved, grant an item or write to a player's browser.
function atDestination(s, target) {
  const lip = new Map(s.hexes.map((hex, i) => [id(hex), i]))
  const queue = [target],
    next = new Map([[target, null]])
  for (const here of queue) {
    if (lip.has(here)) {
      const position = lip.get(here)
      if (s.hexes[position].state === "blocked") continue
      const trail = []
      for (let i = next.get(here); i !== null; i = next.get(i)) trail.push(i)
      s.campaign.field.position = position
      s.campaign.horizon = { trail, records: [{ cell: target, visits: 1 }] }
      s.roster.heroAssigned = false
      s.heroMap = xy(target)
      return s
    }
    const { q, r } = xy(here)
    for (const [x, y] of [
      [1, 0],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [0, -1],
      [1, -1],
    ]) {
      const other = id({ q: q + x, r: r + y })
      if (next.has(other) || !grid[other * 4] || xy(other).q !== q + x) continue
      next.set(other, here)
      queue.push(other)
    }
  }
  throw Error("No path to " + target)
}
async function loadRuntime() {
  const { initSync, WebRuntime } = await import(pathToFileURL(path.join(wasm, "runtime.js")).href)
  initSync({ module: readFileSync(path.join(wasm, "runtime_bg.wasm")) })
  return WebRuntime
}
function solve(WebRuntime, { route, cell, item, answer }) {
  const w = new WebRuntime()
  const send = (a) => w.campaignAction(a)
  const save = () => JSON.parse(w.exportSave())
  send("begin")
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    send({ crossing: { go: { from, to } } })
    from = to
  }
  w.importSave(JSON.stringify(atDestination(save(), cell)))
  assert.equal(w.snapshot().horizon?.at, cell)
  assert.equal(save().campaign.horizon.trail.at(-1), cell)
  send({ depths: { enter: route } })
  assert.equal(save().campaign.depths.run, null)
  for (const work of ["investigate", "explore"]) {
    send({ horizon: { start: { at: cell, work } } })
    w.tick(15)
  }
  assert.notEqual(w.snapshot().horizon.puzzle, null)
  send({ horizon: { answer: { at: cell, choice: answer } } })
  assert.ok(save().campaign.inventory.includes(item))
  assert.ok(save().campaign.horizon.records.some((r) => r.cell === cell && r.solved))
  return w
}
module.exports = { loadRuntime, samples, solve, atDestination }
if (require.main === module)
  loadRuntime()
    .then((WebRuntime) => {
      for (const site of samples) {
        const w = solve(WebRuntime, site)
        const snapshot = () => w.snapshot()
        const depths = () => snapshot().campaign.depths
        const action = (depths) => w.campaignAction({ depths })
        const before = snapshot()
        action({ enter: site.route })
        assert.equal(depths().run?.route, site.route)
        action("seek")
        w.tick(120)
        assert.equal(depths().run.find, "decide")
        const choice = w.exportSave()
        w.importSave(choice)
        w.runOfflineCatchup(3600)
        assert.equal(depths().run.find, "decide")
        action("pack")
        action("auto")
        w.tick(120)
        assert.equal(depths().run.note, "clear")
        action("bank")
        const after = snapshot()
        assert.equal(after.horizon.at, site.cell)
        assert.equal(depths().lastRoute, site.route)
        assert.equal(depths().relics[depths().lastPrize], 1)
        assert.deepEqual(after.heroMap, before.heroMap)
        assert.deepEqual(after.campaign.horizon.trail, before.campaign.horizon.trail)
        assert.deepEqual(after.heroSurvival.exposure, before.heroSurvival.exposure)
        assert.equal(after.roster.heroAssigned, false)
        assert.equal(before.campaign.memory + depths().lastHaul, after.campaign.memory)
        const earned = depths().lastPrize
        action({ enter: site.route })
        action("withdraw")
        assert.equal(snapshot().horizon.at, site.cell)
        assert.equal(depths().relics[earned], 1)
        console.log("Site passed", site.cell, site.route, earned)
        w.free()
      }
    })
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
