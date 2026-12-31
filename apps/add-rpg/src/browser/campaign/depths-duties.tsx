import { For, Show } from "solid-js"
import {
  BRESME_DUTIES,
  DEPTHS_REPORT,
  DEPTHS_SIGNS,
  type BresmeStop,
  type DepthsCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Icon } from "./glyph"

type Props = { game: SimulationSnapshot; fr: boolean }
type Pair = readonly [string, string]

const stops = Object.keys(BRESME_DUTIES) as BresmeStop[]

export function localStop(game: SimulationSnapshot): BresmeStop | undefined {
  const c = game.campaign
  if (!c || c.horizon?.trail.length || c.field.walk || game.heroMap.q !== 6 || game.heroMap.r !== 0) return
  if (c.field.position != null) {
    const h = game.hexes[c.field.position]
    return h?.q === 6 && h.r === 0 && ["home", "retreat", "departure"].includes(c.scene)
      ? "threshold"
      : undefined
  }
  return stops.find((stop) => stop === c.scene)
}

export function localReady(game: SimulationSnapshot) {
  const s = game.heroSurvival
  return (
    game.roster.totalCrew > 0 &&
    game.campaign!.crewArrival <= 0 &&
    !game.roster.heroAssigned &&
    !game.activeCombat &&
    !s.exposure.fatal &&
    !s.forcedReturn &&
    s.returnJourneySeconds <= 0 &&
    !game.activeWorldAction &&
    !game.activeConstruction &&
    !game.campaign!.discovery?.run
  )
}

// Four cut-paper cameos on a common stamped brass field. The order of
// the paths is the undercoat, the cut of the hat and coat, fine hatching.
const portraits = {
  threshold: [
    "M18 61Q18 53 32 48L32 44 24 33 26 19Q38 11 50 21L50 31 54 37 50 38 49 45 42 46 43 50Q55 52 59 64Q41 76 18 61Z",
    "M21 45 25 37Q17 31 22 20L19 17 26 10Q41 3 48 13L50 19 61 24 49 26 43 24 37 34 31 31 34 38 31 43ZM16 59 23 49 28 45 46 53 49 48 60 59 52 66 44 60 39 69 36 58 26 65Z",
    "M23 18 49 20M28 16 28 13 41 13 44 17M41 29 48 27M47 29 46 31 45 30ZM49 40 44 40M30 50 41 56 48 55M21 59 27 53 31 55M27 27 32 26 30 30",
  ],
  cistern: [
    "M13 57Q16 49 26 48L26 42 22 37 19 28 23 17 32 13 48 17 53 25 50 41 43 49 45 52 54 52 61 59Q37 79 13 57Z",
    "M10 28C14 17 25 7 39 8Q53 8 62 22L57 27 42 24 43 32 48 30 48 37 44 40 34 36 21 38 20 48 25 54 24 59 34 63 47 50 50 41 50 36 54 28 59 25ZM14 57 21 51 24 58 32 65 45 55 48 49 54 51 52 57 59 61 49 67 34 68 23 65Z",
    "M16 23 26 20 47 17 56 20M23 27 29 27M36 27 43 28M25 29 28 30 25 31ZM38 30 40 31 38 32ZM31 29 28 36 34 36M25 43 32 42 37 45M27 48 30 55M36 49 35 54M42 43 39 51M22 18 27 15M45 13 49 15",
  ],
  gallery: [
    "M12 56 27 51 30 46 24 36 22 21 33 15 46 18 52 33 46 48 46 52 60 57Q41 78 12 56Z",
    "M17 37Q9 30 15 24Q11 16 23 15Q30 2 43 11Q57 6 55 19Q62 20 55 27L57 31 46 38 46 33 37 24 24 31 26 40 22 39ZM15 57 20 53 25 54 26 49 42 57 49 49 59 54 60 59 51 56 42 66 28 61 28 68Z",
    "M26 31 32 30M37 29 44 30M28 33 31 34 29 35ZM40 32 42 32 40 34ZM34 33 33 39 36 39M32 42 37 44 40 41M21 27 39 19 50 28M21 16 26 18 26 23M45 11 46 18 51 20M24 58 37 63M49 32 54 44 57 42",
  ],
  archive: [
    "M8 53 27 47 27 41 22 38 25 34 24 24 32 18 46 16 52 29 48 44 46 49 58 52 63 57Q36 81 8 53Z",
    "M18 24Q22 12 30 13L31 7 40 6 52 17 55 27 50 30 53 35 46 43 48 54 44 51 40 44 43 37 40 23ZM9 53 26 44 32 53 47 48 61 54 59 61 53 59 47 67 38 62 31 69 21 58 15 61Z",
    "M25 28 31 29M34 28 41 27M26 32H30M35 32H39M31 30 28 38 34 38M27 42 36 40M29 44 35 44M23 19H47M25 18 28 15M29 18 33 14M50 24 48 33M30 56 36 64 40 56M43 56 47 63M23 51 27 60",
  ],
} as const

