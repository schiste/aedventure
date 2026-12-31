// Replay the investigation through the public runtime. The route chooses dry
// neighbours only. Progress comes entirely from commands, never save edits.
const assert = require("node:assert/strict")
const path = require("node:path")
const { readFileSync } = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const grid = readFileSync(path.resolve(__dirname, "../packages/add-content/src/content/expedition-grid.bin"))
const sites = require("../packages/add-content/src/content/horizon-sites.json")
const cases = require("../packages/add-content/src/content/horizon-investigations.json")
const id = ({ q, r }) => q + Math.floor(r / 2) + 144 + (r + 96) * 240
const xy = (at) => {
  const r = Math.floor(at / 240) - 96
  return { r, q: (at % 240) - 144 - Math.floor(r / 2) }
}

function approach(local, from, goal) {
  const prior = new Map([[from, null]])
  const steps = [from]
  for (const at of steps) {
    if (at === goal) {
      const route = []
      for (let i = goal; i !== from; i = prior.get(i)) route.push(i)
      return route.reverse()
    }
    const { q, r } = xy(at)
    for (const [x, y] of [
      [1, 0],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [0, -1],
      [1, -1],
    ]) {
      const j = id({ q: q + x, r: r + y })
      if (prior.has(j) || local.has(j) || xy(j).q !== q + x || !grid[4 * j]) continue
      prior.set(j, at)
      steps.push(j)
    }
  }
  throw Error("No dry path to " + goal)
}

function verify(Runtime) {
  const saves = {}
  const w = new Runtime()
  const send = (action, ok = true) =>
    assert.equal(w.campaignAction(action).accepted, ok, JSON.stringify(action))
  const cmd = (horizon, ok = true) => send({ horizon }, ok)
  let s = w.snapshot()
  const refresh = () => {
    s = w.snapshot()
  }
  const got = (at) => s.campaign.horizon?.records.some((x) => x.cell === at && x.solved)
  const infer = (file, choice, ok = true) => cmd({ inquiry: { compare: { file, choice } } }, ok)
  const sign = (reading, parts, ok = true) => cmd({ inquiry: { sign: { reading, parts } } }, ok)
  const foot = (q, r) => {
    const cell = s.hexes.findIndex((x) => x.q === q && x.r === r)
    const { exposed, limit, rescue } = s.footRoutes.routes[cell]
    assert.equal(limit, false)
    send({ foot: { move: { from: s.footRoutes.from, cell, exposed, limit, rescue } } })
    refresh()
    assert.deepEqual(s.heroMap, { q, r })
  }
  const work = (work) => {
    cmd({ start: { at: s.horizon.at, work } })
    w.tick(13)
    refresh()
    assert.equal(s.campaign.horizon.task, null)
  }
  let rests = 0,
    steps = 0
  const rest = () => {
    if (!s.horizon.record.surveyed) work("investigate")
    if (s.campaign.horizon.packs < 6 && !s.horizon.record.searched) work("explore")
    if (s.campaign.horizon.packs < 6 && s.horizon.stock) work("harvest")
    work("rest")
    rests++
  }
  const travel = (to, anchor) => {
    const { at: from, steps: offers } = s.horizon
    const offer = offers.find((e) => e.to === to && e.allowed)
    assert.ok(offer && !offer.limit, "No safe exit to " + to + " from " + from)
    const before = s.clockSeconds
    cmd({ step: { from, to, limit: false } })
    refresh()
    steps++
    assert.equal(s.horizon.at, to)
    assert.equal(s.clockSeconds - before, 60)
    if (s.campaign.horizon.encounter) {
      cmd({ resolve: { at: to, face: true } })
      refresh()
    }
    if (to !== anchor && s.heroSurvival.viralLoadRatio > 0.64) rest()
  }
  send("begin")
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    send({ crossing: { go: { from, to } } })
    from = to
  }
  // Recover at the Studio first. No step should spend the hero's only reserve.
  w.tick(245)
  refresh()
  const local = new Set(s.hexes.map(id))
  const home = s.horizon.at
  foot(2, 4)
  const anchor = s.horizon.at
  infer(0, 2, false)
  let count = 0
  for (const [at, item, puzzle] of sites) {
    for (const to of approach(local, s.horizon.at, at)) travel(to, anchor)
    if (!s.horizon.record.surveyed) work("investigate")
    if (!s.horizon.record.searched) work("explore")
    assert.equal(s.horizon.puzzle, puzzle)
    cmd({ answer: { at, choice: [1, 2, 0, 2, 1, 0][puzzle] } })
    refresh()
    assert.ok(got(at) && s.campaign.inventory.includes(item))
    if (at === 24388) saves.first = w.exportSave()
    if (at === 24389) saves.pair = w.exportSave()
    const file = cases.findIndex((v) => v.cells.includes(at))
    const { answer, cells } = cases[file]
    const fragments = cells.filter(got).length
    if (fragments === 1) infer(file, answer, false)
    if (fragments !== 2) continue
    infer(file, (answer + 1) % 3)
    infer(file, answer)
    infer(file, answer, false)
    count++
    w.importSave(w.exportSave())
    refresh()
    assert.equal(s.campaign.horizon.dossier.guesses[file].linked, true)
    if (count >= 3) {
      assert.equal(s.horizon.reading.home, false)
      sign("seal", s.horizon.reading.parts, false)
    }
  }
  assert.equal(count, 6)
  assert.equal(s.horizon.reading.parts, 12)
  saves.field = w.exportSave()
  const trail = s.campaign.horizon.trail.slice().reverse()
  for (const to of [...trail.slice(1), anchor]) {
    if (to === anchor && s.heroSurvival.viralLoadRatio > 0) rest()
    travel(to, anchor)
  }
  foot(0, 3)
  assert.equal(s.horizon.at, home)
  assert.equal(s.horizon.reading.home, true)
  const stash = s.campaign.horizon.notes,
    memory = s.campaign.memory
  saves.ready = w.exportSave()
  for (const choice of ["share", "seal"]) {
    w.importSave(saves.ready)
    sign(choice, 11, false)
    sign(choice, 12)
    sign(choice, 12, false)
    w.runOfflineCatchup(86_400)
    refresh()
    assert.equal(s.campaign.horizon.dossier.reading, choice)
    assert.equal(s.campaign.horizon.dossier.paid, 12)
    assert.equal(s.campaign.memory, memory + (choice === "share" ? 12 : 0))
    assert.equal(s.campaign.horizon.notes, stash + (choice === "seal" ? 24 : 0))
    saves[choice] = w.exportSave()
  }
  w.free()
  console.log(
    "Investigations passed",
    steps,
    "steps,",
    rests,
    "rests, 36 locations, 6 inferences, both permanent choices",
  )
  return saves
}
module.exports = { verify, approach }
if (require.main === module)
  loadRuntime()
    .then(verify)
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
