import { batch, createSignal, onCleanup } from "solid-js"
import {
  SimulationClient,
  type Belonging,
  type SimulationSnapshot,
  type ChapterAction,
} from "@aedventure/add-runtime-client"

// This pre-release starts at a different threshold. Leave older slots
// untouched instead of resuming outside the new opening.
export const SLOT = "aedventure.chapter1.grotto"
export const FALLBACK = SLOT + ".previous"
const QUICK = SLOT + ".skipRecap"
type Save = { at: number; payload: string }

export function useCampaign() {
  const [started, setStarted] = createSignal(localStorage.getItem(SLOT) !== null)
  const [bagItem, inspectItem] = createSignal<Belonging>()
  const [menu, setMenu] = createSignal<"title" | "pause" | "bag" | undefined>(started() ? undefined : "title")
  const [skipRecap, skip] = createSignal(localStorage.getItem(QUICK) === "true")
  const [reveal, setReveal] = createSignal(false)
  // Bounded metadata only. No command bodies, player saves or worker payloads.
  const [events, setEvents] = createSignal<string[]>([])
  const [fresh, setFresh] = createSignal(!!history.state?.chapterFresh)
  if (fresh()) {
    const { chapterFresh, ...rest } = history.state
    history.replaceState(rest, "")
  }
  const [prepared, setPrepared] = createSignal(false)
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
  const downloadFailed = () => error() === "Unable to load the gameplay module."
  function failed(message: string) {
    active = false
    fail(message)
    if (!snapshot() || downloadFailed()) {
      setStarted(false)
      setMenu("title")
    }
  }
  // Prepare the opening so settings can preview the score. Do not write an
  // autosave for someone who only browsed the title or inspected a manual save.
  function prepare() {
    setPrepared(false)
    const quick = skipRecap()
    actions.push(() => {
      if (quick === skipRecap()) setPrepared(true)
      else {
        // A setting changed before the opening worker had replied.
        client.reset()
        prepare()
      }
    })
    client.chapterAction({ crossing: quick ? "start" : "prologue" })
  }
  function setSkipRecap(value: boolean) {
    localStorage.setItem(QUICK, String(value))
    skip(value)
    if (!started() && active && prepared()) {
      client.reset()
      prepare()
    }
  }
  worker.onerror = (e) => failed(e.message || "Worker failed to load")
  const client = new SimulationClient({
    worker,
    onReady() {
      try {
        const data = localStorage.getItem(SLOT)
        last = Date.now()
        if (data === null) {
          prepare()
        } else {
          const record: Save = JSON.parse(data)
          if (!Number.isFinite(record.at) || !JSON.parse(record.payload).chapter)
            throw new Error("Unrecognized chapter save")
          last = Math.min(record.at, last)
          client.importSave(record.payload)
        }
      } catch (reason) {
        failed(String(reason))
      }
    },
    onSnapshot(s) {
      if (!active) return
      if (!s.chapter) {
        if (started() && !ready) failed("Unrecognized chapter save")
        return
      }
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
        if (started()) save()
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
      if (entry.dir === "event" && entry.request && entry.request !== "tick") {
        const row = [
          entry.seq,
          entry.request,
          "→",
          entry.kind,
          Math.round(entry.latencyMs ?? 0) + " ms",
        ].join(" ")
        setEvents((rows) => [row, ...rows.slice(0, 19)])
      }
      if (entry.dir === "event" && entry.request === "chapterAction") arrival = actions.shift()
      if (entry.dir === "event" && entry.request === "offlineCatchup" && awaitingReport) nextReport = true
    },
    onError: failed,
  })
  function save(finish?: (ok: boolean) => void) {
    if (!active || !ready || !started()) return finish?.(false)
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
    if (!ready || !active || !started()) return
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
    // A profile purchase is a paused management action. No movement,
    // timers, sound actions or encounters can advance behind the sheet.
    const profile=typeof action==="object"&&("recorder" in action||"career" in action||"scar" in action||"kit" in action||("horizon" in action&&("train" in action.horizon||"inquiry" in action.horizon)))
    if (!ready || !active || menu()==="title" || (menu()&&!profile)) return acknowledged?.()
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
    if (
      !ready ||
      !active ||
      !visible ||
      menu() ||
      awaitingReport ||
      report() ||
      snapshot()?.chapter?.crossing?.active
    )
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
  function replace(data: string, newGame = false) {
    const current = localStorage.getItem(SLOT)
    // Never let a damaged autosave displace an existing recovery copy.
    const backup = started() ? FALLBACK : SLOT + ".unreadable"
    const previous = localStorage.getItem(backup)
    if (current !== null) localStorage.setItem(backup, current)
    try {
      if (newGame) history.replaceState({ ...history.state, chapterFresh: true }, "")
      localStorage.setItem(SLOT, data)
    } catch (reason) {
      if (newGame) history.replaceState({ ...history.state, chapterFresh: false }, "")
      if (previous !== null) localStorage.setItem(backup, previous)
      else localStorage.removeItem(backup)
      throw reason
    }
    active = false
    client.dispose()
    location.reload()
  }
  function pause(screen: "pause" | "bag", item?: Belonging) {
    if (!ready || !started() || menu() || awaitingReport || report()) return
    inspectItem(item)
    setMenu(screen)
    save()
  }
  function resume() {
    if (!started()) return
    last = Date.now()
    setMenu(undefined)
  }
  function begin() {
    if (!prepared() || started() || !active) return
    batch(() => {
      setFresh(true)
      setStarted(true)
      resume()
    })
    save()
  }
  return {
    snapshot,
    saved,
    choose,
    checkpoint,
    replace,
    report,
    returnTime,
    dismiss,
    error,
    downloadFailed,
    started,
    fresh,
    prepared,
    events,
    menu,
    openMenu: () => pause("pause"),
    openBag: (item?: Belonging) => pause("bag", item),
    bagItem,
    resume,
    begin,
    main: () => setMenu("title"),
    reveal,
    setReveal,
    skipRecap,
    setSkipRecap,
  }
}
