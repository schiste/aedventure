import { type JSX, createSignal, createMemo, createEffect, on, Index, Show } from "solid-js"
import {
  CREW_FIELD,
  CREW_TRACKS,
  CREW_TRADES,
  TOWN_POLITICS,
  TOWN_TRAITS,
  TOWN_DISPATCH_HOLDS,
  type TownBrief,
  type TownTeam,
  type Town,
  type TownDispatchOrder,
  type TownDispatchRoute,
} from "@aedventure/add-runtime-client"
import { CarrierBenefit, Company, partySize, porters, withPorters } from "./town-company"
import * as UI from "./design/elements"

type Props = {
  children: JSX.Element
  town: Town
  fr: boolean
  route: TownDispatchRoute
  send: (cmd: TownDispatchOrder) => void
  duration: (value: number) => string
  packs: (value: number) => string
  warning: (team: TownTeam) => string
}
type Copy = readonly [string, string]

export function FieldBenefit(p: { brief: TownBrief; fr: boolean }) {
  const local = (a: Copy) => a[p.fr ? 1 : 0]
  return (
    <UI.Hint class="tw-good" data-crew="specialty">
      <Show
        when={p.brief.craft}
        fallback={local([
          "Give the guide one lesson in Crystal crew to use a trade.",
          "Donne une leçon au guide dans Équipe du Cristal pour activer son métier.",
        ])}
      >
        {(trade) => (
          <>
            {local(CREW_TRADES[trade()])} · {local(CREW_FIELD[trade()].benefit)}
          </>
        )}
      </Show>
      <Show when={p.brief.duet}>
        {" · "}
        {local(["Duet", "Duo"])} −{p.brief.duet}
        {local(["% search time", " % de recherche"])}
      </Show>
      <Show when={p.brief.pathfinder}>
        {local([" · Pathfinder after 3 trips · −15% search time", " · Éclaireur après 3 sorties · −15 % de recherche"])}
      </Show>
      <Show when={p.brief.dangerSense}>
        {local([" · Danger sense · −6 strain (min 1), −10% stone", " · Instinct du danger · −6 fatigue (min. 1), −10 % de pierre"])}
      </Show>
      <Show when={p.brief.craft==="teacher" || p.brief.craft==="cartographer"}>
        {local([" · At home, survey one unstudied travel sketch on a full return.", " · Au Studio, étudie un croquis de voyage inédit au retour complet."])}
      </Show>
      <UI.Inline>
        {" · "}
        {local(["Projected exposure", "Exposition prévue"])} {p.brief.exposure}%
        {" · "}
        {local(["return recovery", "repos au retour"])} {p.brief.recoverySeconds}s
      </UI.Inline>
    </UI.Hint>
  )
}

/** Drafts cost nothing and do not hold a seat. The worker quotes the
 * selected lineup again when the player commits. A change to a seat
 * already taken by a partner swaps the two, including the guide. */
