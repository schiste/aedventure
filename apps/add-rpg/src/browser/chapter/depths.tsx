import { For, Index, Show, createSignal } from "solid-js"
import {
  DEPTHS_NOTES,
  DEPTHS_RELICS,
  DEPTHS_REPORT,
  DEPTHS_ROUTES,
  DEPTHS_TILES,
  type DepthsCommand,
  type DepthsGear,
  type DepthsRoute,
  type DepthsRun,
  type DepthsTile,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import { DepthsMark } from "./depths-art"
import "./depths.css"

type Props = {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: DepthsCommand) => void
}

const routes = Object.keys(DEPTHS_ROUTES) as DepthsRoute[]
const relics = Object.keys(DEPTHS_RELICS) as DepthsGear[]
const legend = ["fork", "gate", "cache", "trap", "spring"] as const
const number = (n: number) => String(n).padStart(2, "0")

function Entrance(props: Props) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const chapter = () => props.game.chapter!
  const d = () => chapter().depths
  const here = () =>
    ["departure", "retreat", "home"].includes(chapter().scene) &&
    props.game.roster.heroAssigned &&
    props.game.heroSurvival.location === "studio" &&
    !props.game.activeCombat
  const ready = () => here() && props.game.bresmeAccess?.travelReady
  const [inventory, toggleInventory] = createSignal(false)
  const relic = (id: DepthsGear) => t(...DEPTHS_RELICS[id].name)
  const effect = (id: DepthsGear, rank = d().relics[id]) =>
    "+" + rank + " " + (id === "flask" && rank === 1 ? t("tonic", "tonique") : t(...DEPTHS_RELICS[id].effect))
  return (
    <div class="depths-entrance">
      <header>
        <div class="depths-caption">
          <Icon name="route" />
          {t("Bresme caves · Side route", "Grottes de la Bresme · Détour")}
        </div>
        <h2>{t("The drowned bells", "Les cloches noyées")}</h2>
        <p aria-live="polite">
          {t(...DEPTHS_REPORT[d().result])}
          <Show when={d().lastPrize}>
            {(item) => (
              <>
                {" "}
                +{d().lastHaul} {t("memories", "souvenirs")} · {relic(item())} {d().relics[item()]} / 3
              </>
            )}
          </Show>
        </p>
        <Show when={d().lastPrize}>
          {(item) => (
            <Show
              when={d().equipped !== item()}
              fallback={
                <small class="depths-worn">
                  <Icon name="save" size={15} />
                  {t("Equipped", "Équipé")} · {effect(item())}
                </small>
              }
            >
              <button
                type="button"
                class="depths-equip"
                data-depths="equip"
                disabled={!here()}
                aria-label={t("Equip ", "Équiper ") + relic(item()) + " · " + effect(item())}
                onClick={() => props.send({ equip: item() })}
              >
                <DepthsMark name={item()} size={20} /> {t("Equip", "Équiper")} · {effect(item())}
              </button>
            </Show>
          )}
        </Show>
      </header>
      <div class="depths-lists">
        <section>
          <div class="depths-caption">
            {ready()
              ? t("Choose your descent", "Choisis ta descente")
              : t("Descent locked", "Descente verrouillée")}
          </div>
          <p class="depths-rule">
            {ready()
              ? t("Retreat or defeat loses your haul.", "En cas de fuite ou de défaite, tu perds le butin.")
              : here()
                ? t(
                    "Protect the first three hexes on the Bresme road. Rest at the Studio if you need to recover.",
                    "Protège les trois premières cases de la route de la Bresme. Au besoin, repose-toi au Studio.",
                  )
                : t(
                    "Welcome the crew and return to Studio Echo before entering.",
                    "Accueille l’équipe et rentre au Studio pour entrer.",
                  )}
          </p>
          <For each={routes}>
            {(id) => {
              const route = DEPTHS_ROUTES[id]
              const open = () => d().clears >= route.clears
              return (
                <button
                  class="depths-row"
                  data-depths={id}
                  title={t(...route.short)}
                  disabled={!ready() || !open()}
                  onClick={() => props.send({ enter: id })}
                >
                  <DepthsMark name={route.prize} size={29} />
                  <span>
                    <strong>{t(...route.title)}</strong>
                    <small>
                      {open()
                        ? d().relics[route.prize] === 3
                          ? relic(route.prize) + " · " + t("Max rank", "Rang max.")
                          : relic(route.prize) + " · " + effect(route.prize, d().relics[route.prize] + 1)
                        : t(
                            `Clear ${route.clears} floor${route.clears > 1 ? "s" : ""} to unlock`,
                            `Termine ${route.clears} niveau${route.clears > 1 ? "x" : ""} pour débloquer`,
                          )}
                    </small>
                  </span>
                  <Show
                    when={open()}
                    fallback={
                      <span>
                        {d().clears}/{route.clears}
                      </span>
                    }
                  >
                    <Show when={ready()}>
                      <Icon name="arrow" />
                    </Show>
                  </Show>
                </button>
              )
            }}
          </For>
        </section>
        <section>
          <div class="depths-caption depths-wide">{t("Equip one relic", "Équipe une relique")}</div>
          <button
            type="button"
            class="depths-pocket"
            aria-expanded={inventory()}
            onClick={() => toggleInventory(!inventory())}
          >
            <DepthsMark name={d().equipped ?? "mallet"} size={20} />
            <span>
              {t("Relics", "Reliques")} ·{" "}
              {d().equipped
                ? relic(d().equipped!) + " · " + effect(d().equipped!)
                : t("None equipped", "Aucune équipée")}
            </span>
            <Icon name="arrow" size={16} />
          </button>
          <div class="depths-loadout" classList={{ "is-shown": inventory() }}>
            <For each={relics}>
              {(id) => {
                const rank = () => d().relics[id]
                const active = () => d().equipped === id
                return (
                  <button
                    class="depths-row"
                    data-gear={id}
                    disabled={!here() || !rank()}
                    aria-pressed={active()}
                    onClick={() => props.send({ equip: id })}
                  >
                    <DepthsMark name={id} size={27} />
                    <span>
                      <strong>{relic(id)}</strong>
                      <small>
                        {rank()
                          ? `+${rank()} ${t(...DEPTHS_RELICS[id].effect)} · ${rank()}/3`
                          : t("Bring home a haul from ", "Rapporte un butin de ") +
                            t(...DEPTHS_ROUTES[routes.find((r) => DEPTHS_ROUTES[r].prize === id)!].title)}
                      </small>
                    </span>
                    <Show when={active()}>
                      <Icon name="save" />
                    </Show>
                  </button>
                )
              }}
            </For>
          </div>
        </section>
        <div class="depths-record">
          <Icon name="memory" size={16} /> {t("Cleared", "Terminés")} {d().clears} ·{" "}
          {t("Best depth", "Record")} {d().best}
        </div>
      </div>
    </div>
  )
}

