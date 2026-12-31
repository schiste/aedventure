import { createSignal, For, Show } from "solid-js"
import {
  EMPTY_CHAIR,
  type ShiftTerms,
  type SimulationSnapshot,
  type TownCrewOrder,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

export function FirstShortage(p: {
  game: SimulationSnapshot
  fr: boolean
  send: (order: TownCrewOrder) => void
}) {
  const txt = (en: string, fr: string) => (p.fr ? fr : en)
  const copy = (line: [string, string]) => txt(...line)
  const [index, select] = createSignal(0)
  const town = () => p.game.campaign!.town
  const minutes = () => town().band?.minutes
  const track = (id: ShiftTerms["plan"]) => EMPTY_CHAIR.plans[id]
  const atmosphere = () => txt("Vibes", "Ondes")
  const parts = () => txt("scrap", "débris")
  const terms = () => minutes()!.terms[index()]
  const pay = () =>
    terms().food
      ? terms().food + " " + txt("food", terms().food === 1 ? "part de vivres" : "parts de vivres")
      : terms().vibes + " " + atmosphere()
  const canPay = () => (terms().food ? town().food >= terms().food : p.game.resources.vibes >= terms().vibes)
  const output = (n: number, s: number) =>
    [n > 0 ? "+" + n + " " + atmosphere() : "", s > 0 ? "+" + s + " " + parts() : ""]
      .filter(Boolean)
      .join(" · ") || txt("Stores full", "Réserves pleines")
  return (
    <Show when={minutes()}>
      {(m) => (
        <UI.Disclosure class="tw-sheet" data-band="shortage">
          <UI.Summary>
            <UI.Strong class="tw-gold">{copy(EMPTY_CHAIR.title)}</UI.Strong>
            <UI.Hint>{m().choice ? m().finished + " / 3" : txt("Crew meeting", "Réunion")}</UI.Hint>
          </UI.Summary>
          <UI.Paragraph class="tw-quote">
            {m().witness} {copy(EMPTY_CHAIR.incident)}
          </UI.Paragraph>
          <UI.Hint>
            {txt("Beds short that night", "Lits manquants ce soir-là")} · {m().missing} ·{" "}
            {txt("today", "aujourd’hui")} {p.game.base.missingBunks}
          </UI.Hint>
          <Show when={p.game.base.missingBunks > 0}>
            <UI.Hint class="tw-warn">
              {txt(
                "Only new beds or fewer sleepers can end the drain.",
                "Pour enrayer la baisse des Ondes, il faut plus de lits ou moins de dormeurs.",
              )}
            </UI.Hint>
          </Show>
          <Show when={!m().choice}>
            <UI.Label class="tw-route">
              <UI.Inline>{txt("One trial for three shifts", "Un seul essai, trois quarts")}</UI.Inline>
              <UI.Select
                data-band="trial"
                value={index()}
                onChange={(e) => select(e.currentTarget.selectedIndex)}
              >
                <For each={m().terms}>
                  {(t, i) => <UI.Option value={i()}>{copy(track(t.plan).label)}</UI.Option>}
                </For>
              </UI.Select>
            </UI.Label>
            <UI.Hint>
              {txt("Per shift", "Par quart")} · {output(terms().song, terms().scrap)} ·{" "}
              {txt("up to capacity", "dans la limite des stocks")}
            </UI.Hint>
            <UI.Button
              data-band="vote-trial"
              class="tw-action"
              disabled={!canPay()}
              onClick={() => p.send({ meet: terms() })}
            >
              {txt("Agree and spend", "Accepter et dépenser")} {pay()}
            </UI.Button>
            <Show when={!canPay()}>
              <UI.Hint class="tw-warn">
                {txt("Available", "Disponible")} ·{" "}
                {terms().food ? town().food : Math.floor(p.game.resources.vibes)}
              </UI.Hint>
            </Show>
          </Show>
          <Show when={m().choice}>
            {(plan) => (
              <UI.Group data-band="minutes">
                <UI.Strong>{copy(track(plan()).label)}</UI.Strong>
                <For each={track(plan()).beats.slice(0, m().finished)}>
                  {(line) => <UI.Paragraph class="tw-quote">{copy(line)}</UI.Paragraph>}
                </For>
                <UI.Hint role="status">
                  {txt("Shifts", "Quarts")} {m().finished} / 3 · {txt("with music", "en musique")} {m().heard}
                  <Show when={m().finished}> · {output(Math.floor(m().lifted * 10) / 10, m().rescued)}</Show>
                </UI.Hint>
              </UI.Group>
            )}
          </Show>
          <Show when={m().finished < 3}>
            <UI.Hint>
              {txt(
                "Seat a musician at the hearth for up to 6 extra Vibes each shift. Watch pauses the trial while you’re away.",
                "Un musicien au feu rapporte jusqu’à 6 Ondes de plus par quart. La Veille suspend l’essai en ton absence.",
              )}
            </UI.Hint>
          </Show>
        </UI.Disclosure>
      )}
    </Show>
  )
}
