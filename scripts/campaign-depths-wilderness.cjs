// An actual walking route to one entrance of every wilderness family.
// Never assign a location, surveyed record, tool, skill or survival value.
const assert = require("node:assert/strict")
const { approach } = require("./campaign-horizon-investigations.cjs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const id = ({ q, r }) => q + Math.floor(r / 2) + 144 + (r + 96) * 240
const samples = [
  [24156, "press"],
  [23911, "pipes"],
  [25355, "relay"],
  [26557, "span"],
  [26071, "burrow"],
  [24866, "ferry"],
  [24628, "reed"],
  [26064, "roots"],
  [26249, "cove"],
  [16715, "quarry"],
]

function verify(Runtime) {
  const w = new Runtime(),
    saves = {}
  const get = () => w.snapshot()
  const world = () => get().horizon
  const story = () => get().campaign
  const book = () => story().depths
  const send = (a, ok = true) => assert.equal(w.campaignAction(a).accepted, ok, JSON.stringify(a))
  const outside = (horizon) => send({ horizon })
  const depth = (depths, ok = true) => send({ depths }, ok)
  const work = (work) => {
    outside({ start: { at: world().at, work } })
    w.tick(14)
  }
  send("begin")
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    send({ crossing: { go: { from, to } } })
    from = to
  }
  send("play")
  send("restore")
  w.tick(500)
  send("recruit")
  w.tick(300)
  const s = get()
  const local = new Set(s.hexes.map(id))
  const cell = s.hexes.findIndex((h) => h.q === 2 && h.r === 4)
  const { exposed, limit, rescue } = s.footRoutes.routes[cell]
  assert.ok(!limit && !rescue)
  send({ foot: { move: { from: s.footRoutes.from, cell, exposed, limit, rescue } } })
  let steps = 0
  function walk(at) {
    for (const to of approach(local, world().at, at)) {
      if (get().heroSurvival.viralLoadRatio > 0.64) {
        if (!world().record.surveyed) work("investigate")
        work("rest")
      }
      const from = world().at
      assert.ok(world().steps.some((x) => x.to === to && x.allowed && !x.limit))
      outside({ step: { from, to, limit: false } })
      steps++
      assert.equal(world().at, to)
      if (story().horizon.encounter) outside({ resolve: { at: to, face: true } })
      const sign = world().wilderness
      if (sign && !sign.surveyed) depth({ scout: { at: to, quiet: true } }, false)
      if (steps <= 35 || to === at) {
        if (!world().record.surveyed) work("investigate")
        if (!world().record.searched) work("explore")
      }
    }
  }
  for (const at of [24388, 24389, 24390, 24391, 24152, 24153]) {
    walk(at)
    assert.ok(!world().wilderness)
    outside({ answer: { at, choice: [1, 2, 0, 2, 1, 0][world().puzzle] } })
  }
  const owned = []
  for (const [at, family] of samples) {
    walk(at)
    const site = world().wilderness
    assert.equal(site?.family, family, at + " survey")
    while (!world().wilderness.unlocked) {
      const train = site.skill === "stamina" ? "sustain" : site.skill
      outside({ train })
    }
    saves[family] = w.exportSave()
    const before = get()
    const quiet = { scout: { at, quiet: true } }
    depth({ scout: { at: at + 1, quiet: true } }, false)
    depth({ enter: "drift" }, false)
    depth({ scout: { at, quiet: false } })
    const loud = book().run
    assert.equal(loud.wild.noise, 2)
    assert.ok(loud.haul > 0)
    depth("hide")
    assert.equal(book().run.wild.noise, 0)
    depth("withdraw")
    assert.equal(world().wilderness.returns, 0)
    depth(quiet)
    const run = book().run
    assert.deepEqual(run.board, loud.board)
    assert.equal(run.wild.noise, 0)
    assert.equal(run.haul, 0)
    assert.equal(run.find, "hidden")
    depth("seek")
    w.tick(1)
    const active = book().run
    w.importSave(w.exportSave())
    w.runOfflineCatchup(10000)
    assert.deepEqual(book().run, active)
    w.tick(120)
    assert.equal(book().run.find, "decide")
    depth("bank", false)
    depth("pack")
    depth("auto")
    w.tick(120)
    assert.equal(book().run?.note, "clear", "return from " + family)
    depth("bank")
    depth("bank", false)
    const after = get()
    owned.push(family)
    assert.deepEqual(new Set(book().wild.tools), new Set(owned))
    assert.equal(book().wild.last, family)
    assert.equal(book().lastPrize, null)
    assert.equal(world().wilderness.returns, 1)
    assert.deepEqual(after.heroMap, before.heroMap)
    assert.equal(after.roster.heroAssigned, false)
    assert.deepEqual(after.campaign.horizon.trail, before.campaign.horizon.trail)
    assert.deepEqual(after.heroSurvival.exposure, before.heroSurvival.exposure)
    depth(quiet)
    assert.notEqual(book().run.seed, run.seed)
    depth("withdraw")
  }
  assert.equal(get().heroSurvival.echoScars, 0)
  saves.complete = w.exportSave()
  w.free()
  console.log(
    "Wilderness passed",
    samples.length,
    "families,",
    steps,
    "hours on foot, all tools, active save and no forced return.",
  )
  return saves
}
module.exports = { verify, samples }
if (require.main === module)
  loadRuntime()
    .then(verify)
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
