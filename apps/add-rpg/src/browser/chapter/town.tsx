import { createSignal, Index, Show } from "solid-js"
import {
  TOWN_FAMILIES,
  TOWN_GOODS,
  TOWN_UNITS,
  TOWN_PETITIONS,
  TOWN_PLANS,
  TOWN_STATES,
  TOWN_TECH,
  type SimulationSnapshot,
  type TownBuilding,
  type TownCommand,
  type TownCost,
  type TownSite,
  type TownTech,
} from "@aedventure/add-runtime-client"
import { Engraving, YardLife, LOTS, Portrait } from "./town-art"
import painting from "./town.webp"
import "./town.css"

type Page = "yard" | "people" | "study" | "votes"
const pages: Page[] = ["yard", "people", "study", "votes"]
const provisions = ["food", "scrap", "gears", "supplies", "notes", "trust"] as const
const techs = Object.keys(TOWN_TECH) as TownTech[]
const lotName = (i: number) => "ABC"[Math.floor(i / 4)] + (1 + (i % 4))
const nameOf = (i: number, generation: number) => {
  const { names, family } = TOWN_FAMILIES[i]
  return names[(generation - 1) % names.length] + " " + family
}

export function TownPanel(props: {
  game: SimulationSnapshot
  fr: boolean
  send: (cmd: TownCommand) => void
}) {
  const t = () => props.game.chapter!.town
  const txt = (en: string, fr: string) => (props.fr ? fr : en)
  const copy = (pair: readonly [string, string]) => txt(...pair)
  const [page, go] = createSignal<Page>("yard")
  const [selected, select] = createSignal(5)
  const [moving, move] = createSignal(false)
  const [blueprint, plan] = createSignal<TownBuilding>("forge")
  const [danger, confirm] = createSignal<"remove" | "rebel" | null>(null)
  const site = () => t().sites[selected()]
  const name = (i: number) => nameOf(i, t().residents[i].generation)
  const worker = (lot: number) => t().residents.findIndex((p) => p.post === lot)
  const assigned = (i: number) => t().residents[i].post
  const label = (s: TownSite) => (s.kind ? copy(TOWN_PLANS[s.kind].title) : copy(TOWN_STATES[s.status]))
  const ready = () => t().nextVote > 0 && t().shifts >= t().nextVote
  const unit = (key: keyof typeof TOWN_GOODS, amount = 1) =>
    copy((amount === 1 ? TOWN_UNITS : TOWN_GOODS)[key])
  const price = (cost: TownCost) =>
    (Object.keys(cost) as (keyof TownCost)[])
      .filter((k) => cost[k] > 0)
      .map((k) => cost[k] + " " + unit(k, cost[k]))
      .join(" · ")
  // A new worker snapshot can change eligibility while the panel stays open.
  // Read only the live quote. Rust validates the same command on receipt.
  const offer = (cmd: TownCommand) =>
    t().quotes.find((q) => JSON.stringify(q.command) === JSON.stringify(cmd))
  const change = (p: Page) => {
    move(false)
    confirm(null)
    go(p)
  }
  const send = (cmd: TownCommand) => {
    confirm(null)
    props.send(cmd)
  }
  const choose = (i: number) => {
    if (moving() && i !== selected()) send({ move: { source: selected(), target: i } })
    move(false)
    select(i)
    confirm(null)
  }
  const toLot = (i: number) => {
    change("yard")
    select(i)
  }
  const Buy = (p: { cmd: TownCommand; title: string; description?: string; main?: boolean }) => {
    const current = () => offer(p.cmd)
    return (
      <Show when={current()}>
        {(q) => (
          <button
            class="tw-action"
            classList={{ "tw-primary": p.main }}
            disabled={!q().affordable}
            data-town-action={typeof p.cmd === "string" ? p.cmd : Object.keys(p.cmd)[0]}
            onClick={() => send(p.cmd)}
          >
            <span>
              <strong>{p.title}</strong>
              <Show when={p.description}>
                <small>{p.description}</small>
              </Show>
              <Show when={price(q().cost)}>
                <small class="tw-price">{price(q().cost)}</small>
              </Show>
            </span>
            <span aria-hidden="true">→</span>
          </button>
        )}
      </Show>
    )
  }
  const Stocks = () => (
    <div class="tw-stocks">
      <Index each={provisions}>
        {(key) => (
          <div class="tw-stock">
            <Engraving kind={key()} size={20} />
            <div>
              <small>{copy(TOWN_GOODS[key()])}</small>
              <strong>
                {t()[key()]}
                {key() === "trust" ? "%" : ""}
              </strong>
            </div>
          </div>
        )}
      </Index>
    </div>
  )
  const Clock = () => (
    <div class="tw-shift">
      <span>
        {txt("Shift", "Quart")} {t().shifts + 1}
      </span>
      <div>
        <i style={{ width: (100 * t().progress) / t().shiftSeconds + "%" }} />
      </div>
      <strong>{Math.ceil(t().shiftSeconds - t().progress)} s</strong>
    </div>
  )
  const Map = () => (
    <div class="tw-picture">
      <img
        src={painting}
        alt={txt(
          "The Studio, gardens and workshops around the Crystal at dusk.",
          "Au crépuscule, le Studio, les potagers et les ateliers autour du Cristal.",
        )}
      />
      <YardLife town={t()} />
      <svg class="tw-neighbours" viewBox="0 0 1000 500" aria-hidden="true">
        <Index each={LOTS}>
          {(point, i) => (
            <Show
              when={
                Math.abs(i - selected()) === 4 ||
                (Math.abs(i - selected()) === 1 && Math.floor(i / 4) === Math.floor(selected() / 4))
              }
            >
              <line x1={LOTS[selected()][0]} y1={LOTS[selected()][1]} x2={point()[0]} y2={point()[1]} />
            </Show>
          )}
        </Index>
      </svg>
      <Index each={t().sites}>
        {(s, i) => {
          const title = () =>
            [
              lotName(i),
              label(s()),
              s().kind ? copy(TOWN_STATES[s().status]) : "",
              worker(i) >= 0 ? name(worker(i)) : "",
            ]
              .filter(Boolean)
              .join(" · ")
          return (
            <button
              class="tw-lot"
              aria-label={title()}
              title={title()}
              aria-pressed={i === selected()}
              data-town-site={i}
              disabled={moving() && selected() !== i && s().status === "exposed"}
              classList={{
                "tw-built": !!s().kind,
                "tw-asleep": s().status === "exposed",
                "tw-working": s().status === "running",
                "tw-destination": moving() && selected() !== i,
              }}
              style={{ left: LOTS[i][0] / 10 + "%", top: LOTS[i][1] / 5 + "%" }}
              onClick={() => choose(i)}
            >
              <span>
                <Engraving
                  kind={s().kind ?? (s().status === "exposed" ? "lock" : "add")}
                  size={s().kind ? 22 : 14}
                />
                <Show when={s().kind}>
                  <i>{["", "Ⅰ", "Ⅱ", "Ⅲ"][s().level]}</i>
                </Show>
              </span>
              <Show when={s().kind}>
                <small>{label(s())}</small>
              </Show>
            </button>
          )
        }}
      </Index>
    </div>
  )
  const Construction = () => {
    const quote = () => t().plans.find((p) => p.kind === blueprint())
    const b = () => TOWN_PLANS[blueprint()]
    return (
      <div>
        <h3>{txt("Choose a building", "Choisir un bâtiment")}</h3>
        <div class="tw-plans">
          <Index each={t().plans}>
            {(p) => (
              <button
                onClick={() => plan(p().kind)}
                aria-pressed={blueprint() === p().kind}
                data-town-plan={p().kind}
              >
                <Engraving kind={p().kind} size={16} />
                {copy(TOWN_PLANS[p().kind].title)}
              </button>
            )}
          </Index>
        </div>
        <p>{copy(b().recipe)}</p>
        <small>
          {txt("Pair with ", "Associer à ")}
          {copy(TOWN_PLANS[b().partner].title)} · +1 {unit(b().makes)}
        </small>
        <Show when={quote()}>
          {(q) => (
            <button
              class="tw-action tw-primary"
              data-town-action="build"
              disabled={!q().affordable}
              onClick={() => send({ build: { lot: selected(), kind: blueprint() } })}
            >
              <span>
                <strong>
                  {txt("Build", "Construire")} · {copy(b().title)}
                </strong>
                <small class="tw-price">{price(q().cost)}</small>
              </span>
              <span>→</span>
            </button>
          )}
        </Show>
      </div>
    )
  }
  const CrewPicker = () => (
    <label class="tw-pick">
      <small>{txt("Worker · occupied jobs swap", "Affectation · échange si occupé")}</small>
      <select
        aria-label={txt("Assign a worker", "Affecter une personne")}
        value={worker(selected())}
        onChange={(e) => {
          const i = Number(e.currentTarget.value)
          send({
            assign: i === -1 ? { person: worker(selected()), lot: null } : { person: i, lot: selected() },
          })
        }}
      >
        <option value={-1}>{txt("Vacant", "Poste vacant")}</option>
        <Index each={t().residents}>
          {(p, i) => (
            <option value={i}>
              {name(i)}
              {p().affinity === site().kind ? " ★" : ""} ·{" "}
              {p().post === null ? txt("Free", "Libre") : lotName(p().post!)}
            </option>
          )}
        </Index>
      </select>
    </label>
  )
  const Inspect = (p: { kind: TownBuilding }) => {
    const b = () => TOWN_PLANS[p.kind]
    return (
      <div>
        <h3>
          {copy(b().title)} · {["", "Ⅰ", "Ⅱ", "Ⅲ"][site().level]}
        </h3>
        <div class="tw-line">
          <span>
            {copy(TOWN_STATES[site().status])}
            {site().automated ? txt(" · Auto", " · Auto") : ""}
          </span>
          <Show when={site().status === "running" || site().status === "housing"}>
            <strong>
              +{site().output} {unit(b().makes, site().output)}
              {p.kind === "loft" ? "" : txt(" / shift", " / quart")}
            </strong>
          </Show>
        </div>
        <p>{copy(b().recipe)}</p>
        <small classList={{ "tw-good": site().linked }}>
          {site().linked ? txt("Linked to ", "Relié à ") : txt("Pair with ", "Associer à ")}
          {copy(TOWN_PLANS[b().partner].title)} · +1 {unit(b().makes)}
        </small>
        <Show when={p.kind !== "loft"}>
          <CrewPicker />
        </Show>
        <Show when={site().status === "running"}>
          <Show
            when={offer({ help: selected() })}
            fallback={
              <small>
                {props.game.roster.heroAssigned
                  ? txt("Help again in ", "Aider dans ") + Math.ceil(t().cooldown) + " s"
                  : txt("The Hero is away.", "Le héros est en route.")}
              </small>
            }
          >
            <Buy
              cmd={{ help: selected() }}
              title={txt("Lend a hand", "Donner un coup de main")}
              description={txt("One extra batch now · normal inputs", "Un lot de plus · coût habituel")}
              main
            />
          </Show>
        </Show>
        <Buy cmd={{ improve: selected() }} title={txt("Upgrade", "Améliorer") + " · +1 " + unit(b().makes)} />
        <Buy
          cmd={{ automate: selected() }}
          title={txt("Fit clockwork", "Installer le mécanisme")}
          description={txt("Half output without a worker", "Demi-production sans personnel")}
        />
        <div class="tw-tools">
          <button onClick={() => move(true)}>{txt("Move", "Déplacer")}</button>
          <Show when={offer({ pause: selected() })}>
            <button onClick={() => send({ pause: selected() })}>
              {site().paused ? txt("Resume", "Relancer") : txt("Pause", "Suspendre")}
            </button>
          </Show>
          <Show when={offer({ remove: selected() })}>
            <button class="tw-warn" onClick={() => confirm("remove")}>
              {txt("Dismantle", "Démonter")}
            </button>
          </Show>
        </div>
        <Show when={danger() === "remove"}>
          <div class="tw-alert">
            <small>
              {txt(
                "Recover 2 scrap. All upgrades here will be lost.",
                "Récupère 2 ferrailles. Toutes les améliorations de cette parcelle seront perdues.",
              )}
            </small>
            <div class="tw-tools">
              <button class="tw-warn" onClick={() => send({ remove: selected() })}>
                {txt("Confirm", "Confirmer")}
              </button>
              <button onClick={() => confirm(null)}>{txt("Cancel", "Annuler")}</button>
            </div>
          </div>
        </Show>
      </div>
    )
  }
  const Yard = () => (
    <div class="tw-layout">
      <div>
        <Map />
        <Clock />
        <div class="tw-line">
          <span>
            {txt("Bubble ring", "Anneau de la Bulle")} {props.game.bubble.reachFromBase}
          </span>
          <span>
            {t().residents.length} / {t().beds} {txt("beds", "lits")}
          </span>
        </div>
        <p>
          {txt(
            "Choose a + to build. Dotted paths show neighbours. Pair a forge with the salvage yard, then add a depot for road packs.",
            "Sélectionne un + pour construire. Les pointillés indiquent les voisins. Associe une forge à la recyclerie, puis ajoute un dépôt pour les sacs de route.",
          )}
        </p>
        <Buy cmd="pack" title={txt("Pack by hand · +2 packs", "Préparer à la main · +2 sacs")} />
      </div>
      <section class="tw-detail">
        <div class="tw-line tw-gold">
          <strong>
            {txt("Lot", "Parcelle")} {lotName(selected())}
          </strong>
          <span>
            {txt("Ring", "Anneau")} {site().ring}
          </span>
        </div>
        <Show
          when={!moving()}
          fallback={
            <div>
              <h3>{txt("Relocate", "Déménager")}</h3>
              <p>
                {txt(
                  "Pick a sheltered lot on the map. Buildings swap if occupied. Workers follow them.",
                  "Choisis une parcelle protégée sur la carte. Si elle est occupée, les bâtiments permutent. Le personnel suit.",
                )}
              </p>
              <button class="tw-action" onClick={() => move(false)}>
                {txt("Cancel", "Annuler")}
              </button>
            </div>
          }
        >
          <Show when={site().status === "exposed"}>
            <p class="tw-warn">
              {txt(
                "Outside the Bubble. Build up Bassline or learn brass reflectors. Work resumes on its own.",
                "Hors de la Bulle. Accumule des Basses ou étudie les réflecteurs. Le travail reprendra tout seul.",
              )}
            </p>
          </Show>
          <Show
            when={site().kind}
            keyed
            fallback={
              <Show when={site().status === "empty"}>
                <Construction />
              </Show>
            }
          >
            {(kind) => <Inspect kind={kind} />}
          </Show>
        </Show>
      </section>
    </div>
  )
  const People = () => (
    <div>
      <div class="tw-line">
        <h3>{txt("The households", "Les familles")}</h3>
        <span>
          {t().residents.length} / {t().beds} {txt("beds", "lits")}
        </span>
      </div>
      <p>
        {txt(
          "One meal each every three shifts. Two missed meals halve output. After five shifts of work, neighbours take a break. A favourite job and each 25 skill give +1 output.",
          "Chacun mange tous les trois quarts. Deux repas manqués divisent la production par deux. Repos après cinq quarts travaillés. Le poste favori et chaque tranche de 25 en métier donnent +1.",
        )}
      </p>
      <div class="tw-cards">
        <Show
          when={offer("invite")}
          fallback={
            <small>
              {t().residents.length < 8
                ? txt(
                    "Build or upgrade a bunkhouse to add beds.",
                    "Construis ou améliore un dortoir pour ajouter des lits.",
                  )
                : txt("All eight families are here.", "Les huit familles sont réunies.")}
            </small>
          }
        >
          <Buy
            cmd="invite"
            title={
              txt("Welcome ", "Accueillir ") +
              nameOf(t().residents.length, t().lineages[t().residents.length] || 1)
            }
            main
          />
        </Show>
        <Buy
          cmd="festival"
          title={txt("Village feast", "Banquet")}
          description={txt(
            "Feed and rest everyone · +12 trust",
            "Repas et repos pour tous · +12 de confiance",
          )}
        />
      </div>
      <div class="tw-cards">
        <Index each={t().residents}>
          {(person, i) => (
            <section>
              <div class="tw-profile">
                <Portrait i={i} />
                <div>
                  <h4>{name(i)}</h4>
                  <small>
                    {txt("Generation", "Génération")} {person().generation} · ★{" "}
                    {person().affinity && copy(TOWN_PLANS[person().affinity!].title)}
                  </small>
                </div>
              </div>
              <p class="tw-quote">{copy(TOWN_FAMILIES[i].line)}</p>
              <div class="tw-line">
                <span>
                  {txt("Skill", "Métier")} {person().skill}/75
                </span>
                <span classList={{ "tw-warn": person().hunger > 0 }}>
                  {txt("Hunger", "Faim")} {person().hunger}/3
                </span>
                <span>
                  {txt("Fatigue", "Fatigue")} {person().fatigue}/5
                </span>
              </div>
              <label class="tw-pick">
                <small>{txt("Job · occupied jobs swap", "Poste · échange si occupé")}</small>
                <select
                  aria-label={name(i)}
                  value={assigned(i) ?? -1}
                  onChange={(e) => {
                    const lot = Number(e.currentTarget.value)
                    send({ assign: { person: i, lot: lot === -1 ? null : lot } })
                  }}
                >
                  <option value={-1}>{txt("Rest", "Repos")}</option>
                  <Index each={t().sites}>
                    {(s, j) => (
                      <Show when={s().kind && s().kind !== "loft"}>
                        <option value={j}>
                          {lotName(j)} · {label(s())}
                          {person().affinity === s().kind ? " ★" : ""}
                        </option>
                      </Show>
                    )}
                  </Index>
                </select>
              </label>
              <Buy cmd={{ train: i }} title={txt("Training · +15 skill", "Formation · +15 en métier")} />
              <Buy
                cmd={{ succeed: i }}
                title={
                  txt("Pass the craft to ", "Transmettre le métier à ") + nameOf(i, person().generation + 1)
                }
                description={txt(
                  "Retire at mastery · heir starts at 25 skill · +2 memories · +10 trust",
                  "Retraite · héritier à 25 en métier · +2 souvenirs · +10 de confiance",
                )}
              />
              <Show when={assigned(i) !== null}>
                <button class="tw-link" onClick={() => toLot(assigned(i)!)}>
                  {txt("Visit", "Voir")} {lotName(assigned(i)!)} →
                </button>
              </Show>
            </section>
          )}
        </Index>
      </div>
    </div>
  )
  const Study = () => (
    <div>
      <h3>{txt("The school ledger", "Le registre de l’école")}</h3>
      <p>
        {txt(
          "Staff a night school for notes. A forge supplies gears. Research and family lines survive the next tuning. Buildings, stocks and local promises start afresh.",
          "Affecte quelqu’un à l’école du soir pour les notes, et à la forge pour les rouages. Recherches et lignées survivent au prochain accord. Bâtiments, stocks et promesses locales repartent de zéro.",
        )}
      </p>
      <div class="tw-cards">
        <Index each={techs}>
          {(tech) => {
            const entry = () => TOWN_TECH[tech()]
            return (
              <section>
                <h4>{copy(entry().title)}</h4>
                <p>{copy(entry().description)}</p>
                <Show
                  when={!t().tech.includes(tech())}
                  fallback={<strong class="tw-good">{txt("✓ Learned", "✓ Acquis")}</strong>}
                >
                  <Buy cmd={{ study: tech() }} title={txt("Research", "Étudier")} />
                </Show>
              </section>
            )
          }}
        </Index>
      </div>
      <Buy cmd="record" title={txt("Archive a journey · +1 memory", "Archiver un voyage · +1 souvenir")} />
    </div>
  )
  const Council = () => {
    const petition = () => TOWN_PETITIONS[t().votes.length]
    return (
      <div>
        <h3>{txt("At the long table", "À la grande table")}</h3>
        <p>
          {txt(
            "At 80% trust, every workplace produces one extra unit. Regular meals build trust. Nobody votes on your behalf while you are away.",
            "À 80 % de confiance, chaque atelier produit une unité de plus. Les repas réguliers renforcent la confiance. Personne ne vote en ton absence.",
          )}
        </p>
        <Show
          when={petition()}
          keyed
          fallback={
            <p class="tw-good">
              {txt(
                "All three petitions are settled for this tuning.",
                "Les trois requêtes sont tranchées pour cet accord.",
              )}
            </p>
          }
        >
          {(current) => (
            <section class="tw-petition">
              <small class="tw-gold">
                {txt("Petition", "Requête")} {t().votes.length + 1} / 3
              </small>
              <h4>{copy(current.title)}</h4>
              <Show
                when={ready()}
                fallback={
                  <p>
                    {txt("The neighbours meet after shift ", "Les voisins se retrouvent après le quart ")}
                    {t().nextVote} · {t().shifts}/{t().nextVote}
                  </p>
                }
              >
                <p class="tw-quote">{copy(current.text)}</p>
                <div class="tw-cards">
                  <Index each={current.choices}>
                    {(choice, i) => {
                      const risk = () => i === 1 && t().votes.length === 2
                      return (
                        <button
                          class="tw-action"
                          classList={{ "tw-risk": risk() }}
                          onClick={() => {
                            if (risk() && danger() !== "rebel") {
                              confirm("rebel")
                              return
                            }
                            send({ vote: { question: t().votes.length, first: i === 0 } })
                          }}
                        >
                          <span>
                            <strong>
                              {risk() && danger() === "rebel"
                                ? txt("Confirm rebellion", "Confirmer la rébellion")
                                : copy(choice().title)}
                            </strong>
                            <small>{copy(choice().effect)}</small>
                          </span>
                          <span>→</span>
                        </button>
                      )
                    }}
                  </Index>
                </div>
              </Show>
            </section>
          )}
        </Show>
        <Index each={t().votes}>
          {(first, i) => {
            const result = () => TOWN_PETITIONS[i].choices[first() ? 0 : 1]
            return (
              <p>
                <strong class="tw-good">{copy(result().title)}</strong> · {copy(result().effect)}
              </p>
            )
          }}
        </Index>
      </div>
    )
  }
  return (
    <div class="tw-root">
      <Show
        when={t().residents.length > 0}
        fallback={
          <div>
            <div class="tw-picture">
              <img src={painting} alt={txt("The Studio courtyard", "La cour du Studio")} />
              <YardLife town={t()} />
            </div>
            <h3>{txt("The Common Yard", "La cour commune")}</h3>
            <p>
              {txt(
                "Recover a recording in the caves, build the loft, then settle the council vote. The first free households will move into the courtyard. They work alongside your Crystal crew.",
                "Rapporte un enregistrement des grottes, aménage le grenier puis tranche le vote du conseil. Les premières familles viendront s’installer dans la cour, aux côtés de l’équipe du Cristal.",
              )}
            </p>
          </div>
        }
      >
        <Stocks />
        <div class="tw-tabs">
          <Index each={pages}>
            {(key, i) => (
              <button aria-pressed={page() === key()} data-town-tab={key()} onClick={() => change(key())}>
                {
                  [
                    txt("Yard", "Cour"),
                    txt("Families", "Familles"),
                    txt("Research", "Études"),
                    txt("Petitions", "Requêtes"),
                  ][i]
                }
                <Show when={key() === "votes" && ready()}>
                  <i aria-label={txt("New vote", "Nouveau vote")} />
                </Show>
              </button>
            )}
          </Index>
        </div>
        <Show when={page() === "yard"}>
          <Yard />
        </Show>
        <Show when={page() === "people"}>
          <People />
        </Show>
        <Show when={page() === "study"}>
          <Study />
        </Show>
        <Show when={page() === "votes"}>
          <Council />
        </Show>
        <p class="tw-footer">
          {props.game.chapter!.orders === "watch"
            ? txt(
                "Watch protects stocks and wellbeing while away. Free production continues. Recipes, meals and petition timers pause.",
                "En garde, les stocks et la santé sont protégés hors ligne. Les productions gratuites continuent. Les recettes, repas et délais des requêtes sont suspendus.",
              )
            : txt(
                "Away orders keep shifts, meals and recipes running. Watch pauses spending. Stock limits are 240 per bin and 999 packs.",
                "Ces ordres maintiennent les quarts, repas et recettes hors ligne. La garde suspend les dépenses. Limites de 240 par réserve et 999 sacs.",
              )}
        </p>
      </Show>
    </div>
  )
}
