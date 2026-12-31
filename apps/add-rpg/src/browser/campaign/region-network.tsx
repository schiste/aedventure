import { createEffect, createMemo, createSignal, For, on, Show } from "solid-js"
import {
  PARIS_LETTERS,
  REGION_NETWORK_ACTIONS,
  REGION_PLACES,
  REGION_TACTICS,
  TOWN_FAMILIES,
  type RegionCommand,
  type RegionMember,
  type RegionNetworkOffer,
  type RegionTactic,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

const identity = ([household, generation]: RegionMember) => {
  const family = TOWN_FAMILIES[household]
  return family.names[(Math.max(1, generation) - 1) % family.names.length] + " " + family.family
}

const manual: RegionTactic[] = ["move", "hold", "screen", "column", "defend", "focus", "rally", "delegate"]
const noTraveller = ["claim", "sanction", "lift"]
const needsReview = ["guard", "spy", "sanction", "federate"]

export function NetworkPanel(p: {
  game: SimulationSnapshot
  fr: boolean
  site: number
  send: (cmd: RegionCommand) => void
  select: (site: number) => void
}) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const loc = (copy: readonly [string, string]) => t(...copy)
  const campaign = () => p.game.campaign!
  const region = () => campaign().region
  const net = () => region().network
  const local = () => net()?.places[p.site]
  const offers = () => net()?.offers?.[p.site] ?? []
  const job = () => net()?.jobs.find((other) => other.site === p.site)
  const otherJobs = () => net()?.jobs.filter((other) => other.site !== p.site)
  const people = () => net()?.residents ?? []
  const [escort, choose] = createSignal(0)
  const [pending, review] = createSignal<RegionNetworkOffer>()
  const [away, arm] = createSignal(false)
  const episode = () => net()?.stations.length ?? 0
  let disclosure!: HTMLDetailsElement
  createEffect(on(() => p.site, () => {
    review(undefined)
    arm(false)
    if (disclosure) disclosure.open = false
  }))
  createEffect(on(createMemo(() => net()?.seal), () => {
    review(undefined)
    arm(false)
  }))
  const person = () => people().find(([slot]) => slot === escort()) ?? people()[0]
  const price = (amount: number) => amount + t(amount === 1 ? " pack" : " packs", amount === 1 ? " colis" : " colis")
  const affordable = (amount: number) => amount === 0 || campaign().town.supplies >= amount + region().reserve
  const start = (offer: RegionNetworkOffer) => {
    const member = person() ?? [0, 0] as RegionMember
    p.send({ network: { start: { site: p.site, seal: net()!.seal, action: offer.action, member, away: away() } } })
    review(undefined)
    arm(false)
  }
  const order = (stance: RegionTactic) => {
    const current = job()
    if (current) p.send({ network: { order: { site: current.site, seal: current.seal, stance } } })
  }
  return (
    <Show when={net() && (offers().length || local()?.seen != null || job() || otherJobs()?.length)}>
      <UI.Disclosure class="rg-notes rg-letter" data-region-network ref={disclosure}>
        <UI.Summary>
          {job()?.front ? t("Convoy under escort", "Convoi sous escorte") : t("Regional corridors", "Routes régionales")}
        </UI.Summary>
        <For each={otherJobs()}>
          {(other) => (
            <UI.Button class="rg-act secondary" onClick={() => p.select(other.site)} data-region-front-link={other.site}>
              {REGION_PLACES[other.site].name} · {loc(REGION_NETWORK_ACTIONS[other.action])} →
            </UI.Button>
          )}
        </For>
        <Show when={local()?.seen != null}>
          <UI.Paragraph>
            {t("Scout report, turn ", "Rapport de reconnaissance, tour ")}{local()?.seen}
            {region().turn - local()!.seen! > 6 ? t(" · out of date", " · périmé") : ""}
            <Show when={local()?.passage && local()!.passage > region().turn}>
              {local()!.passage === 4294967295
                ? t(" · federal passage", " · passage fédéral")
                : t(" · passage until turn ", " · passage ouvert jusqu’au tour ") + local()!.passage}
            </Show>
            <Show when={local()?.claim}>{t(" · claim recorded", " · revendication inscrite")}</Show>
            <Show when={local()?.studied}>{t(" · method recorded", " · méthode relevée")}</Show>
          </UI.Paragraph>
          <Show when={local()!.embargo > region().turn}>
            <UI.Paragraph class="rg-warning">
              {t("Trade suspended until turn ", "Commerce suspendu jusqu’au tour ")}{local()?.embargo}
            </UI.Paragraph>
          </Show>
          <Show when={local()?.blocked}>
            <UI.Paragraph class="rg-warning">
              {t("The branch is blocking supply traffic. Send an envoy or escort a convoy.", "La branche bloque les vivres. Envoie un émissaire ou escorte un convoi.")}
            </UI.Paragraph>
          </Show>
        </Show>
        <Show when={net()!.returned > 0}>
          <UI.Hint>{price(net()!.returned)} {t("waiting for room in the Studio stores", "en attente de place au dépôt du Studio")}</UI.Hint>
        </Show>
        <Show when={p.site === 10 && (episode() > 0 || offers().some(({ action }) => action === "neutral"))}>
          <Show when={episode() > 0}>
            <UI.Paragraph>{loc(PARIS_LETTERS[episode() - 1][net()!.stations[episode() - 1]])}</UI.Paragraph>
          </Show>
          <Show when={PARIS_LETTERS[episode()]}>
            {(letter) => <>
              <UI.Strong>{loc(letter().title)}</UI.Strong>
              <UI.Paragraph>{loc(letter().question)}</UI.Paragraph>
            </>}
          </Show>
        </Show>
        <Show when={job()}>
          {(current) => <UI.Group class="rg-contract" data-network-job={current().action}>
            <UI.Paragraph>
              {identity(current().member)} · {price(current().price)}
              <Show when={!current().front}>{t(" · turns left ", " · tours restants ")}{current().left}</Show>
            </UI.Paragraph>
            <Show when={current().front}>
              {(front) => <>
                <UI.Paragraph>
                  {front().live ? t("Your command", "À tes ordres") : t("Escort advances under cover", "L’escorte avance à couvert")}
                  {" · "}{Math.max(0, Math.ceil(10 - front().elapsed))}s
                </UI.Paragraph>
                <UI.Progress max={12} value={front().position} aria-label={t("Corridor distance", "Distance parcourue")} />
                <UI.Hint>{t("Escort resolve ", "Moral de l’escorte ")}{front().guard}/10 · {t("Opposition ", "Opposition ")}{front().threat}</UI.Hint>
                <UI.Group class="rg-neighbours">
                  <For each={front().live ? manual : ["take" as const]}>
                    {(stance) => (
                      <UI.Button
                        data-region-tactic={stance}
                        disabled={stance === "screen" ? front().screen : stance === "column" ? !front().screen : front().stance === stance}
                        onClick={() => order(stance)}
                      >{loc(REGION_TACTICS[stance])}</UI.Button>
                    )}
                  </For>
                </UI.Group>
              </>}
            </Show>
            <UI.Button class="rg-act secondary" data-region-tactic="retreat" onClick={() => order("retreat")}>
              {loc(REGION_TACTICS.retreat)}
            </UI.Button>
          </UI.Group>}
        </Show>
        <Show when={!job() && offers().some(({ action }) => !noTraveller.includes(action))}>
          <Show when={people().length} fallback={<UI.Hint>{t("A resident needs to be rested and free from a post.", "Il faut une personne reposée, sans poste.")}</UI.Hint>}>
            <UI.Label class="rg-act secondary">
              {t("Traveller", "Voyageur")}
              <UI.Select value={person()?.[0]} onChange={(e) => choose(Number(e.currentTarget.value))}>
                <For each={people()}>{(member) => <UI.Option value={member[0]}>{identity(member)}</UI.Option>}</For>
              </UI.Select>
            </UI.Label>
          </Show>
        </Show>
        <Show when={!job() && offers().length > 0 && !offers().some((offer) => affordable(offer.price))}>
          <UI.Hint>{t("The Studio’s reserve is still protected.", "La réserve du Studio reste protégée.")}</UI.Hint>
        </Show>
        <Show when={pending()} fallback={
          <For each={offers()}>
            {(offer) => (
              <UI.Button
                class="rg-act secondary"
                data-network-action={offer.action}
                disabled={!affordable(offer.price) || (!person() && !noTraveller.includes(offer.action))}
                onClick={() => needsReview.includes(offer.action) ? review(offer) : start(offer)}
              >
                <UI.Inline>{loc(REGION_NETWORK_ACTIONS[offer.action])}</UI.Inline>
                <UI.Inline>{price(offer.price)}{offer.turns ? " · " + offer.turns + t(" turns", " tours") : ""}</UI.Inline>
              </UI.Button>
            )}
          </For>
        }>
          {(offer) => <UI.Group class="rg-contract">
            <UI.Paragraph class="rg-warning">
              {offer().action === "guard"
                ? t("The escort may lose all three packs. The party returns after the crossing or withdrawal.", "L’escorte risque les trois colis. Le groupe rentre après la traversée ou le repli.")
                : offer().action === "spy"
                  ? t("The scout may be recognised. The Studio can lose one trust.", "On peut reconnaître l’éclaireur. Le Studio risque un point de confiance.")
                  : offer().action === "sanction"
                    ? t("Trade pauses for four turns. You can lift the restriction sooner.", "Le commerce est suspendu pour quatre tours. Tu peux lever la restriction avant.")
                    : t("The branch keeps its council. Both communities gain lasting passage.", "La branche garde son conseil. Les deux communautés obtiennent un passage durable.")}
            </UI.Paragraph>
            <Show when={offer().action === "guard" && campaign().orders === "patrol"}>
              <UI.Label class="rg-act secondary">
                {t("Authorize the escort while away", "Autoriser l’escorte en ton absence")}
                <UI.Input type="checkbox" checked={away()} onChange={(e) => arm(e.currentTarget.checked)} />
              </UI.Label>
            </Show>
            <UI.Button class="rg-act danger" data-network-confirm disabled={(!person() && !noTraveller.includes(offer().action)) || !affordable(offer().price)} onClick={() => start(offer())}>
              {offer().action === "guard" ? t("Confirm the guarded crossing", "Confirmer la traversée sous escorte") : t("Confirm", "Confirmer")}
            </UI.Button>
            <UI.Button class="rg-act secondary" onClick={() => { review(undefined); arm(false) }}>
              {t("Cancel", "Annuler")}
            </UI.Button>
          </UI.Group>}
        </Show>
      </UI.Disclosure>
    </Show>
  )
}
