import { createSignal, createEffect, on, onCleanup, onMount, Index, Show } from "solid-js"
import {
  REGION_PLACES,
  REHEARSAL,
  REGION_LETTERS,
  REGION_ROOTS,
  REGION_HOLDS,
  REGION_ENDS,
  REGION_NEEDS,
  TOWN_CREEDS,
  TOWN_FAMILIES,
  TOWN_POLITICS,
  TOWN_GOODS,
  TOWN_UNITS,
  type RehearsalAuthor,
  type RegionFounding,
  type RegionBranchCommand,
  type RegionCommand,
  type RegionParcel,
  type RegionNeighbour,
  type RegionSeal,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import { Portrait } from "./town-art"
import { personName } from "./person-name"

type Props = {
  game: SimulationSnapshot
  fr: boolean
  site: number
  send: (cmd: RegionCommand) => void
  select: (site: number) => void
}

type CostKey = keyof RegionParcel
type Copy = readonly [string, string]
const goods: CostKey[] = ["supplies", "food", "scrap", "notes"]
function text(p: Props) {
  const t = (en: string, fr: string) => (p.fr ? fr : en)
  const loc = (pair: Copy) => t(...pair)
  const where = (i: number) => REGION_PLACES[i].name
  const group = (i: number) => loc(REGION_PLACES[i].faction)
  const label = (k: CostKey, n: number) => loc((n === 1 ? TOWN_UNITS : TOWN_GOODS)[k]).toLocaleLowerCase()
  const cost = (bill: RegionParcel) =>
    goods
      .filter((k) => bill[k] > 0)
      .map((k) => bill[k] + " " + label(k, bill[k]))
      .join(" · ") || "0"
  return { t, loc, where, group, cost, label }
}

/** An assigned convoy has its own receipt. A full dispatch history can
 * scroll off the journal without hiding a shortage or an offline payment. */
export function DeliveryReport(p: Props) {
  const { t, loc, where, cost } = text(p)
  const campaign = () => p.game.campaign!
  const job = () => campaign().region.delegation!
  const id = () => job().seal.site
  const active = () => !job().stop
  const pauses = () => !job().away || campaign().orders === "watch"
  return (
    <UI.Disclosure class="rg-notes rg-courier" data-courier="receipt">
      <UI.Summary>
        <UI.Inline>
          {active() ? t("Deliveries", "Livraisons") : loc(REGION_ENDS[job().stop!])} · {where(id())} ·{" "}
          {job().sent}/{job().total}
        </UI.Inline>
      </UI.Summary>
      <UI.Paragraph data-courier="spent">
        {t("Paid", "Payé")} · {cost(job().paid)}
        <UI.Break />
        {t("Sent offline", "Livrés hors ligne")} · {job().offline}
        <Show when={job().truce}> · {t("Truce signed", "Trêve signée")}</Show>
      </UI.Paragraph>
      <Show when={active()}>
        <UI.Hint class="rg-hint">
          {t("Agreed limit", "Plafond convenu")} · {cost(job().limit)} · {t("reserve", "réserve")}{" "}
          {job().seal.reserve}
        </UI.Hint>
        <UI.Paragraph classList={{ "rg-warning": !pauses() }}>
          {pauses()
            ? t("No deliveries offline.", "Aucune livraison hors ligne.")
            : t(
                "Deliveries spend these stores while away.",
                "Les livraisons puisent dans ces stocks hors ligne.",
              )}
        </UI.Paragraph>
      </Show>
      <Show when={id() !== p.site}>
        <UI.Button class="rg-act secondary" data-courier="visit" onClick={() => p.select(id())}>
          {t("Visit ", "Voir ")}
          {where(id())} →
        </UI.Button>
      </Show>
    </UI.Disclosure>
  )
}

type Ask =
  | { kind: "resettle"; seal: RegionSeal; teacher: RehearsalAuthor }
  | { kind: "sponsor"; seal: RegionSeal; neighbour: RegionNeighbour }
  | { kind: "delegate"; seal: RegionSeal; away: boolean }
export function BranchPanel(p: Props) {
  const { t, loc, where, group, cost, label } = text(p)
  const campaign = () => p.game.campaign!
  const region = () => campaign().region
  const branch = () => region().sites[p.site].branch!
  const name = (key: RehearsalAuthor) => personName(campaign().town, key, p.fr)
  const repertoire = ([id, year]: RehearsalAuthor) => {
    const record = campaign().town.retired?.find(([[slot, generation]]) => slot === id && generation === year)
    return REHEARSAL.methods.filter(m => (record?.[1].methods ?? 0) & m.bit).map(m => loc(m.title)).join(", ")
  }
  const passageCost = () => cost({ supplies: 1, notes: 0, scrap: 0, food: 0 })
  const stamp = () => branch().origin
  const witness = () => stamp().signer
  const letter = () => branch().letter!
  const root = () => REGION_ROOTS[stamp().cause]
  const line = () => [...branch().lineage, p.site].map(group).join(" → ")
  const seal = () => letter().seal
  const ready = () => letter().hold === "full" && seal().holder === "ally"
  const [reading, read] = createSignal(false)
  const [away, allow] = createSignal(false)
  const [ask, pending] = createSignal<Ask | null>(null)
  let page!: HTMLDetailsElement
  let cancel!: HTMLButtonElement
  const enableAway = () => away() && campaign().orders !== "watch"
  const propose = (q: Ask) => {
    pending(q)
    queueMicrotask(() => cancel?.focus())
  }
  const clear = () => {
    pending(null)
    allow(false)
  }
  const refuse = () => {
    const q = ask()
    const target =
      q?.kind === "resettle" ? "[data-teacher=review]" :
      q?.kind === "sponsor" ? "[data-sponsor='" + q.neighbour.site + "']" : "[data-courier=prepare]"
    clear()
    page?.querySelector<HTMLButtonElement>(target)?.focus()
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !ask() || document.querySelector("dialog[open]")) return
    event.stopPropagation()
    event.preventDefault()
    refuse()
  }
  onMount(() => window.addEventListener("keydown", escape, true))
  onCleanup(() => window.removeEventListener("keydown", escape, true))
  createEffect(
    on(
      () => p.site,
      () => {
        page.open = false
        read(false)
        clear()
      },
    ),
  )
  const issue = (cmd: RegionBranchCommand) => {
    clear()
    p.send({ branch: cmd })
  }
  const fresh = (q: Ask) => {
    if (JSON.stringify(q.seal) !== JSON.stringify(seal())) return false
    if (q.kind === "resettle") {
      const current = letter().applicant
      return !!current && current[0] === q.teacher[0] && current[1] === q.teacher[1]
    }
    if (q.kind === "delegate") return !letter().blocked && q.away === enableAway()
    return letter().sponsor.some((n) => n.site === q.neighbour.site && n.rank === q.neighbour.rank)
  }
  const commit = (q: Ask) => {
    if (!fresh(q)) return
    if (q.kind === "resettle") issue({ resettle: [q.seal, q.teacher] })
    else if (q.kind === "delegate") issue({ delegate: { seal: q.seal, away: q.away } })
    else issue({ sponsor: { seal: q.seal, neighbour: q.neighbour } })
  }
  const which = () => branch().credit + " / 3"
  const remaining = () => 3 - branch().credit
  const stock = (bill: RegionParcel) =>
    goods
      .filter((k) => bill[k] > 0)
      .map((k) => campaign().town[k] + " " + label(k, campaign().town[k]))
      .join(" · ")
  const signatory = (entry: RegionFounding) => {
    const w = entry.signer
    if (!w)
      return entry.duo
        ? entry.duo.join(t(" and ", " et ")) + " Lindquist"
        : t("The loft duo", "Le duo du grenier")
    const family = TOWN_FAMILIES[w.household]
    return family.names[Math.max(0, w.generation - 1) % family.names.length] + " " + family.family
  }
  const Founders = () => (
    <>
      <UI.Group class="rg-witness">
        <Show
          when={witness()}
          fallback={
            <>
              <Portrait i={2} musician={2} generation={campaign().town.chairLines?.[2]?.generation ?? 1} />
              <UI.Inline>
                {signatory(stamp())}
                <UI.Hint>
                  {loc(TOWN_CREEDS.lectromusic)} · {loc(root().title)}
                </UI.Hint>
              </UI.Inline>
            </>
          }
        >
          {(w) => (
            <>
              <Portrait i={w().household} generation={w().generation} />
              <UI.Inline>
                {signatory(stamp())}
                <UI.Hint>
                  {w().kin} · {loc(TOWN_CREEDS[w().creed])} · {loc(TOWN_POLITICS[w().politics])}
                </UI.Hint>
              </UI.Inline>
            </>
          )}
        </Show>
      </UI.Group>
      <UI.Strong class="rg-family">{line()}</UI.Strong>
      <UI.Hint class="rg-hint">
        {branch().records > 0 && branch().deals >= 2
          ? t("Reading room open · each connected exchange now earns 3 memory.", "Salle de lecture ouverte · chaque échange relié rapporte 3 souvenirs.")
          : t("The branch wants a reading room. Archive a recording and complete two exchanges to open it.", "La colonie souhaite une salle de lecture. Archive un enregistrement et conclus deux échanges.")}
        {" · "}{Math.min(1,branch().records)}/1 · {Math.min(2,branch().deals)}/2
      </UI.Hint>
      <Show when={branch().methods}>
        <UI.Hint class="rg-hint">
          {t("Methods kept here", "Méthodes conservées")} ·{" "}
          {REHEARSAL.methods.filter(m => branch().methods & m.bit).map(m => loc(m.title)).join(", ")}
          {" · "}{t("Trade shares techniques. The reading room can combine them.", "Le commerce diffuse les techniques. La salle de lecture peut les combiner.")}
        </UI.Hint>
      </Show>
      <Show when={branch().teacher}>
        {elder => (
          <UI.Paragraph data-teacher="settled">
            {name(elder().key)} · {elder().dissident
              ? t("Joined the dissidents", "A rejoint la dissidence")
              : t("Settled here", "Installation ici")} · {t("turn", "tour")} {elder().turn}
            <UI.Break />
            {REHEARSAL.methods.filter(m => elder().method === m.bit).map(m => loc(m.title))}
            <Show when={elder().pupil} fallback={
              <UI.Hint>{t(
                "After a turn here, a peaceful exchange with a reading room can bring a revised edition home.",
                "Après un tour ici, un échange pacifique avec une salle de lecture peut rapporter une édition révisée.",
              )}</UI.Hint>
            }>
              {pupil => <UI.Hint data-teacher="pupil">{t("Revised edition sent to ", "Édition révisée transmise à ")}{name(pupil())}</UI.Hint>}
            </Show>
          </UI.Paragraph>
        )}
      </Show>
      <Show when={letter().applicant}>
        {key => (
          <UI.Button class="rg-act secondary" data-teacher="review" disabled={!!ask()}
            onClick={() => propose({ kind: "resettle", seal: seal(), teacher: key() })}>
            <UI.Inline>{name(key())}</UI.Inline>
            <UI.Hint>{t("Review a request to move here", "Examiner une demande d’installation")}</UI.Hint>
          </UI.Button>
        )}
      </Show>
      <UI.Paragraph class="rg-voice">« {loc(stamp().ally ? root().free : root().rebel)} »</UI.Paragraph>
      <Index each={branch().arrivals}>
        {(arrival) => (
          <>
            <UI.Strong class="rg-family">
              {signatory(arrival()[1])} · {t("turn", "tour")} {arrival()[0]}
            </UI.Strong>
            <UI.Paragraph class="rg-voice">
              « {loc(REGION_ROOTS[arrival()[1].cause][arrival()[1].ally ? "free" : "rebel"])} »
            </UI.Paragraph>
          </>
        )}
      </Index>
      <Show when={branch().delivered > 0}>
        <UI.Paragraph class="rg-voice" data-courier="story">
          « {loc(branch().records ? REGION_LETTERS[p.site].record : REGION_LETTERS[p.site].arrival)} »
        </UI.Paragraph>
      </Show>
      <UI.Disclosure class="rg-notes">
        <UI.Summary>
          {loc(root().title)} · {t("turn", "tour")} {branch().formed}
        </UI.Summary>
        <UI.Paragraph>
          {t("Deliveries", "Livraisons")} {branch().delivered} · {t("Deals", "Échanges")} {branch().deals} ·{" "}
          {t("Talks", "Pourparlers")} {branch().talks}
        </UI.Paragraph>
        <UI.Paragraph>
          {t("Raids", "Raids")} {branch().raids} · {t("Rebellions", "Rébellions")} {branch().rebellions} ·{" "}
          {t("Charters", "Chartes")} {branch().daughters}
        </UI.Paragraph>
        <UI.Paragraph>
          {t("Walls", "Remparts")} {branch().labour} · {t("Recordings", "Enregistrements")} {branch().records}
        </UI.Paragraph>
      </UI.Disclosure>
    </>
  )
  const Reciprocity = () => (
    <>
      <UI.Paragraph>
        {t("Call in three favours. Choose one return.", "Utilise trois faveurs. Choisis une contrepartie.")}
      </UI.Paragraph>
      <UI.Button
        class="rg-act"
        data-courier="archive"
        disabled={!!ask()}
        onClick={() => issue({ archive: seal() })}
      >
        <UI.Inline>{t("Record a local story", "Enregistrer un récit local")}</UI.Inline>
        <UI.Hint>{t("+2 memories · +3 trust", "+2 souvenirs · +3 de confiance")}</UI.Hint>
      </UI.Button>
      <Index each={letter().reinforce}>
        {(n) => (
          <UI.Button
            class="rg-act secondary"
            data-reinforce={n().site}
            disabled={!!ask()}
            onClick={() => issue({ reinforce: { seal: seal(), neighbour: n() } })}
          >
            {t("Reinforce ", "Fortifier ")}
            {where(n().site)} · {n().rank} → {n().rank + 1}
          </UI.Button>
        )}
      </Index>
      <Index each={letter().sponsor}>
        {(n) => (
          <UI.Button
            class="rg-act secondary"
            data-sponsor={n().site}
            onClick={() => propose({ kind: "sponsor", seal: seal(), neighbour: n() })}
          >
            {t("Sponsor a charter at ", "Parrainer une charte à ")}
            {where(n().site)}
          </UI.Button>
        )}
      </Index>
      <Show when={!letter().sponsor.length}>
        <UI.Hint class="rg-hint">
          {t(
            "Build a neighbouring relay to rank 2 for a daughter charter. Only a relay with no previous charter can apply.",
            "Pour parrainer une nouvelle colonie, porte un relais voisin au rang 2. Il ne doit pas déjà avoir de charte.",
          )}
        </UI.Hint>
      </Show>
    </>
  )

  const proposal = () =>
    t("Complete the requests in ", "Traiter les demandes en ") +
    remaining() +
    t(remaining() === 1 ? " turn" : " turns", remaining() === 1 ? " tour" : " tours")
  const Aid = () => (
    <>
      <UI.Hint class="rg-hint">
        {t(
          "Settlement objective · answer 3 local requests, then choose its archive, a stronger wall or a daughter branch.",
          "Objectif local · traiter 3 demandes, puis choisir ses archives, renforcer le rempart ou fonder une colonie fille.",
        )}{" "}
        {which()}
      </UI.Hint>
      <UI.Strong class="rg-family">{loc(REGION_NEEDS[letter().need])}</UI.Strong>
      <UI.Hint class="rg-hint">
        {t(
          "This settlement chose its own request from the founding household and its delivery history.",
          "Cette colonie a choisi sa demande selon la famille fondatrice et l’historique des livraisons.",
        )}
      </UI.Hint>
      <UI.Button
        class="rg-act"
        data-courier="help"
        disabled={!!letter().hold || !!ask()}
        onClick={() => issue({ help: seal() })}
      >
        <UI.Inline>
          {t("Send now", "Envoyer")} · +1 {t("favour", "faveur")}
        </UI.Inline>
        <UI.Hint>{cost(letter().price)}</UI.Hint>
      </UI.Button>
      <UI.Hint class="rg-hint">
        {t("Available", "Disponibles")} · {stock(letter().price)} · {t("reserve", "réserve")}{" "}
        {region().reserve}
      </UI.Hint>
      <Show when={seal().holder === "rebel"}>
        <UI.Paragraph>
          {t(
            "Each delivery lowers resistance by one. At zero they join you peacefully.",
            "Chaque livraison réduit la résistance d’un rang. À zéro, ils rejoignent le Studio en paix.",
          )}
        </UI.Paragraph>
      </Show>
      <Show
        when={letter().hold}
        fallback={
          <UI.Hint class="rg-hint">
            {t(
              "Three favours buy a recording, a wall or a charter. The road must stay inside the Bubble.",
              "Trois faveurs valent un enregistrement, un rempart ou une charte. La route doit rester dans la Bulle.",
            )}
          </UI.Hint>
        }
      >
        {(id) => <UI.Paragraph class="rg-warning">{loc(REGION_HOLDS[id()])}</UI.Paragraph>}
      </Show>
      <Show when={!letter().hold}>
        <UI.Disclosure
          class="rg-notes"
          data-courier="orders"
          onToggle={(e) => {
            if (!e.currentTarget.open) clear()
          }}
        >
          <UI.Summary>{t("Delegate deliveries", "Déléguer les livraisons")}</UI.Summary>
          <UI.Paragraph>
            {proposal()} · {cost(letter().total)}
          </UI.Paragraph>
          <UI.Hint class="rg-hint">
            {t("Available", "Disponibles")} · {stock(letter().total)}
          </UI.Hint>
          <UI.Paragraph>
            {t(
              "One parcel each turn replaces ordinary Trade. An interrupted or finished route returns to Hold.",
              "Un colis par tour remplace l’Échange ordinaire. Une fois la route coupée ou le travail fini, retour en Veille.",
            )}
          </UI.Paragraph>
          <Show
            when={letter().blocked}
            fallback={
              <>
                <Show
                  when={campaign().orders !== "watch"}
                  fallback={
                    <UI.Hint class="rg-hint">
                      {t(
                        "Watch pauses deliveries while away.",
                        "La Veille suspend les livraisons hors ligne.",
                      )}
                    </UI.Hint>
                  }
                >
                  <UI.Button
                    class="rg-act secondary"
                    data-courier="away"
                    aria-pressed={enableAway()}
                    disabled={!!ask()}
                    onClick={() => allow(!away())}
                  >
                    {enableAway()
                      ? t("Send offline too", "Livrer aussi hors ligne")
                      : t("Send only while playing", "Livrer en ligne seulement")}
                  </UI.Button>
                </Show>
                <UI.Button
                  class="rg-act"
                  data-courier="prepare"
                  onClick={() => propose({ kind: "delegate", seal: seal(), away: enableAway() })}
                >
                  {t("Review the order", "Vérifier l’ordre")}
                </UI.Button>
              </>
            }
          >
            {(id) => <UI.Paragraph class="rg-warning">{loc(REGION_HOLDS[id()])}</UI.Paragraph>}
          </Show>
        </UI.Disclosure>
      </Show>
    </>
  )
  const destination = (q: Ask) => (q.kind === "sponsor" ? q.neighbour : undefined)
  const Review = () => (
    <Show when={ask()}>
      {(q) => (
        <UI.Group class="rg-contract" role="status">
          <Show
            when={fresh(q())}
            fallback={
              <UI.Paragraph>
                {t("Terms changed. Read the new letter.", "L’accord a changé. Relis la lettre.")}
              </UI.Paragraph>
            }
          >
            <Show when={q().kind === "resettle" && letter().applicant}>
              {key => (
                <UI.Paragraph class="rg-warning">
                  {name(key())} → {where(p.site)} · {passageCost()}
                  <UI.Break />
                  {seal().holder === "rebel"
                    ? t("This teacher will join the dissidents and share their methods with them.", "Le professeur rejoint la dissidence et lui transmet ses méthodes.")
                    : t("The local school will keep this teacher’s methods.", "L’école locale conservera les méthodes du professeur.")}
                  {" "}{t("The teacher will no longer teach at the Studio.", "Ce professeur ne donnera plus de cours au Studio.")}
                  <UI.Break />
                  {repertoire(key())}
                </UI.Paragraph>
              )}
            </Show>
            <Show
              when={q().kind === "delegate"}
              fallback={
                <Show when={destination(q())}>
                  {(n) => (
                    <UI.Paragraph class="rg-warning">
                      {group(p.site)} → {where(n().site)} · {group(n().site)}
                      <UI.Break />
                      {t(
                        "Give up this relay and its income for this cycle. +2 memories. The new ally starts with one favour.",
                        "Cède ce relais et ses revenus pour ce cycle. +2 souvenirs. L’allié débute avec une faveur.",
                      )}
                    </UI.Paragraph>
                  )}
                </Show>
              }
            >
              <UI.Paragraph classList={{ "rg-warning": enableAway() }}>
                {enableAway()
                  ? t(
                      "Gather and Patrol can spend this much while away.",
                      "Collecte et Patrouilles peuvent dépenser ces stocks hors ligne.",
                    )
                  : t("Nothing spent while away.", "Aucune dépense hors ligne.")}
                <UI.Break />
                {cost(letter().total)} · {t("reserve", "réserve")} {region().reserve}
              </UI.Paragraph>
            </Show>
            <UI.Button class="rg-act" data-courier="commit" onClick={() => commit(q())}>
              {q().kind === "resettle"
                ? t("Permanent move", "Départ définitif") + " · " + passageCost()
                : q().kind === "sponsor"
                ? t("Sign the charter", "Signer la charte")
                : t("Start deliveries", "Lancer les livraisons")}
            </UI.Button>
          </Show>
          <UI.Button class="rg-act secondary" ref={cancel} data-courier="cancel" onClick={refuse}>
            {t("Cancel", "Annuler")}
          </UI.Button>
        </UI.Group>
      )}
    </Show>
  )
  return (
    <UI.Disclosure
      class="rg-notes rg-letter"
      data-courier="letter"
      ref={page}
      onToggle={(e) => {
        read(e.currentTarget.open)
        if (!e.currentTarget.open) clear()
      }}
    >
      <UI.Summary>
        <UI.Inline>
          {group(p.site)} · {which()} {t("favours", "faveurs")}
        </UI.Inline>
      </UI.Summary>
      <Show when={reading() && letter()}>
        <Founders />
        <Show when={ready()} fallback={<Aid />}>
          <Reciprocity />
        </Show>
        <Review />
      </Show>
    </UI.Disclosure>
  )
}
