const { startStaticAppServer } = require("./app-qa-server.cjs")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { chromium, webkit } = require("playwright")
const assert = require("node:assert/strict")
const path = require("node:path")
const key = "aedventure.game.save"
const at = 1900000000000

async function run() {
  const Runtime = await loadRuntime()
  const game = new Runtime()
  const send = (action) => assert(game.campaignAction(action).accepted, JSON.stringify(action))
  send({ crossing: "start" })
  send({ crossing: "leave" })
  let from = 0
  for (const to of [1, 8, 3, 9, 10, 6]) {
    send({ crossing: { go: { from, to } } })
    from = to
  }
  send("play")
  send("restore")
  game.tick(500)
  send("recruit")
  game.tick(300)
  const large = process.env.LARGE_CAMPAIGN
  const payload = large ? require("node:fs").readFileSync(large, "utf8") : game.exportSave()
  const delayed = at + 120000
  const original = JSON.stringify({ payload, at, until: delayed })
  game.importSave(payload)
  game.runOfflineCatchup(3600)
  const expected = JSON.parse(game.exportSave()).campaign
  assert.equal(expected.lastOffline, large ? 2340 : 45)
  game.free()
  const { server, url } = await startStaticAppServer({
    directory: path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  const browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
  try {
    const ctx = await browser.newContext({ locale: "en", viewport: { width: 375, height: 740 } })
    const page = await ctx.newPage()
    await page.addInitScript(
      ({ key, original, at }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, original)
        Date.now = () => at + 3600000
      },
      { key, original, at },
    )
    if (large) {
      let failures = 0
      await ctx.route("**/play-*.wasm", (request) => {
        failures++
        return request.fulfill({ status: 503, body: "Offline" })
      })
      await page.goto(url + "/app/")
      const retry = page.getByRole("button", { name: /retry/i })
      await retry.waitFor()
      assert.equal(failures, 2)
      assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), original)
      await ctx.unroute("**/play-*.wasm")
      await retry.click()
    } else await page.goto(url + "/app/")
    await page.waitForFunction((k) => {
      const row = JSON.parse(localStorage.getItem(k))
      return !row.until && row.at === Date.now()
    }, key)
    const read = () =>
      page.evaluate((k) => JSON.parse(JSON.parse(localStorage.getItem(k)).payload).campaign, key)
    const one = await read()
    assert.equal(one.lastOffline, expected.lastOffline)
    if (large) {
      assert.equal(one.census.count, 524288)
      assert.deepEqual(one.census, expected.census)
    }
    assert.deepEqual(one.ledger, expected.ledger)
    assert.deepEqual(one.absence, expected.absence)
    assert.equal(one.absence.mandate[0], large ? "gather" : "watch")
    assert.equal(one.world.elapsed, expected.world.elapsed)
    await page.reload()
    await page.locator(".world .grid").waitFor()
    const two = await read()
    assert.equal(one.world.elapsed, two.world.elapsed)
    assert.equal(one.memory, two.memory)
    assert.deepEqual(one.absence, two.absence)
    if (large) assert.deepEqual(two.census, one.census)
    const resume = page.locator("[data-return=continue]")
    await resume.waitFor()
    await page.locator("[data-return=calendar]").waitFor()
    await resume.click()
    await page.reload()
    await page.locator(".world .grid").waitFor()
    assert.equal(await resume.count(), 0)
    assert.equal((await read()).world.elapsed, one.world.elapsed)
    await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).receipt, key)
    // Corrupting the live slot must not let a stale worker overwrite it.
    await page.evaluate((k) => localStorage.setItem(k, "replacement"), key)
    await page.locator("[data-game-menu=open]:visible").click()
    await page.waitForFunction(() => document.body.textContent.includes("Another window"))
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), "replacement")
    console.log("Interrupted offline order, one receipt after reload and stale writer refusal passed")
  } finally {
    await browser.close()
    server.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
