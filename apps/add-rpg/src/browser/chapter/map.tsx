import { createMemo, createSignal, Index, Show } from "solid-js"
import { TOURAINE, type FieldCommand, type SimulationSnapshot } from "@aedventure/add-runtime-client"

export function FieldMap(p: {
  game: SimulationSnapshot
  fr: boolean
  send: (command: FieldCommand) => void
}) {
  // The runtime uses axial coordinates. Render cells from that grid instead
  // of inferring safety from the modern villages' latitudes.
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const c = () => p.game.chapter!
  const f = () => c().field
  const [picked, pick] = createSignal(
    f().walk?.path.at(-1) ?? p.game.hexes.findIndex((h) => h.distance === 1 && h.state !== "blocked"),
  )
  const cell = () => p.game.hexes[picked()]
  const plan = () => p.game.fieldPlans?.[picked()]
  const wild = () => !!plan()?.exposed
  const trace = createMemo(() => f().walk?.path ?? plan()?.path ?? [])
  const here = () => {
    const walk = f().walk
    return walk?.path[walk.cursor]
  }
  const first = (exposed: boolean) => {
    const plans = p.game.fieldPlans
    if (!plans) return -1
    let best = -1
    for (const [i, route] of plans.entries()) {
      if (!route || route.exposed !== exposed || f().finds.includes(i)) continue
      if (best < 0 || route.seconds < plans[best]!.seconds) best = i
    }
    return best
  }
  const relay = () => f().relays.includes(picked())
  const room = () => 1 + c().chronicle.coils
  const ready = () => p.game.roster.heroAssigned && ["home", "departure", "retreat"].includes(c().scene)
  const name = (key: string) =>
    ({
      base_core: "Studio Echo",
      survivor_cave: "Bresme",
      plains_open: text("Meadow", "Prairie"),
      river_shallows: text("River", "Rivière"),
      scrub_patch: text("Scrub", "Fourré"),
      ridge_line: text("Ridge", "Crête"),
      mountain_wall: text("Mountain", "Montagne"),
    })[key.split(".").at(-1)!] ?? key.split(".").at(-1)!.replaceAll("_", " ")
  const select = (i: number) => {
    if (p.game.hexes[i].state !== "blocked" && p.game.hexes[i].distance > 0) pick(i)
  }
  return (
    <section class="field">
      <div class="field-title">
        <strong>
          {text("Bubble", "Bulle")} · {text("Ring", "Anneau")} {p.game.bubble.reachFromBase}
        </strong>
        <span>
          {p.game.bubble.targetRing < p.game.bubble.stabilizedRing
            ? text("Shrinking in ", "Contraction dans ") + Math.ceil(p.game.bubble.holdSecondsRemaining) + "s"
            : Math.floor(p.game.bubble.frontierProgress * 100) +
              text("% to next ring", "% avant le prochain")}
        </span>
      </div>
      <svg
        viewBox="-145 -132 290 264"
        class="grid"
        role="group"
        aria-label={text("Bubble coverage", "Portée de la Bulle")}
      >
        <defs>
          <pattern
            id="shade"
            patternUnits="userSpaceOnUse"
            width="4"
            height="4"
            patternTransform="rotate(45)"
          >
            <rect width="4" height="4" fill="#10242a" />
            <rect width="1" height="4" fill="#567578" />
          </pattern>
        </defs>
        <Index each={p.game.hexes}>
          {(cell, i) => {
            const x = () => cell().q * 17
            const y = () => (cell().r + cell().q / 2) * 19.63
            return (
              <g
                data-hex={i}
                classList={{
                  chosen: i === picked(),
                  shadow: f().layers[i] === 255,
                  way: trace().includes(i),
                  danger: f().walk?.exposed ?? wild(),
                }}
                onClick={() => select(i)}
                transform={`translate(${x()},${y()})`}
              >
                <title>
                  {cell().tileId} · {cell().q},{cell().r} · {cell().state}
                </title>
                <path class={cell().state} d="M-10.6 0 -5.3-9.2H5.3L10.6 0 5.3 9.2H-5.3Z" />
                <Show when={f().finds.includes(i)}>
                  <path class="visited" d="M-4 0l3 3 6-7" />
                </Show>
                <Show when={f().relays.includes(i)}>
                  <circle r="6" stroke="#fff1bc" fill="none" />
                </Show>
                <Show when={here() === i}>
                  <circle r="5" class="hiker" fill="#fff1bc" />
                </Show>
                {cell().distance === 0 && <circle r="4" fill="#ffffdf" />}
                {cell().q === 6 && cell().r === 0 && <path d="M-4 4L0-4 4 4Z" fill="#ffcc73" />}
              </g>
            )
          }}
        </Index>
      </svg>
      <div class="legend">
        <span>● Studio Echo</span>
        <span>▲ Bresme</span>
        <span>{text("Teal · safe", "Turquoise · sûr")}</span>
      </div>
      <Show when={!f().walk}>
        <div class="field-picks">
          <button data-pick="covered" disabled={first(false) < 0} onClick={() => pick(first(false))}>
            {text("Nearest safe", "À l’abri")}
          </button>
          <button data-pick="frontier" disabled={first(true) < 0} onClick={() => pick(first(true))}>
            {text("Nearest wild", "À découvert")}
          </button>
        </div>
      </Show>
      <div class="survey">
        <Show when={!f().walk}>
          <select
            aria-label={text("Search location", "Lieu de recherche")}
            onChange={(e) => pick(+e.currentTarget.value)}
          >
            <Index each={p.game.hexes}>
              {(tile, i) => (
                <Show when={tile().distance && tile().state !== "blocked"}>
                  <option value={i} selected={picked() === i}>
                    {name(tile().tileId)} ({tile().q}, {tile().r})
                  </option>
                </Show>
              )}
            </Index>
          </select>
          <Show when={plan()} fallback={<small>{text("No route", "Aucun trajet")}</small>}>
            {(route) => (
              <div class="field-route" classList={{ exposed: route().exposed }}>
                {route().exposed ? text("Exposed", "Exposé") : text("Covered", "À l’abri")} ·{" "}
                {route().path.length - 1} {text("hex", "hex.")} · ~{route().seconds}s{" "}
                {text("round trip", "aller-retour")}
              </div>
            )}
          </Show>
        </Show>
        <small>
          {text("Covered", "Couvertes")} {p.game.bubble.stabilizedHexes} / {p.game.hexes.length} ·{" "}
          {text("Exposure", "Exposition")} {Math.round(p.game.heroSurvival.viralLoadRatio * 100)}% ·{" "}
          {text("Scars", "Cicatrices")} {p.game.heroSurvival.echoScars}
        </small>
        <Show
          when={f().walk}
          fallback={
            <Show
              when={ready()}
              fallback={
                <small>
                  {text(
                    "The Hero must be home with a crew.",
                    "Le héros doit être au Studio avec une équipe.",
                  )}
                </small>
              }
            >
              <Show when={plan()}>
                <Show
                  when={!f().finds.includes(picked())}
                  fallback={<small>{text("Already searched this cycle.", "Déjà fouillé ce cycle.")}</small>}
                >
                  <button
                    class="action"
                    data-field="walk"
                    classList={{ risky: wild() }}
                    onClick={() => p.send({ walk: { cell: picked(), exposed: wild() } })}
                  >
                    <span>
                      <strong>
                        {wild()
                          ? text("Risk the Silence", "Braver le Silence")
                          : text("Scout under cover", "Explorer à l’abri")}{" "}
                        · +{plan()?.cargo}
                      </strong>
                      <small>
                        {wild()
                          ? text(
                              "Exposure and forced return. A collapse on the way home can cost cargo and leave a scar. Pauses offline.",
                              "Exposition et retour forcé. Un effondrement au retour peut coûter le butin et laisser une cicatrice. Pause hors ligne.",
                            )
                          : text(
                              "Safe route · returns if the Bubble shrinks. No wild bonus.",
                              "Trajet sûr · retour si la Bulle se rétracte. Pas de prime.",
                            )}
                      </small>
                    </span>
                  </button>
                </Show>
              </Show>
            </Show>
          }
        >
          {(w) => (
            <div>
              <strong>
                {w().forced
                  ? text("Forced return", "Retour forcé")
                  : w().returning
                    ? text("Heading home", "Retour")
                    : text("Searching", "Recherche")}{" "}
                · {w().cursor} / {w().path.length - 1}
              </strong>
              <Show when={!w().returning}>
                <button class="plain" data-field="recall" onClick={() => p.send("recall")}>
                  {text("Recall Hero", "Rappeler le héros")}
                </button>
              </Show>
            </div>
          )}
        </Show>
        <Show when={f().last}>
          {(result) => (
            <small>
              {result().forced
                ? text("Forced return", "Retour forcé")
                : text("Last search", "Dernière sortie")}{" "}
              · +{result().cargo}
            </small>
          )}
        </Show>
        <Show when={!f().walk}>
          <button
            class="action"
            data-field="relay"
            disabled={
              !relay() &&
              (cell().state !== "stabilized" ||
                !p.game.roster.totalCrew ||
                f().relays.length >= room() ||
                p.game.resources.chorus < 6)
            }
            onClick={() => p.send({ relay: picked() })}
          >
            <span>
              <strong>
                {relay() ? text("Remove relay", "Retirer le relais") : text("Place relay", "Poser un relais")}{" "}
                · {f().relays.length}/{room()}
              </strong>
              <small>
                {relay()
                  ? f().powered.includes(picked())
                    ? text("Powered", "Alimenté")
                    : text("Disconnected · store more sound", "Hors réseau · stocke plus de son")
                  : text("6 Chorus · covered hex · live crew", "6 Chœur · case protégée · équipe")}
              </small>
            </span>
          </button>
          <small>
            {text(
              "Relays share the field budget and cost 0.012 Chorus/s each. More slots in Reels.",
              "Les relais partagent la Bulle et coûtent 0,012 Chœur/s chacun. Autres places dans Bandes.",
            )}
          </small>
        </Show>
      </div>
      <details class="field-guide">
        <summary>{text("How the Bubble travels", "Portée et obstacles")}</summary>
        <p>
          {text(
            "Black peaks block travel. Stripes mark acoustic shadows. The outlined path shows the entire crossing, including gaps in protection. A tick marks a site already searched.",
            "Les pics noirs bloquent le passage. Les hachures signalent les ombres acoustiques. Le trajet surligné tient compte des zones sans protection. Une coche marque un site déjà fouillé.",
          )}
        </p>
        <p>
          {text(
            "Stored Bassline pushes the field across the terrain. Harmonics make it travel further. Spending can shrink it after a 10-second hold.",
            "Les Basses stockées étendent la Bulle sur le terrain. Les Harmoniques renforcent la portée. Une dépense peut la réduire après 10 secondes.",
          )}
        </p>
      </details>
      <details class="field-guide">
        <summary>{text("Before the Silence", "Avant le Silence")}</summary>
        <p>
          {text(
            "Modern villages near the two sites. The six-hex journey is fictional.",
            "Les communes proches des deux sites. Le trajet de six cases est fictif.",
          )}
        </p>
        {TOURAINE.map((t) => (
          <div class="places">
            <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/relation/" + t.relation}>
              {t.name} ↗
            </a>
            <a target="_blank" rel="noreferrer" href={"https://www.wikidata.org/wiki/" + t.wikidata}>
              {t.wikidata}
            </a>
            <small>
              {t.lat.toFixed(5)}° N · {t.lon.toFixed(5)}° E
            </small>
          </div>
        ))}
        <a class="source" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors · ODbL
        </a>
      </details>
    </section>
  )
}
