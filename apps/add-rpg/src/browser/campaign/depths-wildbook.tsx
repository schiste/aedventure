import { For, Show } from "solid-js"
import {
  DEPTHS_RELICS,
  WILD_ROOMS,
  ROAD_ITEMS,
  type DepthsCommand,
  type DepthsGear,
  type SimulationSnapshot,
  type WildFamily,
  type WildRun,
  type Wilderness,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { DepthsMark } from "./depths-art"
import { FieldArchive } from "./depths-field"
import { WildEtching } from "./depths-wild-art"
import { Icon } from "./glyph"

type Props = { game: SimulationSnapshot; fr: boolean; send: (cmd: DepthsCommand) => void }
type Pair = readonly [string, string]

export function WildLog(p: Pick<Props, "fr" | "game">) {
  const tools = () => p.game.campaign!.depths.wild?.tools ?? []
  const t = (line: Pair) => line[Number(p.fr)]
  return (
    <Show when={tools().length}>
      <UI.Disclosure class="depths-archive" data-tools="">
        <UI.Summary>
          <DepthsMark name="lamp" size={18} />
          {p.fr ? "Outils des passages" : "Passage tools"} · {tools().length}/{Object.keys(WILD_ROOMS).length}
        </UI.Summary>
        <UI.Paragraph>
          {p.fr
            ? "Tous ces outils restent actifs dans les passages sauvages."
            : "All these tools stay active on wilderness descents."}
        </UI.Paragraph>
        <For each={tools()}>
          {(kind) => (
            <UI.Disclosure class="depths-folio">
              <UI.Summary>
                <DepthsMark name={kind} size={22} />
                {t(WILD_ROOMS[kind].tool)}
              </UI.Summary>
              <UI.Paragraph>
                {t(WILD_ROOMS[kind].title)} · {t(WILD_ROOMS[kind].story)}
              </UI.Paragraph>
              <UI.Paragraph class="depths-field-effect">{t(WILD_ROOMS[kind].bonus)}</UI.Paragraph>
            </UI.Disclosure>
          )}
        </For>
      </UI.Disclosure>
    </Show>
  )
}

export function wildName(kind: WildFamily, fr: boolean) {
  return WILD_ROOMS[kind].tool[Number(fr)]
}

export function WildMeter(p: { wild: WildRun; fr: boolean; gate: boolean }) {
  const w = () => p.wild
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <UI.Group class="wild-meter" data-noise={w().noise} role="status">
      <UI.Inline>
        {t("Noise", "Bruit")} {w().noise}/4
      </UI.Inline>
      <UI.Inline>
        {w().noise === 4 ? t("Alarm", "Alerte") : t("Bypasses", "Passages") + " " + w().passes}
      </UI.Inline>
      <UI.Inline>
        {p.gate ? t("Warden", "Gardien") : t("Foes", "Ennemis")} +
        {Math.floor(w().noise / 2) + (p.gate && !w().quiet ? 2 * w().site.risk : 0)}
      </UI.Inline>
    </UI.Group>
  )
}

