import { createSignal, onCleanup } from "solid-js"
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
  let nextReport = false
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
          client.chapterAction("begin")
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
      if (!ready) {
        ready = true
        const elapsed = (Date.now() - last) / 1000
        last = Date.now()
        if (elapsed > 1) {
          catchUp(elapsed)
          return
        }
        save()
      }
      update(s)
      if (nextReport) {
        nextReport = false
        showReport(true)
      }
    },
    onSave(payload) {
      if (!active) return
      try {
        localStorage.setItem(SLOT, JSON.stringify({ at: Date.now(), payload }))
        markSaved(true)
      } catch (reason) {
        fail(String(reason))
      }
    },
    onTrace(entry) {
      if (entry.dir === "event" && entry.request === "offlineCatchup" && returnTime() > 15) nextReport = true
    },
    onError(message) {
      active = false
      fail(message)
    },
  })
  function save() {
    if (!active || !ready) return
    lastSave = Date.now()
    client.exportSave()
  }
  function catchUp(elapsed: number) {
    setReturnTime(elapsed)
    client.runOfflineCatchup(elapsed)
    save()
  }
  function visibility() {
    if (visible === !document.hidden) return
    visible = !document.hidden
    if (!ready || !active) return
    if (visible) {
      const elapsed = (Date.now() - last) / 1000
      last = Date.now()
      if (elapsed > 0) catchUp(elapsed)
    } else {
      last = Date.now()
      save()
    }
  }
  function choose(action: ChapterAction) {
    if (!ready || !active) return
    client.chapterAction(action)
    save()
  }
  client.init()
  document.addEventListener("visibilitychange", visibility)
  const timer = window.setInterval(() => {
    if (!ready || !active || !visible) return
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
  return { snapshot, saved, choose, replace, report, returnTime, dismiss: () => showReport(false), error }
}
