import {
  createSignal,
  createEffect,
  createMemo,
  on,
  createUniqueId,
  ErrorBoundary,
  lazy,
  Suspense,
  Index,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js"
import { useJourney, travelMs } from "./travel"
import type { FootTrip } from "./map"
import { WORLD_RADIUS } from "./world-hex"
import { render } from "solid-js/web"
import {
  CHAPTER_ACTIONS,
  REGION_PLACES,
  CHAPTER_SCENES,
  chapterHints,
  chapterNotes,
  crossingArrival,
  type ChapterKey,
  type ChapterAction,
  type ChapterOffer,
} from "@aedventure/add-runtime-client"
import { useCampaign } from "./campaign"
import { Icon, type Glyph } from "./glyph"
import { FirstSession } from "./first-session"
import { GameMenu } from "./menu"
import { Prologue } from "./prologue"
import { CrossingMap } from "./crossing"
import { FieldMap } from "./map"
import { score } from "./sound"
import { ART } from "./art"
import "./style.css"
import "./expanse.css"
import "./world.css"

// Following the Hero doesn't need to parse the supply plan, the village
// workshop, a tactical board or the reel reader. Load each on first visit.
const ReelsPanel = lazy(async () => ({
  default: (await import("./reels")).ReelsPanel,
}))
const TownPanel = lazy(async () => ({
  default: (await import("./town")).TownPanel,
}))
const DepthsPanel = lazy(async () => ({
  default: (await import("./depths")).DepthsPanel,
}))
const RegionPanel = lazy(async () => ({
  default: (await import("./region")).RegionPanel,
}))

const destinations = ["town", "depths", "region", "reels"] as const
type Destination = (typeof destinations)[number]

type Activity = Destination | "work" | "orders" | "stocks" | "survey"
const groups = {
  encounter: [
    "restore",
    "recruit",
    "travel",
    "cross",
    "descend",
    "listen",
    "salvage",
    "strike",
    "echo",
    "manual",
    "auto",
    "share",
    "keep",
    "loft",
    "stay",
    "charter",
    "seize",
    "repeat",
    "tune",
    "return",
  ],
  studio: ["choir", "overtone", "flywheel", "storage", "polish"],
}
const signed = (n: number) => (n > 0 ? "+" : "") + n
const duration = (s: number) =>
  s >= 3600
    ? Math.floor(s / 3600) + "h" + (s % 3600 >= 60 ? " " + Math.floor((s % 3600) / 60) + "m" : "")
    : s >= 60
      ? Math.floor(s / 60) + "m " + Math.floor(s % 60) + "s"
      : Math.floor(s) + "s"

function Prompt(props: { close: () => void; explicit?: boolean; children: JSX.Element }) {
  let dialog!: HTMLDialogElement
  const title = createUniqueId()
  onMount(() => {
    dialog.querySelector("h2")!.id = title
    dialog.showModal()
  })
  onCleanup(() => dialog.close())
  return (
    <dialog
      class="report"
      aria-labelledby={title}
      ref={dialog}
      onCancel={(event) => (props.explicit ? event.preventDefault() : props.close())}
    >
      {props.children}
    </dialog>
  )
}

function Chapter() {
  const campaign = useCampaign()
  const travel = useJourney<FootTrip>()
  const game = () => campaign.snapshot()!
  const c = () => game().chapter!
  const scene = () => CHAPTER_SCENES[c().scene]
  const [fr, language] = createSignal(
    (localStorage.getItem("aedventure.chapter.language") ?? navigator.language).startsWith("fr"),
  )
  const toggleLanguage = () => {
    language(!fr())
    localStorage.setItem("aedventure.chapter.language", fr() ? "fr" : "en")
  }
  const [sound, enable] = createSignal(false)
  const [confirm, arm] = createSignal(false)
  const [pulse, beat] = createSignal(false)

  const [compact, minimize] = createSignal(false)
  const [expanded, expand] = createSignal(false)
  const [selected, pick] = createSignal<number>()
  const [focus, refocus] = createSignal(0)
  const [review, reviewOrders] = createSignal(false)
  let sheetBody: HTMLDivElement | undefined
  const siteCell = (id: number) => c().region.sites[id]?.cell
  const studio = () => siteCell(0)!
  const bresme = () => siteCell(1)!
  const heroCell = () => {
    const walk = c().field.walk
    if (walk) return walk.path[walk.cursor]
    const at = game().heroMap
    return game().hexes.findIndex((h) => h.q === at.q && h.r === at.r)
  }
  const cellIndex = () => selected() ?? c().field.walk?.path.at(-1) ?? heroCell()
  const site = () => c().region.sites.findIndex((s) => s.cell === cellIndex())
  const base = () => site() === 0
  const caves = () => site() === 1
  const meeting = () =>
    !c().depths.run &&
    !c().field.walk &&
    ((c().field.position == null && cellIndex() === heroCell()) ||
      (caves() && !!(offer("travel") || offer("repeat") || offer("recruit"))))
  // Checkpoint and restore only the failed download and its inspected hex.
  // Inspecting a place never sends a movement command.
  const reopen = history.state?.chapterDestination
  if (reopen) {
    const { chapterDestination, chapterHex, ...rest } = history.state
    history.replaceState(rest, "")
    if (Number.isInteger(chapterHex)) pick(chapterHex)
  }
  const [activity, setActivity] = createSignal<Activity | undefined>(destinations.find((id) => id === reopen))
  const place = () => destinations.find((id) => id === activity())
  const [step, pulseStep] = createSignal(-1)
  const [roadOpen, setRoadOpen] = createSignal(false)
  const [tools, showTools] = createSignal(false)
  let more: HTMLButtonElement | undefined
  const closeTools = () => {
    showTools(false)
    more?.focus({ preventScroll: true })
  }
  onMount(() => {
    const outside = (e: Event) => {
      if (!(e.target as Element)?.closest?.(".journal-tools")) showTools(false)
    }
    document.addEventListener("focusin", outside, true)
    onCleanup(() => {
      document.removeEventListener("focusin", outside, true)
    })
  })
  const roadShown = () => roadOpen() || !!campaign.snapshot()?.chapter?.crossing?.active
  const closeRoad = () => {
    setRoadOpen(false)
    closeTools()
  }
  const music = score(
    () => ({
      game: game(),
      panel: roadShown() ? "crossing" : (activity() ?? "map"),
    }),
    pulseStep,
  )
  const toggleSound = () => {
    if (sound()) music.stop()
    else music.start()
    enable(!sound())
  }

  const resetScroll = () => sheetBody?.scrollTo(0, 0)
  const enter = (to?: Activity) => {
    arm(false)
    reviewOrders(false)
    setActivity(to)
    minimize(false)
    expand(!!to && to !== "region" && to !== "survey")
    resetScroll()
  }
  const inspect = (index: number) => {
    if (!game().hexes[index]) return
    pick(index)
    if (site() < 0 || c().field.walk?.path.at(-1) === index) enter("survey")
    else if (site() > 1) enter("region")
    else enter()
    refocus((n) => n + 1)
  }
  const follow = () => inspect(c().field.walk?.path.at(-1) ?? heroCell())
  const showSite = (id: number) => {
    const i = siteCell(id)
    if (i == null) return
    pick(i)
    enter("region")
    refocus((n) => n + 1)
  }
  const commandPost = () => {
    const target = c().region.target
    showSite(target != null && siteCell(target) != null ? target : 0)
    reviewOrders(true)
    expand(true)
  }
  const dismiss = () => {
    minimize(true)
    expand(false)
    document.querySelector<SVGElement>(".field .grid")?.focus({ preventScroll: true })
  }
  const back = () => {
    if (activity() === "survey" && site() > 1) enter("region")
    else if (activity() && (base() || caves()) && !c().field.walk) enter()
    else if (activity() && (activity() === "orders" || activity() === "stocks" || activity() === "reels"))
      inspect(cellIndex())
    else dismiss()
  }
  const key = (e: KeyboardEvent) => {
    if (travel.busy() || e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open]"))
      return
    if (tools()) closeTools()
    else if (roadOpen()) closeRoad()
    else if (!compact() && !c().crossing?.active) back()
  }
  onMount(() => window.addEventListener("keydown", key))
  onCleanup(() => window.removeEventListener("keydown", key))
  const send = (command: ChapterAction, acknowledged?: () => void) => {
    campaign.choose(command, acknowledged)
    music.accent(command)
  }
  onCleanup(music.stop)
  const text = (en: string, french: string) => (fr() ? french : en)
  const label = (id: ChapterKey) => text(...CHAPTER_ACTIONS[id])

  const names = () => ({
    town: text("Residents & workshops", "Habitants et ateliers"),
    depths: text("Explore the depths", "Explorer les profondeurs"),
    region: text("Supply lines", "Ravitaillement"),
    reels: text("Journal & saves", "Carnet et sauvegardes"),
    orders: text("Offline orders", "Ordres hors ligne"),
    work: text("Tune the Crystal", "Régler le Cristal"),
    stocks: text("Reserves", "Réserves"),
    survey: text("Explore", "Explorer"),
  })
  // Browsers and Solid can cache a failed dynamic import for this
  // document. Selecting the hex again cannot reliably retry the same URL.
  // The bundler can mark a failed stylesheet as seen. A second import
  // would then render an unstyled area. Offer recovery until a fresh load.
  const failedAreas = new Set<Destination>()
  const Recovery = () => {
    failedAreas.add(place()!)
    const [busy, checking] = createSignal(false)
    const [message, status] = createSignal("")
    let controller: AbortController | undefined
    onCleanup(() => controller?.abort())
    const retry = async () => {
      if (busy() || campaign.report()) return
      checking(true)
      status("")
      const attempt = new AbortController()
      controller = attempt
      const timeout = setTimeout(() => attempt.abort(), 8000)
      try {
        const response = await fetch(location.href, {
          cache: "no-store",
          signal: attempt.signal,
        })
        if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) throw Error()
        clearTimeout(timeout)
        if (!(await campaign.checkpoint())) {
          status(
            text("Could not save. Stay here and check storage.", "Échec de sauvegarde. Vérifie le stockage."),
          )
          return
        }
        if (attempt.signal.aborted || campaign.report() || document.hidden) return
        history.replaceState(
          {
            ...history.state,
            chapterDestination: place(),
            chapterHex: cellIndex(),
          },
          "",
        )
        location.reload()
      } catch {
        status(text("Check your connection and try again.", "Vérifie ta connexion et réessaie."))
      } finally {
        clearTimeout(timeout)
        checking(false)
      }
    }
    return (
      <div class="area-recovery">
        <h2>{names()[place()!]}</h2>
        <p>
          {text(
            "This area couldn’t open. You can keep playing in the Studio.",
            "Zone inaccessible. Tu peux continuer à jouer au Studio.",
          )}
        </p>
        <button class="action gold" disabled={busy()} data-retry="area" onClick={retry}>
          {busy()
            ? text("Checking…", "Vérification…")
            : text("Save and reload this area", "Sauvegarder et recharger cette zone")}
        </button>
        <p role="status">{message()}</p>
        <button class="plain" data-retry="leave" onClick={dismiss}>
          <Icon name="back" size={16} />
          {text("Back to the map", "Retour à la carte")}
        </button>
      </div>
    )
  }
  const council = () => c().scene === "council"
  const art = () => ART[caves() ? "bresme" : council() ? "council" : "studio"]
  const cave = () => scene().place === "bresme"
  const offer = (id: ChapterKey) => game().chapterActions?.find((o) => o.action === id)

  const findUpgrade = () => {
    const crew = game().roster.totalCrew
    inspect(studio())
    if (crew) enter("work")
    const next = crew ? "flywheel" : game().base.studioRestored ? "recruit" : "restore"
    const goal = document.querySelector<HTMLButtonElement>(`[data-action=${next}]`)
    goal?.scrollIntoView({ block: "nearest" })
    goal?.focus({ preventScroll: true })
  }
  const choose = (action: ChapterKey) => {
    if (travel.busy() || !offer(action)?.enabled) return
    const outward = action === "travel" || action === "repeat"
    const homeward = action === "share" || action === "keep" || action === "return"
    // The story uses the protected corridor, not an arbitrary scouting
    // path. Entering the caves while already there costs no second trip.
    if (homeward || (outward && heroCell() !== bresme())) {
      const road = access()
      const path = homeward ? [...road.path].reverse() : road.path
      if (path.length > 1 && heroCell() === path[0]) {
        travel.start(
          { path, seconds: road.seconds, local: false, from: path[0], start: c().field.local },
          road.seconds,
          (ack) => send(action, ack),
        )
        return
      }
    }
    if (action === "tune" && !confirm()) {
      arm(true)
      return
    }
    arm(false)
    send(action)
    if (action === "play") {
      beat(true)
      setTimeout(() => beat(false), 950)
    }

    if (action === "flywheel") enter("orders")
  }
  const bassRate = () => game().power.basslineGenerationPerSecond * game().power.basslineOutputMultiplier
  const chorusRate = () =>
    game().power.chorusGenerationPerSecond * game().power.chorusOutputMultiplier -
    game().power.activeUpkeepPerSecond
  const price = (o: ChapterOffer) =>
    [
      o.bass ? o.bass + text(" Bassline", " Basses") : "",
      o.chorus ? o.chorus + text(" Chorus", " Chœur") : "",
      o.rings ? text("Bubble ring ", "Anneau ") + o.rings : "",
    ]
      .filter(Boolean)
      .join(" + ")
  // This is a rate projection for the opening, before staffing and orders
  // can change consumption. The worker always decides when to enable a choice.
  const access = () => game().bresmeAccess!
  const targetStock = (id: ChapterKey) =>
    id === "recruit" && !access().recruitReady ? access().recruitmentBass : (offer(id)?.bass ?? 0)
  const openingWait = (id: ChapterKey) => {
    if (id !== "restore" && id !== "recruit") return ""
    const cost = offer(id)
    if (!cost || cost.enabled || bassRate() <= 0) return ""
    if (id === "recruit" && c().crewArrival > 0) return ""
    const seconds = Math.ceil((targetStock(id) - game().resources.bassline) / bassRate())
    if (seconds <= 0) return text("Check map", "Voir la carte")
    return text("Idle ~", "Attente ~") + duration(seconds)
  }
  const ActionButton = (props: { id: ChapterKey; first?: boolean }) => {
    const id = () => props.id
    const risk = () => id() === "descend" || id() === "seize" || id() === "tune"
    const disabled = () => !offer(id())?.enabled
    const funding = () => !!openingWait(id())
    // Orders can link to an upgrade before it is affordable. Keep that
    // target focusable, with eligibility still enforced by choose().
    const linkable = () => id() === "flywheel" || funding()
    const details = () => {
      const current = offer(id())
      if (!current) return ""
      if (id() === "recruit" && funding()) {
        const threshold = Math.ceil(targetStock("recruit") * 10) / 10
        return (
          game().resources.bassline.toFixed(1) +
          " / " +
          threshold +
          text(" Bassline to reach ring ", " Basses pour l’anneau ") +
          access().requiredRing
        )
      }
      if (id() === "travel" || id() === "repeat") {
        if (!access().recruitReady)
          return (
            text("Protect the road to ring ", "Protège la route jusqu’à l’anneau ") + access().requiredRing
          )
        if (!access().travelReady)
          return text(
            "Recover at the Studio before setting out",
            "Reprends des forces au Studio avant de partir",
          )
        return (
          access().hours +
          text(" h each way · ", " h par trajet · ") +
          access().exposedSteps +
          text(" hexes outside", " cases à découvert")
        )
      }
      const paid = funding() ? (Math.floor(game().resources.bassline * 10) / 10).toFixed(1) + " / " : ""
      return [paid + price(current), chapterHints(c(), text)[id()]].filter(Boolean).join(" · ")
    }
    return (
      <Show when={!!offer(id()) && !(id() === "recruit" && c().crewArrival > 0)}>
        <button
          class="action"
          data-action={id()}
          classList={{
            gold: !!props.first && !risk() && !disabled(),
            risky: risk(),
            funding: funding(),
          }}
          disabled={disabled() && !linkable()}
          aria-disabled={disabled() ? "true" : undefined}
          onClick={() => choose(id())}
        >
          <span>
            <strong>
              {id() === "recruit" && funding() ? text("Extend the Bubble", "Étendre la Bulle") : label(id())}
            </strong>
            <Show when={openingWait(id())}>{(wait) => <em class="wait">{wait()}</em>}</Show>
            <Show when={details()}>
              <small>{details()}</small>
              <Show when={funding()}>
                <span class="funds" aria-hidden="true">
                  <i
                    style={{
                      width: Math.min(100, (100 * game().resources.bassline) / targetStock(id())) + "%",
                    }}
                  />
                </span>
              </Show>
            </Show>
          </span>
          <Show when={!disabled()}>
            <Icon name={risk() ? "warning" : "arrow"} size={21} />
          </Show>
        </button>
      </Show>
    )
  }

  const options = (group: keyof typeof groups) =>
    game()
      .chapterActions?.map((a) => a.action)
      .filter((id) => groups[group].includes(id)) ?? []
  const Choices = (p: { group: keyof typeof groups }) => (
    <div class="choices">
      <Index each={options(p.group)}>{(id, i) => <ActionButton id={id()} first={i === 0} />}</Index>
    </div>
  )
  const phraseGain = () => {
    const room = game().resources.basslineCap - game().resources.bassline
    if (room <= 0) return text("Full", "Plein")
    if (room < 0.1) return "<0.1"
    return "+" + Math.min(4, Math.floor(room * 10) / 10)
  }
  const Band = (p: { icon: Glyph; name: string; amount: number; cap: number; rate: number }) => (
    <div class={"band " + p.icon}>
      <Icon name={p.icon} size={25} />
      <div>
        <small>{p.name}</small>
        <div class="readout">
          <b>{p.amount.toFixed(1)}</b>
          <span> / {p.cap}</span>
          <em>
            {p.amount >= p.cap && p.rate > 0 ? text("Full", "Plein") : signed(+p.rate.toFixed(2)) + "/s"}
          </em>
        </div>
        <div class="track">
          <i style={{ width: (p.amount / p.cap) * 100 + "%" }} />
        </div>
      </div>
    </div>
  )

  const newStudio = () => !!c().opening && !c().crewArrival && !game().roster.totalCrew && base()
  const Encounter = () => (
    <article class="encounter" data-scene={c().scene}>
      <Show when={expanded()}>
        <img class="site-painting" width="640" height="320" src={art().src} alt={art().alt[fr() ? 1 : 0]} />
      </Show>
      <Show when={c().deep && cave() && c().route.length > 0}>
        <div class="trail">
          {text("Lower tunnels", "Galeries")} {Math.min(c().room + 1, c().route.length)} / {c().route.length}
          <Index each={c().route}>
            {(room, i) => (
              <span classList={{ done: i < c().room, current: i === c().room }}>
                {i > c().room ? "?" : <Icon name={room() === "fight" ? "blade" : "memory"} size={14} />}
              </span>
            )}
          </Index>
        </div>
      </Show>
      <Show when={!newStudio()} fallback={<FirstSession game={game()} fr={fr()} send={send} />}>
        <p class="prose" aria-live="polite">
          {c().crewArrival > 0
            ? text(
                "Two figures leave the caves. The drums keep time until they reach the light.",
                "Deux silhouettes quittent les grottes. Le tambour marque le pas jusqu’à la lumière.",
              )
            : text(...(crossingArrival(c()) ?? scene().text))}
        </p>
        <Show when={game().activeCombat}>
          {(fight) => (
            <div class="fight">
              <strong>
                <Icon name="blade" />
                {text("Round", "Tour")} {fight().round + 1} · {c().auto ? "Auto" : text("Your move", "À toi")}
              </strong>
              <p>
                {text("Hero", "Héros")} {Math.ceil(fight().heroHp)} / {fight().heroHpMax} ·{" "}
                {text("Giant rat", "Rat géant")} {Math.ceil(fight().creatureHp)} / {fight().creatureHpMax}
              </p>
            </div>
          )}
        </Show>

        <Choices group="encounter" />
        <Index each={chapterNotes(c(), text)}>{(note) => <p class="note">{note()}</p>}</Index>
      </Show>
    </article>
  )
  const Settlement = () => (
    <>
      <div class="eyebrow">
        {text("Settlement", "Village")} · {game().roster.totalCrew + 1} {text("residents", "habitants")}
      </div>
      <h2>Studio Echo</h2>
      <p>
        {text("Drummer level", "Niveau de percussion")} {game().heroProgress.drummerLevel} ·{" "}
        {Math.floor(game().heroProgress.drummerXp)} XP
      </p>
      <Show when={c().allies + c().rebellions > 0}>
        <p>
          {text("Allied settlements", "Villages alliés")} {c().allies} · {text("Rebellions", "Rébellions")}{" "}
          {c().rebellions}
        </p>
      </Show>
      <Show
        when={game().roster.totalCrew > 0}
        fallback={
          <p class="note">
            {text(
              "Restore the Studio and welcome two survivors to unlock work assignments and upgrades.",
              "Restaure le Studio et accueille deux survivants pour débloquer les postes et améliorations.",
            )}
          </p>
        }
      >
        <p>
          {text("Crew", "Équipe")} ·{" "}
          {c().overtone
            ? text("Synth and voice", "Synthé et voix")
            : text("Drum and voice", "Tambour et voix")}
          {game().roster.totalCrew === 4 ? text(" + loft duo", " + duo du grenier") : ""}
        </p>
        <p>
          {text("Drive", "Production")} {game().crystalCircle.outputLevel} · {text("Storage", "Stockage")}{" "}
          {game().crystalCircle.storageLevel} · {text("Polish", "Poli")}{" "}
          {game().crystalCircle.fieldPolishLevel}
        </p>
        <p class="note">
          {text(
            "Upgrades spend stored sound. Your Bubble can shrink as you build.",
            "Les travaux puisent dans les réserves sonores. La Bulle peut se rétracter.",
          )}
        </p>
      </Show>
    </>
  )

  const marching = () => c().region.policy === "march"
  // Display the offline rules from chapter_tick. Elapsed credit and every
  // change below come from the worker, including partial shifts and caps.
  const schedules = () => ({
    watch: { percent: 25, limit: 3 + c().chronicle.springs + " min" },
    gather: { percent: 65, limit: "1 h" },
    patrol: { percent: 85, limit: "8 h" },
  })
  const schedule = (order: keyof ReturnType<typeof schedules>) => {
    const { percent, limit } = schedules()[order]
    return percent + text("% for up to ", " % pendant au plus ") + limit
  }
  const Orders = () => {
    const policies = ["watch", "gather", "patrol"] as const
    const terms = () => ({
      watch:
        schedule("watch") +
        text(". No campaigns or village spending.", ". Aucune campagne ni dépense du village."),
      gather:
        schedule("gather") +
        text(
          ". Work and trade can spend supplies. No raids.",
          ". Les ateliers et le commerce peuvent dépenser des provisions. Pas de raids.",
        ),
      patrol:
        schedule("patrol") +
        text(
          ". Every 90s of production, spend 8 Bassline above reserve for a memory. The Bubble may shrink. March can attack offline.",
          ". Toutes les 90 s de production, 8 Basses au-delà de la réserve donnent un souvenir. La Bulle peut rétrécir. La Marche peut attaquer hors ligne.",
        ),
    })
    return (
      <section class="orders">
        <div class="eyebrow">{text("Offline strategy", "Stratégie hors ligne")}</div>
        <h2>{text("While you’re away", "En ton absence")}</h2>
        <p>
          {text(
            "Your Hero’s fights and story choices wait for you.",
            "Les combats du héros et les choix du récit t’attendent.",
          )}
        </p>
        <Show when={marching()}>
          <p class="warn">
            {text(
              "March is active in Touraine. Watch and Gather pause attacks only while away. Patrol allows offline attacks. Choose Hold in Touraine to stop them.",
              "Marche active en Touraine. Les ordres Veille et Collecte suspendent les attaques en ton absence. Patrouilles les autorise. Choisis Veille en Touraine pour les arrêter.",
            )}
          </p>
          <button class="plain" data-review="march" onClick={commandPost}>
            {text("Review March orders", "Vérifier les ordres de Marche")} <Icon name="arrow" size={16} />
          </button>
        </Show>
        <div class="policies">
          {policies.map((id) => (
            <Show when={c().orders === id || offer(id)}>
              <button
                type="button"
                class="action"
                classList={{ risky: id === "patrol" }}
                aria-pressed={c().orders === id}
                data-action={id}
                disabled={c().orders === id || !offer(id)?.enabled}
                onClick={() => choose(id)}
              >
                <span>
                  <strong>{label(id)}</strong>
                  <small>{terms()[id]}</small>
                </span>
                <Icon name={c().orders === id ? "save" : id === "patrol" ? "warning" : "arrow"} size={20} />
              </button>
            </Show>
          ))}
        </div>
        <Show when={!c().automation}>
          <p class="note">
            {text(
              "Fit the Studio flywheel for an hour of gathering. Patrols also need one memory.",
              "Installe le volant pour une heure de collecte. Les patrouilles demandent aussi un souvenir.",
            )}
          </p>
          <button class="plain" data-unlock="gather" onClick={findUpgrade}>
            {game().roster.totalCrew
              ? text("Find the flywheel", "Trouver le volant")
              : text("Welcome the survivors first", "Accueillir les survivants d’abord")}{" "}
            <Icon name="arrow" />
          </button>
        </Show>
        <Show when={c().automation && !c().memory}>
          <p class="note">
            {text(
              "Bring back a memory to unlock patrols and their reserve.",
              "Rapporte un souvenir pour débloquer les patrouilles et leur réserve.",
            )}
          </p>
        </Show>
        <Show when={c().decision}>
          <button class="plain" onClick={commandPost}>
            <Icon name="region" />
            {text("Regional strategy and supply reserve", "Stratégie et réserve de provisions")}
            <Icon name="arrow" size={16} />
          </button>
        </Show>
        <Show when={offer("reserveMore") || offer("reserveLess")}>
          <div class="reserve">
            <button disabled={!offer("reserveLess")} onClick={() => choose("reserveLess")}>
              −10
            </button>
            {text("Reserve", "Réserve")} {c().reserve}
            <button disabled={!offer("reserveMore")} onClick={() => choose("reserveMore")}>
              +10
            </button>
          </div>
        </Show>
      </section>
    )
  }

  const Receipt = () => {
    const l = c().ledger
    const rows: [string, number, boolean?][] = [
      [text("Bassline", "Basses"), l.bass],
      [text("Chorus", "Chœur"), l.chorus],
      [text("Memories", "Souvenirs"), l.memories],
      [text("From patrols", "Dont patrouilles"), c().lastPatrols, true],
      [text("Village shifts", "Quarts"), l.shifts, true],
      [text("Region turns", "Tours régionaux"), l.turns, true],
      [text("Packs", "Colis"), l.supplies],
      [text("Trust", "Confiance"), l.trust],
      [text("Relays", "Relais"), l.holdings],
      [text("Attacks", "Attaques"), l.strikes, true],
    ]
    const entries = rows.filter(([, v]) => v !== 0)
    if (!entries.length) return <span>{text("No changes to report.", "Aucun changement.")}</span>
    return entries.map(([name, value, count]) => {
      const amount =
        Math.abs(value) < 0.1 ? (value < 0 ? "−" : "+") + "<0.1" : count ? value : signed(+value.toFixed(1))
      return (
        <span>
          {name}
          <b classList={{ loss: value < 0 }}>{amount}</b>
        </span>
      )
    })
  }

  const Stocks = () => (
    <div class="inventory">
      <Band
        icon="bass"
        name={text("Bassline", "Basses")}
        amount={game().resources.bassline}
        cap={game().resources.basslineCap}
        rate={bassRate()}
      />
      <Band
        icon="chorus"
        name={text("Chorus", "Chœur")}
        amount={game().resources.chorus}
        cap={game().resources.chorusCap}
        rate={chorusRate()}
      />
      <Band
        icon="harmonics"
        name={text("Harmonics", "Harmoniques")}
        amount={game().resources.harmonics}
        cap={game().resources.harmonicsCap}
        rate={game().power.harmonicsGenerationPerSecond * game().power.harmonicsOutputMultiplier}
      />

      <p>
        {text("Residents", "Habitants")} · {game().base.occupantCount + c().town.residents.length}
        <br />
        {text("Memories", "Souvenirs")} · {c().memory} {c().cargo > 0 ? "+" + c().cargo : ""}
        <br />
        {text("Viral load", "Charge virale")} · {Math.round(game().heroSurvival.viralLoadRatio * 100)}%
      </p>
      <p>
        Cycle {String(c().cycle).padStart(2, "0")} · {text("Drummer level", "Niveau de percussion")}{" "}
        {game().heroProgress.drummerLevel}
      </p>
      <p class="note">
        {text(
          "Stored Bassline carries the Bubble across the land. Spending can shrink the safe ground after ten seconds.",
          "Les Basses stockées étendent la Bulle. Une dépense peut la réduire après dix secondes.",
        )}
      </p>
      <p>{campaign.saved() ? text("Saved here", "Sauvé ici") : "…"}</p>
      <a class="plain" href="./">
        {text("Title screen", "Accueil")}
      </a>
    </div>
  )
  const bubble = () => game().bubble
  const threshold = () =>
    bubble().targetRing < bubble().stabilizedRing
      ? text("Shrinks in ", "Repli dans ") + Math.ceil(bubble().holdSecondsRemaining) + " s"
      : bubble().stabilizedRing >= WORLD_RADIUS
        ? text("Full reach", "Portée maximale")
        : text("Next ", "À ") + Math.ceil(access().nextBass * 10) / 10 + text(" Bassline", " Basses")
  const Header = (p: { busy: boolean }) => (
    <header class="skyline" inert={p.busy}>
      <button
        data-tool="stocks"
        class="ear"
        title={names().stocks}
        aria-label={
          names().stocks +
          " · " +
          text("Bassline ", "Basses ") +
          game().resources.bassline.toFixed(1) +
          " · " +
          text("Bubble ", "Bulle ") +
          bubble().stabilizedRing +
          " · " +
          threshold()
        }
        onClick={() => enter("stocks")}
      >
        <Icon name="bass" size={20} />
        <span class="reserve-rate">
          <b>
            {text("Bassline", "Basses")} {game().resources.bassline.toFixed(1)}
          </b>
          <small>
            {game().resources.bassline >= game().resources.basslineCap
              ? text("Full", "Plein")
              : signed(+bassRate().toFixed(2)) + "/s"}
            <Show when={game().roster.totalCrew}>
              <span class="secondary-rate">
                {" "}
                · {text("Chorus", "Chœur")} {Math.floor(game().resources.chorus)}
              </span>
            </Show>
          </small>
        </span>
        <span class="field-meter">
          <b>
            {text("Bubble", "Bulle")} <span class="ring-word">{text("ring", "anneau")} </span>
            {bubble().stabilizedRing}/{WORLD_RADIUS}
          </b>
          <small data-field="threshold">{threshold()}</small>
          <span class="field-progress" aria-hidden="true" style={{ "--rings": WORLD_RADIUS }}>
            <span
              style={{
                width: (100 * (bubble().stabilizedRing + bubble().frontierProgress)) / WORLD_RADIUS + "%",
              }}
            />
          </span>
        </span>
      </button>
      <div class="instruments">
        <button
          data-tool="orders"
          aria-label={names().orders}
          title={names().orders}
          classList={{ warned: marching() }}
          onClick={() => enter("orders")}
        >
          <Icon name="orders" />
          <span>{marching() ? text("March", "Marche") : label(c().orders)}</span>
        </button>
        <button
          data-tool="journal"
          aria-label={names().reels}
          title={names().reels}
          onClick={() => enter("reels")}
        >
          <Icon name="story" />
          <span>{text("Journal", "Carnet")}</span>
        </button>
        <div class="journal-tools">
          <button
            type="button"
            ref={more}
            data-tool="more"
            aria-label={text("Controls and settings", "Commandes et réglages")}
            aria-expanded={tools()}
            onClick={() => showTools(!tools())}
          >
            <Icon name="more" />
          </button>
          <Show when={tools()}>
            <div
              class="menu-curtain"
              aria-hidden="true"
              onPointerDown={(e) => e.preventDefault()}
              onClick={closeTools}
            />
            <div class="utilities">
              <button
                data-game-menu="open"
                onClick={() => {
                  closeTools()
                  campaign.openMenu()
                }}
              >
                <Icon name="story" />
                {text("Game menu & saves", "Menu et sauvegardes")}
              </button>
              <button
                type="button"
                data-field="road"
                onClick={() => {
                  showTools(false)
                  setRoadOpen(true)
                }}
              >
                <Icon name="map" />
                {text("First crossing log", "Carnet de traversée")}
              </button>
              <button
                type="button"
                data-tool="language"
                onClick={() => {
                  toggleLanguage()
                  closeTools()
                }}
              >
                <b>{fr() ? "EN" : "FR"}</b>
                {fr() ? "English" : "Français"}
              </button>
              <button
                type="button"
                data-tool="sound"
                aria-pressed={sound()}
                onClick={() => {
                  toggleSound()
                  closeTools()
                }}
              >
                <Icon name={sound() ? "sound" : "muted"} />
                {sound() ? text("Mute sound", "Couper le son") : text("Enable sound", "Activer le son")}
              </button>
              <p>
                {text(
                  "Tap to walk. Hold to inspect. Pinch to see local sites.",
                  "Touche pour marcher. Appui long pour observer. Écarte les doigts pour voir les lieux.",
                )}
              </p>
              <p>
                {text(
                  "Combine two arrows for a diagonal. I switches between walking and inspecting.",
                  "Deux flèches pour une diagonale. I pour alterner entre marche et observation.",
                )}
              </p>
            </div>
          </Show>
        </div>
      </div>
    </header>
  )

  const title = () =>
    activity()
      ? names()[activity()!]
      : meeting()
        ? text(...scene().title)
        : base()
          ? "Studio Echo"
          : text("Bresme caves", "Grottes de Bresme")
  const locationName = () => {
    const cell = game().hexes[cellIndex()]
    return (
      (base()
        ? "Studio Echo"
        : caves()
          ? "Bresme"
          : site() >= 0
            ? REGION_PLACES[site()].name
            : text("Hex", "Case")) +
      " · " +
      cell.q +
      ", " +
      cell.r
    )
  }
  const routeNow = () =>
    c().crewArrival > 0
      ? text("Survivors arrive in ", "Arrivée dans ") + Math.ceil(c().crewArrival) + " s"
      : text("Bresme · ", "Bresme · ") +
        access().protectedSteps +
        "/" +
        (access().path.length - 1) +
        text(" sheltered", " à l’abri")
  const Local = () => (
    <div class="local">
      <Show when={meeting()}>
        <Encounter />
      </Show>
      <Show when={caves() && c().depths.run}>
        <button data-local="resume" class="action gold" onClick={() => enter("depths")}>
          <Icon name="depths" />
          {text("Rejoin your Hero underground", "Rejoindre le héros sous terre")}
          <Icon name="arrow" />
        </button>
      </Show>
      <Show when={c().field.walk}>
        <button data-local="follow" class="action" onClick={follow}>
          <Icon name="hero" />
          {text("Follow the scout", "Suivre l’éclaireur")}
          <Icon name="arrow" />
        </button>
      </Show>
      <Show when={base()}>
        <Show when={c().scene !== "arrival"}>
          <button class="local-link" data-local="route" onClick={() => inspect(bresme())}>
            <Icon name="route" />
            {routeNow()}
            <Icon name="arrow" />
          </button>
        </Show>
        <Show when={game().roster.totalCrew > 0}>
          <button class="local-link" data-local="work" onClick={() => enter("work")}>
            <Icon name="crystal" />
            {text("Upgrade the Studio", "Améliorer le Studio")}
            <Icon name="arrow" />
          </button>
        </Show>
        <button class="local-link" data-local="town" onClick={() => enter("town")}>
          <Icon name="town" />
          {game().roster.totalCrew
            ? text("Meet the residents", "Retrouver les habitants")
            : text("Inspect the empty yard", "Examiner la cour déserte")}
          <Icon name="arrow" />
        </button>
      </Show>
      <Show when={caves()}>
        <Show when={!c().depths.run}>
          <button class="local-link" data-local="depths" onClick={() => enter("depths")}>
            <Icon name="depths" />
            {names().depths}
            <Icon name="arrow" />
          </button>
        </Show>
        <button class="local-link" data-local="survey" onClick={() => enter("survey")}>
          <Icon name="route" />
          {routeNow()}
          <Icon name="arrow" />
        </button>
      </Show>
      <Show when={base() || caves()}>
        <button class="local-link" data-local="region" onClick={() => enter("region")}>
          <Icon name="region" />
          {names().region}
          <Icon name="arrow" />
        </button>
      </Show>
    </div>
  )
  const mapContent = () => !activity() || activity() === "survey" || (activity() === "region" && !review())
  const Sheet = (p: {
    busy: boolean
    survey: JSX.Element
    walking: JSX.Element
    findTitle?: string
    findLevel?: string
    clear?: () => void
  }) => (
    <aside
      class="here"
      inert={p.busy}
      data-mode={activity() ?? "local"}
      data-index={cellIndex()}
      classList={{
        folded: compact(),
        raised: expanded(),
        broad: !!place() && place() !== "region",
        discovering: !!p.findTitle && mapContent(),
      }}
      aria-label={locationName()}
    >
      <div class="lip">
        <Show when={!compact() && (!!activity() || (p.findTitle && !c().discovery?.run))}>
          <button
            class="shutter"
            data-close=""
            onClick={() => {
              if (p.findTitle && mapContent() && !c().discovery?.run) p.clear?.()
              else back()
            }}
            aria-label={text("Back", "Retour")}
          >
            <Icon name="back" />
          </button>
        </Show>
        <button
          class="caption"
          data-expand=""
          aria-expanded={!compact() && expanded()}
          onClick={() => {
            if (compact()) minimize(false)
            else {
              expand(!expanded())
              resetScroll()
            }
          }}
        >
          <span>
            <small>
              {mapContent() && p.findTitle
                ? (p.findLevel === "vault"
                    ? text("Vault", "Souterrain")
                    : p.findLevel === "world"
                      ? text("On foot", "À pied")
                      : "500 m") +
                  " · " +
                  locationName()
                : locationName()}
            </small>
            <strong role="heading" aria-level="1" aria-live="polite">
              {(mapContent() && p.findTitle) || title()}
            </strong>
          </span>
          <svg
            width="16"
            height="12"
            viewBox="0 0 16 12"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <path d={!compact() && expanded() ? "M2 3 8 9 14 3" : "M2 9 8 3 14 9"} />
          </svg>
        </button>
        <Show when={!compact()}>
          <button
            class="shutter"
            aria-label={text("Clear the map", "Dégager la carte")}
            data-fold=""
            onClick={dismiss}
          >
            <Icon name="close" />
          </button>
        </Show>
      </div>
      <div
        class="within"
        ref={sheetBody}
        hidden={compact()}
        onClick={(event) => {
          if ((event.target as Element).closest("summary") && !expanded()) expand(true)
        }}
      >
        <Show when={mapContent()}>{p.walking}</Show>
        <Show
          when={
            !(mapContent() && p.findTitle && p.findLevel !== "world") && !(mapContent() && c().discovery?.run)
          }
        >
          <Show when={!activity()}>
            <Local />
          </Show>
          <Show when={activity() === "work"}>
            <div class="toolshed">
              <img src={art().src} alt={art().alt[fr() ? 1 : 0]} />
              <Choices group="studio" />
              <Settlement />
            </div>
          </Show>
          <Show when={activity() === "stocks"}>
            <Stocks />
          </Show>
          <Show when={activity() === "orders"}>
            <Orders />
          </Show>
          <Show when={activity() === "survey" && (p.findLevel !== "world" || expanded())}>
            <div class="ground-survey">{p.survey}</div>
          </Show>
          <Show when={place()} keyed>
            <section class="local-action">
              <Show when={!failedAreas.has(place()!)} fallback={<Recovery />}>
                <ErrorBoundary fallback={() => <Recovery />}>
                  <Suspense
                    fallback={
                      <p class="note" role="status">
                        {text("Opening", "Ouverture")} · {names()[place()!]}
                      </p>
                    }
                  >
                    <Show when={place() === "town"}>
                      <TownPanel game={game()} fr={fr()} send={(town) => send({ town })} />
                    </Show>
                    <Show when={place() === "region"}>
                      <RegionPanel
                        onSurvey={() => enter("survey")}
                        site={Math.max(0, site())}
                        orders={review()}
                        onSite={showSite}
                        game={game()}
                        fr={fr()}
                        send={(region) => send({ region })}
                      />
                    </Show>
                    <Show when={place() === "depths"}>
                      <DepthsPanel game={game()} fr={fr()} send={(depths) => send({ depths })} />
                    </Show>
                    <Show when={place() === "reels"}>
                      <ReelsPanel
                        replace={campaign.replace}
                        game={game()}
                        fr={fr()}
                        send={(reel, side) => send({ record: { reel, side } })}
                      />
                    </Show>
                  </Suspense>
                </ErrorBoundary>
              </Show>
            </section>
          </Show>
        </Show>
      </div>
      <Show when={!compact() && !p.findTitle && !activity() && base() && offer("play")}>
        <div class="rhythm">
          <button
            class="play"
            classList={{
              lead: !!(openingWait("restore") || openingWait("recruit")),
              beat: pulse(),
            }}
            disabled={!offer("play")?.enabled}
            data-action="play"
            onClick={() => choose("play")}
          >
            <Icon name="bass" size={21} />
            {label("play")}
            <em>{c().cooldown > 0 ? Math.ceil(c().cooldown) + "s" : phraseGain()}</em>
            <span class="fill" style={{ width: 100 - (c().cooldown / 12) * 100 + "%" }} />
          </button>
        </div>
      </Show>
    </aside>
  )

  const World = () => {
    if (!game().hexes[cellIndex()]) pick(undefined)
    if (activity() === "region" && site() < 0) pick(studio())
    if (!activity() && c().field.position != null) inspect(heroCell())
    if (!activity() && c().field.walk) enter("survey")
    if (activity() && c().field.position == null) expand(true)
    createEffect(
      on(
        createMemo(() => c().field.position),
        () => {
          if (!c().field.walk) follow()
        },
        { defer: true },
      ),
    )
    // Keep an inspected site stable across ticks. Follow an actual move, a
    // resolved encounter or the end of a field order, never a camera gesture.
    createEffect(
      on(
        createMemo(() => c().scene),
        (next, old) => {
          if (c().depths.run || c().field.walk) return
          if ((old && CHAPTER_SCENES[old].place !== CHAPTER_SCENES[next].place) || next === "arrival")
            follow()
          else if (!activity() && meeting()) resetScroll()
        },
        { defer: true },
      ),
    )
    createEffect(
      on(
        createMemo(() => !!c().field.walk),
        (walking) => {
          if (walking) follow()
          else if (activity() === "survey") resetScroll()
        },
        { defer: true },
      ),
    )
    return (
      <div class="world" hidden={roadOpen()} data-walking={travel.busy() ? "true" : undefined}>
        <FieldMap
          reveal={campaign.reveal()}
          travel={travel}
          game={game()}
          fr={fr()}
          selected={cellIndex()}
          onSelect={inspect}
          focus={focus()}
          compact={compact()}
          onDismiss={dismiss}
          onSurvey={(index) => {
            pick(index)
            enter("survey")
            refocus((n) => n + 1)
          }}
          regional={activity() === "region"}
          surveying={activity() === "survey"}
          sheet={(survey, walking, findTitle, findLevel, clear) => (
            <Sheet
              busy={travel.busy()}
              survey={survey}
              walking={walking}
              findTitle={findTitle()}
              findLevel={findLevel()}
              clear={clear}
            />
          )}
          onFoot={(foot, ack) => send({ foot }, ack)}
          send={(field) => send({ field })}
        />
        <Header busy={travel.busy()} />
        <Show when={travel.trip()}>
          {(trip) => (
            <div
              class="journey"
              role="status"
              data-journey={trip().seconds}
              style={{ "--duration": travelMs(trip().seconds) + "ms" }}
            >
              <Icon name="route" />
              <span>
                {text("Walking", "En marche")} ·{" "}
                {((trip().path.length - 1) * (trip().local ? 0.5 : 3)).toLocaleString(fr() ? "fr-FR" : "en")}{" "}
                km
              </span>
              <strong>
                {trip().seconds % 60 === 0 ? trip().seconds / 60 + " h" : trip().seconds + " min"}
              </strong>
            </div>
          )}
        </Show>
        <Show when={confirm()}>
          <Prompt close={() => arm(false)}>
            <h2>{label("tune")}?</h2>
            <p class="warn">
              {text(
                "Resets crew, supplies, buildings, territories, orders and local relays. Keep your Hero’s XP and scars, memories, relics, research, surveys and recordings. Every 2 memories add an output level (max 10).",
                "Perte de l’équipe, des stocks, bâtiments, territoires, ordres et relais. Garde l’XP, les cicatrices, souvenirs, reliques, recherches, relevés et bandes. +1 niveau par paire de souvenirs (max. 10).",
              )}
            </p>
            <button class="action risky" data-action="confirm-tune" onClick={() => choose("tune")}>
              {text("Confirm retuning", "Confirmer l’accord")}
            </button>
            <button autofocus class="plain" onClick={() => arm(false)}>
              {text("Cancel", "Annuler")}
            </button>
          </Prompt>
        </Show>
      </div>
    )
  }

  return (
    <main
      class="campaign"
      classList={{
        downbeat: step() >= 0 && step() % 4 === 0,
        offbeat: step() >= 0 && step() % 4 === 1,
      }}
      lang={fr() ? "fr" : "en"}
    >
      <Show when={campaign.error()}>
        <div role="alert">{campaign.error()}</div>
      </Show>
      <GameMenu
        campaign={campaign}
        fr={fr()}
        toggleLanguage={toggleLanguage}
        sound={sound()}
        toggleSound={toggleSound}
      />
      <Show when={campaign.started()}>
        <Show when={campaign.snapshot()} fallback={<div class="loading">◇ &nbsp; Studio Echo</div>}>
          <Show when={c().crossing?.page != null}>
            <Prologue
              trip={c().crossing!}
              fr={fr()}
              menu={campaign.openMenu}
              next={(ack) => send({ crossing: "turnPage" }, ack)}
            />
          </Show>
          <Show when={roadShown() && c().crossing?.page == null}>
            <CrossingMap
              menu={campaign.openMenu}
              reveal={campaign.reveal()}
              trip={c().crossing}
              hexes={game().hexes}
              survival={game().heroSurvival}
              access={game().bresmeAccess}
              fr={fr()}
              toggleLanguage={toggleLanguage}
              sound={sound()}
              toggleSound={toggleSound}
              move={(crossing, ack) => send({ crossing }, ack)}
              close={closeRoad}
            />
          </Show>
          <Show when={!c().crossing?.active}>
            <World />
          </Show>
          <Show when={campaign.report()}>
            <Prompt close={campaign.dismiss} explicit={marching()}>
              <div class="eyebrow">
                {label(c().orders)} · {duration(campaign.returnTime())} {text("away", "d’absence")}
              </div>
              <h2>
                {duration(c().lastOffline)} {text("of production", "de production")}
              </h2>
              <p class="credit">
                {schedule(c().orders)} {text("away.", "d’absence.")}
              </p>
              <div class="tally">
                <Receipt />
              </div>
              <p class="resting">{text("Paused while you read.", "Jeu en pause pendant ta lecture.")}</p>
              <Show when={c().ledger.stoodDown}>
                <p class="warn">
                  {text(
                    "Offline attack limit reached. March stood down. See Touraine for the dispatches.",
                    "Limite d’attaques atteinte. Marche suspendue. Consulte le carnet de Touraine.",
                  )}
                </p>
              </Show>
              <Show when={marching()}>
                <p class="warn" data-return="warning">
                  {text(
                    "March is still active. The next attack could cost a relay as soon as play resumes. Hold stops March and keeps your offline plan.",
                    "Marche reste active. Dès la reprise, une attaque peut coûter un relais. Veille arrête la Marche sans changer tes ordres hors ligne.",
                  )}
                </p>
                <button
                  class="action gold"
                  data-return="hold"
                  onClick={() => {
                    send({ region: { policy: "hold" } })
                    campaign.dismiss()
                  }}
                >
                  {text("Hold in Touraine and continue", "Veille en Touraine et reprise")}
                </button>
              </Show>
              <button
                class="action"
                classList={{ gold: !marching(), risky: marching() }}
                data-return="continue"
                onClick={campaign.dismiss}
              >
                {marching() ? text("Resume March", "Reprendre la Marche") : text("Continue", "Continuer")}
                <Icon name="arrow" />
              </button>
            </Prompt>
          </Show>
        </Show>
      </Show>
    </main>
  )
}

export function mountChapter() {
  document.title = "Aedventure · The First Resonance"
  render(Chapter, document.getElementById("app")!)
}
