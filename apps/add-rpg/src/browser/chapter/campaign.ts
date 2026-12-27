import { batch, createSignal, onCleanup } from "solid-js"
import { SimulationClient, type SimulationSnapshot, type ChapterAction } from "@aedventure/add-runtime-client"

export const SLOT = "aedventure.chapter1.v1"
type Save = { at: number; payload: string }

export function useCampaign() {
  const [snapshot, update] = createSignal<SimulationSnapshot>()
  const [error, fail] = createSignal("")
  const [saved, markSaved] = createSignal(false)
  const [report, showReport] = createSignal(false)
  const [returnTime, setReturnTime] = createSignal(0)
  let last = Date.now()
  let lastSave = 0
  // The worker serializes its commands. Keep a slot for each outstanding
  // export so an older autosave cannot acknowledge a recovery checkpoint.
  const exports: (((ok: boolean) => void) | undefined)[] = []
  // Match a walk to its own worker snapshot. Previous ticks and unrelated
  // exports may still be in the queue when the move is submitted.
  const actions: ((() => void) | undefined)[] = []
  let arrival: (() => void) | undefined
  let nextReport = false
  let awaitingReport = false
  let ready = false
  let visible = !document.hidden
  let active = true
  const worker = new Worker(new URL("../../workers/add-runtime.worker.ts", import.meta.url), {
    type: "module",
  })
  worker.onerror = (e) => fail(e.message || "Worker failed to load")
  const client = new SimulationClient({
    worker,
    onReady() {
      try {
        const data = localStorage.getItem(SLOT)
        last = Date.now()
        if (!data) {
          actions.push(undefined)
          client.chapterAction({ crossing: "start" })
        } else {
          const record: Save = JSON.parse(data)
          if (!Number.isFinite(record.at) || !JSON.parse(record.payload).chapter)
            throw new Error("Unrecognized chapter save")
          last = Math.min(record.at, last)
          client.importSave(record.payload)
        }
      } catch (reason) {
        fail(String(reason))
      }
    },
    onSnapshot(s) {
      if (!active || !s.chapter) return
      // No wall time is spent on the turn-based journey, including time
      // between the last movement and entry into the Studio.
      if (snapshot()?.chapter?.crossing?.active) last = Date.now()
      if (!ready) {
        ready = true
        const elapsed = (Date.now() - last) / 1000
        last = Date.now()
        if (
          !s.chapter.crossing?.active &&
          (elapsed > 1 || (elapsed > 0 && s.chapter.region.policy === "march"))
        ) {
          catchUp(elapsed, s.chapter.region.policy === "march")
          return
        }
        save()
      }
      const acknowledge = arrival
      arrival = undefined
      batch(() => {
        update(s)
        acknowledge?.()
      })
      if (nextReport) {
        nextReport = false
        awaitingReport = false
        showReport(true)
      }
    },
    onSave(payload) {
      if (!active) return
      const finish = exports.shift()
      try {
        localStorage.setItem(SLOT, JSON.stringify({ at: Date.now(), payload }))
        markSaved(true)
        finish?.(true)
      } catch (reason) {
        markSaved(false)
        finish?.(false)
        fail(String(reason))
      }
    },
    onTrace(entry) {
      if (entry.dir === "event" && entry.request === "chapterAction") arrival = actions.shift()
      if (entry.dir === "event" && entry.request === "offlineCatchup" && awaitingReport) nextReport = true
    },
    onError(message) {
      active = false
      fail(message)
    },
  })
  function save(finish?: (ok: boolean) => void) {
    if (!active || !ready) return finish?.(false)
    exports.push(finish)
    lastSave = Date.now()
    client.exportSave()
  }
  function checkpoint() {
    return new Promise<boolean>((resolve) => {
      const timeout = setTimeout(() => resolve(false), 5000)
      save((ok) => {
        clearTimeout(timeout)
        resolve(ok)
      })
    })
  }
  function catchUp(elapsed: number, restoringMarch = false) {
    // A turn may be a fraction of a second from a breach. Reserve the
    // decision window before the worker replies, including a short absence
    // with an active March. The offline simulation still owns the result.
    awaitingReport =
      restoringMarch || elapsed > 15 || report() || snapshot()?.chapter?.region.policy === "march"
    setReturnTime(elapsed)
    client.runOfflineCatchup(elapsed)
    save()
  }
  function visibility() {
    if (visible === !document.hidden) return
    visible = !document.hidden
    if (!ready || !active) return
    if (snapshot()?.chapter?.crossing?.active) {
      last = Date.now()
      if (!visible) save()
      return
    }
    if (visible) {
      const elapsed = (Date.now() - last) / 1000
      last = Date.now()
      if (elapsed > 0) catchUp(elapsed)
    } else {
      last = Date.now()
      save()
    }
  }
  function choose(action: ChapterAction, acknowledged?: () => void) {
    if (!ready || !active) return acknowledged?.()
    actions.push(acknowledged)
    client.chapterAction(action)
    save()
  }
  function dismiss() {
    // Don't convert time spent reading the report into an immediate tick.
    last = Date.now()
    showReport(false)
    save()
  }
  client.init()
  document.addEventListener("visibilitychange", visibility)
  const timer = window.setInterval(() => {
    if (!ready || !active || !visible || awaitingReport || report() || snapshot()?.chapter?.crossing?.active)
      return
    const now = Date.now()
    const elapsed = (now - last) / 1000
    last = now
    if (elapsed > 5) catchUp(elapsed)
    else if (elapsed > 0) client.tick(elapsed)
    if (now - lastSave >= 4000) save()
  }, 400)
  onCleanup(() => {
    clearInterval(timer)
    document.removeEventListener("visibilitychange", visibility)
    client.dispose()
  })
  function replace(data: string) {
    localStorage.setItem(SLOT, data)
    active = false
    client.dispose()
    location.reload()
  }
  return { snapshot, saved, choose, checkpoint, replace, report, returnTime, dismiss, error }
}
