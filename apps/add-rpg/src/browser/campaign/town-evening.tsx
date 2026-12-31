import { createSignal, Index, Show } from "solid-js"
import {
  TOWN_CREEDS,
  TOWN_GOODS,
  TOWN_POLITICS,
  TOWN_TALES,
  TOWN_TRAITS,
  type SimulationSnapshot,
  type TownCommand,
  type TownCost,
  type TownEveningOrder,
  type TownPlan,
  type TownProject,
  type TownResident,
  type TownVoice,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { Portrait } from "./town-art"

const projects: TownProject[] = ["drill", "stylus", "ballot"]
const signed = (n: number) => (n > 0 ? "+" : "") + n
type Copy = readonly [string, string]
const translate = (fr: boolean) => (pair: Copy) => pair[fr ? 1 : 0]

// Engraved like the lot stamps. Each item starts as a pencil outline, then
// takes the brass colour of a finished object on its first completion.
function ObjectStamp(props: { project: TownProject; owned: boolean }) {
  return (
    <UI.Drawing
      class="tw-keepsake"
      classList={{ "tw-stamped": props.owned }}
      viewBox="0 0 64 54"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <UI.Ellipse cx="32" cy="45" rx="26" ry="3" stroke="none" fill="currentColor" opacity=".14" />
      <Show when={props.project === "drill"}>
        <UI.Path d="M17 37 C12 47 -1 31 12 23 C16 20 18 29 24 33 M17 35l-4 3 M11 34l-2 2" />
        <UI.Path d="M12 30 Q12 16 26 16 L53 12 L57 21 L35 35 C28 46 12 42 12 30Z" class="tw-brass" />
        <UI.Path d="M34 19l17 -3 2 4 -16 6 M33 20l-5 -2 -5 1 5 4Z M26 26a6 6 0 1 0 .1 0 M22 22q-5 2-6 7" />
        <UI.Path d="M31 11l1 -7 M24 11l-3 -5 M38 10l5 -5 M39 30l-3 -4 M42 28l-3 -4 M45 26l-3 -4" />
      </Show>
      <Show when={props.project === "stylus"}>
        <UI.Path class="tw-brass" d="M8 32L42 11L57 23L23 45L8 37Z" />
        <UI.Path d="M9 33L23 40L55 20 M23 40v5 M14 29l5 3 M19 26l3 2 M24 23l5 3 M29 20l3 2 M34 17l5 3" />
        <UI.Path d="M19 36L49 16 M12 14L17 8L24 15L19 19Z M21 18L32 30 M14 15L20 11 M9 10L6 8 M17 4V2" />
      </Show>
      <Show when={props.project === "ballot"}>
        <UI.Path class="tw-brass" d="M8 20L40 17L55 23V42L23 46L8 39Z" />
        <UI.Path d="M8 20L23 27L55 23 M23 27V46 M8 24L23 31L55 27 M27 34L51 31V39L27 42Z M37 36L42 35" />
        <UI.Path class="tw-brass" d="M16 19L13 9L25 6L28 21 M35 18L36 8L49 10L46 21" />
        <UI.Path d="M15 20L29 22 M34 19L47 21 M18 14L21 16L23 10 M40 12L44 17 M44 13L39 16" />
      </Show>
    </UI.Drawing>
  )
}

export function Profile(props: { voice: TownVoice; person: TownResident; fr: boolean }) {
  const copy = (p: Copy) => translate(props.fr)(p)
  return (
    <UI.Group class="tw-profile">
      <UI.Hint class="tw-gold">
        {copy(["Kin", "Lignée"])} {props.voice.kin} · {copy(TOWN_CREEDS[props.voice.creed])} ·{" "}
        {copy(TOWN_POLITICS[props.voice.politics])}
      </UI.Hint>
      <Index each={props.voice.traits}>
        {(trait, i) => (
          <Show
            when={trait()}
            keyed
            fallback={
              <UI.Hint>
                {i === 1
                  ? copy(["Work shifts", "Quarts travaillés"]) + " · " + props.person.shiftsWorked + "/3"
                  : copy(["Join one shift at", "Un quart de veillée à faire"]) +
                    " · " +
                    copy(TOWN_TALES[props.voice.trigger].title)}
              </UI.Hint>
            }
          >
            {(key) => (
              <UI.Hint>
                <UI.Strong>{copy(TOWN_TRAITS[key].title)}</UI.Strong>
                {" · "}
                {copy(TOWN_TRAITS[key].detail)}
              </UI.Hint>
            )}
          </Show>
        )}
      </Index>
    </UI.Group>
  )
}

interface Props {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: TownCommand) => void
}

