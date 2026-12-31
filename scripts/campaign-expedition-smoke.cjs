const { quickStart, walkToStudio } = require("./campaign-open.cjs")
const assert = require("node:assert/strict")
const path = require("node:path")
const { chromium, webkit } = require("playwright")
const { startStaticAppServer } = require("./app-qa-server.cjs")

// Exercise the real map without fabricating a save or a pointer-up event.
// Chromium can suppress the click after a quick swipe. Block it on the grid
// for one tap here so the case stays reproducible at any scheduler speed.
async function checkMapTouch(page, chromium, saved) {
  const point = (x) =>
    page.evaluate((col) => {
      const grid = document.querySelector(".grid")
      const p = new DOMPoint(col, 50 * Math.sqrt(3)).matrixTransform(grid.getScreenCTM())
      return [Math.round(p.x), Math.round(p.y)]
    }, x)
  const settle = () =>
    page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const before = await saved()
  const [x, y] = await point(90)
  if (chromium) {
    const input = await page.context().newCDPSession(page)
    const touch = (type, points) =>
      input.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((x, i) => ({ x, y, id: i + 1 })),
      })
    await touch("touchStart", [x + 80])
    await touch("touchCancel", [])
    await touch("touchStart", [x - 40, x + 40])
    await touch("touchEnd", [])
    await touch("touchStart", [x])
    for (let i = 1; i <= 6; i++) await touch("touchMove", [x - i * 8])
    await touch("touchEnd", [])
    await input.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 48, y, { steps: 6 })
    await page.mouse.up()
  }
  await settle()
  assert(Math.abs(x - (await point(90))[0] - 48) < 3, "Exterior map did not pan")
  const cancel = page.locator("[data-atlas-cancel]")
  assert.equal(await cancel.count(), 0, "Drag or cancellation became a preview")
  const block = await page.evaluateHandle(() => {
    const control = new AbortController()
    document
      .querySelector(".grid")
      .addEventListener("click", (e) => e.stopImmediatePropagation(), {
        capture: true,
        signal: control.signal,
      })
    return control
  })
  await page.touchscreen.tap(...(await point(110)))
  await cancel.waitFor()
  await block.evaluate((c) => c.abort())
  await block.dispose()
  await settle()
  await page.touchscreen.tap(...(await point(110)))
  await settle()
  assert.equal(await cancel.count(), 1, "A second tap should still only preview the road")
  await page.touchscreen.tap(...(await point(90)))
  await page.locator("[data-work=investigate]").waitFor()
  await settle()
  const after = await saved()
  assert.deepEqual(after.heroMap, before.heroMap)
  assert.equal(after.clockSeconds, before.clockSeconds)
}

