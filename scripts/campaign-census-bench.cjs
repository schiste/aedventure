// Run against a private copy of the playable, post-charter browser fixture.
// No player slot is opened. Repeated surveys use in-game elapsed time and
// the same worker's pricing, tool wear, teaching, save and admission rules.
const assert = require("node:assert/strict")
const fs = require("node:fs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const path = process.argv[2] || process.env.CENSUS_FIXTURE
if (!path)
  throw new Error(
    "Run CENSUS_FIXTURE=/tmp/census.json node scripts/campaign-region-smoke.cjs first, then supply that path.",
  )

async function run() {
  const Game = await loadRuntime()
  const g = new Game()
  const source = JSON.parse(fs.readFileSync(path, "utf8"))
  require("./campaign-replay-matrix.cjs")(Game, JSON.stringify(source))
  // Fund repeated transactions in the benchmark copy only.
  source.campaign.memory = 100
  source.campaign.town.supplies = 220
  const get = () => g.snapshot().campaign.census
  function act(census, expected = true) {
    const reply = g.campaignAction({ census })
    assert.equal(reply.accepted, expected, JSON.stringify([census, reply.blocker]))
  }
  try {
    g.importSave(JSON.stringify(source))
    const id = get().selected
    act({ send: id })
    act({ send: id }, false)
    act({ visit: get().count }, false)
    if (get().stone) act("collect")
    while (get().count < 524288) {
      const first = get().count
      if (get().period === get().waves.at(-1)[1]) g.tick(120)
      act({ survey: first })
      act({ survey: first }, false)
      assert.equal(get().count, first * 2)
      const learned = get().contacts.find((r) => r[0] === first)
      assert.equal(learned[2], 1)
      if (first === 128) assert.equal(learned[3], id + 1)
    }
    const last = get().count - 1
    act({ visit: last })
    const saved = g.exportSave()
    if (process.argv[3]) fs.writeFileSync(process.argv[3], saved, { mode: 0o600, flag: "wx" })
    // A trained neighbour can choose to teach within their own workshop.
    // Test a private fork. Preserve the benchmark and crash recovery saves.
    act({visit: 0})
    if (get().wear) act("repair")
    assert.equal(get().nextPupil, 2)
    const workshop = g.exportSave()
    act({plan: [12, 4, 2, false]})
    act({plan: [12, 4, 2, true]}, false)
    g.runOfflineCatchup(3600)
    assert.equal(get().wear, 0)
    assert.equal(get().stone, 0)
    assert(get().period > JSON.parse(workshop).campaign.census.period)
    g.importSave(workshop)
    assert(g.campaignAction("watch").accepted)
    act({plan: [12, 4, 2, true]})
    g.runOfflineCatchup(3600)
    assert.equal(get().period, JSON.parse(workshop).campaign.census.period)
    assert.equal(get().wear, 0)
    g.importSave(workshop)
    act({plan: [12, 4, 2, true]})
    const planned = g.exportSave()
    require("./campaign-replay-matrix.cjs")(Game, planned)
    const council = JSON.parse(planned)
    council.campaign.region.sites[0].authority = "council"
    g.importSave(JSON.stringify(council))
    act({quarry: 8}, false)
    g.runOfflineCatchup(3600)
    assert.equal(get().wear,0)
    assert.equal(get().shift,0)
    assert(!get().plan)
    g.importSave(planned)
    g.runOfflineCatchup(3600)
    assert.equal(get().stone, 4)
    assert.equal(get().shift, 0)
    assert.equal(get().wear, 2)
    g.importSave(g.exportSave())
    act({visit: 2})
    assert.deepEqual(get().contacts.find(r => r[0] === 2).slice(2), [1,1])
    act({send: 2}, false)
    if (process.argv[3]) await require("./campaign-workshop-orders.cjs")(workshop)
    g.importSave(saved)
    // Fill two contact lists using the real visit command. The first
    // directly taught neighbour must be recoverable from a compact page,
    // including across export, and must never pay a duplicate lesson.
    for (let person = 0; person < 256; person++) act({visit: person})
    const evicted = get()
    assert(evicted.contacts.length <= 128 && !evicted.contacts.some(r => r[0] === id))
    assert(evicted.lessons.some(([page,method,mask]) =>
      page === Math.floor(id/32) && method === 1 && (mask >>> (id%32) & 1)))
    g.importSave(g.exportSave())
    act({visit: id})
    const recovered = get().contacts.find(r => r[0] === id)
    assert.deepEqual(recovered.slice(2), [1,0])
    const price = g.snapshot().campaign.memory
    act({send: id}, false)
    assert.equal(g.snapshot().campaign.memory, price)
    act({visit: 128})
    assert.equal(get().contacts.find(r => r[0] === 128)[3], id+1)
    const stats = []
    let result
    for (let i = 0; i < 9; i++) {
      const before = performance.now()
      g.importSave(saved)
      const loaded = performance.now()
      assert.equal(get().selected, last)
      g.runOfflineCatchup(28800)
      const caught = performance.now()
      const current = g.exportSave()
      stats.push([loaded - before, caught - loaded, performance.now() - caught])
      if (result) assert.equal(current === result, true, "non-reproducible catchup")
      result = current
    }
    const state = JSON.parse(result)
    const people = state.campaign.census
    assert.equal(people.count, 524288)
    assert(people.produced > JSON.parse(saved).campaign.census.produced)
    assert.equal(
      people.skills.reduce((a, b) => a + b),
      people.count,
    )
    assert.equal(people.contacts.find((r) => r[0] === last)[2], 1)
    // Check disputes on a separate branch, after measuring the original save.
    assert(people.delivered > 0)
    act({ compare: [0, false] }, false)
    const memory = state.campaign.memory
    act({ compare: [0, true] })
    assert.equal(g.snapshot().campaign.memory, memory - 1)
    assert.equal(get().wear, 0)
    act({ compare: [0, true] }, false)
    act({ compare: [1, true] }, false)
    const answered = g.exportSave()
    g.importSave(answered)
    g.tick(480)
    act({ compare: [0, true] }, false)
    act({ compare: [1, false] }, false)
    act({ quarry: 1 })
    g.tick(240)
    act({ compare: [1, false] }, false)
    act("pause")
    const cargo = get().stone
    assert(cargo >= 3)
    act({ compare: [1, false] })
    assert.equal(get().stone, cargo - 3)
    assert.equal(get().accounts, 10)
    assert.equal(get().vein, 30)
    assert.equal(get().letters, 2)
    const timings = Array.from({ length: 3 }, (_, col) => {
      const times = stats.map((row) => row[col]).sort((a, b) => a - b)
      return [times[4], times[8]].map((x) => Number(x.toFixed(2)))
    })
    console.log(
      JSON.stringify({
        people: people.count,
        promoted: people.contacts.length,
        shifts: people.period,
        order: state.campaign.orders,
        credit: state.campaign.lastOffline,
        saveBytes: Buffer.byteLength(result),
        censusBytes: Buffer.byteLength(JSON.stringify(people)),
        medianAndMaxMs: { load: timings[0], advance: timings[1], export: timings[2] },
      }),
    )
  } finally {
    g.free()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
