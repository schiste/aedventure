const { walkToStudio, atStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

const slot = "aedventure.game.save"
async function check(browser, url, width, height, locale) {
  const phone = width < 760
  const page = await browser.newPage({
    viewport: { width, height },
    locale,
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(45000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const el = (s) => page.locator(s)
  const tap = (s) => (phone ? el(s).tap() : el(s).click())
  const menu = (id) => tap('[data-menu="' + id + '"]')
  const record = (suffix = "") => page.evaluate((key) => localStorage.getItem(key), slot + suffix)
  const payload = async (suffix = "") => JSON.parse(JSON.parse(await record(suffix)).payload)
  const modal = el("dialog[data-game-menu][open]")
  const shot = async (label) => {
    if (process.env.CAMPAIGN_SHOTS)
      await page.screenshot({
        path: path.join(process.env.CAMPAIGN_SHOTS, "menu-" + width + "-" + label + ".png"),
      })
  }
  const checkFit = async () => {
    // Check bounds before Playwright has a chance to scroll a control into reach.
    assert(
      await modal.evaluate((d) => {
        if (!d.matches(":modal") || d.scrollWidth > d.clientWidth + 1) return false
        return [...d.querySelectorAll("button")].every((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.height >= 44 &&
            r.left >= 0 &&
            r.right <= innerWidth + 1 &&
            r.top >= 0 &&
            r.bottom <= innerHeight + 1
          )
        })
      }),
      "Title or pause controls escape the viewport",
    )
  }
  const pause = async () => {
    await tap('[data-game-menu="open"]:visible')
    await el('dialog[data-game-menu="pause"][open]').waitFor()
    await checkFit()
  }
  const confirm = async () => {
    await el("[data-menu=confirm]").waitFor()
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.menu), "cancel")
    await Promise.all([page.waitForEvent("load"), menu("confirm")])
  }
  const crossing = el('.road[data-at="0"][data-inside=true]')
  const world = el(".world .grid g[data-hex]")
  // Keep the worker's wall clock stationary. All gameplay and save exports
  // still run through the production worker. Only the invalid slot is injected.
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
  })
  await page.goto(url + "/app/")
  await el("dialog[data-game-menu=title][open]").waitFor()
  await el("[data-menu=new]:enabled").waitFor()
  await checkFit()
  const checkLanguage = async (value) => {
    assert.equal(await el("html").getAttribute("lang"), value)
    assert.equal(await el("main").getAttribute("lang"), value)
    assert.equal(await page.title(), value === "fr" ? "Aedventure · La Première Résonance" : "Aedventure · The First Resonance")
  }
  await checkLanguage(locale)
  await shot("title")
  assert.equal(await el("[data-menu=resume]").count(), 0)
  await menu("settings")
  await menu("language")
  await checkLanguage(locale === "en" ? "fr" : "en")
  await menu("language")
  await checkLanguage(locale)
  await menu("sound")
  assert.equal(await el("[data-menu=sound]").getAttribute("aria-pressed"), "true")
  await menu("sound")
  assert.equal(await el("[data-menu=sound]").getAttribute("aria-pressed"), "false")
  await menu("back")
  assert.equal(await record(), null, "Settings created a save before New game")
  await menu("new")
  await crossing.waitFor()
  assert.equal(await world.count(), 127)
  assert((await el(".grid [data-sight=hidden]").count()) > 0)
  await pause()
  await menu("settings")
  await menu("motion")
  const prefs = () => page.evaluate(() => JSON.parse(localStorage.getItem("add-rpg:settings:v1")))
  assert.equal((await prefs()).reducedMotion, true)
  await menu("reading")
  assert.equal((await prefs()).textScale, 1.1)
  for (const seconds of [2, 4, 1]) {
    assert.equal(await el("[data-menu=pace] b").textContent(), seconds + " s")
    await menu("pace")
  }
  assert.equal(await page.evaluate(() => localStorage.getItem("aedventure.game.pace")), "2")
  await tap(".menu-mix summary")
  await el("[data-mix=musicVolume]").press("Home")
  assert.equal((await prefs()).musicVolume, 0)
  await tap(".menu-mix summary")
  await menu("recap")
  assert.equal(await record(".skipRecap"), "true")
  await menu("admin")
  await menu("reveal")
  assert.equal(await el("[data-menu=reveal]").getAttribute("aria-pressed"), "true")
  assert.equal(await world.count(), 127)
  // Admin reveal is queued until the player reaches the Studio.
  assert.equal(await el(".grid [data-sight=clear]").count(), 1)
  assert.equal(await el(".grid [data-sight=near]").count(), 0)
  assert.equal(await el('.grid [data-q="0"][data-r="3"]').getAttribute("data-sight"), "hidden")
  await shot("admin")
  await menu("back")
  await menu("back")
  await menu("slots")
  await tap(".campaign-menu .portable summary")
  await el(".campaign-menu [data-transfer=download]").waitFor()
  await tap(".campaign-menu .portable summary")
  const name = locale === "fr" ? "Au pont de la Bresme" : "The Bresme bridge"
  await el('[data-slot="1"] input').fill(name)
  await tap('[data-save-slot="1"]')
  await menu("confirm")
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, slot + ".manual.1")
  const keep = await record(".manual.1")
  assert.equal(JSON.parse(keep).name, name)
  assert.equal((await payload(".manual.1")).campaign.crossing.at, 0)
  await shot("slots")
  await tap('[data-save-slot="1"]')
  await menu("cancel")
  assert.equal(await record(".manual.1"), keep)
  await menu("back")
  await menu("main")
  await el("dialog[data-game-menu=title]").waitFor()
  await checkFit()
  await menu("resume")
  await modal.waitFor({ state: "detached" })
  await walkToStudio(page, tap)
  assert.equal(await el(".grid [data-sight=clear]").count(), 127)
  for (let cycle = 0; cycle < 3; cycle++) {
    await pause()
    if (cycle === 1) await page.keyboard.press("Escape")
    else await menu("resume")
    await modal.waitFor({ state: "detached" })
    assert.equal((await payload()).campaign.crossing.active, false)
  }
  await pause()
  await shot("pause")
  await menu("inventory")
  await tap("dialog[open] [data-paper]")
  await el("dialog[open] [data-old-map]").waitFor()
  await page.keyboard.press("Escape")
  await pause()
  await menu("controls")
  await menu("back")
  await menu("dev")
  assert.match(await el(".menu-diagnostics pre").first().innerText(), /exportSave|campaignAction/)
  await menu("back")
  await menu("admin")
  await menu("back")
  await el("[data-menu=resume]").waitFor()
  await menu("new")
  await page.keyboard.press("Escape")
  await el("[data-menu=resume]").waitFor()
  assert.equal((await payload()).campaign.crossing.active, false)
  // Malformed data must neither become a load candidate nor affect the
  // existing valid manual save, the running game or its automatic backup.
  await page.evaluate(
    (key) => localStorage.setItem(key, '{"name":"broken","at":1,"payload":"{}"}'),
    slot + ".manual.2",
  )
  await menu("slots")
  await tap('[data-load-slot="2"]')
  await el("dialog[data-game-menu][aria-busy=false] [role=status]").waitFor()
  assert.equal(await el("[data-menu=confirm]").count(), 0)
  assert.equal((await payload()).campaign.crossing.active, false)
  assert.equal(await record(".manual.1"), keep)
  await tap('[data-load-slot="1"]')
  await confirm()
  await crossing.waitFor()
  assert.equal((await payload(".previous")).campaign.crossing.active, false)
  assert.equal(await record(".manual.1"), keep)
  await pause()
  await menu("slots")
  await menu("previous")
  await confirm()
  await atStudio(page)
  assert.equal((await payload(".previous")).campaign.crossing.active, true)
  await page.reload()
  await atStudio(page)
  assert.equal(await modal.count(), 0, "Autosave did not resume directly")
  await pause()
  await menu("new")
  await confirm()
  await crossing.waitFor()
  await el(".world [data-skill=fear]").waitFor()
  assert.equal(await world.count(), 127)
  assert.equal((await payload(".previous")).campaign.crossing.active, false)
  assert.equal(await record(".manual.1"), keep)
  assert.deepEqual(errors, [])
  console.log("Menu, local slots, previous save and settings passed", width, locale)
  await page.close()
}

async function run() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CAMPAIGN_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
  })
  let browser
  try {
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
    await check(browser, url, 375, 667, "en")
    await check(browser, url, 1366, 768, "fr")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
