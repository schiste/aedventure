// Split the optimized Rust runtime at the title -> play boundary. WABT runs
// during the build only. Standalone tools still use wasm-pack's original JS
// and WASM. Both browser modules see the same heap, stack and object tables.
import { execFileSync } from "node:child_process"
import assert from "node:assert/strict"
import { readFileSync, writeFileSync, rmSync } from "node:fs"
import { gzipSync } from "node:zlib"
import createToolkit from "wabt"

const out = new URL("../apps/add-rpg/src/generated/wasm/add-web-bindings/", import.meta.url)
const read = (file) => readFileSync(new URL(file, out))
const write = (file, data) => writeFileSync(new URL(file, out), data)
const toolkit = await createToolkit()

// WABT prints one top-level field at indentation 2, unique symbolic names
// for every reference, and flat instructions. Refuse unfamiliar layouts.
function fields(bytes) {
  const wasm = toolkit.readWasm(bytes, { readDebugNames: true })
  try {
    wasm.generateNames()
    wasm.applyNames()
    const source = wasm.toText({ foldExprs: false, inlineExport: false }).trim()
    assert(source.startsWith("(module\n  ") && source.endsWith(")"))
    const items = source.slice(7, -1).trim().split(/\n  (?=\()/)
    for (const field of items) {
      assert.match(field, /^\((type|import|func|memory|global|table|data|elem|export) /)
      assert.doesNotMatch(field, /\n +(?:memory\.init|data\.drop|elem\.drop|table\.init) /)
    }
    return items
  } finally {
    wasm.destroy()
  }
}

function assemble(name, fields) {
  // WABT's JS parser stalls on large optimized functions in the profile.
  // Use the same native Binaryen as wasm-pack. Do not optimize the profile
  // or rewrite across split boundaries. Validate each result in the host.
  const wat = name + ".temporary.wat"
  const wasm = name + ".temporary.wasm"
  try {
    write(wat, "(module\n" + fields.join("\n") + ")")
    // After splitting, Binaryen can discard and simplify code specific to
    // each half. The instrumented version must retain every probe.
    const options = name === "profile" ? ["--quiet"] : ["-Oz"]
    execFileSync(process.env.WASM_OPT || "wasm-opt", [wat, "--all-features", ...options, "-o", wasm], {
      cwd: out, stdio: "inherit",
    })
    const binary = read(wasm)
    assert(WebAssembly.validate(binary), "Invalid module " + name)
    return binary
  } finally {
    for (const file of [wat, wasm]) rmSync(new URL(file, out), { force: true })
  }
}

// A fixed local probe records which functions actually run while opening
// either edition. No profile data is collected from players. Retain the
// tick and save paths to balance the sizes of the two modules.
function mark(fn, id) {
  const flag = "\n    i32.const 1\n    global.set $seen" + id
  if (!fn.includes("\n")) return fn.slice(0, -1) + flag + ")"
  return fn.replace(/^[^\n]+(?:\n    \(local .*)?/, (head) => head + flag)
}

function open(WebRuntime, crossing) {
  const game = new WebRuntime()
  game.snapshot()
  game.catalog()
  game.campaignAction({ crossing })
  game.snapshot()
  return game
}

async function profile(items, functions) {
  const { initSync, WebRuntime } = await import(new URL("runtime.js", out))
  let id = 0
  const instrumented = assemble("profile", [
    ...items.map((f) => f.startsWith("(func ") ? mark(f, id++) : f),
    ...functions.map((_, i) => '(global $seen' + i + ' (export "seen' + i + '") (mut i32) (i32.const 0))'),
  ])
  const flags = initSync({ module: instrumented })
  for (const mode of ["prologue", "start"]) {
    const game = open(WebRuntime, mode)
    game.tick(1)
    game.snapshot()
    game.exportSave()
    game.free()
  }
  return new Set(functions.filter((_, i) => flags["seen" + i].value))
}

const name = (f) => f.split(" ", 2)[1]
const signature = (f) => f.match(/\(type \$[\w.]+\)/)[0]
function usedBy(source, candidates) {
  const names = new Set(source.join("\n").match(/\$[^\s()]+/g))
  return candidates.filter((fn) => names.has(name(fn)))
}

// Title code can reach gameplay callbacks indirectly through Rust vtables.
// Put a typed forwarder in every such slot. Instantiating play fills those
// slots atomically, without JS calls when switching between modules.
function forwarder(fn, index) {
  const head = fn.split("\n", 1)[0]
  const params = [...head.matchAll(/\(param (\$\w+)/g)].map(([, p]) => "local.get " + p)
  const types = [...head.matchAll(/\((?:param|result) [^)]+\)/g)].map(([t]) => t)
  return ["(func", name(fn), signature(fn), ...types, ...params,
    "i32.const", index, "call_indirect $later", signature(fn) + ")"].join(" ")
}

function expose(item) {
  return '(export "slot' + name(item) + '" ' + item.split(" ", 2).join(" ") + "))"
}

function link(item, declaration) {
  return '(import "opening" "slot' + name(item) + '" ' + declaration + ")"
}

async function split() {
  const items = fields(read("runtime_bg.wasm"))
  const decl = (type) => items.filter((f) => f.startsWith("(" + type + " "))
  const functions = decl("func")
  const required = await profile(items, functions)
  // Reserve room for the larger late campaign. Keep a bounded set of
  // shared callbacks in the opening module instead of shipping trampolines
  // there and the implementation in play. Largest first for fewer imports.
  // This is a placement heuristic only. Both binary budgets are enforced
  // independently on the emitted modules by the real download check.
  const possible = usedBy([...required, ...decl("elem")], functions.filter(f => !required.has(f)))
    .filter(f=>f.length>=4000).sort((a,b)=>b.length-a.length)
  const {size} = JSON.parse(readFileSync(new URL("../performance/add-budgets.json",import.meta.url),"utf8"))
  const fits = bytes=>bytes.length<=size.wasmBytes.max && gzipSync(bytes,{level:9}).length<=size.wasmGzipBytes.max
  // Profile order changes when new content is compiled. Search over whole
  // functions and check actual encoded bytes, preserving both phase ceilings.
  // The last measured campaign and the previous build both fit with
  // five shared callbacks. Start there, then search as usual if it moves.
  let lo=0, hi=possible.length, count=Math.min(5, hi)
  function place(n){
    const used=new Set([...required,...possible.slice(0,n)])
    const early = [...used]
    const late = functions.filter((f) => !used.has(f))
    const imports = [...decl("type"), ...decl("import")]
    const callbacks = usedBy([...early, ...decl("export"), ...decl("elem")], late)
    const helpers = usedBy(late, early)
    // Initialize data and elements exactly once. Repeating the original data
    // section in the second module would overwrite live state while linking.
    const shared = [...decl("table"), ...decl("memory"), ...decl("global"),
      "(table $later " + callbacks.length + " funcref)"]
    const base = assemble("opening", [
      ...imports, ...early, ...callbacks.map(forwarder), ...shared,
      ...decl("export"), ...decl("elem"), ...decl("data"), ...[...shared, ...helpers].map(expose),
    ])
    const play = assemble("play", [
      ...imports,
      ...shared.map((f) => link(f, f.replace(/ \(i32.const -?\d+\)\)$/, ")"))),
      ...helpers.map((f) => link(f, "(func " + name(f) + " " + signature(f) + ")")),
      ...late,
      "(elem (table $later) (i32.const 0) func " + callbacks.map(name).join(" ") + ")",
    ])
    return {base,play}
  }
  let {base,play}=place(count)
  while(!fits(base)||!fits(play)){
    console.log("[wasm] adjusting placement", count,base.length,play.length)
    if(!fits(base))hi=count-1
    else lo=count+1
    assert(lo<=hi,"No placement fits. Reduce runtime size or introduce another pack.")
    count=Math.floor((lo+hi)/2)
    ;({base,play}=place(count))
  }
  write("opening.wasm", base)
  write("play.wasm", play)
  for (const [phase, bytes] of Object.entries({ opening: base, play })) {
    console.log("[wasm] %s: %d bytes (%d gzip)", phase, bytes.length, gzipSync(bytes, { level: 9 }).length)
  }
}

function browserBindings() {
  const glue = read("runtime.js").toString()
  assert.match(glue, /function __wbg_get_imports\(\)/)
  assert.match(glue, /function __wbg_load\(module, imports\)/)
  assert.equal(glue.split("runtime_bg.wasm").length, 2)
  write("browser.js", glue.replace("runtime_bg.wasm", "opening.wasm") + `
let playing
export function loadPlay(input) {
  if (!playing) {
    const imports = { ...__wbg_get_imports(), opening: wasm }
    const source = input || fetch(new URL("play.wasm", import.meta.url))
    playing = Promise.resolve(source).then(module => __wbg_load(module, imports)).catch(error => {
      playing = undefined
      throw error
    })
  }
  return playing
}
`)
  write("browser.d.ts", 'export { default, WebRuntime } from "./runtime"\nexport function loadPlay(): Promise<unknown>\n')
}

async function verify() {
  const reference = await import(new URL("runtime.js?whole", out))
  reference.initSync({ module: read("runtime_bg.wasm") })
  const build = await import(new URL("browser.js", out))
  build.initSync({ module: read("opening.wasm") })
  const pairs = ["start", "prologue"].map((id) => {
    const a = open(reference.WebRuntime, id)
    const b = open(build.WebRuntime, id)
    assert.deepEqual(b.snapshot(), a.snapshot())
    return [a, b]
  })
  await build.loadPlay(read("play.wasm"))
  for (const [a, b] of pairs) {
    for (const game of [a, b]) {
      game.campaignAction({ crossing: "leave" })
      let from = 0
      for (const to of [1, 8, 3, 9, 10, 6]) {
        game.campaignAction({ crossing: { go: { from, to } } })
        from = to
      }
      game.importSave(game.exportSave())
      game.tick(1)
    }
    assert.equal(b.snapshot().campaign.crossing.active, false)
    assert.deepEqual(b.snapshot(), a.snapshot())
    assert.equal(b.exportSave(), a.exportSave())
  }
}

await split()
browserBindings()
await verify()