type ExpeditionProps = Props & { run: DepthsRun }

function Board(props: ExpeditionProps & { message: string }) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const tileName = (tile: DepthsTile) => t(...DEPTHS_TILES[tile])
  const manual = () => !r().fight && !r().auto && r().note !== "clear"
  const directions: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }
  function navigate(e: KeyboardEvent) {
    const delta = directions[e.key]
    if (!delta || !manual()) return
    e.preventDefault()
    const pos = r().position
    if ((delta === 1 && pos % 9 === 8) || (delta === -1 && pos % 9 === 0)) return
    const to = pos + delta
    if (r().seen[to] && r().board[to] !== "wall") props.send({ move: to })
  }
  return (
    <section class="depths-chart">
      <header class="depths-heading">
        <div class="depths-caption">
          {t("Depth", "Niveau")} {number(r().depth)}
          <span>№ {r().seed.toString(16).padStart(8, "0")}</span>
        </div>
        <h2 class="depths-name">{t(...DEPTHS_ROUTES[r().route].title)}</h2>
        <Show when={r().fight}>
          <p class="depths-beat" aria-live="polite">
            {props.message}
          </p>
        </Show>
        <h2 class="depths-aim">
          <DepthsMark name={r().fork ? "gate" : "fork"} size={20} />
          {r().fork ? t("Face the warden", "Affronte le gardien") : t("Find the fork", "Trouve le diapason")}
        </h2>
      </header>
      <div
        class="depths-board"
        role="group"
        tabindex={manual() ? 0 : -1}
        onKeyDown={navigate}
        aria-label={t(
          "Cave floor. Use arrow keys or choose a lit tile.",
          "Galerie. Utilise les flèches ou choisis une dalle éclairée.",
        )}
      >
        <Index each={r().board}>
          {(tile, i) => {
            const seen = () => r().seen[i]
            const hero = () => r().position === i
            const signal = () => tile() === "fork" || tile() === "gate"
            const name = () => (hero() ? t("Hero", "Héros") : tileName(tile()))
            const icon = () => {
              const kind = tile()
              return kind === "wall" || kind === "floor" || kind === "open" ? null : kind
            }
            return (
              <button
                type="button"
                class="depths-cell"
                classList={{
                  "is-stone": seen() && tile() !== "wall",
                  "is-wall": seen() && tile() === "wall",
                  "is-hero": hero(),
                  "is-ping": !seen() && signal(),
                  "is-foe": ["rat", "bat", "trap", "gate"].includes(tile()),
                }}
                disabled={!manual() || !seen() || tile() === "wall" || hero()}
                tabindex={tile() === "floor" ? -1 : undefined}
                title={seen() || signal() ? name() : undefined}
                aria-label={
                  seen() || signal()
                    ? name() + " · " + ((i % 9) + 1) + ", " + (Math.floor(i / 9) + 1)
                    : undefined
                }
                aria-hidden={!seen() && !signal()}
                data-cell={i}
                onClick={(event) => {
                  event.currentTarget.parentElement?.focus({ preventScroll: true })
                  props.send({ move: i })
                }}
              >
                <Show when={!hero() && (seen() || signal())}>
                  <Show
                    when={icon()}
                    fallback={
                      <Show when={r().trail[i]}>
                        <DepthsMark name="trail" />
                      </Show>
                    }
                  >
                    {(name) => <DepthsMark name={name()} />}
                  </Show>
                </Show>
              </button>
            )
          }}
        </Index>
        <span
          class="depths-piece"
          style={{
            transform: `translate(${(r().position % 9) * 100}%,${Math.floor(r().position / 9) * 100}%)`,
          }}
        >
          <DepthsMark name="hero" />
        </span>
      </div>
      <div class="depths-key">
        <For each={legend}>
          {(id) => (
            <span>
              <DepthsMark name={id} size={16} />
              {tileName(id)}
              {id === "trap" ? " −" + (r().depth + 2) : id === "spring" ? " +10" : ""}
            </span>
          )}
        </For>
      </div>
    </section>
  )
}

