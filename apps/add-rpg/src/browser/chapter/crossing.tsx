import { createEffect, createMemo, createSignal, For, on, onCleanup, onMount, Show } from "solid-js"
import { BRESME_ROAD, type Crossing, type CrossingCommand } from "@aedventure/add-runtime-client"
import { Icon } from "./glyph"
import painting from "./bresme-road.webp"
import "./crossing.css"

// Image coordinates. These curves only draw roads. The worker decides which
// moves are legal, and where the traveller ends up after each step.
const stops = [
  [540, 1318],
  [217, 858],
  [792, 876],
  [493, 692],
  [217, 465],
  [672, 425],
  [425, 154],
  [895, 600],
]
const paths: [number, number, string][] = [
  [0, 1, "C145 1390 296 1142 103 1059 Q9 933"],
  [0, 2, "C158 1346 443 1151 691 1074 S707 978"],
  [1, 2, "C310 951 369 839 510 902 S645 1011"],
  [1, 3, "C382 845 303 737"],
  [2, 3, "C847 778 601 792"],
  [2, 7, "C981 827 809 742"],
  [3, 4, "C248 544 595 563"],
  [3, 5, "C236 572 594 602 464 492 Q390 425"],
  [4, 5, "C354 418 482 371"],
  [4, 6, "C443 429 340 350 456 310 S381 252 514 198 Q552 170"],
  [5, 6, "C540 353 583 268 491 243 S616 188"],
  [5, 7, "C826 419 783 555"],
]
const coords = ([x, y]: number[]) => ({ left: x / 10.24 + "%", top: y / 15.36 + "%" })
const studio = 6
const finds = [4, 5]
const all = BRESME_ROAD.map((_, i) => i)

