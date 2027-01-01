import { Index, Show, createMemo, createSignal } from "solid-js"
import {
  REHEARSAL as book,
  type RehearsalAuthor,
  type RehearsalOrder,
  type RehearsalSource,
  type RehearsalTheory,
  type Town,
  type TownCommand,
  type TuningPlan,
} from "@aedventure/add-runtime-client"
import { personName } from "./person-name"
import * as UI from "./design/elements"

const theories: RehearsalTheory[] = ["unsure", "hat", "clasp"]
export function Rehearsal(p: {
  lesson?: TuningPlan["lesson"]
  town: Town
  covered: boolean
  fr: boolean
  send: (cmd: TownCommand) => void
}) {
  const txt = (en: string, fr: string) => (p.fr ? fr : en)
  const copy = (pair: readonly [string, string]) => txt(...pair)
  const [selected, select] = createSignal(0)
  const ledger = () => p.town.notebook
  const chairs = () => ledger().elders.length
  const musicians = () => p.town.band?.members ?? []
  const recovery = () => {
    const key = p.lesson?.teacher
    if (!key) return 0
    return Math.ceil(musicians().find(m => m.id + chairs() === key[0] && m.generation === key[1])?.recovery ?? 0)
  }
  const name = (key: RehearsalAuthor) => personName(p.town, key, p.fr)
  const [partner, choose] = createSignal(1)
  const people = createMemo(() => [
    ...p.town.residents.map(({ generation, practice }, id) => ({ id, generation, practice })),
    ...musicians().map((m) => ({ id: chairs() + m.id, generation: m.generation, practice: m.rehearsal })),
  ])
  const person = createMemo(() => people().find((peer) => peer.id === selected()) ?? people()[0])
  const i = () => person().id
  const practice = () => person().practice
  const others = () => people().filter((m) => m.id !== i())
  const peer = () => others().find((m) => m.id === partner()) ?? others()[0]
  const me = (): RehearsalAuthor => [i(),person().generation]
  const them = (): RehearsalAuthor => [peer().id,peer().generation]
  const pairReady = () => practice().available && peer().practice.available
  const methods = (mask:number) => book.methods.filter((m) => m.bit & mask).map((m) => copy(m.title)).join(", ") || "—"
  const invite = () => p.town.quotes.find((q) => q.command === "invite")
  const send = (rehearse: RehearsalOrder) => p.send({ rehearse })
  const from = (src: RehearsalSource) => {
    if (src === "bresme") return txt("From Bresme", "De Bresme")
    if (src === "rehearsal") return txt("Discovered here", "Découverte sur place")
    if (src === "branch") return txt("Visiting teacher", "Professeur de passage")
    if ("guild" in src) return txt("Guild courier", "Courrier de la guilde") + " · № " + src.guild
    if ("story" in src) return txt("Learned during a visit", "Appris lors d’une visite")
    if ("letter" in src) return txt("Quarry letter", "Lettre des carrières") + " № " + (src.letter[1]+1) + " · " + txt("contact", "correspondant") + " № " + (src.letter[0]+1)
    if ("ensemble" in src) return name(src.ensemble[0]) + " · " + methods(src.ensemble[1]) + " × " + methods(src.ensemble[2])
    return "teacher" in src
      ? txt("Teacher · ", "Cours de ") + name(src.teacher)
      : txt("At the feast with ", "Au banquet avec ") + name(src.party)
  }
  const revision = (copy: Town["residents"][number]["practice"] | undefined, bit: number) =>
    Number(!!((copy?.versions?.[0] ?? 0) & bit)) + 2 * Number(!!((copy?.versions?.[1] ?? 0) & bit))
  const lessons = () =>
    people().flatMap(({ id: teacher, generation, practice: known }) => {
      const elders = (p.town.retired ?? []).filter(([[id]]) => id === teacher)
        .map(([[,year],p]) => ({ year,mask:p.methods,retired:true,record:p }))
      return [{
        year:generation, record:known, retired:false,
        mask:p.town.residents[teacher]?.escort || (teacher >= chairs() && !known.available) ? 0 : known.methods,
      }, ...elders].flatMap(({year,mask,retired,record}) =>
        book.methods
          .filter(({bit}) => (mask & bit) && (!(practice().methods & bit) || revision(record,bit)>revision(practice(),bit)))
          .map(({bit,title}) => ({teacher,year,retired,bit,title,edition:revision(record,bit)})))
    })
  const holders = (bit: number, edition: number) => [
    ...people().map(({ id, generation, practice }) => ({ key: [id, generation] as RehearsalAuthor, practice })),
    ...(p.town.retired ?? []).map(([key, practice]) => ({ key, practice })),
  ].filter(({ practice }) => (practice.methods & bit) && revision(practice, bit) >= edition)
    .map(({ key }) => name(key))
  const custom = () => ledger().custom ?? 0
  const tradition = () => custom() === 0 ? txt("Still undecided","Encore indécis")
    : custom() < 0 ? txt("Polishing a familiar part","Soigner les gestes connus")
    : txt("Trying another way","Chercher une autre voie")
  return (
    <Show when={people().length > 0 && ledger()}>
      <UI.Disclosure data-rehearsal="notebook">
        <UI.Summary>
          {txt("Rehearsal notebook", "Carnet de répétition")} · {txt("The hat fine", "L’amende du chapeau")}
        </UI.Summary>
        <UI.Paragraph>{copy(book.legend)}</UI.Paragraph>
        <Show when={p.lesson}>{lesson =>
          <UI.Group data-rehearsal="passage">
            <UI.Strong>{name(lesson().teacher)} · {copy(book.exchange.title)}</UI.Strong>
            <UI.Paragraph>{copy(book.response)}</UI.Paragraph>
            <UI.Hint>
              Bresme → Studio · Cycle {lesson().cycle} · +{lesson().strain}% {txt("on return", "au retour")}
              {lesson().gear != null ? " · #" + (lesson().gear! + 1) + txt(" back in the bag · +1 wear"," rendu au sac · +1 usure") : ""}
            </UI.Hint>
            <Show when={recovery()}>
              <UI.Hint data-exchange-rest="">
                {recovery()} s · {txt("Rest in play or under Gather or Patrol. Offline Watch pauses recovery.", "Repos en jeu, en Collecte ou en Patrouille. La Veille hors ligne suspend le repos.")}
              </UI.Hint>
            </Show>
            <UI.Hint>{txt("Teach another performer", "Transmets la méthode")} · {copy(book.exchange.effect)}</UI.Hint>
          </UI.Group>
        }</Show>
        <Show when={ledger().visit} fallback={<UI.Hint>{txt(
          "Train a neighbour. Select a drummer here and take a lesson in Staggered turns. Send the drummer to Bresme during a Tuning to meet a pupil.",
          "Forme un voisin. Sélectionne un tambour ici et prends une leçon de Relève décalée. Envoie ce musicien à Bresme pendant un Accord pour rencontrer un élève.",
        )}</UI.Hint>}>
          {(v) => (
            <UI.Group data-rehearsal="visit">
              <UI.Strong>Bresme · {v().mentor ? name(v().mentor!) + " → " : ""}{name(v().teacher)} → {name(v().pupil)}</UI.Strong>
              <UI.Paragraph>{copy(book.visit)}</UI.Paragraph>
              <UI.Hint>{copy(book.claims[v().claim])} · {name(v().source)}</UI.Hint>
              <Show when={!v().joined && !v().stayed} fallback={
                <UI.Hint>{v().joined ? txt("The pupil now performs at the Studio.", "L’élève joue désormais au Studio.") :
                  txt("The pupil teaches at Bresme. Check Crystal crew for a recommendation.", "L’élève enseigne à Bresme. Consulte les recommandations de l’équipe du Cristal.")}</UI.Hint>}>
                <UI.Button data-rehearsal="invite" class="tw-action" disabled={!invite()?.affordable} onClick={() => p.send("invite")}>
                  {txt("Invite with Soft return", "Accueillir avec la Reprise douce")} · {invite() ?
                    invite()!.cost.food + txt(" food", " vivres") + " · " + invite()!.cost.chorus + txt(" Chorus", " Chœur") :
                    txt("Needs a bed", "Il faut un lit")}
                </UI.Button>
                <UI.Button class="tw-action" disabled={!p.covered} onClick={() => send({keepTeacher:v().pupil})}>
                  {txt("Let Bresme keep the variation · +1 standing, up to 3 · unlock referrals", "Laisser la variante à Bresme · +1 entente, maximum 3 · recommandations")}
                </UI.Button>
              </Show>
            </UI.Group>
          )}
        </Show>
        <UI.Label class="tw-pick">
          {txt("Drummer", "Percussion")}
          <UI.Select value={i()} onChange={(e) => select(+e.currentTarget.value)}>
            <Index each={people()}>
              {(peer) => <UI.Option value={peer().id}>{name([peer().id, peer().generation])}</UI.Option>}
            </Index>
          </UI.Select>
        </UI.Label>
        <UI.Paragraph aria-live="polite">
          {txt("Their view", "Son avis")} · <UI.Strong>{copy(book.claims[practice().claim])}</UI.Strong>
          <UI.Break />
          {txt("Original witness", "Témoin d’origine")} · {name(practice().origin)}
          <Show when={practice().heard}>
            {(who) => <UI.Hint>{txt("Repeated by", "Rapporté par")} {name(who())} · {txt("same source","même source")}</UI.Hint>}
          </Show>
          <Show when={practice().kin}>
            {(kin) => <UI.Hint>{txt("Raised by", "Éducation")} · {kin().map(name).join(" + ")}</UI.Hint>}
          </Show>
        </UI.Paragraph>
        <UI.Paragraph>
          {txt(
            "One drum, one room. Try changing just one thing. Numbers show how long the note rang in beats.",
            "Même tambour, même pièce. Ne change qu’une chose à la fois. On compte en temps la durée du son.",
          )}
        </UI.Paragraph>
        <UI.Group class="tw-plans" aria-live="polite">
          <Index each={book.trials}>
            {(choice, j) => (
              <UI.Button
                class="tw-action"
                data-trial={j}
                disabled={!practice().available || !!practice().recordings[j]}
                onClick={() =>
                  send({
                    trial: { player: i(), generation: person().generation, red: j >= 2, brass: j % 2 === 1 },
                  })
                }
              >
                <UI.Strong>{copy(choice())}</UI.Strong>
                <UI.Inline>{practice().recordings[j] || txt("Try", "Essayer")}</UI.Inline>
              </UI.Button>
            )}
          </Index>
        </UI.Group>
        <Show when={!practice().available}>
          <UI.Hint>
            {txt(
              "Wait for their return, rest and the first ring.",
              "Attends le retour, le repos et le premier anneau.",
            )}
          </UI.Hint>
        </Show>
        <UI.Disclosure data-rehearsal="pair">
          <UI.Summary>{txt("Compare two people", "Comparer deux personnes")}</UI.Summary>
          <UI.Label class="tw-pick">
            {txt("Partner", "Partenaire")}
            <UI.Select value={peer().id} onChange={(e) => choose(+e.currentTarget.value)}>
              <Index each={others()}>{(other) => <UI.Option value={other().id}>{name([other().id,other().generation])}</UI.Option>}</Index>
            </UI.Select>
          </UI.Label>
          <UI.Paragraph>{methods(practice().methods)} × {methods(peer().practice.methods)}</UI.Paragraph>
          <UI.Hint>{txt("Practice", "Pratique")} {practice().proficiency}/6 · {txt("Lessons given","Cours donnés")} {practice().teaching}</UI.Hint>
          <UI.Button data-rehearsal="echo" class="tw-action" disabled={!pairReady() || practice().claim === "unsure" || peer().practice.recordings.some(Boolean) ||
            (practice().origin[0] === peer().id && practice().origin[1] === peer().generation) ||
            (peer().practice.heard?.[0] === i() && peer().practice.heard?.[1] === person().generation)}
            onClick={() => send({echo:[me(),them()]})}>
            {txt("Tell them the story", "Raconter l’histoire")} · {copy(book.claims[practice().claim])}
          </UI.Button>
          <UI.Paragraph>{copy(book.ensemble)}</UI.Paragraph>
          <Show when={ledger().attempts || custom()}>
            <UI.Hint data-school="custom">{txt("Studio habit", "Habitude du Studio")} · {tradition()}
              {Math.abs(custom()) >= 2 ? txt(" · +1 chance in 6 for matching work"," · +1 chance sur 6 pour ce travail") : ""}
            </UI.Hint>
          </Show>
          <UI.Button data-rehearsal="play" class="tw-action" disabled={!pairReady() || !p.town.notes} onClick={() => send({ensemble:[me(),them()]})}>
            {txt("Rehearse together · 1 note", "Répéter ensemble · 1 note")}
          </UI.Button>
          <Show when={ledger().session}>
            {(item) => <UI.Paragraph aria-live="polite">
              {item().pair.map(name).join(" × ")} · {txt("Chance","Chances")} {item().reliable}/6 · {txt("Good takes", "Prises réussies")} {item().successes}
              <UI.Break />{item().approach === 2 ? txt("Different instincts suggested a variation.","Leurs gestes différents suggèrent une variante.")
                : item().approach === 1 ? txt("Their other trades gave them an idea.","Leurs autres métiers leur donnent une idée.")
                : item().approach === -2 ? txt("The same gesture comes naturally to both.","Le même geste leur vient naturellement.")
                : item().approach === -1 ? txt("They worked on a familiar part.","Ils ont repris un geste connu.")
                : txt("They need a method in common.","Il leur faut une méthode commune.")}
              <UI.Break />{txt("Total attempts","Essais au total")} {ledger().attempts}
              <Show when={item().variant}> · {methods(item().variant)}</Show>
            </UI.Paragraph>}
          </Show>
          <Show when={i() < chairs() && peer().id < chairs()}>
            <UI.Paragraph>{copy(book.family)}</UI.Paragraph>
            <UI.Button data-rehearsal="foster" class="tw-action" disabled={!pairReady() || p.town.food < 4 || ledger().family?.promoted.includes(false)}
              onClick={() => send({foster:[me(),them()]})}>
              {txt("Raise siblings · 4 food", "Élever deux enfants · 4 vivres")}
            </UI.Button>
          </Show>
          <Show when={ledger().family}>
            {(f) => <UI.Paragraph data-school="apprentices">
              {f().carers.map(([id,g]) => name([id,g+1])).join(" + ")} · {f().growth}/{book.inheritance.adultAfter} ·
              {f().growth * 2 < book.inheritance.adultAfter ? txt(" Childhood", " Enfance") : f().growth < book.inheritance.adultAfter ? txt(" Apprenticeship"," Apprentissage") : txt(" Ready for succession", " Relève possible")}
              <Index each={f().study}>{(row, j) => <Show when={row()[0]}>
                <UI.Hint>{name(f().carers[j])} → {name([f().carers[j][0], f().carers[j][1]+1])}
                  {" · "}{methods(row()[0])} · {txt("edition", "version")} {row()[1]+1}
                </UI.Hint>
              </Show>}</Index>
            </UI.Paragraph>}
          </Show>
        </UI.Disclosure>
        <UI.Label class="tw-pick">
          {txt("My theory", "Mon hypothèse")}
          <UI.Select
            value={ledger().note}
            onChange={(e) => send({ note: e.currentTarget.value as RehearsalTheory })}
          >
            <Index each={theories}>
              {(option) => <UI.Option value={option()}>{copy(book.claims[option()])}</UI.Option>}
            </Index>
          </UI.Select>
        </UI.Label>
        <Show when={i() >= chairs()}>
          <UI.Hint>
            {txt(
              "Each musical method adds one point to this musician’s bonus. Revised parts together add up to two more.",
              "Chaque méthode musicale ajoute un point au bonus de ce musicien. Les variantes ajoutent ensemble jusqu’à deux points.",
            )}
          </UI.Hint>
        </Show>
        <Show when={p.town.editions?.length}>
          <UI.Disclosure data-school="archive">
            <UI.Summary>{txt("How the methods changed","Évolution des méthodes")} · {p.town.editions?.length}</UI.Summary>
            <UI.Hint>{txt("The authors are listed first, then everyone here who knows this edition or a later one.","Après les auteurs, voici qui connaît encore cette version ou une plus récente.")}</UI.Hint>
            <Index each={p.town.editions}>{row =>
              <UI.Paragraph>
                <UI.Strong>{methods(row()[0])} · {txt("edition","version")} {row()[1]+1}</UI.Strong>
                <UI.Break />
                {row()[6] === 258
                  ? txt("Visiting teacher · shift ","Cours sur place · quart ") + row()[8] + " → " + name([row()[2],row()[3]])
                  : name([row()[2],row()[3]]) + " × " + name([row()[4],row()[5]]) +
                  (row()[6] > 1 ? txt(" · returning lesson"," · transmission de retour")
                    : row()[6] ? txt(" · variation"," · variation") : txt(" · refinement"," · perfectionnement"))}
                <UI.Hint data-school="holders">
                  {holders(row()[0],row()[1]).join(", ") ||
                    txt("No local copy. Two specialists with the same earlier edition can rehearse it back.",
                        "Version perdue ici. Deux spécialistes ayant la même version antérieure peuvent la retrouver en répétant.")}
                </UI.Hint>
              </UI.Paragraph>}
            </Index>
          </UI.Disclosure>
        </Show>
        <UI.MinorHeading>{txt("What they can pass on", "À transmettre")}</UI.MinorHeading>
        <Show when={!practice().methods}>
          <UI.Paragraph>
            {txt("Train this neighbour or try a comparison.", "Forme cette personne ou compare deux essais.")}
          </UI.Paragraph>
        </Show>
        <UI.Group aria-live="polite">
          <Index each={book.methods}>
            {(method, j) => (
              <Show when={practice().sources[j]}>
                {(source) => (
                  <UI.Paragraph>
                    <UI.Strong class="tw-good">{copy(method().title)}</UI.Strong> · {copy(method().effect)}
                    <UI.Break />
                    {from(source())}
                    <Show when={revision(practice(),method().bit)}>{version =>
                      <UI.Hint>{txt("Edition","Version")} {version()+1} · {txt("work bonus","bonus de travail")} +{version()}</UI.Hint>}
                    </Show>
                  </UI.Paragraph>
                )}
              </Show>
            )}
          </Index>
        </UI.Group>
        <Show when={lessons().length}>
          <UI.Disclosure>
            <UI.Summary>{txt("Take a lesson · 1 note", "Prendre un cours · 1 note")}</UI.Summary>
            <Index each={lessons()}>
              {(lesson) => (
                <UI.Button
                  class="tw-action"
                  data-lesson={lesson().bit}
                  disabled={p.town.notes < 1 || !p.covered || !practice().available}
                  onClick={() =>
                    send({
                      teach: {
                        teacher: lesson().teacher,
                        year: lesson().year,
                        pupil: i(),
                        generation: person().generation,
                        method: lesson().bit,
                      },
                    })
                  }
                >
                  <UI.Strong>{copy(lesson().title)}{lesson().edition ? txt(" · edition "," · version ")+(lesson().edition+1) : ""}</UI.Strong>
                  <UI.Inline>
                    {name([lesson().teacher, lesson().year])}
                    {lesson().retired ? txt(" · retired", " · à la retraite") : ""}
                  </UI.Inline>
                </UI.Button>
              )}
            </Index>
            <Show when={p.town.notes < 1 || !p.covered}>
              <UI.Hint>
                {txt("Requires 1 note and the first ring.", "Il faut 1 note et le premier anneau.")}
              </UI.Hint>
            </Show>
          </UI.Disclosure>
        </Show>
        <UI.Paragraph>
          {txt("Spare shifts", "Quarts libres")} · {ledger().free}/{book.culture.idleShifts}
          <UI.Break />
          {txt(
            `Fed, rested neighbours practise between jobs with ${book.culture.reservePerPerson} meals in reserve each, ${book.culture.minimumTrust} trust, power and cover. Watch pauses practice. Bring teachers together at a feast to combine methods.`,
            `Avec ${book.culture.reservePerPerson} repas en réserve par personne, ${book.culture.minimumTrust} de confiance, du courant et un abri, les voisins nourris et reposés répètent entre deux tâches. La Veille suspend les essais. Réunis les professeurs au banquet pour croiser leurs méthodes.`,
          )}
        </UI.Paragraph>
        <Show when={ledger().grotto || ledger().rumour}>
          <UI.Hint>
            Bresme ·{" "}
            {book.methods
              .filter((m) => ledger().grotto & m.bit)
              .map((m) => copy(m.title))
              .join(", ")}{" "}
            {ledger().correction
              ? txt("Correction by ", "Rectificatif de ") + name(ledger().correction!)
              : ledger().rumour
                ? txt("The hat story travelled.", "L’histoire du chapeau circule.")
                : ""}
          </UI.Hint>
        </Show>
      </UI.Disclosure>
    </Show>
  )
}
