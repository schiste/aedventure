import { For, Show, createMemo, createSignal } from "solid-js"
import {
  LIVE_ROOMS,
  type FieldRecorder,
  type StagePart,
  type RecorderCommand,
  type HorizonCommand,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"
import { range } from "./terrain/atlas-grid"
import "./design/venues.css"

const parts = {
  bass: ["Footlights", "Rampe", "+2 packs", "+2 rations", "bass"],
  voice: ["Balcony", "Balcon", "+2 notes", "+2 notes", "chorus"],
  keys: ["Control desk", "Régie", "+2 scrap metal", "+2 ferrailles", "harmonics"],
} as const
const names = { bass: ["Drums", "Percussion"], voice: ["Voice", "Voix"], keys: ["Keys", "Clavier"] } as const
const seats = Object.keys(parts) as StagePart[]
const count = (d: FieldRecorder) => new Set(d.rooms?.map((t) => t.part)).size
type Props = { fr: boolean; d: FieldRecorder }

export function VenuePins(p: Props & { at: number; mark: (goal: number) => void; marked?: number | null }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const [more, reveal] = createSignal(false)
  const next = createMemo(() => {
    const heard = new Set(p.d.rooms?.map((r) => r.at))
    return [...LIVE_ROOMS.values()]
      .filter((r) => r.cell !== p.at && !heard.has(r.cell))
      .sort((a, b) => range(a.cell, p.at) - range(b.cell, p.at))
  })
  return (
    <Show when={next().length}>
      <UI.Disclosure class="atlas-venues" data-venues="">
        <UI.Summary>
          <Icon name="reels" size={16} /> {t("Soundcheck tour", "Tournée des balances")} ·{" "}
          {p.d.rooms?.length ?? 0}/{LIVE_ROOMS.size}
        </UI.Summary>
        <UI.Note>
          {t(
            "Pin a venue. Walk there, survey its hex and choose one part to keep.",
            "Épingle une salle. Rejoins-la, enquête sur son hexagone et choisis une piste à garder.",
          )}
        </UI.Note>
        <For each={next().slice(0, more() ? undefined : 5)}>
          {(v) => (
            <UI.PlaceLink
              data-venue-pin={v.cell}
              aria-pressed={p.marked === v.cell}
              onClick={(event) => {
                p.mark(v.cell)
                event.currentTarget.closest("details")?.removeAttribute("open")
              }}
            >
              <Icon name="pin" size={16} />
              <UI.Inline>
                {v.name}
                <UI.Hint>
                  {v.city} · ≥{range(p.at, v.cell) * 3} km
                </UI.Hint>
              </UI.Inline>
            </UI.PlaceLink>
          )}
        </For>
        <Show when={next().length > 5}>
          <UI.TextButton onClick={() => reveal(!more())}>
            {more()
              ? t("Nearby only", "À proximité")
              : t("All remaining rooms", "Toutes les salles restantes")}
          </UI.TextButton>
        </Show>
      </UI.Disclosure>
    </Show>
  )
}

export function Soundcheck(
  p: Props & { at: number; surveyed: boolean; send: (cmd: HorizonCommand) => void },
) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const cut = () => p.d.rooms?.find((t) => t.at === p.at)
  return (
    <Show when={LIVE_ROOMS.get(p.at)}>
      {(row) => (
        <UI.Disclosure class="room-take" data-room={p.at} open={!cut() && p.surveyed}>
          <UI.Summary>
            <Icon name="ticket" />
            {row().name}
          </UI.Summary>
          <Show
            when={p.surveyed}
            fallback={
              <UI.Note>
                {t("Survey this hex for a soundcheck.", "Enquête sur cet hexagone pour faire les balances.")}
              </UI.Note>
            }
          >
            <UI.Story>{t(...row().line)}</UI.Story>
            <Show
              when={cut()}
              fallback={
                <>
                  <UI.Note>
                    {t(
                      "One part per room. Collect all three for a memory and a Studio premiere.",
                      "Une piste par salle. Réunis les trois pour un souvenir et une première au Studio.",
                    )}
                  </UI.Note>
                  <Show when={p.d.records.filter((t) => !t.covered).length < 6}>
                    <UI.Note>
                      {t(
                        "Also recover a field account · +1 note",
                        "Un récit de terrain à récupérer en plus · +1 note",
                      )}
                    </UI.Note>
                  </Show>
                  <For each={seats}>
                    {(part) => (
                      <UI.Action
                        data-soundcheck={part}
                        onClick={() => p.send({ soundcheck: { at: p.at, part } })}
                      >
                        <Icon name={parts[part][4]} />
                        <UI.Inline>
                          <UI.Strong>{names[part][Number(p.fr)]}</UI.Strong>
                          <UI.Hint>{parts[part][Number(p.fr)]}</UI.Hint>
                        </UI.Inline>
                        <UI.Hint>
                          {parts[part][2 + Number(p.fr)]} {p.d.rooms?.some((v) => v.part === part) ? "✓" : ""}
                        </UI.Hint>
                      </UI.Action>
                    )}
                  </For>
                </>
              }
            >
              {(take) => (
                <UI.Note role="status">
                  {names[take().part][Number(p.fr)]} · {parts[take().part][2 + Number(p.fr)]} · {count(p.d)}/3
                </UI.Note>
              )}
            </Show>
          </Show>
        </UI.Disclosure>
      )}
    </Show>
  )
}

