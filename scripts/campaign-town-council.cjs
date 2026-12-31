const assert = require("node:assert/strict")

// Optional longer route. Take real household and crew identities through the
// first planned evacuation, then check those same people after a save reload.
module.exports = async function council({ page, check, away }) {
  const board = () =>
    page.evaluate(
      () => JSON.parse(JSON.parse(localStorage.getItem("aedventure.game.save")).payload).campaign,
    )
  const action = (id) => page.locator('[data-action="' + id + '"]')
  await page.locator("[data-close]").click()
  const before = (await board()).town
  const first = before.band.members[0]
  assert.equal(first.voice.name, "Solène")
  await action("tune").click()
  const confirm = action("confirm-tune")
  await confirm.waitFor()
  await page.locator("[data-tune-options] > summary").click()
  const dig = page.locator("[data-tune=shelter]")
  const provisions = page.locator("[data-tune=provisions]")
  for (let n = 0; n < 20 && (await confirm.isDisabled()); ++n) {
    const build = await dig.isEnabled()
    if (!build && (await provisions.isDisabled())) break
    const key = build ? "rooms" : "places"
    const old = (await board()).tuning[key]
    await (build ? dig : provisions).click()
    await page.waitForFunction(
      ([key, old]) => {
        const save = JSON.parse(localStorage.getItem("aedventure.game.save"))
        return JSON.parse(save.payload).campaign.tuning[key] > old
      },
      [key, old],
    )
  }
  assert(await confirm.isEnabled(), await page.locator("[data-tune-preview]").innerText())
  await confirm.click()
  await page.locator("[data-retuning]").waitFor()
  for (let i = 0; i < 5 && (await page.locator("[data-retuning]").isVisible()); i++) await away()
  await page.locator("[data-retuning]").waitFor({ state: "hidden" })
  await page.reload()
  await page.locator("[data-local=work]").click()
  const book = page.locator("[data-band=book]")
  if (!(await book.evaluate((el) => el.open))) await book.locator(":scope > summary").click()
  await page.locator("[data-band=person]").waitFor()
  await check("same-generation")
  const after = await board()
  assert.equal(after.cycle, 2)
  assert.equal(after.town.band.members.length, before.band.members.length)
  assert.equal(after.town.band.members[0].voice.name, first.voice.name)
  assert.equal(after.town.band.members[0].lessons, first.lessons)
  assert.equal(after.town.band.members[0].partner, first.partner)
  assert.equal(after.town.band.promise, null)
  assert.deepEqual(after.town.tech, before.tech)
  assert.equal(after.town.notebook.note, "hat")
  assert.equal(after.town.residents[0].generation, before.residents[0].generation)
  assert.deepEqual(after.town.residents[0].practice.sources, before.residents[0].practice.sources)
}
