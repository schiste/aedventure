import { Alpha } from "./alpha"
import { directions, HEX_KM } from "./world-hex"
import { LIVE_ROOMS } from "@aedventure/add-runtime-client"
import { TourBook } from "./venues"
import { FieldRecordings } from "./field-recorder"
import { For, Show } from "solid-js"
import type { CampaignAction, HeroBand, HeroPerk, SimulationSnapshot } from "@aedventure/add-runtime-client"
import { Wardrobe } from "./equipment"
import { ScarSheet } from "./scars"
import * as UI from "./design/elements"
import { Icon } from "./glyph"
import "./design/hero.css"
const roles = [
  ["drummer", "role.crystal_bassline", "bass", "Drummer", "Percussion"],
  ["vocalist", "role.crystal_chorus", "chorus", "Vocalist", "Chant"],
  ["synth", "role.crystal_harmonics", "harmonics", "Synth", "Synthé"],
] as const
const perks = [
  ["scavenger", "perk.scavenger", "Scavenger", "Récupération", "+25% salvage yield", "+25 % de récupération"],
  [
    "steadyHands",
    "perk.steady_hands",
    "Steady hands",
    "Mains sûres",
    "+15% construction speed",
    "+15 % de vitesse de construction",
  ],
  [
    "crystalAttuned",
    "perk.crystal_attuned",
    "Crystal attunement",
    "Accord du Cristal",
    "+15% staffed Crystal output",
    "+15 % de production du Cristal occupé",
  ],
  [
    "fieldMedic",
    "perk.field_medic",
    "Field medic",
    "Secourisme",
    "+30% recovery speed",
    "+30 % de vitesse de récupération",
  ],
] as const
export function HeroSheet(p: { game: SimulationSnapshot; fr: boolean; send: (cmd: CampaignAction) => void }) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const fmt = (n: number, precision = 1) =>
    n.toLocaleString(p.fr ? "fr" : "en", { maximumFractionDigits: precision })
  const c = () => p.game.campaign!
  const quote = () => p.game.career!
  const r = () => p.game.roster
  const hero = () => p.game.heroSurvival
  const health = () => hero().wounds
  const phase = () => c().career
  const active = (role: HeroBand, id: string) =>
    quote().stationed ? r().heroRoleId === id : (phase()?.focus ?? "drummer") === role
  const xp = (b: HeroBand) => p.game.heroProgress[`${b}Xp`]
  const level = (b: HeroBand) => p.game.heroProgress[`${b}Level`]
  const known = (id: string) => p.game.acquiredPerks?.includes(id)
  const learn = (perk: HeroPerk) => p.send({ career: { perk } })
  const h = () => c().horizon
  const strength = () => Math.round(100 * (1 - hero().viralLoadRatio))
  const notes = () => h()?.notes ?? 0
  const entries = () => c().diary.length + (h()?.records.length ?? 0)
  const toCover = () => {
    const advice = quote().escape
    if (!advice) return
    if (advice.kind !== "route")
      return (
        <UI.Inline data-escape={advice.kind}>
          {advice.kind === "sheltered"
            ? t("Inside the Bubble", "À l’abri dans la Bulle")
            : t("No walkable route to the Bubble", "Aucun chemin praticable vers la Bulle")}
        </UI.Inline>
      )
    const { q, r } = advice.first
    const here = p.game.heroMap
    const index = directions.findIndex(([u, v]) => here.q + u === q && here.r + v === r)
    const heading = (
      p.fr
        ? ["Est", "Sud-est", "Sud-ouest", "Ouest", "Nord-ouest", "Nord-est"]
        : ["East", "Southeast", "Southwest", "West", "Northwest", "Northeast"]
    )[index]
    const left = Math.floor(advice.spare * 100)
    return (
      <UI.Inline data-escape="route">
        <UI.Strong>
          {t("To the Bubble", "Jusqu’à la Bulle")} · {fmt(advice.steps * HEX_KM)} km ·{" "}
          {fmt(advice.seconds / 60)} h
        </UI.Strong>
        <UI.Break />
        {t("First step", "Premier pas")} · {heading} ({q}, {r})
        <UI.Break />
        {advice.spare > 0
          ? t("Protection left without stops", "Protection à l’arrivée sans pause") +
            " · " +
            (left || "<1") +
            " %"
          : t("Protection runs out on the way.", "La protection s’épuise en chemin.")}
      </UI.Inline>
    )
  }
  return (
    <UI.Section class="character" data-character="">
      <UI.Group class="character-portrait">
        <UI.Heading>{t("Lindquist · Age 22", "Lindquist · 22 ans")}</UI.Heading>
        <UI.Inline>
          {t("Cycle", "Cycle")} {c().cycle} · {c().memory}{" "}
          {c().memory === 1 ? t("memory", "souvenir") : t("memories", "souvenirs")}
        </UI.Inline>
        <UI.Inline>
          {entries()}{" "}
          {entries() === 1 ? t("field entry", "étape consignée") : t("field entries", "étapes consignées")} ·{" "}
          {notes()} {notes() === 1 ? "note" : "notes"}
        </UI.Inline>
      </UI.Group>
      <UI.Group class="vital-signs">
        <UI.Strong>
          {t("Protection", "Protection")} · {strength()} %
        </UI.Strong>
        <UI.Progress aria-label={t("Protection", "Protection")} max={100} value={strength()} />
        <UI.Inline>
          {t("Full endurance", "Autonomie maximale")} {fmt(quote().endurance / 60)} h ·{" "}
          {t("Full rest at normal power", "Repos complet à pleine puissance")} {fmt(quote().recovery / 24)}{" "}
          {t("days", "j")} · {fmt(quote().recovery)} s {t("in play", "en jeu")}
        </UI.Inline>
        {toCover()}
        <UI.Inline>
          {hero().exposure.provingRestoreAvailable
            ? t("One reprieve left", "Un répit possible")
            : t("Next limit is fatal", "Prochaine limite fatale")}
        </UI.Inline>
        <UI.Inline>
          {t("Sight · Hero", "Vue · Héros")} {c().vision.heroRadius} · Studio {c().vision.studioRadius ?? 0}
        </UI.Inline>
        <UI.Inline>
          {t("Wounds", "Blessures")} {health().woundUnitsTaken}/
          {health().lightWoundsPerMajor * health().majorWoundsMax} · {t("Echo Scars", "Cicatrices d’écho")}{" "}
          {hero().echoScars}
        </UI.Inline>
      </UI.Group>
      <FieldRecordings game={p.game} fr={p.fr} send={p.send} where={(id) => LIVE_ROOMS.get(id)?.name} />
      <Show when={c().recorder}>
        {(desk) => <Alpha d={desk()} fr={p.fr} send={(recorder) => p.send({ recorder })} />}
      </Show>
      <Show when={c().recorder}>
        {(desk) => <TourBook d={desk()} fr={p.fr} send={(recorder) => p.send({ recorder })} />}
      </Show>
      <Wardrobe game={p.game} fr={p.fr} send={(kit) => p.send({ kit })} />
      <ScarSheet game={p.game} fr={p.fr} send={p.send} />
      <UI.Group class="skill-page">
        <UI.Heading>
          {t("At the Crystal", "Au Cristal")} · ×{fmt(quote().factor, 2)}
        </UI.Heading>
        <UI.Note>
          {t(
            "One part at a time. Every level strengthens all three parts.",
            "Une voix à la fois. Chaque niveau renforce les trois voix.",
          )}
        </UI.Note>
        <UI.Note role="status">
          {!quote().stationed
            ? t(
                "Return to the Studio with a crew to change roles and learn perks.",
                "Reviens au Studio avec ton équipe pour changer de rôle et apprendre des talents.",
              )
            : (phase()?.grace ?? 0) > 0
              ? t("One free adjustment", "Une correction offerte") + " · " + Math.ceil(phase()!.grace) + " s"
              : (phase()?.rest ?? 0) > 0
                ? t("Next change in play", "Changement en jeu dans") + " · " + Math.ceil(phase()!.rest) + " s"
                : t(
                    "Changing roles starts a 180 s wait. One correction within 10 s of your first switch.",
                    "Un changement engage pour 180 s. Une correction pendant les 10 s du premier changement.",
                  )}
        </UI.Note>
        <For each={roles}>
          {(row) => (
            <UI.Button
              data-hero-focus={row[0]}
              aria-pressed={active(row[0], row[1])}
              disabled={!quote().changeable.includes(row[0])}
              onClick={() => p.send({ career: { focus: row[0] } })}
            >
              <Icon name={row[2]} />
              <UI.Inline>
                <UI.Strong>
                  {t(row[3], row[4])} · {level(row[0])}
                </UI.Strong>
                <UI.Hint>
                  {fmt(xp(row[0]))} / {fmt(quote().next)} XP
                </UI.Hint>
              </UI.Inline>
              <Show when={active(row[0], row[1])}>
                <Icon name="save" />
              </Show>
            </UI.Button>
          )}
        </For>
      </UI.Group>
      <UI.Disclosure class="skill-page" data-perks="">
        <UI.Summary>
          {t("Perks", "Talents")} · {quote().points} {t("points left", "points restants")}
        </UI.Summary>
        <UI.Note>
          {t(
            "One point per level. Learned perks last through tuning.",
            "Un point par niveau. Les talents survivent à l’accordage.",
          )}
        </UI.Note>
        <For each={perks}>
          {(row) => (
            <UI.Button
              data-perk={row[0]}
              aria-pressed={known(row[1])}
              disabled={!quote().available.includes(row[0])}
              onClick={() => learn(row[0])}
            >
              <UI.Inline>
                <UI.Strong>{t(row[2], row[3])}</UI.Strong>
                <UI.Hint>{t(row[4], row[5])}</UI.Hint>
                <Show when={row[0] === "crystalAttuned" && !known("perk.steady_hands")}>
                  <UI.Hint>{t("Requires Steady hands", "Nécessite Mains sûres")}</UI.Hint>
                </Show>
              </UI.Inline>
              <Show when={known(row[1])} fallback={<UI.Hint>1 pt</UI.Hint>}>
                <Icon name="save" />
              </Show>
            </UI.Button>
          )}
        </For>
      </UI.Disclosure>
      <UI.Disclosure class="skill-page">
        <UI.Summary>
          {t("Field skills", "En chemin")} · {notes()} notes
        </UI.Summary>
        <UI.Note>
          {t(
            "Earn notes on expeditions and in the depths.",
            "Gagne des notes en explorant le terrain et les profondeurs.",
          )}
        </UI.Note>
        <For each={["sustain", "tempo", "theory"] as const}>
          {(kind) => (
            <UI.Button
              data-field-lesson={kind}
              disabled={
                !p.game.horizon ||
                !!h()?.task ||
                !!h()?.encounter ||
                notes() < (p.game.horizon?.levelCost ?? Infinity)
              }
              onClick={() => p.send({ horizon: { train: kind } })}
            >
              <UI.Inline>
                <UI.Strong>
                  {kind === "sustain"
                    ? t("Sustain", "Endurance")
                    : kind === "tempo"
                      ? "Tempo"
                      : t("Theory", "Théorie")}{" "}
                  · {h()?.[kind === "sustain" ? "stamina" : kind] ?? 0}
                </UI.Strong>
                <UI.Hint>
                  {kind === "sustain"
                    ? t("+5% endurance, faster rest", "+5 % d’autonomie, repos accéléré")
                    : kind === "tempo"
                      ? t("+8% survey speed", "+8 % de vitesse de fouille")
                      : t("Hints, +1.5% to bonus output", "Indices, +1,5 % aux bonus")}
                </UI.Hint>
              </UI.Inline>
              <UI.Hint>{p.game.horizon?.levelCost ?? "–"} notes</UI.Hint>
            </UI.Button>
          )}
        </For>
      </UI.Disclosure>
    </UI.Section>
  )
}