function Cameo(p: { stop: BresmeStop; size: number }) {
  const art = () => portraits[p.stop]
  return (
    <UI.Drawing viewBox="0 0 72 72" width={p.size} height={p.size} aria-hidden="true">
      <UI.Circle cx="36" cy="36" r="34" fill="var(--tone-night)" stroke="var(--tone-wheat)" />
      <UI.Circle
        cx="36"
        cy="36"
        r="30"
        fill="var(--tone-clay)"
        stroke="var(--tone-wheat)"
        stroke-dasharray="1 3"
        stroke-width="2"
      />
      <UI.Path d={art()[0]} fill="var(--tone-wheat)" stroke="var(--tone-night)" stroke-width="2" />
      <UI.Path d={art()[1]} fill="var(--tone-night)" stroke="var(--tone-wheat)" stroke-linejoin="round" />
      <UI.Path
        d={art()[2]}
        fill="none"
        stroke="var(--tone-wheat)"
        stroke-width="1.3"
        stroke-linecap="round"
      />
    </UI.Drawing>
  )
}

export function DutyCard(
  p: Props & { stop: BresmeStop; maps: () => void; toStory?: () => void; send: (cmd: DepthsCommand) => void },
) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (pair: Pair) => pair[Number(p.fr)]
  const d = () => p.game.campaign!.depths
  const resident = () => BRESME_DUTIES[p.stop]
  const reply = () => d().replies?.[p.stop]
  const last = () => {
    if (d().lastDuty !== p.stop || reply()) return
    const result = d().result
    if (result === "none") return
    if (result === "bank") return t("No report filed. Try again.", "Aucune note rapportée. Réessaie.")
    if (result === "withdraw") return t("You escaped without the pack.", "Tu as fui sans la besace.")
    return txt(DEPTHS_REPORT[result])
  }
  const ready = () =>
    localReady(p.game) && p.game.objectives.recruitmentEnabled && !!p.game.bresmeAccess?.travelReady
  return (
    <UI.Group class="depths-duty">
      <UI.Section>
        <UI.Header>
          <Cameo stop={p.stop} size={61} />
          <UI.Group>
            <UI.Heading>{resident().name}</UI.Heading>
            <UI.Group class="depths-caption">{txt(resident().role)}</UI.Group>
          </UI.Group>
        </UI.Header>
        <UI.Paragraph aria-live="polite">
          {txt(reply() === 2 ? resident().action : reply() === 1 ? resident().quiet : resident().ask)}
        </UI.Paragraph>
        <UI.Hint>
          {reply() ? t("At Bresme", "À la Bresme") : t("Once banked", "Au retour")} ·{" "}
          {txt(resident().service)}
        </UI.Hint>
        <Show when={!reply()}>
          <UI.Paragraph class="depths-rule">
            <Show when={last()}>{(line) => <UI.Strong>{line()} </UI.Strong>}</Show>
            {ready()
              ? t(
                  "Report at the gate. On floor one you risk only the haul.",
                  "Rapporte tes notes à la porte. Au premier niveau, tu ne risques que le butin.",
                )
              : t(
                  "Welcome the crew. Protect the first three road hexes and rest at the Studio.",
                  "Accueille l’équipe. Protège les trois premières cases de la route et repose-toi au Studio.",
                )}
          </UI.Paragraph>
          <UI.Button
            class="depths-btn is-primary"
            disabled={!ready()}
            data-duty-start={p.stop}
            onClick={() => p.send({ help: p.stop })}
          >
            <Icon name="route" />
            {t("Track", "Piste")} · {txt(DEPTHS_SIGNS[resident().subject].name)}
          </UI.Button>
        </Show>
        <UI.Group class="depths-pages">
          <UI.Button class="depths-btn" data-duty-back="" onClick={() => p.toStory?.()}>
            {t("Back to", "Retour")} · {txt(resident().place)}
          </UI.Button>
          <UI.Button class="depths-btn" data-duty-maps="" onClick={p.maps}>
            {t("Cave maps", "Plans des grottes")}
          </UI.Button>
        </UI.Group>
      </UI.Section>
    </UI.Group>
  )
}

export function DutyLog(p: Props) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (pair: Pair) => pair[Number(p.fr)]
  const replies = () => p.game.campaign!.depths.replies
  const met = () => stops.filter((stop) => replies()?.[stop])
  return (
    <UI.Disclosure class="depths-archive" data-duty-log="">
      <UI.Summary>
        {t("People of Bresme", "Gens de la Bresme")} · {met().length}/{stops.length}
      </UI.Summary>
      <UI.Paragraph>
        {t(
          "Follow the signal from the Studio. Ask for the side passage in each quiet room. Every favour helps on all future Bresme descents.",
          "Suis le signal depuis le Studio. Demande le passage annexe dans chaque salle calme. Chaque service t’aide dans les prochaines descentes de la Bresme.",
        )}
      </UI.Paragraph>
      <For each={met()}>
        {(stop) => {
          const person = BRESME_DUTIES[stop]
          return (
            <>
              <UI.Group class="depths-duty-name">
                <Cameo stop={stop} size={42} />
                <UI.Inline>
                  <UI.Strong>
                    {person.name} · {txt(person.role)}
                  </UI.Strong>
                  <UI.Hint>{txt(person.service)}</UI.Hint>
                </UI.Inline>
              </UI.Group>
              <UI.Paragraph>{txt(replies()?.[stop] === 2 ? person.action : person.quiet)}</UI.Paragraph>
            </>
          )
        }}
      </For>
    </UI.Disclosure>
  )
}
