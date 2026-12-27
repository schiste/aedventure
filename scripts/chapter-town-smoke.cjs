const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Play the live chapter, including the worker, WASM and save. Only the wall
// clock is accelerated. Check the actual stored result of each transition.
async function main() {
  const { server, url } = await startStaticAppServer({
    directory: process.env.CHAPTER_BUILD || path.resolve(__dirname, "../apps/add-rpg/dist-app"),
    basePath: "/app",
  })
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
    const page = await browser.newPage({ viewport: { width: 1366, height: 800 }, locale: "en-US" })
    const errors = []
    page.on("pageerror", (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.setDefaultTimeout(12000)
    await page.addInitScript(() => {
      const now = Date.now.bind(Date)
      Date.now = () => now() + Number(sessionStorage.offset || 0)
      window.town = () => {
        const save = JSON.parse(localStorage.getItem("aedventure.chapter1.grotto"))
        return save && JSON.parse(save.payload).chapter.town
      }
    })
    const action = (id) => page.locator('[data-action="' + id + '"]').click()
    const away = async () => {
      await page.evaluate(() => (sessionStorage.offset = Number(sessionStorage.offset || 0) + 3600000))
      await page.locator(".report button").click()
    }
    const check = async (label) => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      assert.equal(await page.locator(".within").evaluate((el) => el.scrollWidth <= el.clientWidth), true)
      if (process.env.CHAPTER_SHOTS)
        await page.screenshot({
          path: path.join(process.env.CHAPTER_SHOTS, "town-" + label + ".jpg"),
          fullPage: true,
        })
    }
    const visit = () => page.locator("[data-local=town]").click()
    const tab = (id) => page.locator('[data-town-tab="' + id + '"]').click()
    const buy = (id) =>
      page
        .locator('[data-town-action="' + id + '"]')
        .first()
        .click()
    const lot = (id) => page.locator('[data-town-site="' + id + '"]')
    const build = async (i, kind) => {
      await lot(i).click()
      await page.locator('[data-town-plan="' + kind + '"]').click()
      const partner = { forge: "B3 Salvage yard", loft: "B2 Roof garden", depot: "A3 Forge" }[kind]
      if (partner) {
        assert.equal(
          await page.locator("[data-town-partner]").getAttribute("data-town-partner"),
          partner.slice(0, 2),
        )
        assert.ok((await page.locator(".tw-detail").innerText()).includes(partner))
      }
      await buy("build")
      await page.waitForFunction(([index, b]) => window.town().sites[index].kind === b, [i, kind])
    }
    const placement = () =>
      page.evaluate(() => {
        const t = window.town()
        return [t.sites[2].kind, t.sites[4].kind, t.residents[2].post]
      })
    const previewMove = async (target) => {
      await page.locator(".tw-manage summary").click()
      await page.locator(".tw-manage .tw-tools button").first().click()
      await lot(target).click()
      await page.locator("[data-town-action=move]").waitFor()
    }
    const hire = async (count, post) => {
      await tab("people")
      await buy("invite")
      await page.waitForFunction((n) => window.town().residents.length === n, count)
      await page
        .locator(".tw-pick select")
        .nth(count - 1)
        .selectOption(String(post))
      await page.waitForFunction(([n, i]) => window.town().residents[n - 1].post === i, [count, post])
      await tab("yard")
      await lot(post).click()
      assert.equal(await page.locator(".tw-pick select").inputValue(), String(count - 1))
    }

    await quickStart(page, () => page.goto(url + "/app/?chapter=1"))
    await walkToStudio(page)
    await visit()
    await page.getByText("The Common Yard").waitFor()
    await page.locator("[data-close]").click()
    await action("play")
    await action("restore")
    for (let turn = 0; turn < 11; turn++) await away()
    await action("recruit")
    await page.locator("[data-action=travel]").waitFor({ timeout: 15000 })
    await away()
    await away()
    await page.locator("[data-local=work]").click()
    await action("flywheel")
    await action("gather")
    await away()
    await page.locator("[data-close]").click()
    for (const id of ["travel", "cross", "listen", "share", "loft", "stay"]) await action(id)
    await page.waitForFunction(() => window.town().residents.length === 2)
    await visit()
    await lot(5).waitFor()
    assert.equal(await page.locator(".tw-lot").count(), 12)
    assert.equal(await page.locator(".tw-worker").count(), 2)
    assert.equal(await page.locator(".tw-pick select").inputValue(), "0")
    await check("desktop")
    await build(2, "forge")
    await hire(3, 2)
    assert.match(await page.locator(".tw-manage summary").innerText(), /B3 Salvage yard/)
    assert.match(await page.locator("[data-town-action=help]").innerText(), /\+3 Gears for 2 scrap/)
    await buy("help")
    await page.waitForFunction(() => window.town().gears > 2)
    await away()
    await build(4, "loft")
    await lot(2).click()
    await previewMove(4)
    assert.match(await page.locator(".tw-detail").innerText(), /−A3 · −B1 · −B2 · −B3/)
    assert.deepEqual(await placement(), ["forge", "loft", 2])
    await page.keyboard.press("Escape")
    assert.equal(await page.locator(".tw-lot").count(), 12)
    assert.equal(await page.locator("[data-town-action=move]").count(), 0)
    for (const target of [4, 2]) {
      await previewMove(target)
      await buy("move")
      await page.waitForFunction((id) => window.town().residents[2].post === id, target)
    }
    assert.deepEqual(await placement(), ["forge", "loft", 2])
    await build(1, "depot")
    await hire(4, 1)
    await away()
    await page.waitForFunction(() => window.town().supplies > 4)
    await check("depot")
    await tab("votes")
    const first = page.locator(".tw-petition .tw-action").first()
    const before = await page.evaluate(() => [window.town().food, window.town().trust])
    if (before[0] === 240) assert.match(await first.innerText(), /Food full/)
    if (before[1] === 100) assert.match(await first.innerText(), /100% → 100%/)
    await first.click()
    await page.waitForFunction(() => window.town().votes.length === 1)
    await tab("yard")
    await build(9, "school")
    await hire(5, 9)
    await away()
    await tab("study")
    await page.locator(".tw-cards section").filter({ hasText: "Clockwork" }).getByRole("button").click()
    await page.waitForFunction(() => window.town().tech.includes("clockwork"))
    await tab("yard")
    await lot(9).click()
    await buy("automate")
    await page.waitForFunction(() => window.town().sites[9].automated)
    await page.locator(".tw-pick select").selectOption("-1")
    await page.waitForFunction(() => window.town().residents[4].post === null)
    await page.reload()
    await visit()
    await lot(1).waitFor()
    assert.equal(await page.locator(".tw-worker").count(), 5)
    assert.equal(await page.evaluate(() => window.town().sites[9].automated), true)
    await page.setViewportSize({ width: 350, height: 812 })
    await page.locator("[data-tool=more]").click()
    await page.locator("[data-tool=language]").click()
    await page.getByText("Familles", { exact: true }).waitFor()
    await lot(2).click()
    await check("phone")
    await tab("people")
    await check("families")
    assert.equal(await page.locator(".tw-pick select").nth(3).inputValue(), "1")
    await tab("study")
    await check("school")
    await tab("votes")
    await check("petitions")
    await first.click()
    await page.waitForFunction(() => window.town().votes.length === 2)
    await page.setViewportSize({ width: 320, height: 640 })
    await page.locator(".tw-risk").click()
    const confirmEdge = await page.locator("[data-town-action=rebel]").evaluate((el) => {
      // A Playwright click can scroll the document before we inspect the next action.
      return el.getBoundingClientRect().bottom + scrollY
    })
    assert.ok(confirmEdge <= 640, "Rebellion confirmation is below the phone viewport at " + confirmEdge)
    await page.keyboard.press("Escape")
    assert.equal(await page.locator("[data-town-action=rebel]").count(), 0)
    assert.equal(await page.evaluate(() => window.town().votes.length), 2)
    await page.locator(".tw-risk").click()
    await buy("rebel")
    await page.waitForFunction(() => window.town().votes.length === 3)
    // Bresme lies beyond the current Bubble. The first rebellion must
    // settle on a protected border and be named correctly in the council.
    const sites = await page.evaluate(
      () =>
        JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter.region
          .sites,
    )
    assert.equal(sites[1].protected, false)
    assert.equal(sites[2].holder, "rebel")
    assert(sites[2].protected)
    await page.getByText("Ambillou · Rebelles").waitFor()
    await check("fork")
    assert.deepEqual(errors, [])
    console.log("The Common Yard passed on desktop and phone")
  } finally {
    await browser?.close()
    server.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
