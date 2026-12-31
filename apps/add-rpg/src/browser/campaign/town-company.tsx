import { createMemo, createSignal, Index, Show } from "solid-js"
import {
  CREW_TRACKS,
  TOWN_GOODS,
  TOWN_CARGO,
  type TownBrief,
  type TownCarriers,
  type TownDispatchOrder,
  type Town,
  type TownPerson,
  type TownTeam,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

export function partySize(team: TownTeam) {
  return team.bass + team.chorus + team.harmonics + team.free
}

export function porters(town: Town, brief: TownBrief) {
  const mask = brief.carriers?.roster ?? 0
  return town.band!.members.filter((p) => mask & (1 << p.id))
}

export function withPorters(
  brief: TownBrief,
  members: TownTeam["members"],
  ids: number[],
): TownDispatchOrder {
  const carriers = ids.reduce((mask, id) => mask | (1 << id), 0)
  return { assemble: { target: brief.target, members, carriers } }
}

export function staffing(team: TownTeam, fr: boolean) {
  const contributors = ["bass", "chorus", "harmonics", "free"] as const
  const txt = (a: string, b: string) => (fr ? b : a)
  const station = (key: (typeof contributors)[number]) =>
    key === "free" ? txt("Reserve", "Réserve") : txt(...TOWN_GOODS[key])
  return contributors
    .filter((k) => team[k] > 0)
    .map((k) => station(k) + " −" + team[k])
    .join(" · ")
}

export function CarrierBenefit(p: { offer: TownCarriers; fr: boolean }) {
  const txt = (a: string, b: string) => (p.fr ? b : a)
  const percent = () => txt("%", " %")
  return (
    <UI.Hint data-company="yield" class="tw-good">
      {txt("Search", "Fouille")} −{p.offer.search}
      {percent()} · {txt(...TOWN_CARGO.stone)} +{p.offer.stone}
      {percent()}
      <Show when={p.offer.wire}>
        {" "}
        · {txt(...TOWN_CARGO.signalScrap)} +{p.offer.wire}
      </Show>
      <Show when={p.offer.residue}>
        {" "}
        · {txt(...TOWN_CARGO.harmonicResidue)} +{p.offer.residue}
      </Show>
    </UI.Hint>
  )
}

// The second floor replaces the single extra-scout switch with a choice
// of size. Names may be changed before sending. No expense on this sheet.
export function Company(p: {
  town: Town
  brief: TownBrief
  fr: boolean
  min: number
  send: (cmd: TownDispatchOrder) => void
}) {
  const txt = (a: string, b: string) => (p.fr ? b : a)
  const candidates = () => p.town.dispatch!.candidates
  const maximum = () => Math.min(candidates().length, p.town.dispatch!.companySeats)
  const size = () => partySize(p.brief.team)
  const list = createMemo(() => porters(p.town, p.brief))
  const active = createMemo(() => list().map((m) => m.id))
  const remaining = createMemo(() =>
    p.town.band!.members.filter(
      (m) => candidates().includes(m.id) && !p.brief.team.members.includes(m.id) && !active().includes(m.id),
    ),
  )
  const [picked, pick] = createSignal(-1)
  const selected = () => (active().includes(picked()) ? picked() : active()[0])
  const line = (m: TownPerson) =>
    m.voice.name + " · " + txt(...CREW_TRACKS[m.track]) + (m.lessons ? " ✓" : "")
  const swap = (id: number) => {
    const existing = selected()
    if (existing == null || !remaining().some((m) => m.id === id)) return
    p.send(
      withPorters(
        p.brief,
        p.brief.team.members,
        active().map((i) => (i === existing ? id : i)),
      ),
    )
    pick(id)
  }
  const resize = (n: number) => {
    if (n === size() || n < p.min || n > maximum()) return
    const members: TownTeam["members"] = [...p.brief.team.members]
    const extra = n > p.min
    if (!extra) members[p.min] = null
    if (extra && !p.brief.extra) {
      const first = candidates().find((i) => !members.includes(i))
      if (first == null) return
      members[p.min] = first
    }
    const count = Math.max(0, n - p.min - 1)
    if (!count) {
      p.send({ prepare: { target: p.brief.target, members, extra } })
      return
    }
    // Keep the worker's reserve-first order when reducing a large party.
    const assigned = candidates().filter((id) => active().includes(id))
    const others = candidates().filter((id) => !assigned.includes(id) && !members.includes(id))
    if (assigned.length + others.length < count) return
    p.send(withPorters(p.brief, members, [...assigned, ...others].slice(0, count)))
  }
  return (
    <UI.Group>
      <UI.Label class="tw-route">
        <UI.Inline>{txt("Party size", "Taille de l’équipe")}</UI.Inline>
        <UI.Select
          data-company="size"
          value={size()}
          onChange={(event) => {
            const target = Number(event.currentTarget.value)
            event.currentTarget.value = String(size())
            resize(target)
          }}
        >
          <Index each={Array.from({ length: maximum() - p.min + 1 }, (_, i) => p.min + i)}>
            {(n) => (
              <UI.Option value={n()}>
                {n()} ·{" "}
                {n() === p.min
                  ? txt("Core team", "Équipe de base")
                  : n() === p.min + 1
                    ? txt("Extra scout", "Un éclaireur de plus")
                    : n() - p.min - 1 + " " + txt("carrying supplies", "au portage")}
              </UI.Option>
            )}
          </Index>
        </UI.Select>
      </UI.Label>
      <Show when={p.brief.carriers}>
        <UI.Hint data-company="jobs">{staffing(p.brief.team, p.fr)}</UI.Hint>
        <UI.Disclosure data-company="list">
          <UI.Summary>
            {txt("Choose porters", "Choisir les porteurs")} · {active().length}
          </UI.Summary>
          <UI.Hint>
            {list()
              .map((m) => m.voice.name)
              .join(", ")}
          </UI.Hint>
          <UI.Paragraph>
            {txt(
              "Two porters share a pack. A lone porter takes one too. On a full return, two trained porters ✓ bring one wire. Each trio of drums, voice and Synth brings one residue.",
              "Un colis pour un ou deux porteurs. Mission terminée, deux élèves ✓ rapportent un câble. Chaque trio batterie, voix et synthé rapporte un résidu.",
            )}
          </UI.Paragraph>
          <Show
            when={remaining().length}
            fallback={
              <UI.Hint>
                {txt("Choose fewer people to swap names.", "Réduis l’équipe pour changer un nom.")}
              </UI.Hint>
            }
          >
            <UI.Label class="tw-route">
              <UI.Inline>{txt("Replace", "Remplacer")}</UI.Inline>
              <UI.Select
                data-company="out"
                value={selected()}
                onChange={(event) => pick(Number(event.currentTarget.value))}
              >
                <Index each={list()}>{(m) => <UI.Option value={m().id}>{line(m())}</UI.Option>}</Index>
              </UI.Select>
            </UI.Label>
            <UI.Label class="tw-route">
              <UI.Inline>{txt("Bring instead", "Faire venir")}</UI.Inline>
              <UI.Select
                data-company="in"
                value=""
                onChange={(event) => {
                  const id = event.currentTarget.value
                  event.currentTarget.value = ""
                  if (id !== "") swap(Number(id))
                }}
              >
                <UI.Option value="">{txt("Choose a name…", "Choisir un nom…")}</UI.Option>
                <Index each={remaining()}>{(m) => <UI.Option value={m().id}>{line(m())}</UI.Option>}</Index>
              </UI.Select>
            </UI.Label>
          </Show>
        </UI.Disclosure>
      </Show>
    </UI.Group>
  )
}
