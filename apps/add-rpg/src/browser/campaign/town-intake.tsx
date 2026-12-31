import { createSignal, onMount, onCleanup, Index, Show } from "solid-js"
import {
  CREW_ARRIVAL,
  type SimulationSnapshot,
  type TownCrewOrder,
  type TownBooking,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

type Props = {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: TownCrewOrder) => void
}

function copy(p: Props) {
  const b = () => p.game.campaign!.town.band!
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const cost = (n: number) =>
    n.toLocaleString(p.fr ? "fr" : "en", { maximumFractionDigits: 0 }) + t(" Vibes", " Ondes")
  const watch = () => p.game.campaign!.orders === "watch"
  return { b, t, cost, watch }
}

export function TravelList(p: Props) {
  const { b, t, cost, watch } = copy(p)
  const people = () => b().passengers ?? []
  const r = () => b().intake!
  const order = () => r().booking
  const pending = () => !r().stop && r().sent < order().count
  const authorised = () => order().standing?.away && !watch()
  return (
    <>
      <Show when={people().length}>
        <UI.Disclosure class="tw-sheet" data-queue="passengers">
          <UI.Summary>
            {t("On the road", "En chemin")} · {people().length}
          </UI.Summary>
          <Index each={people()}>
            {(person) => (
              <UI.Group class="tw-line">
                <UI.Inline>{person().name}</UI.Inline>
                <UI.Hint>{Math.ceil(person().remaining)} s</UI.Hint>
              </UI.Group>
            )}
          </Index>
        </UI.Disclosure>
      </Show>
      <Show when={b().intake}>
        <UI.Disclosure class="tw-sheet" data-queue="receipt" open={pending()}>
          <UI.Summary>
            {r().stop ? CREW_ARRIVAL[r().stop!][p.fr ? 1 : 0] : t("Group from Bresme", "Groupe de Bresme")} ·{" "}
            {r().arrived}/{order().count}
          </UI.Summary>
          <UI.Hint data-queue="bill">
            {t("Paid", "Payé")} · {cost(r().paid)} · {t("including", "dont")} {cost(r().offline)}{" "}
            {t("offline", "hors ligne")}
          </UI.Hint>
          <UI.Hint>
            {t("Departed", "Départs")} {r().sent} · {t("Arrived", "Arrivées")} {r().arrived} ·{" "}
            {t("Lost on the road", "Trajets perdus")} {r().lost}
          </UI.Hint>
          <Show when={pending() && order().standing}>
            {(plan) => (
              <>
                <UI.Hint class="tw-entry">
                  {t("Next hire", "Prochaine invitation")} · {cost(b().cost)} · {t("reserve", "réserve")}{" "}
                  {cost(plan().reserve)}
                </UI.Hint>
                <UI.Hint>
                  {t("Total limit", "Plafond total")} · {cost(order().quote)}
                </UI.Hint>
                <UI.Paragraph classList={{ "tw-warn": !!authorised() }}>
                  {authorised()
                    ? t("Vibes can be spent offline.", "Dépenses d’Ondes autorisées hors ligne.")
                    : t("No new invitations offline.", "Aucune nouvelle invitation hors ligne.")}{" "}
                  {t(
                    "Those already on the road keep walking.",
                    "Les personnes en route continuent à marcher.",
                  )}
                </UI.Paragraph>
                <UI.Button
                  data-queue="stop"
                  class="tw-action"
                  onClick={() => p.send({ closeBook: order().serial })}
                >
                  {t("Stop future invitations", "Arrêter les invitations")}
                </UI.Button>
              </>
            )}
          </Show>
        </UI.Disclosure>
      </Show>
    </>
  )
}

/** Keep the first hire manual. Later the player can commit a group
 * immediately or approve a bounded, revocable order paced by shifts. */
