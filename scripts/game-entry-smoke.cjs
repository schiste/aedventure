const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { loadRuntime } = require("./campaign-depths-outposts.cjs")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const old = "aedventure.chapter1.grotto" // legacy-wire
const oldHistory = "aedventure.chapter1.revisions" // legacy-wire
const oldLocale = "aedventure.chapter.language" // legacy-wire
const oldField = "chapter" // legacy-wire
const current = "aedventure.game.save"

async function run() {
  const Game = await loadRuntime()
  const game = new Game()
  const at = Date.now()
  let raw
  try {
    assert(game.campaignAction({ crossing: "start" }).accepted)
    assert(game.campaignAction({ crossing: "leave" }).accepted)
    assert(game.campaignAction({ crossing: { go: { from: 0, to: 1 } } }).accepted)
    const save = JSON.parse(game.exportSave())
    // Use the previous wire key for the imported checkpoint. The actual
    // worker must normalize it on the next save, without moving the Hero.
    save[oldField] = save.campaign
    delete save.campaign
    raw = JSON.stringify({ at, payload: JSON.stringify(save), name: "Bresme" })
  } finally {
    game.free()
  }
  const { server, url } = await startStaticAppServer({
    directory: path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = await (process.argv.includes("--webkit") ? webkit : chromium).launch()
    const page = await browser.newPage({ locale: "en", viewport: { width: 375, height: 740 } })
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.goto(url + "/app/resonance.svg")
    await page.evaluate(
      async ({ old, oldHistory, oldLocale, current, raw }) => {
        localStorage.setItem(old, raw)
        localStorage.setItem(oldLocale, "fr")
        localStorage.setItem(old + ".manual.1", raw)
        localStorage.setItem(old + ".manual.2", "obsolete")
        localStorage.setItem(current + ".manual.2", "newer")
        localStorage.setItem(old + ".previous", raw)
        await new Promise((resolve, reject) => {
          const open = indexedDB.open(oldHistory, 1)
          open.onupgradeneeded = () => open.result.createObjectStore("manual")
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const db = open.result
            const tx = db.transaction("manual", "readwrite")
            tx.objectStore("manual").put({ verified: [raw], previous: [raw] }, old + ".manual.1")
            tx.oncomplete = () => {
              db.close()
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
        })
      },
      { old, oldHistory, oldLocale, current, raw },
    )
    await page.goto(url + "/app/")
    const road = page.locator('.road[data-at="1"][data-inside=false]')
    await road.waitFor()
    assert.equal(await page.locator("main").getAttribute("lang"), "fr")
    await page.locator("[data-game-menu=open]:visible").click()
    await page.locator("[data-menu=slots]").click()
    const read = (key) => page.evaluate((k) => localStorage.getItem(k), key)
    assert.equal(await read(current + ".manual.1"), raw)
    assert.equal(await read(current + ".manual.2"), "newer")
    assert.equal(await read(current + ".previous"), raw)
    assert.equal(await read(old), raw)
    await page.locator('[data-history="1"] summary').click()
    const copy = page.locator('[data-copy="1"][data-checked="true"][data-revision="true"]')
    await copy.waitFor()
    assert.match(await copy.innerText(), /Bresme/)
    await copy.click()
    await page.locator("[data-menu=confirm]").waitFor()
    await Promise.all([page.waitForEvent("load"), page.locator("[data-menu=confirm]").click()])
    await road.waitFor()
    const saved = JSON.parse(JSON.parse(await read(current)).payload)
    assert.equal(saved.campaign.crossing.at, 1)
    assert.equal(saved[oldField], undefined)
    assert.equal(await read(old), raw)
    assert.deepEqual(errors, [])
    console.log(
      "Default game route, legacy autosave and language, named saves, checked history and worker normalization passed",
    )
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
