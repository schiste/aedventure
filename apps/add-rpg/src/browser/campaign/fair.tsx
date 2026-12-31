import { createSignal, For, Show } from "solid-js"
import { FAIR, TOWN_FAMILIES, type SimulationSnapshot, type FairChoice } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { Icon } from "./glyph"
import early from "./fair-0.webp"
import late from "./fair-1.webp"
import "./design/fair.css"

type Props = { game: SimulationSnapshot; fr: boolean }
const hostName = (slot: number, generation: number) => {
  const f = TOWN_FAMILIES[slot]
  return f ? f.names[Math.max(0, generation - 1) % f.names.length] + " " + f.family : ""
}

function StillLife(p: { ticket: number; fr: boolean }) {
  return (
    <UI.Group class="fair-art">
      <UI.Image
        src={p.ticket < 16 ? early : late}
        loading="lazy"
        alt={FAIR[p.ticket].name[Number(p.fr)]}
        style={geometry.plateCell(p.ticket)}
      />
    </UI.Group>
  )
}

function Account(p: Props & { index: number }) {
  const row = () => p.game.campaign!.fair!.receipts[p.index]
  const record = () => FAIR[row().ticket]
  const pick = () => Number(row().second)
  const lang = () => Number(p.fr)
  return (
    <UI.Group class="fair-entry" data-receipt={row().ticket}>
      <UI.Group class="fair-head">
        <StillLife ticket={row().ticket} fr={p.fr} />
        <UI.Group>
          <UI.Strong>{record().name[lang()]}</UI.Strong>
          <UI.Hint>{hostName(row().host, row().generation)}</UI.Hint>
        </UI.Group>
      </UI.Group>
      <UI.Story>{record().question[lang()]}</UI.Story>
      <UI.Strong>{record().actions[pick()].label[lang()]}</UI.Strong>
      <UI.Story>{record().actions[pick()].result[lang()]}</UI.Story>
      <UI.Hint>
        {row().packed
          ? p.fr
            ? "Réserve pleine · +1 ration"
            : "Bin full · +1 travel pack"
          : record().reward[pick()][lang()]}
      </UI.Hint>
    </UI.Group>
  )
}

export function Register(p: Props) {
  const rows = () => p.game.campaign?.fair?.receipts ?? []
  const [page, show] = createSignal(Math.max(rows().length - 1, 0))
  return (
    <Show when={rows()[page()]}>
      <UI.Group class="fair-register" data-register="">
        <Account game={p.game} fr={p.fr} index={page()} />
        <UI.Group class="fair-leaf">
          <UI.Button
            data-fair-page="prev"
            disabled={!page()}
            onClick={() => show((n) => n - 1)}
            aria-label={p.fr ? "Précédent" : "Previous"}
          >
            <Icon name="back" />
          </UI.Button>
          <UI.Output>
            {page() + 1} / {rows().length}
          </UI.Output>
          <UI.Button
            data-fair-page="next"
            disabled={page() + 1 === rows().length}
            onClick={() => show((n) => n + 1)}
            aria-label={p.fr ? "Suivant" : "Next"}
          >
            <Icon name="arrow" />
          </UI.Button>
        </UI.Group>
      </UI.Group>
    </Show>
  )
}

export function Fair(p: Props & { send: (a: FairChoice) => void; tradition?: (receipt: number, uphold: boolean) => void }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const lang = () => Number(p.fr)
  const d = () => p.game.campaign!.fair!
  const count = () => d().receipts.length
  const [turn, read] = createSignal(count())
  const row = () => FAIR[turn()]
  const logged = () => turn() < count()
  let head!: HTMLDivElement
  function next() {
    read(count())
    queueMicrotask(() => head?.scrollIntoView({ block: "start" }))
  }
  return (
    <UI.Group class="fair-desk" ref={head} data-fair-current={turn()}>
      <Show
        when={logged()}
        fallback={
          <Show when={turn() < FAIR.length && turn() < d().offered}>
            <UI.Group class="fair-entry">
              <UI.Group class="fair-head">
                <StillLife ticket={turn()} fr={p.fr} />
                <UI.Group>
                  <UI.Strong>{row().name[lang()]}</UI.Strong>
                  <UI.Hint>{hostName(d().host, d().generation)}</UI.Hint>
                </UI.Group>
              </UI.Group>
              <UI.Story>{row().question[lang()]}</UI.Story>
              <Show
                when={d().ready}
                fallback={
                  <UI.Note>
                    {t("Back at the Studio with free hands.", "Reviens au Studio les mains libres.")}
                  </UI.Note>
                }
              >
                <For each={[0, 1]}>
                  {(option) => (
                    <UI.Button
                      data-fair-pick={option}
                      onClick={() =>
                        p.send({ ticket: turn(), second: option > 0, packed: d().packed[option] })
                      }
                    >
                      <UI.Strong>{row().actions[option].label[lang()]}</UI.Strong>
                      <UI.Hint>
                        {d().packed[option]
                          ? t("Bin full · +1 travel pack", "Réserve pleine · +1 ration")
                          : row().reward[option][lang()]}
                      </UI.Hint>
                    </UI.Button>
                  )}
                </For>
              </Show>
            </UI.Group>
          </Show>
        }
      >
        <UI.Group role="status">
          <Account game={p.game} fr={p.fr} index={turn()} />
        </UI.Group>
        <Show when={d().offered > count()}>
          <UI.Button data-fair-next="" onClick={next}>
            {t("Hear the next request", "Écouter la demande suivante")} <Icon name="arrow" />
          </UI.Button>
        </Show>
      </Show>
      <Show when={count() < FAIR.length}>
        <UI.Note>
          {t(
            "One visitor every five working shifts. Chart a section, explore a new place beyond the border or clear a dungeon to bring one sooner.",
            "Une visite tous les cinq quarts travaillés. Cartographie un secteur, explore un nouveau lieu au-delà de la frontière ou termine un donjon pour en avancer une.",
          )}
        </UI.Note>
      </Show>
      <Show when={count() > 0}>
        <UI.Note>
          {t(
            "Read our answers in the Sunday register in your bag.",
            "Relis nos réponses dans le registre du dimanche, dans ton sac.",
          )}{" "}
          · {count()}/{FAIR.length}
        </UI.Note>
      </Show>
      <Show when={d().inherited}>
        {(receipt) => (
          <UI.Group class="fair-entry" data-inherited-fair={receipt().ticket}>
            <UI.Strong>{t("A choice from the previous generation", "Un choix de la génération précédente")}</UI.Strong>
            <Account game={p.game} fr={p.fr} index={receipt().ticket} />
            <UI.Story>
              {t(
                "Keep this household tradition for a small Resonance gain, or rethink it. The original receipt stays in the register.",
                "Garde cette tradition familiale pour un léger gain de Résonance, ou remets-la en question. Le reçu original reste au registre.",
              )}
            </UI.Story>
            <Show when={d().upheld === undefined} fallback={<UI.Hint>{d().upheld ? t("Tradition upheld", "Tradition maintenue") : t("Tradition reconsidered", "Tradition repensée")}</UI.Hint>}>
              <UI.Button onClick={() => p.tradition?.(receipt().ticket, true)}>{t("Uphold", "Maintenir")}</UI.Button>
              <UI.Button onClick={() => p.tradition?.(receipt().ticket, false)}>{t("Rethink", "Repenser")}</UI.Button>
            </Show>
          </UI.Group>
        )}
      </Show>
    </UI.Group>
  )
}
