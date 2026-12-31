import { createMemo, createSignal, Index, onMount, onCleanup, Show } from "solid-js"
import {
  CREW_LINES,
  CREW_DUETS,
  CREW_SUCCESSORS,
  CREW_FIELD,
  CREW_EFFECTS,
  CREW_TRACKS,
  CREW_TRADES,
  CREW_POSTS,
  CREW_GATES,
  CREW_OATHS,
  TOWN_GOODS,
  TOWN_CARGO,
  TOWN_CREEDS,
  TOWN_TRAITS,
  TOWN_POLITICS,
  type SimulationSnapshot,
  type TownCrewOrder,
  type TownTrack,
  type TownPost,
  type TownPerson,
  type TownLeadership,
} from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { Portrait } from "./town-art"
import { GroupInvites, TravelList } from "./town-intake"
import { conversation, Duet, DuetNote } from "./town-duet"
import { FirstShortage } from "./town-stoppage"
import "./design/town.css"

const tracks = ["drummer", "vocalist", "synth"] as const
const posts = ["crystal", "hearth", "reserve"] as const
const music = { drummer: "bass", vocalist: "chorus", synth: "harmonics" } as const
const mandates = Object.keys(CREW_OATHS) as TownLeadership[]
const signed = (n: number) => (n > 0 ? "+" : "") + n + "%"
type Copy = [string, string]

/** The roster follows actual Crystal assignments. Keep a member's stable id
 * between worker updates, even if a different musician leaves the Studio. */
