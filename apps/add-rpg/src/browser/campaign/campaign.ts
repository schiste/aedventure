import { readCheckpoint, stageAbsence, type Checkpoint } from "./checkpoint"
import { openShared, type RemoteCommand, type Bulletin, type Order } from "./shared"
import { batch, createSignal, onCleanup } from "solid-js"
import {
  SimulationClient,
  type Belonging,
  type SimulationSnapshot,
  type CampaignAction,
} from "@aedventure/add-runtime-client"

import { SLOT, FALLBACK, readGameKey } from "./storage"
export { SLOT, FALLBACK }
const QUICK = SLOT + ".skipRecap"

export function useCampaign() {
  const remote = openShared()
  let expected = remote ? null : readGameKey(SLOT)
  let restoring: Checkpoint | undefined
  let highWater = 0
  const [started, setStarted] = createSignal(!!remote || expected !== null)
  const [bulletin, showBulletin] = createSignal<Bulletin>()
  const [guildStatus, status] = createSignal("")
  let pendingRemote = false
  let remoteAck: (() => void) | undefined
  let requests = Promise.resolve()
  let remoteCount = 0
  const [bagItem, inspectItem] = createSignal<Belonging>()
  const [menu, setMenu] = createSignal<"title" | "pause" | "bag" | undefined>(started() ? undefined : "title")
  const [skipRecap, skip] = createSignal(readGameKey(QUICK) === "true")
  const [reveal, setReveal] = createSignal(false)
  // Bounded metadata only. No command bodies, player saves or worker payloads.
  const [events, setEvents] = createSignal<string[]>([])
  const [fresh, setFresh] = createSignal(!!history.state?.gameFresh)
  if (fresh()) {
    const { gameFresh, ...rest } = history.state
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
  const exports: { finish?: (ok: boolean) => void; at: number; receipt?: number }[] = []
  // Match a walk to its own worker snapshot. Previous ticks and unrelated
  // exports may still be in the queue when the move is submitted.
  const actions: ((() => void) | undefined)[] = []
  let arrival: (() => void) | undefined
  let nextReport = false
  let awaitingReport = false
  let dismissing = false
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
    if (remote || !snapshot() || downloadFailed()) {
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
    client.campaignAction({ crossing: quick ? "start" : "prologue" })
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
      if (remote) {
        queueRemote("resume")
        return
      }
      try {
        const data = expected
        last = Date.now()
        if (data === null) {
          prepare()
        } else {
          restoring = readCheckpoint(data)
          highWater = restoring.at
          last = Math.min(restoring.at, last)
          client.importSave(restoring.payload)
        }
      } catch (reason) {
        failed(String(reason))
      }
    },
    onSnapshot(s) {
      if (!active) return
      if (!s.campaign) {
        if (started() && !ready) failed("Unrecognized campaign save")
        return
      }
      // No wall time is spent on the turn-based journey, including time
      // between the last movement and entry into the Studio.
      if (snapshot()?.campaign?.crossing?.active) last = Date.now()
      if (!ready) {
        ready = true
        last = Date.now()
        if (restoring?.receipt && !s.campaign.crossing?.active) {
          setReturnTime(restoring.receipt)
          showReport(true)
        } else if (restoring && !s.campaign.crossing?.active) {
          if (restoring.acknowledged && restoring.acknowledged === s.campaign.absence?.id && s.campaign.absence.open)
            acknowledgeReceipt(restoring.acknowledged)
          const pending = stageAbsence(restoring, last)
          const march = s.campaign.region.policy === "march"
          if (pending.elapsed > 1 || (pending.elapsed > 0 && march)) {
            try {
              if (readGameKey(SLOT) !== expected)
                throw new Error("Campaign changed in another window")
              localStorage.setItem(SLOT, pending.staged)
              expected = pending.staged
              highWater = pending.until
            } catch (reason) {
              failed(String(reason))
              return
            }
            restoring = undefined
            catchUp(pending.elapsed, march)
            return
          }
        }
        restoring = undefined
        if (started() && !report()) save()
      }
      // Save paid mastery and homecoming at the phase boundary as well
      // as on the ordinary periodic autosave.
      const priorPhase = snapshot()?.tuning?.plan.phase
      if (priorPhase && priorPhase !== s.tuning?.plan.phase) save()
      const acknowledge = remote ? remoteAck : arrival
      if (remote) {
        remoteAck = undefined
        pendingRemote = false
        remoteCount--
        markSaved(true)
      }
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
      const item = exports.shift()
      if (!item || remote) return
      const { finish, at } = item
      try {
        if (readGameKey(SLOT) !== expected) {
          finish?.(false)
          failed("Another window saved this campaign. Reload before continuing.")
          return
        }
        const raw = JSON.stringify({ at, payload, receipt: item.receipt })
        localStorage.setItem(SLOT, raw)
        expected = raw
        markSaved(true)
        if (item.receipt && awaitingReport) {
          awaitingReport = false
          showReport(true)
        }
        finish?.(true)
      } catch (reason) {
        markSaved(false)
        finish?.(false)
        if (item.receipt) failed(String(reason))
        else fail(String(reason))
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
      if (entry.dir === "event" && entry.request === "campaignAction") arrival = actions.shift()
    },
    onError: failed,
  })
  // Remote saves are read only. Acknowledgements follow their own import,
  // even when a move arrives immediately after a scheduled tick.
  function queueRemote(command: RemoteCommand, ack?: () => void) {
    if (!remote || !active) return
    remoteCount++
    requests = requests
      .then(async () => {
        if (!active) return
        const result = await remote(command)
        if (!active) return
        showBulletin(result.bulletin)
        if (typeof command === "object" && "guild" in command) status(result.accepted ? "done" : "blocked")
        if (result.absence > 0) {
          awaitingReport = true
          nextReport = true
          setReturnTime(result.absence)
        }
        await new Promise<void>((resolve) => {
          pendingRemote = true
          remoteAck = () => {
            resolve()
            ack?.()
          }
          client.importSave(result.save)
        })
      })
      .catch((reason) => failed(String(reason)))
  }
  function save(finish?: (ok: boolean) => void) {
    if (remote) {
      finish?.(remoteCount === 0)
      return
    }
    if (!active || !ready || !started()) return finish?.(false)
    lastSave = Date.now()
    highWater = Math.max(lastSave, highWater)
    exports.push({ finish, at: highWater, receipt: report() || awaitingReport ? returnTime() : undefined })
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
      restoringMarch || elapsed > 15 || report() || snapshot()?.campaign?.region.policy === "march"
    setReturnTime(elapsed)
    if (remote) {
      awaitingReport = false
      queueRemote("resume")
      return
    }
    client.runOfflineCatchup(elapsed)
    save()
  }
  function visibility() {
    if (visible === !document.hidden) return
    visible = !document.hidden
    if (!ready || !active || !started()) return
    if (report() || awaitingReport) {
      last = Date.now()
      return
    }
    if (snapshot()?.campaign?.crossing?.active) {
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
  function choose(action: CampaignAction, acknowledged?: () => void) {
    // A profile purchase is a paused management action. No movement,
    // timers, sound actions or encounters can advance behind the sheet.
    const profile =
      typeof action === "object" &&
      ("recorder" in action ||
        "career" in action ||
        "scar" in action ||
        "kit" in action ||
        ("horizon" in action &&
          ("train" in action.horizon || "inquiry" in action.horizon || "frontier" in action.horizon)))
    const hold = typeof action === "object" && "region" in action &&
      typeof action.region === "object" && "policy" in action.region && action.region.policy === "hold"
    if (awaitingReport || dismissing || (report() && !hold)) return acknowledged?.()
    if (!ready || !active || menu() === "title" || (menu() && !profile)) return acknowledged?.()
    if (remote) {
      queueRemote(menu() ? { manage: action } : { play: action }, acknowledged)
      return
    }
    actions.push(acknowledged)
    client.campaignAction(action)
    save()
  }
  function acknowledgeReceipt(id: number) {
    actions.push(undefined)
    client.campaignAction({ acknowledge: id })
  }
  function dismiss() {
    if (!active || !report() || dismissing) return
    dismissing = true
    function resumePlay() {
      last = Date.now()
      dismissing = false
      showReport(false)
    }
    if (remote) return queueRemote("dismiss", resumePlay)
    // Hold has to land before its warning can disappear. A crash while
    // pending must leave a paid report with the actual policy in force.
    if (exports.length) {
      save((ok) => {
        dismissing = false
        if (ok) dismiss()
      })
      return
    }
    try {
      if (!expected || readGameKey(SLOT) !== expected)
        throw new Error("Another window saved this campaign. Reload before continuing.")
      const paid = readCheckpoint(expected)
      if (!paid.receipt) throw new Error("Missing paid return receipt")
      const interval = snapshot()?.campaign?.absence
      const acknowledged = interval?.open ? interval.id : undefined
      // Commit the acknowledgement synchronously. An immediate reload
      // replays it against the paid worker snapshot before the next order.
      highWater = Math.max(highWater, Date.now())
      const raw = JSON.stringify({ at: highWater, payload: paid.payload, acknowledged })
      localStorage.setItem(SLOT, raw)
      expected = raw
      if (acknowledged) acknowledgeReceipt(acknowledged)
      resumePlay()
      save()
    } catch (reason) {
      dismissing = false
      failed(String(reason))
    }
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
      snapshot()?.campaign?.crossing?.active
    )
      return
    const now = Date.now()
    const elapsed = (now - last) / 1000
    last = now
    if (remote) {
      if (!pendingRemote && !remoteCount && now - lastSave >= 1000) {
        lastSave = now
        queueRemote(elapsed > 5 ? "resume" : "tick")
      }
      return
    }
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
    if (remote) throw new Error("Shared campaigns cannot load local saves")
    const current = readGameKey(SLOT)
    if (current !== expected) throw new Error("Another window changed this campaign")
    // Never let a damaged autosave displace an existing recovery copy.
    const backup = started() ? FALLBACK : SLOT + ".unreadable"
    const previous = readGameKey(backup)
    if (current !== null) localStorage.setItem(backup, current)
    try {
      if (newGame) history.replaceState({ ...history.state, gameFresh: true }, "")
      localStorage.setItem(SLOT, data)
    } catch (reason) {
      if (newGame) history.replaceState({ ...history.state, gameFresh: false }, "")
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
    if (remote) queueRemote("hold")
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
    shared: !!remote,
    bulletin,
    guildStatus,
    refreshGuild: () => queueRemote("hold"),
    dispatch: (order: Order) => queueRemote({ guild: order }),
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
