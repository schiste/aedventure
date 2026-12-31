import { For, Show, createSignal } from "solid-js"
import {
  BRESME_DUTIES,
  DEPTHS_SIGNS,
  DEPTHS_HITS,
  DEPTHS_RELICS,
  type DepthsStudy,
  type DepthsSubject,
  type DepthsRun,
  type DepthsTrace,
  type DepthsCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { DepthsMark } from "./depths-art"
import { Icon } from "./glyph"

type Props = {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: DepthsCommand) => void
}
type Guide = Props & { run: DepthsRun; trace: DepthsTrace }
const folios = Object.keys(DEPTHS_SIGNS) as DepthsSubject[]
const die = (subject: DepthsSubject) => (subject === "chitin" ? "ratroach" : subject)

export function FieldArchive(props: Props & { ready: boolean }) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const campaign = () => props.game.campaign!
  const rank = (id: DepthsSubject) => campaign().depths.archive?.[id] ?? 0
  const subjects = () => folios.filter((id) => rank(id) > 0)
  const notes = () => campaign().horizon?.notes ?? 0
  return (
    <Show when={subjects().length}>
      <UI.Disclosure class="depths-archive">
        <UI.Summary data-depths="archive">
          {t("Field guide", "Carnet de terrain")} · {subjects().length}/{folios.length}
        </UI.Summary>
        <UI.Paragraph>
          {t(
            "Bonuses stack by rank. Spend two field notes to improve a known entry.",
            "Les effets se cumulent par rang. Deux notes de terrain améliorent une fiche connue.",
          )}{" "}
          · {notes()} {t("available", "disponibles")}
        </UI.Paragraph>
        <For each={subjects()}>
          {(id) => {
            const card = DEPTHS_SIGNS[id]
            return (
              <UI.Disclosure class="depths-folio">
                <UI.Summary>
                  <DepthsMark name={die(id)} size={20} />
                  {t(...card.name)} · {rank(id)}/3
                </UI.Summary>
                <UI.Paragraph>{t(...card.fact)}</UI.Paragraph>
                <UI.Paragraph class="depths-field-effect">
                  {t(...card.perRank)} {t("per rank", "par rang")}
                </UI.Paragraph>
                <Show when={rank(id) < 3}>
                  <UI.Button
                    class="depths-btn"
                    data-annotate={id}
                    disabled={!props.ready || notes() < 2}
                    onClick={() => props.send({ annotate: id })}
                  >
                    {t("Annotate · 2 field notes", "Annoter · 2 notes de terrain")}
                  </UI.Button>
                </Show>
              </UI.Disclosure>
            )
          }}
        </For>
      </UI.Disclosure>
    </Show>
  )
}

