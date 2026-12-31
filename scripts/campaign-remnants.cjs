// A complete legal walk through the eight lost-property stories. No custom
// starting coordinates, inventory overrides or local save manipulation.
const assert = require("node:assert/strict")
const path = require("node:path")
const { readFileSync } = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { approach } = require("./campaign-horizon-investigations.cjs")
const { LOST_COUNTER } = require("../packages/add-content/dist/content/remnants.js")
const grid = readFileSync(path.resolve(__dirname, "../packages/add-content/src/content/expedition-grid.bin"))
const family = (at) => (grid[at * 4] === 1 && grid[at * 4 + 2] ? 0 : grid[at * 4])
const id = ({ q, r }) => q + Math.floor(r / 2) + 144 + (r + 96) * 240
const goal = new Set(Array.from({ length: 8 }, (_, i) => i))
function check(Runtime) {
  const w = new Runtime()
  let s = w.snapshot(),
    legs = 0
  const send = (action, allowed = true) => {
    assert.equal(w.campaignAction(action).accepted, allowed, JSON.stringify(action))
    s = w.snapshot()
  }
  const order = (horizon, allowed = true) => send({ horizon }, allowed)
  const tick = (dt) => {
    w.tick(dt)
    s = w.snapshot()
  }
  const job = (work, allowed = true) => order({ start: { work, at: s.horizon.at } }, allowed)
  const finish = (work) => {
    job(work)
    tick(13)
    assert.equal(s.campaign.horizon.task, null)
  }
  const search = () => {
    if (!s.horizon.record.surveyed) finish("investigate")
    if (!s.horizon.record.searched) finish("explore")
    if (s.horizon.puzzle != null)
      order({ answer: { at: s.horizon.at, choice: [1, 2, 0, 2, 1, 0][s.horizon.puzzle] } })
  }
  const move = (to) => {
    if (s.heroSurvival.viralLoadRatio > 0.64 || (s.horizon.outside && s.campaign.horizon.packs < 3)) {
      search()
      if (s.heroSurvival.viralLoadRatio > 0.64) finish("rest")
    }
    const edge = s.horizon.steps.find((e) => e.to === to)
    assert(edge?.allowed && !edge.limit)
    order({ step: { from: s.horizon.at, to, limit: false } })
    legs++
    if (s.campaign.horizon.encounter) order({ resolve: { at: to, face: true } })
  }
  send("begin")
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    send({ crossing: { go: { from, to } } })
    from = to
  }
  tick(245)
  const disk = new Set(s.hexes.map(id))
  const cell = s.hexes.findIndex((h) => h.q === 2 && h.r === 4)
  const { exposed, limit, rescue } = s.footRoutes.routes[cell]
  send({ foot: { move: { from: s.footRoutes.from, cell, exposed, limit, rescue } } })
  move(24388)
  // Breadth first from the current real position for each new type still needed.
  const seen = new Set()
  const next = () => {
    const q = [s.horizon.at],
      done = new Set(disk)
    for (const at of q) {
      if (!seen.has(at) && goal.has(family(at))) return at
      for (const j of [
        at - 1,
        at + 1,
        at - 240,
        at + 240,
        at - 240 + (at % 480 >= 240 ? 1 : -1),
        at + 240 + (at % 480 >= 240 ? 1 : -1),
      ]) {
        if (!done.has(j) && grid[j * 4] && Math.abs((at % 240) - (j % 240)) <= 1) {
          done.add(j)
          q.push(j)
        }
      }
    }
    throw Error("No more reachable ground: " + [...goal])
  }
  const saves = {}
  let locked = 0
  while (goal.size) {
    const at = next()
    for (const to of approach(disk, s.horizon.at, at)) move(to)
    seen.add(at)
    search()
    const series = family(at)
    assert.equal(s.horizon.find.series, series)
    job("lift", false)
    const prev = s.campaign.horizon.notes
    job("trace")
    tick(1)
    const left = s.campaign.horizon.task.left
    w.runOfflineCatchup(86_400)
    s = w.snapshot()
    assert.equal(s.campaign.horizon.task.left, left)
    tick(8)
    job("trace", false)
    assert.equal(s.campaign.horizon.notes, prev + 1)
    if (s.horizon.find.locked) {
      job("lift", false)
      assert.equal(s.horizon.find.total, 2)
      order({ train: s.horizon.find.lesson })
      locked++
    }
    const notes = s.campaign.horizon.notes
    job("lift")
    tick(2)
    w.importSave(w.exportSave())
    s = w.snapshot()
    assert.equal(s.campaign.horizon.task.work, "lift")
    assert.equal(s.campaign.horizon.notes, notes)
    tick(12)
    job("lift", false)
    assert.equal(s.campaign.horizon.notes, notes + 2)
    assert.equal(s.horizon.find.stage, 2)
    assert.equal(s.campaign.horizon.archive.length, seen.size)
    assert(s.campaign.inventory.includes("item.missing_property"))
    assert.equal(s.campaign.inventory.includes(LOST_COUNTER[series].id), s.horizon.find.total === 3)
    if (s.horizon.find.total === 3) {
      goal.delete(series)
      if (series === 0 && s.heroSurvival.viralLoadRatio > 0)
        assert.equal(s.horizon.work.find((j) => j.work === "rest").cost, 0)
      if (series === 5) assert.equal(s.campaign.vision.heroRadius, 1)
      saves[series] = w.exportSave()
    }
  }
  assert.equal(Object.keys(saves).length, 8)
  assert.equal(seen.size, 24)
  assert(locked > 0)
  console.log("Lost property", {
    campaigns: seen.size,
    items: Object.keys(saves).length,
    blockedAndTrained: locked,
    crossings: legs,
  })
  saves.full = w.exportSave()
  w.free()
  return saves
}
module.exports = { check }
if (require.main === module)
  loadRuntime()
    .then(check)
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
