import { For, Show } from "solid-js"
import {
  FIELD_TAPES,
  type CampaignAction,
  type FieldClip,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"
import "./design/recorder.css"

type Props = { game: SimulationSnapshot; fr: boolean; send: (action: CampaignAction) => void }
const half = FIELD_TAPES.length / 2
function choice(en: string, fr: string, french: boolean) {
  return french ? fr : en
}
function gain(clip: FieldClip, fr: boolean) {
  const prize = FIELD_TAPES[clip.episode]!.loot
  return prize === "supply"
    ? choice("+2 supplies", "+2 vivres", fr)
    : prize === "pack"
      ? choice("+1 travel pack", "+1 paquetage", fr)
      : choice("+1 scrap metal", "+1 ferraille", fr)
}
export function AtTheMic(p: Props & { clip: FieldClip }) {
  const t = (en: string, fr: string) => choice(en, fr, p.fr)
  const story = () => FIELD_TAPES[p.clip.episode]!
  const keep = (linger: boolean) =>
    p.send({ recorder: { keep: { at: p.clip.at, episode: p.clip.episode, linger } } })
  return (
    <UI.Sheet
      class="here narrative raised field-tape"
      data-recording={story().key}
      aria-label={t("Field recording", "Prise de son")}
    >
      <UI.PageHeading>
        <Icon name="reels" />
        <UI.Heading>{t(story().en, story().fr)}</UI.Heading>
        <UI.Hint>{story().date}</UI.Hint>
      </UI.PageHeading>
      <UI.Group class="within">
        <UI.Group class="encounter" role="status">
          <UI.Story>{t(story().read, story().lit)}</UI.Story>
        </UI.Group>
        <UI.Choices>
          <UI.Primary data-keep="record" onClick={() => keep(false)}>
            {t("Keep the take", "Garder la prise")}
            <UI.Hint>+1 note</UI.Hint>
          </UI.Primary>
          <Show
            when={p.game.campaign!.recorder?.safe}
            fallback={
              <UI.Note>
                {t(
                  "Too little protection to search and keep an hour in reserve.",
                  "Protection insuffisante pour fouiller et garder une heure de réserve.",
                )}
              </UI.Note>
            }
          >
            <UI.Action data-keep="linger" onClick={() => keep(true)}>
              {t("Keep & search", "Garder et fouiller")}
              <UI.Hint>20 min · +1 note · {gain(p.clip, p.fr)}</UI.Hint>
            </UI.Action>
          </Show>
        </UI.Choices>
      </UI.Group>
    </UI.Sheet>
  )
}
export function FieldRecordings(p: Props & { where: (cell: number) => string | undefined }) {
  const t = (en: string, fr: string) => choice(en, fr, p.fr)
  const d = () => p.game.campaign?.recorder
  const ready = () => d()?.ready ?? p.game.career?.stationed
  const count = () => d()?.records.length ?? 0
  const done = () => count() === FIELD_TAPES.length
  const full = () => p.game.resources.chorus >= p.game.resources.chorusCap
  const seconds = () => Math.ceil(d()?.wait ?? 0)
  const bonus = () =>
    Math.min(2 + Math.floor(count() / 3), Math.ceil(p.game.resources.chorusCap - p.game.resources.chorus))
  const pos = (entry: FieldClip) => p.game.hexes[entry.at]
  return (
    <Show when={p.game.roster.totalCrew || d()}>
      <UI.Disclosure class="skill-page" data-tape="">
        <UI.Summary>
          <Icon name="reels" />
          {t("Field recordings", "Prises de son")} · {count()}/{FIELD_TAPES.length}
        </UI.Summary>
        <UI.Note>
          {t(
            "Read old scraps aloud as you walk. Stop at a 3 km hex in the Studio district. Up to three stops between finds. Skip the grotto and the Studio itself.",
            "Lis les vieux papiers à voix haute. Fais halte sur les hexagones de 3 km de la région du Studio. Jusqu’à trois haltes par trouvaille. La grotte et le Studio ne comptent pas.",
          )}
        </UI.Note>
        <Show when={!done()}>
          <UI.Button
            data-tape-power=""
            disabled={!ready()}
            aria-pressed={!!d()?.listening}
            onClick={() => p.send({ recorder: { listen: !d()?.listening } })}
          >
            <Icon name="reels" />
            {d()?.listening
              ? t("Switch off recorder", "Éteindre le magnétophone")
              : t("Switch on recorder", "Allumer le magnétophone")}
          </UI.Button>
        </Show>
        <UI.Note role="status">
          {!ready()
            ? t("At the Studio with free hands only.", "Au Studio, les mains libres uniquement.")
            : count() < 3
              ? t("Three takes unlock the hand crank.", "Trois prises pour débloquer la manivelle.")
              : seconds()
                ? t("Dynamo ready after ", "Dynamo disponible après ") +
                  seconds() +
                  t(" s of play.", " s de jeu.")
                : full()
                  ? t("Chorus full.", "Chœur au maximum.")
                  : t(
                      "Recharge in 60 s of play. Three more takes add one voice.",
                      "Recharge en 60 s de jeu. Une voix par tranche de trois prises.",
                    )}
        </UI.Note>
        <Show when={count() >= 3}>
          <UI.Button
            data-wind=""
            disabled={!ready() || seconds() > 0 || full()}
            onClick={() => p.send({ recorder: "wind" })}
          >
            <Icon name="chorus" />
            {t("Wind the dynamo", "Remonter la dynamo")} · +{bonus()} {t("Chorus", "Chœur")}
          </UI.Button>
        </Show>
        <For each={[true, false]}>
          {(covered) => {
            const clips = () => d()?.records.filter((r) => r.covered === covered) ?? []
            return (
              <UI.Group class="tape-book">
                <UI.Strong>
                  {covered ? t("In the Bubble", "Dans la Bulle") : t("Beyond the Bubble", "Hors de la Bulle")}{" "}
                  · {clips().length}/{half}
                </UI.Strong>
                <For each={clips()}>
                  {(clip) => {
                    const s = FIELD_TAPES[clip.episode]!
                    return (
                      <UI.Disclosure>
                        <UI.Summary>
                          {t(s.en, s.fr)} · {s.date}
                        </UI.Summary>
                        <UI.Story>{t(s.read, s.lit)}</UI.Story>
                        <UI.Note>
                          {clip.venue != null
                            ? p.where(clip.venue)
                            : t("Recorded at", "Prise en") +
                              " (" +
                              pos(clip)?.q +
                              ", " +
                              pos(clip)?.r +
                              ")"}{" "}
                          · +1 note {clip.linger ? "· " + gain(clip, p.fr) : ""}
                        </UI.Note>
                      </UI.Disclosure>
                    )
                  }}
                </For>
              </UI.Group>
            )
          }}
        </For>
      </UI.Disclosure>
    </Show>
  )
}