function FieldTrial(props: Guide) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const f = () => props.trace.encounter!
  const max = () => f().profile.majors * f().profile.lightPerMajor
  const [cut, confirm] = createSignal(false)
  const act = (trace: DepthsStudy) => {
    confirm(false)
    props.send({ trace })
  }
  const next = () =>
    f().next === 0
      ? t("Quiet turn", "Répit")
      : f().next === 2
        ? t("Heavy · 6 wounds", "Lourde · 6 blessures")
        : t("Light · 1 wound", "Légère · 1 blessure")
  return (
    <>
      <UI.Group class="depths-status">
        <UI.Inline>
          {t("Opponent", "Adversaire")} {f().foeWounds}/{max()}
        </UI.Inline>
        <UI.Inline>
          {t("Armour", "Armure")} {f().foePlate}
        </UI.Inline>
      </UI.Group>
      <UI.Group class="depths-meter">
        <UI.Accent style={geometry.progress(f().foeWounds, max())} />
      </UI.Group>
      <UI.Group class="depths-intent" classList={{ "is-alert": f().next === 2 }}>
        <UI.Strong>
          {f().alarm ? t("Alarm", "Alerte") : t("Reply", "Riposte")} · {next()}
        </UI.Strong>
        <Show when={f().next > 0}>
          <UI.Hint>
            {f().danger}% {t("hit", "touche")} · {f().profile.crit}% {t("crit", "crit.")} · +
            {f().profile.load}% {t("load", "charge")}
          </UI.Hint>
        </Show>
      </UI.Group>
      <UI.Group class="depths-field-vitals">
        <UI.Inline>
          {t("Wounds", "Blessures")} <UI.Strong>{f().wounds}/18</UI.Strong>
        </UI.Inline>
        <UI.Inline>
          {t("Lining", "Doublure")}{" "}
          <UI.Strong>
            {f().plate}/{f().plateMax}
          </UI.Strong>
        </UI.Inline>
        <UI.Inline>
          {t("Filter", "Filtre")} <UI.Strong>{f().load}%</UI.Strong>
        </UI.Inline>
      </UI.Group>
      <UI.Paragraph class="depths-field-log" aria-live="polite">
        <Show
          when={f().turn > 0}
          fallback={t(
            "Fill their wound track before yours.",
            "Remplis sa jauge de blessures avant la tienne.",
          )}
        >
          {f().turn} · {t("You", "Toi")} · {t(...DEPTHS_HITS[f().dealt])} / {t("Them", "En face")} ·{" "}
          {t(...DEPTHS_HITS[f().received])}
        </Show>
      </UI.Paragraph>
      <UI.Group class="depths-controls">
        <Show when={!props.run.auto}>
          <UI.Button class="depths-btn is-primary" data-trace="strike" onClick={() => act("strike")}>
            {t("Strike", "Frapper")}
            <UI.Hint>
              {f().hit}% · 1 {t("wound", "blessure")}
            </UI.Hint>
          </UI.Button>
          <UI.Button
            class="depths-btn"
            data-trace="press"
            disabled={!f().charges || f().wait > 0}
            onClick={() => act("press")}
          >
            {t("Heavy", "Lourde")} ×{f().charges}
            <UI.Hint>
              {f().wait > 0
                ? f().wait === 1
                  ? t("Wait 1 turn", "Attendre 1 tour")
                  : t("Wait " + f().wait + " turns", "Attendre " + f().wait + " tours")
                : t(
                    f().heavy + "% · " + f().power + " wounds",
                    f().heavy + "% · " + f().power + " blessures",
                  )}
            </UI.Hint>
          </UI.Button>
          <UI.Button
            class="depths-btn"
            data-trace="bandage"
            disabled={!f().wounds || !f().bandages}
            onClick={() => act("bandage")}
          >
            {t("Bandage", "Pansement")} ×{f().bandages}
            <UI.Hint>{t("−1 wound", "−1 blessure")}</UI.Hint>
          </UI.Button>
          <UI.Button
            class="depths-btn"
            data-trace="glue"
            disabled={f().plate === f().plateMax || !f().glues}
            onClick={() => act("glue")}
          >
            {t("Glue", "Colle")} ×{f().glues}
            <UI.Hint>
              +
              {f().plate === f().plateMax
                ? f().glueAmount
                : Math.min(f().glueAmount, f().plateMax - f().plate)}{" "}
              {t("lining", "doublure")}
            </UI.Hint>
          </UI.Button>
          <UI.Button class="depths-btn" data-trace="slip" disabled={!f().slips} onClick={() => act("slip")}>
            {t("Dodge", "Esquive")} ×{f().slips}
          </UI.Button>
        </Show>
        <UI.Button
          class="depths-btn"
          classList={{ "is-primary": props.run.auto }}
          data-trace="auto"
          aria-pressed={props.run.auto}
          onClick={() => {
            confirm(false)
            props.send(props.run.auto ? "manual" : "auto")
          }}
        >
          {props.run.auto ? t("Take over", "Reprendre") : t("Auto fight", "Combat auto")}
        </UI.Button>
        <Show
          when={!cut()}
          fallback={
            <UI.Group class="depths-confirm">
              <UI.Button class="depths-withdraw" data-trace="cut" onClick={() => act("cut")}>
                {t("End this encounter", "Quitter la rencontre")}
              </UI.Button>
              <UI.Button class="depths-withdraw" onClick={() => confirm(false)}>
                {t("Stay", "Rester")}
              </UI.Button>
            </UI.Group>
          }
        >
          <UI.Button
            class="depths-withdraw"
            data-trace="escape"
            onClick={() => {
              if (props.run.auto) props.send("manual")
              confirm(true)
            }}
          >
            {t("Leave with pack", "Sauver la besace")}
          </UI.Button>
        </Show>
      </UI.Group>
      <UI.Disclosure class="depths-folio">
        <UI.Summary>
          {t("Field rules", "Règles de terrain")} · {f().crit}% {t("crit", "crit.")}
        </UI.Summary>
        <UI.Paragraph>
          {t(
            "Armour absorbs a hit and blocks load. A heavy hit costs 3 armour. Critical hits bypass it and add 1 wound. Supplies take no turn. A heavy strike recharges in " +
              f().cooldown +
              " turns.",
            "L’armure absorbe le coup et bloque la charge. Une lourde use 3 points d’armure. Un critique la contourne et ajoute 1 blessure. Les soins sont instantanés. La frappe lourde revient en " +
              f().cooldown +
              " tours.",
          )}
        </UI.Paragraph>
        <UI.Paragraph>
          {t(
            "At 18 wounds or 100% filter load you lose this delve. Auto pauses offline.",
            "À 18 blessures ou 100 % de charge du filtre, descente perdue. Pause hors ligne.",
          )}
        </UI.Paragraph>
      </UI.Disclosure>
    </>
  )
}

