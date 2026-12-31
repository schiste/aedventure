const assert = require("node:assert/strict")

// Continue the real campaign through the second floor. Earn any remaining
// stone on ordinary local trips, then use real batch tickets to fill seats.
module.exports = async function company({ page, check, away }) {
  const part = (name) => page.locator("[data-company=" + name + "]")
  const band = (name) => page.locator("[data-band=" + name + "]")
  const crew = (name) => page.locator("[data-crew=" + name + "]")
  const queue = (name) => page.locator("[data-queue=" + name + "]")
  const route = () => page.evaluate(() => window.town().dispatch.routes[0])
  const ready = async (el) => {
    if (!(await el.evaluate((d) => d.open))) await el.locator(":scope > summary").click()
  }
  const open = async () => {
    await page.locator("[data-local=town]").click()
    await crew("from-yard").click()
    await crew("target").selectOption("0")
  }
  const close = () => page.locator("[data-close]").click()
  const capture = async (name, el) => {
    await el.scrollIntoViewIfNeeded()
    await check(name)
    assert(
      await el.evaluate((control) => {
        const r = control.getBoundingClientRect()
        return (
          r.height >= 44 && control.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
      }),
      name + " is a tap target",
    )
  }
  await ready(band("book"))
  await ready(band("intake"))
  if (await band("floor").isDisabled()) {
    await close()
    await open()
    const old = (await route()).completed
    await crew("support").click()
    await crew("thrice").click()
    await page.waitForFunction(() => window.town().dispatch.routes[0].job.repeats === 3)
    await away()
    await page.waitForFunction((n) => window.town().dispatch.routes[0].completed === n + 4, old)
    await close()
    await page.locator("[data-local=work]").click()
    await ready(band("book"))
    await ready(band("intake"))
  }
  await band("floor").click()
  await page.waitForFunction(() => window.town().dispatch.companySeats === 16)
  await away()
  const roster = () => page.evaluate(() => window.town().band)
  for (let turn = 0; turn < 8 && (await roster()).members.length < 18; turn++) {
    const current = await roster()
    const count = Math.min(18 - current.members.length, current.batch.maximum)
    if (count) {
      await ready(queue("options"))
      await queue("count").selectOption(String(count))
      await queue("review").click()
      await queue("commit").click()
      await page.waitForFunction((first) => window.town().band.intake?.booking?.first === first, current.next)
    }
    await away()
  }
  assert.equal((await roster()).members.length, 18)
  await close()
  await open()
  await crew("guide").click()
  const guide = page.locator("[data-guide-seat='0']")
  await guide.selectOption("0")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.team.members[0] === 0)
  const before = (await route()).completed
  assert.equal(await part("size").locator("option").count(), 16)
  await part("size").selectOption("16")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.carriers?.packs === 8)
  const large = (await route()).draft.brief
  assert.equal(large.carriers.search, 14)
  assert.equal(large.carriers.stone, 56)
  assert.match(await crew("lead").textContent(), /16.*8 (packs|colis)/)
  await capture("company", part("size"))
  await ready(part("list"))
  await capture("company-swap", part("in"))
  // Bring the last singer instead of the Synth. Still only a quote.
  await part("out").selectOption("2")
  await part("in").selectOption("3")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.team.chorus === 2)
  assert.equal((await route()).draft.brief.team.harmonics, 0)
  assert.equal(await page.evaluate(() => window.town().dispatch.away), 0)
  // Shrink the party, then bring the intended partner as a porter.
  await part("size").selectOption("2")
  await page.waitForFunction(() => !window.town().dispatch.routes[0].draft?.brief.carriers)
  assert.equal((await route()).draft.brief.duet, 0)
  await part("size").selectOption("5")
  await ready(part("list"))
  await part("out").selectOption("6")
  await part("in").selectOption("2")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.duet > 0)
  await part("list").locator(":scope > summary").click()
  const chosen = (await route()).draft.brief
  assert.equal(chosen.carriers.packs, 3)
  await capture("company-quote", crew("lead"))
  await crew("lead").click()
  await crew("again").click()
  await page.waitForFunction(() => window.town().dispatch.routes[0].job?.repeats === 1)
  await page.reload()
  await open()
  assert.equal(await page.evaluate(() => window.town().dispatch.away), 5)
  assert.deepEqual((await route()).job.brief, chosen)
  assert.match(await crew("stop").textContent(), /3 (packs|colis)/)
  await ready(part("away"))
  await capture("company-away", crew("stop"))
  await away()
  await page.waitForFunction((n) => window.town().dispatch.routes[0].completed === n + 2, before)
  await part("receipt").waitFor()
  assert.equal(await page.evaluate(() => window.town().dispatch.away), 0)
  assert.deepEqual((await route()).last.brief, chosen)
  assert.equal((await route()).last.report.assignedCrew, 5)
  await part("receipt").scrollIntoViewIfNeeded()
  await check("company-home")
}
