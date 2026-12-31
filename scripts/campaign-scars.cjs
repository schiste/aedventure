// A scar earned by actively accepting deeper floors. No fixture writes to
// the survival total, the deterministic offer, the purse or the inventory.
const assert = require("node:assert/strict")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const catalog = require("../legacy/add/documentation/object-templates.json").templates.EchoScarSystemConfig
  .catalog_tbd
function verify(Runtime) {
  const w = new Runtime()
  const send = (a, ok = true) => assert.equal(w.campaignAction(a).accepted, ok, JSON.stringify(a))
  const campaign = () => w.snapshot().campaign
  const scars = () => campaign().scars
  const delve = (depths) => send({ depths })
  const scar = (scar, ok = true) => send({ scar }, ok)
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
  assert.equal(scars(), undefined)
  const quiet = w.exportSave()
  scar("brew", false)
  delve({ enter: "drift" })
  for (const trace of ["open", "watch", "close"]) delve({ trace })
  delve("auto")
  w.tick(120)
  delve("bank")
  assert.equal(campaign().horizon.notes, 1)
  assert.equal(scars(), undefined)

  delve({ enter: "drift" })
  let depth = 1
  for (; depth <= 20; depth++) {
    delve("auto")
    w.tick(120)
    if (!campaign().depths.run) break
    assert.equal(campaign().depths.run.note, "clear")
    delve("deeper")
  }
  assert.ok(depth > 1 && depth <= 20)
  assert.equal(campaign().depths.result, "scar")
  assert.equal(w.snapshot().heroSurvival.echoScars, 1)
  // The hard descent has unlocked the guardian's courier run.
  // Earn seven real supplies in the Salle Piaf before attempting a cure.
  assert.ok(campaign().depths.clears >= 3)
  delve({ enter: "piaf" })
  delve("seek")
  w.tick(120)
  assert.equal(campaign().depths.run.find, "decide")
  delve("use")
  delve("auto")
  w.tick(120)
  delve("bank")
  assert.equal(campaign().depths.lastSupplies, 7)
  const first = scars()
  assert.equal(first.pending, 1)
  assert.equal(first.muffled, false)
  assert.equal(new Set(first.offers).size, 3)
  assert.ok(first.offers.every((kind) => catalog.some((x) => x.scar_id === kind)))
  const pending = w.exportSave()
  w.importSave(pending)
  w.runOfflineCatchup(24 * 3600)
  assert.deepEqual(scars(), first)

  const invalid = catalog.find((c) => !first.offers.includes(c.scar_id)).scar_id
  scar({ select: { turn: first.turn, kind: invalid } }, false)
  let after
  for (const kind of first.offers) {
    w.importSave(pending)
    const selection = { select: { turn: first.turn, kind } }
    scar(selection)
    scar(selection, false)
    assert.equal(scars().stacks[kind], 1)
    assert.equal(scars().pending, 0)
    assert.equal(scars().muffled, kind === "echo_scar_muffled_world")
    after = w.exportSave()
    const old = campaign().town.supplies
    assert.ok(old >= 2)
    scar("brew")
    scar("brew", false)
    assert.equal(campaign().horizon?.notes ?? 0, 0)
    assert.equal(campaign().town.supplies, old - 2)
    assert.equal(scars().doses, 1)
    w.importSave(w.exportSave())
    scar({ treat: { kind, stacks: 2 } }, false)
    scar({ treat: { kind, stacks: 1 } })
    scar({ treat: { kind, stacks: 1 } }, false)
    assert.equal(scars()?.stacks[kind], undefined)
    assert.equal(w.snapshot().heroSurvival.echoScars, 0)
  }
  w.free()
  console.log("Scar route passed at depth", depth, "with offers", first.offers)
  return { quiet, pending, after }
}
module.exports = { verify }
if (require.main === module)
  loadRuntime()
    .then(verify)
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
