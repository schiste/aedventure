import { Show } from "solid-js"
import type { FootCommand, FootRoutes, FootRoute } from "@aedventure/add-runtime-client"

// All input surfaces consume the worker's same quote. Rare costs require a
// separate button so a step cannot silently spend the last recovery or a scar.
export function directStep(
  routes: FootRoutes | undefined,
  parent: number,
  section?: number,
): FootCommand | undefined {
  if (!routes) return
  const local = parent === routes.from
  const r = local ? (section == null ? undefined : routes.sections[section]) : routes.routes[parent]
  if (!r?.allowed || r.path.length < 2 || r.limit || r.rescue) return
  const { limit, exposed } = r
  return local
    ? { local: { parent, from: routes.trailhead, section: section!, limit, exposed } }
    : { move: { from: routes.from, cell: parent, limit, exposed, rescue: false } }
}

type TravelProps = {
  fr: boolean
  parent: number
  options?: FootRoutes
  commit: (action: FootCommand) => void
}
const duration = (seconds: number) => (seconds % 60 === 0 ? seconds / 60 + " h" : seconds + " min")
function TrailButton(p: {
  fr: boolean
  route: FootRoute
  label: string
  home?: boolean
  local?: boolean
  act: () => void
}) {
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const cost = () => p.route.seconds
  const distance = () => (p.route.path.length - 1) * (p.local ? 0.5 : 3)
  const risk = () =>
    p.route.rescue
      ? text("Emergency route · +1 scar", "Retour forcé · +1 cicatrice")
      : !p.route.allowed
        ? text(
            "Too far to return. Extend the Bubble or recover.",
            "Retour trop risqué. Étends la Bulle ou récupère.",
          )
        : p.route.limit
          ? text("Beyond your known limit", "Au-delà de ta limite connue")
          : p.route.exposed
            ? text("Exposed", "À découvert")
            : text("Sheltered", "À l’abri")
  return (
    <Show
      when={
        p.route.path.join(",") +
        ":" +
        p.route.exposed +
        ":" +
        p.route.rescue +
        ":" +
        p.route.allowed +
        ":" +
        p.route.limit
      }
      keyed
    >
      {(_consent) => (
        <button
          type="button"
          class="foot-turn"
          classList={{ outside: p.route.exposed, urgent: p.route.rescue || p.route.limit }}
          data-field={p.local ? undefined : p.home ? "home" : "move"}
          data-local-move={p.local ? "" : undefined}
          disabled={!p.route.allowed}
          onClick={p.act}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 19c-2-2-3-7-2-9 1-3 4-2 5 0l1 7ZM5.5 21l4-1M15 13l1-8c.5-2 3-3 4-.5 2 3 .3 7-1 9ZM15 16l4 .5" />
          </svg>
          <span>
            <strong>
              {p.label} · {distance().toLocaleString(p.fr ? "fr" : "en")} km
            </strong>
            <small>
              {duration(cost())} · {risk()}
            </small>
          </span>
          <Show when={p.route.allowed}>
            <b aria-hidden="true">→</b>
          </Show>
        </button>
      )}
    </Show>
  )
}

export function LocalStep(p: TravelProps & { index: number }) {
  const trips = () => p.options
  const route = () => trips()?.sections[p.index]
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  return (
    <Show when={p.index >= 0}>
      <Show
        when={trips()?.from === p.parent}
        fallback={
          <small>
            {text("Walk to this hex on the world map first.", "Rejoins d’abord cette case sur la carte.")}
          </small>
        }
      >
        <Show
          when={p.index !== trips()?.trailhead}
          fallback={<small>{text("You are here.", "Tu es ici.")}</small>}
        >
          <Show
            when={route()}
            fallback={
              <small>{text("No dry path across this water.", "Aucun passage à pied à travers l’eau.")}</small>
            }
          >
            {(r) => (
              <TrailButton
                local
                fr={p.fr}
                route={r()}
                label={text("Walk", "Marcher")}
                act={() =>
                  p.commit({
                    local: {
                      parent: p.parent,
                      from: trips()!.trailhead,
                      section: p.index,
                      exposed: r().exposed,
                      limit: r().limit,
                    },
                  })
                }
              />
            )}
          </Show>
        </Show>
      </Show>
    </Show>
  )
}

export function WalkPanel(
  p: TravelProps & {
    home: number
    title: string
    blocked: boolean
    load: number
    inspect: boolean
    initial: boolean
    finding?: boolean
    localInfo?: string
    local?: number
  },
) {
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const from = () => p.options?.from
  const away = () => from() !== p.home
  const route = (i: number) => p.options?.routes[i]
  const walk = (cell: number) => {
    const step = route(cell)
    if (step?.allowed)
      p.commit({
        move: { from: from()!, cell, exposed: step.exposed, limit: step.limit, rescue: step.rescue },
      })
  }
  return (
    <Show when={p.options && (!p.finding || away())}>
      <Show
        when={p.parent !== from() || away() || p.local != null}
        fallback={
          <Show when={p.initial}>
            <p class="foot-intro">
              {p.inspect
                ? text("Tap the eye to resume walking", "Touche l’œil pour reprendre la marche")
                : text("Select a hex, then confirm the walk", "Choisis une case, puis confirme le trajet")}
            </p>
          </Show>
        }
      >
        <section class="foot-panel">
          <Show when={!p.finding && p.localInfo}>
            <span class="foot-info">{p.localInfo}</span>
          </Show>
          <Show when={p.local != null && p.parent !== from()}>
            <span class="foot-info">
              {text(
                "Arrive at the trailhead, then walk to the site.",
                "Rejoins d’abord le départ du sentier, puis le lieu.",
              )}
            </span>
          </Show>
          <Show when={p.parent !== from() && p.parent !== p.home}>
            <Show
              when={route(p.parent)}
              fallback={
                <strong class="rock-warning">
                  {p.blocked
                    ? text("Cliff · choose a way around", "Falaise · choisis un détour")
                    : text("No path from here", "Aucun chemin d’ici")}
                </strong>
              }
            >
              {(r) => (
                <TrailButton
                  fr={p.fr}
                  route={r()}
                  label={
                    p.local != null
                      ? text("Enter this hex", "Rejoindre cette case")
                      : text("Walk here", "Marcher")
                  }
                  act={() => walk(p.parent)}
                />
              )}
            </Show>
          </Show>
          <Show when={!p.finding && p.parent === from()}>
            <Show when={p.local == null}>
              <div class="foot-here">
                <strong>
                  {text("You’re here", "Tu es ici")} · {p.title}
                </strong>
                <small>
                  {text("Exposure", "Exposition")} {Math.round(p.load * 100)}% ·{" "}
                  {text("Choose the next hex", "Choisis la prochaine case")}
                </small>
              </div>
            </Show>
            <Show when={p.local != null}>
              <LocalStep {...p} index={p.local!} />
            </Show>
          </Show>
          <Show when={away() && route(p.home)}>
            {(r) => (
              <TrailButton
                home
                fr={p.fr}
                route={r()}
                label={text("Return to Studio", "Retour au Studio")}
                act={() => walk(p.home)}
              />
            )}
          </Show>
        </section>
      </Show>
    </Show>
  )
}
