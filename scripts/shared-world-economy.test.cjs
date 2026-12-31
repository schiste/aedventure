// Start with two funded *test* campaigns. The seed can only be installed
// through the test's own temporary SQLite file, never through an HTTP command.
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { host } = require("./shared-world.cjs")
const { DatabaseSync } = require("node:sqlite")
const { mkdtempSync, readFileSync, rmSync } = require("node:fs")
const { tmpdir } = require("node:os")
const { join } = require("node:path")
const { randomUUID } = require("node:crypto")
const assert = require("node:assert/strict")
async function run() {
  const fixture = JSON.parse(readFileSync(process.argv[2], "utf8"))
  fixture.campaign.memory = 10
  const dir = mkdtempSync(join(tmpdir(), "relay-proof-"))
  let now = 1900000000000
  const options = { file: join(dir, "test.db"), clock: () => now }
  let world = await host(options)
  const stop = () => new Promise((resolve) => world.server.close(resolve))
  const send = async (token, command, revision, id = randomUUID(), status = 200) => {
    const response = await fetch(world.url + "/relay", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ version: 1, id, revision, command }),
    })
    assert.equal(response.status, status, JSON.stringify(command))
    return response.json()
  }
  try {
    const a = world.invite(),
      b = world.invite()
    const db = new DatabaseSync(options.file)
    try {
      // Only the donor knows the first method in the recipient's oldest household.
      const recipient = structuredClone(fixture)
      assert(fixture.campaign.town.residents[0].practice.methods & 1)
      recipient.campaign.town.residents[0].practice.methods &= ~1
      const seed = db.prepare("UPDATE camp SET save=? WHERE id=?")
      assert.equal(seed.run(JSON.stringify(fixture), 1).changes, 1)
      assert.equal(seed.run(JSON.stringify(recipient), 2).changes, 1)
    } finally {
      db.close()
    }
    const memory = (reply) => JSON.parse(reply.save).campaign.memory
    let x = await send(a, { guild: "join" }, 0)
    let y = await send(b, { guild: "join" }, 0)
    assert(x.accepted && y.accepted)
    // A real WASM quote can go to the native host unchanged. Two retries
    // must cost exactly once, even with a fresh transport ID on the second.
    const Runtime = await loadRuntime()
    const worker = new Runtime()
    const project = (reply) => {
      worker.importSave(reply.save)
      return worker.snapshot()
    }
    const before = project(x)
    const knock = before.storyChoices.find((row) => row.id === "seed.knock")
    assert(knock?.enabled)
    const order = { play: { compose: [knock.key, knock.revision] } }
    const receipt = randomUUID()
    const paid = await send(a, order, x.revision, receipt)
    assert(paid.accepted)
    assert.deepEqual(await send(a, order, x.revision, receipt), paid)
    x = await send(a, order, paid.revision)
    assert(!x.accepted)
    const after = project(x)
    assert.equal(after.resources.bassline, before.resources.bassline - 4)
    assert(after.storyChoices.some((row) => row.id === "seed.stairs"))
    assert(project(y).storyChoices.some((row) => row.id === "seed.knock"))
    const nonce = randomUUID()
    const offer = { guild: { dispatch: 2 } }
    const original = x.revision
    const [first, retry] = await Promise.all([
      send(a, offer, original, nonce),
      send(a, offer, original, nonce),
    ])
    assert(first.accepted)
    assert.deepEqual(first, retry)
    assert.equal(memory(first), 9)
    await stop()
    now += 59000
    world = await host(options)
    assert.deepEqual(await send(a, offer, original, nonce), first)
    y = await send(b, { guild: "collect" }, y.revision)
    assert(!y.accepted)
    assert.equal(memory(y), 10)
    now += 1000
    y = await send(b, { guild: "collect" }, y.revision)
    assert(y.accepted)
    assert.equal(y.bulletin.deliveries, 1)
    assert.equal(memory(y), 11)
    assert(y.bulletin.lessons.some(([method, author]) => method === 1 && author === 1))
    assert(y.bulletin.lessons.every(([, author]) => author === 1))
    y = await send(b, { guild: { study: 1 } }, y.revision)
    assert(y.accepted)
    assert(JSON.parse(y.save).campaign.town.residents[0].practice.methods & 1)
    assert.equal(memory(y), 11)
    y = await send(b, { guild: "collect" }, y.revision)
    assert(!y.accepted)
    x = await send(a, { guild: { challenge: 2 } }, first.revision)
    assert.equal(memory(x), 8)
    await send(a, offer, original, nonce, 409)
    y = await send(b, { guild: { accept: [1, 1] } }, y.revision)
    assert(y.accepted)
    assert.equal(memory(y), 10)
    assert.equal(y.bulletin.victories, 1)
    y = await send(b, { guild: { accept: [1, 1] } }, y.revision)
    assert(!y.accepted)
    y = await send(b, { guild: "collect" }, y.revision)
    assert.equal(memory(y), 12)
    x = await send(a, { guild: { serve: "supplier" } }, x.revision)
    assert(x.accepted)
    y = await send(b, { guild: { serve: "envoy" } }, y.revision)
    assert(y.accepted)
    for (const [member, reply] of [
      [a, x],
      [b, y],
    ]) {
      const award = await send(member, { guild: "collect" }, reply.revision)
      assert.equal(memory(award), memory(reply) + 2)
      assert(!(await send(member, { guild: "collect" }, award.revision)).accepted)
    }
    const archived = join(dir, "backup.db")
    const length = world.verify()
    assert(length > 10)
    world.backup(archived)
    // An invite issued after the checkpoint has no gameplay state yet.
    const empty = world.invite()
    for (let i = 0; i < 65; i++) await send(empty, "resume", 0)
    assert.equal(world.verify(), length + 1)
    await stop()
    // Refuse to serve an inconsistent world. Perform this edit on the test DB only.
    const broken = new DatabaseSync(options.file)
    broken.prepare("UPDATE camp SET save=NULL WHERE id=1").run()
    broken.close()
    await assert.rejects(host(options), /replay mismatch/)
    world = await host({ ...options, file: archived })
    assert.equal(world.verify(), length)
    const recovered = await send(b, "resume", 0)
    assert(project(await send(a, "resume", 0)).storyChoices.some((row) => row.id === "seed.stairs"))
    console.log("The host accepted the WASM story, debited once and restored the correct room after replay")
    assert.equal(memory(recovered), 14)
    assert.equal(recovered.bulletin.deliveries, 1)
    assert.equal(recovered.bulletin.victories, 1)
    assert.equal(recovered.bulletin.claimable, false)
    // The second camp still has no direct contact with the first camp's
    // story. Walk to a new teacher and send her method through the relay.
    const home = project(recovered)
    const cell = home.hexes.findIndex((h) => h.q === 0 && h.r === 4)
    const { exposed, limit, rescue } = home.footRoutes.routes[cell]
    let visitor = await send(
      b,
      {
        play: {
          foot: {
            move: {
              from: home.footRoutes.from,
              cell,
              exposed,
              limit,
              rescue,
            },
          },
        },
      },
      recovered.revision,
    )
    assert(visitor.accepted)
    for (const id of ["river.meet", "river.filter"]) {
      const offer = project(visitor).storyChoices.find((row) => row.id === id)
      assert(offer?.enabled)
      visitor = await send(b, { play: { compose: [offer.key, offer.revision] } }, visitor.revision)
      assert(visitor.accepted)
    }
    const dispatch = await send(b, { guild: { dispatch: 1 } }, visitor.revision)
    assert(dispatch.accepted)
    const recipient = await send(a, "resume", 0)
    const early = await send(a, { guild: { study: 256 } }, recipient.revision)
    assert(!early.accepted)
    now += 60_000
    const learned = await send(a, { guild: { study: 256 } }, early.revision)
    assert(learned.accepted)
    const learner = project(learned).campaign.town.residents.find((p) => p.practice.methods & 256)
    assert.equal(learner.practice.sources[8].guild, 2)
    assert(world.verify() > length)
    worker.free()
    console.log("The new village taught a second player's household through a timed guild shipment")
    console.log(
      "Verified replay, checkpoint rotation, refusal of damaged state and restoration of a private backup",
    )
    console.log(
      "Shared economy passed · concurrent duplicate, 60s shipment across restart, stale retry, stakes, two duties and single collection",
    )
  } finally {
    await stop()
    rmSync(dir, { recursive: true, force: true })
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
