import * as UI from "./design/elements"
import { Show, createMemo } from "solid-js"
import {
  BALANCE,
  CONSTRUCTION_OPTIONS,
  FIRST_SESSION,
  crossingArrival,
  WORLD_ACTIONS,
  type CampaignAction,
  type OpeningCommand,
  type SimulationSnapshot,
} from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import "./design/first-session.css"

type Step = OpeningCommand | "recruit" | "returning"
const project = (id: string) => CONSTRUCTION_OPTIONS.find((p) => p.id === id)!
const jobs = {
  clean: project("construction.removing_moss"),
  restore: project("project.restore_studio"),
  firePit: project("project.build_fire_pit"),
}
const stone = (id: "restore" | "firePit") => jobs[id].cost.amount!
const roles = {
  bass: "role.crystal_bassline",
  chorus: "role.crystal_chorus",
  gatherStone: "role.scavenge",
  vibes: "role.fire_pit",
}
const seconds = (n: number) => Math.ceil(n) + " s"

export function FirstSession(p: {
  game: SimulationSnapshot
  fr: boolean
  expanded: boolean
  send: (action: CampaignAction) => void
}) {
  const opening = () => p.game.campaign!.opening!
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const amounts = () => p.game.resources
  const tendingRate = () =>
    BALANCE.firePit.staffVibesPerSecond *
    hero().workEfficiencyMultiplier *
    p.game.base.crewEfficiencyMultiplier
  const role = (id: keyof typeof roles) => p.game.roster.heroRoleId === roles[id]
  const world = () => p.game.activeWorldAction
  const build = () => p.game.activeConstruction
  const hero = () => p.game.heroSurvival
  const projectNext = () => (p.game.base.studioRestored ? "firePit" : "restore")
  const access = () => p.game.bresmeAccess!
  const offer = () => p.game.campaignActions?.find((o) => o.action === "recruit")
  const step = createMemo<Step>(() => {
    if (!p.game.base.tutorialInvestigated) return "investigate"
    if (!p.game.base.tutorialExplored) return "explore"
    if (hero().returnJourneySeconds > 0) return "returning"
    if (!p.game.crystalCircle.removingMossCompleted) return "clean"
    if (p.game.base.studioRestored && (!opening().voiced || amounts().chorus < 1)) return "chorus"
    if (!p.game.base.firePitBuilt) {
      const goal = projectNext()
      if (!build() && amounts().stone < stone(goal)) return "gatherStone"
      return goal
    }
    if (!opening().tended) return "vibes"
    return "recruit"
  })
  const title = (id: Step) => text(...FIRST_SESSION[id].title)
  const elapsed = () => {
    const a = world(),
      b = build()
    if (a)
      return (
        a.remainingSeconds /
        (step() === "explore" ? hero().movementSpeedMultiplier : hero().workEfficiencyMultiplier)
      )
    if (b)
      return (
        b.remainingWorkSeconds /
        (p.game.construction?.workerThroughputPerSecond || hero().workEfficiencyMultiplier)
      )
    return hero().returnJourneySeconds
  }
  const busy = () => !!world() || !!build() || hero().returnJourneySeconds > 0
  const waiting = () =>
    busy() || (step() === "gatherStone" && role("gatherStone")) || (step() === "chorus" && role("chorus"))
  const progress = () => {
    const a = world(),
      b = build()
    if (a) return 1 - a.remainingSeconds / a.totalSeconds
    if (b) return 1 - b.remainingWorkSeconds / b.totalWorkSeconds
    if (step() === "gatherStone") return amounts().stone / stone(projectNext())
    if (step() === "chorus") return amounts().chorus
    const trip = WORLD_ACTIONS.find((a) => a.id === "world_action.explore_base")!
    return 1 - hero().returnJourneySeconds / (trip.returnToBubbleSeconds + trip.returnToStudioSeconds)
  }
  const detail = () => {
    const id = step()
    if (busy()) return seconds(elapsed()) + " · " + text("Hero at work", "Héros occupé")
    if (id === "investigate" || id === "explore") {
      const a = WORLD_ACTIONS.find((a) => a.id === "world_action." + id + "_base")!
      return (
        seconds(
          a.durationSeconds /
            (id === "explore" ? hero().movementSpeedMultiplier : hero().workEfficiencyMultiplier),
        ) +
        " · " +
        text("Stay online", "Reste en ligne")
      )
    }
    if (id === "gatherStone")
      return (
        Math.floor(amounts().stone) +
        " / " +
        stone(projectNext()) +
        text(" Stone · ", " pierres · ") +
        title(projectNext())
      )
    if (id === "clean" || id === "restore" || id === "firePit") {
      const job = jobs[id]
      const duration = p.game.construction?.durationSecondsByOption[job.id] ?? job.duration.seconds!
      return (
        (id === "clean" ? "" : stone(id) + text(" Stone · ", " pierres · ")) +
        seconds(duration / hero().workEfficiencyMultiplier)
      )
    }
    if (id === "chorus") return amounts().chorus.toFixed(2) + " / 1 " + text("Chorus", "Chœur")
    if (id === "vibes") return "+" + tendingRate().toFixed(3) + text(" Vibes/s", " ondes/s")
    return (
      (offer()?.bass ?? 0) +
      text(" Bassline · ", " Basses · ") +
      opening().invitation +
      text(" Vibes · ", " ondes · ") +
      seconds(access().crewSeconds)
    )
  }
  const act = () => {
    const id = step()
    if (id === "returning" || waiting()) return
    p.send(id === "recruit" ? "recruit" : { opening: id })
  }
  const ready = () => step() !== "recruit" || offer()?.enabled
  const output = () =>
    BALANCE.firePit.baseVibesPerSecond +
    (role("vibes") ? tendingRate() : 0) -
    p.game.base.effectiveBadVibesRate
  const fireWait = () => {
    const remaining = opening().invitation - amounts().vibes
    if (remaining <= 0 || output() <= 0) return ""
    const time = Math.ceil(remaining / output())
    return " · ~" + (time > 90 ? Math.ceil(time / 60) + " min" : seconds(time))
  }
  const watch = () => step() === "recruit"
  const now = () =>
    watch() && amounts().vibes >= opening().invitation && !access().recruitReady ? "bass" : step()
  return (
    <UI.Section data-opening={step()}>
      <UI.Story aria-live="polite">
        {text(
          ...(now() === "investigate"
            ? (crossingArrival(p.game.campaign!) ?? FIRST_SESSION.investigate.line)
            : FIRST_SESSION[now()].line),
        )}
      </UI.Story>
      <Show when={watch()}>
        <UI.Group class="opening-ledger">
          <UI.Inline>
            {text("Vibes", "Ondes")}{" "}
            <UI.Bold>
              {(Math.floor(amounts().vibes * 10) / 10).toFixed(1)} / {opening().invitation}
            </UI.Bold>{" "}
            <UI.Emphasis>{fireWait()}</UI.Emphasis>
          </UI.Inline>
          <UI.Inline>
            {text("Sheltered road", "Route protégée")}{" "}
            <UI.Bold>
              {Math.min(access().requiredRing, access().protectedSteps)} / {access().requiredRing}
            </UI.Bold>{" "}
            <Show when={p.expanded}>
              · {p.game.base.freeBunks} {text("free beds", "lits libres")}
            </Show>
          </UI.Inline>
        </UI.Group>
      </Show>
      <Show
        when={!waiting()}
        fallback={
          <UI.Group class="opening-duty" role="status">
            <UI.Strong>{title(step())}</UI.Strong>
            <UI.Hint>{detail()}</UI.Hint>
            <UI.Progress aria-label={title(step())} value={progress()} max="1" />
          </UI.Group>
        }
      >
        <UI.Action classList={{ gold: !!ready() }} disabled={!ready()} data-action={step()} onClick={act}>
          <UI.Inline class="task">
            <UI.Strong>{title(step())}</UI.Strong>
            <UI.Hint>{detail()}</UI.Hint>
          </UI.Inline>
          <Icon name={ready() ? "arrow" : "bubble"} />
        </UI.Action>
      </Show>
      <Show when={watch()}>
        <UI.Group class="opening-shift" role="group" aria-label={text("Hero assignment", "Poste du héros")}>
          <UI.Button
            data-action="bass"
            disabled={role("bass")}
            aria-pressed={role("bass")}
            onClick={() => p.send({ opening: "bass" })}
          >
            <Icon name="bass" size={16} />
            {text("Bassline", "Basses")}
          </UI.Button>
          <UI.Button
            data-action="chorus"
            disabled={role("chorus")}
            aria-pressed={role("chorus")}
            onClick={() => p.send({ opening: "chorus" })}
          >
            <Icon name="chorus" size={16} />
            {text("Chorus", "Chœur")}
          </UI.Button>
          <UI.Button
            data-action="vibes"
            disabled={role("vibes")}
            aria-pressed={role("vibes")}
            onClick={() => p.send({ opening: "vibes" })}
          >
            <Icon name="memory" size={16} />
            {text("Fire", "Feu")}
          </UI.Button>
        </UI.Group>
        <Show when={p.expanded}>
          <UI.Hint>
            {text(
              "One Hero, one post. Switch to Bassline to extend the Bubble. The new crew can add Harmonics to boost both bands.",
              "Un héros, un poste. Passe aux Basses pour étendre la Bulle. L’équipe pourra renforcer les deux fréquences avec les Harmoniques.",
            )}
          </UI.Hint>
        </Show>
      </Show>
    </UI.Section>
  )
}
