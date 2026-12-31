const { host } = require("./shared-world.cjs")
const { chromium, webkit } = require("playwright")
const assert = require("node:assert/strict")
async function run() {
  const shared = await host({ file: ":memory:" })
  const browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
  const errors = []
  const slot = "aedventure.game.save"
  try {
    const join = async (locale) => {
      const p = await browser.newPage({
        locale,
        viewport: { width: 375, height: 740 },
        reducedMotion: "reduce",
      })
      p.on("pageerror", (e) => errors.push(String(e)))
      p.setDefaultTimeout(20000)
      await p.addInitScript((key) => localStorage.setItem(key, "untouched"), slot)
      await p.goto(shared.url + "/app/?shared#" + shared.invite())
      await p
        .locator('.road[data-at="0"]')
        .waitFor()
        .catch(async (e) => {
          console.log(errors, (await p.locator("body").innerText()).slice(0, 320))
          throw e
        })
      assert(!p.url().includes("#"))
      await p.locator("[data-game-menu=open]:visible").click()
      assert.equal(await p.locator("[data-menu=slots],[data-menu=admin],[data-menu=dev]").count(), 0)
      await p.locator("[data-menu=guild]").click()
      await p.locator("dialog .action.gold").click()
      await p.locator("dialog details summary").first().waitFor()
      assert.equal(await p.evaluate((key) => localStorage.getItem(key), slot), "untouched")
      return p
    }
    const a = await join("en")
    const b = await join("fr")
    assert.equal(await b.locator("dialog details summary").count(), 2)
    await a.locator("dialog .action").first().click()
    await a.locator("dialog details summary").nth(1).waitFor()
    await a.locator("[data-menu=back]").click()
    await a.locator("[data-menu=resume]").click()
    await a.reload()
    await a.locator('.road[data-at="0"]').waitFor()
    assert.equal(await a.evaluate((key) => localStorage.getItem(key), slot), "untouched")
    assert.deepEqual(errors, [])
    console.log("Two shared campaigns, guild join, refresh, private-slot isolation, reload, EN/FR passed")
  } finally {
    await browser.close()
    shared.server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