export function WildEntrance(p: Props & { site: Wilderness }) {
  const d = () => p.game.campaign!.depths
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const txt = (line: Pair) => line[Number(p.fr)]
  const site = () => p.site
  const key = () => txt(ROAD_ITEMS[site().item as keyof typeof ROAD_ITEMS].name)
  const family = () => site().family
  const room = () => WILD_ROOMS[family()]
  const known = (kind: WildFamily) => d().wild?.tools.includes(kind)
  const picked = () => d().wild?.last
  const skill = () =>
    site().skill === "theory"
      ? t("Theory", "Théorie")
      : site().skill === "stamina"
        ? t("Sustain", "Endurance")
        : "Tempo"
  const toGo = () => (known("burrow") ? 3 : 2)
  const banked = () => d().wild?.place === site().at && d().result !== "none"
  const equip = () => (Object.keys(DEPTHS_RELICS) as DepthsGear[]).filter((k) => d().relics[k] > 0)
  const scout = (quiet: boolean) => p.send({ scout: { at: site().at, quiet } })
  return (
    <UI.Group class="depths-entrance wild-entrance" data-country={family()}>
      <WildEtching site={site()} />
      <UI.Header>
        <UI.Group class="depths-caption">
          <Icon name="depths" />
          Passage · {t("Risk", "Risque")} {site().risk}/3 · {t("Returns", "Retours")} {site().returns}
        </UI.Group>
        <UI.Heading>{txt(room().title)}</UI.Heading>
        <UI.Paragraph aria-live="polite">
          <Show when={banked()} fallback={txt(room().lead)}>
            <Show
              when={d().result === "bank"}
              fallback={
                d().result === "scar"
                  ? t(
                      "I survived. Lost the haul. +1 Echo Scar.",
                      "J’ai survécu. Butin perdu. +1 cicatrice d’écho.",
                    )
                  : d().result === "withdraw"
                    ? t(
                        "I made it back. I left the haul behind.",
                        "Je suis rentré. J’ai laissé le butin sur place.",
                      )
                    : t(
                        "I crawled out empty-handed. No scar.",
                        "Je ressors les mains vides. Aucune cicatrice.",
                      )
              }
            >
              {txt(room().clear)} · +{d().lastHaul} {t("memories", "souvenirs")}
              <Show when={picked()}>{(id) => <> · {wildName(id(), p.fr)}</>}</Show>
            </Show>
          </Show>
        </UI.Paragraph>
      </UI.Header>
      <UI.Group class="depths-lists">
        <UI.Section class="wild-act">
          <UI.Paragraph class="wild-cost">
            {t(
              "Defeat or retreat loses this haul. Only deeper floors risk a scar.",
              "Fuite ou défaite, butin perdu. Cicatrices à partir du niveau 2.",
            )}
          </UI.Paragraph>
          <UI.Button class="depths-btn is-primary" data-scout="quiet" onClick={() => scout(true)}>
            <DepthsMark name="tracks" size={26} />
            <UI.Inline>
              <UI.Strong>{t("Tread softly", "À pas feutrés")}</UI.Strong>
              <UI.Hint>
                {t("Slip past", "Évite")} {toGo()}{" "}
                {t("sentries before the alarm", "sentinelles avant l’alerte")}
              </UI.Hint>
            </UI.Inline>
          </UI.Button>
          <UI.Button class="depths-btn is-risk" data-scout="loud" onClick={() => scout(false)}>
            <Icon name="warning" />
            <UI.Inline>
              <UI.Strong>{t("Pry open the chest", "Force le coffre")}</UI.Strong>
              <UI.Hint>
                +{1 + site().risk} {t("memories", "souvenirs")} · +2 {t("noise", "bruit")} ·{" "}
                {t("Warden", "Gardien")} +{2 * site().risk}
              </UI.Hint>
            </UI.Inline>
          </UI.Button>
        </UI.Section>
        <UI.Section class="wild-case">
          <UI.Strong>
            <DepthsMark name={family()} size={24} />
            {txt(room().tool)}
          </UI.Strong>
          <UI.Paragraph>{txt(room().bonus)}</UI.Paragraph>
          <Show
            when={site().unlocked}
            fallback={
              <UI.Paragraph>
                {!site().searched ? t("Search this hex. ", "Fouille cette case. ") : ""}
                <Show when={!site().hasKey && (p.game.campaign?.horizon?.[site().skill] ?? 0) < site().rank}>
                  {t("Requires ", "Il faut ")}
                  {skill()} {site().rank} {t("or", "ou")} {key()}.
                </Show>
                {t(" Otherwise this tool stays hidden.", " Sinon l’outil reste caché.")}
              </UI.Paragraph>
            }
          >
            <UI.Paragraph>
              {known(family())
                ? t("Already active. A spare is worth 2 memories.", "Déjà actif. Un double vaut 2 souvenirs.")
                : t(
                    "Seek the gold mark and bank the tool to keep it on every wilderness run.",
                    "Cherche la marque d’or. Rapporte l’outil pour l’utiliser dans chaque passage sauvage.",
                  )}
            </UI.Paragraph>
          </Show>
        </UI.Section>
        <UI.Disclosure class="depths-archive">
          <UI.Summary>
            {t("Reading the noise", "Suivre le bruit")} · {site().cover}{" "}
            {site().cover === 1 ? t("chance to hide", "abri") : t("chances to hide", "abris")}
          </UI.Summary>
          <UI.Paragraph>
            {t(
              "Hazards and sentries add 1 noise. A crescendo or a map pulse adds 2. At 2, hits deal one more damage. At 4, hits deal two more and sentries block the path.",
              "Pièges et sentinelles ajoutent 1 bruit. Crescendo ou écho de la carte, +2. À 2, les coups infligent un dégât de plus. À 4, deux de plus et les sentinelles bloquent le chemin.",
            )}
          </UI.Paragraph>
          <UI.Paragraph>
            {t(
              "Hide between fights to cut 3 noise. Search here first, equip felt earplugs or bring the charcoal wrap to gain cover.",
              "Cache-toi entre les combats pour retirer 3 de bruit. Une fouille ici, les bouchons de feutre équipés ou le voile de charbon donnent chacun un abri.",
            )}
          </UI.Paragraph>
          <UI.Paragraph>
            {t(
              "The layout changes after banking. Retreat keeps the previous plan.",
              "Le plan change après chaque retour avec butin. Une fuite conserve le plan précédent.",
            )}
          </UI.Paragraph>
          <UI.Paragraph>
            {t(
              "Each sentry passed quietly earns one memory. Breaking the lock alerts the warden on every floor, even if you hide again.",
              "Chaque sentinelle évitée rapporte un souvenir. Briser la serrure alerte le gardien à tous les étages, même si tu te caches ensuite.",
            )}
          </UI.Paragraph>
        </UI.Disclosure>
        <Show when={equip().length}>
          <UI.Disclosure class="depths-archive">
            <UI.Summary>
              {t("Carry a relic", "Emporter une relique")} ·{" "}
              {d().equipped ? txt(DEPTHS_RELICS[d().equipped!].name) : t("None", "Aucune")}
            </UI.Summary>
            <For each={equip()}>
              {(id) => (
                <UI.Button
                  class="depths-btn"
                  data-gear={id}
                  aria-pressed={d().equipped === id}
                  onClick={() => p.send({ equip: id })}
                >
                  <DepthsMark name={id} size={20} />
                  {txt(DEPTHS_RELICS[id].name)} · {d().relics[id]}/3
                </UI.Button>
              )}
            </For>
          </UI.Disclosure>
        </Show>
        <WildLog {...p} />
        <FieldArchive {...p} ready={true} />
      </UI.Group>
    </UI.Group>
  )
}
