const assert = require("node:assert/strict")

// Uses the two musicians actually trained and paired at the crew desk.
// This route also exercises the shortcut from the yard itself.
module.exports = async function guides({ page, check, away }) {
  const view = (id) => page.locator('[data-crew="' + id + '"]')
  const pick = (i) => page.locator('[data-guide-seat="' + i + '"]')
  const desk = () => page.evaluate(() => window.town().dispatch)
  const open = async () => {
    await page.locator("[data-local=town]").click()
    await view("from-yard").click()
    await view("target").waitFor()
    await view("target").selectOption("0")
  }
  await page.locator("[data-close]").click()
  await open()
  const prior = (await desk()).routes[0].completed
  await view("guide").click()
  await pick(0).waitFor()
  await pick(0).selectOption("0")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.team.members[0] === 0)
  assert.equal(await pick(0).locator("option[value='4']").count(), 0)
  await view("assist").click()
  await pick(1).waitFor()
  await pick(1).selectOption("2")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.duet > 0)
  const named = (await desk()).routes[0].draft.brief
  assert.deepEqual(named.team.members, [0, 2, null])
  assert.equal(named.craft, "digger")
  assert(named.millis < 90000)
  await view("lead").scrollIntoViewIfNeeded()
  await check("guides")
  for (const id of [pick(0), pick(1), view("assist"), view("lead")]) {
    assert(await id.evaluate((el) => el.getBoundingClientRect().height >= 44))
  }
  // Choosing another occupied slot swaps names instead of duplicating a musician.
  await pick(0).selectOption("2")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.team.members[1] === 0)
  assert.equal(await pick(1).inputValue(), "0")
  assert.equal((await desk()).routes[0].draft.brief.craft, null)
  await pick(0).selectOption("0")
  await page.waitForFunction(() => window.town().dispatch.routes[0].draft?.brief.team.members[1] === 2)
  assert.equal((await desk()).away, 0)
  await view("lead").click()
  await view("again").click()
  await page.waitForFunction(() => window.town().dispatch.routes[0].job?.repeats === 1)
  await page.reload()
  await open()
  await view("stop").waitFor()
  const running = await desk()
  assert.equal(running.away, 2)
  assert.deepEqual(running.routes[0].job.brief, named)
  assert.equal(running.candidates.includes(0), false)
  assert.equal(running.candidates.includes(2), false)
  await view("stop").scrollIntoViewIfNeeded()
  await check("guided-trip")
  await away()
  await page.waitForFunction((n) => window.town().dispatch.routes[0].completed === n + 2, prior)
  const returned = await desk()
  assert.equal(returned.away, 0)
  assert.deepEqual(returned.routes[0].last.brief, named)
  await view("field-note").scrollIntoViewIfNeeded()
  await check("field-note")
}