export default function CrewBook(props: {
  game: SimulationSnapshot
  fr: boolean
  expanded: boolean
  send: (cmd: TownCrewOrder) => void
}) {
  const txt = (en: string, fr: string) => (props.fr ? fr : en)
  const copy = (p: Copy) => txt(...p)
  const town = () => props.game.campaign!.town
  const b = () => town().band!
  const base = () => props.game.base
  const r = () => props.game.resources
  const title = (p: TownPerson) => p.voice.name + " " + p.voice.family
  const find = (id: number | null) => b().members.find((p) => p.id === id)
  const [picked, pick] = createSignal(b().members[0].id)
  const person = () => find(picked()) ?? b().members[0]
  const prompt = createMemo(() => conversation(b(), person().id))
  const line = () => town().chairLines?.[person().id]
  const generation = () => line()?.generation ?? 1
  const [friend, befriend] = createSignal(-1)
  const partner = () => find(person().partner)
  const free = () => person().trip === null
  const isolated = () => b().promise === "manipulator" && person().trial !== null
  const waiting = () => person().trial !== null && person().trial! > 0
  const [opened, open] = createSignal(props.expanded)
  const [ask, confirm] = createSignal<"invite" | TownLeadership | null>(null)
  let cancelButton: HTMLButtonElement | undefined
  let root: HTMLDetailsElement | undefined
  const propose = (choice: NonNullable<ReturnType<typeof ask>>) => {
    confirm(choice)
    queueMicrotask(() => cancelButton?.focus())
  }
  const cancel = () => {
    const choice = ask()
    confirm(null)
    if (choice) root?.querySelector<HTMLButtonElement>('[data-band-ask="' + choice + '"]')?.focus()
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !ask() || document.querySelector("dialog[open]")) return
    event.stopPropagation()
    event.preventDefault()
    cancel()
  }
  onMount(() => window.addEventListener("keydown", escape, true))
  onCleanup(() => window.removeEventListener("keydown", escape, true))
  const send = (order: TownCrewOrder) => {
    confirm(null)
    props.send(order)
  }
  const size = (post: TownPost) => b().members.filter((p) => p.post === post).length
  const room = (post: TownPost) =>
    post === "reserve" ? undefined : post === "hearth" ? b().hearth : b().chairs
  const station = (p: TownPerson) =>
    p.trip !== null
      ? txt("Away", "En route")
      : p.post === "crystal"
        ? copy(CREW_TRACKS[p.track])
        : copy(CREW_POSTS[p.post])
  const active = () => free() && person().post !== "reserve"
  const seconds = (n: number) => Math.ceil(n) + " s"
  const decimal = (n: number) => n.toLocaleString(props.fr ? "fr" : "en", { maximumFractionDigits: 1 })
  const vibes = () => txt("Vibes", "Ondes")
  const price = () => decimal(Math.ceil(b().cost * 10) / 10) + " " + vibes()
  const capacity = () => base().occupantCount + " / " + base().bunksCapacity
  const classes = (track: TownTrack) => tracks.indexOf(track)
  const current = () => classes(person().track)
  const pending = () => props.game.recruitment.pendingRecruits[0]
  const xp = (i: number) => Math.floor(person().xp[i]) + " / " + Math.ceil(person().needed)
  const numbered = (track: TownTrack) => copy(CREW_TRACKS[track]) + " · " + person().levels[classes(track)]
  const standing = () => (person().post === "hearth" ? vibes() : copy(TOWN_GOODS[music[person().track]]))
  const modifier = () => Math.round(person().factor * 100) + "%"
  const Refuse = () => (
    <UI.Button class="tw-link" data-band="cancel" ref={cancelButton} onClick={cancel}>
      {txt("Cancel", "Annuler")}
    </UI.Button>
  )

  const Intake = () => (
    <UI.Disclosure
      class="tw-sheet"
      data-band="intake"
      onToggle={(e) => {
        if (!e.currentTarget.open) confirm(null)
      }}
    >
      <UI.Summary>
        <UI.Inline>
          {txt("Invite from Bresme", "Inviter de Bresme")} ·{" "}
          {pending() ? seconds(pending().remainingSeconds) : capacity()}
        </UI.Inline>
      </UI.Summary>
      <UI.Group class="tw-line">
        <UI.Strong>
          {vibes()} · {decimal(Math.floor(r().vibes * 10) / 10)} / {r().vibesCap}
        </UI.Strong>
        <UI.Hint>
          {Math.floor(r().stone)} {copy(TOWN_CARGO.stone)}
        </UI.Hint>
      </UI.Group>
      <Show when={size("hearth") > 0}>
        <UI.Hint class="tw-entry">
          {txt("Drums, voice, synth at the fire", "Percussions, chant, synthé au foyer")} ·{" "}
          {b().hearthLevels.join(" / ")} · +{b().harmony}%
          <UI.Break />
          {txt(
            "Every ten levels in all three adds 10% to the crew’s Vibes.",
            "Dix niveaux dans chacune des trois classes donnent +10 % aux Ondes de l’équipe.",
          )}
        </UI.Hint>
      </Show>
      <Show when={base().missingBunks === 0 && r().vibes < 0}>
        <UI.Hint class="tw-warn">
          {txt("A feast under Families clears up to ", "Un banquet dans Familles efface jusqu’à ")}
          {b().reunion} {txt("Vibes of debt.", "Ondes de dette.")}
        </UI.Hint>
      </Show>
      <Show when={base().missingBunks > 0}>
        <UI.Paragraph class="tw-warn">
          {txt("Missing beds", "Lits manquants")} · {base().missingBunks} · −
          {decimal(base().effectiveBadVibesRate)} {vibes()}/s · {txt("output", "rendement")}{" "}
          {Math.round(100 * base().crewEfficiencyMultiplier)}%
        </UI.Paragraph>
        <UI.Hint>
          {txt(
            "Watch holds this debt while away. Other orders let the penalty grow.",
            "La Veille gèle cette dette en ton absence. Les autres ordres la laissent grandir.",
          )}
        </UI.Hint>
      </Show>
      <Show when={r().stone < b().floorCost && b().floors < 2}>
        <UI.Hint class="tw-entry">
          {txt(
            "Send a local sweep under Families for more stone.",
            "Les expéditions locales dans Familles rapportent de la pierre.",
          )}
        </UI.Hint>
      </Show>
      <Show when={!base().firePitBuilt}>
        <UI.Button
          class="tw-action"
          data-band="light"
          disabled={r().stone < b().lightCost}
          onClick={() => send("light")}
        >
          {txt("Rebuild the Fire Pit", "Rebâtir le foyer")} · {b().lightCost} {copy(TOWN_CARGO.stone)}
        </UI.Button>
      </Show>
      <Show when={b().floors < 2}>
        <UI.Button
          class="tw-action"
          disabled={r().stone < b().floorCost}
          data-band="floor"
          onClick={() => send("floor")}
        >
          <UI.Inline>
            <UI.Strong>
              {txt("Open the next floor", "Ouvrir l’étage suivant")} · {b().floorCost}{" "}
              {copy(TOWN_CARGO.stone)}
            </UI.Strong>
            <UI.Hint>
              {b().nextBunks} {txt("beds in all", "lits au total")} · +4{" "}
              {txt("Crystal seats", "places au Cristal")} · +{b().floors ? 800 : 600} {vibes()} max.
              <Show when={b().floors === 1}>
                {" "}
                · {txt("Send up to 16 on one trip", "Jusqu’à 16 personnes en mission")}
              </Show>
            </UI.Hint>
          </UI.Inline>
        </UI.Button>
      </Show>
      <TravelList game={props.game} fr={props.fr} send={send} />
      <Show when={b().gate !== "full" && !pending() && b().intake?.stop !== null}>
        <UI.Paragraph>
          {txt(
            "Keep the road under the Bubble until arrival. A broken route costs the invitation and its Vibes.",
            "Protège la route avec la Bulle jusqu’à l’arrivée. Une rupture fait perdre l’invitation et ses Ondes.",
          )}
        </UI.Paragraph>
        <UI.Button
          class="tw-action tw-primary"
          data-band-ask="invite"
          disabled={!!b().gate}
          onClick={() => (b().over ? propose("invite") : send({ invite: { over: false } }))}
        >
          <UI.Inline>
            <UI.Strong>
              {txt("Invite one survivor", "Inviter une personne")} · {seconds(b().arrival)}
            </UI.Strong>
            <UI.Hint>
              {price()} · {txt("Fast crossings left", "Trajets rapides restants")} {b().instant}
            </UI.Hint>
          </UI.Inline>
        </UI.Button>
        <Show when={b().referral}>
          {(candidate) => (
            <UI.Button
              class="tw-action"
              data-band-ask="referral"
              disabled={!!b().gate || b().over}
              onClick={() => send({ referral: candidate()[0] })}
            >
              <UI.Inline>
                <UI.Strong>{txt("Bresme recommends ", "Bresme recommande ")}{candidate()[1]}</UI.Strong>
                <UI.Hint>
                  {price()} · {b().over
                    ? txt("Free a bed first.", "Libère un lit d’abord.")
                    : txt("Invite ahead of the queue once.", "Inviter en priorité une seule fois.")}
                </UI.Hint>
              </UI.Inline>
            </UI.Button>
          )}
        </Show>
        <Show when={b().batch}>
          <GroupInvites game={props.game} fr={props.fr} send={send} />
        </Show>
        <Show when={ask() === "invite"}>
          <UI.Group class="tw-alert" role="status">
            <UI.Strong>
              {txt("No spare bed", "Pas de lit disponible")} · −{decimal(b().pressure)} {vibes()}/s
            </UI.Strong>{" "}
            {txt("The drain doubles every ", "La pression double toutes les ")}
            {seconds(b().doubling)}.{" "}
            {txt(
              "Debt slows every musician. Watch suspends this drain while away.",
              "La dette ralentit l’équipe. La Veille gèle cette dette en ton absence.",
            )}
            <UI.Button
              class="tw-action"
              data-band="crowd"
              disabled={!!b().gate || !b().over}
              onClick={() => send({ invite: { over: true } })}
            >
              {txt("Invite anyway", "Inviter quand même")} · {price()}
            </UI.Button>
            <Refuse />
          </UI.Group>
        </Show>
      </Show>
      <Show when={b().gate}>
        {(gate) => <UI.Paragraph class="tw-gold">{copy(CREW_GATES[gate()])}</UI.Paragraph>}
      </Show>
      <Show when={pending()}>
        {(q) => (
          <UI.Group class="tw-line">
            <UI.Hint>{seconds(q().remainingSeconds)}</UI.Hint>
            <UI.Progress
              aria-label={txt("Arrival", "Arrivée")}
              max={q().totalSeconds}
              value={q().totalSeconds - q().remainingSeconds}
            />
          </UI.Group>
        )}
      </Show>
      <Show when={b().lost + b().departed}>
        <UI.Hint>
          {txt("Lost crossings", "Trajets interrompus")} · {b().lost} · {txt("Sent back", "Renvois")} ·{" "}
          {b().departed}
        </UI.Hint>
      </Show>
    </UI.Disclosure>
  )

  const Assign = () => (
    <UI.Group class="tw-duty">
      <UI.Group class="tw-positions">
        <Index each={posts}>
          {(post) => (
            <UI.Button
              data-band-seat={post()}
              aria-pressed={person().post === post()}
              disabled={!free() || person().post === post() || size(post()) >= (room(post()) ?? Infinity)}
              onClick={() => send({ seat: { member: person().id, post: post() } })}
            >
              <UI.Inline>{copy(CREW_POSTS[post()])}</UI.Inline>
              <UI.Hint>
                {size(post())}
                {room(post()) !== undefined ? " / " + room(post()) : ""}
              </UI.Hint>
            </UI.Button>
          )}
        </Index>
      </UI.Group>
      <UI.Hint>
        <Show
          when={free()}
          fallback={txt(
            "This seat is held until the expedition and any recovery end.",
            "Cette place reste prise jusqu’au retour et à la fin de la convalescence.",
          )}
        >
          {isolated()
            ? txt("A working post ends the isolation.", "Donner un poste met fin à l’isolement.")
            : person().post === "reserve"
              ? txt(
                  "Reserve travels first. Use a vacant seat to put them to work.",
                  "La réserve voyage en premier. Choisis une place libre pour lui confier un poste.",
                )
              : person().post === "hearth"
                ? txt(
                    "At the fire they make Vibes for the next arrival.",
                    "Au foyer, l’équipe produit les Ondes pour les prochaines invitations.",
                  )
                : txt(
                    "The Crystal stores sound. Empty a seat to let someone else play.",
                    "Le Cristal stocke le son. Libère une place pour laisser jouer un autre musicien.",
                  )}
        </Show>
      </UI.Hint>
    </UI.Group>
  )
  const Lessons = () => {
    const locked = () => person().cooldown > 0 && person().grace <= 0
    return (
      <UI.Disclosure class="tw-sheet" data-band="learn">
        <UI.Summary>
          {txt("Rehearse", "Répéter")} · {numbered(person().track)}
        </UI.Summary>
        <UI.Hint>
          {txt(
            "Stored sound earns class XP. On a tour, the crew earns XP on full returns.",
            "Le son stocké rapporte de l’XP dans la classe jouée. En mission, l’équipe en gagne au retour d’un trajet complet.",
          )}
        </UI.Hint>
        <UI.Group class="tw-positions">
          <Index each={tracks}>
            {(track, i) => (
              <UI.Button
                data-band-track={track()}
                aria-pressed={current() === i}
                disabled={!free() || locked() || current() === i}
                onClick={() => send({ focus: { member: person().id, track: track() } })}
              >
                <UI.Inline>{numbered(track())}</UI.Inline>
                <UI.Hint>{copy(TOWN_GOODS[music[track()]])}</UI.Hint>
              </UI.Button>
            )}
          </Index>
        </UI.Group>
        <UI.Hint class="tw-gold">
          {person().grace > 0
            ? txt("Free change for ", "Changement libre pendant ") + seconds(person().grace)
            : locked()
              ? txt("Change again in ", "Nouveau changement dans ") + seconds(person().cooldown)
              : txt("Changing class locks it for ", "Changer de classe la verrouille pendant ") +
                seconds(b().switch) +
                (person().changed
                  ? ""
                  : txt(". First change can be undone for ", ". Premier changement réversible pendant ") +
                    seconds(b().grace))}
        </UI.Hint>
        <UI.Group class="tw-line">
          <UI.Strong data-band="xp">{xp(current())} XP</UI.Strong>
          <UI.Hint>
            {txt("Lessons", "Leçons")} · {person().lessons} · {txt("Trips", "Missions")} · {person().trips}
          </UI.Hint>
        </UI.Group>
        <UI.Group class="tw-shift">
          <UI.Group>
            <UI.Accent style={geometry.progress(person().xp[current()], person().needed)} />
          </UI.Group>
        </UI.Group>
        <UI.Button
          class="tw-action tw-primary"
          data-band="lesson"
          disabled={!free() || isolated() || town().gears < b().lessonGears || town().notes < b().lessonNotes}
          onClick={() => send({ learn: person().id })}
        >
          <UI.Inline>
            <UI.Strong>
              {txt("Give a lesson", "Donner une leçon")} · +{b().lesson} XP
            </UI.Strong>
            <UI.Hint>
              {b().lessonGears} {txt("gear", "rouage")} · {b().lessonNotes} {txt("notes", "notes")}
              <Show when={town().gears < b().lessonGears || town().notes < b().lessonNotes}>
                {" · "}
                {txt("in stock", "en stock")} {town().gears} / {town().notes}
              </Show>
            </UI.Hint>
          </UI.Inline>
        </UI.Button>
        <UI.Hint>
          {txt(
            "The first lesson awakens a gift and gives +10% in the trade specialty. Guide a trip from the yard to use this field skill.",
            "La première leçon révèle un don et ajoute 10 % dans la spécialité du métier. Guide une expédition depuis la cour pour profiter de ce talent.",
          )}{" "}
          <UI.Strong>{copy(CREW_FIELD[person().voice.trade].benefit)}</UI.Strong>
        </UI.Hint>
      </UI.Disclosure>
    )
  }
  const Character = () => (
    <UI.Disclosure class="tw-sheet" data-band="story">
      <UI.Summary>
        {txt("Creed & habits", "Croyance et habitudes")} · {copy(TOWN_CREEDS[person().voice.creed])}
      </UI.Summary>
      <Show when={line()}>
        {(entry) => (
          <UI.Hint class="tw-entry" data-band="line">
            {txt("Family roll", "Registre familial")} · {person().voice.family} ·{" "}
            {txt("generation", "génération")} {entry().generation}
            <Show when={entry().record}>
              {(record) => (
                <>
                  <UI.Break />
                  <UI.Inline class="tw-remembrance">
                    <Portrait i={person().id % 8} musician={person().id} generation={record().generation} />
                    <UI.Inline>
                      {txt("Earlier register", "Registre précédent")} · <UI.Strong>{record().name}</UI.Strong>
                    </UI.Inline>
                  </UI.Inline>
                  <UI.Break />
                  {record().away
                    ? txt("On expedition", "En mission")
                    : copy(CREW_POSTS[record().post])} · {copy(CREW_TRACKS[record().track])} {record().level}{" "}
                  · {txt("trips", "missions")} {record().trips}
                </>
              )}
            </Show>
          </UI.Hint>
        )}
      </Show>
      <UI.Paragraph class="tw-quote">
        « {copy(line() ? CREW_SUCCESSORS[person().voice.trade] : CREW_LINES[person().id])} »
      </UI.Paragraph>
      <Show when={person().story}>
        {(entry) => (
          <UI.Paragraph class="tw-quote" data-duet="memory">
            <UI.Strong>{entry().partner}</UI.Strong>
            {" · "}
            {copy(CREW_DUETS[entry().story][entry().ending])}
          </UI.Paragraph>
        )}
      </Show>
      <UI.Paragraph>
        {copy(CREW_TRADES[person().voice.trade])} · {copy(CREW_TRACKS[person().voice.specialty])} ·{" "}
        {copy(TOWN_POLITICS[person().voice.politics])}
      </UI.Paragraph>
      <Index each={person().voice.traits}>
        {(trait, i) => (
          <UI.Hint class="tw-entry">
            <Show
              when={trait()}
              fallback={
                i === 1
                  ? txt("After 50 XP", "Après 50 XP")
                  : txt("After a complete expedition", "Après une mission complète")
              }
            >
              {(key) => (
                <>
                  <UI.Strong>{copy(TOWN_TRAITS[key()].title)}</UI.Strong> · {copy(CREW_EFFECTS[key()])}
                  <Show when={i === 0 && !person().lessons}> · {txt("needs a lesson", "leçon requise")}</Show>
                </>
              )}
            </Show>
          </UI.Hint>
        )}
      </Index>
      <UI.Paragraph>
        {txt("Class", "Classe")} {Math.round(person().base * 100)}% · {txt("trade", "métier")}{" "}
        {signed(person().trade)}
        {" · "}
        {txt("habits", "habitudes")} {signed(person().traits)} · {txt("duet", "duo")} {signed(person().bond)}
        <UI.Break />
        {txt("Repertoire", "Répertoire")} {signed(person().repertoire)}
        {" · "}
        {txt("combined", "ensemble")} {modifier()}
      </UI.Paragraph>
    </UI.Disclosure>
  )
  const Pair = () => {
    const available = () =>
      b().members.filter((p) => p.id !== person().id && p.trip === null && p.partner === null)
    const choice = () => available().find((p) => p.id === friend()) ?? available()[0]
    return (
      <UI.Disclosure class="tw-sheet" data-band="pair">
        <UI.Summary>
          {txt("Duet", "Duo")} · {partner()?.voice.name ?? txt("Solo", "Solo")} · {signed(person().bond)}
        </UI.Summary>
        <UI.Hint>
          {txt(
            "Work at the same post. Shared creed adds 15%, kin add 5%. Opposing creeds can cost 15%. Political rivals lose another 5%.",
            "Au même poste, une croyance commune rapporte 15 %, la parenté 5 %. Des croyances opposées coûtent jusqu’à 15 %. Les rivalités politiques coûtent encore 5 %.",
          )}
        </UI.Hint>
        <Show
          when={partner()}
          fallback={
            <Show
              when={choice()}
              fallback={
                <UI.Paragraph>{txt("Nobody else is free.", "Personne d’autre n’est libre.")}</UI.Paragraph>
              }
            >
              {(q) => (
                <>
                  <UI.Label class="tw-pick">
                    <UI.Inline>{txt("Partner", "Partenaire")}</UI.Inline>
                    <UI.Select
                      data-band="partner"
                      value={q().id}
                      onChange={(e) => befriend(Number(e.currentTarget.value))}
                    >
                      <Index each={available()}>
                        {(p) => (
                          <UI.Option value={p().id} title={station(p())}>
                            {title(p())}
                          </UI.Option>
                        )}
                      </Index>
                    </UI.Select>
                  </UI.Label>
                  <UI.Hint>
                    {copy(TOWN_CREEDS[q().voice.creed])} · {copy(TOWN_POLITICS[q().voice.politics])}
                  </UI.Hint>
                  <UI.Button
                    class="tw-action"
                    data-band="bind"
                    disabled={!free()}
                    onClick={() => send({ pair: { a: person().id, b: q().id } })}
                  >
                    {txt("Try the duet", "Essayer le duo")}
                  </UI.Button>
                </>
              )}
            </Show>
          }
        >
          {(q) => (
            <>
              <UI.Paragraph>
                {title(q())} · {station(q())} · {copy(TOWN_CREEDS[q().voice.creed])} ·{" "}
                {copy(TOWN_POLITICS[q().voice.politics])}
              </UI.Paragraph>
              <Show when={!active() || q().post !== person().post || q().trip !== null}>
                <UI.Hint class="tw-warn">
                  {txt(
                    "The duet rests until they work side by side.",
                    "Le duo attend que ses membres travaillent côte à côte.",
                  )}
                </UI.Hint>
              </Show>
              <DuetNote band={b()} id={person().id} fr={props.fr} />
              <UI.Button
                class="tw-link"
                data-band="unbind"
                disabled={!free() || q().trip !== null}
                onClick={() => send({ unpair: person().id })}
              >
                {txt("End the duet", "Séparer le duo")}
              </UI.Button>
            </>
          )}
        </Show>
      </UI.Disclosure>
    )
  }

  const Charter = () => {
    const judge = () => b().promise === "judge"
    const titleOf = (v: TownLeadership) => copy(CREW_OATHS[v].title)
    const choices = () => (b().promise ? [b().promise!] : mandates)
    const blocked = () =>
      !free() || waiting() || person().reconciled || b().members.length <= 2 || b().promise === "protector"
    const action = (v: TownLeadership) => {
      if (v === "protector") return txt("Promise everyone a place", "Promettre une place à tous")
      if (v === "pragmatist" || person().trial === 0)
        return txt("Send back ", "Renvoyer ") + person().voice.name
      if (v === "judge") return txt("Open a trial", "Ouvrir une période d’essai")
      return txt("Isolate ", "Isoler ") + person().voice.name
    }
    const choose = (v: TownLeadership) => {
      if (blocked()) return
      if (b().promise) send({ review: person().id })
      else send({ lead: { member: person().id, promise: v } })
    }
    return (
      <UI.Disclosure
        class="tw-sheet"
        data-band="leadership"
        onToggle={(e) => {
          if (!e.currentTarget.open) confirm(null)
        }}
      >
        <UI.Summary>
          {b().promise
            ? txt("Pledge", "Engagement") + " · " + titleOf(b().promise!)
            : txt("Ask someone to leave", "Demander un départ")}
        </UI.Summary>
        <Show when={!b().promise}>
          <UI.Paragraph>
            {txt(
              "They want to hear what kind of leader you’ll be. Choose once for this settlement.",
              "L’équipe veut savoir comment tu vas diriger. Cet engagement vaudra pour tout le village.",
            )}
          </UI.Paragraph>
        </Show>
        <Show when={b().members.length <= 2 && b().promise !== "protector"}>
          <UI.Hint class="tw-warn">
            {txt(
              "At least two must stay. Invite another musician first.",
              "Il faut garder deux musiciens. Invite une autre personne.",
            )}
          </UI.Hint>
        </Show>
        <Show when={person().reconciled}>
          <UI.Paragraph class="tw-good">
            {txt("Hearing passed. Their seat is safe.", "Essai réussi. Sa place est garantie.")}
          </UI.Paragraph>
        </Show>
        <Show when={waiting()}>
          <UI.Paragraph role="status">
            {seconds(person().trial!)} ·{" "}
            {judge() ? decimal(person().score) + " / " + b().worth + " XP" : txt("In reserve", "En réserve")}
          </UI.Paragraph>
        </Show>
        <Index each={choices()}>
          {(v) => (
            <UI.Group class="tw-oath">
              <UI.Strong>{titleOf(v())}</UI.Strong>
              <UI.Paragraph class="tw-quote">« {copy(CREW_OATHS[v()].words)} »</UI.Paragraph>
              <UI.Hint>
                {copy(CREW_OATHS[v()].effect)}
                <Show when={v() === "judge"}>
                  {" "}
                  · {b().worth} XP / {seconds(b().trial)}
                </Show>
                <Show when={v() === "manipulator"}> · {seconds(b().trial)}</Show>
              </UI.Hint>
              <Show when={b().promise !== "protector" && !waiting() && !person().reconciled}>
                <UI.Button
                  data-band-ask={v()}
                  class="tw-link"
                  disabled={blocked()}
                  onClick={() => propose(v())}
                >
                  {action(v())}
                </UI.Button>
                <Show when={ask() === v()}>
                  <UI.Group role="status" class="tw-alert">
                    {title(person())} · {titleOf(v())}
                    <UI.Paragraph>
                      {!b().promise
                        ? txt(
                            "This pledge lasts until the next Tuning.",
                            "Cet engagement dure jusqu’au prochain accord.",
                          )
                        : txt("You decide the outcome in person.", "La décision te revient.")}
                      <Show when={person().trial === 0 || v() === "pragmatist"}>
                        {" "}
                        {txt(
                          "Their skills and seat are lost for this settlement.",
                          "Ses compétences et sa place seront perdues pour ce village.",
                        )}
                      </Show>
                    </UI.Paragraph>
                    <UI.Button
                      class="tw-action"
                      data-band="pledge"
                      disabled={blocked()}
                      onClick={() => choose(v())}
                    >
                      {action(v())}
                    </UI.Button>
                    <Refuse />
                  </UI.Group>
                </Show>
              </Show>
            </UI.Group>
          )}
        </Index>
      </UI.Disclosure>
    )
  }
  return (
    <UI.Group class="tw-root tw-band">
      <UI.Disclosure
        data-band="book"
        ref={root}
        open={opened()}
        onToggle={(e) => {
          open(e.currentTarget.open)
          confirm(null)
        }}
      >
        <UI.Summary>
          <UI.Strong>
            {txt("Crystal crew", "Équipe du Cristal")} · {b().members.length}
          </UI.Strong>
          <UI.Hint classList={{ "tw-warn": base().missingBunks > 0 }}>
            {pending()
              ? seconds(pending().remainingSeconds)
              : !base().missingBunks && prompt()
                ? txt("Duet ready", "Duo prêt")
                : txt("Beds", "Lits") + " " + capacity()}
          </UI.Hint>
        </UI.Summary>
        <Show when={opened()}>
          <Intake />
          <FirstShortage game={props.game} fr={props.fr} send={send} />
          <Duet town={town()} fr={props.fr} prompt={prompt()} send={send} />
          <UI.Group class="tw-identity">
            <Portrait
              i={(person().id + 3 * (generation() - 1)) % 8}
              musician={person().id}
              generation={generation()}
            />
            <UI.Group>
              <UI.Group class="tw-pick">
                <UI.Select
                  data-band="person"
                  aria-label={txt("Choose a musician", "Choisir un musicien")}
                  value={person().id}
                  onChange={(e) => {
                    confirm(null)
                    befriend(-1)
                    pick(Number(e.currentTarget.value))
                  }}
                >
                  <Index each={b().members}>
                    {(p) => (
                      <UI.Option value={p().id} title={station(p())}>
                        {title(p())}
                      </UI.Option>
                    )}
                  </Index>
                </UI.Select>
              </UI.Group>
              <UI.Hint class="tw-good" data-band="role">
                {station(person())}
                {active() ? " · " + standing() + " " + modifier() : ""}
              </UI.Hint>
            </UI.Group>
          </UI.Group>
          <Assign />
          <Lessons />
          <Character />
          <Pair />
          <Charter />
        </Show>
      </UI.Disclosure>
    </UI.Group>
  )
}
