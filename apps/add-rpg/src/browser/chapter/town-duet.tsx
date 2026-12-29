import { createSignal, Show } from "solid-js"
import {
  CREW_DUETS,
  type Town,
  type TownBand,
  type TownCrewOrder,
  type TownDuet,
  type TownDuetChoice,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

const includes = (scene: TownDuet, id: number) => scene.a === id || scene.b === id
const key = (scene: TownDuet) => scene.a + "." + scene.b
const signed = (n: number) => (n > 0 ? "+" : "") + n + "%"

export function conversation(band: TownBand, id: number) {
  const waiting = band.scenes?.filter(
    (s) =>
      !s.ending &&
      s.played >= s.required &&
      band.members.some((p) => p.id === s.a && p.trip === null) &&
      band.members.some((p) => p.id === s.b && p.trip === null),
  )
  return waiting?.find((s) => includes(s, id)) ?? waiting?.[0]
}

function effect(scene: TownDuet, ending: TownDuetChoice, fr: boolean) {
  if (ending === "lesson")
    return (
      "+" +
      scene.practice +
      (fr ? "% d’XP sur les ressources stockées au Cristal" : "% XP from stored Crystal production")
    )
  return (fr ? "Entente " : "Duet ") + signed(scene.now) + " → " + signed(scene.repaired)
}

export function DuetNote(p: { band: TownBand; id: number; fr: boolean }) {
  const scene = () => p.band.scenes?.find((d) => includes(d, p.id))
  const txt = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <Show when={scene()}>
      {(d) => (
        <UI.Hint class="tw-entry" data-duet="timing">
          <Show
            when={d().ending}
            fallback={
              d().played < d().required
                ? txt(
                    "Hear their story after one full trip together or shared shifts",
                    "Pour les entendre, une mission complète ou des quarts au même poste",
                  ) +
                  " · " +
                  d().played +
                  "/" +
                  d().required
                : txt(
                    "Hear them at the top of the roster when both are home.",
                    "À leur retour, écoute le duo en tête du registre.",
                  )
            }
          >
            {(ending) => (
              <Show
                when={d().left}
                fallback={txt(
                  "Their latest story is in each biography.",
                  "Leur dernier souvenir figure dans chaque biographie.",
                )}
              >
                <UI.Strong>{effect(d(), ending(), p.fr)}</UI.Strong>
                {" · "}
                {d().left}{" "}
                {txt(
                  "shared shifts left. Ending the duet forfeits these shifts.",
                  "quarts à deux restants. Séparer le duo annule ces quarts.",
                )}
              </Show>
            )}
          </Show>
        </UI.Hint>
      )}
    </Show>
  )
}

// Keep only the selected pair's response on screen. Key the prompt to
// their stable seats so that the next pair cannot inherit the last choice.
export function Duet(p: {
  town: Town
  prompt?: TownDuet
  fr: boolean
  send: (order: TownCrewOrder) => void
}) {
  const txt = (en: string, fr: string) => (p.fr ? fr : en)
  const copy = (pair: [string, string]) => txt(...pair)
  const band = () => p.town.band!
  const [last, remember] = createSignal<string>()
  const latest = () => band().scenes?.find((d) => d.ending && key(d) === last())
  const name = (id: number) => band().members.find((m) => m.id === id)?.voice.name
  return (
    <>
      <Show when={latest()}>
        {(done) => (
          <UI.Paragraph class="tw-quote" data-duet="reply" role="status">
            <UI.Strong>
              {name(done().a)} {txt("and", "et")} {name(done().b)}
            </UI.Strong>
            {" · "}
            {copy(CREW_DUETS[done().story][done().ending!])}
          </UI.Paragraph>
        )}
      </Show>
      <Show when={p.prompt && key(p.prompt)} keyed>
        {(_pair) => {
          const d = () => p.prompt!
          const story = () => CREW_DUETS[d().story]
          const [choice, choose] = createSignal<TownDuetChoice>("meal")
          const meal = () => choice() === "meal"
          const stock = () => (meal() ? p.town.food : p.town.notes)
          const cost = () => (meal() ? d().food : d().notes)
          const respond = () => {
            if (!p.prompt || stock() < cost()) return
            const { a, b, story } = d()
            remember(key(d()))
            p.send({ respond: { a, b, story, ending: choice() } })
          }
          return (
            <UI.Disclosure class="tw-sheet" data-duet="stage">
              <UI.Summary>
                <UI.Strong class="tw-gold">
                  {txt("Hear", "Écouter")} {name(d().a)} {txt("and", "et")} {name(d().b)}
                </UI.Strong>
              </UI.Summary>
              <UI.Strong>{copy(story().title)}</UI.Strong>
              <UI.Paragraph class="tw-quote">{copy(story().question)}</UI.Paragraph>
              <UI.Label class="tw-route">
                <UI.Inline>{txt("One choice for this pair", "Un choix pour ce duo")}</UI.Inline>
                <UI.Select
                  value={choice()}
                  data-duet="plan"
                  onChange={(e) => choose(e.currentTarget.value as TownDuetChoice)}
                >
                  <UI.Option value="meal">
                    {txt("Share supper", "Dîner ensemble")} · {d().food} {txt("food", "vivres")}
                  </UI.Option>
                  <UI.Option value="lesson">
                    {txt("Teach together", "Enseigner à deux")} · {d().notes} {txt("notes", "notes")}
                  </UI.Option>
                </UI.Select>
              </UI.Label>
              <UI.Hint class="tw-entry">
                {effect(d(), choice(), p.fr)} · {d().length}{" "}
                {txt("shifts side by side.", "quarts côte à côte.")}{" "}
                {txt("Watch pauses the count.", "La veille suspend le décompte.")}
              </UI.Hint>
              <UI.Button data-duet="respond" class="tw-action" disabled={stock() < cost()} onClick={respond}>
                <UI.Inline>
                  <UI.Strong>
                    {meal()
                      ? txt("Set the table", "Mettre la table")
                      : txt("Open the class", "Ouvrir la classe")}
                  </UI.Strong>
                  <UI.Hint>
                    {cost()} {meal() ? txt("food", "vivres") : txt("notes", "notes")} ·{" "}
                    {txt("stock", "stock")} {stock()}
                  </UI.Hint>
                </UI.Inline>
              </UI.Button>
            </UI.Disclosure>
          )
        }}
      </Show>
    </>
  )
}
