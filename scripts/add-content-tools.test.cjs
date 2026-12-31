const assert = require("node:assert")
const { inspectLoreRefs } = require("./lore-refs.cjs")
const {
  loadContent,
  printExplainGeneric,
  printGraph,
  printReverseLookup,
} = require("./add-content-tools.cjs")

const content = loadContent()
const registry = content.registry
for (const [id, family] of [
  ["river.town", "entity"],
  ["river.lou", "entity"],
  ["river.sluice", "vault"],
  ["river.sluice.grate", "tileProfile"],
  ["seed.school", "rule"],
  ["seed.guild", "entity"],
  ["pleats.lesson", "rule"],
  ["method.mulch", "method"],
  ["frontier.paper", "account"],
  ["offer.Reply.Recruit", "offer"],
]) {
  const view = JSON.parse(printExplainGeneric(content, id, "json"))
  assert.equal(view.family, family)
}
assert(registry.reverse.get("method.reed_filter").some((edge) => edge.from.id === "method.wicking_bed"))
assert(registry.reverse.get("method.reed_filter").some((edge) => edge.from.id === "river.filter"))
assert(registry.reverse.get("method.mulch").some((edge) => edge.from.id === "seed.school"))
assert(registry.reverse.get("pleats.lou").some((edge) => edge.from.id === "pleats.lesson"))

for (const id of [
  "resource.bassline",
  "objective.restore_studio",
  "project.restore_studio",
  "structure.base",
  "encounter.studio_vermin",
  "tile.base_core",
  "story.beat.road_to_base",
]) {
  assert.ok(registry.primaryNodeById.has(id), `registry should explain ${id}`)
}

for (const [id, family] of [
  ["objective.restore_studio", "objective"],
  ["world_action.investigate_base", "world_action"],
  ["structure.base", "structure"],
  ["encounter.studio_vermin", "encounter"],
  ["tile.base_core", "tile"],
]) {
  const explanation = JSON.parse(printExplainGeneric(content, id, "json"))
  assert.equal(explanation.family, family)
  assert.ok(Array.isArray(explanation.dependants))
  assert.ok(Array.isArray(explanation.producers))
  assert.ok(Array.isArray(explanation.consumers))
  assert.ok(explanation.caps && typeof explanation.caps === "object")
}

const resourceUsers = registry.reverse.get("resource.stone") ?? []
assert.ok(
  resourceUsers.some((edge) => edge.from.id === "project.restore_studio"),
  "reverse lookup should include construction costs",
)
assert.ok(
  resourceUsers.some((edge) => edge.from.id === "objective.reach_ring_3") === false,
  "reverse lookup should not invent references",
)

const graph = JSON.parse(printGraph(content, { format: "json" }))
assert.equal(graph.schemaVersion, 1)
assert.ok(graph.nodes.some((node) => node.id === "encounter.studio_vermin"))
assert.ok(graph.edges.some((edge) => edge.from.id === "tile.base_core" && edge.to.id === "structure.base"))
assert.deepEqual(graph.story.unreachable, [])

const reverse = JSON.parse(printReverseLookup(registry, "tile.base_core", "json"))
assert.equal(reverse.target.family, "tile")
assert.ok(Array.isArray(reverse.usedBy))

const explanation = JSON.parse(printExplainGeneric(content, "objective.restore_studio", "json"))
assert.equal(explanation.family, "objective")
assert.equal(explanation.sourcePath, "packages/add-content/src/content/objectives.ts")
assert.ok(explanation.verification.includes("npm run content:check"))

const stone = JSON.parse(printExplainGeneric(content, "resource.stone", "json"))
assert.equal(stone.family, "resource")
assert.equal(stone.caps.baseCap, 1000)
assert.equal(stone.caps.behavior, "blocked_at_cap")
assert.ok(stone.dependants.some((edge) => edge.from.id === "project.restore_studio"))
assert.ok(stone.producers.some((flow) => flow.relatedIds.includes("role.scavenge")))
assert.ok(stone.consumers.some((flow) => flow.relatedIds.includes("project.restore_studio")))

const reverseStone = JSON.parse(printReverseLookup(registry, "resource.stone", "json"))
assert.deepEqual(reverseStone.dependants, reverseStone.usedBy)
assert.ok(reverseStone.dependants.length > 0)

// Source JSON is shared with Rust. Compare every ID against the built
// inspection view so dropping a site or changing a clip key cannot hide it.
const sites = require("../packages/add-content/src/content/horizon-sites.json")
const clips = require("../packages/add-content/src/content/recorder.json")
const cases = require("../packages/add-content/src/content/horizon-investigations.json")
const links = inspectLoreRefs(content)
assert.equal(links.ok, true, links.errors.join("\n"))
assert.equal(sites.length, content.horizonItems.length)
assert.equal(clips.length, content.recorderEpisodes.length)

function linkedDefinition(id, family) {
  const view = JSON.parse(printExplainGeneric(content, id, "json"))
  assert.equal(view.family, family)
  assert.equal(view.generated, false)
  assert.ok(view.loreRef?.startsWith("lore/"), id)
  assert.ok(view.loreNote, id)
  assert.ok(printExplainGeneric(content, id).includes(view.loreRef))
  assert.equal(registry.nodesById.get(id).length, 1)
  assert.equal(
    links.unlinkedContent.some((row) => row.id === id),
    false,
  )
  assert.equal(view.definition.loreRef, undefined) // citations stay in the sidecar
  return view
}

for (const [cell, id, effect, danger] of sites) {
  const view = linkedDefinition(id, "item")
  const group = cases.find((file) => file.cells.includes(cell))
  assert.equal(view.definition.cell, cell)
  assert.equal(view.definition.investigation, group.name)
  assert.equal(view.definition.fragmentIndex, group.cells.indexOf(cell))
  assert.equal(view.definition.effectLabel.length, 2)
  assert.equal(view.definition.effect, effect)
  assert.equal(view.definition.danger, danger)
}

for (const [episode, clip] of clips.entries()) {
  const view = linkedDefinition("recorder." + clip.key, "recorder")
  assert.equal(view.definition.episode, episode)
  for (const [key, value] of Object.entries(clip)) assert.equal(view.definition[key], value)
  const [month, year] = view.definition.date.split(".")
  assert.ok(view.loreRef.includes("/" + year + "/" + month + "_"), view.id)
}

// The same historical prompts feed independent story paths. Distinguish
// February's cave advice from the later clearance measurements.
const page = (id) => JSON.parse(printExplainGeneric(content, id, "json")).loreRef
assert.equal(page("item.manifest"), page("recorder.picnic"))
assert.equal(page("item.plumb"), page("recorder.reed"))
assert.match(page("item.pinion"), /2032\/08_august\.md/)
assert.match(page("item.fossil"), /#the-jean-claude-saga$/)
assert.match(page("item.platform_a"), /2034\/09_september\.md/)
assert.match(page("item.bel_air_stamp"), /2032\/01_january\.md/)

const first = sites[0][1]
const revised = (loreRef) =>
  inspectLoreRefs({
    ...content,
    loreRefs: content.loreRefs.map((entry) => (entry.contentId === first ? { ...entry, loreRef } : entry)),
  })
assert.match(revised("lore/../README.md").errors.join(" "), /outside lore/)
assert.match(revised("lore/README.md#nonexistent-campaign-heading").errors.join(" "), /no heading/)
const missing = inspectLoreRefs({
  ...content,
  loreRefs: content.loreRefs.filter((entry) => entry.contentId !== first),
})
assert.ok(missing.unlinkedContent.some(({ id }) => id === first))

console.log("ADD content registry/tooling tests passed.")