export function Evening(
  props: Props & {
    name: (i: number) => string
    nameOf: (i: number, generation: number) => string
    price: (cost: TownCost) => string
    votes: () => void
  },
) {
  const t = () => props.game.campaign!.town
  const e = () => t().evening!
  const copy = (p: Copy) => translate(props.fr)(p)
  const txt = (en: string, fr: string) => copy([en, fr])
  const [open, toggle] = createSignal(false)
  const tale = () => TOWN_TALES[e().project]
  const owns = (p: TownProject) => e().found[projects.indexOf(p)]
  const busy = () => e().active || e().repeats > 0
  const pair = () => e().duo.map(props.name).join(" & ")
  const pace = () => e().pace
  const plan = (): TownPlan => ({ project: e().project, duo: e().duo })
  const order = (evening: TownEveningOrder) => props.send({ evening })
  const choose = (project: TownProject) => order({ plan: { ...plan(), project } })
  let choices!: HTMLDivElement
  const nextProject = (project: TownProject) => {
    choose(project)
    choices.querySelector<HTMLButtonElement>('[data-project="' + project + '"]')?.focus()
    choices.scrollIntoView({ block: "start" })
  }
  const seat = (i: number, choice: number) => {
    const [a, b] = e().duo
    order({ plan: { project: e().project, duo: i === 0 ? [choice, b] : [a, choice] } })
  }
  const offline = () =>
    props.game.campaign!.orders === "watch"
      ? txt("Watch pauses projects while away.", "En Veille, les projets attendent ton retour.")
      : txt("Work and orders continue while away.", "Travail et commandes continuent en ton absence.")
  const held = () => {
    switch (e().hold) {
      case "escort":
        return txt("Wait for the escort to return.", "Attends le retour de l’escorte.")
      case "cover":
        return txt("Waiting for Bubble ring ", "En attente de la Bulle au rang ") + e().ring
      case "whistle":
        return txt("Finish a blackout drill first.", "Termine d’abord l’exercice de panne.")
      case "gauge":
        return txt("Finish the needle bench first.", "Termine d’abord l’établi des pointes.")
      case "materials":
        return txt("Waiting for supplies.", "Les réserves ne suffisent pas.")
      case "reserves":
        return txt(
          "Waiting to set aside one meal each and a spare gear.",
          "Il faut garder un repas par personne et un rouage de côté.",
        )
      case "full":
        return txt("Free room for the whole reward first.", "Libère de la place pour toute la récolte.")
      default:
        return ""
    }
  }
  const receipt = () => {
    const r = e().latest!
    const goods = (["supplies", "gears", "notes"] as const)
      .filter((k) => r[k] > 0)
      .map((k) => "+" + r[k] + " " + copy(TOWN_GOODS[k]))
    if (r.memory) goods.push("+" + r.memory + txt(" memory", " souvenir"))
    if (r.first) goods.unshift(copy(TOWN_TALES[r.project].object.name))
    return goods.join(" · ") || txt("Stocks full", "Réserves pleines")
  }
  const headline = () => {
    if (busy()) return copy(tale().title) + " · " + (held() || e().work + "/" + e().target)
    if (e().latest) return txt("Finished", "Terminé") + " · " + receipt()
    return txt("Choose two neighbours to work together", "Réunis deux voisins autour du feu")
  }
  const Pair = () => (
    <UI.Group class="tw-seats">
      <Index each={e().duo}>
        {(idx, i) => (
          <UI.Label>
            <Portrait i={idx()} generation={t().residents[idx()]?.generation ?? 1} />
            <UI.Group>
              <Show when={!busy()} fallback={<UI.Strong>{props.name(idx())}</UI.Strong>}>
                <UI.Select
                  aria-label={txt("Neighbour ", "Voisin ") + (i + 1)}
                  data-seat={i}
                  value={idx()}
                  onChange={(ev) => seat(i, Number(ev.currentTarget.value))}
                >
                  <Index each={t().residents}>
                    {(_, j) => (
                      <UI.Option value={j} disabled={j === e().duo[1 - i]}>
                        {props.name(j)}
                      </UI.Option>
                    )}
                  </Index>
                </UI.Select>
              </Show>
              <UI.Hint>
                {copy(TOWN_CREEDS[e().voices[idx()].creed])} · {e().voices[idx()].kin}
              </UI.Hint>
            </UI.Group>
          </UI.Label>
        )}
      </Index>
    </UI.Group>
  )
  const Breakdown = () => (
    <UI.Disclosure class="tw-breakdown">
      <UI.Summary>
        <UI.Strong class="tw-good">
          {pace().rate}
          <Show when={e().cued}> + {e().cue}</Show>
          {txt(" work per shift", " points par quart")}
        </UI.Strong>
        {txt("Why?", "Pourquoi ?")}
      </UI.Summary>
      <UI.Hint>
        {"Base"} 100 · {txt("Creed", "Croyance")} {signed(pace().creed)} · {txt("Kin", "Lignée")}{" "}
        {signed(pace().family)} · {txt("Politics", "Politique")} {signed(pace().politics)}
        <Show when={pace().branch}>
          {" "}
          · {txt("Revolt", "Révolte")} {signed(pace().branch)}
        </Show>
      </UI.Hint>
      <Index each={e().duo}>
        {(i, k) => (
          <UI.Hint>
            {props.name(i())} · {copy(TOWN_POLITICS[e().voices[i()].politics])} · {"Traits"}{" "}
            {signed(pace().habits[k])}
          </UI.Hint>
        )}
      </Index>
      <UI.Paragraph>
        {txt(
          "Same creed gives +15. Piaf and Lectromusic clash over the end of the world. Try a different pair. Open a name on the roster to see what each neighbour brings.",
          "Même croyance, +15. Piaf et la Lectromusique se disputent la fin du monde. Essaie un autre duo. Ouvre un nom dans la liste des familles pour voir ses talents.",
        )}
      </UI.Paragraph>
    </UI.Disclosure>
  )
  const Work = () => (
    <UI.Group>
      <UI.Group class="tw-shift">
        <UI.Inline>
          {e().work}/{e().target}
        </UI.Inline>
        <UI.Group>
          <UI.Accent style={geometry.progress(e().work, e().target)} />
        </UI.Group>
        <UI.Strong>{Math.ceil(t().shiftSeconds - t().progress)} s</UI.Strong>
      </UI.Group>
      <Show when={e().active}>
        <UI.Button
          data-evening="cue"
          class="tw-action tw-primary"
          disabled={!e().canCue}
          onClick={() => order("cue")}
        >
          <UI.Inline>
            <UI.Strong>
              {e().cued ? txt("Ready", "Départ donné") : txt("Count them in", "Donner le départ")} · +
              {e().cue}
            </UI.Strong>
            <UI.Hint>
              {e().cued || e().canCue
                ? txt("On the next shift", "Au prochain quart")
                : txt(
                    "Assign the hero at the Studio under cover.",
                    "Affecte ton héros au Studio sous la Bulle.",
                  )}
            </UI.Hint>
          </UI.Inline>
        </UI.Button>
      </Show>
      <Show
        when={e().canRepeat}
        fallback={
          <UI.Hint>
            {txt(
              "Clockwork and the stylus gauge let this pair repeat a project.",
              "Horlogerie et gabarit de pointe permettent de relancer un projet.",
            )}
          </UI.Hint>
        }
      >
        <UI.Group class="tw-tools">
          <Show
            when={!e().repeats}
            fallback={
              <UI.Button data-evening="stop" onClick={() => order({ repeat: 0 })}>
                {txt("Cancel repeats", "Annuler les reprises")} · {e().repeats}
              </UI.Button>
            }
          >
            <UI.Button data-evening="once" onClick={() => order({ repeat: 1 })}>
              {txt("Repeat once", "Reprendre 1 fois")}
            </UI.Button>
            <UI.Button data-evening="thrice" onClick={() => order({ repeat: 3 })}>
              {txt("Repeat 3 times", "Reprendre 3 fois")}
            </UI.Button>
          </Show>
        </UI.Group>
        <UI.Hint>
          {props.price(e().cost)}{" "}
          {txt(
            "per repeat. Keep a meal each and one gear in reserve.",
            "par reprise. Garde un repas par personne et un rouage de côté.",
          )}
        </UI.Hint>
      </Show>
    </UI.Group>
  )
  const Latest = () => {
    const r = () => e().latest!
    const story = () => TOWN_TALES[r().project]
    const crew = () =>
      r()
        .duo.map((id, k) => props.nameOf(id, r().generation[k]))
        .join(" & ")
    const next = () => projects.find((p) => !owns(p))
    return (
      <UI.Disclosure class="tw-last" open={!busy() && r().project === e().project}>
        <UI.Summary>
          <UI.Strong>
            {txt("Last gathering", "Dernière veillée")} · {copy(story().title)}
          </UI.Strong>
        </UI.Summary>
        <UI.Hint>{crew()}</UI.Hint>
        <UI.Paragraph class="tw-quote">{copy(story().ending)}</UI.Paragraph>
        <UI.Hint role="status" class="tw-good" data-evening="earned">
          {receipt()}
        </UI.Hint>
        <Show when={r().first}>
          <UI.Paragraph>{copy(story().object.detail)}</UI.Paragraph>
        </Show>
        <Show when={!busy()}>
          <Show
            when={next()}
            keyed
            fallback={
              <Show when={e().branch == null}>
                <UI.Button class="tw-link" onClick={props.votes}>
                  {txt("Take the box to Petitions", "Voir les requêtes des porteurs")} →
                </UI.Button>
              </Show>
            }
          >
            {(p) => (
              <UI.Button class="tw-link" data-evening="next" onClick={() => nextProject(p)}>
                {copy(TOWN_TALES[p].title)} →
              </UI.Button>
            )}
          </Show>
        </Show>
      </UI.Disclosure>
    )
  }
  return (
    <UI.Disclosure
      class="tw-evening"
      name="town-opportunities"
      onToggle={(evt) => toggle(evt.currentTarget.open)}
    >
      <UI.Summary data-evening="open">
        <ObjectStamp
          project={busy() ? e().project : (e().latest?.project ?? e().project)}
          owned={owns(busy() ? e().project : (e().latest?.project ?? e().project))}
        />
        <UI.Inline>
          <UI.Strong>{txt("Evening gathering", "Veillée")}</UI.Strong>
          <UI.Hint>{headline()}</UI.Hint>
        </UI.Inline>
        <UI.Hint>
          {t().residents.length}/{t().beds} {txt("beds", "lits")}
        </UI.Hint>
      </UI.Summary>
      <Show when={open()}>
        <UI.Group class="tw-fire">
          <UI.Group>
            <Show
              when={!busy()}
              fallback={
                <UI.Hint>
                  {pair()} · {offline()}
                </UI.Hint>
              }
            >
              <UI.Group ref={choices} class="tw-projects">
                <Index each={projects}>
                  {(p) => (
                    <UI.Button
                      data-project={p()}
                      aria-pressed={e().project === p()}
                      onClick={() => choose(p())}
                    >
                      <ObjectStamp project={p()} owned={owns(p())} />
                      {p() === "drill"
                        ? txt("Drill", "Exercice")
                        : p() === "stylus"
                          ? txt("Bench", "Établi")
                          : txt("Ballot", "Scrutin")}
                    </UI.Button>
                  )}
                </Index>
              </UI.Group>
            </Show>
            <UI.MinorHeading>{copy(tale().title)}</UI.MinorHeading>
            <UI.Paragraph class="tw-quote">{copy(tale().opening)}</UI.Paragraph>
            <UI.Hint class="tw-gold">
              <Show when={!owns(e().project)}>{copy(tale().object.name)} · </Show>
              {copy(tale().reward)}
            </UI.Hint>
            <UI.Hint>
              {txt("Bubble ring ", "Bulle au rang ")}
              {e().ring} · {e().target} {txt("work", "points")} · {txt("Completed ", "Fait ")}
              {e().completed[projects.indexOf(e().project)]}×
            </UI.Hint>
          </UI.Group>
          <UI.Group>
            <Pair />
            <Breakdown />
            <Show when={held()}>
              <UI.Hint class="tw-warn">{held()}</UI.Hint>
            </Show>
            <Show
              when={busy()}
              fallback={
                <UI.Group>
                  <UI.Button
                    data-evening="start"
                    class="tw-action tw-primary"
                    disabled={!!held()}
                    onClick={() => order({ start: plan() })}
                  >
                    <UI.Inline>
                      <UI.Strong>{txt("Start gathering", "Ouvrir la veillée")}</UI.Strong>
                      <UI.Hint class="tw-price">{props.price(e().cost)}</UI.Hint>
                    </UI.Inline>
                  </UI.Button>
                  <UI.Hint>
                    {txt("Both keep their day jobs.", "Chacun garde son poste.")} {offline()}
                  </UI.Hint>
                </UI.Group>
              }
            >
              <Work />
            </Show>
          </UI.Group>
          <Show when={e().latest}>
            <Latest />
          </Show>
        </UI.Group>
      </Show>
    </UI.Disclosure>
  )
}

