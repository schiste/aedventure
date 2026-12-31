const assert = require("node:assert/strict")

// Uses the completed roster, room, flywheel and Clockwork from the full
// campaign. Time is accelerated only by the normal absence report.
module.exports = async function intake({ page, check, away }) {
  const part = (name) => page.locator('[data-queue="' + name + '"]')
  const band = (name) => page.locator('[data-band="' + name + '"]')
  const read = () => page.evaluate(() => window.town().band)
  const open = async (el) => {
    if (!(await el.evaluate((d) => d.open))) await el.locator(":scope > summary").click()
  }
  const enter = async () => {
    // The branch campaign closes over Cinq-Mars. Return the map cursor
    // to the Hero at Studio Echo before opening the crew desk.
    await page.locator(".grid").press("Home")
    await page.locator("[data-local=work]").click()
    await open(band("book"))
    await open(band("intake"))
  }
  const capture = async (label, control) => {
    await control.scrollIntoViewIfNeeded()
    await check(label)
    if (await part("approval").isVisible()) {
      assert(
        await part("approval").evaluate((el) => {
          const card = el.getBoundingClientRect()
          const frame = el.closest(".within").getBoundingClientRect()
          return card.top >= frame.top - 1 && card.bottom <= frame.bottom + 1
        }),
        "the price, conditions and consent buttons must be visible together",
      )
    }
    const dimensions = await control.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return [r.height, el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))]
    })
    assert(dimensions[0] >= 44 && dimensions[1], label + " is a tap target")
  }
  await page.locator("[data-close]").click()
  await away()
  await enter()
  await open(part("options"))
  await part("ten").click()
  assert.equal(await part("count").inputValue(), "10")
  assert(await part("review").isDisabled())
  await part("max").click()
  assert.equal(Number(await part("count").inputValue()), (await read()).batch.maximum)
  await part("count").selectOption("2")
  await capture("parallel", part("count"))
  await part("review").click()
  await page.keyboard.press("Escape")
  assert.equal((await read()).intake, undefined)
  await part("review").click()
  await capture("crossing", part("commit"))
  await part("commit").click()
  await page.waitForFunction(() => window.town().band.intake?.sent === 2)
  const bill = await read()
  assert.equal(bill.intake.paid, 148)
  assert.equal(bill.intake.offline, 0)
  assert.equal(bill.intake.arrived + (bill.passengers?.length || 0), 2)
  await away()
  await page.waitForFunction(() => window.town().band.intake?.stop === "done")
  assert.equal((await read()).members.length, 7)
  await open(part("options"))
  await part("when").selectOption("shift")
  await part("count").selectOption("3")
  await part("reserve").selectOption("100")
  await capture("pacing", part("reserve"))
  await part("review").click()
  await part("commit").click()
  await page.waitForFunction(() => window.town().band.intake?.booking?.standing?.away === false)
  await away()
  assert.equal((await read()).intake.offline, 0)
  await part("stop").click()
  await page.waitForFunction(() => window.town().band.intake?.stop === "cancel")
  await away()
  await open(part("options"))
  await part("when").selectOption("shift")
  await part("reserve").selectOption("100")
  await part("count").selectOption("3")
  await part("away").click()
  await part("review").click()
  await capture("hire-consent", part("commit"))
  await part("commit").click()
  await page.waitForFunction(() => window.town().band.intake?.booking?.standing?.away === true)
  await away()
  await page.waitForFunction(() => window.town().band.intake?.stop === "done")
  const final = await read()
  assert.equal(final.intake.paid, final.intake.booking.quote)
  assert.equal(final.intake.booking.standing.reserve, 100)
  assert(final.intake.offline > 0)
  assert.equal(final.intake.arrived, 3)
  assert.equal(final.intake.lost, 0)
  await page.reload()
  await enter()
  await open(part("receipt"))
  await capture("hire-paid", part("receipt").locator(":scope > summary"))
  assert.deepEqual((await read()).intake, final.intake)
}
