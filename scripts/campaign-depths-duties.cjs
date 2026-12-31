// The return to Bresme has two entrances. Exercise both and prove neither
// passage under the inhabited cave charges the six-hour road a second time.
const assert = require("node:assert/strict")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")

function verify(Runtime) {
  const w = new Runtime(),
    saves = {}
  const snap = () => w.snapshot()
  const c = () => snap().campaign
  const send = (a, ok = true) => assert.equal(w.campaignAction(a).accepted, ok, JSON.stringify(a))
  const d = (depths, ok = true) => send({ depths }, ok)
  const copy = () => w.importSave(w.exportSave())
  const where = () => {
    const { scene, room, cargo, route, field } = c()
    return { scene, room, route, cargo, field: field.position, hero: snap().heroMap }
  }
  const visit = (stop, subject, active = false) => {
    const at = where(),
      clock = snap().clockSeconds
    d({ help: stop })
    const run = c().depths.run
    assert.equal(run.duty, stop)
    assert.equal(run.inPlace, true)
    assert.equal(run.trace.phase, "inspect")
    assert.equal(run.trace.subject, subject)
    send("return", false)
    d({ trace: "watch" })
    copy()
    assert.deepEqual(where(), at)
    d("withdraw")
    assert.equal(c().depths.replies?.[stop], undefined)
    assert.equal(snap().clockSeconds, clock)
    d({ help: stop })
    d({ trace: active ? "commit" : "watch" })
    d({ trace: "close" })
    d("auto")
    w.tick(120)
    assert.equal(c().depths.run?.note, "clear")
    copy()
    d("bank")
    d("bank", false)
    assert.equal(c().depths.replies[stop], active ? 2 : 1)
    d({ help: stop }, false)
    assert.deepEqual(where(), at)
    assert.equal(snap().clockSeconds - clock, 120)
    assert.equal(snap().roster.heroAssigned, false)
    saves[stop + "Reply"] = w.exportSave()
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
  const clock = snap().clockSeconds
  d({ help: "threshold" }, false)
  const cell = snap().hexes.findIndex((h) => h.q === 6 && h.r === 0)
  const foot = snap().footRoutes
  saves.studio = w.exportSave()
  const { exposed, rescue, limit } = foot.routes[cell]
  send({ foot: { move: { from: foot.from, cell, exposed, rescue, limit } } })
  assert.equal(snap().clockSeconds - clock, 360)
  assert.equal(c().field.position, cell)
  saves.walk = w.exportSave()
  visit("threshold", "hare")
  assert.equal(c().field.position, cell)
  send("travel")
  assert.equal(c().scene, "threshold")
  assert.equal(snap().clockSeconds - clock, 480)
  send("return")
  assert.equal(snap().clockSeconds - clock, 840)
  assert.equal(c().field.position, undefined)
  w.importSave(saves.studio)
  send("travel")
  saves.threshold = w.exportSave()
  assert.equal(snap().clockSeconds - clock, 360)
  visit("threshold", "hare")
  send("cross")
  saves.cistern = w.exportSave()
  visit("cistern", "chitin")
  send("listen")
  saves.archive = w.exportSave()
  visit("archive", "guardian", true)
  send("keep")
  assert.equal(c().kept, 1)
  assert.equal(snap().clockSeconds - clock, 1080)
  assert.equal(snap().roster.heroAssigned, true)
  assert.equal(c().scene, "home")
  w.tick(600)
  send("repeat")
  send("descend")
  for (let i = 0; i < 4; i++) {
    const scene = c().scene
    if (scene === "archive") break
    if (scene === "fight") {
      d({ enter: "drift" }, false)
      d({ help: "gallery" }, false)
      send("auto")
      w.tick(120)
      continue
    }
    if (scene === "gallery") {
      saves.gallery = w.exportSave()
      visit("gallery", "bouche")
    }
    send("listen")
  }
  assert.equal(c().scene, "archive")
  send("share")
  assert.equal(c().shared, 1)
  assert.deepEqual(Object.keys(c().depths.replies).sort(), ["archive", "cistern", "gallery", "threshold"])
  w.tick(600)
  saves.complete = w.exportSave()
  const direct = snap().clockSeconds
  d({ enter: "drift" })
  assert.equal(snap().clockSeconds - direct, 360)
  assert.deepEqual(snap().heroMap, { q: 6, r: 0 })
  const repeat = c().depths.run
  assert.equal(repeat.inPlace, false)
  assert.ok(repeat.guardBonus >= 1 && repeat.lightBonus >= 1 && repeat.tonics === 2 && repeat.gateBonus >= 1)
  d("withdraw")
  assert.equal(snap().clockSeconds - direct, 720)
  assert.deepEqual(snap().heroMap, { q: 0, r: 3 })
  w.free()
  console.log(
    "Bresme duties passed both approaches, all four stops, both story paths, save and exact turn cost.",
  )
  return saves
}
module.exports = { verify }
if (require.main === module)
  loadRuntime()
    .then(verify)
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
