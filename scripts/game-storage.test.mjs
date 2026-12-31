import { strict as assert } from "node:assert"
import { readFileSync } from "node:fs"
import ts from "typescript"

const source = readFileSync(
  new URL("../apps/add-rpg/src/browser/campaign/storage.ts", import.meta.url),
  "utf8",
)
const js = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText
const { SLOT, readGameKey, hasCampaignPayload } = await import(
  "data:text/javascript;base64," + Buffer.from(js).toString("base64")
)
const old = "aedventure.chapter1.grotto" // legacy-wire
const prefs = "aedventure.chapter." // legacy-wire
const oldField = "chapter" // legacy-wire
const keys = new Map()
const store = {
  getItem: (key) => keys.get(key) ?? null,
  setItem: (key, value) => keys.set(key, value),
}
assert.equal(SLOT, "aedventure.game.save")
assert.equal(readGameKey(SLOT, store), null)
for (const suffix of ["", ".previous", ".manual.1", ".manual.2", ".manual.3", ".skipRecap"]) {
  const prior = old + suffix
  const destination = SLOT + suffix
  const raw = JSON.stringify({ at: 321, receipt: 25, payload: JSON.stringify({ [oldField]: { cycle: 5 } }) })
  keys.set(prior, raw)
  assert.equal(readGameKey(destination, store), raw)
  assert.equal(keys.get(destination), raw)
  assert.equal(keys.get(prior), raw)
  assert(hasCampaignPayload(JSON.parse(raw).payload))
  keys.set(destination, "")
  assert.equal(readGameKey(destination, store), "")
  keys.set(destination, "current")
  assert.equal(readGameKey(destination, store), "current")
}
assert(hasCampaignPayload(JSON.stringify({ campaign: { cycle: 1 } })))
assert(!hasCampaignPayload("{}"))
assert(!hasCampaignPayload("null"))
for (const name of ["language", "quickSlot", "pace"]) {
  keys.set(prefs + name, name)
  assert.equal(readGameKey("aedventure.game." + name, store), name)
}
keys.delete(SLOT)
const full = {
  ...store,
  setItem() {
    throw Error("quota")
  },
}
assert.equal(readGameKey(SLOT, full), keys.get(old))
assert(!keys.has(SLOT))
console.log(
  "Save namespace, older wire shape, receipts, preferences, full storage and write precedence passed",
)
