// A real council. Spend only a quoted reward, never edit a save.
const assert = require("node:assert/strict")
const path = require("node:path")
const { readFileSync, readdirSync } = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { FAIR } = require("../packages/add-content/dist/content/fair-stories.js")
const { HEARINGS } = require("../packages/add-content/dist/content/hearings.js")
function checkHearings(w) {
  for (const story of HEARINGS) {
    for (const pair of [story.title, story.scene, story.lead, ...story.choices, ...story.aftermath]) {
      assert.equal(pair.length, 2)
      assert(pair.every(text => text.trim().length > 0), story.id)
    }
  }
  const campaign = () => w.snapshot().campaign
  const initial = w.exportSave()
  const before = campaign()
  assert(before.hearings.ready)
  const hearing = { case: 0, cycle: before.cycle, second: true }
  assert(w.campaignAction({ hearing }).accepted)
  const signed = w.exportSave()
  w.importSave(signed)
  assert.deepEqual(campaign().hearings.receipts[0].choice, hearing)
  assert.equal(campaign().town.notes, Math.min(240, before.town.notes + 1))
  assert(!w.campaignAction({ hearing: { ...hearing, second: false } }).accepted)
  assert.equal(campaign().hearings.receipts.length, 1)
  w.importSave(initial)
}
function check(Runtime) {
  const w = new Runtime()
  const save = () => w.exportSave()
  const c = () => w.snapshot().campaign
  const send = (a, allowed = true) => assert.equal(w.campaignAction(a).accepted, allowed, JSON.stringify(a))
  const actions = (steps) => steps.forEach((a) => send(a))
  send("begin")
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    send({ crossing: { go: { from, to } } })
    from = to
  }
  actions(["play", "restore"])
  w.tick(520)
  send("recruit")
  w.tick(300)
  actions(["flywheel", "gather"])
  w.tick(300)
  const fair = () => c().fair
  assert(!fair())
  send({ fair: { ticket: 0, second: false, packed: false } }, false)
  actions(["travel", "cross", "listen", "share", "loft", "stay"])
  assert(fair().ready)
  checkHearings(w)
  const initial = save()
  const before = fair().offered
  w.runOfflineCatchup(3600)
  assert(fair().offered > before)
  assert.equal(fair().receipts.length, 0)
  w.tick(3900)
  assert.equal(fair().offered, 32)
  const waiting = save()
  const source = path.resolve(__dirname, "../lore/worldbuilding")
  const files = readdirSync(source, { recursive: true })
    .map((s) => String(s))
    .filter(
      (s) =>
        s.endsWith(".md") &&
        !["voltage_cathedral.md", "README.md"].includes(path.basename(s)) &&
        /## Quest Hooks/.test(readFileSync(path.join(source, s), "utf8")),
    )
    .map((s) => path.basename(s, ".md"))
  assert.deepEqual([...files].sort(), FAIR.map((f) => f.key).sort())
  const checkpoints = { initial, waiting }
  for (const second of [false, true]) {
    w.importSave(waiting)
    for (let ticket = 0; ticket < FAIR.length; ticket++) {
      const row = FAIR[ticket]
      for (const text of [
        row.name,
        row.question,
        ...row.actions.flatMap((a) => [a.label, a.result]),
        ...row.reward,
      ]) {
        assert.equal(text.length, 2)
        assert(
          text.every((s) => s.length >= 4),
          row.key,
        )
      }
      assert.equal(fair().receipts.length, ticket)
      const pick = { ticket, second, packed: fair().packed[Number(second)] }
      send({ fair: { ...pick, packed: !pick.packed } }, false)
      send({ fair: pick })
      send({ fair: pick }, false)
      w.importSave(save())
      assert.equal(fair().receipts[ticket].ticket, ticket)
      assert.equal(fair().receipts[ticket].second, second)
      assert(c().inventory.includes("item.fair_book"))
      assert(c().town.notes <= 240 && c().town.food <= 240 && c().town.scrap <= 240)
      if ([1, 15, 16, 31].includes(ticket)) checkpoints["after" + ticket] = save()
    }
    assert(!fair().ready)
  }
  console.log("Both replies to each of 32 sources, replay, caps, idle wait and council passed")
  return checkpoints
}
module.exports = { check }
if (require.main === module)
  loadRuntime()
    .then(check)
    .catch((e) => {
      console.error(e)
      process.exitCode = 1
    })
