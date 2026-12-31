import { Index, Show } from "solid-js"
import { FIELD_EQUIPMENT, REHEARSAL, type MasteringCommand, type SimulationSnapshot } from "@aedventure/add-runtime-client"
import { personName } from "./person-name"
import * as UI from "./design/elements"
import "./design/tuning.css"

type Props = { game: SimulationSnapshot; fr: boolean }
export function TuningReceipt(props: Props) {
  return <Show when={props.game.tuning?.plan.lesson}>
    {lesson => <UI.Paragraph data-return="exchange">
      {personName(props.game.campaign!.town, lesson().teacher, props.fr)}
      {props.fr
        ? " rapporte l’Appel en écho de Bresme. Après le repos, transmets-le dans Études."
        : " brought Echo roll call from Bresme. Teach it in Study after resting."}
    </UI.Paragraph>}
  </Show>
}

export function TuningReview(props: Props & { master: (action: MasteringCommand) => void }) {
  const quote = () => props.game.tuning!
  const plan = () => quote().plan
  const stock = () => props.game.resources
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const goal = () => Math.min(6, props.game.bubble.stabilizedRing + 1)
  const guestName = (key: [number, number]) => personName(props.game.campaign!.town, key, props.fr)
  const loans = () => props.game.equipment?.gear.filter(g => g.serial != null && !g.worn && g.wear < g.capacity) ?? []
  const obstruction = () => {
    switch (plan().block) {
      case "work":
        return t(
          "Return to the Studio and finish the current work.",
          "Rentre au Studio et termine le travail en cours.",
        )
      case "party":
        return t(
          "Wait for travelling teams and active jobs to finish.",
          "Attends le retour des équipes et la fin des travaux.",
        )
      case "wait":
        return (
          t("The Crystal needs another ", "Le Cristal a encore besoin de ") + Math.ceil(quote().wait) + " s."
        )
      case "empty":
        return t(
          "Complete a trip or cut a master to earn mastery.",
          "Termine un voyage ou grave une matrice pour progresser.",
        )
      case "places":
        return (
          plan().missing +
          t(
            " still need shelter. Prepare more places below.",
            " personnes sans abri. Prépare des places ci-dessous.",
          )
        )
      case "exchange":
        return t("Check the guest’s health and loan, or cancel the exchange.", "Vérifie la santé du musicien et le prêt, ou annule l’échange.")
      case "traveller":
        return personName(props.game.campaign!.town, plan().vulnerable!, props.fr) +
          t(" needs rest or a cellar place.", " a besoin de repos ou d’une place à la cave.")
      case "road":
        return t(
          "Protect the road to Bresme before departure or shelter everyone locally.",
          "Protège la route de la Bresme avant le départ ou abrite tout le monde sur place.",
        )
      case "reserve":
        return t("Expand storage for the return journey.", "Agrandis la réserve pour le retour.")
    }
  }
  return (
    <UI.Group class="tuning-review" data-tune-preview="">
      <UI.Strong>
        {t("Resonance", "Résonance")} ×{quote().current.toFixed(2)} → ×{quote().next.toFixed(2)} · +
        {quote().earned} {t("mastery", "maîtrise")}
      </UI.Strong>
      <UI.Inline>
        {t("Ring", "Anneau")} {goal()} · {plan().costs[goal() - 1].toFixed(1)} →{" "}
        {plan().nextCosts[goal() - 1].toFixed(1)} {t("Bassline", "Basses")} / {stock().basslineCap}
      </UI.Inline>
      <UI.Hint>
        {t(
          "Without relays or power bonuses. Switching focus can reduce reach.",
          "Sans relais ni bonus d’énergie. Changer de réglage peut réduire la portée.",
        )}
      </UI.Hint>
      <UI.Strong>
        {t("Underground", "Sous terre")} {plan().sheltered}/{plan().beds} · {t("Bresme", "Bresme")}{" "}
        {plan().away}/{plan().places}
      </UI.Strong>
      <UI.Hint>
        {plan().people} {t("residents · Hero stays below", "habitants · héros à l’abri")} · ≈{" "}
        {Math.ceil(plan().duration)} s
      </UI.Hint>
      <Show when={obstruction()}>
        {(reason) => (
          <UI.Strong class="warn" role="status">
            {reason()}
          </UI.Strong>
        )}
      </Show>
      <UI.Disclosure data-tune-options="">
        <UI.Summary>{t("Prepare shelter & passage", "Préparer les abris et le trajet")}</UI.Summary>
        <UI.Group>
          <UI.Hint>
            {t(
              "Rock shields the cellar from the Filter. Drummers stay on duty underground. Returnees carry methods and rumours to Bresme.",
              "La roche protège la cave du Filtre. Les tambours restent de garde sous terre. Les voyageurs emportent méthodes et rumeurs à Bresme.",
            )}
          </UI.Hint>
          <UI.Button
            data-tune="shelter"
            disabled={!quote().open || !plan().canBuild || stock().stone < plan().shelterCost}
            onClick={() => props.master("shelter")}
          >
            {t("Dig", "Creuser")} +{plan().bedGain} {t("beds", "lits")} · {plan().shelterCost}{" "}
            {t("stone", "pierre")} ({Math.floor(stock().stone)})
          </UI.Button>
          <UI.Button
            data-tune="provisions"
            disabled={!quote().open || !plan().canProvision || stock().chorus < plan().provisionsCost}
            onClick={() => props.master("provisions")}
          >
            {t("Reserve one visit", "Réserver un séjour")} · {plan().provisionsCost} {t("Chorus", "Chœur")} (
            {Math.floor(stock().chorus)})
          </UI.Button>
          <UI.Button
            data-tune="priority"
            disabled={!quote().open}
            onClick={() => props.master(plan().sendFirst ? "keepLocal" : "sendFirst")}
          >
            {plan().sendFirst
              ? t("Bresme first · change", "Bresme d’abord · changer")
              : t("Cellar first · change", "Cave d’abord · changer")}
          </UI.Button>
          <UI.Hint>
            {t(
              "Preparations are paid immediately and kept if you cancel. Visitors return once the road is protected.",
              "Les préparatifs sont payés immédiatement et conservés si tu annules. Retour dès que la route est protégée.",
            )}
          </UI.Hint>
        </UI.Group>
      </UI.Disclosure>
      <UI.Disclosure data-tune-manifest="">
        <UI.Summary>{t("Choose each destination", "Choisir chaque destination")}</UI.Summary>
        <UI.Group>
          <UI.Hint>{t(
            "The Hero keeps the drum sounding below. Send a player who knows Staggered turns to teach a pupil. Each guest needs admission and a safe return.",
            "Le héros fait résonner le tambour sous terre. Envoie une personne qui connaît la Relève décalée pour former un élève. Il faut une place et un retour sûr par visiteur.",
          )}</UI.Hint>
          <Show when={plan().strain}>
            <UI.Hint>{t("Exposure on return", "Exposition au retour")} · +{plan().strain}%</UI.Hint>
          </Show>
          <Index each={plan().manifest}>
            {(row) => (
              <UI.Label>
                {personName(props.game.campaign!.town, row()[0], props.fr)}
                <UI.Select
                  data-tune-person={row()[0][0]}
                  disabled={!quote().open}
                  value={row()[2] === null ? "auto" : row()[2] ? "away" : "local"}
                  onChange={(e) => {
                    const value = e.currentTarget.value
                    props.master({place: [row()[0],value === "auto" ? null : value === "away"]})
                  }}
                >
                  <UI.Option value="auto">
                    Auto{row()[2] === null ? " · " + (row()[1] ? "Bresme" : t("Cellar", "Cave")) : ""}
                  </UI.Option>
                  <UI.Option value="away">Bresme</UI.Option>
                  <UI.Option value="local">{t("Cellar","Cave")}</UI.Option>
                </UI.Select>
              </UI.Label>
            )}
          </Index>
          <Show when={plan().teachers.length || plan().exchange}>
            <UI.Hint>{REHEARSAL.invitation[+props.fr]}</UI.Hint>
            <UI.Label>
              {t("Exchange teacher", "Cours croisé")}
              <UI.Select
                data-tune-exchange=""
                value={plan().exchange?.[0].join("/") ?? ""}
                onChange={e => {
                  const key = plan().teachers.find(k => k.join("/") === e.currentTarget.value)
                  props.master({ exchange: key ? [key, null] : null })
                }}
              >
                <UI.Option value="">{t("No exchange", "Sans échange")}</UI.Option>
                <Index each={plan().teachers}>{key =>
                  <UI.Option value={key().join("/")}>{guestName(key())}</UI.Option>
                }</Index>
              </UI.Select>
            </UI.Label>
            <Show when={plan().exchange}>{request =>
              <>
                <UI.Label>
                  {t("Lend a rhythm prop", "Prêter un objet pour marquer le rythme")}
                  <UI.Select
                    data-tune-loan=""
                    value={request()[1] ?? ""}
                    onChange={e => props.master({ exchange: [request()[0], e.currentTarget.value === "" ? null : Number(e.currentTarget.value)] })}
                  >
                    <UI.Option value="">{t("Clap by hand · extra strain", "À mains nues · effort accru")}</UI.Option>
                    <Index each={loans()}>{gear =>
                      <UI.Option value={gear().serial!}>
                        {FIELD_EQUIPMENT[gear().slot][+props.fr]} #{gear().serial! + 1} · {gear().capacity - gear().wear}/{gear().capacity}
                      </UI.Option>
                    }</Index>
                  </UI.Select>
                </UI.Label>
                <UI.Hint>{t("A stowed item takes 1 wear in place of extra strain. It may break.", "Un objet rangé prend 1 point d’usure à la place de l’effort accru. Il peut casser.")}</UI.Hint>
                <UI.Button onClick={() => props.master({exchange:null})}>{t("Cancel exchange", "Annuler l’échange")}</UI.Button>
              </>
            }</Show>
          </Show>
        </UI.Group>
      </UI.Disclosure>
      <Show when={plan().exchange}>{request =>
        <UI.Note data-tune-cost="">
          {guestName(request()[0])} · {t("Return exposure", "Exposition au retour")} +{plan().strain + plan().extraStrain}% · {plan().recoverySeconds} s {t("recovery", "de repos")}
          {request()[1] != null ? " · #" + (request()[1]! + 1) + t(" +1 wear", " +1 usure") : ""}
        </UI.Note>
      }</Show>
      <UI.Disclosure>
        <UI.Summary>{t("Phase & terrain", "Phase et terrain")}</UI.Summary>
        <Show when={plan().affinity}>{a=><UI.Note data-tune-affinity="">
          {a()[0]==="item.tours_fork"?t("Library tuning fork","Diapason de la bibliothèque"):
            a()[0]==="item.needle_gauge"?t("Stylus gauge","Jauge de pointe"):
            a()[0]==="item.brass_spring"?t("Brass spring","Ressort de laiton"):t("Recovered needle","Aiguille retrouvée")} ·
          +{a()[1]}% {t("restart speed for this phase","de vitesse de reprise pour cette phase")}
        </UI.Note>}</Show>
        <UI.Group>
          <Index each={["natural", "reach", "reprise"] as const}>
            {(mode, i) => (
              <UI.Button
                data-mode-choice={mode()}
                aria-pressed={plan().selected === mode()}
                disabled={
                  !quote().open ||
                  plan().selected === mode() ||
                  (i === 1 && !plan().reach) ||
                  (i === 2 && !plan().reprise)
                }
                onClick={() => props.master({ focus: mode() })}
              >
                {
                  [
                    t("Natural resonance", "Résonance naturelle"),
                    t(
                      `Reach · +${Math.round(plan().reachBonus * 100)}% field budget`,
                      `Projection · +${Math.round(plan().reachBonus * 100)} % de portée énergétique`,
                    ),
                    t("Reprise · double restart rate", "Reprise · redémarrage deux fois plus rapide"),
                  ][i]
                }
              </UI.Button>
            )}
          </Index>
          <UI.Hint>
            {t(
              "Reach needs a master or refinement. Reprise needs a method or a recording.",
              "La projection exige une matrice ou un affinage. La reprise exige une méthode ou un enregistrement.",
            )}
          </UI.Hint>
          <Index each={plan().nextCosts}>
            {(value, i) => (
              <UI.Inline>
                {t("Ring", "Anneau")} {i + 1} · {plan().costs[i].toFixed(1)} → {value().toFixed(1)}
              </UI.Inline>
            )}
          </Index>
        </UI.Group>
      </UI.Disclosure>
      <UI.Note>
        {t(
          "The field falls to zero. All three band reserves empty. Watch replaces your orders. People, buildings and territories remain.",
          "La Bulle tombe à zéro. Les trois réserves sonores se vident. La Veille remplace les ordres. Habitants, bâtiments et territoires restent.",
        )}
      </UI.Note>
      <Show when={quote().shellsAfter}>
        <UI.Hint>
          {quote().shellsAfter}{" "}
          {t("stations to reconnect at level zero.", "postes à réaccorder au niveau zéro.")}
        </UI.Hint>
      </Show>
      <Show when={plan().returns}>
        <UI.Hint>
          {t("Bresme standing", "Entente avec Bresme")} {plan().standing} ·{" "}
          {t("Food per invitation", "Vivres par invitation")} {plan().food}
          <Show when={props.game.campaign!.town.notebook.visit}>
            {(v) => (
              <UI.Inline>
                {personName(props.game.campaign!.town, v().teacher, props.fr)} → {personName(props.game.campaign!.town, v().pupil, props.fr)} ·
                {t(" See the rehearsal notebook in Study.", " Voir le carnet de répétition dans Études.")}
              </UI.Inline>
            )}
          </Show>
        </UI.Hint>
      </Show>
    </UI.Group>
  )
}

