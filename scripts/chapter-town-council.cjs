const assert = require("node:assert/strict")

// Optional longer route. Play a second council without loading a fabricated
// state and make sure the founder belongs to the new generation.
module.exports = async function council({ page, check, away }) {
  const click = (id) => page.locator('[data-action="' + id + '"]').click()
  const band = (name) => page.locator('[data-band="' + name + '"]')
  const board = () =>
    page.evaluate(
      () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.chapter1.grotto")).payload).chapter,
    )
  const open = async (control) => {
    if (!(await control.evaluate((e) => e.open))) await control.locator(":scope > summary").click()
  }
  await page.locator("[data-close]").click()
  const first = (await board()).town.band.members[0]
  assert.equal(first.voice.name, "Solène")
  await click("tune")
  await click("confirm-tune")
  await page.waitForFunction(() => window.town()?.chairLines?.length > 0)
  const old = await board()
  assert.equal(old.cycle, 2)
  assert.equal(old.town.band, undefined)
  assert.equal(old.town.chairLines[0].record.name, "Solène Lindquist")
  await page.reload()
  await click("play")
  await click("restore")
  for (let turn = 0; turn < 11; turn++) await away()
  await click("recruit")
  await page.locator("[data-action=travel]").waitFor({ timeout: 15000 })
  await away()
  await away()
  for (const id of ["travel", "cross", "listen", "share", "loft", "seize"]) await click(id)
  await page.waitForFunction(() => window.town().band?.members.length === 2)
  await page.locator("[data-local=work]").click()
  await open(band("book"))
  await open(band("story"))
  await band("line").scrollIntoViewIfNeeded()
  const current = page.locator(".tw-identity [data-face='0'][data-line='1'] img")
  const previous = band("line").locator("[data-face='0'][data-line='0'] img")
  for (const portrait of [current, previous]) {
    await portrait.scrollIntoViewIfNeeded()
    await portrait.evaluate((el) => el.decode())
    assert.equal(await portrait.evaluate((el) => el.naturalWidth), 480)
  }
  assert.notEqual(await current.getAttribute("src"), await previous.getAttribute("src"))
  await check("new-generation")
  const second = await board()
  assert.equal(second.town.band.members[0].voice.name, "Anaïs")
  assert.equal(second.town.band.members[0].lessons, 0)
  assert.equal(second.town.band.members[0].partner, null)
  assert((await band("line").innerText()).includes("Solène Lindquist"))
  const signatures = second.region.sites.find((s) => s.branch?.origin.duo)?.branch.origin.duo
  assert.deepEqual(signatures, ["Iris", "Noé"])
}