// Match Run::technique and Run::turn. The worker resolves the turn, including
// the focus cap and the cancellation of a defeated foe’s counterattack.
function Technique(props: {
  action: "strike" | "guard" | "burst"
  run: DepthsRun
  incoming: number
  fr: boolean
  send: Props["send"]
}) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const parry = props.action === "guard"
  const burst = props.action === "burst"
  const full = () => props.run.focus === 3
  const disabled = () => (parry && full()) || (burst && !full())
  const damage = () => (parry ? 1 : burst ? props.run.attack * 3 + 2 : props.run.attack)
  const finish = () => damage() >= props.run.fight!.hp
  const cost = () => (finish() ? 0 : Math.max(0, props.incoming - (parry ? 8 : 0)))
  const danger = () => cost() >= props.run.hp
  const focus = () => {
    if (burst) return full() ? t("−3 focus", "−3 élan") : t("Needs 3 focus", "3 élan requis")
    if (full()) return parry ? t("Focus full", "Élan max.") : ""
    return "+" + Math.min(parry ? 2 : 1, 3 - props.run.focus) + t(" focus", " élan")
  }
  const result = () => {
    if (finish()) return t("Finisher", "Coup fatal")
    if (danger()) return t("Defeat", "Défaite")
    if (cost() === 0) return t("No HP lost", "Aucune perte")
    return "−" + cost() + t(" HP", " PV")
  }
  return (
    <button
      class="depths-btn"
      classList={{ "is-lethal": !disabled() && finish(), "is-risk": !disabled() && danger() }}
      data-depths={props.action}
      disabled={disabled()}
      onClick={() => props.send(props.action)}
    >
      {burst ? "Crescendo" : parry ? t("Parry", "Parade") : t("Strike", "Frappe")}
      <small>
        {damage()} {t("damage", damage() === 1 ? "dégât" : "dégâts")}
        <Show when={focus()}> · {focus()}</Show>
      </small>
      <Show when={!disabled()}>
        <strong classList={{ "has-cost": cost() > 0 }}>{result()}</strong>
      </Show>
    </button>
  )
}

