import { createEffect, createSignal, Index, Show } from "solid-js"
import {
  TOWN_CARGO,
  CREW_FIELD,
  TOWN_DISPATCH_HOLDS,
  TOWN_EXPEDITIONS,
  TOWN_RETURNS,
  type SimulationSnapshot,
  type TownCommand,
  type TownDispatchOrder,
  type TownDispatchRoute,
  type TownPostPrice,
  type TownTeam,
} from "@aedventure/add-runtime-client"
import { Guides, FieldBenefit } from "./town-guides"
import { CarrierBenefit, partySize, porters, staffing } from "./town-company"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"

type Copy = readonly [string, string]
const duration = (value: number) => {
  const total = Math.ceil(value)
  const minutes = Math.floor(total / 60)
  return minutes ? minutes + " min" + (total % 60 ? " " + (total % 60) + " s" : "") : total + " s"
}
const resources: (keyof TownPostPrice)[] = [
  "stone",
  "water",
  "echoShards",
  "signalScrap",
  "harmonicResidue",
  "supplies",
  "gears",
  "notes",
  "chorus",
]

function Lantern(props: { online: boolean }) {
  return (
    <UI.Drawing
      class="tw-signal"
      classList={{ "tw-good": props.online }}
      aria-hidden="true"
      viewBox="0 0 52 48"
      stroke="currentColor"
      fill="none"
      stroke-width="1.6"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <UI.Path d="M25 10V4Q27 0 32 4V10M20 11L24 9H33L37 12L40 17H17Z M20 17L22 36H35L37 17 M23 36L19 40H38L34 36 M25 19L26 33 M32 19L31 33 M22 30H35 M22 24H36" />
      <UI.Path d="M13 14Q6 21 13 28M9 10Q-2 21 9 32 M42 14Q49 21 42 28 M46 10Q56 21 46 32" />
      <UI.Path
        fill="currentColor"
        opacity=".27"
        stroke="none"
        d="M20 17L22 36H35L37 17Z M12 43L35 40 47 43 26 45Z"
      />
      <UI.Path fill="currentColor" d="M27 29Q24 27 29 20Q34 25 30 29Z" />
    </UI.Drawing>
  )
}

