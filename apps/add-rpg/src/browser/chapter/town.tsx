import { createMemo, createSignal, Index, onCleanup, onMount, Show } from "solid-js"
import {
  REGION_PLACES,
  REGION_HOLDERS,
  TOWN_FAMILIES,
  TOWN_GOODS,
  TOWN_UNITS,
  TOWN_PETITIONS,
  TOWN_PLANS,
  TOWN_STATES,
  TOWN_TECH,
  type SimulationSnapshot,
  type TownBuilding,
  type TownCommand,
  type TownCost,
  type TownSite,
  type TownTech,
} from "@aedventure/add-runtime-client"
import { Engraving, YardLife, LOTS, Portrait } from "./town-art"
import painting from "./town.webp"
import "./town.css"

type Page = "yard" | "people" | "study" | "votes"
const pages: Page[] = ["yard", "people", "study", "votes"]
const provisions = ["food", "scrap", "gears", "supplies", "notes", "trust"] as const
const techs = Object.keys(TOWN_TECH) as TownTech[]
const lotName = (i: number) => "ABC"[Math.floor(i / 4)] + (1 + (i % 4))
const nameOf = (i: number, generation: number) => {
  const { names, family } = TOWN_FAMILIES[i]
  return names[(generation - 1) % names.length] + " " + family
}

