import { createEffect, createMemo, createSignal, Index, on, onCleanup, onMount, Show } from "solid-js"
import {
  GOVERNOR_POLICY,
  REGION_EVENTS,
  REGION_PLACES,
  TOWN_CREEDS,
  TOWN_FAMILIES,
  TOWN_POLITICS,
  type GovernorCandidate,
  type GovernorAction,
  type RegionCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Portrait } from "./town-art"

const initiativeOutput = GOVERNOR_POLICY.independentYield - GOVERNOR_POLICY.supervisedYield
const signedOutput = initiativeOutput >= 0 ? `+${initiativeOutput}` : `${initiativeOutput}`
const initiativeTurns = GOVERNOR_POLICY.freeTurns + GOVERNOR_POLICY.danceTurns
const voteTurns = GOVERNOR_POLICY.voteTurns
const votingTime = voteTurns === 1 ? "one voting turn" : `${voteTurns} voting turns`
const scrutin = voteTurns === 1 ? "un tour de scrutin" : `${voteTurns} tours de scrutin`

const name = (person: GovernorCandidate) => {
  const { household, generation } = person.signer
  const family = TOWN_FAMILIES[household]
  return family.names[Math.max(0, generation - 1) % family.names.length] + " " + family.family
}

/** The dangerous choice has its own confirmation, bound to this exact
 * letter and scoped to one vote. No grant follows a change of mandate. */