export function TracePanel(props: Guide) {
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const trace = () => props.trace
  const card = () => DEPTHS_SIGNS[trace().subject]
  const trial = () => trace().encounter
  const act = (trace: DepthsStudy) => props.send({ trace })
  const reward = () => (trial() ? 6 : 4)
  const rank = () => props.game.campaign!.depths.archive?.[trace().subject] ?? 0
  return (
    <UI.Section class="depths-field" data-phase={trace().phase} data-subject={trace().subject}>
      <UI.Group class="depths-journal">
        <UI.Header>
          <UI.Inline>
            <DepthsMark name={die(trace().subject)} size={38} />
          </UI.Inline>
          <UI.Group>
            <UI.Group class="depths-caption">
              {trace().phase === "contest"
                ? t("Field trial", "Épreuve")
                : props.run.duty
                  ? BRESME_DUTIES[props.run.duty].name
                  : t("Field guide", "Carnet de terrain")}{" "}
              · {rank()}/3
            </UI.Group>
            <UI.Heading>{t(...card().name)}</UI.Heading>
          </UI.Group>
        </UI.Header>
        <Show when={trace().phase === "inspect"}>
          <UI.Paragraph class="depths-note">{t(...card().lead)}</UI.Paragraph>
          <UI.Paragraph>{t(...card().fact)}</UI.Paragraph>
          <UI.Button class="depths-btn is-primary" data-trace="watch" onClick={() => act("watch")}>
            {t(...card().careful)}
            <UI.Hint>
              {rank() === 3
                ? t("Safe · 1 memory on return", "Sans risque · 1 souvenir au retour")
                : t("Safe · 1 memory and 1 page on return", "Sans risque · 1 souvenir et 1 page au retour")}
            </UI.Hint>
          </UI.Button>
          <Show when={trial()}>
            {(f) => (
              <UI.Paragraph class="depths-risk">
                <Icon name="warning" size={14} />{" "}
                {t(
                  "18 wounds or 100% filter load ends this delve and loses the haul. No scar. You can leave before the next blow.",
                  "À 18 blessures ou 100 % de filtre, descente et butin perdus. Pas de cicatrice. Tu peux fuir avant le coup suivant.",
                )}{" "}
                {t("Hit chance", "Précision")} {f().hit}%.
              </UI.Paragraph>
            )}
          </Show>
          <UI.Button
            class="depths-btn"
            classList={{ "is-risk": !!trial() }}
            data-trace="commit"
            disabled={!!trace().payment && !props.run.tonics}
            onClick={() => act("commit")}
          >
            {t(...card().risk)}
            <UI.Hint>
              {trial()
                ? t("Fight", "Combat")
                : trace().payment
                  ? t("1 tonic", "1 tonique")
                  : t("Favour", "Service")}
              {" · "}
              {reward()}{" "}
              {rank() === 3
                ? t("memories on return", "souvenirs au retour")
                : t("memories and 2 pages on return", "souvenirs et 2 pages au retour")}
            </UI.Hint>
          </UI.Button>
          <Show when={trace().payment}>
            {(id) => (
              <UI.Paragraph>
                {t(...DEPTHS_RELICS[id()].name)} ·{" "}
                {t("waives the cost if owned", "dispense du coût si possédé")}.{" "}
                {t("Tonics left", "Toniques restants")} · {props.run.tonics}
              </UI.Paragraph>
            )}
          </Show>
          <UI.Button class="depths-withdraw" data-trace="close" onClick={() => act("close")}>
            {t("Back to the route", "Retour au tracé")}
          </UI.Button>
        </Show>
        <Show when={trace().phase === "contest"}>
          <FieldTrial {...props} />
        </Show>
        <Show when={trace().phase === "report"}>
          <UI.Paragraph class="depths-note">
            {trace().pages > 1 ? t(...card().outcome) : t(...card().fact)}
          </UI.Paragraph>
          <UI.Paragraph aria-live="polite">
            {trace().pages === 1
              ? t("+1 memory in the pack", "+1 souvenir dans la besace")
              : "+" + reward() + " " + t("memories in the pack", "souvenirs dans la besace")}
            {" · "}
            {t("Bank for rank", "Rapporte le butin pour le rang")} {Math.min(3, rank() + trace().pages)}/3
            <Show when={!rank() && (props.game.campaign!.horizon?.notes ?? 0) < 65535}>
              {" "}
              · {t("+1 field note", "+1 note de terrain")}
            </Show>
          </UI.Paragraph>
          <UI.Paragraph class="depths-field-effect">
            {t(...card().perRank)} {t("per rank", "par rang")}
          </UI.Paragraph>
          <Show when={props.run.duty}>
            {(stop) => (
              <UI.Paragraph>
                {t("Bank at the gate to answer ", "Rapporte tes notes à la porte pour répondre à ")}
                {BRESME_DUTIES[stop()].name}.
              </UI.Paragraph>
            )}
          </Show>
          <UI.Button class="depths-btn is-primary" data-trace="close" onClick={() => act("close")}>
            {t("Continue the descent", "Poursuivre la descente")}
          </UI.Button>
        </Show>
      </UI.Group>
    </UI.Section>
  )
}
