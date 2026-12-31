#!/usr/bin/env node
// Run against ONE stable build. Issue each action through the campaign runtime
// or through a real browser. Preserve individual exit statuses on failure.
// Optional flags: --full, --chromium or --webkit, --only id,id.
// CAMPAIGN_BUILD is the Vite output, CAMPAIGN_SHOTS is an optional evidence root.
const { spawnSync } = require("node:child_process")
const { mkdirSync, existsSync } = require("node:fs")
const { resolve, join } = require("node:path")
const { parseArgs } = require("node:util")
const { values: flags } = parseArgs({
  options: {
    full: { type: "boolean" },
    webkit: { type: "boolean" },
    chromium: { type: "boolean" },
    only: { type: "string" },
  },
})
const webkit = !!flags.webkit
const browser = webkit || flags.chromium
if (webkit && flags.chromium) throw new Error("Choose one browser with --webkit or --chromium")
const root = resolve(__dirname, "..")
const base = resolve(process.env.CAMPAIGN_BUILD || join(root, "apps/add-rpg/dist-app"))
const mode = webkit ? "webkit" : browser ? "chromium" : "simulation"
const selected = new Set(flags.only?.split(",") || [])
const checks = []
function task(label, file, env = {}, options = []) {
  checks.push({ label, file, env, options })
}
if (!browser) {
  task("audit", "campaign-lore-audit.cjs")
  task("local", "expedition-home.cjs")
  task("paths", "expedition-paths.cjs")
  task("pack", "campaign-survey-pack.mjs")
  for (const name of [
    "depths-field",
    "depths-outposts",
    "depths-duties",
    "depths-aiguille",
    "depths-wilderness",
    "scars",
    "horizon-investigations",
    "fair",
    "remnants",
  ]) {
    task(name, "campaign-" + name + ".cjs")
  }
  task("soundcheck", "campaign-soundcheck.cjs", flags.full ? { CAMPAIGN_ALL_ROOMS: "1" } : {})
} else {
  const smoke = (key, env = {}, options = [], name = key) =>
    task(key, "campaign-" + name + "-smoke.cjs", env, options)
  for (const name of ["menu", "revisions", "bag", "input", "pace", "mouse", "prologue", "escape", "recovery"])
    smoke(name)
  smoke("studio", { CAMPAIGN_TENANT: "1", CAMPAIGN_WORKSHOP: "1", CAMPAIGN_HERO: "1" })
  smoke("expedition", { CAMPAIGN_GUARDS: "1", CAMPAIGN_PIN: "1" })
  smoke("orders", { CAMPAIGN_QUEUE: "1", CAMPAIGN_TAPE: "1", CAMPAIGN_LOST: "1" }, [], "expedition")
  for (const name of ["depths-aiguille", "fair", "soundcheck", "region"]) smoke(name)
  smoke("town", {}, flags.full ? ["--full-party", "--another-council"] : [])
  task("payload", "campaign-payload.cjs")
  if (flags.full) {
    for (const name of [
      "arrival",
      "crossing",
      "layout",
      "discovery",
      "living",
      "roam",
      "interface",
      "landscape",
      "zoom",
      "design",
      "terrain",
      "depths",
    ])
      smoke(name)
    if (!webkit) task("cycle", "campaign-smoke.cjs")
  }
}
for (const label of selected)
  if (!checks.some((t) => t.label === label)) throw new Error("Unknown check in " + mode + ": " + label)
if (!existsSync(join(base, "index.html"))) throw new Error("Missing browser build: " + base)
const results = []
for (const { label, file, env, options } of checks) {
  if (selected.size && !selected.has(label)) continue
  const folder = process.env.CAMPAIGN_SHOTS && resolve(process.env.CAMPAIGN_SHOTS, mode, label)
  if (folder) mkdirSync(folder, { recursive: true })
  const config = { ...process.env, CAMPAIGN_BUILD: base, CAMPAIGN_SHOTS: folder }
  for (const name of ["HERO", "WORKSHOP", "TENANT", "QUEUE", "TAPE", "LOST", "GUARDS", "PIN", "ALL_ROOMS"])
    delete config["CAMPAIGN_" + name]
  const start = Date.now()
  console.log("Checking", mode, label)
  const child = spawnSync(
    process.execPath,
    [join(__dirname, file), ...options, ...(webkit ? ["--webkit"] : [])],
    {
      env: { ...config, ...env },
      cwd: root,
      stdio: "inherit",
    },
  )
  const result = {
    mode,
    label,
    seconds: Math.round((Date.now() - start) / 1000),
    ok: child.status === 0,
    status: child.status,
    signal: child.signal,
  }
  console.log("Result", JSON.stringify(result))
  results.push(result)
  if (child.error) console.error(child.error)
  if (child.signal === "SIGINT" || child.signal === "SIGTERM") break
}
const failures = results.filter((y) => !y.ok)
console.log("Passed", results.length - failures.length, "of", results.length, mode, "checks")
if (failures.length) {
  console.error("Investigate", failures.map((y) => y.label).join(", "))
  process.exitCode = 1
}