export function Guides(p: Props) {
  const txt = (en: string, fr: string) => (p.fr ? fr : en)
  const local = (a: Copy) => a[p.fr ? 1 : 0]
  const band = () => p.town.band!
  const candidates = () => p.town.dispatch!.candidates
  const standard = () => p.route.offers[0]
  const chosen = () => p.route.draft?.brief
  const qty = () => standard().count + (chosen()?.extra ? 1 : 0)
  const [active, open] = createSignal(false)
  const canStart = () => candidates().length >= standard().count && !p.route.job
  const recovering = () => band().members.filter((m) => m.recovery > 0)
  const person = (id: number) => band().members.find((m) => m.id === id)
  const label = (id: number) => {
    const m = person(id)
    if (!m) return ""
    const traits = m.voice.traits.filter((trait): trait is NonNullable<typeof trait> => !!trait)
    const personality = traits.slice(0, 2).map((trait) => local(TOWN_TRAITS[trait].title)).join(" / ")
    return [m.voice.name, m.voice.family, local(TOWN_POLITICS[m.voice.politics]), personality]
      .filter(Boolean)
      .join(" · ")
  }
  const station = (id: number) => {
    const m = person(id)
    if (!m) return ""
    const duty = m.post === "reserve" ? txt("Reserve", "Réserve") : local(CREW_TRACKS[m.track])
    return duty + " · " + local(CREW_TRADES[m.voice.trade])
  }
  const request = (members: TownTeam["members"], extra: boolean) => {
    p.send({ prepare: { target: p.route.target, extra, members } })
  }
  const start = () => {
    if (!canStart()) return
    if (!chosen()) request(standard().team.members, false)
    open(true)
  }
  const set = (slot: number, id: number) => {
    const q = chosen()
    if (!q) return
    const members: TownTeam["members"] = [...q.team.members]
    const before = members.indexOf(id)
    const old = members[slot]!
    if (before >= 0) members[before] = old
    members[slot] = id
    if (q.carriers) {
      const ids = porters(p.town, q).map((m) => (m.id === id ? old : m.id))
      p.send(withPorters(q, members, ids))
    } else request(members, q.extra)
  }
  const support = () => {
    const q = chosen()
    if (!q) return
    const members: TownTeam["members"] = [...q.team.members]
    const free = candidates().find((i) => !members.includes(i))
    if (free == null && !q.extra) return
    members[standard().count] = q.extra ? null : free!
    request(members, !q.extra)
  }
  // A new worker snapshot must not dismiss a roster in progress.
  const target = createMemo(() => p.route.target)
  createEffect(on(target, () => open(false)))
  return (
    <UI.Group>
      <UI.Button
        class="tw-link"
        aria-expanded={active()}
        data-crew="guide"
        disabled={!active() && !canStart()}
        onClick={() => (active() ? open(false) : start())}
      >
        {active()
          ? txt("Close the roster", "Fermer la liste")
          : txt("Choose your own guide and team", "Choisir le guide et son équipe")}
      </UI.Button>
      <Show when={recovering().length}>
        <UI.Hint data-crew="recovery">
          {txt("Resting at the Crystal", "Au repos au Cristal")}: {recovering().map((m) =>
            `${m.voice.name} (${Math.ceil(m.recovery)} s)`
          ).join(" · ")}
        </UI.Hint>
      </Show>
      <Show when={active()} fallback={p.children}>
        <Show
          when={p.route.draft}
          fallback={
            <UI.Hint class="tw-warn">
              {txt(
                "A name is missing. Close the list and choose again.",
                "Il manque un nom. Referme la liste et recommence.",
              )}
            </UI.Hint>
          }
        >
          {(draft) => (
            <>
              <Index each={draft().brief.team.members.slice(0, qty())}>
                {(id, i) => (
                  <UI.Label class="tw-route">
                    {i === 0 ? txt("Guide", "Guide") : txt("Scout ", "Éclaireur ") + i}
                    <UI.Select
                      data-guide-seat={i}
                      value={id()!}
                      onChange={(event) => set(i, Number(event.currentTarget.value))}
                    >
                      <Index each={candidates()}>
                        {(v) => <UI.Option value={v()}>{label(v())}</UI.Option>}
                      </Index>
                    </UI.Select>
                    <UI.Hint>{station(id()!)}</UI.Hint>
                  </UI.Label>
                )}
              </Index>
              <Show
                when={p.town.dispatch!.companySeats}
                fallback={
                  <UI.Button
                    class="tw-link"
                    data-crew="assist"
                    disabled={!draft().brief.extra && candidates().length <= qty()}
                    onClick={support}
                  >
                    {draft().brief.extra
                      ? txt("Remove extra scout", "Retirer le renfort")
                      : txt("Add extra scout · 1 pack", "Ajouter un renfort · 1 colis")}
                  </UI.Button>
                }
              >
                <Company town={p.town} brief={draft().brief} fr={p.fr} min={standard().count} send={p.send} />
              </Show>
              <UI.Group aria-live="polite">
                <UI.Hint>
                  {txt("First to reach the limit", "Première limite atteinte")} · {person(draft().brief.limiting)?.voice.name}
                </UI.Hint>
                <FieldBenefit brief={draft().brief} fr={p.fr} />
                <Show when={draft().brief.carriers}>{(c) => <CarrierBenefit offer={c()} fr={p.fr} />}</Show>
                <Show when={!draft().brief.duet && !draft().brief.carriers}>
                  <UI.Hint>
                    {txt(
                      "Bring the guide’s duet partner for a faster search.",
                      "Associe le guide à son partenaire de duo pour accélérer la recherche.",
                    )}
                  </UI.Hint>
                </Show>
                <Show when={p.warning(draft().brief.team)}>
                  {(warning) => <UI.Hint class="tw-warn">{warning()}</UI.Hint>}
                </Show>
                <UI.Button
                  class="tw-action tw-primary"
                  data-crew="lead"
                  disabled={!!draft().hold}
                  onClick={() => p.send({ lead: draft().brief })}
                >
                  <UI.Inline>
                    <UI.Strong>
                      {txt("Send ", "Envoyer ")}
                      {partySize(draft().brief.team)} · {p.duration(draft().brief.millis / 1000)}
                    </UI.Strong>
                    <UI.Hint>
                      {p.packs(
                        draft().brief.carriers?.packs ?? p.route.offers[draft().brief.extra ? 1 : 0].supplies,
                      )}
                      <Show when={draft().brief.carriers}>
                        {" "}
                        · {txt("in stock", "en stock")} {p.town.supplies}
                      </Show>
                    </UI.Hint>
                    <Show when={draft().hold}>
                      {(id) => <UI.Hint class="tw-warn">{local(TOWN_DISPATCH_HOLDS[id()])}</UI.Hint>}
                    </Show>
                  </UI.Inline>
                </UI.Button>
              </UI.Group>
            </>
          )}
        </Show>
      </Show>
    </UI.Group>
  )
}
