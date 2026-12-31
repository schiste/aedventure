import { Show, For } from "solid-js"
import {
  LOST_COUNTER,
  FIELD_EQUIPMENT,
  WAYMARKS,
  type SimulationSnapshot,
  type FieldWork,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { axial } from "./terrain/atlas-grid"
import plate from "./remnants.webp"
import "./design/remnants.css"

type Props = { game: SimulationSnapshot; fr: boolean }
const skill = { sustain: ["Sustain", "Endurance"], tempo: ["Tempo", "Tempo"], theory: ["Theory", "Théorie"] }
const title = (at: number) => WAYMARKS.get(at)?.name ?? axial(at).join(", ")

function Illustration(p: { series: number; fr: boolean }) {
  return (
    <UI.Group class="remnant-art">
      <UI.Image
        src={plate}
        alt={LOST_COUNTER[p.series].name[Number(p.fr)]}
        loading="lazy"
        style={geometry.folio(p.series)}
      />
    </UI.Group>
  )
}

export function Dig(p: Props & { send: (work: FieldWork) => void; expanded: boolean }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const tag = (line: readonly string[]) => line[Number(p.fr)]
  const find = () => p.game.horizon!.find!
  const row = () => LOST_COUNTER[find().series]
  const job = () => p.game.horizon!.work.find((j) => j.work === "trace" || j.work === "lift")
  const amount = () => find().total
  const locked = () => find().stage === 1 && find().locked
  const known = () => find().number
  return (
    <UI.Disclosure class="found-property" open={p.expanded || find().stage === 1} data-find={find().series}>
      <UI.Summary>
        {find().stage === 2 && known() != null
          ? t("Field note", "Note de terrain")
          : t("Lost property", "Objets trouvés")}{" "}
        · {tag(row().land)} · {amount()}/3
      </UI.Summary>
      <UI.Group class="found-page">
        <Show
          when={find().stage !== 2}
          fallback={
            <Show
              when={known() != null}
              fallback={
                <UI.Note>
                  {t(
                    "Filed as a duplicate. Two notes for my trouble.",
                    "Classé en double. Deux notes pour ma peine.",
                  )}
                </UI.Note>
              }
            >
              <Illustration series={find().series} fr={p.fr} />
              <UI.Paragraph>{tag(row().pages[known()!])}</UI.Paragraph>
            </Show>
          }
        >
          <UI.Paragraph>{tag(row().trace)}</UI.Paragraph>
        </Show>
        <UI.Strong>{tag(row().name)}</UI.Strong>
        <Show when={amount() < 3}>
          <UI.Note>
            {t(
              "Collect at three different sites on this terrain.",
              "Récupère un indice sur trois cases différentes de ce terrain.",
            )}
          </UI.Note>
        </Show>
        <UI.Note>{tag(row().detail)}</UI.Note>
        <Show when={locked()}>
          <UI.Paragraph data-field-lock="">
            {t("Wear ", "Porte ")}
            {FIELD_EQUIPMENT[find().slot][Number(p.fr)]}
            {t(" in good repair, or learn ", " en bon état, ou apprends ")}
            {tag(skill[find().lesson])} 1.
          </UI.Paragraph>
        </Show>
        <Show when={job()}>
          {(j) => (
            <UI.Action data-work={j().work} onClick={() => p.send(j().work)}>
              <UI.Inline>
                <UI.Strong>
                  {j().work === "trace"
                    ? t("Investigate again", "Enquêter à nouveau")
                    : t("Recover the find", "Récupérer la trouvaille")}
                </UI.Strong>
                <UI.Hint>
                  {j().work === "trace"
                    ? t("Level 2 · +1 note", "Niveau 2 · +1 note")
                    : t("Level 2 · +2 notes", "Niveau 2 · +2 notes")}
                </UI.Hint>
              </UI.Inline>
              {Math.ceil(j().seconds)} s
            </UI.Action>
          )}
        </Show>
        <Show when={find().stage === 2 && amount() < 3}>
          <UI.Note>
            {t(
              "Read again in Bag → Lost property book.",
              "À relire dans le sac → Registre des objets trouvés.",
            )}
          </UI.Note>
        </Show>
      </UI.Group>
    </UI.Disclosure>
  )
}
export function Book(p: Props & { series?: number }) {
  const tag = (line: readonly string[]) => line[Number(p.fr)]
  const pages = () => p.game.campaign?.horizon?.archive ?? []
  const leaf = (series: number) => pages().filter((v) => v.series === series)
  return (
    <UI.Group class="missing-property" data-property-book="">
      <For each={LOST_COUNTER}>
        {(row, n) => (
          <Show when={p.series == null || p.series === n()}>
            <UI.Disclosure class="found-property" open={p.series === n()} data-art={n()}>
              <UI.Summary>
                {tag(row.land)} · {leaf(n()).length}/3
              </UI.Summary>
              <UI.Group class="found-page">
                <Show when={leaf(n()).length}>
                  <Illustration series={n()} fr={p.fr} />
                </Show>
                <UI.Strong>{tag(row.name)}</UI.Strong>
                <UI.Note>{tag(row.detail)}</UI.Note>
                <For each={leaf(n())}>
                  {(v, k) => (
                    <>
                      <UI.Hint>{title(v.at)}</UI.Hint>
                      <UI.Paragraph>{tag(row.pages[k()])}</UI.Paragraph>
                    </>
                  )}
                </For>
              </UI.Group>
            </UI.Disclosure>
          </Show>
        )}
      </For>
    </UI.Group>
  )
}