function Reels(p: Props) {
  const n = (part: StagePart) => p.d.rooms?.filter((t) => t.part === part).at(-1)?.at
  return (
    <UI.Drawing class="tour-mix" viewBox="0 0 304 66" aria-hidden="true">
      <UI.Rect x="1" y="1" width="302" height="64" rx="6" fill="#132423" stroke="#997e53" />
      <For each={[6, 298]}>
        {(x) => <For each={[6, 60]}>{(y) => <UI.Circle cx={x} cy={y} r={1.6} fill="#ddb97c" />}</For>}
      </For>
      <For each={seats}>
        {(part, j) => {
          const y = 13 + j() * 20
          const ink = ["#ffcb78", "#88cec3", "#e8e0b2"][j()]
          const value = createMemo(() => n(part))
          const trace = () =>
            Array.from({ length: 61 }, (_, i) => {
              const strength = (((value() ?? 0) * (i * 21 + 73) + i * 737) % 197) / 197
              const h = value() == null ? 0.35 : 0.65 + strength * (i % 4 ? 4 : 8)
              return "M" + (45 + i * 4) + " " + (y - h) + "v" + h * 2
            }).join("")
          return (
            <>
              <UI.Circle cx="24" cy={y} r={6} fill={n(part) ? ink : "none"} stroke={ink} />
              <UI.Circle cx="24" cy={y} r={2.2} fill="#132423" />
              <UI.Path d={trace()} stroke={ink} stroke-width="1.9" stroke-linecap="round" />
            </>
          )
        }}
      </For>
    </UI.Drawing>
  )
}

export function TourBook(p: Props & { send: (cmd: RecorderCommand) => void }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <UI.Disclosure class="skill-page" data-tour-book="">
      <UI.Summary>
        <Icon name="ticket" />
        {t("Soundcheck tour", "Tournée des balances")} · {p.d.rooms?.length ?? 0}/{LIVE_ROOMS.size}
      </UI.Summary>
      <Reels fr={p.fr} d={p.d} />
      <UI.Note>
        {seats
          .map((part) => (p.d.rooms?.some((x) => x.part === part) ? "✓ " : "○ ") + names[part][Number(p.fr)])
          .join(" · ")}
      </UI.Note>
      <Show
        when={count(p.d) === 3}
        fallback={
          <UI.Note>
            {t(
              "Use the postal roll beyond Bel-Air to mark a venue. Choose drums, voice or keys in a different room each time. Collect all three for a memory.",
              "Avec le rouleau des postes, à partir de Bel-Air, épingle une salle. Choisis la percussion, la voix ou le clavier dans des salles différentes. Réunis les trois pour un souvenir.",
            )}
          </UI.Note>
        }
      >
        <UI.Story>
          {t(
            "14 October 2034. A question mark beside Voltage Cathedral in the diary. Nothing on the reel to tell me if they came. I thread our own three parts through the machine.",
            "14 octobre 2034. Un point d’interrogation à côté de Voltage Cathedral dans l’agenda. Rien sur la bande ne dit si le groupe est venu. J’enfile nos trois pistes dans la machine.",
          )}
        </UI.Story>
        <Show
          when={p.d.premiere != null}
          fallback={
            <Show
              when={p.d.ready}
              fallback={
                <UI.Note>
                  {t("Back to the Studio for the premiere.", "Retour au Studio pour la première.")}
                </UI.Note>
              }
            >
              <UI.Note>
                {t(
                  "One first pressing. You can turn the mix on or off later.",
                  "Un seul premier tirage. Tu pourras ensuite activer ou couper le mix.",
                )}
              </UI.Note>
              <UI.Button data-premiere="share" onClick={() => p.send({ premiere: true })}>
                {t("Play at supper · +4 supplies", "Jouer au repas · +4 vivres")}
              </UI.Button>
              <UI.Button data-premiere="shelve" onClick={() => p.send({ premiere: false })}>
                {t("File in the archive · +3 notes", "Classer aux archives · +3 notes")}
              </UI.Button>
            </Show>
          }
        >
          <UI.Note role="status">
            {p.d.premiere
              ? t(
                  "The soup went cold. A standing ovation from a room with two chairs.",
                  "La soupe a refroidi. Ovation debout dans une salle qui compte deux chaises.",
                )
              : t(
                  "Filed under Us. I still have room for the rest of the tour.",
                  "Classé à Nous. Il reste de la place pour la suite de la tournée.",
                )}
          </UI.Note>
          <UI.Button
            data-mix=""
            aria-pressed={p.d.playback}
            onClick={() => p.send({ playback: !p.d.playback })}
          >
            <Icon name="reels" />
            {p.d.playback
              ? t("Mute our parts", "Couper nos pistes")
              : t("Mix into map music", "Ajouter à la musique de la carte")}
          </UI.Button>
        </Show>
      </Show>
      <For each={p.d.rooms}>
        {(take) => (
          <Show when={LIVE_ROOMS.get(take.at)}>
            {(v) => (
              <UI.Disclosure class="room-take">
                <UI.Summary>{v().name}</UI.Summary>
                <UI.Note>
                  {v().city} · {names[take.part][Number(p.fr)]}
                </UI.Note>
                <UI.Story>{t(...v().line)}</UI.Story>
              </UI.Disclosure>
            )}
          </Show>
        )}
      </For>
    </UI.Disclosure>
  )
}