export function CrewDesk(props: {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: TownCommand) => void
  recalling: boolean
  ask: (active: boolean) => void
  cancel: () => void
}) {
  const txt = (en: string, fr: string) => (props.fr ? fr : en)
  const copy = (p: Copy) => txt(...p)
  const t = () => props.game.campaign!.town
  const desk = () => t().dispatch!
  const routes = () => desk().routes
  const [picked, pick] = createSignal(
    Math.max(
      0,
      routes().findIndex((r) => !!r.job),
    ),
  )
  const [open, toggle] = createSignal(false)
  const route = () => routes()[picked()]
  const job = () => route().job
  const title = () => TOWN_EXPEDITIONS[route().target]
  const send = (dispatch: TownDispatchOrder) => props.send({ dispatch })
  const amount = (n: number) => String(Math.floor(n * 100) / 100).replace(".", txt(".", ","))
  const packs = (n: number) => n + (n === 1 ? txt(" pack", " colis") : txt(" packs", " colis"))
  const available = (key: keyof TownPostPrice) => {
    switch (key) {
      case "water":
      case "chorus":
      case "stone":
        return props.game.resources[key]
      case "gears":
      case "notes":
      case "supplies":
        return t()[key]
      default:
        return props.game.resonance.materials[key]
    }
  }
  const station = (team: TownTeam) => {
    const names = team.members
      ?.map((id) => t().band?.members.find((p) => p.id === id)?.voice.name)
      .filter(Boolean)
      .join(", ")
    const seats = staffing(team, props.fr)
    return names ? names + " · " + seats : seats
  }
  const warning = (team: TownTeam) => {
    const role = props.game.roster.crewByRole
    if (team.bass > 0 && team.bass === role["role.crystal_bassline"])
      return txt("Last drummer. Only the Hero or the Crystal can sustain Bassline.",
        "Dernier tambour. Seuls le héros ou le Cristal peuvent maintenir les Basses.")
    if (team.chorus > 0 && team.chorus === role["role.crystal_chorus"])
      return txt("Last singer. The posts may go dark.", "Dernière voix. Les postes risquent de s’éteindre.")
    if (team.harmonics > 0 && team.harmonics === role["role.crystal_harmonics"])
      return txt(
        "Last Synth. The Bubble may shrink and call distant crews home.",
        "Dernier synthé. La Bulle peut se rétracter et rappeler les équipes éloignées.",
      )
    return ""
  }
  const lamp = (r: TownDispatchRoute) => (r.online ? txt("Lit", "Allumé") : txt("Dark", "Éteint"))
  const position = (r: TownDispatchRoute) => (r.job ? duration(r.job.remaining) : r.deployed ? lamp(r) : "")
  const clock = () =>
    props.game.campaign!.orders === "watch"
      ? txt(
          "Watch pauses trips and post timers while away.",
          "En Veille, trajets et postes sont suspendus pendant ton absence.",
        )
      : txt("Trips and posts continue while away.", "Trajets et postes continuent pendant ton absence.")
  const rec = () => route().last
  const cargo = () => {
    const r = rec()!.report
    const values: [keyof typeof TOWN_CARGO, number][] = [
      ["stone", r.stoneGained],
      ["water", r.waterGained],
      ["vibes", r.vibesGained],
      ["echoShards", r.echoShardsGained],
      ["signalScrap", r.signalScrapGained],
      ["harmonicResidue", r.harmonicResidueGained],
      ["clues", r.clues],
      ["dungeonLeads", r.dungeonLeads],
    ]
    return values
      .filter(([, n]) => n > 0)
      .map(([k, n]) => copy(TOWN_CARGO[k]) + " +" + amount(n))
      .join(" · ")
  }
  const working = () => job()?.reason === "home" && !job()?.resting
  let pending!: HTMLDivElement
  const recall = () => {
    props.ask(true)
    queueMicrotask(() => {
      pending?.querySelector<HTMLButtonElement>("[data-crew=cancel]")?.focus({ preventScroll: true })
      pending?.scrollIntoView({ block: "nearest" })
    })
  }
  createEffect(() => {
    if (props.recalling && (!open() || !working())) props.ask(false)
  })
  const Status = () => (
    <UI.Group>
      <UI.Hint class="tw-gold">
        {desk().available} {txt("available", "disponibles")} · {desk().away} {txt("assigned", "en mission")} ·{" "}
        {routes().filter((r) => !!r.job).length}/{desk().slots} {txt("trips", "trajets")}
      </UI.Hint>
      <UI.Hint>{clock()}</UI.Hint>
      <UI.Label class="tw-route">
        <UI.Select
          aria-label={txt("Crew destination", "Destination de l’équipe")}
          data-crew="target"
          value={picked()}
          onChange={(event) => {
            props.ask(false)
            pick(Number(event.currentTarget.value))
          }}
        >
          <Index each={routes()}>
            {(r, i) => (
              <UI.Option value={i}>
                {copy(TOWN_EXPEDITIONS[r().target].name)}
                {position(r()) ? " · " + position(r()) : ""}
              </UI.Option>
            )}
          </Index>
        </UI.Select>
      </UI.Label>
      <UI.Hint>
        <Show when={route().steps} fallback={txt("Based at Studio Echo", "Depuis le Studio Echo")}>
          {route().steps * 3} km · {txt("Bubble ring ", "Bulle au rang ")}
          {route().ring}
        </Show>
        <Show when={route().deployed}>
          {" · "}
          {route().permanent ? txt("Permanent", "Permanent") : duration(route().lifetime)}
        </Show>
      </UI.Hint>
      <UI.Paragraph class="tw-quote">{copy(title().premise)}</UI.Paragraph>
      <UI.Hint>{copy(title().yield)}</UI.Hint>
      <Show when={route().deployed}>
        <UI.Hint classList={{ "tw-good": route().online, "tw-warn": !route().online }}>
          {lamp(route())} · {txt("Chorus", "Chœur")} −{String(route().upkeep).replace(".", txt(".", ","))}/s
        </UI.Hint>
        <UI.Hint>
          {txt(
            "When lit, rest here to recover twice as fast. Power or route loss calls the crew home.",
            "Poste allumé, le repos sur place est deux fois plus rapide. Une coupure de courant ou de route rappelle l’équipe.",
          )}
        </UI.Hint>
      </Show>
    </UI.Group>
  )
  const PostBill = () => {
    const plan = () => route().price
    return (
      <UI.Group>
        <UI.Hint>
          {route().deployed
            ? txt(
                "A permanent post halves upkeep. After Tuning it needs cover and Chorus again.",
                "Un poste permanent réduit l’entretien de moitié. Après l’accord, il lui faudra la Bulle et du Chœur.",
              )
            : txt("A listening post opens this route for ", "Un poste d’écoute ouvre ce trajet pendant ") +
              duration(route().lifespan) +
              txt(
                ". Rest here twice as fast. A broken route recalls the crew.",
                ". Repos deux fois plus rapide sur place. Une coupure rappelle l’équipe.",
              )}
        </UI.Hint>
        <UI.Group class="tw-bill">
          <Index each={resources}>
            {(k) => (
              <Show when={plan()[k()]}>
                <UI.Hint classList={{ "tw-warn": available(k()) < plan()[k()] }}>
                  {copy(TOWN_CARGO[k()])}{" "}
                  <UI.Strong>
                    {amount(available(k()))} / {plan()[k()]}
                  </UI.Strong>
                </UI.Hint>
              </Show>
            )}
          </Index>
        </UI.Group>
        <Show when={route().lock} keyed>
          {(reason) => <UI.Hint class="tw-warn">{copy(TOWN_DISPATCH_HOLDS[reason])}</UI.Hint>}
        </Show>
        <UI.Button
          data-crew="build"
          class="tw-action tw-primary"
          disabled={!!route().lock}
          onClick={() => send(route().deployed ? { refit: route().target } : { deploy: route().target })}
        >
          <UI.Inline>
            <UI.Strong>
              {route().deployed
                ? txt("Make permanent", "Rendre permanent")
                : txt("Build a listening post", "Installer un poste d’écoute")}
            </UI.Strong>
            <UI.Hint>
              {txt("Cost above · Chorus", "Coût ci-dessus · Chœur")} −
              {String(route().nextUpkeep).replace(".", txt(".", ","))}/s
            </UI.Hint>
          </UI.Inline>
        </UI.Button>
      </UI.Group>
    )
  }
  const Choices = () => (
    <UI.Group>
      <UI.Hint>
        {txt(
          "These workers leave the Crystal. Lower output can shrink the Bubble. An extra scout searches faster and brings an extra shard.",
          "L’équipe quitte le Cristal, ce qui peut réduire la Bulle. Un renfort accélère les recherches et rapporte un éclat de plus.",
        )}
      </UI.Hint>
      <Guides
        town={t()}
        route={route()}
        fr={props.fr}
        send={send}
        duration={duration}
        packs={packs}
        warning={warning}
      >
        <Index each={route().offers}>
          {(plan, i) => (
            <UI.Button
              class="tw-action"
              classList={{ "tw-primary": i === 0 }}
              data-crew={i === 0 ? "send" : "support"}
              disabled={!!plan().hold}
              onClick={() => send({ send: { target: route().target, extra: i === 1, team: plan().team } })}
            >
              <UI.Inline>
                <UI.Strong>
                  {txt("Send ", "Envoyer ")}
                  {plan().count} · {duration(plan().duration)}
                </UI.Strong>
                <UI.Hint>
                  {station(plan().team)}
                  {plan().supplies ? " · " + packs(plan().supplies) : ""}
                </UI.Hint>
                <Show when={plan().hold} keyed>
                  {(reason) => <UI.Hint class="tw-warn">{copy(TOWN_DISPATCH_HOLDS[reason])}</UI.Hint>}
                </Show>
                <Show when={!plan().hold && warning(plan().team)}>
                  {(notice) => <UI.Hint class="tw-warn">{notice()}</UI.Hint>}
                </Show>
              </UI.Inline>
            </UI.Button>
          )}
        </Index>
      </Guides>
      <UI.Hint>
        {txt(
          "Clockwork opens a second route. A stylus gauge adds repeat orders.",
          "L’Horlogerie ouvre un second trajet. Le gabarit permet de répéter les missions.",
        )}
      </UI.Hint>
    </UI.Group>
  )
  const Working = () => {
    const j = () => job()!
    const price = () => j().brief?.carriers?.packs ?? route().offers[Number(j().extra)].supplies
    return (
      <UI.Group>
        <UI.Strong class="tw-gold">
          {j().resting
            ? txt("Recovering at the Studio", "En convalescence au Studio")
            : working()
              ? txt("Crew on the road", "Équipe en route")
              : copy(TOWN_RETURNS[j().reason])}
        </UI.Strong>
        <UI.Group class="tw-shift">
          <UI.Group>
            <UI.Accent style={geometry.progress(route().fraction, 1)} />
          </UI.Group>
          <UI.Strong>{duration(j().remaining)}</UI.Strong>
        </UI.Group>
        <UI.Hint>
          {txt("Away from the Crystal", "Loin du Cristal")} · {station(j().team)}
        </UI.Hint>
        <Show when={!j().resting && j().reason !== "home" && !j().rescued}>
          <UI.Button disabled={t().supplies<2} onClick={() => send({rescue:{target:route().target,job:j().id}})}>
            {txt("Send relief · −2 packs · halve return time", "Envoyer une relève · −2 colis · retour deux fois plus rapide")}
          </UI.Button>
        </Show>
        <Show when={j().rescued}><UI.Hint>{txt("Relief sent. Cargo unchanged.", "Relève envoyée. Butin inchangé.")}</UI.Hint></Show>
        <Show when={j().brief}>
          {(brief) => (
            <UI.Hint data-crew="exposure">
              {txt("Projected field exposure", "Exposition prévue sur le terrain")} · {brief().exposure}%
              {" · "}
              {txt("recovery after return", "de repos au retour")} · {duration(brief().recoverySeconds)}
            </UI.Hint>
          )}
        </Show>
        <Show when={j().brief?.carriers}>
          {(c) => (
            <UI.Disclosure data-company="away">
              <UI.Summary>
                {partySize(j().team)} {txt("travellers", "voyageurs")} · {packs(price())}
              </UI.Summary>
              <UI.Hint>
                {txt("Porters", "Porteurs")} ·{" "}
                {porters(t(), j().brief!)
                  .map((m) => m.voice.name)
                  .join(", ")}
              </UI.Hint>
              <Show when={j().reason === "home"}>
                <CarrierBenefit offer={c()} fr={props.fr} />
              </Show>
            </UI.Disclosure>
          )}
        </Show>
        <Show when={j().reason === "home" && j().brief}>
          {(brief) => <FieldBenefit brief={brief()} fr={props.fr} />}
        </Show>
        <Show when={j().repeats}>
          <UI.Button
            class="tw-link"
            data-crew="stop"
            onClick={() => send({ repeat: { target: route().target, count: 0 } })}
          >
            {txt("Cancel repeats", "Annuler les reprises")} · {j().repeats}
            <Show when={j().brief?.carriers}>
              {" "}
              · {txt("up to", "jusqu’à")} {packs(price() * j().repeats)}
            </Show>
          </UI.Button>
        </Show>
        <Show when={working()}>
          <Show when={desk().automation && j().repeats === 0}>
            <UI.Group class="tw-tools">
              <UI.Button
                data-crew="again"
                onClick={() => send({ repeat: { target: route().target, count: 1 } })}
              >
                {txt("Repeat once", "Reprendre 1 fois")}
              </UI.Button>
              <UI.Button
                data-crew="thrice"
                onClick={() => send({ repeat: { target: route().target, count: 3 } })}
              >
                {txt("Repeat 3 times", "Reprendre 3 fois")}
              </UI.Button>
            </UI.Group>
            <UI.Hint>
              <Show
                when={price()}
                fallback={txt("This route needs no packs.", "Aucun colis requis sur ce trajet.")}
              >
                {packs(price())}
                {txt(
                  " per repeat. Stops if time runs out or fewer than one pack each would remain.",
                  " par reprise. Arrêt si le temps manque ou s’il reste moins d’un colis par habitant.",
                )}
              </Show>
            </UI.Hint>
          </Show>
          <UI.Button class="tw-link" data-crew="recall" onClick={recall}>
            {txt("Call back…", "Rappeler…")}
          </UI.Button>
          <Show when={props.recalling}>
            <UI.Group ref={pending} class="tw-alert">
              <UI.Hint role="status">
                {txt("Home in ", "Retour dans ")}
                {duration(route().recall)} · {Math.floor(route().fraction * 66)}%
                {txt(
                  " of the haul. Items round down. No completion or repeats.",
                  " du butin. Objets arrondis à l’entier inférieur. Mission interrompue, sans reprise.",
                )}
                <Show when={j().brief?.carriers}> {txt("No porter bonus.", "Sans bonus de portage.")}</Show>
              </UI.Hint>
              <UI.Group class="tw-tools">
                <UI.Button data-crew="cancel" onClick={props.cancel}>
                  {txt("Cancel", "Annuler")}
                </UI.Button>
                <UI.Button
                  data-crew="confirm"
                  class="tw-gold"
                  onClick={() => send({ recall: route().target })}
                >
                  {txt("Call back now", "Rappeler l’équipe")}
                </UI.Button>
              </UI.Group>
            </UI.Group>
          </Show>
        </Show>
      </UI.Group>
    )
  }
  const Last = () => {
    const last = () => rec()!
    const guide = () => t().band?.members.find((m) => m.id === last().brief?.team.members[0])?.voice.name
    const narrative = () => {
      const lines = title().returns
      return copy(lines[(route().completed - 1) % lines.length])
    }
    return (
      <UI.Disclosure class="tw-last" open={!job()}>
        <UI.Summary>
          <UI.Strong>
            {copy(TOWN_RETURNS[last().reason])}
            <Show when={route().completed > 0}> · {route().completed}×</Show>
          </UI.Strong>
        </UI.Summary>
        <UI.Hint data-crew="cargo" class="tw-good">
          {txt("Last return", "Dernier retour")} · {cargo() || txt("No cargo", "Aucun butin")}
        </UI.Hint>
        <Show when={last().team}>
          {(team) => <UI.Hint>{station(team())}</UI.Hint>}
        </Show>
        <Show when={last().missedBassRate}>
          <UI.Hint data-crew="lost-beats">
            {txt("Drummers away", "Tambours absents")} · −{amount(last().missedBassRate)}
            {txt(" Bassline/s at return rates. Check Crystal staffing before another trip.",
              " Basses/s au tarif du retour. Vérifie les postes du Cristal avant de repartir.")}
          </UI.Hint>
        </Show>
        <Show when={last().investigation !== undefined}>
          <UI.Hint>{txt("Guide surveyed a visited hex", "Le guide a étudié une case visitée")} · #{last().investigation} · {txt("+1 field note, +1 ration", "+1 note de terrain, +1 ration")}</UI.Hint>
        </Show>
        <Show when={last().report.wounds}>
          <UI.Hint>
            {txt("Wounds", "Blessures")} · {last().report.wounds} ·{" "}
            {last().brief?.craft === "healer"
              ? txt("30 s of rest each", "30 s de repos chacune")
              : txt("60 s of rest each", "60 s de repos chacune")}
          </UI.Hint>
        </Show>
        <Show when={last().revealed.length}>
          <UI.Hint>
            {txt("New hexes on the map", "Nouvelles cases sur la carte")} · {last().revealed.length}
          </UI.Hint>
        </Show>
        <Show when={last().reason === "home"}>
          <Show when={last().brief?.carriers}>
            {(c) => (
              <UI.Hint data-company="receipt">
                {partySize(last().brief!.team)} {txt("travellers", "voyageurs")} · {packs(c().packs)}{" "}
                {txt("spent", "dépensés")}
              </UI.Hint>
            )}
          </Show>
          <Show
            when={last().brief?.craft}
            fallback={<UI.Paragraph class="tw-quote">{narrative()}</UI.Paragraph>}
          >
            {(trade) => (
              <UI.Paragraph data-crew="field-note" class="tw-quote">
                <Show when={guide()}>{(name) => <UI.Strong>{name()} · </UI.Strong>}</Show>«{" "}
                {copy(CREW_FIELD[trade()].note)} »
              </UI.Paragraph>
            )}
          </Show>
        </Show>
        <Show when={last().stopped}>
          <UI.Hint class="tw-warn">
            {txt(
              "Repeats ended to protect the crew, supplies or the time needed to return.",
              "Reprises interrompues pour préserver l’équipe, les réserves ou le temps du retour.",
            )}
          </UI.Hint>
        </Show>
      </UI.Disclosure>
    )
  }
  return (
    <UI.Disclosure class="tw-desk" name="town-opportunities" onToggle={(ev) => toggle(ev.currentTarget.open)}>
      <UI.Summary data-crew="open">
        <Lantern online={routes().some((r) => r.deployed && r.online)} />
        <UI.Inline>
          <UI.Strong>{txt("Crew expeditions", "Expéditions")}</UI.Strong>
          <UI.Hint>
            {desk().away
              ? desk().away + txt(" away from the Crystal", " loin du Cristal")
              : txt("Send a scout from the Crystal", "Envoyer un éclaireur du Cristal")}
          </UI.Hint>
        </UI.Inline>
      </UI.Summary>
      <Show when={open()}>
        <UI.Group class="tw-fire">
          <Status />
          <UI.Group>
            <Show
              when={job()}
              fallback={
                <Show when={route().target === "local" || route().deployed} fallback={<PostBill />}>
                  <Choices />
                </Show>
              }
            >
              <Working />
            </Show>
            <Show when={route().deployed}>
              <Show when={!route().permanent}>
                <UI.Disclosure>
                  <UI.Summary data-crew="upgrade">
                    {txt("Make this post permanent", "Pérenniser ce poste")}
                  </UI.Summary>
                  <PostBill />
                </UI.Disclosure>
              </Show>
              <Show when={!job()}>
                <UI.Button class="tw-link" data-crew="power" onClick={() => send({ power: route().target })}>
                  {route().paused
                    ? txt("Restore power", "Rallumer le poste")
                    : txt("Switch off upkeep", "Couper le courant")}
                </UI.Button>
              </Show>
            </Show>
          </UI.Group>
          <Show when={rec()}>
            <Last />
          </Show>
        </UI.Group>
      </Show>
    </UI.Disclosure>
  )
}
