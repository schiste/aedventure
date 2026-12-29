#!/usr/bin/env node
// Source inventory only. A maintainer judges playability in the linked matrix.
// No build, player saves, archived conversations or network access required.
// node scripts/chapter-lore-audit.cjs [--json]
const fs = require("node:fs")
const path = require("node:path")
const root = path.resolve(__dirname, "..")
const source = "packages/add-content/src/content/"
const legacy = "legacy/add/documentation/"
const audit = "docs/expedition-audit.md"
const protectedPath = /(?:^|\/)(?:telegram_archives|private)(?:\/|$)/
function read(file) {
  if (protectedPath.test(file)) throw new Error("Cannot read protected source material")
  return fs.readFileSync(path.resolve(root, file), "utf8")
}
const json = (file) => JSON.parse(read(file))
const data = (file) => json(source + file + ".json")
const errors = []
function check(ok, error) {
  if (!ok) errors.push(error)
}
function files(dir) {
  return fs
    .readdirSync(path.join(root, dir), { withFileTypes: true })
    .flatMap((entry) => {
      if (["dist", "node_modules", ".cache", "cache", "target", ".git"].includes(entry.name)) return []
      const key = dir + "/" + entry.name
      return entry.isFile() ? [key] : entry.isDirectory() ? files(key) : []
    })
    .sort()
}
const only = (xs, pattern) => xs.filter((x) => pattern.test(x))
const count = (xs) =>
  xs.reduce((a, x) => {
    a[x] = (a[x] ?? 0) + 1
    return a
  }, {})
const unique = (xs) => new Set(xs).size
const same = (xs, ys) => JSON.stringify([...xs].sort()) === JSON.stringify([...ys].sort())
const signed = (xs) => count(xs.map((x) => x.status))
const articles = (dir) => only(files(dir), /\.md$/).map((x) => x.slice(dir.length + 1))
const words = (line) => (line ? line.split(" ") : [])

