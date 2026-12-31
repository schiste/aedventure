// Standalone browser benchmark. See docs/simulation-scale.md for build steps.
const fs = require("node:fs")
const { chromium, webkit } = require("playwright")
const dir = "tmp/living-world"

// This function is serialized into an isolated Web Worker.
async function measure(encoded) {
  const wasm = Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
  const { instance } = await WebAssembly.instantiate(wasm, {})
  const e = instance.exports
  const rows = []
  const median = samples => [...samples].sort((a, b) => a - b)[samples.length >> 1]

  for (const people of [100_000, 500_000, 1_000_000]) {
    const person = e.person_size()
    const team = e.team_size()
    if (person !== 32 || team !== 16) throw Error("Unexpected memory layout")
    function run(period, scheduled, split = false) {
      e.init(people)
      const start = performance.now()
      if (split) {
        for (const shift of [23, 319, 637, 941]) e.advance(shift, period, +scheduled)
      }
      e.advance(1020, period, +scheduled)
      return performance.now() - start
    }

    function view() {
      return [
        new Uint8Array(e.memory.buffer, e.people(), people * person),
        new Uint8Array(e.memory.buffer, e.teams(), people / 20 * team)
      ]
    }

    function check(reference, events) {
      if (e.contacts() !== events) throw Error("Wrong number of contacts")
      view().forEach((actual, index) => {
        for (let byte = 0; byte < actual.length; byte++) {
          if (actual[byte] !== reference[index][byte]) {
            throw Error("State mismatch in array " + index + " at byte " + byte)
          }
        }
      })
    }

    for (const period of [60, 6]) {
      if (people === 100_000 && period === 60) {
        run(period, false)
        run(period, true)
      }
      const scan = [run(period, false)]
      const reference = view().map(bytes => bytes.slice())
      const events = people / 20 * 1020 / period
      if (e.contacts() !== events) throw Error("Wrong reference contact count")
      const split = run(period, true, true)
      check(reference, events)
      const fast = []
      for (let i = 0; i < 9; i++) {
        if (period === 60 && (i === 2 || i === 6)) scan.push(run(period, false))
        fast.push(run(period, true))
      }
      check(reference, events)
      rows.push({
        people, period, events,
        stateBytes: reference[0].length + reference[1].length,
        wasmMemory: e.memory.buffer.byteLength,
        medianScanMs: median(scan), medianFastMs: median(fast),
        scan, fast, split, byteEqual: true
      })
    }
  }
  return rows
}

async function main() {
  const which = process.argv[2] || "chromium"
  if (!["chromium", "webkit"].includes(which)) throw Error("Expected chromium or webkit")
  const binary = fs.readFileSync(dir + "/experiment.wasm").toString("base64")
  const browser = await ({ chromium, webkit })[which].launch({
    headless: true, executablePath: process.env.WORLD_BENCH_EXECUTABLE || undefined
  })
  try {
    const page = await browser.newPage()
    const results = await page.evaluate(({ source, binary }) => new Promise((resolve, reject) => {
      const body = "onmessage = e => (" + source + ")(e.data)" +
        ".then(rows => postMessage({ rows })).catch(error => postMessage({ error: String(error) }))"
      const url = URL.createObjectURL(new Blob([body], { type: "text/javascript" }))
      const worker = new Worker(url)
      worker.onmessage = ({ data }) => {
        worker.terminate()
        URL.revokeObjectURL(url)
        if (data.error) reject(Error(data.error))
        else resolve(data.rows)
      }
      worker.onerror = event => reject(Error(event.message))
      worker.postMessage(binary)
    }), { source: measure.toString(), binary })
    const record = { which, version: browser.version(), results }
    fs.writeFileSync(dir + "/" + which + ".json", JSON.stringify(record, null, 2))
    console.table(results.map(({ scan, fast, ...summary }) => summary))
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
