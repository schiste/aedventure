// Existing campaign checks begin with the established short Studio opening.
// The dedicated prologue, menu and Studio suites exercise a first-time player.
async function quickStart(page, entry, atlas = false) {
  await page.addInitScript(() => localStorage.setItem("aedventure.chapter1.v1.skipRecap", "true"))
  await entry()
  const ready = page.locator("[data-menu=new], [data-crossing=direct], .world").first()
  await ready.waitFor()
  if (!(await page.locator("[data-menu=new]").isVisible())) return
  const menu = (name) => page.locator("[data-menu=" + name + "]").click()
  if (atlas) {
    await menu("settings")
    await menu("admin")
    await menu("reveal")
    await menu("back")
    await menu("back")
  }
  await menu("new")
  await page.locator(".road").waitFor()
}
module.exports = { quickStart }