function Expedition(props: ExpeditionProps) {
  const r = () => props.run
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const d = () => props.game.chapter!.depths
  const armor = () => (d().equipped === "cloak" ? d().relics.cloak : 0)
  const [leaving, confirm] = createSignal(false)
  const send = (cmd: DepthsCommand) => {
    confirm(false)
    props.send(cmd)
  }
  const note = () => {
    const note = r().note
    const text = note === "arrive" ? t(...DEPTHS_ROUTES[r().route].opening) : t(...DEPTHS_NOTES[note])
    if (note === "trap") return text + ` −${r().taken} ${t("HP", "PV")}`
    if (["strike", "guard", "burst"].includes(note))
      return (
        text +
        t(
          ` · dealt ${r().dealt}, took ${r().taken}.`,
          ` · ${r().dealt} infligé${r().dealt > 1 ? "s" : ""}, ${r().taken} subi${r().taken > 1 ? "s" : ""}.`,
        )
      )
    return text
  }
  return (
    <div
      class="depths-run"
      classList={{ "is-fighting": !!r().fight, "is-cleared": r().note === "clear", "is-auto": r().auto }}
    >
      <Board {...props} message={note()} send={send} />
      <section class="depths-journal">
        <div class="depths-status">
          <span>
            <DepthsMark name="hero" size={20} /> <span class="depths-wide">{t("Hero", "Héros")}</span>
          </span>
          <span>
            {r().hp} / {r().maxHp} {t("HP", "PV")}
          </span>
        </div>
        <div class="depths-meter">
          <i style={{ width: (100 * r().hp) / r().maxHp + "%" }} />
        </div>
        <div class="depths-stats">
          <span role="img" aria-label={t("Memories", "Souvenirs") + " " + r().haul}>
            <Icon name="memory" size={16} />
            {r().haul}
          </span>
          <span>
            <Show
              when={r().fight || r().auto}
              fallback={
                <>
                  <DepthsMark name="fork" size={17} />
                  <span role="img" aria-label={t(...DEPTHS_TILES.fork) + (r().fork ? " 1/1" : " 0/1")}>
                    {r().fork ? "1/1" : "0/1"}
                  </span>
                </>
              }
            >
              <DepthsMark name="flask" size={17} />
              <span role="img" aria-label={t("Tonics", "Toniques") + " " + r().tonics}>
                {r().tonics}
              </span>
            </Show>
          </span>
          <span>
            {t("Focus", "Élan")} {r().focus}/3
          </span>
        </div>
        <Show
          when={r().note !== "clear"}
          fallback={
            <div class="depths-finish">
              <h2>{t("The gate opens", "La porte s’ouvre")}</h2>
              <p>{note()}</p>
              <button class="depths-btn is-primary" data-depths="bank" onClick={() => send("bank")}>
                <Icon name="memory" />
                <span>
                  {t("Bank", "Rapporter")} {r().haul} {t("memories", "souvenirs")}
                  <small>
                    {t(...DEPTHS_RELICS[r().prize].name)} · {t("rank", "rang")}{" "}
                    {Math.min(3, d().relics[r().prize] + r().depth)}/3
                  </small>
                </span>
              </button>
              <p class="depths-risk">
                {t(
                  "Next floor +1 attack, +10 HP, richer loot. Stronger foes. Defeat costs the pack and leaves a permanent Echo Scar.",
                  "Plus bas, +1 en attaque, +10 PV, plus de butin. Ennemis renforcés. Défaite = perte du butin et cicatrice d’écho permanente.",
                )}
              </p>
              <button class="depths-btn is-risk" data-depths="deeper" onClick={() => send("deeper")}>
                <Icon name="warning" />
                {t("Risk the pack", "Risquer la besace")} · {t("Depth", "Niveau")} {r().depth + 1}
              </button>
            </div>
          }
        >
          <Show
            when={r().fight}
            fallback={
              <div class="depths-goal">
                <h2>
                  {r().fork
                    ? t("Face the warden", "Affronte le gardien")
                    : t("Find the fork", "Trouve le diapason")}
                </h2>
                <Show when={!r().auto}>
                  <p>
                    {t("Choose a lit stone.", "Choisis une dalle éclairée.")}
                    <span class="depths-wide">
                      {t(
                        " Short detours avoid visible snares when possible.",
                        " Un court détour peut éviter un piège visible.",
                      )}
                    </span>
                  </p>
                </Show>
              </div>
            }
          >
            {(fight) => (
              <div class="depths-enemy">
                <div class="depths-status">
                  <span>
                    <DepthsMark name={fight().kind} /> {t(...DEPTHS_TILES[fight().kind])}
                  </span>
                  <span>
                    {fight().hp} / {fight().maxHp}
                  </span>
                </div>
                <div class="depths-meter">
                  <i style={{ width: (100 * fight().hp) / fight().maxHp + "%" }} />
                </div>
                <p classList={{ "depths-lethal": fight().incoming - armor() >= r().hp }}>
                  {t("Turn", "Tour")} {fight().round + 1} · {t("Incoming", "Dégâts prévus")}{" "}
                  {Math.max(0, fight().incoming - armor())}
                  <Show when={armor() > 0}>
                    <span class="depths-block">
                      {" "}
                      · {t("Armour", "Armure")} {armor()}
                    </span>
                  </Show>
                </p>
                <Show when={!r().auto}>
                  <div class="depths-attacks">
                    <For each={["strike", "guard", "burst"] as const}>
                      {(action) => (
                        <Technique
                          action={action}
                          run={r()}
                          incoming={Math.max(0, fight().incoming - armor())}
                          fr={props.fr}
                          send={send}
                        />
                      )}
                    </For>
                  </div>
                </Show>
              </div>
            )}
          </Show>
          <p
            class="depths-note"
            classList={{
              "depths-wide": r().note === "arrive" || r().note === "ambush" || r().note === "sound",
            }}
            aria-live="polite"
          >
            {note()}
          </p>
          <Show when={r().auto}>
            <p class="depths-auto" role="status">
              {t("Auto stops at the gate and pauses offline.", "Arrêt à la porte. Pause hors ligne.")}
            </p>
          </Show>
          <div class="depths-controls">
            <button
              class="depths-btn"
              classList={{ "is-primary": r().auto || !r().fight }}
              aria-pressed={r().auto}
              data-depths="auto"
              onClick={() => send(r().auto ? "manual" : "auto")}
            >
              <Icon name={r().auto ? "hero" : "route"} size={17} />
              {r().auto ? t("Manual", "Manuel") : t("Auto floor", "Auto")}
            </button>
            <Show when={!r().fight && !r().auto && !r().seen.every(Boolean)}>
              <button
                class="depths-btn"
                data-depths="sound"
                disabled={props.game.resources.chorus < 3}
                onClick={() => send("sound")}
              >
                <Icon name="chorus" size={18} />
                {t("Map · 3 Chorus", "Carte · 3 Chœur")}
              </button>
            </Show>
            <Show when={!r().auto && r().hp < r().maxHp && r().tonics > 0}>
              <button class="depths-btn" data-depths="heal" onClick={() => send("heal")}>
                <DepthsMark name="flask" size={17} />
                {t("Heal", "Soin")} +{Math.min(14, r().maxHp - r().hp)} {t("HP", "PV")}
              </button>
            </Show>
            <Show
              when={leaving()}
              fallback={
                <button
                  class="depths-withdraw"
                  data-depths="withdraw"
                  onClick={() => {
                    if (r().auto) send("manual")
                    confirm(true)
                  }}
                >
                  <Icon name="back" size={15} />
                  {t("Withdraw", "Fuir")}
                </button>
              }
            >
              <div class="depths-confirm">
                <button
                  class="depths-withdraw"
                  data-depths="confirm-withdraw"
                  onClick={() => send("withdraw")}
                >
                  {t("Leave pack behind", "Abandonner la besace")}
                </button>
                <button class="depths-withdraw" data-depths="stay" onClick={() => confirm(false)}>
                  {t("Stay", "Rester")}
                </button>
              </div>
            </Show>
          </div>
        </Show>
      </section>
    </div>
  )
}

export function DepthsPanel(props: Props) {
  return (
    <div class="depths">
      <Show when={props.game.chapter?.depths.run} fallback={<Entrance {...props} />}>
        {(run) => <Expedition {...props} run={run()} />}
      </Show>
    </div>
  )
}
