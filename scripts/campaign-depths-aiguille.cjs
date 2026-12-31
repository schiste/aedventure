// Follow the named-site replay home. The walking survey earns both finds.
// All decisions use the public runtime, including the two evening projects.
const assert = require("node:assert/strict")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { verify: investigate } = require("./campaign-horizon-investigations.cjs")

function verify(Runtime) {
  const w = new Runtime()
  const saves = {}
  w.importSave(investigate(Runtime).ready)
  const snap = () => w.snapshot()
  const campaign = () => snap().campaign
  const book = () => campaign().depths
  const send = (action, ok = true) =>
    assert.equal(w.campaignAction(action).accepted, ok, JSON.stringify(action))
  const d = (depths, ok = true) => send({ depths }, ok)
  const answer = (aiguille, ok = true) => d({ aiguille }, ok)
  const restore = () => w.importSave(w.exportSave())
  const earn = () => {
    d("auto")
    w.tick(120)
    assert.equal(book().run.note, "clear")
    d("bank")
    d("bank", false)
  }

  send("play")
  send("restore")
  w.tick(500)
  send("recruit")
  w.tick(300)
  send("flywheel")
  send("gather")
  w.tick(300)
  for (const order of ["travel", "cross", "listen", "share", "loft", "stay"]) send(order)
  for (let i = 0; i < 3; i++) {
    d({ enter: "drift" })
    earn()
  }
  answer("check", false)
  saves.waiting = w.exportSave()
  for (const project of ["drill", "stylus"]) {
    const plan = { project, duo: [0, 1] }
    send({ town: { evening: { plan } } })
    send({ town: { evening: { start: plan } } })
    w.tick(240)
  }
  const bag = campaign().inventory
  for (const id of ["manifest", "needle_book", "needle_gauge"]) assert.ok(bag.includes("item." + id))
  const stock = campaign().town.supplies
  assert.ok(snap().career.stationed)
  saves.studio = w.exportSave()
  answer("teach", false)
  answer("claim")
  restore()
  assert.equal(book().aiguille, "mistake")
  assert.equal(campaign().town.supplies, stock)
  assert.deepEqual(campaign().inventory, bag)
  answer("check")
  saves.checked = w.exportSave()
  answer("promise")
  answer("cancel")
  answer("teach")
  restore()
  answer("promise", false)
  assert.equal(book().aiguille, "lesson")
  saves.lesson = w.exportSave()
  d({ enter: "piaf" })
  const protectedRun = book().run.guardBonus
  d("withdraw")

  w.importSave(saves.checked)
  answer("promise")
  saves.pledge = w.exportSave()
  for (const decision of ["retreat", "pack", "use"]) {
    d({ enter: "piaf" })
    assert.equal(book().run.guardBonus, protectedRun - 1)
    d("seek")
    w.tick(120)
    assert.equal(book().run.find, "decide")
    answer("cancel", false)
    if (decision === "use") saves.spare = w.exportSave()
    d(decision === "pack" ? "pack" : "use")
    restore()
    assert.equal(book().aiguille, "promised")
    assert.equal(campaign().town.supplies, stock)
    if (decision === "retreat") d("withdraw")
    else earn()
    if (decision !== "use") assert.equal(book().aiguille, "promised")
  }
  saves.receipt = w.exportSave()
  restore()
  assert.equal(book().aiguille, "delivered")
  assert.equal(book().lastSupplies, 7)
  assert.equal(campaign().town.supplies, stock + 7)
  assert.equal(book().relics.needle, 1)
  assert.deepEqual(campaign().inventory, bag)
  answer("cancel", false)
  answer("teach", false)
  d({ enter: "piaf" })
  assert.equal(book().run.gateBonus, 1)
  d("withdraw")
  d({ enter: "cellar" })
  assert.equal(book().run.gateBonus, 0)
  d("withdraw")
  for (const [which, save] of [
    ["lesson", saves.lesson],
    ["delivered", saves.receipt],
    ["promised", saves.pledge],
  ]) {
    w.importSave(save)
    w.tick(120)
    while (snap().tuning.plan.missing > 0) send({ mastering: "provisions" })
    const duration = snap().tuning.plan.duration
    send("tune")
    restore()
    w.tick(duration + 1)
    assert.equal(snap().tuning.plan.returns, 1)
    restore()
    assert.equal(book().aiguille, which)
    assert.deepEqual(campaign().inventory, bag)
    // After recovery the same crew is back on site. Only a pending
    // commitment can be cancelled, and only once.
    answer("cancel", which === "promised")
    answer("cancel", false)
  }
  w.free()
  console.log(
    "Operation Aiguille passed, two travel finds, both yard projects, both commitments, cancellation, retreat, packing and receipt",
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