export function TuningProgress(props: Props) {
  const q = () => props.game.tuning!.plan
  const t = (en: string, fr: string) => (props.fr ? fr : en)
  const title = () =>
    ({
      evacuating: t("The last party walks to Bresme", "Le dernier groupe rejoint Bresme"),
      silence: t("The Bubble falls silent", "La Bulle se tait"),
      restart: t("The Hero restarts the Crystal", "Le héros relance le Cristal"),
      returning: t(
        "The road is safe. People are coming home.",
        "La route est protégée. Les habitants rentrent.",
      ),
    })[q().phase!]
  return (
    <UI.Sheet class="here narrative" data-retuning={q().phase}>
      <UI.Group class="tuning-progress">
        <UI.Strong>
          {title()} · {Math.ceil(q().left)} s
        </UI.Strong>
        <UI.Hint>
          {t("Cellar", "Cave")} {q().sheltered} · Bresme {q().away} · {t("Watch", "Veille")}
        </UI.Hint>
        <Show when={q().away > 0 && q().phase === "silence" && q().returns === 0
          ? props.game.campaign!.town.notebook.visit
          : null}>
          {(v) => (
            <UI.Hint>
              {personName(props.game.campaign!.town, v().teacher, props.fr)} →{" "}
              {personName(props.game.campaign!.town, v().pupil, props.fr)} · {t("Soft return", "Reprise douce")}
            </UI.Hint>
          )}
        </Show>
        <Show when={q().exchange}>{request =>
          <UI.Hint data-exchange-travel="">
            {personName(props.game.campaign!.town, request()[0], props.fr)}
            {request()[1] != null ? " · #" + (request()[1]! + 1) : ""}
            {" · "}{q().phase === "evacuating" ? t("On the road", "En chemin") : q().phase === "returning" ?
              t("Bringing the lesson home", "Retour avec la leçon") : t("Trading rhythms in Bresme", "Échange de rythmes à Bresme")}
          </UI.Hint>
        }</Show>
        <Show when={q().phase === "restart"}>
          <UI.Progress
            value={props.game.resources.bassline}
            max={q().target}
            aria-label={t("Reserve", "Réserve")}
          />
        </Show>
      </UI.Group>
    </UI.Sheet>
  )
}