// Every legacy JSON template and curve is assigned once to a row. Matching
// a curve family does not imply the old parameters or formula were adopted.
const groups = {
  clock: [
    "SystemConfig_Game OfflineProgressPolicyTemplate WorkTaskState TimerState RngStreamState TickAccumulatorState SimulationState",
  ],
  saves: ["Persistence SaveSlotStateTemplate SaveIndexTemplate SaveSystemConfigTemplate"],
  supplies: [
    "ResourcePoolDefinition MaterialPoolDefinition WaterPoolDefinition ResourceNodeTemplate ResourceNodeState ScavengeSystemConfig",
    "harvest_time_per_batch stock_refresh_linear",
  ],
  stations: [
    "BuildingTypeDefinition StationTypeDefinition BasePermanentBuildingDefinition BuildingInstanceState StationInstanceState PowerSystemConfig",
    "build_time_from_collection_time cost_components_apply_each building_count_power upgrade_count_power count_mult_softcap building_cost_product",
  ],
  staffing: [
    "CrewMemberDefinition CrewMemberState RecruitTravelState RecruitmentState RecruitmentSystemConfig VibesPoolDefinition",
    "vibes_negative_eff_exp bad_vibes_hysteresis_mult bad_vibes_rate_ratio_power fire_pit_synergy_sets10 recruit_cost_curve_v0 recruit_discount_multiplier",
  ],
  field: ["MapTileDefinition BubbleSystemConfig", "bubble_inertia_hold_degrade bubble_inertia_modifiers"],
  travel: ["MovementSystemConfig MapKnowledgeSystemConfig"],
  exposure: ["ViralLoadSystemConfig"],
  surveys: [
    "TileExplorationProfileDefinition ContentUnlockDefinition ExplorationSystemConfig DungeonDefinition",
  ],
  incidents: [
    "TravelEncounterTableDefinitionTemplate TravelEncounterTableDefinitionTemplate_Outside TravelEncounterTableDefinitionTemplate_HotTile SpecialEventDefinitionTemplate",
  ],
  teams: [
    "ExpeditionDestinationDefinition ExpeditionRunState",
    "expedition_recall_return_lag expedition_recall_loot_multiplier",
  ],
  hero: [
    "ActorDefinition HeroState AttributeSystemConfig",
    "band_output_level_mult_log2 xp_threshold_exponential",
  ],
  combat: ["EncounterDefinition SkillDefinition WoundCapacityTemplate WoundStateTemplate CombatSystemConfig"],
  gear: [
    "LootItemDefinition ConsumableDefinition ConsumableDefinition_Glue GearSystemConfig InventorySystemConfig",
  ],
  scars: ["EchoScarSystemConfig"],
  tuning: [
    "MetaProgressionDefinition TuningSystemConfig",
    "tuning_mult_log_grace building_meta_mult_log_grace_with_resonance resonance_cost_linear tuning_spam_factor_power",
  ],
  modifiers: ["ModifierSystemConfig"],
}
// Index by primary topic. Some clauses also affect other player paths.
const sections = {
  field: "1.1 1.3 3.2",
  exposure: "1.2",
  surveys: "1.4 2.2",
  teams: "1.5",
  combat: "1.6",
  modifiers: "2.1 3.1.1",
  supplies: "3.1 3.1.0",
  stations: "3.2.1 3.2.2 3.2.3 3.2.4 3.5 3.6",
  tuning: "3.1.2 3.1.3 3.2.5",
  gear: "3.3",
  staffing: "3.4 3.4.0 3.4.0.1 3.4.0.2 3.4.0.3 3.4.1",
}
function traceMatrix() {
  const text = read(audit)
  const templates = json(legacy + "object-templates.json").templates
  const scales = json(legacy + "scaling-models.json")
  const spec = read("legacy/add/mechanics/specifications.md")
  const headings = Array.from(spec.matchAll(/^#{3,6} ([0-9.]+) /gm), (m) => m[1])
  const links = (body) =>
    Array.from(body.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/g), (m) => path.posix.normalize("docs/" + m[1]))
  const refs = new Set(links(text))
  for (const ref of refs) {
    check(
      !ref.startsWith("../") && !protectedPath.test(ref) && fs.existsSync(path.resolve(root, ref)),
      "Unresolved or protected audit reference",
    )
  }
  const sources = only(files("legacy/add"), /^legacy\/add\/(documentation|mechanics)\/.+\.(md|json)$/)
  const missing = sources.filter((x) => !refs.has(x))
  check(!missing.length, "An imported design source has no citation")
  const rows = Array.from(
    text.matchAll(/^\| `([a-z-]+)` \| (Implemented|Partial|Missing) \| (.+)$/gm),
    ([, id, status, body]) => {
      const [objects, curves] = groups[id] ?? []
      const citations = links(body).filter((file) => !protectedPath.test(file))
      const evidence = citations.filter((file) => /^(crates|apps|packages)\//.test(file))
      const references = citations.filter((file) => /^(docs|lore|legacy)\//.test(file))
      if (status === "Missing") check(references.length, "No source cited in " + id)
      if (status !== "Missing") check(evidence.length, "No implementation cited in " + id)
      return {
        id,
        status,
        references,
        evidence,
        sections: words(sections[id]),
        templates: words(objects),
        models: words(curves),
      }
    },
  )
  check(unique(rows.map((r) => r.id)) === rows.length, "Duplicate row")
  check(
    Object.keys(groups).every((id) => rows.some((r) => r.id === id)),
    "A mechanics group has no row",
  )
  check(
    same(
      rows.flatMap((r) => r.sections),
      headings,
    ),
    "Review specification headings",
  )
  check(
    same(
      rows.flatMap((r) => r.templates),
      Object.keys(templates),
    ),
    "Review template assignments",
  )
  check(
    same(
      rows.flatMap((r) => r.models),
      Object.keys(scales.models),
    ),
    "Review scaling assignments",
  )
  return {
    documents: sources.map((f) => path.posix.basename(f)),
    missingCitations: missing,
    sections: headings.length,
    templates: Object.keys(templates).length,
    models: Object.keys(scales.models).length,
    profiles: Object.keys(scales.profiles),
    policies: Object.keys(scales.policies),
    findings: count(rows.map((row) => row.status)),
    rows,
  }
}

function lore() {
  const old = articles("legacy/add/lore")
  const current = articles("lore")
  const folder = (file) => (file.includes("/") ? file.split("/")[0] : "top-level")
  // Count archive paths, excluding names and bodies from the output.
  const archive = /\/telegram_archives\//
  const profiles = only(current, /^factions\/paris_underground\/factions\/(?!index\.md|README\.md)[^/]+\.md$/)
  const hookCount = (file) => {
    const chapter =
      read("lore/" + file)
        .split(/^## Quest Hooks\s*$/m)[1]
        ?.split(/^## /m)[0] ?? ""
    return Array.from(chapter.matchAll(/^### /gm)).length
  }
  const stories = only(current, /^worldbuilding\/[^/]+\/(?!index\.md|README\.md)[^/]+\.md$/)
    .map((file) => ({ key: path.basename(file, ".md"), count: hookCount(file) }))
    .filter((story) => story.count > 0)
  const fair = data("fair")
  const keys = fair.map(([key]) => key)
  const dialogue = read(source + "fair-stories.ts")
  const adapted = Array.from(dialogue.matchAll(/^  "?(\w+)"?:\s*\{/gm), (m) => m[1])
  const actions = (dialogue.match(/^\s+label:\s*\[/gm) ?? []).length
  const results = (dialogue.match(/^\s+result:\s*\[/gm) ?? []).length
  const rewards = new Set(Array.from(dialogue.matchAll(/^  "?(\w+)"?:\s*\[/gm), (m) => m[1]))
  check(
    same(adapted, keys) &&
      same(
        [...keys, "voltage_cathedral"],
        stories.map((s) => s.key),
      ),
    "Review worldbuilding and fair coverage",
  )
  check(
    actions === fair.length * 2 &&
      results === actions &&
      fair.every(([, a, b]) => rewards.has(a) && rewards.has(b)),
    "Check fair branches and rewards",
  )
  const hooks = profiles.reduce((sum, file) => sum + hookCount(file), 0)
  const refs = read(source + "lore-refs.ts")
  const ids = Array.from(refs.matchAll(/\bcontentId:\s*"([^"]+)"/g), (m) => m[1])
  const pages = Array.from(refs.matchAll(/\bloreRef:\s*"([^"#]+)(?:#[^"]*)?"/g), (m) => m[1])
  check(
    ids.length > 0 && unique(ids) === ids.length && ids.length === pages.length,
    "Inspect source lore references",
  )
  check(
    pages.every((p) => p.startsWith("lore/") && current.includes(p.slice(5))),
    "Missing lore page",
  )
  const aliases = old.filter((x) => current.includes(x))
  const comparable = aliases.filter((file) => !protectedPath.test(file))
  const changed = comparable.filter((file) => read("legacy/add/lore/" + file) !== read("lore/" + file))
  const titles = (file) => Array.from(read(file).matchAll(/^\*\*Hook [0-9]+: (.+)\*\*$/gm), (m) => m[1])
  const priorHooks = titles("legacy/add/lore/timeline_quiet_centuries_226-300.md")
  const draftHooks = titles("lore/worldbuilding/hero-story-hooks-after-prologue.md")
  const canon = json("lore/data/canon.json")
  const calendar = json("lore/data/calendar.json")
  check(
    canon.calendar.day_zero === calendar.day_zero &&
      canon.calendar.year_one_starts === calendar.year_one_starts &&
      canon.present.as_year === calendar.present.as_year &&
      canon.present.ce_year === calendar.present.ce_year,
    "Review calendar anchors",
  )
  const events = json("lore/data/events.json").events
  const model = json("lore/data/regional_survivor_model.json")
  return {
    imported: {
      markdown: old.length,
      byFolder: count(old.map(folder)),
      archivePages: only(old, archive).length,
    },
    current: {
      markdown: current.length,
      byFolder: count(current.map(folder)),
      archivePages: only(current, archive).length,
    },
    sharedRelativeNames: aliases.length,
    comparablePages: comparable.length,
    changedText: { pages: changed.length, byFolder: count(changed.map(folder)) },
    onlyInImport: old.length - aliases.length,
    onlyInCurrent: current.length - aliases.length,
    dataFiles: only(files("lore/data"), /\.json$/).length,
    schemas: only(files("lore/schemas"), /\.json$/).length,
    calendar: { dayZero: calendar.day_zero, yearOne: calendar.year_one_starts, present: calendar.present },
    events: signed(events),
    entities: signed(json("lore/data/entities.json").entities),
    relations: json("lore/data/relations.json").relations.length,
    sources: json("lore/data/sources.json").sources.length,
    claims: signed(json("lore/data/claims.json").claims),
    survivalGroups: signed(json("lore/data/entities/survival_groups.json").groups),
    regionalModel: {
      status: model.status,
      cells: model.zones.length,
      populationCheckpoints: signed(json("lore/data/population_model.json").checkpoints),
      settlementClasses: json("lore/data/population_approximation_model.json").settlement_classes.length,
      macroZones: json("lore/data/macro_zones_paris_1000km.json").zones.length,
      countryEnvelopes: json("lore/data/macro_population_envelope.json").countries.length,
      refugeRecords: signed(json("lore/data/refuge_evidence.json").records),
    },
    postPrologueDraftHooks: draftHooks.length,
    carriedHookTitles: draftHooks.filter((title) => priorHooks.includes(title)).length,
    paris: { profiles: profiles.length, hookHeadings: hooks },
    worldbuilding: {
      withQuestHooks: stories.length,
      hookHeadings: stories.reduce((a, b) => a + b.count, 0),
      fairStories: keys.length,
      decisions: actions,
    },
    traitPages: count(
      only(current, /^characters\/(post|pre)_silence_traits\/(?!index\.md|README\.md).+/).map(
        (x) => x.split("/")[1],
      ),
    ),
    explicitLinks: {
      ids: unique(ids),
      pages: unique(pages),
      recorderEpisodesWithDirectLinks: data("recorder").filter((row) => ids.includes("recorder." + row.key))
        .length,
      namedHorizonItemsWithDirectLinks: data("horizon-sites").filter((row) => ids.includes(row[1])).length,
    },
  }
}

// Report the unit difference for design review. This is intentionally a
// measurement, independent of production upgrades and travel playback speed.
function timing() {
  const rules = json("lore/data/survival_rules.json").rules
  const get = (id) => rules.find((r) => r.id === id)?.value
  const balance = read(source + "balance.ts")
  const stat = (name) => Number(balance.match(new RegExp('"?' + name + '"?\\s*:\\s*([0-9.]+)'))?.[1])
  const simulationUnitsPerHour = Number(
    read("crates/add-core/src/exposure.rs").match(/const GAME_HOUR_SECONDS: f64 = ([0-9.]+);/)?.[1],
  )
  const crossing = (simulationUnitsPerHour * stat("hexCrossingGameMinutes")) / 60
  const budget = {
    ordinaryHours: stat("normalHumanExposureGameHours"),
    resilientHours: stat("heroExposureGameHours"),
    simulationUnitsPerHour,
    recoveryUnits: stat("recoveryTimeSeconds1To0"),
    recoveryTravelSteps: (stat("recoveryTimeSeconds1To0") * simulationUnitsPerHour) / crossing,
    loreRecoveryHours: 24 * get("survival.recovery.full-viral-load"),
  }
  check(
    Object.values(budget).every((v) => Number.isFinite(v) && v > 0),
    "Check clock units",
  )
  check(
    budget.ordinaryHours === get("survival.normal-human.outside-bubble") &&
      budget.resilientHours === get("survival.resilient.outside-bubble"),
    "Review exposure windows",
  )
  check(
    budget.recoveryUnits === budget.loreRecoveryHours &&
      budget.recoveryTravelSteps * crossing === budget.loreRecoveryHours * simulationUnitsPerHour,
    "Full recovery at normal power should take ten game days",
  )
  return budget
}

function playData() {
  const finds = data("discovery-sites")
  const places = data("horizon-sites")
  const ids = places.map((row) => row[0])
  const cases = data("horizon-investigations")
  const districts = data("expedition-wet")
  const reels = data("recordings")
  const clips = data("recorder")
  const venueIds = data("venue-register").map((row) => row[0])
  const roomLines = Array.from(read(source + "room-stories.ts").matchAll(/^\s*"?(\d+)"?\s*:\s*\[/gm), (m) =>
    Number(m[1]),
  )
  const voices = Array.from(
    read(source + "field-recorder.ts").matchAll(/^  "?(\w+)"?\s*:\s*\[/gm),
    (m) => m[1],
  )
  check(same(roomLines, venueIds), "Check soundcheck story addresses")
  check(
    same(
      voices,
      clips.map((x) => x.key),
    ),
    "Check recorder story IDs",
  )
  const crew = data("town-crew")
  const grid = fs.readFileSync(path.resolve(root, source + "expedition-grid.bin"))
  const rooms = data("depths-rooms")
  const field = data("depths-field")
  const marks = json(legacy + "object-templates.json").templates.EchoScarSystemConfig
  const scars = Array.from(read(source + "scars.ts").matchAll(/^\s*(echo_scar_[a-z_]+):\s*\{/gm), (m) => m[1])
  const stories = files(source + "story/arcs").flatMap((file) =>
    Array.from(read(file).matchAll(/^\s*id:\s*"(story\.beat\.[^"]+)"/gm), (m) => m[1]),
  )
  check(
    unique(ids) === ids.length && unique(places.map((row) => row[1])) === ids.length,
    "Duplicate site or souvenir",
  )
  check(
    same(
      ids,
      cases.flatMap((c) => c.cells),
    ),
    "Check investigation coverage of named sites",
  )
  check(grid.length === 240 * 160 * 4, "Review atlas dimensions")
  check(
    ids.every((cell) => grid[cell * 4] > 0),
    "Unknown land at named site",
  )
  check(
    districts.every((row) => row[1].length === 46),
    "Check numbered sections",
  )
  check(
    venueIds.every((cell, i) => grid[cell * 4] > 0 && (!i || cell > venueIds[i - 1])),
    "Check sorted venue addresses on land",
  )
  check(unique(reels.map((x) => x.id)) === reels.length, "Duplicate recording")
  check(unique(clips.map((x) => x.key)) === clips.length, "Duplicate recorder rule")
  check(same(Object.keys(rooms).concat("drift"), Object.keys(field.tables)), "Review cave table coverage")
  check(
    same(
      scars,
      marks.catalog_tbd.map((x) => x.scar_id),
    ),
    "Review scar identifiers",
  )
  const home = (rows) => unique(rows.map((row) => row[0] + "," + row[1]))
  return {
    timing: timing(),
    classicBeatIds: unique(stories),
    home: {
      cellsWithFinds: home(finds),
      cellsWithLocalFinds: home(finds.filter((row) => row[2] < 46)),
      finds: finds.length,
      withSourceId: finds.filter((row) => row[4]).length,
      kinds: unique(finds.map((row) => row[3])),
      localFinds: finds.filter((row) => row[2] < 46).length,
      localWithSourceId: finds.filter((row) => row[2] < 46 && row[4]).length,
    },
    world: {
      addresses: grid.length / 4,
      dry: grid.filter((v, i) => i % 4 === 0 && v > 0).length,
      siteIds: ids.length,
      investigations: cases.length,
      districts: districts.length,
      districtSections: districts.reduce((n, row) => n + row[1].length, 0),
      districtSiteSlots: districts.reduce((n, row) => n + row[2].length, 0),
    },
    depths: {
      fixedPlans: Object.keys(rooms).length,
      tables: Object.keys(field.tables).length,
      wildlife: Object.keys(field.creatures).length,
      witnesses: Object.keys(field.patrons).length,
    },
    roster: {
      identities: crew.length,
      families: unique(crew.map((x) => x.family)),
      creeds: unique(crew.map((x) => x.creed)),
      traits: unique(crew.flatMap((x) => x.traits)),
      yardVoices: data("town-voices").length,
    },
    recordings: {
      reels: reels.length,
      fieldRules: clips.length,
      shelteredRules: clips.filter((x) => x.covered).length,
      venueIds: venueIds.length,
    },
    scarIds: scars.length,
  }
}

function report() {
  const design = traceMatrix()
  const scope = {
    addImport: files("legacy/add").length,
    referenceApp: files("legacy/add/apps/web").length,
    unrelatedOfficeImport: files("legacy/skyoffice-original").length,
    otherProjectDocs: articles("docs").filter((file) => "docs/" + file !== audit).length,
    addBriefs: articles("tasks/add").length,
    scenarioJSON: only(files("scenarios/add"), /\.json$/).length,
  }
  const sources = lore()
  const authored = playData()
  return { format: "chapter_lore_audit_v1", scope, sources, authored, design, errors }
}
const result = report()
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(result, null, 2))
} else {
  const { scope, sources, authored, design } = result
  console.log(
    "ADD source inventory. Counts describe authored files and IDs. Playability is assessed manually.",
  )
  for (const [key, value] of Object.entries({ scope, ...sources, ...authored }))
    console.log(key, JSON.stringify(value))
  console.log(
    "Imported designs",
    design.documents.length,
    "numbered sections",
    design.sections,
    "templates",
    design.templates,
    "curves",
    design.models,
  )
  console.log("Review by scope", JSON.stringify(design.findings))
  for (const row of design.rows)
    console.log(
      row.id.padEnd(17),
      row.status.padEnd(12),
      row.evidence.length,
      "implementation links",
      ...(row.sections.length ? ["§", ...row.sections] : []),
    )
  if (design.missingCitations.length) console.log("Missing citations", design.missingCitations.join(", "))
  console.log(errors.length ? errors.join("\n") : "All inventory checks passed")
}
if (errors.length) process.exitCode = 1
