import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { createMemo, createSignal, lazy, ErrorBoundary, Index, onCleanup, onMount, Show } from "solid-js"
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
  type FairChoice,
  type HearingChoice,
  type TownCost,
  type TownSite,
  type TownTech,
} from "@aedventure/add-runtime-client"
import { Engraving, YardLife, LOTS, Portrait } from "./town-art"
import { Rehearsal } from "./town-learning"
import { CrewDesk } from "./town-dispatch"
import { Evening, Profile, BallotFork, type BranchChoice } from "./town-evening"
import painting from "./town.avif"
import "./design/town.css"

type Page = "yard" | "people" | "study" | "votes"
const pages: Page[] = ["yard", "people", "study", "votes"]
const HearingsPanel = lazy(async () => ({default: (await import("./hearings")).HearingsPanel}))
const Fair=lazy(async()=>({default:(await import("./fair")).Fair}))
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
  fair?: (choice:FairChoice)=>void
  hearing?: (choice:HearingChoice)=>void
  tradition?: (receipt:number,uphold:boolean)=>void
  onCrew: () => void
}) {
  const t = () => props.game.campaign!.town
  const hall=()=> props.game.campaign!.fair
  const [fairOpen,unfold]=createSignal(false)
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
  const [danger, confirm] = createSignal<"remove" | "rebel" | "recall" | BranchChoice | null>(null)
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
      root
        .querySelector<HTMLButtonElement>(
          pending === "rebel"
            ? ".tw-risk"
            : pending === "remove"
              ? ".tw-manage .tw-warn"
              : pending === "recall"
                ? "[data-crew=recall]"
                : "[data-branch=" + pending + "]",
        )
        ?.focus()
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
  function assign(person: number, lot: number | null) {
    const resident = t().residents[person]
    if (resident) send({ assign: { person, generation: resident.generation, lot } })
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
          <UI.Button
            class="tw-action"
            classList={{ "tw-primary": p.main }}
            disabled={!q().affordable}
            data-town-action={typeof p.cmd === "string" ? p.cmd : Object.keys(p.cmd)[0]}
            onClick={() => send(p.cmd)}
          >
            <UI.Inline>
              <UI.Strong>{p.title}</UI.Strong>
              <Show when={p.description}>
                <UI.Hint>{p.description}</UI.Hint>
              </Show>
              <Show when={price(q().cost)}>
                <UI.Hint class="tw-price">{price(q().cost)}</UI.Hint>
              </Show>
            </UI.Inline>
            <UI.Inline aria-hidden="true">→</UI.Inline>
          </UI.Button>
        )}
      </Show>
    )
  }
  const Stocks = () => (
    <UI.Disclosure class="tw-ledger">
      <UI.Summary
        aria-label={[
          txt("View stores and prepare packs", "Voir les réserves et préparer les colis"),
          ...provisions.map((k) => copy(TOWN_GOODS[k]) + " " + t()[k] + (k === "trust" ? "%" : "")),
        ].join(" · ")}
      >
        <UI.Group class="tw-stocks">
          <Index each={provisions}>
            {(key) => (
              <UI.Group class="tw-stock">
                <Engraving kind={key()} size={20} />
                <UI.Group>
                  <UI.Hint>{copy(TOWN_GOODS[key()])}</UI.Hint>
                  <UI.Strong>
                    {t()[key()]}
                    {key() === "trust" ? "%" : ""}
                  </UI.Strong>
                </UI.Group>
              </UI.Group>
            )}
          </Index>
        </UI.Group>
      </UI.Summary>
      <UI.Group class="tw-bins">
        <Index each={provisions}>
          {(key) => (
            <UI.Hint>
              {copy(TOWN_GOODS[key()])}{" "}
              <UI.Strong>
                {t()[key()]} / {key() === "trust" ? 100 : key() === "supplies" ? 999 : 240}
              </UI.Strong>
            </UI.Hint>
          )}
        </Index>
      </UI.Group>
      <Buy cmd="pack" title={txt("Pack by hand · +2 packs", "Préparer à la main · +2 colis")} />
    </UI.Disclosure>
  )
  const receding = () => props.game.bubble.targetRing < props.game.bubble.stabilizedRing
  const Clock = () => (
    <UI.Group class="tw-shift">
      <UI.Inline>
        {txt("Shift", "Quart")} {t().shifts + 1}
      </UI.Inline>
      <UI.Group>
        <UI.Accent style={geometry.progress(t().progress, t().shiftSeconds)} />
      </UI.Group>
      <UI.Strong>{Math.ceil(t().shiftSeconds - t().progress)} s</UI.Strong>
      <UI.Inline classList={{ "tw-warn": receding() }}>
        {txt("Bubble", "Bulle")} {props.game.bubble.reachFromBase}
        <Show when={receding()}> ↘ {Math.ceil(props.game.bubble.holdSecondsRemaining)} s</Show>
      </UI.Inline>
      <UI.Inline>
        {t().residents.length}/{t().beds} {txt("beds", "lits")}
      </UI.Inline>
    </UI.Group>
  )
  const YardMap = () => (
    <UI.Group
      class="tw-picture"
      role="group"
      aria-label={txt(
        "Yard lots. Choose a plus to plan a building.",
        "Parcelles. Choisis un + pour préparer un chantier.",
      )}
    >
      <UI.Image
        src={painting}
        alt={txt(
          "The Studio, gardens and workshops around the Crystal at dusk.",
          "Au crépuscule, le Studio, les potagers et les ateliers autour du Cristal.",
        )}
      />
      <YardLife town={t()} />
      <UI.Drawing class="tw-neighbours" viewBox="0 0 1000 500" aria-hidden="true">
        <Index each={LOTS}>
          {(point, i) => (
            <Show when={adjacent(i, selected())}>
              <UI.Line
                classList={{ "tw-match": partner() === i }}
                x1={LOTS[selected()][0]}
                y1={row(selected())}
                x2={point()[0]}
                y2={row(i)}
              />
            </Show>
          )}
        </Index>
      </UI.Drawing>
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
            <UI.Button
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
              style={geometry.lot(LOTS[i][0] / 10, row(i) / 5)}
              onClick={() => {
                const next = proposal()
                if (next?.lot === i) plan(next.kind)
                choose(i)
              }}
            >
              <UI.Inline>
                <Engraving
                  kind={s().kind ?? (s().status === "exposed" ? "lock" : "add")}
                  size={s().kind ? 22 : 14}
                />
                <Show when={s().kind}>
                  <UI.Accent>{["", "Ⅰ", "Ⅱ", "Ⅲ"][s().level]}</UI.Accent>
                </Show>
              </UI.Inline>
              <Show when={s().kind}>
                <UI.Hint>{label(s())}</UI.Hint>
              </Show>
              <Show when={partner() === i || destination() === i || proposal()?.lot === i}>
                <UI.Bold class="tw-marker" aria-hidden="true">
                  {lotName(i)}
                </UI.Bold>
              </Show>
              <Show when={planning() && aligned(i)}>
                <UI.Bold aria-hidden="true">★</UI.Bold>
              </Show>
            </UI.Button>
          )
        }}
      </Index>
    </UI.Group>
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
      <UI.Group>
        <UI.Subheading tabindex="-1">{copy(b().title)}</UI.Subheading>
        <UI.Paragraph>{copy(b().recipe)}</UI.Paragraph>
        <Show
          when={match() === -1 && better() !== -1}
          fallback={<UI.Hint classList={{ "tw-good": match() !== -1 }}>{preview()}</UI.Hint>}
        >
          <UI.Button class="tw-alternate" data-town-pair={better()} onClick={() => choose(better())}>
            <UI.Inline>{preview()}</UI.Inline>
            <UI.Strong>★ {lotName(better())} →</UI.Strong>
          </UI.Button>
        </Show>
        <Show when={quote()}>
          {(q) => (
            <UI.Button
              class="tw-action tw-primary"
              data-town-action="build"
              disabled={!q().affordable}
              onClick={() => send({ build: { lot: selected(), kind: blueprint() } })}
            >
              <UI.Inline>
                <UI.Strong>
                  {txt("Build", "Construire")} · {copy(b().title)}
                </UI.Strong>
                <UI.Hint class="tw-price">{price(q().cost)}</UI.Hint>
              </UI.Inline>
              <UI.Inline>→</UI.Inline>
            </UI.Button>
          )}
        </Show>
        <UI.Group class="tw-plans" aria-label={txt("Choose another building", "Choisir un autre bâtiment")}>
          <Index each={t().plans}>
            {(p) => (
              <UI.Button
                onClick={() => plan(p().kind)}
                aria-pressed={blueprint() === p().kind}
                data-town-plan={p().kind}
              >
                <Engraving kind={p().kind} size={16} />
                {copy(TOWN_PLANS[p().kind].title)}
              </UI.Button>
            )}
          </Index>
        </UI.Group>
      </UI.Group>
    )
  }
  const Invite = () => (
    <Buy
      cmd="invite"
      description={
        t().notebook.visit && !t().notebook.visit!.joined && !t().notebook.visit!.stayed
          ? txt(
              "Bring the pupil’s Soft return to the Studio. To let the pupil teach at Bresme, open the rehearsal notebook in Study.",
              "Rapporte la Reprise douce de l’élève au Studio. Pour le laisser enseigner à Bresme, ouvre le carnet de répétition dans Études.",
            )
          : undefined
      }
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
              <UI.Button class="tw-link" onClick={() => change("people")}>
                {txt("Manage households", "Gérer les familles")} →
              </UI.Button>
            }
          >
            <Invite />
          </Show>
        }
      >
        <UI.Button
          class="tw-action tw-primary"
          data-town-staff={free()}
          onClick={() => assign(free(), selected())}
        >
          <UI.Inline>
            {txt("Assign ", "Affecter ")}
            {name(free())}
          </UI.Inline>
          <UI.Inline>→</UI.Inline>
        </UI.Button>
      </Show>
    )
  }
  const CrewPicker = () => (
    <UI.Label class="tw-pick">
      <UI.Inline>{txt("Worker", "Poste")}</UI.Inline>
      <UI.Select
        aria-label={txt("Assign a worker", "Affecter une personne")}
        value={worker(selected())}
        onChange={(e) => {
          const i = Number(e.currentTarget.value)
          if (i === -1) assign(worker(selected()), null)
          else assign(i, selected())
        }}
      >
        <UI.Option value={-1}>{txt("Vacant", "Poste vacant")}</UI.Option>
        <Index each={t().residents}>
          {(p, i) => (
            <UI.Option value={i}>
              {name(i)}
              {p().affinity === site().kind ? " ★" : ""} ·{" "}
              {p().post === null ? txt("Free", "Libre") : lotName(p().post!)}
            </UI.Option>
          )}
        </Index>
      </UI.Select>
    </UI.Label>
  )
  const Inspect = (p: { kind: TownBuilding }) => {
    const b = () => TOWN_PLANS[p.kind]
    return (
      <UI.Group>
        <UI.Subheading>
          {copy(b().title)} · {["", "Ⅰ", "Ⅱ", "Ⅲ"][site().level]}
        </UI.Subheading>
        <UI.Group class="tw-line">
          <UI.Inline>
            {copy(TOWN_STATES[site().status])}
            {site().automated ? txt(" · Auto", " · Auto") : ""}
          </UI.Inline>
          <Show when={site().status === "running" || site().status === "housing"}>
            <UI.Strong>
              +{site().output} {unit(b().makes, site().output)}
              {p.kind === "loft" ? "" : txt(" / shift", " / quart")}
            </UI.Strong>
          </Show>
        </UI.Group>
        <Show when={p.kind === "depot" || p.kind === "forge"}>
          <UI.Hint>{inputs(p.kind) + txt(" per batch", " par lot")}</UI.Hint>
        </Show>
        <Show when={p.kind !== "loft"}>
          <CrewPicker />
        </Show>
        <Show when={site().status === "vacant"}>
          <ResolveVacancy />
        </Show>
        <Show when={site().status === "missing"}>
          <UI.Button
            class="tw-action"
            onClick={() => routeTo(p.kind === "forge" ? "yard" : t().food < 2 ? "garden" : "forge")}
          >
            {p.kind === "forge"
              ? txt("Find scrap", "Trouver de la ferraille")
              : t().food < 2
                ? txt("Find food", "Trouver des vivres")
                : txt("Find gears", "Trouver des rouages")}{" "}
            →
          </UI.Button>
        </Show>
        <Show when={p.kind !== "loft" && !["missing", "vacant", "exposed", "paused"].includes(site().status)}>
          <UI.Group class="tw-options">
            <UI.Button
              class="tw-action tw-primary"
              data-town-action="help"
              disabled={!offer({ help: selected() })?.affordable}
              onClick={() => send({ help: selected() })}
            >
              <UI.Inline>
                <UI.Strong>{txt("Lend a hand", "Donner un coup de main")}</UI.Strong>
                <UI.Hint>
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
                </UI.Hint>
              </UI.Inline>
              <UI.Inline aria-hidden="true">→</UI.Inline>
            </UI.Button>
            <Show when={proposal()}>
              {(next) => (
                <UI.Button
                  class="tw-action tw-preview"
                  data-town-preview={next().kind}
                  onClick={() => {
                    routeTo(next().kind)
                    root.querySelector<HTMLElement>(".tw-detail h3")?.focus({ preventScroll: true })
                  }}
                >
                  <UI.Inline>
                    <UI.Strong>
                      {next().kind === "forge"
                        ? txt("Preview forge", "Plan de forge")
                        : txt("Preview depot", "Plan de dépôt")}
                    </UI.Strong>
                    <UI.Hint>
                      {lotName(next().lot)}
                      <Show when={next().paired}> · ★ +1 {unit(TOWN_PLANS[next().kind].makes)}</Show>
                    </UI.Hint>
                  </UI.Inline>
                </UI.Button>
              )}
            </Show>
          </UI.Group>
        </Show>
        <Show when={site().paused}>
          <UI.Button class="tw-action" onClick={() => send({ pause: selected() })}>
            {txt("Resume", "Relancer")}
          </UI.Button>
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
        <UI.Disclosure class="tw-manage">
          <UI.Summary>
            {txt("Recipe & tools", "Recette et outils")}{" "}
            {partner() !== -1 ? " · ★ " + address(partner()) : ""}
          </UI.Summary>
          <UI.Paragraph>{copy(b().recipe)}</UI.Paragraph>
          <UI.Paragraph>
            {txt(
              "Choose a + to plan a building. Dotted paths show neighbours.",
              "Choisis un + pour préparer un chantier. Les pointillés indiquent les voisins.",
            )}
          </UI.Paragraph>
          <Show when={site().status === "vacant"}>
            <Buy
              cmd={{ improve: selected() }}
              title={txt("Upgrade", "Améliorer") + " · +1 " + unit(b().makes)}
            />
          </Show>
          <UI.Hint classList={{ "tw-good": site().linked }}>
            {site().linked ? txt("Linked to ", "Relié à ") : txt("Pair with ", "Associer à ")}
            {copy(TOWN_PLANS[b().partner].title)} · +1 {unit(b().makes)}
          </UI.Hint>
          <UI.Hint>{txt("Occupied jobs swap.", "Deux postes occupés s’échangent.")}</UI.Hint>
          <UI.Group class="tw-tools">
            <UI.Button
              onClick={() => {
                confirm(null)
                move(true)
                focusLot(selected())
              }}
            >
              {txt("Move", "Déplacer")}
            </UI.Button>
            <Show when={!site().paused && offer({ pause: selected() })}>
              <UI.Button onClick={() => send({ pause: selected() })}>{txt("Pause", "Suspendre")}</UI.Button>
            </Show>
            <Show when={offer({ remove: selected() })}>
              <UI.Button class="tw-warn" onClick={() => confirm("remove")}>
                {txt("Dismantle", "Démonter")}
              </UI.Button>
            </Show>
          </UI.Group>
          <Show when={danger() === "remove"}>
            <UI.Group class="tw-alert">
              <UI.Hint>
                {txt(
                  "Recover 2 scrap. All upgrades here will be lost.",
                  "Récupère 2 ferrailles. Toutes les améliorations de cette parcelle seront perdues.",
                )}
              </UI.Hint>
              <UI.Group class="tw-tools">
                <UI.Button class="tw-warn" onClick={() => send({ remove: selected() })}>
                  {txt("Confirm", "Confirmer")}
                </UI.Button>
                <UI.Button onClick={cancel}>{txt("Cancel", "Annuler")}</UI.Button>
              </UI.Group>
            </UI.Group>
          </Show>
        </UI.Disclosure>
      </UI.Group>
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
    <UI.Group>
      <UI.Subheading aria-live="polite">
        {address(selected())}
        <Show when={destination() !== null}>
          {t().sites[destination()!].kind ? " ↔ " : " → "}
          {address(destination()!)}
        </Show>
      </UI.Subheading>
      <UI.Hint>
        {txt(
          "Choose a sheltered lot. Workers follow their buildings.",
          "Choisis une parcelle protégée. Le personnel suit son bâtiment.",
        )}
      </UI.Hint>
      <Show when={destination() !== null}>
        <Show when={linkChanges(destination()!)}>
          {(changes) => (
            <UI.Hint>
              {txt("Pair bonuses by original lot", "Bonus par parcelle de départ")} · {changes()}
            </UI.Hint>
          )}
        </Show>
        <Show when={site().status === "exposed" && t().sites[destination()!].kind}>
          <UI.Hint class="tw-warn">
            {txt(
              "The returning building will stop outside the Bubble.",
              "L’autre bâtiment sera à l’arrêt hors de la Bulle.",
            )}
          </UI.Hint>
        </Show>
        <Show when={t().sites[destination()!].status === "exposed"}>
          <UI.Hint class="tw-warn">
            {txt("Target now exposed. Choose again.", "Parcelle hors de la Bulle. Choisis à nouveau.")}
          </UI.Hint>
        </Show>
      </Show>
      <UI.Group class="tw-tools">
        <UI.Button data-town-action="cancel" onClick={cancel}>
          {txt("Cancel", "Annuler")}
        </UI.Button>
        <Show when={destination() !== null}>
          <UI.Button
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
          </UI.Button>
        </Show>
      </UI.Group>
    </UI.Group>
  )
  const openDesk = () => {
    change("people")
    queueMicrotask(() => {
      const door = root?.querySelector<HTMLElement>("[data-crew=open]")
      const file = door?.closest("details")
      if (!file) return
      file.open = true
      door?.focus({ preventScroll: true })
      door?.scrollIntoView({ block: "start" })
    })
  }
  const Yard = () => (
    <UI.Group class="tw-layout">
      <UI.Group>
        <YardMap />
        <Clock />
        <Show when={t().dispatch}>
          {(desk) => (
            <UI.Button class="tw-link" data-crew="from-yard" onClick={openDesk}>
              {txt("Crew expeditions", "Expéditions")}
              {desk().away ? " · " + desk().away + txt(" away", " en mission") : ""} →
            </UI.Button>
          )}
        </Show>
        <UI.Disclosure class="tw-offline">
          <UI.Summary>
            {props.game.campaign!.orders === "watch"
              ? txt("Away · protected stores", "Absence · réserves protégées")
              : txt("Away · meals and recipes continue", "Absence · repas et production")}
          </UI.Summary>
          <UI.Paragraph>
            {props.game.campaign!.orders === "watch"
              ? txt(
                  "Watch protects stocks and wellbeing while away. Free production continues. Recipes, gatherings, meals and petition timers pause.",
                  "En Veille, les stocks et la santé sont protégés hors ligne. Les productions gratuites continuent. Les recettes, veillées, repas et délais des requêtes sont suspendus.",
                )
              : txt(
                  "Away orders keep shifts, meals and recipes running. Watch pauses spending.",
                  "Ces ordres maintiennent les quarts, repas et recettes hors ligne. La Veille suspend les dépenses.",
                )}
          </UI.Paragraph>
        </UI.Disclosure>
      </UI.Group>
      <UI.Section class="tw-detail" classList={{ "tw-moving": moving() }}>
        <UI.Group class="tw-line tw-gold">
          <UI.Strong>
            {txt("Lot", "Parcelle")} {lotName(selected())}
          </UI.Strong>
          <UI.Inline>
            {txt("Ring", "Anneau")} {site().ring}
          </UI.Inline>
        </UI.Group>
        <Show when={!moving()} fallback={<Relocate />}>
          <Show when={site().status === "exposed"}>
            <UI.Paragraph class="tw-warn">
              {txt(
                "Outside the Bubble. Build up Bassline or learn brass reflectors. Work resumes on its own.",
                "Hors de la Bulle. Accumule des Basses ou étudie les réflecteurs. Le travail reprendra tout seul.",
              )}
            </UI.Paragraph>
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
      </UI.Section>
    </UI.Group>
  )
  const People = () => (
    <UI.Group class="tw-families">
      <UI.Group class="tw-opportunities">
        <Show when={t().evening}>
          <Evening
            game={props.game}
            fr={props.fr}
            send={send}
            name={name}
            nameOf={nameOf}
            price={price}
            votes={() => change("votes")}
          />
        </Show>
        <Show when={t().band}>
          <UI.Button class="tw-link" data-band="go" onClick={props.onCrew}>
            {txt("Meet the Crystal crew", "Équipe du Cristal")} · {t().band!.members.length} →
          </UI.Button>
        </Show>
        <Show when={t().dispatch}>
          <CrewDesk
            game={props.game}
            fr={props.fr}
            send={send}
            recalling={danger() === "recall"}
            ask={(active) => confirm(active ? "recall" : null)}
            cancel={cancel}
          />
        </Show>
      </UI.Group>
      <Show
        when={offer("invite")}
        fallback={
          <Show
            when={t().residents.length < 8}
            fallback={
              <UI.Hint>{txt("All eight families are here.", "Les huit familles sont réunies.")}</UI.Hint>
            }
          >
            <UI.Button class="tw-link" onClick={() => routeTo("loft")}>
              {txt("Add beds at a bunkhouse", "Ajouter des lits au dortoir")} →
            </UI.Button>
          </Show>
        }
      >
        <Invite />
      </Show>
      <UI.Hint class="tw-assign-hint">
        {txt("★ Favourite job · occupied jobs swap", "★ Poste favori · échange si occupé")}
      </UI.Hint>
      <UI.Group class="tw-roster">
        <Index each={t().residents}>
          {(person, i) => (
            <UI.Section>
              <UI.Disclosure>
                <UI.Summary>
                  <Portrait i={i} generation={person().generation} />
                  <UI.Inline>
                    <UI.Strong>{name(i)}</UI.Strong>
                    <UI.Hint classList={{ "tw-warn": person().hunger > 0 }}>
                      {person().affinity && copy(TOWN_PLANS[person().affinity!].title)}
                      {" · "}
                      {txt("Skill", "Métier")} {person().skill}
                      <Show when={person().escort}> · {txt("Escorting a convoy","En escorte")}</Show>
                      <Show when={person().hunger > 0}> · {txt("Hungry", "Faim")}</Show>
                      <Show when={person().fatigue >= 5}> · {txt("Break", "Pause")}</Show>
                    </UI.Hint>
                  </UI.Inline>
                </UI.Summary>
                <UI.Paragraph class="tw-quote">{copy(TOWN_FAMILIES[i].line)}</UI.Paragraph>
                <Show when={t().evening?.voices[i]}>
                  {(voice) => <Profile person={person()} voice={voice()} fr={props.fr} />}
                </Show>
                <UI.Group class="tw-line">
                  <UI.Inline>
                    {txt("Generation", "Génération")} {person().generation}
                    <Show when={person().exposure}> · {txt("Exposure", "Exposition")} {person().exposure}%</Show>
                  </UI.Inline>
                  <UI.Inline classList={{ "tw-warn": person().hunger > 0 }}>
                    {txt("Hunger", "Faim")} {person().hunger}/3
                  </UI.Inline>
                  <UI.Inline>
                    {txt("Fatigue", "Fatigue")} {person().fatigue}/5
                  </UI.Inline>
                </UI.Group>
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
                  <UI.Button class="tw-link" onClick={() => toLot(assigned(i)!)}>
                    {txt("Visit", "Voir")} {lotName(assigned(i)!)} →
                  </UI.Button>
                </Show>
              </UI.Disclosure>
              <UI.Label class="tw-pick">
                <UI.Select
                  aria-label={name(i)}
                  disabled={person().escort}
                  value={assigned(i) ?? -1}
                  onChange={(e) => {
                    const lot = Number(e.currentTarget.value)
                    assign(i, lot === -1 ? null : lot)
                  }}
                >
                  <UI.Option value={-1}>{txt("Rest", "Repos")}</UI.Option>
                  <Index each={t().sites}>
                    {(s, j) => (
                      <Show when={s().kind && s().kind !== "loft"}>
                        <UI.Option value={j}>
                          {lotName(j)} · {label(s())}
                          {person().affinity === s().kind ? " ★" : ""}
                        </UI.Option>
                      </Show>
                    )}
                  </Index>
                </UI.Select>
              </UI.Label>
            </UI.Section>
          )}
        </Index>
      </UI.Group>
      <Buy
        cmd="festival"
        title={txt("Village feast", "Banquet")}
        description={
          txt("Feed and rest everyone · +12 trust", "Repas et repos pour tous · +12 de confiance") +
          (props.game.base.firePitBuilt && !props.game.base.missingBunks && props.game.resources.vibes < 0
            ? txt(" · Vibes restored ", " · Ondes récupérées ") +
              Math.floor(Math.min(-props.game.resources.vibes, t().band?.reunion ?? 0))
            : "")
        }
      />
      <UI.Disclosure>
        <UI.Summary>{txt("Meals & training", "Repas et formation")}</UI.Summary>
        <UI.Paragraph>
          {txt(
            "One meal each every three shifts. Two missed meals halve output. After five shifts of work, neighbours take a break. A favourite job and each 25 skill give +1 output. Open a name to train or pass on a trade.",
            "Chacun mange tous les trois quarts. Deux repas manqués divisent la production par deux. Repos après cinq quarts travaillés. Le poste favori et chaque tranche de 25 en métier donnent +1. Sélectionne un nom pour former ou transmettre.",
          )}
        </UI.Paragraph>
      </UI.Disclosure>
    </UI.Group>
  )
  const Study = () => (
    <UI.Group>
      <UI.Subheading>{txt("The school ledger", "Le registre de l’école")}</UI.Subheading>
      <UI.Group class="tw-study-links">
        <UI.Button class="tw-link" onClick={() => routeTo("school")}>
          {txt("School · notes", "École · notes")} →
        </UI.Button>
        <UI.Button class="tw-link" onClick={() => routeTo("forge")}>
          {txt("Forge · gears", "Forge · rouages")} →
        </UI.Button>
      </UI.Group>
      <Rehearsal lesson={props.game.tuning?.plan.lesson} town={t()} covered={props.game.bubble.reachFromBase >= 1} fr={props.fr} send={send} />
      <UI.Group class="tw-cards tw-research">
        <Index each={techs}>
          {(tech) => {
            const entry = () => TOWN_TECH[tech()]
            return (
              <UI.Section>
                <Show
                  when={!t().tech.includes(tech())}
                  fallback={
                    <UI.Disclosure>
                      <UI.Summary>
                        <UI.Strong class="tw-good">✓ {copy(entry().title)}</UI.Strong>
                      </UI.Summary>
                      <UI.Paragraph>{copy(entry().description)}</UI.Paragraph>
                    </UI.Disclosure>
                  }
                >
                  <Buy
                    cmd={{ study: tech() }}
                    title={copy(entry().title)}
                    description={copy(entry().description)}
                  />
                </Show>
              </UI.Section>
            )
          }}
        </Index>
      </UI.Group>
      <Buy cmd="record" title={txt("Archive a journey · +1 memory", "Archiver un voyage · +1 souvenir")} />
      <UI.Paragraph>
        {txt(
          "Households keep their skills, methods and workshops through Tuning. Plan where everyone will shelter.",
          "Les familles gardent leurs métiers, méthodes et ateliers pendant l’accord. Prévois un abri pour chacun.",
        )}
      </UI.Paragraph>
    </UI.Group>
  )
  const Council = () => {
    const choice = () => {
      const current = danger()
      return current === "ally" || current === "mutiny" ? current : null
    }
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
      props.game.campaign!.region.sites.flatMap((stop, i) =>
        stop.holder === "ally" || stop.holder === "rebel"
          ? [REGION_PLACES[i].name + " · " + copy(REGION_HOLDERS[stop.holder])]
          : [],
      )
    return (
      <UI.Group>
        <Show when={!ready()}>
          <UI.Subheading>{txt("At the long table", "À la grande table")}</UI.Subheading>
        </Show>
        <UI.Paragraph class="tw-threshold">
          {txt(
            "Meals build trust. From 80%, +1 base output per workplace. Votes wait for you.",
            "Les repas renforcent la confiance. Dès 80 %, +1 de base par atelier. Le vote peut attendre.",
          )}
        </UI.Paragraph>
        <Show
          when={petition()}
          keyed
          fallback={
            <UI.Group>
              <Show when={t().evening}>
                <BallotFork
                  game={props.game}
                  fr={props.fr}
                  send={send}
                  ask={confirm}
                  choice={choice()}
                  cancel={cancel}
                  families={() => change("people")}
                />
              </Show>
              <UI.MinorHeading>{txt("Touraine now", "La Touraine aujourd’hui")}</UI.MinorHeading>
              <UI.Paragraph role="status">
                {neighbours().join(" / ") ||
                  txt("No allies or rebels on the map.", "Aucun allié ni rebelle sur la carte.")}
              </UI.Paragraph>
              <UI.MinorHeading>{txt("Your three votes", "Tes trois votes")}</UI.MinorHeading>
            </UI.Group>
          }
        >
          {(current) => (
            <UI.Section class="tw-petition">
              <UI.Hint class="tw-gold">
                {txt("Petition", "Requête")} {t().votes.length + 1} / 3
              </UI.Hint>
              <UI.MinorHeading>{copy(current.title)}</UI.MinorHeading>
              <Show
                when={ready()}
                fallback={
                  <UI.Paragraph>
                    {txt("The neighbours meet after shift ", "Les voisins se retrouvent après le quart ")}
                    {t().nextVote} · {t().shifts}/{t().nextVote}
                  </UI.Paragraph>
                }
              >
                <UI.Paragraph class="tw-quote">{copy(current.text)}</UI.Paragraph>
                <UI.Group class="tw-cards">
                  <Index each={current.choices}>
                    {(choice, i) => {
                      const risk = () => i === 1 && t().votes.length === 2
                      return (
                        <UI.Button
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
                          <UI.Inline>
                            <UI.Strong>{copy(choice().title)}</UI.Strong>
                            <UI.Hint>{effect(i === 0)}</UI.Hint>
                          </UI.Inline>
                          <UI.Inline>→</UI.Inline>
                        </UI.Button>
                      )
                    }}
                  </Index>
                </UI.Group>
                <Show when={danger() === "rebel"}>
                  <UI.Group class="tw-tools">
                    <UI.Button class="tw-link" onClick={cancel}>
                      {txt("Cancel", "Annuler")}
                    </UI.Button>
                    <UI.Button
                      class="tw-warn"
                      data-town-action="rebel"
                      onClick={() => send({ vote: { question: t().votes.length, first: false } })}
                    >
                      {txt("Confirm rebellion", "Confirmer la rébellion")}
                    </UI.Button>
                  </UI.Group>
                </Show>
              </Show>
            </UI.Section>
          )}
        </Show>
        <Index each={t().votes}>
          {(first, i) => {
            const result = () => TOWN_PETITIONS[i].choices[first() ? 0 : 1]
            return (
              <UI.Paragraph>
                <UI.Strong class="tw-good">✓ {copy(result().title)}</UI.Strong>
                <Show when={policy(i, first())}> · {policy(i, first())}</Show>
              </UI.Paragraph>
            )
          }}
        </Index>
      </UI.Group>
    )
  }
  const pageNames = () => [
    txt("Yard", "Cour"),
    txt("Families", "Familles"),
    txt("Research", "Études"),
    txt("Petitions", "Requêtes"),
  ]
  const opening = () =>
    props.game.campaign!.scene === "council" ? 2 : props.game.campaign!.scene === "home" ? 1 : 0
  return (
    <UI.Group class="tw-root" ref={root}>
      <Show
        when={t().residents.length > 0}
        fallback={
          <UI.Group class="tw-intro">
            <UI.Group class="tw-picture">
              <UI.Image src={painting} alt={txt("The Studio courtyard", "La cour du Studio")} />
              <YardLife town={t()} />
            </UI.Group>
            <UI.Heading>{txt("The Common Yard", "La cour commune")}</UI.Heading>
            <UI.Paragraph>
              {txt(
                "After the council vote, the first families will tend the roof garden and work the salvage yard.",
                "Après le vote du conseil, les premières familles cultiveront le potager et feront tourner la recyclerie.",
              )}
            </UI.Paragraph>
            <UI.List>
              <Index
                each={[
                  txt("Bring a recording back from the caves", "Rapporte une bande des grottes"),
                  txt("Open the hayloft", "Ouvre le grenier"),
                  txt("Decide the council vote", "Tranche le vote du conseil"),
                ]}
              >
                {(step, i) => (
                  <UI.Item aria-current={i === opening() ? "step" : undefined}>
                    <UI.Inline>{i < opening() ? "✓" : i + 1}</UI.Inline>
                    <UI.Group>
                      <Show when={i === opening()}>
                        <UI.Hint>{txt("Next at Studio Echo", "Suite au Studio Echo")}</UI.Hint>
                      </Show>
                      {step()}
                    </UI.Group>
                  </UI.Item>
                )}
              </Index>
            </UI.List>
          </UI.Group>
        }
      >
        <Stocks />
        <UI.Group class="tw-tabs">
          <Index each={pages}>
            {(key, i) => (
              <UI.Button aria-pressed={page() === key()} data-town-tab={key()} onClick={() => change(key())}>
                {pageNames()[i]}
                <Show
                  when={
                    key() === "votes" &&
                    (ready() ||
                      (t().votes.length === 3 && t().evening?.found[2] && t().evening?.branch == null))
                  }
                >
                  <UI.Accent aria-label={txt("New vote", "Nouveau vote")} />
                </Show>
              </UI.Button>
            )}
          </Index>
        </UI.Group>
        <UI.Heading class="quiet-status">{pageNames()[pages.indexOf(page())]}</UI.Heading>
        <Show when={page() === "yard"}>
          <Show when={props.hearing && props.game.campaign?.hearings}>
            <HearingsPanel game={props.game} fr={props.fr} send={props.hearing!}/>
          </Show>
          <Show when={props.fair && hall()}>
            {d=><UI.Disclosure class="tw-visitors" data-visitors="" onToggle={e=>unfold(e.currentTarget.open)}>
              <UI.Summary>
                {txt("Neighbours’ requests","Demandes du quartier")}
                <Show when={d().offered>d().receipts.length}>
                  <UI.Strong> · {d().offered-d().receipts.length}</UI.Strong>
                </Show>
              </UI.Summary>
              <Show when={fairOpen()}>
                <ErrorBoundary fallback={<UI.Note>{txt("Reopen the game to fetch the register. Your visitors will wait.","Rouvre le jeu pour charger le registre. Tes visiteurs attendront.")}</UI.Note>}>
                  <Fair game={props.game} fr={props.fr} send={props.fair!} tradition={props.tradition}/>
                </ErrorBoundary>
              </Show>
            </UI.Disclosure>}
          </Show>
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
    </UI.Group>
  )
}
