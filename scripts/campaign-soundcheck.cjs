// Public runtime, no coordinate overrides or adjusted saves.
const assert = require("node:assert/strict")
const path = require("node:path")
const { readFileSync } = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { approach } = require("./campaign-horizon-investigations.cjs")
const { LIVE_ROOMS } = require("../packages/add-content/dist/content/room-stories.js")
const id = ({ q, r }) => q + Math.floor(r / 2) + 144 + (r + 96) * 240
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
  send("play")
  send("restore")
  tick(800)
  send("recruit")
  tick(25)
  send({ recorder: { listen: true } })
  tick(245)
  const clip = (linger = false) => {
    const p = s.campaign.recorder.pending
    if (!p) return
    const receipt = { recorder: { keep: { at: p.at, episode: p.episode, linger } } }
    send(receipt)
    send(receipt, false)
  }
  const disk = new Set(s.hexes.map(id))
  const cell = s.hexes.findIndex((h) => h.q === 2 && h.r === 4)
  const { exposed, limit, rescue } = s.footRoutes.routes[cell]
  send({ foot: { move: { from: s.footRoutes.from, cell, exposed, limit, rescue } } })
  assert(s.campaign.recorder.pending)
  const pending = s.campaign.recorder.pending
  w.importSave(w.exportSave())
  s = w.snapshot()
  assert.deepEqual(s.campaign.recorder.pending, pending)
  clip(true)
  move(24388)
  search()
  assert(s.campaign.inventory.includes("item.postal_roll"))
  const checkpoints = {}
  assert.equal(LIVE_ROOMS.size, 83)
  for (const [key, r] of LIVE_ROOMS) {
    assert.equal(r.cell, key)
    assert(r.city && r.name && r.line[0] && r.line[1])
    // Reachability without testing through the Studio disk.
    assert(approach(disk, 24388, key).length)
  }
  const route = process.env.CAMPAIGN_ALL_ROOMS
    ? [24869, 25608, 22246, ...[...LIVE_ROOMS.keys()].filter((n) => ![24869, 25608, 22246].includes(n))]
    : [24869, 25608, 22246]
  const parts = ["bass", "voice", "keys"]
  for (const [i, at] of route.entries()) {
    const soundcheck = { at, part: parts[i % 3] }
    order({ soundcheck }, false)
    order({ mark: { at: s.horizon.at, destination: at } })
    for (const to of approach(disk, s.horizon.at, at)) move(to)
    if (!s.horizon.record.surveyed) {
      order({ soundcheck }, false)
      finish("investigate")
    }
    if (!i) checkpoints.venue = w.exportSave()
    // Other first site discoveries and loot have their own memories.
    const before = s.campaign.memory
    order({ soundcheck })
    assert.equal(s.campaign.recorder.rooms.length, i + 1)
    order({ soundcheck }, false)
    assert.equal(s.campaign.memory, before + (i === 2 ? 1 : 0))
    if (i % 10 === 9) console.log("Played", i + 1, "venues and walked", legs, "hexes")
    send({ recorder: { premiere: true } }, false)
    w.importSave(w.exportSave())
    s = w.snapshot()
    assert.equal(s.campaign.recorder.rooms.length, i + 1)
  }
  for (const to of approach(disk, s.horizon.at, 24388)) move(to)
  move(id(s.hexes[cell]))
  clip()
  const home = s.hexes.findIndex((h) => h.q === 0 && h.r === 3)
  const quote = s.footRoutes.routes[home]
  send({
    foot: {
      move: { from: cell, cell: home, limit: quote.limit, rescue: quote.rescue, exposed: quote.exposed },
    },
  })
  if (quote.rescue) tick(650)
  assert(s.campaign.recorder.records.some((t) => t.covered))
  assert(s.campaign.recorder.records.some((t) => !t.covered && t.venue))
  checkpoints.home = w.exportSave()
  const notes = s.campaign.horizon.notes
  for (const [leaf, answer] of [0, 1, 1].entries()) {
    send({ recorder: { compare: { leaf, answer: 1 - answer } } })
    assert(s.campaign.recorder.correction)
    assert.equal(s.campaign.recorder.alpha, leaf)
    send({ recorder: { compare: { leaf, answer } } })
    send({ recorder: { compare: { leaf, answer } } }, false)
    assert.equal(s.campaign.recorder.alpha, leaf + 1)
  }
  assert.equal(s.campaign.horizon.notes, notes + 3)
  const available = s.resources.chorus < s.resources.chorusCap
  send({ recorder: "wind" }, available)
  if (available) assert.equal(s.campaign.recorder.wait, 60)
  send({ recorder: "wind" }, false)
  for (const share of [true, false]) {
    w.importSave(checkpoints.home)
    s = w.snapshot()
    const notes = s.campaign.horizon.notes,
      meals = s.campaign.town.supplies
    send({ recorder: { premiere: share } })
    assert.equal(s.campaign.horizon.notes, notes + (share ? 0 : 3))
    assert.equal(s.campaign.town.supplies, meals + (share ? 4 : 0))
    assert.equal(s.campaign.recorder.playback, share)
    send({ recorder: { premiere: !share } }, false)
    send({ recorder: { playback: !share } })
    assert.equal(s.campaign.recorder.playback, !share)
  }
  console.log(
    "Reachable and written",
    LIVE_ROOMS.size,
    "visited",
    s.campaign.recorder.rooms.length,
    "crossings",
    legs,
    "both premiere choices saved",
  )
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