export function CrossingMap(props: {
  trip?: Crossing | null
  fr: boolean
  toggleLanguage: () => void
  sound: boolean
  toggleSound: () => void
  close: () => void
  move: (command: CrossingCommand) => void
}) {
  const live = () => !!props.trip?.active
  const [reading, read] = createSignal(props.trip?.at ?? 0)
  const at = createMemo(() => (live() ? props.trip!.at : reading()))
  const stop = () => BRESME_ROAD[at()]
  const text = (en: string, fr: string) => (props.fr ? fr : en)
  const name = (id: number) => text(...BRESME_ROAD[id].name)
  const visited = (id: number) => !!props.trip?.visited.includes(id)
  const exits = () => (live() ? props.trip!.paths[at()] : all)
  const reward = () =>
    finds
      .filter(visited)
      .map((id) => text(...BRESME_ROAD[id].hint))
      .join(" · ")
  // Two thumb shortcuts. Every legal neighbour, including backtracking,
  // remains independently focusable on the map.
  const shortcuts = createMemo(() =>
    [...exits()]
      .sort(
        (a, b) =>
          Number(visited(a)) - Number(visited(b)) ||
          Number(b === studio) - Number(a === studio) ||
          Number(finds.includes(b)) - Number(finds.includes(a)) ||
          b - a,
      )
      .slice(0, 2)
      .sort((a, b) => stops[a][0] - stops[b][0]),
  )
  const walked = (a: number, b: number) =>
    props.trip?.trail.some((v, i, t) => (v === a && t[i - 1] === b) || (v === b && t[i - 1] === a))
  const choose = (to: number) => {
    if (live()) props.move({ go: { from: at(), to } })
    else read(to)
  }
  let figure!: HTMLDivElement
  let heading!: HTMLHeadingElement
  let close!: HTMLButtonElement
  const curves: SVGPathElement[] = []
  onMount(() => {
    if (!live()) close.focus({ preventScroll: true })
  })
  createEffect(
    on(at, (now, before) => {
      if (before === undefined) return
      if (
        document.activeElement === document.body ||
        document.activeElement?.matches("[data-point],[data-go]")
      )
        heading.focus({ preventScroll: true })
      if (!live() || matchMedia("(prefers-reduced-motion: reduce)").matches) return
      const index = paths.findIndex(([a, b]) => (a === before && b === now) || (b === before && a === now))
      if (index < 0) return
      const curve = curves[index],
        length = curve.getTotalLength(),
        start = performance.now()
      const step = (t: number) => {
        const p = Math.max(0, Math.min(1, (t - start) / 510))
        const { x, y } = curve.getPointAtLength(length * (paths[index][0] === before ? p : 1 - p))
        Object.assign(figure.style, coords([x, y]))
        if (p < 1) frame = requestAnimationFrame(step)
      }
      let frame = 0
      step(start)
      onCleanup(() => cancelAnimationFrame(frame))
    }),
  )
  const destination = (i: number) => at() !== i && exits().includes(i)
  const hint = (i: number) => (visited(i) ? text("Return", "Revenir") : text(...BRESME_ROAD[i].hint))
  return (
    <section
      class="road"
      data-at={at()}
      classList={{ atlas: !live() }}
      aria-label={text("The road to Studio Echo", "La route de Studio Echo")}
    >
      <header class="road-tools">
        <span>
          <Icon name="route" size={18} />
          <b>Touraine · </b>311 AS
        </span>
        <button onClick={props.toggleLanguage} aria-label={text("Français", "English")}>
          {props.fr ? "EN" : "FR"}
        </button>
        <button
          aria-pressed={props.sound}
          aria-label={text("Adaptive sound", "Son adaptatif")}
          onClick={props.toggleSound}
        >
          <Icon name={props.sound ? "sound" : "muted"} />
        </button>
        <Show
          when={live()}
          fallback={
            <button ref={close} data-crossing="close" onClick={props.close}>
              <Icon name="back" size={15} />
              {text("Map", "Carte")}
            </button>
          }
        >
          <Show when={!reward()} fallback={<output class="road-cargo">{reward()}</output>}>
            <button
              data-crossing="direct"
              aria-label={text("Skip to Studio", "Passer au Studio")}
              onClick={() => props.move("direct")}
            >
              {text("Skip to Studio", "Passer au Studio")}
              <Icon name="arrow" size={14} />
            </button>
          </Show>
        </Show>
      </header>
      <div class="road-land">
        <div class="road-plane">
          <img
            onError={(e) => {
              e.currentTarget.hidden = true
            }}
            src={painting}
            alt={text(
              "The Bresme valley, from the cave door to the farmhouse beyond the river",
              "La vallée de la Bresme, des grottes à la ferme au-delà de la rivière",
            )}
            fetchpriority="high"
          />
          <svg class="road-paths" aria-hidden="true" viewBox="0 0 1024 1536" preserveAspectRatio="none">
            <For each={paths}>
              {([a, b, bend], i) => (
                <path
                  ref={(el) => {
                    curves[i()] = el
                  }}
                  d={"M" + stops[a] + " " + bend + " " + stops[b]}
                  classList={{
                    walked: walked(a, b),
                    open: live() && ((at() === a && destination(b)) || (at() === b && destination(a))),
                  }}
                />
              )}
            </For>
          </svg>
          <For each={all}>
            {(i) => (
              <button
                data-point={i}
                style={coords(stops[i])}
                disabled={!destination(i)}
                classList={{ seen: visited(i), goal: i === studio, here: at() === i }}
                aria-current={at() === i ? "location" : undefined}
                aria-label={name(i) + (live() && destination(i) ? " · " + hint(i) : "")}
                onClick={() => choose(i)}
              >
                <i />
                <Show when={at() !== i && (destination(i) || i === studio)}>
                  <span>{name(i)}</span>
                </Show>
              </button>
            )}
          </For>
          <div class="road-walker" aria-hidden="true" ref={figure} style={coords(stops[at()])}>
            <svg viewBox="0 0 40 48">
              <ellipse cx="20" cy="40" rx="17" ry="4" fill="#14161799" stroke="#ffd484" stroke-width="1.5" />
              <path
                d="M11 40h3l4-16h3l3 15 3 1M23 17l7 5 4-13-5 32"
                stroke="#171617"
                stroke-width="3"
                stroke-linejoin="round"
                fill="none"
              />
              <path
                d="M5 31Q12 24 13 16L17 13Q12 7 20 4Q27 7 23 14L26 16 24 20 27 31Q18 28 5 31Z"
                stroke="#ffda91"
                fill="#192027"
              />
              <path d="M13 14Q20 17 26 14Q22 20 15 18Q8 23 1 17Q10 19 13 14" fill="#ed8138" />
              <rect x="28" y="12" width="7" height="9" rx="2" fill="#fff3ab" stroke="#ac5719" />
            </svg>
          </div>
        </div>
      </div>
      <article class="road-page">
        <div aria-live="polite" aria-atomic="true">
          <div class="road-place">
            <Show when={!live()}>
              {visited(at()) ? text("Visited", "Visité") : text("Atlas", "Atlas")} ·{" "}
            </Show>
            {name(at())}
          </div>
          <h1 ref={heading} tabindex="-1">
            {text(...stop().title)}
          </h1>
          <p>{text(...stop().scene)}</p>
        </div>
        <Show
          when={live()}
          fallback={
            <div class="road-options">
              <button onClick={() => choose((at() + 7) % 8)}>
                <Icon name="back" size={16} />
                {text("Previous", "Précédent")}
              </button>
              <button onClick={() => choose((at() + 1) % 8)}>
                {text("Next", "Suivant")}
                <Icon name="arrow" size={16} />
              </button>
            </div>
          }
        >
          <Show
            when={at() === studio}
            fallback={
              <div class="road-options">
                <For each={shortcuts()}>
                  {(i) => (
                    <button data-go={i} onClick={() => choose(i)}>
                      <span>
                        {name(i)}
                        <small>{hint(i)}</small>
                      </span>
                      <Icon name="arrow" size={16} />
                    </button>
                  )}
                </For>
              </div>
            }
          >
            <button class="road-enter" data-crossing="enter" onClick={() => props.move("enter")}>
              <span>
                {text("Enter Studio Echo", "Entrer au Studio Echo")}
                <small>{reward()}</small>
              </span>
              <Icon name="arrow" />
            </button>
          </Show>
        </Show>
      </article>
    </section>
  )
}