export function GovernorPanel(p: {
  game: SimulationSnapshot
  fr: boolean
  site: number
  send: (cmd: RegionCommand) => void
  select: (id: number) => void
}) {
  const c = () => p.game.campaign!
  const region = () => c().region
  const governor = () => region().governor
  const office = () => (governor()?.site === p.site ? governor() : undefined)
  const relay = () => region().sites[p.site]
  const available = () => relay().connected && region().policy !== "march"
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const local = (copy: readonly [string, string]) => t(...copy)
  const [confirm, ask] = createSignal<"online" | "away">()
  const send = (action: GovernorAction) => {
    const current = office()
    ask(undefined)
    if (current) p.send({ governor: { order: { site: p.site, serial: current.serial, action } } })
  }
  let panel!: HTMLDetailsElement
  const cancel = () => {
    const source = confirm() === "away" ? "away" : "vote"
    ask(undefined)
    queueMicrotask(() =>
      panel?.querySelector<HTMLButtonElement>('[data-governor-action="' + source + '"]')?.focus(),
    )
  }
  const propose = (mode: "online" | "away") => {
    ask(mode)
    queueMicrotask(() => panel?.querySelector<HTMLButtonElement>('[data-governor-action="cancel"]')?.focus())
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !confirm() || document.querySelector("dialog[open]")) return
    event.stopPropagation()
    event.preventDefault()
    cancel()
  }
  onMount(() => window.addEventListener("keydown", escape, true))
  onCleanup(() => window.removeEventListener("keydown", escape, true))
  createEffect(
    on(
      () => p.site,
      () => {
        if (panel) panel.open = false
      },
    ),
  )
  createEffect(
    on(
      createMemo(() => [p.site, office()?.serial, c().orders, available()].join(".")),
      () => ask(undefined),
    ),
  )
  const status = () => {
    const g = office()
    if (!g) return t("Appoint a governor", "Choisir un gouverneur")
    return {
      supervised: t("Under supervision", "Sous contrôle"),
      free: t("Local initiative", "Initiative locale"),
      dance: t("A ball for the governor", "Le bal du gouverneur"),
      petition: t("Independence petition", "Demande d’indépendance"),
      vote: t("Binding vote", "Scrutin décisif"),
    }[g.stage]
  }
  const credentials = (person: GovernorCandidate) =>
    local(TOWN_CREEDS[person.signer.creed]) + " · " + local(TOWN_POLITICS[person.signer.politics])
  return (
    <Show when={relay().holder === "relay" && region().founded}>
      <Show
        when={governor() && !office()}
        fallback={
          <UI.Disclosure
            class="rg-notes rg-letter"
            data-governor={office()?.stage ?? "vacant"}
            ref={panel}
            onToggle={(e) => {
              if (!e.currentTarget.open) ask(undefined)
            }}
          >
            <UI.Summary>
              {status()}
              <Show when={office()}>{(g) => " · " + name(g())}</Show>
            </UI.Summary>
            <Show when={!available()}>
              <UI.Paragraph class="rg-warning">
                {t(
                  "Keep a protected route and stand down from March to govern.",
                  "Protège la route et arrête la Marche pour gouverner.",
                )}
              </UI.Paragraph>
            </Show>
            <Show
              when={office()}
              fallback={
                <>
                  <UI.Paragraph>
                    {t(
                      "One Studio resident can govern by post and keep their job. More skill raises output. An ambitious governor may seek a charter.",
                      "Un habitant du Studio peut gouverner par courrier tout en gardant son poste. Le talent accroît la production. L’ambition peut mener à une demande d’autonomie.",
                    )}
                  </UI.Paragraph>
                  <Show when={!c().automation}>
                    <UI.Hint>
                      {t("Build a flywheel to delegate.", "Construis un volant d’inertie pour déléguer.")}
                    </UI.Hint>
                  </Show>
                  <Index each={region().candidates}>
                    {(person) => (
                      <UI.Button
                        class="rg-act secondary"
                        disabled={!available()}
                        data-governor-candidate={person().signer.household}
                        onClick={() =>
                          p.send({
                            governor: {
                              appoint: {
                                site: p.site,
                                household: person().signer.household,
                                generation: person().signer.generation,
                              },
                            },
                          })
                        }
                      >
                        <UI.Inline>
                          {name(person())}
                          <UI.Hint>{credentials(person())}</UI.Hint>
                          <UI.Hint>
                            {t("Skill ", "Talent ")}
                            {person().skill} · {t("Ambition ", "Ambition ")}
                            {person().ambition}
                          </UI.Hint>
                        </UI.Inline>
                        <UI.Inline>{t("Appoint", "Nommer")}</UI.Inline>
                      </UI.Button>
                    )}
                  </Index>
                </>
              }
            >
              {(g) => (
                <>
                  <UI.Group class="rg-witness">
                    <Portrait i={g().signer.household} generation={g().signer.generation} />
                    <UI.Inline>
                      {name(g())}
                      <UI.Hint>{credentials(g())}</UI.Hint>
                      <UI.Hint>
                        {t("Loyalty ", "Loyauté ")}
                        {g().loyalty} · Ambition {g().ambition}
                      </UI.Hint>
                    </UI.Inline>
                  </UI.Group>
                  <UI.Paragraph>
                    {t(
                      "Trust and shared beliefs help loyalty. Watch suspends the governor while away.",
                      "Confiance et convictions communes renforcent la loyauté. La Veille suspend le mandat en ton absence.",
                    )}
                  </UI.Paragraph>
                  <Show when={g().stage === "supervised"}>
                    <UI.Paragraph>
                      {t("Protected turns", "Tours sous protection")} · {Math.min(g().turns, GOVERNOR_POLICY.supervisedTurns)}/
                      {GOVERNOR_POLICY.supervisedTurns}
                    </UI.Paragraph>
                    <UI.Hint class="rg-hint">
                      {t(
                        `Relay output ${signedOutput} per turn. Loyalty falls by ${GOVERNOR_POLICY.loyaltyLoss} per turn for ${initiativeTurns} turns. The governor may ask for independence. You retain the final say.`,
                        `Production du relais ${signedOutput} par tour. La loyauté baisse de ${GOVERNOR_POLICY.loyaltyLoss} par tour pendant ${initiativeTurns} tours. Le gouverneur peut réclamer son indépendance. Tu gardes le dernier mot.`,
                      )}
                    </UI.Hint>
                    <UI.Button
                      class="rg-act"
                      data-governor-action="empower"
                      disabled={!available() || g().turns < GOVERNOR_POLICY.supervisedTurns}
                      onClick={() => send("empower")}
                    >
                      {t("Grant local initiative", "Déléguer les décisions locales")}
                    </UI.Button>
                  </Show>
                  <Show when={g().stage === "free" || g().stage === "dance"}>
                    <UI.Paragraph class="rg-voice">
                      {g().stage === "dance"
                        ? local(REGION_EVENTS.dance)
                        : t(
                            "The governor has started signing letters without asking first.",
                            "Le gouverneur signe le courrier sans demander la permission.",
                          )}
                    </UI.Paragraph>
                  </Show>
                  <Show when={g().stage === "petition"}>
                    <UI.Paragraph class="rg-voice">{local(REGION_EVENTS.dance)}</UI.Paragraph>
                    <UI.Paragraph>
                      {t(
                        "Now they want the keys. The relay sends only its base yield. Support independence with the charter below, negotiate or let them vote.",
                        "On réclame les clés. Le relais ne livre que sa production de base. Accorde l’autonomie ci-dessous, négocie ou accepte un vote.",
                      )}
                    </UI.Paragraph>
                    <UI.Paragraph class="rg-warning">
                      {t(
                        `After ${votingTime}, ambition above loyalty means rebellion. Income stops and routes can break. Otherwise trust changes by +${GOVERNOR_POLICY.renewalTrust}.`,
                        `Après ${scrutin}, si l’ambition dépasse la loyauté, le relais se révolte. Les revenus cessent et les routes peuvent se rompre. Sinon, la confiance varie de +${GOVERNOR_POLICY.renewalTrust}.`,
                      )}
                    </UI.Paragraph>
                    <Show
                      when={confirm()}
                      fallback={
                        <>
                          <UI.Button
                            class="rg-act secondary"
                            disabled={!available()}
                            data-governor-action="vote"
                            onClick={() => propose("online")}
                          >
                            {t("Vote while I’m here", "Voter en ma présence")}
                          </UI.Button>
                          <UI.Button
                            class="rg-act secondary"
                            disabled={!available() || c().orders !== "patrol"}
                            data-governor-action="away"
                            onClick={() => propose("away")}
                          >
                            {t(
                              "Allow voting while away · Patrol",
                              "Autoriser le vote en mon absence · Patrouille",
                            )}
                          </UI.Button>
                        </>
                      }
                    >
                      {(mode) => (
                        <UI.Group class="rg-contract">
                          <UI.Paragraph>
                            {mode() === "away"
                              ? t(
                                  "A rebellion can happen while you’re away on Patrol.",
                                  "Une révolte peut éclater en ton absence sous Patrouille.",
                                )
                              : t(
                                  "This vote pauses in your absence.",
                                  "Ce scrutin est suspendu en ton absence.",
                                )}
                          </UI.Paragraph>
                          <UI.Button
                            class="rg-act danger"
                            disabled={!available()}
                            data-governor-action="confirm"
                            onClick={() => send({ ballot: { away: mode() === "away" } })}
                          >
                            {t("Accept the risk of rebellion", "Accepter le risque de révolte")}
                          </UI.Button>
                          <UI.Button class="rg-act secondary" data-governor-action="cancel" onClick={cancel}>
                            {t("Cancel", "Annuler")}
                          </UI.Button>
                        </UI.Group>
                      )}
                    </Show>
                  </Show>
                  <Show when={g().stage === "vote"}>
                    <UI.Paragraph class="rg-warning">
                      {t("Binding vote", "Scrutin décisif")} · {g().turns}/{GOVERNOR_POLICY.voteTurns} ·{" "}
                      {g().away && c().orders === "patrol"
                        ? t("also offline", "même hors ligne")
                        : t("online only", "en ligne uniquement")}
                    </UI.Paragraph>
                  </Show>
                  <UI.Button
                    class="rg-act secondary"
                    data-governor-action="hear"
                    disabled={
                      !available() ||
                      c().town.supplies < GOVERNOR_POLICY.hearingCost ||
                      g().heard === region().turn ||
                      g().loyalty >= 100
                    }
                    onClick={() => send("hear")}
                  >
                    {t(`Hear residents · +${GOVERNOR_POLICY.hearingGain} loyalty`, `Écouter · +${GOVERNOR_POLICY.hearingGain} loyauté`)}
                    <UI.Inline>{GOVERNOR_POLICY.hearingCost} {t(GOVERNOR_POLICY.hearingCost === 1 ? "pack" : "packs", "colis")}</UI.Inline>
                  </UI.Button>
                  <Show when={g().stage !== "supervised"}>
                    <UI.Button class="rg-act" data-governor-action="limit" onClick={() => send("limit")}>
                      {t("Restore supervision · halt voting", "Reprendre le contrôle · arrêter le vote")}
                    </UI.Button>
                  </Show>
                  <UI.Button
                    class="rg-act secondary"
                    data-governor-action="recall"
                    onClick={() => send("recall")}
                  >
                    {t("Recall the governor", "Rappeler le gouverneur")}
                  </UI.Button>
                </>
              )}
            </Show>
          </UI.Disclosure>
        }
      >
        <UI.Button class="rg-act secondary" onClick={() => p.select(governor()!.site)}>
          {t("Governor at ", "Gouverneur à ")}
          {REGION_PLACES[governor()!.site].name} →
        </UI.Button>
      </Show>
    </Show>
  )
}
