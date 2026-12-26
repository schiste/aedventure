import { createSignal, createMemo, Index, onCleanup, onMount, Show, type JSX } from "solid-js"
import { render } from "solid-js/web"
import {
  CHAPTER_ACTIONS,
  CHAPTER_SCENES,
  chapterHints,
  chapterNotes,
  type ChapterAction,
  type ChapterOffer,
} from "@aedventure/add-runtime-client"
import { useCampaign } from "./campaign"
import { Icon, type Glyph } from "./glyph"
import { FieldMap } from "./map"
import { score } from "./sound"
import { ART } from "./art"
import "./style.css"

const panels = ["story", "studio", "orders", "map"] as const
type Panel = (typeof panels)[number]
const groups: Record<Panel, ChapterAction[]> = {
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
  orders: ["watch", "gather", "patrol"],
  map: [],
}
const pad = (n: number) => String(n).padStart(2, "0")
const duration = (s: number) =>
  s >= 3600
    ? Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m"
    : s >= 60
      ? Math.floor(s / 60) + "m " + Math.floor(s % 60) + "s"
      : Math.floor(s) + "s"

function Prompt(props: { close: () => void; children: JSX.Element }) {
  let dialog!: HTMLDialogElement
  onMount(() => dialog.showModal())
  onCleanup(() => dialog.close())
  return (
    <dialog class="report" ref={dialog} onCancel={props.close}>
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
  const music = score(() => ({ game: game(), panel: panel() }))
  onCleanup(music.stop)
  const text = (en: string, french: string) => (fr() ? french : en)
  const label = (id: ChapterAction) => text(...CHAPTER_ACTIONS[id])
  const tabs = () => [
    text("Story", "Récit"),
    text("Studio", "Studio"),
    text("Orders", "Ordres"),
    text("Map", "Carte"),
  ]
  const council = () => c().scene === "council"
  const art = () => ART[council() ? "council" : scene().place]
  const cave = () => scene().place === "bresme"
  const bubble = () => game().bubble
  const offer = (id: ChapterAction) => game().chapterActions?.find((o) => o.action === id)
  const switchTab = (next: Panel) => {
    arm(false)
    select(next)
    document.querySelector(".paper")?.scrollTo(0, 0)
    if (matchMedia("(max-width: 760px)").matches)
      document.querySelector(".console")?.scrollIntoView({ block: "nearest" })
  }
  const choose = (action: ChapterAction) => {
    if (!offer(action)?.enabled) return
    if (action === "tune" && !confirm()) {
      arm(true)
      return
    }
    arm(false)
    campaign.choose(action)
    music.accent(action)
    if (action === "play") {
      beat(true)
      setTimeout(() => beat(false), 950)
    }
    if (action === "flywheel") switchTab("orders")
    else if (groups.story.includes(action)) document.querySelector(".paper")?.scrollTo(0, 0)
  }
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
  const ActionButton = (props: { id: ChapterAction; first?: boolean }) => {
    const id = () => props.id
    const risk = () => id() === "descend" || id() === "seize"
    const details = () => {
      const current = offer(id())
      return current ? [price(current), chapterHints(c(), text)[id()]].filter(Boolean).join(" · ") : ""
    }
    return (
      <Show when={!!offer(id())}>
        <button
          class="action"
          data-action={id()}
          classList={{ gold: !!props.first, risky: risk() }}
          disabled={!offer(id())?.enabled}
          onClick={() => choose(id())}
        >
          <span>
            <strong>{label(id())}</strong>
            <Show when={details()}>
              <small>{details()}</small>
            </Show>
          </span>
          <Icon name={risk() ? "warning" : "arrow"} size={21} />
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
  const Band = (p: { icon: Glyph; name: string; amount: number; cap: number; rate: number }) => (
    <div class={"band " + p.icon}>
      <Icon name={p.icon} size={25} />
      <div>
        <small>{p.name}</small>
        <div class="readout">
          <b>{p.amount.toFixed(1)}</b>
          <span> / {p.cap}</span>
          <em>
            {p.rate >= 0 ? "+" : ""}
            {p.rate.toFixed(2)}/s
          </em>
        </div>
        <div class="track">
          <i style={{ width: (p.amount / p.cap) * 100 + "%" }} />
        </div>
      </div>
    </div>
  )

  const Story = () => (
    <>
      <div class="eyebrow">
        <Icon name="story" size={17} />
        {text("Chapter I", "Chapitre I")} · {text("The First Resonance", "La première résonance")}
      </div>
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
      <p class="prose">{text(...scene().text)}</p>
      <Index each={chapterNotes(c(), text)}>{(note) => <p class="note">{note()}</p>}</Index>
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

  const Orders = () => (
    <>
      <div class="eyebrow">{text("Offline strategy", "Stratégie hors ligne")}</div>
      <h2>{label(c().orders)}</h2>
      <p>
        {text(
          "Fights and story choices wait for you. Watch earns 25% of production for up to 3 minutes.",
          "Combats et choix attendent ton retour. La veille rapporte 25 % de la production pendant 3 minutes au maximum.",
        )}
      </p>
      <p>
        {text(
          "Gather runs at 65% for up to an hour. It never spends your reserves.",
          "La collecte tourne à 65 % pendant une heure au maximum, sans toucher à tes réserves.",
        )}
      </p>
      <Show when={!c().automation}>
        <p class="note">
          {text(
            "Fit the Studio flywheel to unlock Gather.",
            "Installe le volant au Studio pour débloquer la collecte.",
          )}
        </p>
      </Show>
      <p class="warn">
        {text(
          "Patrols require the flywheel and a recovered memory. Earn 85% for up to 8 hours. Every 90 production seconds, trade 8 Bassline above reserve for a memory. Spending may shrink the Bubble.",
          "Patrouilles après le volant et un premier souvenir. 85 % pendant 8 heures. Toutes les 90 secondes de production, 8 Basses au-delà de la réserve donnent un souvenir. La Bulle peut rétrécir.",
        )}
      </p>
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
    </>
  )

  return (
    <main class="campaign" lang={fr() ? "fr" : "en"}>
      <Show when={campaign.error()}>
        <div role="alert">{campaign.error()}</div>
      </Show>
      <Show when={campaign.snapshot()} fallback={<div class="loading">◇ &nbsp; Studio Echo</div>}>
        <header class="hud">
          <a class="brand" href="./" aria-label={text("Return to title", "Retour à l’accueil")}>
            <Icon name="crystal" size={34} />
            <span>Aedventure</span>
          </a>
          <div class="bands">
            <Band
              icon="bass"
              name={text("Bassline", "Basses")}
              amount={game().resources.bassline}
              cap={game().resources.basslineCap}
              rate={game().power.basslineGenerationPerSecond * game().power.basslineOutputMultiplier}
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
              onClick={() => {
                if (sound()) music.stop()
                else music.start()
                enable(!sound())
              }}
            >
              <Icon name={sound() ? "sound" : "muted"} />
            </button>
          </div>
        </header>
        <div
          class="world"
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
                {cave() ? text("Expedition", "Expédition") : text("Home settlement", "Village d’origine")}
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
            <div class="bottom">
              <button class="reach" onClick={() => switchTab("map")}>
                <span class="dial" style={{ "--reach": bubble().frontierProgress * 360 + "deg" }}>
                  <Icon name="bubble" size={28} />
                </span>
                <span>
                  <small>{text("Bubble reach", "Portée de la Bulle")}</small>
                  <strong>
                    {bubble().reachFromBase} / 6 {text("rings", "anneaux")}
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
              <button class="cast" onClick={() => switchTab("studio")}>
                <Icon name="hero" size={24} />
                <span>
                  <small>{text("People", "Habitants")}</small>
                  <strong>{game().base.occupantCount}</strong>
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
          </section>

          <aside class="console">
            <nav aria-label={text("Campaign", "Campagne")}>
              {panels.map((id, i) => (
                <button data-tab={id} aria-pressed={panel() === id} onClick={() => switchTab(id)}>
                  <Icon name={id} size={22} />
                  {tabs()[i]}
                </button>
              ))}
            </nav>
            <div class="paper">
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
                <FieldMap fr={fr()} game={game()} />
              </Show>
              <div class="choices">
                <Index each={options()}>{(id, i) => <ActionButton id={id()} first={i === 0} />}</Index>
              </div>
              <Show when={panel() !== "story"}>
                <button class="plain" onClick={() => switchTab("story")}>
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
                  disabled={!offer("play")?.enabled}
                  data-action="play"
                  onClick={() => choose("play")}
                >
                  <span class="pulse-icon">
                    <Icon name="bass" size={21} />
                  </span>
                  {label("play")}
                  <em>
                    {c().cooldown > 0
                      ? Math.ceil(c().cooldown) + "s"
                      : game().resources.bassline >= game().resources.basslineCap
                        ? text("Full", "Plein")
                        : "+4"}
                  </em>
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
        <Show when={confirm()}>
          <Prompt close={() => arm(false)}>
            <h2>{label("tune")}?</h2>
            <p class="warn">
              {text(
                "Releases the crew and resets stores, buildings and orders. Keep your Hero’s XP, memories and decisions. Every 2 memories add an output level (max 10).",
                "Départ de l’équipe, perte des stocks, des bâtiments et des ordres. Garde l’XP, les souvenirs et les choix. +1 niveau par paire de souvenirs (max. 10).",
              )}
            </p>
            <button class="action gold" data-action="confirm-tune" onClick={() => choose("tune")}>
              {text("Confirm retuning", "Confirmer l’accord")}
            </button>
            <button class="plain" onClick={() => arm(false)}>
              {text("Cancel", "Annuler")}
            </button>
          </Prompt>
        </Show>
        <Show when={campaign.report()}>
          <Prompt close={campaign.dismiss}>
            <div class="eyebrow">
              {label(c().orders)} · {duration(campaign.returnTime())}
            </div>
            <h2>{text("While you were away", "En ton absence")}</h2>
            <p>
              {duration(c().lastOffline)}{" "}
              {text(
                "of production credited. Your Hero waited for you.",
                "de production créditées. Ton héros a attendu ton retour.",
              )}
            </p>
            <p>
              {text("Patrol memories", "Souvenirs de patrouille")} +{c().lastPatrols}
            </p>
            <button autofocus class="action gold" onClick={campaign.dismiss}>
              {text("Continue", "Continuer")}
              <Icon name="arrow" />
            </button>
          </Prompt>
        </Show>
      </Show>
    </main>
  )
}

document.title = "Aedventure · The First Resonance"
render(Chapter, document.getElementById("app")!)
