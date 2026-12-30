const { quickStart, walkToStudio } = require("./chapter-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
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
    browser = process.argv.includes("--webkit")
      ? await webkit.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM })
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
      await page.locator(".report [data-return=continue]").click()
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

    // Gatherings are previewed against a real pair. Both keep their day jobs.
    const gathering = (id) => page.locator('[data-evening="' + id + '"]')
    const project = (id) => page.locator('[data-project="' + id + '"]')
    const branch = (id) => page.locator('[data-branch="' + id + '"]')
    const state = () => page.evaluate(() => window.town().evening)
    const posts = () => page.evaluate(() => window.town().residents.map((r) => r.post))
    const jobs = await posts()
    await tab("people")
    await gathering("open").click()
    await project("stylus").click()
    await page.waitForFunction(() => window.town().evening.hold === "whistle")
    assert(await gathering("start").isDisabled())
    await project("drill").click()
    await page.waitForFunction(() => window.town().evening.project === "drill")
    await page.locator("[data-seat='0']").selectOption("3")
    await page.waitForFunction(() => window.town().evening.duo[0] === 3)
    const chosen = await state()
    assert.equal(chosen.pace.creed, -5)
    assert.equal(chosen.hold, null)
    await page.locator(".tw-seats").scrollIntoViewIfNeeded()
    await check("seats")
    await page.locator(".tw-breakdown summary").click()
    await page.locator(".tw-roster summary").first().click()
    await check("pair")
    // Leave room for a saved cue on either side of the reload.
    await page.waitForFunction(() => window.town().progress < 18)
    await gathering("start").click()
    await gathering("cue").click()
    await page.waitForFunction(() => window.town().evening.cued)
    assert(await gathering("cue").isDisabled())
    await check("drill")
    await page.locator(".tw-seats").scrollIntoViewIfNeeded()
    await check("holding")
    await page.reload()
    await visit()
    await tab("people")
    await gathering("open").click()
    assert.deepEqual((await state()).duo, [3, 1])
    assert.equal((await state()).active, true)
    await away()
    await page.waitForFunction(() => window.town().evening.found[0])
    assert.equal((await state()).cue, 58)
    assert.match(await gathering("earned").innerText(), /Sifflet/)
    await check("whistle")
    await page.locator(".tw-last .tw-quote").scrollIntoViewIfNeeded()
    await check("reward")
    await gathering("next").click()
    await page.waitForFunction(() => window.town().evening.project === "stylus")
    assert(await project("stylus").evaluate((el) => el === document.activeElement))
    assert.equal((await state()).hold, null)
    await gathering("start").click()
    await gathering("cue").waitFor()
    await away()
    await page.waitForFunction(() => window.town().evening.found[1])
    assert((await state()).canRepeat)
    await page.setViewportSize({ width: 1366, height: 800 })
    await page.locator("[data-tool=more]").click()
    await page.locator("[data-tool=language]").click()
    await page.getByRole("button", { name: "Families", exact: true }).waitFor()
    await check("bench")
    await project("ballot").click()
    await page.waitForFunction(() => window.town().evening.project === "ballot")
    assert.equal((await state()).hold, null)
    await gathering("start").click()
    await gathering("thrice").click()
    await page.waitForFunction(() => window.town().evening.repeats === 3)
    await gathering("stop").click()
    await page.waitForFunction(() => window.town().evening.repeats === 0)
    await gathering("once").click()
    await page.waitForFunction(() => window.town().evening.repeats === 1)
    await check("queued")
    await away()
    await page.waitForFunction(() => window.town().evening.completed[2] === 2)
    assert.deepEqual((await state()).found, [true, true, true])
    assert.equal((await state()).latest.first, false)
    assert.equal((await state()).voices[1].traits[2], "debate")
    assert.deepEqual(await posts(), jobs)
    assert.equal((await state()).branch, null)
    await tab("votes")
    await branch("mutiny").click()
    await branch("confirm").waitFor()
    await page.keyboard.press("Escape")
    assert.equal(await branch("confirm").count(), 0)
    assert.equal((await state()).branch, null)
    await page.setViewportSize({ width: 320, height: 640 })
    await branch("ally").click()
    assert(await branch("cancel").evaluate((el) => el === document.activeElement))
    assert(
      await branch("confirm").evaluate((el) => {
        const r = el.getBoundingClientRect()
        const box = el.closest(".within").getBoundingClientRect()
        return (
          r.height >= 44 &&
          r.bottom <= box.bottom &&
          r.top >= box.top &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
      }),
      "The branch choice must be visible and unobstructed",
    )
    await check("carriers")
    await branch("confirm").click()
    await page.waitForFunction(() => window.town().evening.branch === true)
    await gathering("verdict").waitFor()
    assert.equal(await branch("ally").count(), 0)
    await check("allies")
    await require("./chapter-town-trips.cjs")({ page, tab, check, away, visit })
    await require("./chapter-town-crew.cjs")({ page, check, away })
    await require("./chapter-town-guides.cjs")({ page, check, away })
    await require("./chapter-region-branches.cjs")({ page, check, away })
    await require("./chapter-town-intake.cjs")({ page, check, away })
    await require("./chapter-town-duet.cjs")({ page, check })
    if (process.argv.includes("--full-party"))
      await require("./chapter-town-company.cjs")({ page, check, away })
    if (process.argv.includes("--another-council"))
      await require("./chapter-town-council.cjs")({ page, check, away })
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