export type BranchChoice = "ally" | "mutiny"
export function BallotFork(
  props: Props & {
    choice: BranchChoice | null
    ask: (choice: BranchChoice) => void
    cancel: () => void
    families: () => void
  },
) {
  const town = () => props.game.campaign!.town
  const e = () => town().evening!
  const txt = (en: string, fr: string) => (props.fr ? fr : en)
  let controls!: HTMLDivElement
  const consider = (which: BranchChoice) => {
    props.ask(which)
    // Keep the safe exit first for keyboard users. On a short display the
    // pending consequences and both buttons must remain visible together.
    queueMicrotask(() => {
      controls?.querySelector<HTMLButtonElement>("[data-branch=cancel]")?.focus({ preventScroll: true })
      controls?.scrollIntoView({ block: "nearest" })
    })
  }
  const possible = (ally: boolean) => props.game.bubble.reachFromBase >= 1 && (!ally || town().supplies >= 6)
  const effect = (ally: boolean) => {
    const trust = town().trust
    return (
      (ally
        ? txt("6 packs · New ally", "6 colis · Nouvel allié")
        : txt("Rebellion · +25 work per gathering shift", "Rébellion · +25 par quart de veillée")) +
      " · " +
      txt("Trust ", "Confiance ") +
      trust +
      "% → " +
      Math.min(100, Math.max(0, trust + (ally ? 10 : -15))) +
      "%"
    )
  }
  return (
    <UI.Section class="tw-box">
      <Show
        when={e().found[2]}
        fallback={
          <UI.Button class="tw-link" onClick={props.families}>
            {txt(
              "To hear one last request, make Johnny’s ballot box at a gathering.",
              "Fabrique l’urne de Johnny en veillée pour entendre une dernière requête.",
            )}{" "}
            →
          </UI.Button>
        }
      >
        <UI.Group class="tw-carriers">
          <ObjectStamp project="ballot" owned={true} />
          <UI.MinorHeading>{txt("The ballot carriers", "Les porteurs d’urne")}</UI.MinorHeading>
        </UI.Group>
        <Show
          when={e().branch == null}
          fallback={
            <UI.Paragraph data-evening="verdict">
              {e().branch
                ? txt(
                    "They left with six packs and an alliance. They still send us the minutes of every meeting.",
                    "Ils partent avec six colis et un pacte. Ils nous envoient toujours le compte rendu de chaque réunion.",
                  )
                : txt(
                    "They took the box and rebelled. We can finally hear each other. Every gathering now earns 25 more work per shift.",
                    "Ils ont emporté l’urne et se sont révoltés. On s’entend enfin. Chaque quart de veillée rapporte 25 points de plus.",
                  )}
            </UI.Paragraph>
          }
        >
          <UI.Paragraph class="tw-quote">
            {txt(
              "“Everyone else gets a chair. We’d like to put our box down. Somewhere with a postcode.”",
              "« Tous les autres ont une chaise. On aimerait poser notre urne. Quelque part avec un code postal. »",
            )}
          </UI.Paragraph>
          <UI.Paragraph>
            {txt(
              "They claim the next protected border site, even a relay if necessary. Leave this unanswered to keep the village together. You’ll forgo both benefits.",
              "Ils prendront le prochain site protégé à la frontière, même un relais si nécessaire. Sans réponse, le village reste uni et renonce aux deux avantages.",
            )}
          </UI.Paragraph>
          <UI.Group class="tw-cards">
            <Index each={["ally", "mutiny"] as const}>
              {(option, i) => (
                <UI.Button
                  class="tw-action"
                  classList={{ "tw-warn": i === 1 }}
                  data-branch={option()}
                  aria-pressed={props.choice === option()}
                  disabled={!possible(i === 0)}
                  onClick={() => consider(option())}
                >
                  <UI.Inline>
                    <UI.Strong>
                      {i === 0
                        ? txt("Give them provisions", "Donner des provisions")
                        : txt("Refuse the pact", "Refuser le pacte")}
                    </UI.Strong>
                    <UI.Hint>{effect(i === 0)}</UI.Hint>
                  </UI.Inline>
                </UI.Button>
              )}
            </Index>
          </UI.Group>
          <Show when={!possible(false)}>
            <UI.Hint class="tw-warn">
              {txt("Requires Bubble ring 1.", "Il faut une Bulle de rang 1.")}
            </UI.Hint>
          </Show>
          <Show when={props.choice} keyed>
            {(pending) => (
              <UI.Group ref={controls} class="tw-alert">
                <UI.Hint role="status">
                  {txt("Until the next Tuning", "Jusqu’au prochain accord")} · {effect(pending === "ally")}
                </UI.Hint>
                <UI.Group class="tw-tools">
                  <UI.Button data-branch="cancel" onClick={props.cancel}>
                    {txt("Cancel", "Annuler")}
                  </UI.Button>
                  <UI.Button
                    class="tw-gold"
                    data-branch="confirm"
                    disabled={!possible(pending === "ally")}
                    onClick={() => props.send({ evening: { branch: pending === "ally" } })}
                  >
                    {pending === "ally"
                      ? txt("Spend 6 packs", "Dépenser 6 colis")
                      : txt("Accept rebellion", "Accepter la rébellion")}
                  </UI.Button>
                </UI.Group>
              </UI.Group>
            )}
          </Show>
        </Show>
      </Show>
    </UI.Section>
  )
}
