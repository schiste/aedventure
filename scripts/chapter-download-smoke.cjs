// Interrupt the second module both before and after the first durable save.
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const slot = "aedventure.chapter1.grotto"

async function run() {
  const directory = process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app")
  const { server, url } = await startStaticAppServer({ directory, basePath: "/app" })
  let browser
  try {
    browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, locale: "fr" })
    const page = await context.newPage()
    let blocked = true
    let failures = 0
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    await context.route("**/play-*.wasm", (route) => {
      if (!blocked) return route.continue()
      failures++
      return route.fulfill({ status: 503, body: "Offline" })
    })
    const start = page.locator("[data-menu=new]:enabled")
    const retry = page.getByRole("button", { name: "Réessayer" })
    const read = () => page.evaluate((key) => localStorage.getItem(key), slot)
    await page.goto(url + "/app/?chapter=1")
    await start.waitFor()
    assert.equal(failures, 0)
    await start.click()
    await retry.waitFor()
    assert.equal(failures, 2)
    assert.equal(await read(), null)
    blocked = false
    await retry.click()
    await page.waitForLoadState("domcontentloaded")
    await page.getByRole("button", { name: "Nouvelle partie" }).click()
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, slot)
    const saved = await read()
    blocked = true
    await page.reload()
    await retry.waitFor()
    assert.equal(failures, 4)
    assert.equal(await read(), saved)
    blocked = false
    await retry.click()
    await page.locator(".road[data-at='0'][data-inside=true]").waitFor()
    assert.equal(JSON.parse(await read()).payload, JSON.parse(saved).payload)
    assert.deepEqual(errors, [])
    console.log("The title loads without play, an interrupted save stays untouched, and Retry restores the grotto.")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