export function TownPanel(props: {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: TownCommand) => void
}) {
  const t = () => props.game.chapter!.town
  const txt = (en: string, fr: string) => (props.fr ? fr : en)
  const copy = (pair: readonly [string, string]) => txt(...pair)
  // Keep the 44 px hit areas separate on a narrow painting. The rows
  // spread out while the lot IDs and their logical neighbours stay put.
  const narrow = matchMedia("(max-width: 580px), (max-width: 1000px) and (max-height: 480px)")
  const [compact, compactMode] = createSignal(narrow.matches)
  const onSize = () => compactMode(narrow.matches)
  narrow.addEventListener("change", onSize)
  onCleanup(() => narrow.removeEventListener("change", onSize))
  const row = (i: number) => (compact() ? 82 + 168 * Math.floor(i / 4) : LOTS[i][1])
  const [page, go] = createSignal<Page>("yard")
  const [selected, select] = createSignal(5)
  const [moving, move] = createSignal(false)
  const [destination, aim] = createSignal<number | null>(null)
  let root!: HTMLDivElement
  const [blueprint, plan] = createSignal<TownBuilding>("forge")
  const [danger, confirm] = createSignal<"remove" | "rebel" | null>(null)
  const site = () => t().sites[selected()]
  const name = (i: number) => nameOf(i, t().residents[i].generation)
  const worker = (lot: number) => t().residents.findIndex((p) => p.post === lot)
  const assigned = (i: number) => t().residents[i].post
  const label = (s: TownSite) => (s.kind ? copy(TOWN_PLANS[s.kind].title) : copy(TOWN_STATES[s.status]))
  // Mirror the paths drawn over the painting. Only the simulation may accept
  // a purchase and adjudicate the actual yield after Bubble changes.
  const adjacent = (a: number, b: number) =>
    Math.abs(a - b) === 4 || (Math.abs(a - b) === 1 && Math.floor(a / 4) === Math.floor(b / 4))
  const partnerAt = (kind: TownBuilding, i: number) =>
    t().sites.findIndex(
      (s, j) => adjacent(i, j) && s.status !== "exposed" && s.kind === TOWN_PLANS[kind].partner,
    )
  const aligned = (i: number) => t().sites[i].status === "empty" && partnerAt(blueprint(), i) !== -1
  const planning = () => site().status === "empty" && !moving()
  // Highlight exactly one neighbour. Extra duplicates do not stack.
  const partner = () =>
    planning()
      ? partnerAt(blueprint(), selected())
      : !moving() && site().linked && site().kind
        ? partnerAt(site().kind!, selected())
        : -1
  const address = (i: number) => lotName(i) + " " + label(t().sites[i])
  const ready = () => t().nextVote > 0 && t().shifts >= t().nextVote
  const unit = (key: keyof typeof TOWN_GOODS, amount = 1) =>
    copy((amount === 1 ? TOWN_UNITS : TOWN_GOODS)[key])
  const price = (cost: TownCost) =>
    (Object.keys(cost) as (keyof TownCost)[])
      .filter((k) => cost[k] > 0)
      .map((k) => cost[k] + " " + unit(k, cost[k]))
      .join(" · ")
  // A new worker snapshot can change eligibility while the panel stays open.
  // Read only the live quote. Rust validates the same command on receipt.
  const quotes = createMemo(() => new Map(t().quotes.map((q) => [JSON.stringify(q.command), q] as const)))
  const offer = (cmd: TownCommand) => quotes().get(JSON.stringify(cmd))
  // Help itself is free. The craft triggered by it still draws the recipe inputs.
  const inputs = (kind: TownBuilding) =>
    kind === "forge"
      ? txt("2 scrap", "2 ferrailles")
      : kind === "depot"
        ? txt("2 food & 1 gear", "2 vivres et 1 rouage")
        : ""
  const reset = () => {
    move(false)
    aim(null)
    confirm(null)
  }
  const focusLot = (i: number) => {
    const lot = root.querySelector<HTMLButtonElement>('[data-town-site="' + i + '"]')
    lot?.focus({ preventScroll: true })
    if (lot && lot.getBoundingClientRect().top < 96) window.scrollTo(0, 0)
  }
  const cancel = () => {
    const pending = danger()
    reset()
    if (pending)
      root.querySelector<HTMLButtonElement>(pending === "rebel" ? ".tw-risk" : ".tw-manage .tw-warn")?.focus()
    else focusLot(selected())
  }
  const escape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || (!moving() && !danger()) || document.querySelector("dialog[open]")) return
    e.stopPropagation()
    e.preventDefault()
    cancel()
  }
  onMount(() => window.addEventListener("keydown", escape, true))
  onCleanup(() => window.removeEventListener("keydown", escape, true))
  const change = (p: Page) => {
    reset()
    go(p)
  }
  const send = (cmd: TownCommand) => {
    confirm(null)
    props.send(cmd)
  }
  const choose = (i: number) => {
    if (moving() && i !== selected()) {
      aim(i)
      return
    }
    reset()
    select(i)
  }
  const toLot = (i: number) => {
    change("yard")
    select(i)
  }
  // Opening a plan never spends resources. Prefer an empty sheltered plot
  // next to a partner, and leave the final placement to the player.
  const suggest = (kind: TownBuilding) => {
    const target = t().sites.findIndex((s, i) => s.status === "empty" && partnerAt(kind, i) !== -1)
    return target === -1 ? t().sites.findIndex((s) => s.status === "empty") : target
  }
  const routeTo = (kind: TownBuilding) => {
    const existing = t().sites.findIndex((s) => s.kind === kind)
    if (existing !== -1) toLot(existing)
    else if (suggest(kind) !== -1) {
      plan(kind)
      toLot(suggest(kind))
    } else change("yard")
  }
  // Teach the first production chain on the yard itself, without committing
  // materials or overriding a vacancy, an interruption or a move in progress.
  const proposal = createMemo(() => {
    if (moving() || danger() || site()?.status !== "running") return
    const kind = (["forge", "depot"] as const).find((k) => !t().sites.some((s) => s.kind === k))
    if (!kind) return
    const lot = suggest(kind)
    if (lot !== -1) return { kind, lot, paired: partnerAt(kind, lot) !== -1 }
  })
  const Buy = (p: { cmd: TownCommand; title: string; description?: string; main?: boolean }) => {
    const current = () => offer(p.cmd)
    return (
      <Show when={current()}>
        {(q) => (
          <button
            class="tw-action"
            classList={{ "tw-primary": p.main }}
            disabled={!q().affordable}
            data-town-action={typeof p.cmd === "string" ? p.cmd : Object.keys(p.cmd)[0]}
            onClick={() => send(p.cmd)}
          >
            <span>
              <strong>{p.title}</strong>
              <Show when={p.description}>
                <small>{p.description}</small>
              </Show>
              <Show when={price(q().cost)}>
                <small class="tw-price">{price(q().cost)}</small>
              </Show>
            </span>
            <span aria-hidden="true">→</span>
          </button>
        )}
      </Show>
    )
  }
  const Stocks = () => (
    <details class="tw-ledger">
      <summary
        aria-label={[
          txt("View stores and prepare packs", "Voir les réserves et préparer les sacs"),
          ...provisions.map((k) => copy(TOWN_GOODS[k]) + " " + t()[k] + (k === "trust" ? "%" : "")),
        ].join(" · ")}
      >
        <div class="tw-stocks">
          <Index each={provisions}>
            {(key) => (
              <div class="tw-stock">
                <Engraving kind={key()} size={20} />
                <div>
                  <small>{copy(TOWN_GOODS[key()])}</small>
                  <strong>
                    {t()[key()]}
                    {key() === "trust" ? "%" : ""}
                  </strong>
                </div>
              </div>
            )}
          </Index>
        </div>
      </summary>
      <div class="tw-bins">
        <Index each={provisions}>
          {(key) => (
            <small>
              {copy(TOWN_GOODS[key()])}{" "}
              <strong>
                {t()[key()]} / {key() === "trust" ? 100 : key() === "supplies" ? 999 : 240}
              </strong>
            </small>
          )}
        </Index>
      </div>
      <Buy cmd="pack" title={txt("Pack by hand · +2 packs", "Préparer à la main · +2 sacs")} />
    </details>
  )
  const receding = () => props.game.bubble.targetRing < props.game.bubble.stabilizedRing
  const Clock = () => (
    <div class="tw-shift">
      <span>
        {txt("Shift", "Quart")} {t().shifts + 1}
      </span>
      <div>
        <i style={{ width: (100 * t().progress) / t().shiftSeconds + "%" }} />
      </div>
      <strong>{Math.ceil(t().shiftSeconds - t().progress)} s</strong>
      <span classList={{ "tw-warn": receding() }}>
        {txt("Bubble", "Bulle")} {props.game.bubble.reachFromBase}
        <Show when={receding()}> ↘ {Math.ceil(props.game.bubble.holdSecondsRemaining)} s</Show>
      </span>
      <span>
        {t().residents.length}/{t().beds} {txt("beds", "lits")}
      </span>
    </div>
  )
  const YardMap = () => (
    <div
      class="tw-picture"
      role="group"
      aria-label={txt(
        "Yard lots. Choose a plus to plan a building.",
        "Parcelles. Choisis un + pour préparer un chantier.",
      )}
    >
      <img
        src={painting}
        alt={txt(
          "The Studio, gardens and workshops around the Crystal at dusk.",
          "Au crépuscule, le Studio, les potagers et les ateliers autour du Cristal.",
        )}
      />
      <YardLife town={t()} />
      <svg class="tw-neighbours" viewBox="0 0 1000 500" aria-hidden="true">
        <Index each={LOTS}>
          {(point, i) => (
            <Show when={adjacent(i, selected())}>
              <line
                classList={{ "tw-match": partner() === i }}
                x1={LOTS[selected()][0]}
                y1={row(selected())}
                x2={point()[0]}
                y2={row(i)}
              />
            </Show>
          )}
        </Index>
      </svg>
      <Index each={t().sites}>
        {(s, i) => {
          const title = () =>
            [
              lotName(i),
              label(s()),
              s().kind ? copy(TOWN_STATES[s().status]) : "",
              partner() === i ? txt("Partner", "Partenaire") : "",
              worker(i) >= 0 ? name(worker(i)) : "",
              planning() && aligned(i) ? txt("Pairing bonus", "Bonus de voisinage") : "",
              proposal()?.lot === i ? txt("Suggested site", "Parcelle proposée") : "",
            ]
              .filter(Boolean)
              .join(" · ")
          return (
            <button
              class="tw-lot"
              aria-label={title()}
              title={title()}
              aria-pressed={i === selected()}
              data-town-site={i}
              data-town-partner={partner() === i ? lotName(i) : undefined}
              disabled={moving() && selected() !== i && s().status === "exposed"}
              classList={{
                "tw-built": !!s().kind,
                "tw-asleep": s().status === "exposed",
                "tw-working": s().status === "running",
                "tw-pair": planning() && aligned(i),
                "tw-suggested": proposal()?.lot === i,
                "tw-destination": moving() && selected() !== i,
                "tw-target": destination() === i,
              }}
              style={{ left: LOTS[i][0] / 10 + "%", top: row(i) / 5 + "%" }}
              onClick={() => {
                const next = proposal()
                if (next?.lot === i) plan(next.kind)
                choose(i)
              }}
            >
              <span>
                <Engraving
                  kind={s().kind ?? (s().status === "exposed" ? "lock" : "add")}
                  size={s().kind ? 22 : 14}
                />
                <Show when={s().kind}>
                  <i>{["", "Ⅰ", "Ⅱ", "Ⅲ"][s().level]}</i>
                </Show>
              </span>
              <Show when={s().kind}>
                <small>{label(s())}</small>
              </Show>
              <Show when={partner() === i || destination() === i || proposal()?.lot === i}>
                <b class="tw-marker" aria-hidden="true">
                  {lotName(i)}
                </b>
              </Show>
              <Show when={planning() && aligned(i)}>
                <b aria-hidden="true">★</b>
              </Show>
            </button>
          )
        }}
      </Index>
    </div>
  )
  const Construction = () => {
    const quote = () => t().plans.find((p) => p.kind === blueprint())
    const b = () => TOWN_PLANS[blueprint()]
    const match = partner
    const better = () => t().sites.findIndex((_, i) => aligned(i))
    const preview = () =>
      match() !== -1
        ? "★ " + address(match()) + " · +1 " + unit(b().makes)
        : "+1 " + unit(b().makes) + txt(" beside ", " à côté de ") + copy(TOWN_PLANS[b().partner].title)
    return (
      <div>
        <h3 tabindex="-1">{copy(b().title)}</h3>
        <p>{copy(b().recipe)}</p>
        <Show
          when={match() === -1 && better() !== -1}
          fallback={<small classList={{ "tw-good": match() !== -1 }}>{preview()}</small>}
        >
          <button class="tw-alternate" data-town-pair={better()} onClick={() => choose(better())}>
            <span>{preview()}</span>
            <strong>★ {lotName(better())} →</strong>
          </button>
        </Show>
        <Show when={quote()}>
          {(q) => (
            <button
              class="tw-action tw-primary"
              data-town-action="build"
              disabled={!q().affordable}
              onClick={() => send({ build: { lot: selected(), kind: blueprint() } })}
            >
              <span>
                <strong>
                  {txt("Build", "Construire")} · {copy(b().title)}
                </strong>
                <small class="tw-price">{price(q().cost)}</small>
              </span>
              <span>→</span>
            </button>
          )}
        </Show>
        <div class="tw-plans" aria-label={txt("Choose another building", "Choisir un autre bâtiment")}>
          <Index each={t().plans}>
            {(p) => (
              <button
                onClick={() => plan(p().kind)}
                aria-pressed={blueprint() === p().kind}
                data-town-plan={p().kind}
              >
                <Engraving kind={p().kind} size={16} />
                {copy(TOWN_PLANS[p().kind].title)}
              </button>
            )}
          </Index>
        </div>
      </div>
    )
  }
  const Invite = () => (
    <Buy
      cmd="invite"
      title={
        txt("Welcome ", "Accueillir ") + nameOf(t().residents.length, t().lineages[t().residents.length] || 1)
      }
      main
    />
  )
  const ResolveVacancy = () => {
    const free = () => {
      const match = t().residents.findIndex((p) => p.post === null && p.affinity === site().kind)
      return match !== -1 ? match : t().residents.findIndex((p) => p.post === null)
    }
    return (
      <Show
        when={free() !== -1}
        fallback={
          <Show
            when={offer("invite")}
            fallback={
              <button class="tw-link" onClick={() => change("people")}>
                {txt("Manage households", "Gérer les familles")} →
              </button>
            }
          >
            <Invite />
          </Show>
        }
      >
        <button
          class="tw-action tw-primary"
          data-town-staff={free()}
          onClick={() => send({ assign: { person: free(), lot: selected() } })}
        >
          <span>
            {txt("Assign ", "Affecter ")}
            {name(free())}
          </span>
          <span>→</span>
        </button>
      </Show>
    )
  }
  const CrewPicker = () => (
    <label class="tw-pick">
      <span>{txt("Worker", "Poste")}</span>
      <select
        aria-label={txt("Assign a worker", "Affecter une personne")}
        value={worker(selected())}
        onChange={(e) => {
          const i = Number(e.currentTarget.value)
          send({
            assign: i === -1 ? { person: worker(selected()), lot: null } : { person: i, lot: selected() },
          })
        }}
      >
        <option value={-1}>{txt("Vacant", "Poste vacant")}</option>
        <Index each={t().residents}>
          {(p, i) => (
            <option value={i}>
              {name(i)}
              {p().affinity === site().kind ? " ★" : ""} ·{" "}
              {p().post === null ? txt("Free", "Libre") : lotName(p().post!)}
            </option>
          )}
        </Index>
      </select>
    </label>
  )
  const Inspect = (p: { kind: TownBuilding }) => {
    const b = () => TOWN_PLANS[p.kind]
    return (
      <div>
        <h3>
          {copy(b().title)} · {["", "Ⅰ", "Ⅱ", "Ⅲ"][site().level]}
        </h3>
        <div class="tw-line">
          <span>
            {copy(TOWN_STATES[site().status])}
            {site().automated ? txt(" · Auto", " · Auto") : ""}
          </span>
          <Show when={site().status === "running" || site().status === "housing"}>
            <strong>
              +{site().output} {unit(b().makes, site().output)}
              {p.kind === "loft" ? "" : txt(" / shift", " / quart")}
            </strong>
          </Show>
        </div>
        <Show when={p.kind === "depot" || p.kind === "forge"}>
          <small>{inputs(p.kind) + txt(" per batch", " par lot")}</small>
        </Show>
        <Show when={p.kind !== "loft"}>
          <CrewPicker />
        </Show>
        <Show when={site().status === "vacant"}>
          <ResolveVacancy />
        </Show>
        <Show when={site().status === "missing"}>
          <button
            class="tw-action"
            onClick={() => routeTo(p.kind === "forge" ? "yard" : t().food < 2 ? "garden" : "forge")}
          >
            {p.kind === "forge"
              ? txt("Find scrap", "Trouver de la ferraille")
              : t().food < 2
                ? txt("Find food", "Trouver des vivres")
                : txt("Find gears", "Trouver des rouages")}{" "}
            →
          </button>
        </Show>
        <Show when={p.kind !== "loft" && !["missing", "vacant", "exposed", "paused"].includes(site().status)}>
          <div class="tw-options">
            <button
              class="tw-action tw-primary"
              data-town-action="help"
              disabled={!offer({ help: selected() })?.affordable}
              onClick={() => send({ help: selected() })}
            >
              <span>
                <strong>{txt("Lend a hand", "Donner un coup de main")}</strong>
                <small>
                  {site().status !== "running"
                    ? copy(TOWN_STATES[site().status])
                    : !props.game.roster.heroAssigned
                      ? txt("The Hero is away.", "Le héros est en route.")
                      : t().cooldown > 0
                        ? txt("Ready in ", "Disponible dans ") + Math.ceil(t().cooldown) + " s"
                        : "+" +
                          site().output +
                          " " +
                          unit(b().makes, site().output) +
                          (inputs(p.kind) ? txt(" for ", " pour ") + inputs(p.kind) : "")}
                </small>
              </span>
              <span aria-hidden="true">→</span>
            </button>
            <Show when={proposal()}>
              {(next) => (
                <button
                  class="tw-action tw-preview"
                  data-town-preview={next().kind}
                  onClick={() => {
                    routeTo(next().kind)
                    root.querySelector<HTMLElement>(".tw-detail h3")?.focus({ preventScroll: true })
                  }}
                >
                  <span>
                    <strong>
                      {next().kind === "forge"
                        ? txt("Preview forge", "Plan de forge")
                        : txt("Preview depot", "Plan de dépôt")}
                    </strong>
                    <small>
                      {lotName(next().lot)}
                      <Show when={next().paired}> · ★ +1 {unit(TOWN_PLANS[next().kind].makes)}</Show>
                    </small>
                  </span>
                </button>
              )}
            </Show>
          </div>
        </Show>
        <Show when={site().paused}>
          <button class="tw-action" onClick={() => send({ pause: selected() })}>
            {txt("Resume", "Relancer")}
          </button>
        </Show>
        <Show when={site().status !== "vacant"}>
          <Buy
            cmd={{ improve: selected() }}
            title={txt("Upgrade", "Améliorer") + " · +1 " + unit(b().makes)}
          />
        </Show>
        <Buy
          cmd={{ automate: selected() }}
          title={txt("Fit clockwork", "Installer le mécanisme")}
          description={txt("Half output without a worker", "Demi-production sans personnel")}
        />
        <details class="tw-manage">
          <summary>
            {txt("Recipe & tools", "Recette et outils")}{" "}
            {partner() !== -1 ? " · ★ " + address(partner()) : ""}
          </summary>
          <p>{copy(b().recipe)}</p>
          <p>
            {txt(
              "Choose a + to plan a building. Dotted paths show neighbours.",
              "Choisis un + pour préparer un chantier. Les pointillés indiquent les voisins.",
            )}
          </p>
          <Show when={site().status === "vacant"}>
            <Buy
              cmd={{ improve: selected() }}
              title={txt("Upgrade", "Améliorer") + " · +1 " + unit(b().makes)}
            />
          </Show>
          <small classList={{ "tw-good": site().linked }}>
            {site().linked ? txt("Linked to ", "Relié à ") : txt("Pair with ", "Associer à ")}
            {copy(TOWN_PLANS[b().partner].title)} · +1 {unit(b().makes)}
          </small>
          <small>{txt("Occupied jobs swap.", "Deux postes occupés s’échangent.")}</small>
          <div class="tw-tools">
            <button
              onClick={() => {
                confirm(null)
                move(true)
                focusLot(selected())
              }}
            >
              {txt("Move", "Déplacer")}
            </button>
            <Show when={!site().paused && offer({ pause: selected() })}>
              <button onClick={() => send({ pause: selected() })}>{txt("Pause", "Suspendre")}</button>
            </Show>
            <Show when={offer({ remove: selected() })}>
              <button class="tw-warn" onClick={() => confirm("remove")}>
                {txt("Dismantle", "Démonter")}
              </button>
            </Show>
          </div>
          <Show when={danger() === "remove"}>
            <div class="tw-alert">
              <small>
                {txt(
                  "Recover 2 scrap. All upgrades here will be lost.",
                  "Récupère 2 ferrailles. Toutes les améliorations de cette parcelle seront perdues.",
                )}
              </small>
              <div class="tw-tools">
                <button class="tw-warn" onClick={() => send({ remove: selected() })}>
                  {txt("Confirm", "Confirmer")}
                </button>
                <button onClick={cancel}>{txt("Cancel", "Annuler")}</button>
              </div>
            </div>
          </Show>
        </details>
      </div>
    )
  }
  // Preview every workplace whose single bonus changes. Occupants move
  // with buildings, while exposure stays on the terrain.
  const linkChanges = (target: number) => {
    const source = selected()
    const swap = (i: number) => (i === source ? target : i === target ? source : i)
    const covered = (i: number) => t().sites[swap(i)].status !== "exposed"
    return t()
      .sites.flatMap((s, i) => {
        if (!s.kind) return []
        const wants = TOWN_PLANS[s.kind].partner
        const linked =
          covered(i) &&
          t().sites.some((other, j) => other.kind === wants && covered(j) && adjacent(swap(i), swap(j)))
        return linked === s.linked ? [] : [(linked ? "+" : "−") + lotName(i)]
      })
      .join(" · ")
  }
  const Relocate = () => (
    <div>
      <h3 aria-live="polite">
        {address(selected())}
        <Show when={destination() !== null}>
          {t().sites[destination()!].kind ? " ↔ " : " → "}
          {address(destination()!)}
        </Show>
      </h3>
      <small>
        {txt(
          "Choose a sheltered lot. Workers follow their buildings.",
          "Choisis une parcelle protégée. Le personnel suit son bâtiment.",
        )}
      </small>
      <Show when={destination() !== null}>
        <Show when={linkChanges(destination()!)}>
          {(changes) => (
            <small>
              {txt("Pair bonuses by original lot", "Bonus par parcelle de départ")} · {changes()}
            </small>
          )}
        </Show>
        <Show when={site().status === "exposed" && t().sites[destination()!].kind}>
          <small class="tw-warn">
            {txt(
              "The returning building will stop outside the Bubble.",
              "L’autre bâtiment sera à l’arrêt hors de la Bulle.",
            )}
          </small>
        </Show>
        <Show when={t().sites[destination()!].status === "exposed"}>
          <small class="tw-warn">
            {txt("Target now exposed. Choose again.", "Parcelle hors de la Bulle. Choisis à nouveau.")}
          </small>
        </Show>
      </Show>
      <div class="tw-tools">
        <button data-town-action="cancel" onClick={cancel}>
          {txt("Cancel", "Annuler")}
        </button>
        <Show when={destination() !== null}>
          <button
            data-town-action="move"
            disabled={t().sites[destination()!].status === "exposed"}
            onClick={() => {
              const target = destination()
              if (target === null || t().sites[target].status === "exposed") return
              send({ move: { source: selected(), target } })
              reset()
              select(target)
              focusLot(target)
            }}
          >
            {txt("Confirm move", "Confirmer le déplacement")}
          </button>
        </Show>
      </div>
    </div>
  )
  const Yard = () => (
    <div class="tw-layout">
      <div>
        <YardMap />
        <Clock />
        <details class="tw-offline">
          <summary>
            {props.game.chapter!.orders === "watch"
              ? txt("Away · protected stores", "Absence · réserves protégées")
              : txt("Away · meals and recipes continue", "Absence · repas et production")}
          </summary>
          <p>
            {props.game.chapter!.orders === "watch"
              ? txt(
                  "Watch protects stocks and wellbeing while away. Free production continues. Recipes, meals and petition timers pause.",
                  "En garde, les stocks et la santé sont protégés hors ligne. Les productions gratuites continuent. Les recettes, repas et délais des requêtes sont suspendus.",
                )
              : txt(
                  "Away orders keep shifts, meals and recipes running. Watch pauses spending.",
                  "Ces ordres maintiennent les quarts, repas et recettes hors ligne. La garde suspend les dépenses.",
                )}
          </p>
        </details>
      </div>
      <section class="tw-detail" classList={{ "tw-moving": moving() }}>
        <div class="tw-line tw-gold">
          <strong>
            {txt("Lot", "Parcelle")} {lotName(selected())}
          </strong>
          <span>
            {txt("Ring", "Anneau")} {site().ring}
          </span>
        </div>
        <Show when={!moving()} fallback={<Relocate />}>
          <Show when={site().status === "exposed"}>
            <p class="tw-warn">
              {txt(
                "Outside the Bubble. Build up Bassline or learn brass reflectors. Work resumes on its own.",
                "Hors de la Bulle. Accumule des Basses ou étudie les réflecteurs. Le travail reprendra tout seul.",
              )}
            </p>
          </Show>
          <Show
            when={site().kind}
            keyed
            fallback={
              <Show when={site().status === "empty"}>
                <Construction />
              </Show>
            }
          >
            {(kind) => <Inspect kind={kind} />}
          </Show>
        </Show>
      </section>
    </div>
  )
  const People = () => (
    <div class="tw-families">
      <div class="tw-line">
        <h3>{txt("Households", "Familles du Studio")}</h3>
        <span>
          {t().residents.length} / {t().beds} {txt("beds", "lits")}
        </span>
      </div>
      <Show
        when={offer("invite")}
        fallback={
          <Show
            when={t().residents.length < 8}
            fallback={<small>{txt("All eight families are here.", "Les huit familles sont réunies.")}</small>}
          >
            <button class="tw-link" onClick={() => routeTo("loft")}>
              {txt("Add beds at a bunkhouse", "Ajouter des lits au dortoir")} →
            </button>
          </Show>
        }
      >
        <Invite />
      </Show>
      <small class="tw-assign-hint">
        {txt("★ Favourite job · occupied jobs swap", "★ Poste favori · échange si occupé")}
      </small>
      <div class="tw-roster">
        <Index each={t().residents}>
          {(person, i) => (
            <section>
              <details>
                <summary>
                  <Portrait i={i} />
                  <span>
                    <strong>{name(i)}</strong>
                    <small classList={{ "tw-warn": person().hunger > 0 }}>
                      {person().affinity && copy(TOWN_PLANS[person().affinity!].title)}
                      {" · "}
                      {txt("Skill", "Métier")} {person().skill}
                      <Show when={person().hunger > 0}> · {txt("Hungry", "Faim")}</Show>
                      <Show when={person().fatigue >= 5}> · {txt("Break", "Pause")}</Show>
                    </small>
                  </span>
                </summary>
                <p class="tw-quote">{copy(TOWN_FAMILIES[i].line)}</p>
                <div class="tw-line">
                  <span>
                    {txt("Generation", "Génération")} {person().generation}
                  </span>
                  <span classList={{ "tw-warn": person().hunger > 0 }}>
                    {txt("Hunger", "Faim")} {person().hunger}/3
                  </span>
                  <span>
                    {txt("Fatigue", "Fatigue")} {person().fatigue}/5
                  </span>
                </div>
                <Buy cmd={{ train: i }} title={txt("Training · +15 skill", "Formation · +15 en métier")} />
                <Buy
                  cmd={{ succeed: i }}
                  title={
                    txt("Pass the craft to ", "Transmettre le métier à ") + nameOf(i, person().generation + 1)
                  }
                  description={txt(
                    "Retire at mastery · heir starts at 25 skill · +2 memories · +10 trust",
                    "Retraite · héritier à 25 en métier · +2 souvenirs · +10 de confiance",
                  )}
                />
                <Show when={assigned(i) !== null}>
                  <button class="tw-link" onClick={() => toLot(assigned(i)!)}>
                    {txt("Visit", "Voir")} {lotName(assigned(i)!)} →
                  </button>
                </Show>
              </details>
              <label class="tw-pick">
                <select
                  aria-label={name(i)}
                  value={assigned(i) ?? -1}
                  onChange={(e) => {
                    const lot = Number(e.currentTarget.value)
                    send({ assign: { person: i, lot: lot === -1 ? null : lot } })
                  }}
                >
                  <option value={-1}>{txt("Rest", "Repos")}</option>
                  <Index each={t().sites}>
                    {(s, j) => (
                      <Show when={s().kind && s().kind !== "loft"}>
                        <option value={j}>
                          {lotName(j)} · {label(s())}
                          {person().affinity === s().kind ? " ★" : ""}
                        </option>
                      </Show>
                    )}
                  </Index>
                </select>
              </label>
            </section>
          )}
        </Index>
      </div>
      <Buy
        cmd="festival"
        title={txt("Village feast", "Banquet")}
        description={txt("Feed and rest everyone · +12 trust", "Repas et repos pour tous · +12 de confiance")}
      />
      <details>
        <summary>{txt("Meals & training", "Repas et formation")}</summary>
        <p>
          {txt(
            "One meal each every three shifts. Two missed meals halve output. After five shifts of work, neighbours take a break. A favourite job and each 25 skill give +1 output. Open a name to train or pass on a trade.",
            "Chacun mange tous les trois quarts. Deux repas manqués divisent la production par deux. Repos après cinq quarts travaillés. Le poste favori et chaque tranche de 25 en métier donnent +1. Sélectionne un nom pour former ou transmettre.",
          )}
        </p>
      </details>
    </div>
  )
  const Study = () => (
    <div>
      <h3>{txt("The school ledger", "Le registre de l’école")}</h3>
      <div class="tw-study-links">
        <button class="tw-link" onClick={() => routeTo("school")}>
          {txt("School · notes", "École · notes")} →
        </button>
        <button class="tw-link" onClick={() => routeTo("forge")}>
          {txt("Forge · gears", "Forge · rouages")} →
        </button>
      </div>
      <div class="tw-cards tw-research">
        <Index each={techs}>
          {(tech) => {
            const entry = () => TOWN_TECH[tech()]
            return (
              <section>
                <Show
                  when={!t().tech.includes(tech())}
                  fallback={
                    <details>
                      <summary>
                        <strong class="tw-good">✓ {copy(entry().title)}</strong>
                      </summary>
                      <p>{copy(entry().description)}</p>
                    </details>
                  }
                >
                  <Buy
                    cmd={{ study: tech() }}
                    title={copy(entry().title)}
                    description={copy(entry().description)}
                  />
                </Show>
              </section>
            )
          }}
        </Index>
      </div>
      <Buy cmd="record" title={txt("Archive a journey · +1 memory", "Archiver un voyage · +1 souvenir")} />
      <p>
        {txt(
          "Research and family lines survive the next tuning. Buildings, stocks and local promises start afresh.",
          "Recherches et lignées survivent au prochain accord. Bâtiments, stocks et promesses locales repartent de zéro.",
        )}
      </p>
    </div>
  )
  const Council = () => {
    const petition = () => TOWN_PETITIONS[t().votes.length]
    // Show effective changes from current bins. The simulation owns the vote
    // and may tick between this preview and commitment.
    const trust = (amount: number) =>
      copy(TOWN_GOODS.trust) + " " + t().trust + "% → " + Math.max(0, Math.min(100, t().trust + amount)) + "%"
    const policy = (question: number, first: boolean) => {
      if (question === 0) return first ? "" : txt("+1 at forges and depots", "+1 aux forges et dépôts")
      if (question === 1)
        return first
          ? txt("+1 per school shift", "+1 par quart à l’école")
          : txt("Double skill on shift", "Apprentissage doublé au travail")
      return first
        ? txt("Gain an ally", "Un nouvel allié")
        : txt("Rebellion · +3 Harmonics per bell tower", "Rébellion · +3 Harmoniques par beffroi")
    }
    const effect = (first: boolean) => {
      const q = t().votes.length
      if (q === 0 && first)
        return (
          (t().food >= 240
            ? txt("Food full", "Vivres au maximum")
            : "+" + Math.min(12, 240 - t().food) + txt(" food", " vivres")) +
          " · " +
          trust(15)
        )
      const ongoing = policy(q, first)
      if (q === 1) {
        const gain = first
          ? t().notes >= 240
            ? txt("Notes full", "Notes au maximum")
            : "+" + Math.min(10, 240 - t().notes) + " notes"
          : txt("+10 skill each (max 75)", "+10 en métier (max 75)")
        return gain + " · " + ongoing
      }
      return ongoing + " · " + trust(q === 0 ? -10 : first ? 10 : -15)
    }
    const neighbours = () =>
      props.game.chapter!.region.sites.flatMap((stop, i) =>
        stop.holder === "ally" || stop.holder === "rebel"
          ? [REGION_PLACES[i].name + " · " + copy(REGION_HOLDERS[stop.holder])]
          : [],
      )
    return (
      <div>
        <Show when={!ready()}>
          <h3>{txt("At the long table", "À la grande table")}</h3>
        </Show>
        <p class="tw-threshold">
          {txt(
            "Meals build trust. From 80%, +1 base output per workplace. Votes wait for you.",
            "Les repas renforcent la confiance. Dès 80 %, +1 de base par atelier. Le vote peut attendre.",
          )}
        </p>
        <Show
          when={petition()}
          keyed
          fallback={
            <div role="status">
              <h4>{txt("Touraine now", "La Touraine aujourd’hui")}</h4>
              <p>
                {neighbours().join(" / ") ||
                  txt("No allies or rebels on the map.", "Aucun allié ni rebelle sur la carte.")}
              </p>
              <h4>{txt("Your three votes", "Tes trois votes")}</h4>
            </div>
          }
        >
          {(current) => (
            <section class="tw-petition">
              <small class="tw-gold">
                {txt("Petition", "Requête")} {t().votes.length + 1} / 3
              </small>
              <h4>{copy(current.title)}</h4>
              <Show
                when={ready()}
                fallback={
                  <p>
                    {txt("The neighbours meet after shift ", "Les voisins se retrouvent après le quart ")}
                    {t().nextVote} · {t().shifts}/{t().nextVote}
                  </p>
                }
              >
                <p class="tw-quote">{copy(current.text)}</p>
                <div class="tw-cards">
                  <Index each={current.choices}>
                    {(choice, i) => {
                      const risk = () => i === 1 && t().votes.length === 2
                      return (
                        <button
                          class="tw-action"
                          classList={{ "tw-risk": risk() }}
                          onClick={() => {
                            if (risk()) {
                              confirm("rebel")
                              return
                            }
                            send({ vote: { question: t().votes.length, first: i === 0 } })
                          }}
                        >
                          <span>
                            <strong>{copy(choice().title)}</strong>
                            <small>{effect(i === 0)}</small>
                          </span>
                          <span>→</span>
                        </button>
                      )
                    }}
                  </Index>
                </div>
                <Show when={danger() === "rebel"}>
                  <div class="tw-tools">
                    <button class="tw-link" onClick={cancel}>
                      {txt("Cancel", "Annuler")}
                    </button>
                    <button
                      class="tw-warn"
                      data-town-action="rebel"
                      onClick={() => send({ vote: { question: t().votes.length, first: false } })}
                    >
                      {txt("Confirm rebellion", "Confirmer la rébellion")}
                    </button>
                  </div>
                </Show>
              </Show>
            </section>
          )}
        </Show>
        <Index each={t().votes}>
          {(first, i) => {
            const result = () => TOWN_PETITIONS[i].choices[first() ? 0 : 1]
            return (
              <p>
                <strong class="tw-good">✓ {copy(result().title)}</strong>
                <Show when={policy(i, first())}> · {policy(i, first())}</Show>
              </p>
            )
          }}
        </Index>
      </div>
    )
  }
  const pageNames = () => [
    txt("Yard", "Cour"),
    txt("Families", "Familles"),
    txt("Research", "Études"),
    txt("Petitions", "Requêtes"),
  ]
  const opening = () =>
    props.game.chapter!.scene === "council" ? 2 : props.game.chapter!.scene === "home" ? 1 : 0
  return (
    <div class="tw-root" ref={root}>
      <Show
        when={t().residents.length > 0}
        fallback={
          <div class="tw-intro">
            <div class="tw-picture">
              <img src={painting} alt={txt("The Studio courtyard", "La cour du Studio")} />
              <YardLife town={t()} />
            </div>
            <h2>{txt("The Common Yard", "La cour commune")}</h2>
            <p>
              {txt(
                "After the council vote, the first families will tend the roof garden and work the salvage yard.",
                "Après le vote du conseil, les premières familles cultiveront le potager et feront tourner la recyclerie.",
              )}
            </p>
            <ol>
              <Index
                each={[
                  txt("Bring a recording back from the caves", "Rapporte une bande des grottes"),
                  txt("Open the hayloft", "Ouvre le grenier"),
                  txt("Decide the council vote", "Tranche le vote du conseil"),
                ]}
              >
                {(step, i) => (
                  <li aria-current={i === opening() ? "step" : undefined}>
                    <span>{i < opening() ? "✓" : i + 1}</span>
                    <div>
                      <Show when={i === opening()}>
                        <small>{txt("Next at Studio Echo", "Suite au Studio Echo")}</small>
                      </Show>
                      {step()}
                    </div>
                  </li>
                )}
              </Index>
            </ol>
          </div>
        }
      >
        <Stocks />
        <div class="tw-tabs">
          <Index each={pages}>
            {(key, i) => (
              <button aria-pressed={page() === key()} data-town-tab={key()} onClick={() => change(key())}>
                {pageNames()[i]}
                <Show when={key() === "votes" && ready()}>
                  <i aria-label={txt("New vote", "Nouveau vote")} />
                </Show>
              </button>
            )}
          </Index>
        </div>
        <h2 class="quiet-status">{pageNames()[pages.indexOf(page())]}</h2>
        <Show when={page() === "yard"}>
          <Yard />
        </Show>
        <Show when={page() === "people"}>
          <People />
        </Show>
        <Show when={page() === "study"}>
          <Study />
        </Show>
        <Show when={page() === "votes"}>
          <Council />
        </Show>
      </Show>
    </div>
  )
}
