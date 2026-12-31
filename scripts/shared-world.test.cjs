const { host } = require("./shared-world.cjs")
const assert = require("node:assert/strict")
const { randomUUID } = require("node:crypto")
const { mkdtempSync } = require("node:fs")
const { tmpdir } = require("node:os")
const { join } = require("node:path")
async function check() {
  let now = 1_900_000_000_000
  const options = {
    file: join(mkdtempSync(join(tmpdir(), "aedventure-camps-")), "world.db"),
    clock: () => now,
  }
  let instance = await host(options)
  const call = async (token, command, revision, status = 200, id = randomUUID()) => {
    const response = await fetch(instance.url + "/relay", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ version: 1, id, revision, command }),
    })
    assert.equal(response.status, status, JSON.stringify(command))
    return response.json()
  }
  try {
    assert.equal((await fetch(instance.url + "/app/%zz")).status, 400)
    assert.equal((await fetch(instance.url + "/app/%00")).status, 400)
    const a = instance.invite(),
      b = instance.invite()
    await call("unknown", "resume", 0, 401)
    const start = await call(a, "resume", 0)
    assert.equal(JSON.parse(start.save).campaign.crossing.at, 0)
    await call(a, { play: { crossing: "leave" } }, 0, 409)
    await call(a, { save: start.save }, start.revision, 413)
    await call(a, { save: "invalid" }, start.revision, 422)
    const id = randomUUID()
    const first = await call(a, { play: { crossing: "leave" } }, start.revision, 200, id)
    assert.equal(first.accepted, true)
    assert.deepEqual(await call(a, { play: { crossing: "leave" } }, start.revision, 200, id), first)
    const off = await call(a, { play: { crossing: { go: { from: 0, to: 2 } } } }, first.revision)
    assert.equal(off.accepted, false)
    const step = await call(a, { play: { crossing: { go: { from: 0, to: 1 } } } }, off.revision)
    assert.equal(JSON.parse(step.save).campaign.crossing.at, 1)
    const second = await call(b, "resume", 0)
    assert.equal(JSON.parse(second.save).campaign.crossing.at, 0)
    const joined = await call(a, { guild: "join" }, step.revision)
    const partner = await call(b, { guild: "join" }, second.revision)
    assert.equal(partner.bulletin.posts.length, 2)
    assert(!JSON.stringify(partner.bulletin).includes("save"))
    const refusal = await call(a, { guild: { challenge: 2 } }, joined.revision)
    assert.equal(refusal.accepted, false)
    await new Promise((resolve) => instance.server.close(resolve))
    now += 86_400_000
    instance = await host(options)
    let current = await call(a, "resume", 0)
    assert.equal(current.absence, 0)
    assert.equal(JSON.parse(current.save).campaign.crossing.at, 1)
    let from = 1
    for (const to of [8, 3, 9, 10, 6]) {
      current = await call(a, { play: { crossing: { go: { from, to } } } }, current.revision)
      assert(current.accepted)
      from = to
    }
    const arrived = JSON.parse(current.save)
    assert(!arrived.campaign.crossing.active)
    assert.equal(arrived.resources.bassline, 0)
    now += 86_400_000
    const reset = await call(a, "resume", current.revision)
    assert.equal(JSON.parse(reset.save).campaign.lastOffline, 45)
    assert.equal(JSON.parse(reset.save).resources.bassline, 0)
    now += 3600000
    const receipt = await call(a, "resume", reset.revision)
    assert.equal(receipt.absence, reset.absence)
    assert.deepEqual(JSON.parse(receipt.save).campaign.ledger, JSON.parse(reset.save).campaign.ledger)
    const dismissed = await call(a, "dismiss", receipt.revision)
    assert.equal(dismissed.absence, 0)
    now += 90000
    const paused = await call(a, { manage: "play" }, dismissed.revision)
    assert.equal(paused.accepted, false)
    assert.equal(paused.absence, 0)
    assert.equal(
      JSON.parse(paused.save).campaign.world.elapsed,
      JSON.parse(dismissed.save).campaign.world.elapsed,
    )
    const report = await call(a, { guild: { report: 2 } }, paused.revision)
    assert.deepEqual(instance.reports(), [[1, 2]])
    const blocked = await call(a, { guild: { block: 2 } }, report.revision)
    assert.equal(blocked.bulletin.posts.length, 1)
    instance.disable(2)
    await call(b, "resume", 0, 401)
    console.log(
      "Shared world passed · independent Heroes, six road edges, offline cap, retry, stale intent, restart, consent, report and block",
    )
  } finally {
    instance.server.close()
  }
}
check().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