export function GroupInvites(p: Props) {
  const { b, t, cost, watch } = copy(p)
  const terms = () => b().batch!
  const [delayed, later] = createSignal(false)
  const [away, permit] = createSignal(false)
  const [floor, save] = createSignal(25)
  const [number, choose] = createSignal(2)
  const [ask, review] = createSignal<TownBooking | null>(null)
  const scheduled = () => delayed() && terms().standing
  const consent = () => scheduled() && away() && !watch()
  const cap = () => terms().totals.length
  const quantity = () => Math.min(number(), cap())
  const fast = () => Math.min(quantity(), b().instant)
  const peak = (n: number) => terms().totals[n - 1] - (n > 1 ? terms().totals[n - 2] : 0)
  const maximum = () =>
    scheduled()
      ? terms().totals.filter((_, i) => peak(i + 1) + floor() <= p.game.resources.vibesCap).length
      : terms().maximum
  const offer = (): TownBooking => ({
    first: b().next,
    serial: terms().serial,
    count: quantity(),
    quote: terms().totals[quantity() - 1],
    instant: fast(),
    standing: scheduled() ? { reserve: floor(), away: consent() } : null,
  })
  const fresh = () => quantity() <= maximum() && JSON.stringify(offer()) === JSON.stringify(ask())
  let notice!: HTMLDivElement
  let back!: HTMLButtonElement
  let next!: HTMLButtonElement
  const confirm = () => {
    review(offer())
    queueMicrotask(() => {
      back?.focus({ preventScroll: true })
      notice?.scrollIntoView({ block: "center" })
    })
  }
  const cancel = () => {
    review(null)
    permit(false)
    next?.focus()
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !ask() || document.querySelector("dialog[open]")) return
    event.stopPropagation()
    event.preventDefault()
    cancel()
  }
  onMount(() => window.addEventListener("keydown", escape, true))
  onCleanup(() => window.removeEventListener("keydown", escape, true))
  const send = () => {
    const current = ask()
    if (!current || !fresh()) return
    review(null)
    permit(false)
    p.send({ enroll: current })
  }
  return (
    <UI.Disclosure
      class="tw-sheet"
      data-queue="options"
      onToggle={(ev) => {
        if (!ev.currentTarget.open) {
          review(null)
          permit(false)
        }
      }}
    >
      <UI.Summary>{t("Invite a group", "Inviter un groupe")}</UI.Summary>
      <Show when={!ask()}>
        <Show
          when={terms().standing}
          fallback={
            <UI.Hint>
              {t(
                "Fit the flywheel and learn Clockwork to invite one per shift.",
                "Installe le volant et étudie l’Horlogerie pour inviter à chaque quart.",
              )}
            </UI.Hint>
          }
        >
          <UI.Label class="tw-route">
            {t("Departure", "Départ")}
            <UI.Select
              data-queue="when"
              value={scheduled() ? "shift" : "now"}
              onChange={(e) => {
                later(e.currentTarget.value === "shift")
                permit(false)
              }}
            >
              <UI.Option value="now">{t("Leave together now", "Partir ensemble")}</UI.Option>
              <UI.Option value="shift">{t("One per shift", "Un par quart")}</UI.Option>
            </UI.Select>
          </UI.Label>
        </Show>
        <Show when={scheduled()}>
          <UI.Label class="tw-route">
            {t("Keep in reserve", "Garder en réserve")}
            <UI.Select
              data-queue="reserve"
              value={floor()}
              onChange={(e) => save(Number(e.currentTarget.value))}
            >
              <Index each={[0, 25, 100, 300]}>{(q) => <UI.Option value={q()}>{cost(q())}</UI.Option>}</Index>
            </UI.Select>
          </UI.Label>
          <Show
            when={!watch()}
            fallback={
              <UI.Hint>
                {t(
                  "Watch holds future invitations offline.",
                  "La Veille suspend les invitations hors ligne.",
                )}
              </UI.Hint>
            }
          >
            <UI.Button
              class="tw-action"
              data-queue="away"
              aria-pressed={consent()}
              onClick={() => permit(!away())}
            >
              {consent()
                ? t("Also invite offline", "Inviter aussi hors ligne")
                : t("Only invite while playing", "Inviter en ligne seulement")}
            </UI.Button>
          </Show>
        </Show>
        <UI.Group class="tw-positions">
          <UI.Button data-queue="one" aria-pressed={quantity() === 1} onClick={() => choose(1)}>
            ×1
          </UI.Button>
          <UI.Button
            data-queue="ten"
            disabled={cap() < 10}
            aria-pressed={quantity() === 10}
            onClick={() => choose(10)}
          >
            ×10
          </UI.Button>
          <UI.Button data-queue="max" disabled={maximum() === 0} onClick={() => choose(maximum())}>
            Max · {maximum()}
          </UI.Button>
        </UI.Group>
        <UI.Label class="tw-route">
          {t("People · total price", "Personnes · prix total")}
          <UI.Select
            data-queue="count"
            value={quantity()}
            onChange={(e) => choose(Number(e.currentTarget.value))}
          >
            <Index each={terms().totals}>
              {(total, i) => (
                <UI.Option value={i + 1}>
                  {i + 1} · {cost(total())}
                </UI.Option>
              )}
            </Index>
          </UI.Select>
        </UI.Label>
        <UI.Hint>
          {t("Beds after arrival", "Lits à l’arrivée")} · {p.game.base.occupantCount + quantity()}/
          {p.game.base.bunksCapacity}
        </UI.Hint>
        <UI.Hint>
          {scheduled()
            ? t(
                "At most one per shift. Wait for enough Vibes above the reserve.",
                "Un départ par quart au maximum. Attend assez d’Ondes au-dessus de la réserve.",
              )
            : t("Simultaneous trips", "Trajets simultanés") +
              " · " +
              (fast() ? fast() + " × " + terms().quick + " s · " : "") +
              (quantity() > fast() ? quantity() - fast() + " × " + terms().timed + " s" : "")}
        </UI.Hint>
        <Show when={quantity() > maximum()}>
          <UI.Hint class="tw-warn">
            {scheduled()
              ? t(
                  "The last price plus reserve exceeds capacity.",
                  "Le dernier prix et la réserve dépassent la capacité.",
                )
              : t(
                  "Not enough Vibes now. Choose fewer people or stagger the invitations.",
                  "Pas assez d’Ondes. Réduis le groupe ou espace les invitations.",
                )}
          </UI.Hint>
        </Show>
        <UI.Button
          class="tw-action"
          data-queue="review"
          ref={next}
          disabled={quantity() > maximum()}
          onClick={confirm}
        >
          {t("Review", "Vérifier")} · {cost(offer().quote)}
        </UI.Button>
      </Show>
      <Show when={ask()}>
        {(q) => (
          <UI.Group class="tw-alert" role="status" data-queue="approval" ref={notice}>
            <UI.Strong>
              {t("Group size", "Effectif")} · {q().count} · {cost(q().quote)}
              <Show when={q().standing}>
                {(plan) => (
                  <UI.Hint>
                    {t("Reserve", "Réserve")} · {cost(plan().reserve)}
                  </UI.Hint>
                )}
              </Show>
            </UI.Strong>
            <UI.Paragraph>
              {scheduled()
                ? consent()
                  ? t(
                      "Gather or Patrol can spend this amount offline.",
                      "Collecte et Patrouilles peuvent dépenser ces Ondes hors ligne.",
                    )
                  : t(
                      "Pay at most once per shift while playing.",
                      "Un paiement par quart au maximum en ligne.",
                    )
                : t("Pay for the whole group now.", "Paye pour tout le groupe maintenant.")}
            </UI.Paragraph>
            <UI.Paragraph class="tw-warn">
              {t(
                "If the road closes, travellers still on it and their Vibes are lost. Further offers stop.",
                "Si la route se coupe, les voyageurs en chemin et les Ondes versées sont perdus. Les invitations s’arrêtent.",
              )}
            </UI.Paragraph>
            <Show
              when={fresh()}
              fallback={
                <UI.Hint>
                  {t("The quote changed. Review it again.", "Le prix a changé. Vérifie de nouveau.")}
                </UI.Hint>
              }
            >
              <UI.Button class="tw-action tw-primary" data-queue="commit" onClick={send}>
                {scheduled() ? t("Schedule", "Programmer") : t("Pay and invite", "Payer et inviter")} ·{" "}
                {cost(q().quote)}
              </UI.Button>
            </Show>
            <UI.Button class="tw-link" data-queue="cancel" ref={back} onClick={cancel}>
              {t("Cancel", "Annuler")}
            </UI.Button>
          </UI.Group>
        )}
      </Show>
    </UI.Disclosure>
  )
}
