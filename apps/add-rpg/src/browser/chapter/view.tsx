import {
  createSignal,
  createUniqueId,
  createMemo,
  ErrorBoundary,
  lazy,
  Suspense,
  Index,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js"
import { render } from "solid-js/web"
import {
  CHAPTER_ACTIONS,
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
import { CrossingMap } from "./crossing"
import { FieldMap } from "./map"
import { center, outline, HEX_KM } from "./world-hex"
import { score } from "./sound"
import { ART } from "./art"
import "./style.css"
import "./expanse.css"
import "./phone.css"

// Opening the story doesn't need to parse a regional atlas, the village
// workshop, a tactical board or the reel reader. Load each on first visit.
const ReelsPanel = lazy(async () => ({ default: (await import("./reels")).ReelsPanel }))
const TownPanel = lazy(async () => ({ default: (await import("./town")).TownPanel }))
const DepthsPanel = lazy(async () => ({ default: (await import("./depths")).DepthsPanel }))
const RegionPanel = lazy(async () => ({ default: (await import("./region")).RegionPanel }))

const destinations = ["town", "depths", "region", "reels"] as const
type Destination = (typeof destinations)[number]

const panels = ["story", "studio", "orders", "map"] as const
type Panel = (typeof panels)[number]
const groups: Record<Panel, ChapterKey[]> = {
  story: [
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
  orders: [],
  map: [],
}
const pad = (n: number) => String(n).padStart(2, "0")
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
  const game = () => campaign.snapshot()!
  const c = () => game().chapter!
  const scene = () => CHAPTER_SCENES[c().scene]
  const [panel, select] = createSignal<Panel>("story")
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
  const [menu, showMenu] = createSignal(false)
  const compact = window.matchMedia("(max-width: 760px), (max-width: 1024px) and (max-height: 520px)")
  const closeMenu = () => showMenu(false)
  onMount(() => compact.addEventListener("change", closeMenu))
  onCleanup(() => compact.removeEventListener("change", closeMenu))
  // Consume the one-shot destination even if a second download fails.
  const reopen = history.state?.chapterDestination
  if (reopen) {
    const { chapterDestination, ...rest } = history.state
    history.replaceState(rest, "")
  }
  const [place, setPlace] = createSignal<Destination | undefined>(destinations.find((id) => id === reopen))
  const [step, pulseStep] = createSignal(-1)
  const [roadOpen, setRoadOpen] = createSignal(false)
  const roadShown = () => roadOpen() || !!campaign.snapshot()?.chapter?.crossing?.active
  let fieldY = 0
  const closeRoad = () => {
    setRoadOpen(false)
    window.scrollTo(0, fieldY)
    document.querySelector<HTMLButtonElement>("[data-field=road]")?.focus({ preventScroll: true })
  }
  const music = score(
    () => ({ game: game(), panel: roadShown() ? "crossing" : (place() ?? panel()) }),
    pulseStep,
  )
  const toggleSound = () => {
    if (sound()) music.stop()
    else music.start()
    enable(!sound())
  }
  let homeY = 0
  const enter = (to?: Destination) => {
    const from = place()
    closeMenu()
    if (to === from) return
    if (!from) homeY = window.scrollY
    setPlace(to)
    window.scrollTo(0, to ? 0 : homeY)
    document.querySelector(".expanse")?.scrollTo(0, 0)
    const target = to ? ".passage .leave" : compact.matches ? ".more-nav" : ".docks [data-place=" + from + "]"
    document.querySelector<HTMLButtonElement>(target)?.focus({ preventScroll: true })
  }
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || document.querySelector("dialog[open]")) return
    if (roadOpen()) closeRoad()
    else if (place()) enter()
  }
  onMount(() => window.addEventListener("keydown", key))
  onCleanup(() => window.removeEventListener("keydown", key))
  const send = (command: ChapterAction) => {
    campaign.choose(command)
    music.accent(command)
  }
  onCleanup(music.stop)
  const text = (en: string, french: string) => (fr() ? french : en)
  const label = (id: ChapterKey) => text(...CHAPTER_ACTIONS[id])
  const tabs = () => [
    text("Story", "Récit"),
    text("Studio", "Studio"),
    text("Orders", "Ordres"),
    text("Map", "Carte"),
  ]
  const names = () => ({
    town: text("Village", "Village"),
    depths: text("Depths", "Grottes"),
    region: text("Touraine", "Touraine"),
    reels: text("Reels", "Bandes"),
  })
  const destinationsCopy = () => ({
    town: text("Workshops and council", "Ateliers et conseil"),
    depths: text("Dungeon expeditions", "Expéditions souterraines"),
    region: text("Roads and diplomacy", "Routes et diplomatie"),
    reels: text("Recordings and saves", "Enregistrements et sauvegardes"),
  })
  // Browsers and Solid can cache a failed dynamic import for this
  // document. Reopening its menu cannot reliably retry the same URL.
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
        const response = await fetch(location.href, { cache: "no-store", signal: attempt.signal })
        if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) throw Error()
        clearTimeout(timeout)
        if (!(await campaign.checkpoint())) {
          status(
            text("Could not save. Stay here and check storage.", "Échec de sauvegarde. Vérifie le stockage."),
          )
          return
        }
        if (attempt.signal.aborted || campaign.report() || document.hidden) return
        history.replaceState({ ...history.state, chapterDestination: place() }, "")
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
        <button class="plain" data-retry="leave" onClick={() => enter()}>
          <Icon name="back" size={16} />
          {text("Back to the Studio", "Retour au Studio")}
        </button>
      </div>
    )
  }
  const activity = (id: Destination) => {
    if (id === "depths" && c().depths.run) return text("Expedition in progress", "Expédition en cours")
    if (id === "reels" && c().chronicle.open.length)
      return text("Ready to play", "À écouter") + " · " + c().chronicle.open.length
    if (id === "town" && c().town.nextVote > 0 && c().town.shifts >= c().town.nextVote)
      return text("Council vote due", "Vote du conseil")
    return ""
  }
  const Doors = (props: { detailed?: boolean }) => (
    <div class="doors">
      {destinations.map((id) => (
        <button data-place={id} aria-pressed={place() === id} onClick={() => enter(id)}>
          <Icon name={id} size={19} />
          <span>
            {names()[id]}
            <Show when={props.detailed}>
              <small classList={{ pending: !!activity(id) }}>{activity(id) || destinationsCopy()[id]}</small>
            </Show>
          </span>
          <Show
            when={props.detailed}
            fallback={
              <Show when={activity(id)}>
                <i role="img" aria-label={activity(id)} />
              </Show>
            }
          >
            <Icon name={place() === id ? "save" : "arrow"} size={17} />
          </Show>
        </button>
      ))}
    </div>
  )
  const council = () => c().scene === "council"
  const art = () => ART[council() ? "council" : scene().place]
  const cave = () => scene().place === "bresme"
  const bubble = () => game().bubble
  const offer = (id: ChapterKey) => game().chapterActions?.find((o) => o.action === id)
  const [bresmeFocus, focusBresme] = createSignal(false)
  const switchTab = (next: Panel, bresme = false) => {
    focusBresme(bresme)
    arm(false)
    closeMenu()
    if (place()) enter()
    select(next)
    document.querySelector(".paper")?.scrollTo(0, 0)
    if (compact.matches) window.scrollTo(0, 0)
  }
  const findUpgrade = () => {
    const crew = game().roster.totalCrew
    switchTab(crew ? "studio" : "story")
    const next = crew ? "flywheel" : game().base.studioRestored ? "recruit" : "restore"
    const goal = document.querySelector<HTMLButtonElement>(`[data-action=${next}]`)
    goal?.scrollIntoView({ block: "nearest" })
    goal?.focus({ preventScroll: true })
  }
  const choose = (action: ChapterKey) => {
    if (!offer(action)?.enabled) return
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
    if (action === "flywheel") switchTab("orders")
    else if (groups.story.includes(action)) {
      document.querySelector(".paper")?.scrollTo(0, 0)
      if (compact.matches) window.scrollTo(0, 0)
    }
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
          classList={{ gold: !!props.first && !risk() && !disabled(), risky: risk(), funding: funding() }}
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
  const options = createMemo(
    () =>
      campaign
        .snapshot()
        ?.chapterActions?.map((a) => a.action)
        .filter((id) => groups[panel()].includes(id)) ?? [],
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

  const RoadStatus = () => {
    const recruiting = () => c().crewArrival > 0
    const base = game().hexes[access().path[0]]
    const pitch = 13
    const [x, y] = center(base.q, base.r, pitch)
    return (
      <button class="road-status" data-story="bresme" onClick={() => switchTab("map", true)}>
        <svg aria-hidden="true" viewBox="-8 -42 75 51" width="70">
          <Index each={access().path}>
            {(key, i) => {
              const tile = () => game().hexes[key()]
              const offset = () => center(tile().q, tile().r, pitch)
              return (
                <g transform={`translate(${offset()[0] - x} ${offset()[1] - y})`}>
                  <path
                    d={outline(pitch - 0.8)}
                    stroke={i === 0 || i === access().path.length - 1 ? "var(--gold)" : "#7b9b92"}
                    stroke-width="0.9"
                    fill={tile().state === "stabilized" ? "#83c8b7" : "#243439"}
                  />
                  <Show
                    when={
                      recruiting() &&
                      Math.ceil(((access().path.length - 1) * c().crewArrival) / access().crewSeconds) === i
                    }
                  >
                    <circle r="4" fill="var(--gold)" stroke="#322003" />
                  </Show>
                </g>
              )
            }}
          </Index>
        </svg>
        <span>
          {recruiting()
            ? text("On the road · ", "En route · ") + Math.ceil(c().crewArrival) + "s"
            : text("Bresme road", "Route de la Bresme") + " · " + (access().path.length - 1) * HEX_KM + " km"}
          <small>
            {text("Protected", "À l’abri")} {access().protectedSteps}/{access().path.length - 1} ·{" "}
            {text("Map", "Carte")}
          </small>
        </span>
        <Icon name="arrow" size={16} />
      </button>
    )
  }
  const Story = () => (
    <>
      <div class="eyebrow">
        <Icon name="story" size={17} />
        {text("Chapter I", "Chapitre I")} · {text("The First Resonance", "La première résonance")}
      </div>
      <Show when={c().field.walk}>
        <button class="action gold" onClick={() => switchTab("map")}>
          <Icon name="map" />
          {text("Track the Hero on the map", "Suivre le héros sur la carte")}
        </button>
      </Show>
      <Show when={c().depths.run}>
        <button class="action gold" onClick={() => enter("depths")}>
          <Icon name="depths" />
          {text("Rejoin your Hero underground", "Rejoindre le héros sous terre")}
          <Icon name="arrow" />
        </button>
      </Show>
      <h2 aria-live="polite">{text(...scene().title)}</h2>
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
      <p class="prose">
        {c().crewArrival > 0
          ? text(
              "Two figures leave the caves. The drums keep time until they reach the light.",
              "Deux silhouettes quittent les grottes. Le tambour marque le pas jusqu’à la lumière.",
            )
          : text(...(crossingArrival(c()) ?? scene().text))}
      </p>
      <Show when={(offer("recruit") || offer("travel") || offer("repeat")) && access().path.length}>
        <RoadStatus />
      </Show>
      <Index each={chapterNotes(c(), text)}>{(note) => <p class="note">{note()}</p>}</Index>
      <Show when={c().scene === "arrival" && c().cooldown > 0 && offer("restore")?.enabled}>
        <p class="note">
          {text(
            "The Crystal answers. You can restore the Studio.",
            "Le Cristal répond. Tu peux restaurer le Studio.",
          )}
        </p>
      </Show>
      <Show when={c().scene === "home" && !c().depths.run && !c().field.walk && c().decision}>
        <button class="plain" onClick={() => enter("town")}>
          <Icon name="town" />
          {text("Manage your village", "Gérer ton village")}
          <Icon name="arrow" size={16} />
        </button>
      </Show>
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
    </>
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
              "Restore the Studio and welcome two survivors in Story to unlock work assignments and upgrades.",
              "Restaure le Studio et accueille deux survivants dans Récit pour débloquer les postes et améliorations.",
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
          <button class="plain" data-review="march" onClick={() => enter("region")}>
            {text("Review Touraine orders", "Vérifier les ordres en Touraine")}{" "}
            <Icon name="arrow" size={16} />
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
          <button class="plain" onClick={() => enter("region")}>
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
  // Keep the selected hex, zoom and pending actions mounted behind the atlas.
  const Studio = () => {
    return (
      <div class="chapter-shell" hidden={roadOpen()}>
        <header class="hud">
          <a class="brand" href="./" aria-label={text("Return to title", "Retour à l’accueil")}>
            <Icon name="crystal" size={34} />
            <span>Aedventure</span>
          </a>
          <div
            class="bands"
            classList={{
              solo:
                !game().roster.totalCrew && game().resources.chorus === 0 && game().resources.harmonics === 0,
            }}
          >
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
          </div>
          <div class="tools">
            <span class="saved">
              <Icon name="save" size={16} />
              {campaign.saved() ? text("Saved", "Sauvé") : "…"}
            </span>
            <button title={text("Change language", "Changer de langue")} onClick={toggleLanguage}>
              {fr() ? "EN" : "FR"}
            </button>
            <button
              aria-pressed={sound()}
              aria-label={text("Adaptive sound", "Son adaptatif")}
              title={text("Adaptive sound", "Son adaptatif")}
              onClick={toggleSound}
            >
              <Icon name={sound() ? "sound" : "muted"} />
            </button>
          </div>
        </header>
        <div
          class="world"
          data-panel={panel()}
          hidden={!!place()}
          classList={{
            cave: cave(),
            council: council(),
            repaired: game().base.studioRestored,
            humming: c().automation,
          }}
        >
          <div
            class="landscape"
            role="img"
            aria-label={art().alt[fr() ? 1 : 0]}
            style={{ "background-image": 'url("' + art().src + '")' }}
          />
          <section class="vista">
            <div class="location">
              <div class="eyebrow">
                <i />
                {text("Touraine · Year 311 AS", "Touraine · An 311 AS")}
              </div>
              <h1>
                {cave()
                  ? "Les Grottes de la Bresme"
                  : council()
                    ? text("The Council", "Le conseil")
                    : "Studio Echo"}
              </h1>
              <div class="where">
                <Icon name="route" size={16} /> {text("Cycle", "Cycle")} {pad(c().cycle)} <span />{" "}
                <span class="settlement-type">
                  {cave() ? text("Expedition", "Expédition") : text("Home settlement", "Village d’origine")}
                </span>
              </div>
            </div>
            <Show when={!cave() && !council()}>
              <div
                class="resonator"
                style={{ "--radius": 1 + bubble().stabilizedRing * 0.16 }}
                classList={{ flash: pulse() }}
              >
                <i />
                <i />
                <i />
              </div>
              <div class="glow" aria-hidden="true" />
              <Show when={game().roster.totalCrew > 0}>
                <div class="sparks" aria-hidden="true">
                  {Array.from({ length: 14 }, (_, i) => (
                    <i
                      style={{
                        left: ((i * 17) % 97) + "%",
                        top: ((i * 29) % 92) + "%",
                        "animation-delay": -i * 1.1 + "s",
                      }}
                    />
                  ))}
                </div>
              </Show>
              <button
                type="button"
                class="pin farm"
                onClick={() => switchTab("studio")}
                title={text("Manage Studio", "Gérer le Studio")}
              >
                <Icon name="studio" />
              </button>
              <button
                type="button"
                class="pin quartz"
                onClick={() => switchTab("map")}
                title={text("See Bubble", "Voir la Bulle")}
              >
                <Icon name="crystal" size={24} />
              </button>
              <button
                type="button"
                class="pin shift"
                onClick={() => switchTab("orders")}
                title={text("Set orders", "Gérer les ordres")}
              >
                <Icon name="orders" />
              </button>
            </Show>
            <div class="docks">
              <div class="bottom">
                <button class="reach" onClick={() => switchTab("map")}>
                  <span class="dial" style={{ "--reach": bubble().frontierProgress * 360 + "deg" }}>
                    <Icon name="bubble" size={28} />
                  </span>
                  <span>
                    <small>{text("Bubble reach", "Portée de la Bulle")}</small>
                    <strong>
                      {bubble().reachFromBase} / {Math.max(...game().hexes.map((h) => h.distance))}{" "}
                      {text("rings", "anneaux")}
                    </strong>
                    <em>
                      {bubble().targetRing < bubble().stabilizedRing
                        ? text("Shrinking", "Contraction") +
                          " · " +
                          Math.ceil(bubble().holdSecondsRemaining) +
                          "s"
                        : Math.floor(bubble().frontierProgress * 100) +
                          "% " +
                          text("to next ring", "vers l’anneau suivant")}
                    </em>
                  </span>
                </button>
                <button class="cast" onClick={() => (c().decision ? enter("town") : switchTab("studio"))}>
                  <Icon name="hero" size={24} />
                  <span>
                    <small>{text("People", "Habitants")}</small>
                    <strong>{game().base.occupantCount + c().town.residents.length}</strong>
                  </span>
                </button>
                <div class="cast">
                  <Icon name="memory" size={24} />
                  <span>
                    <small>{text("Memories", "Souvenirs")}</small>
                    <strong>
                      {c().memory}
                      {c().cargo > 0 ? " + " + c().cargo : ""}
                    </strong>
                  </span>
                </div>
              </div>
              <Doors />
            </div>
          </section>

          <aside class="console">
            <nav aria-label={text("Campaign", "Campagne")}>
              {panels.map((id, i) => (
                <button data-tab={id} aria-pressed={panel() === id} onClick={() => switchTab(id)}>
                  <Icon name={id} size={22} />
                  {tabs()[i]}
                  <Show when={id === "map" && c().scene !== "arrival" && c().scene !== "reply"}>
                    <span class="ring-index" aria-label={text("Bubble rings", "Anneaux")}>
                      {bubble().reachFromBase}
                    </span>
                  </Show>
                </button>
              ))}
              <button
                class="more-nav"
                aria-pressed={panel() === "orders"}
                aria-haspopup="dialog"
                aria-expanded={menu()}
                onClick={() => showMenu(true)}
              >
                <Icon name="more" size={22} />
                {text("More", "Plus")}
              </button>
            </nav>
            <div class="paper">
              <Show when={panel() !== "story"}>
                <h1 class="quiet-status phone-heading">{tabs()[panels.indexOf(panel())]}</h1>
              </Show>
              <Show when={panel() === "story"}>
                <Story />
              </Show>
              <Show when={panel() === "studio"}>
                <Settlement />
              </Show>
              <Show when={panel() === "orders"}>
                <Orders />
              </Show>
              <Show when={panel() === "map"}>
                <FieldMap
                  fr={fr()}
                  game={game()}
                  focusBresme={bresmeFocus()}
                  onStory={() => switchTab("story")}
                  onPlay={() => choose("play")}
                  send={(field) => send({ field })}
                  onCrossing={() => {
                    fieldY = window.scrollY
                    setRoadOpen(true)
                    window.scrollTo(0, 0)
                  }}
                />
              </Show>
              <span class="quiet-status" role="status">
                <Show when={panel() === "story"}>
                  {offer("restore")?.enabled
                    ? text("Ready to restore the Studio", "Restauration disponible")
                    : offer("recruit")?.enabled
                      ? text("Ready to welcome survivors", "Tu peux accueillir les survivants")
                      : ""}
                </Show>
              </span>
              <Show when={options().length}>
                <div class="choices">
                  <Index each={options()}>{(id, i) => <ActionButton id={id()} first={i === 0} />}</Index>
                </div>
              </Show>
              <Show when={panel() !== "story"}>
                <button class="plain back-story" onClick={() => switchTab("story")}>
                  <Icon name="back" size={16} /> {text("Back to story", "Retour au récit")}
                </button>
              </Show>
            </div>
            <div class="performance">
              <Show
                when={offer("play")}
                fallback={
                  <div class="away">
                    <Icon name="route" />
                    {text("Away from the Studio", "Loin du Studio")} · {text("Cargo", "Butin")} +{c().cargo}
                  </div>
                }
              >
                <button
                  class="play"
                  classList={{
                    lead: panel() === "story" && !!(openingWait("restore") || openingWait("recruit")),
                  }}
                  disabled={!offer("play")?.enabled}
                  data-action="play"
                  onClick={() => choose("play")}
                >
                  <span class="pulse-icon">
                    <Icon name="bass" size={21} />
                  </span>
                  {label("play")}
                  <em>{c().cooldown > 0 ? Math.ceil(c().cooldown) + "s" : phraseGain()}</em>
                  <span class="fill" style={{ width: 100 - (c().cooldown / 12) * 100 + "%" }} />
                </button>
              </Show>
              <button class="policy" onClick={() => switchTab("orders")}>
                <Icon name="orders" size={15} />
                {text("Offline", "Hors ligne")} · {label(c().orders)} <Icon name="arrow" size={14} />
              </button>
            </div>
          </aside>
        </div>
        <Show when={menu()}>
          <Prompt close={closeMenu}>
            <div class="menu-title">
              <h2>{text("Explore", "Explorer")}</h2>
              <button onClick={closeMenu} aria-label={text("Close", "Fermer")}>
                <Icon name="close" />
              </button>
            </div>
            <div class="mobile-menu">
              <Doors detailed />
              <button onClick={() => switchTab("orders")} data-menu="orders">
                <Icon name="orders" />
                <span>
                  {text("Offline orders", "Ordres hors ligne")}
                  <small>{label(c().orders)}</small>
                </span>
                <Icon name="arrow" />
              </button>
              <details class="stores">
                <summary>{text("Reserves and rates", "Réserves et production")}</summary>
                <div>
                  {text("Bassline", "Basses")} · {game().resources.bassline.toFixed(1)} /{" "}
                  {game().resources.basslineCap} · {signed(+bassRate().toFixed(2))}/s
                </div>
                <div>
                  {text("Chorus", "Chœur")} · {game().resources.chorus.toFixed(1)} /{" "}
                  {game().resources.chorusCap} · {signed(+chorusRate().toFixed(2))}/s
                </div>
                <div>
                  {text("Harmonics", "Harmoniques")} · {game().resources.harmonics.toFixed(1)} /{" "}
                  {game().resources.harmonicsCap} ·{" "}
                  {signed(
                    +(
                      game().power.harmonicsGenerationPerSecond * game().power.harmonicsOutputMultiplier
                    ).toFixed(2),
                  )}
                  /s
                </div>
              </details>
              <div class="menu-tally">
                <span>
                  {text("Residents", "Habitants")}{" "}
                  <b>{game().base.occupantCount + c().town.residents.length}</b>
                </span>
                <span>
                  {text("Memories", "Souvenirs")} <b>{c().memory}</b>
                </span>
              </div>
              <div class="menu-tally">
                <span>{campaign.saved() ? text("Saved here", "Sauvé ici") : "…"}</span>
                <a href="./">{text("Title screen", "Accueil")}</a>
              </div>
            </div>
          </Prompt>
        </Show>
        <Show when={place()} keyed>
          <div class="passage">
            <button
              class="leave"
              onClick={() => enter()}
              aria-label={text("Back to ", "Retour à ") + tabs()[panels.indexOf(panel())]}
            >
              <Icon name="back" />
              <span>{tabs()[panels.indexOf(panel())]}</span>
            </button>
            <h1 class="place-name">{names()[place()!]}</h1>
            <button data-switch aria-haspopup="dialog" aria-expanded={menu()} onClick={() => showMenu(true)}>
              <Icon name="more" size={18} />
              {text("More", "Plus")}
            </button>
            <Doors />
            <button
              class="passage-orders"
              onClick={() => {
                enter()
                switchTab("orders")
              }}
            >
              <Icon name="orders" size={16} /> {label(c().orders)}
            </button>
          </div>
          <section class="expanse">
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
                    <RegionPanel game={game()} fr={fr()} send={(region) => send({ region })} />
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
      classList={{ downbeat: step() >= 0 && step() % 4 === 0, offbeat: step() >= 0 && step() % 4 === 1 }}
      lang={fr() ? "fr" : "en"}
    >
      <Show when={campaign.error()}>
        <div role="alert">{campaign.error()}</div>
      </Show>
      <Show when={campaign.snapshot()} fallback={<div class="loading">◇ &nbsp; Studio Echo</div>}>
        <Show when={roadShown()}>
          <CrossingMap
            trip={c().crossing}
            hexes={game().hexes}
            survival={game().heroSurvival}
            access={game().bresmeAccess}
            fr={fr()}
            toggleLanguage={toggleLanguage}
            sound={sound()}
            toggleSound={toggleSound}
            move={(crossing) => send({ crossing })}
            close={closeRoad}
          />
        </Show>
        <Show when={!c().crossing?.active}>
          <Studio />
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
    </main>
  )
}

export function mountChapter() {
  document.title = "Aedventure · The First Resonance"
  render(Chapter, document.getElementById("app")!)
}