async function check(browser, url, width, height, locale) {
  const mobile = width < 760
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    locale,
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(10800)
  const errors = []
  page.on("pageerror", (error) => {
    console.error(error.stack)
    errors.push(error.message)
  })
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(-245))
  })
  const tap = (selector) => (mobile ? page.locator(selector).tap() : page.locator(selector).click())
  const capture = async (tag) => {
    if (mobile && ["edge", "quote", "stamp"].includes(tag)) {
      // The card moves the SVG's origin without resizing the viewport.
      // Probe the atlas 4 px either side of the midpoint of the shared
      // Fondettes (2,4) / Bel-Air (2,5) side on a 20-unit axial sheet.
      const seam = await page.evaluate(async () => {
        const probe = () => {
          const box = document.querySelector(".grid").viewBox.baseVal
          const plate = document.querySelector("canvas[data-atlas=ready]")
          const ctx = plate.getContext("2d")
          const s = plate.width / box.width
          const x = (85 - box.x) * s,
            y = (45 * Math.sqrt(3) - box.y) * s
          const alpha = (d) =>
            ctx.getImageData(Math.round(x + d / 2), Math.round(y + (d * Math.sqrt(3)) / 2), 1, 1).data[3]
          return [alpha(-4), alpha(4)]
        }
        const now = probe()
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        return [now, probe()]
      })
      assert.deepEqual(
        seam,
        [
          [0, 255],
          [0, 255],
        ],
        "Atlas alignment at " + tag,
      )
    }
    if (!process.env.CAMPAIGN_SHOTS) return
    await page.screenshot({
      path: path.join(process.env.CAMPAIGN_SHOTS, "horizon-" + width + "-" + tag + ".png"),
    })
  }
  await page.addInitScript(() => {
    sessionStorage.now ||= String(Date.now())
    Date.now = () => Number(sessionStorage.now)
    window.save = () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload)
  })
  const saved = () => page.evaluate(() => window.save())
  const move = async (q, r) =>
    page.waitForFunction(([q, r]) => window.save().heroMap.q === q && window.save().heroMap.r === r, [q, r])
  const tick = async (seconds) => {
    const old = (await saved()).clockSeconds
    await page.evaluate((seconds) => {
      sessionStorage.now = String(Date.now() + seconds * 1000)
    }, seconds)
    await page.waitForFunction((start) => window.save().clockSeconds > start, old)
  }
  try {
    await quickStart(page, () => page.goto(url + "/app/"), true)
    await walkToStudio(page, tap)
    if (process.env.CAMPAIGN_QUEUE) {
      const hour = async () => {
        await page.evaluate(() => {
          sessionStorage.now = String(Date.now() + 3600000)
        })
        await tap(".report button")
      }
      await tap("[data-action=play]")
      await tap("[data-action=restore]")
      for (let i = 0; i < 11; i++) await hour()
      await tap("[data-action=recruit]")
      await page.waitForFunction(() => window.save().campaign.crewArrival > 0)
      for (let due = 0; due < 4 && (await saved()).campaign.crewArrival; due++) await tick(4.2)
      await page.locator("[data-action=travel]").waitFor({ timeout: 15000 })
      await hour()
      await hour()
      await tap("[data-local=work]")
      await tap("[data-action=flywheel]")
      await page.waitForFunction(() => window.save().campaign.automation)
      await tap("[data-action=gather]")
      await hour()
      if (process.env.CAMPAIGN_TAPE) {
        await tap("[data-tool=more]")
        await tap("[data-menu=inventory]")
        await tap("[data-menu=hero]")
        await tap("[data-tape] > summary")
        await tap("[data-tape-power]")
        await page.waitForFunction(() => window.save().campaign.recorder?.listening)
        await capture("recorder")
        await tap("[data-menu=back]")
        await tap("[data-menu=back]")
        await tap("[data-menu=resume]")
      }
    }
    await page.locator("canvas[data-atlas=ready]").waitFor()
    await page.locator(".grid").press("0")
    await tap('[data-qr="2,4"]')
    await tap("[data-field=move]")
    await move(2, 4)
    if (process.env.CAMPAIGN_QUEUE && process.env.CAMPAIGN_TAPE) {
      await page.locator("[data-recording]").waitFor()
      const a = await saved()
      const note = a.campaign.horizon?.notes ?? 0
      const { pending } = a.campaign.recorder
      assert.equal(a.campaign.field.position, pending.at)
      await capture("signal")
      await page.reload()
      await page.locator("[data-keep=record]").waitFor()
      await page.locator(".grid").press("ArrowUp")
      assert.deepEqual((await saved()).campaign.recorder.pending, pending)
      assert.deepEqual((await saved()).heroMap, a.heroMap)
      await tap(mobile ? "[data-keep=linger]" : "[data-keep=record]")
      await page.waitForFunction(() => window.save().campaign.recorder.records.length === 1)
      const b = await saved()
      assert.equal(b.campaign.horizon.notes, note + 1)
      assert.equal(b.clockSeconds - a.clockSeconds, mobile ? 20 : 0)
      assert.equal(b.campaign.recorder.records[0].linger, mobile)
      assert.equal(await page.locator("[data-recording]").count(), 0)
      await tap("[data-bag]")
      await tap("[data-menu=hero]")
      await tap("[data-tape] > summary")
      await tap(".tape-book summary")
      await capture("playback")
      await tap("[data-menu=back]")
      await tap("[data-menu=back]")
    }
    await capture("edge")
    await tap('[data-depart="24388"]')
    await page.locator('[data-atlas-step="24388"]').waitFor()
    await capture("quote")
    const grid = page.locator(".grid")
    await grid.press("-")
    const scale = () => grid.evaluate(el => el.viewBox.baseVal.width)
    const departureWidth = await scale()
    const old = (await saved()).clockSeconds
    assert.deepEqual((await saved()).heroMap, { q: 2, r: 4 })
    await tap('[data-atlas-step="24388"]')
    await move(2, 5)
    assert.equal((await saved()).clockSeconds - old, 60)
    await page.locator("[data-work=investigate]").waitFor()
    await capture("stamp")
    assert.equal(await scale(), departureWidth, "Crossing the survey boundary changed zoom")
    await tap("[data-field=hero]")
    if (mobile && !process.env.CAMPAIGN_QUEUE) {
      await checkMapTouch(page, browser.browserType().name() === "chromium", saved)
      await tap("[data-field=hero]")
    }
    await tap("[data-work=investigate]")
    await page.waitForFunction(() => window.save().campaign.horizon.task)
    await tick(4.2)
    await page.reload()
    await page.locator('[data-expedition="24388"]').waitFor()
    await tick(4.1)
    await page.locator("[data-work=explore]").waitFor()
    // Reload has reset the visual Admin reveal. Investigate opens terrain,
    // but even the alternate names in the regional sheet are spoiler-free.
    const book = page.locator(".atlas-card")
    const hidden = /Château de Bel-Air|Manoir des Hamardières|Château de la Plaine/
    assert.doesNotMatch(await book.textContent(), hidden)
    await tap("[data-local-survey]")
    await page.locator('[data-district="24388"]').waitFor()
    await book.locator(".local-addresses").waitFor({ state: "attached" })
    assert.equal(await book.locator("[data-address]").count(), 0)
    assert.doesNotMatch(await book.textContent(), hidden)
    await tap("[data-close]")
    await tap("[data-work=explore]")
    await page.waitForFunction(() => window.save().campaign.horizon.task)
    for (let i = 0; i < 3; i++) await tick(4.2)
    await tap('[data-answer="0"]')
    await page.waitForFunction(() => window.save().campaign.horizon.records[0].attempts === 1)
    await tap('[data-answer="1"]')
    await page.waitForFunction(() => window.save().campaign.inventory.includes("item.bel_air_stamp"))
    await capture("post")
    if (process.env.CAMPAIGN_QUEUE && process.env.CAMPAIGN_TAPE) {
      await tap("[data-venues] > summary")
      await page.locator("[data-venue-pin='24869']").scrollIntoViewIfNeeded()
      await capture("roompins")
      await tap("[data-venue-pin='24869']")
      await page.waitForFunction(() => window.save().campaign.horizon.destination === 24869)
      await page.locator("[data-next-road]").filter({ hasText: "Le Temps Machine" }).waitFor()
      assert.deepEqual((await saved()).heroMap, { q: 2, r: 5 })
    }
    if (process.env.CAMPAIGN_LOST) {
      await tap("[data-find='3'] > summary")
      await tap("[data-work=trace]")
      await page.waitForFunction(() => window.save().campaign.horizon.task?.work === "trace")
      await tick(4.25)
      await tick(4.25)
      await tap("[data-work=lift]")
      await page.waitForFunction(() => window.save().campaign.horizon.task?.work === "lift")
      await tick(4.25)
      await page.reload()
      await page.locator("[data-expedition='24388']").waitFor()
      for (let i = 0; i < 3 && (await saved()).campaign.horizon.task; i++) await tick(4.25)
      await page.waitForFunction(() => window.save().campaign.inventory.includes("item.missing_property"))
      assert.deepEqual((await saved()).campaign.horizon.archive, [{ at: 24388, series: 3 }])
      const label = page.locator("[data-find='3']")
      if (!(await label.evaluate((el) => el.open))) await tap("[data-find='3'] > summary")
      await label.locator("img").scrollIntoViewIfNeeded()
      await label.locator("img").evaluate((i) => i.decode())
      await capture("album")
      await tap("[data-bag]")
      await tap("[data-item='item.missing_property'] .bag-label")
      await tap("[data-art='3'] > summary")
      const sheet = page.locator("[data-art='3'] .found-page")
      await sheet.evaluate((el) => el.scrollIntoView({ block: "start" }))
      await sheet.locator("img").evaluate((i) => i.decode())
      assert(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await capture("book")
      await tap("[data-menu=back]")
    }
    await tap("[data-local-survey]")
    await page.locator('[data-district="24388"]').waitFor()
    await book.locator("[data-address='32']").waitFor({ state: "attached" })
    assert.match(await book.locator("[data-address='32']").textContent(), /Château de Bel-Air/)
    assert.equal(await book.locator("[data-address='19']").count(), 0)
    assert.doesNotMatch(await book.textContent(), /Château de la Plaine/)
    if (mobile && !process.env.CAMPAIGN_QUEUE) {
      // Tap the real Bel-Air dry anchors from the survey. Section 32 is
      // a partially clipped 500 m cell. Section 22 holds the traveller.
      const localTap = async (x, y) => {
        await page.evaluate(
          () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        const box = await page.locator('[data-district="24388"]').boundingBox()
        const scale = (box.width - 8) / (2000 * Math.sqrt(3))
        await page.touchscreen.tap(
          box.x + box.width / 2 + (x - 13500) * scale,
          box.y + box.height / 2 + (y - 7500 * Math.sqrt(3)) * scale,
        )
      }
      const before = await saved()
      await localTap(14852, 13456)
      const walk = page.locator('[data-local-walk="32"]')
      await walk.waitFor()
      await localTap(13208, 12959)
      await walk.waitFor({ state: "detached" })
      const after = await saved()
      assert.equal(after.clockSeconds, before.clockSeconds)
      assert.deepEqual(after.campaign.horizon.records, before.campaign.horizon.records)
    }
    await tap(".atlas-card details:has(.local-addresses) > summary")
    // A height change must not unload the district or close its address list.
    const localWidth = await scale()
    await page.setViewportSize({ width, height: height - 32 })
    await page.waitForFunction(h => document.querySelector(".grid").getBoundingClientRect().height === h, height - 32)
    assert.equal(await scale(), localWidth)
    await tap('[data-address="32"]')
    await page.setViewportSize({ width, height })
    await capture("district")
    await tap('[data-local-walk="32"]')
    await page.locator('[data-local-find="32"]').waitFor()
    const arrived = (await saved()).campaign.horizon
    assert(arrived.addresses.includes(24388 * 64 + 32))
    assert(!arrived.records[0].finds.includes(32))
    await tap('[data-local-find="32"]')
    await page.waitForFunction(() => window.save().campaign.horizon.records[0].finds.includes(32))
    await capture("find")
    await tap("[data-close]")
    if (process.env.CAMPAIGN_PIN || process.env.CAMPAIGN_QUEUE) {
      await tap(".atlas-index summary")
      await tap('[data-mark-site="9312"]')
      await tap('[data-mark="9312"]')
      await page.waitForFunction(() => window.save().campaign.horizon.destination === 9312)
      await page.locator("[data-next-road]").waitFor()
      assert.deepEqual((await saved()).heroMap, { q: 2, r: 5 })
      await capture("guided")
    }
    if (process.env.CAMPAIGN_QUEUE) {
      if (!(await page.locator("[data-review-walk]").count())) {
        await tap("[data-work=rest]")
        await page.waitForFunction(() => window.save().campaign.horizon.task)
        for (let i = 0; i < 4; i++) await tick(4.25)
      }
      await tap("[data-review-walk]")
      await page.locator("[data-march=preview]").waitFor()
      await capture("preview")
      await tap("[data-cancel-order]")
      assert.deepEqual((await saved()).heroMap, { q: 2, r: 5 })
      await tap("[data-review-walk]")
      await tap("[data-start-walk=day]")
      await page.locator("[data-stop-walk]").waitFor()
      if (mobile) {
        await tap("[data-stop-walk]")
        await page.waitForFunction(
          () => window.save().campaign.horizon.walk?.halt || window.save().campaign.horizon.receipt,
        )
      }
      for (let i = 0; i <= 6; i++) {
        await page.waitForFunction(
          () => window.save().campaign.horizon.receipt || window.save().campaign.horizon.walk?.pause,
          null,
          { timeout: 18000 },
        )
        if ((await saved()).campaign.horizon.receipt) break
        await capture("halfway")
        await tap("[data-road-pass]")
        await page.waitForFunction(() => !window.save().campaign.horizon.walk?.pause)
      }
      const game = await saved()
      const receipt = game.campaign.horizon.receipt
      assert.equal(receipt.start, 24388)
      assert(receipt.count >= 1 && receipt.count <= 6)
      assert.equal(receipt.end, game.campaign.horizon.trail.at(-1))
      await capture("receipt")
      assert.deepEqual(errors, [])
      console.log("Bel-Air and walking orders passed", width, locale, receipt)
      return
    }
    if (process.env.CAMPAIGN_GUARDS) {
      await tap("[data-challenge=nest] summary")
      await page.locator(".cache-guide").evaluate((image) => image.decode())
      await page.locator("[data-challenge=nest]").evaluate((el) => el.scrollIntoView({ block: "start" }))
      await capture("cache")
      await tap("[data-challenge-start]")
      await tap("[data-kit-attack]")
      await page.waitForFunction(() => window.save().campaign.equipment.bout?.notes === 1)
      assert(await page.locator("[data-kit-attack]").isDisabled())
      await page.reload()
      await page.locator("[data-bout=nest]").waitFor()
      await capture("bout")
      for (let i = 0; i < 36; i++) {
        if (!(await saved()).campaign.equipment.bout) break
        await tick(4.25) // Cross the real four-second autosave threshold.
        if (!(await saved()).campaign.equipment.bout) break
        await tap("[data-kit-attack]")
        await page.waitForFunction(
          (n) => !window.save().campaign.equipment.bout || window.save().campaign.equipment.bout.notes > n,
          i + 1,
        )
      }
      await page.locator("[data-bout-won]").waitFor()
      assert.equal((await saved()).campaign.equipment.victories, 1)
      assert.equal((await saved()).campaign.horizon.records[0].settled, true)
      await capture("resolved")
      await tap("[data-bag]")
      await tap("[data-menu=hero]")
      await tap("[data-field-kit] > summary")
      await tap("[data-piece=necklace] > summary")
      await tap("[data-wear='1']")
      await page.waitForFunction(() => !window.save().campaign.equipment.pieces[1].equipped)
      await tap("[data-wear='1']")
      await page.waitForFunction(() => window.save().campaign.equipment.pieces[1].equipped)
      await capture("field-kit")
      await tap("[data-menu=back]")
      await tap("[data-menu=back]")
    }
    await tap("[data-post-chart]")
    await page.waitForTimeout(330)
    await capture("chart")
    await tap("[data-field=hero]")
    await page.locator(".grid").press("ArrowUp")
    await move(2, 4)
    await capture("return")
    assert.equal((await saved()).campaign.horizon.trail.length, 0)
    assert.deepEqual(errors, [])
    console.log("Bel-Air and the 500 m survey passed", width, locale)
  } catch (e) {
    await capture("issue")
    console.error((await page.locator("body").innerText()).slice(-470))
    throw e
  } finally {
    await page.close()
  }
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
    await check(browser, url, 390, 844, "fr")
    await check(browser, url, 1366, 768, "en")
  } finally {
    await browser?.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
