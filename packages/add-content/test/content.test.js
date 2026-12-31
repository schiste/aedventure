const assert = require("node:assert")
const path = require("node:path")

const ROOT = path.resolve(__dirname, "..")
const { validateContentCatalog } = require(path.join(ROOT, "../game-content/dist/index.js"))
const { ITEMS } = require(path.join(ROOT, "dist/content/items.js"))
const { PERKS } = require(path.join(ROOT, "dist/content/perks.js"))
const { ENCOUNTER_TABLES } = require(path.join(ROOT, "dist/content/encounter-tables.js"))

// Each greenfield catalog has non-empty, unique ids.
for (const [kind, entries] of [
  ["item", ITEMS],
  ["perk", PERKS],
  ["encounter", ENCOUNTER_TABLES],
]) {
  const result = validateContentCatalog({ kind, entries })
  assert.ok(result.valid, `${kind} catalog invalid: ${result.errors.join("; ")}`)
}

// Perk `requires` must reference known perks.
const perkIds = new Set(PERKS.map((perk) => perk.id))
for (const perk of PERKS) {
  for (const req of perk.requires ?? []) {
    assert.ok(perkIds.has(req), `perk ${perk.id} requires unknown perk "${req}"`)
  }
}

// Encounter tables: non-empty, positive weights, creature ids present.
for (const table of ENCOUNTER_TABLES) {
  assert.ok(table.entries.length > 0, `encounter ${table.id} has no entries`)
  for (const entry of table.entries) {
    assert.ok(entry.creatureId, `encounter ${table.id} has an entry with no creatureId`)
    assert.ok(entry.weight > 0, `encounter ${table.id} entry ${entry.creatureId} has non-positive weight`)
  }
}

// Loot tables: valid + drop only known items, with sane quantity ranges.
const { LOOT_TABLES } = require(path.join(ROOT, "dist/content/loot-tables.js"))
assert.ok(validateContentCatalog({ kind: "loot", entries: LOOT_TABLES }).valid, "loot ids must be unique")
const itemIds = new Set(ITEMS.map((item) => item.id))
for (const table of LOOT_TABLES) {
  assert.ok(table.entries.length > 0, `loot ${table.id} has no entries`)
  for (const entry of table.entries) {
    assert.ok(itemIds.has(entry.itemId), `loot ${table.id} drops unknown item "${entry.itemId}"`)
    assert.ok(entry.weight > 0, `loot ${table.id} entry ${entry.itemId} has non-positive weight`)
    if (entry.min != null && entry.max != null) {
      assert.ok(entry.max >= entry.min, `loot ${table.id} entry ${entry.itemId} has max < min`)
    }
  }
}

// Every 3 km hex has its own English and French entry. Only the opening
// uses stop IDs. The other cells are addressed by axial coordinates.
const { fieldDiary } = require(path.join(ROOT, "dist/content/field-diary.js"))
const { BRESME_ROUTE, BRESME_ROAD } = require(path.join(ROOT, "dist/content/crossing.js"))
const road = ["6,0", "5,0", "4,1", "3,1", "2,2", "1,2", "0,3"]
const lines = new Set()
for (let q = -6; q <= 6; q++) {
  for (let r = -6; r <= 6; r++) {
    if (Math.abs(q + r) > 6) continue
    const index = road.indexOf(q + "," + r)
    if (index >= 0) assert.deepStrictEqual(fieldDiary(q, r), ["", ""])
    const pair = index < 0 ? fieldDiary(q, r) : BRESME_ROAD[BRESME_ROUTE[index]].scene
    assert.strictEqual(pair.length, 2)
    for (const sentence of pair) {
      assert(sentence.trim() && !lines.has(sentence), "Missing or repeated entry at " + q + "," + r)
      lines.add(sentence)
    }
  }
}
assert.strictEqual(lines.size, 254)

const { FRONTIER_ACCOUNTS, SILENCE_DRILLS, FRONTIER_INCIDENTS } = require(path.join(ROOT, "dist/content/frontier.js"))
const knownPages = new Set()
for (const [slot, page] of FRONTIER_ACCOUNTS.entries()) {
  assert.strictEqual(slot, page.slot)
  assert(!knownPages.has(page.id))
  assert(page.requires.every(id => knownPages.has(id)))
  knownPages.add(page.id)
  for (const pair of [page.title, page.action, page.account]) {
    assert.strictEqual(pair.length, 2)
    assert(pair.every(s => s.trim()) && pair[0] !== pair[1])
  }
}
assert.strictEqual(SILENCE_DRILLS.length, 5)
assert.strictEqual(FRONTIER_INCIDENTS.length, 3)
console.log("add-content: all assertions passed")
