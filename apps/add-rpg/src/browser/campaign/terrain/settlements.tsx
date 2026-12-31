import * as UI from "../design/elements"
import { Show } from "solid-js"

// Miniatures for the authored stops. Buildings are imagined after the Silence.
// The silhouettes draw on the commune landmarks and the discoveries in REGION_PLACES.
// One drawing unit is 1/200 of the distance between two neighbouring hex centres.
const ink = "#343044"
const shade = "#837389"
const chalk = "#ffe6b4"
const sun = "#fff4cd"
const slate = "#414967"
const blue = "#7c99b1"
const clay = "#c76645"
const peach = "#f4a962"

function Cottage(p: { at: string; tiles?: boolean }) {
  return (
    <UI.Layer transform={p.at}>
      <UI.Path
        d="M-25 16 -24 -4 -10 -19 20 -15 25 -2 23 14 -11 21Z"
        fill={chalk}
        stroke={ink}
        stroke-width="4"
      />
      <UI.Path d="M-3 -3 24 -5 22 13 -4 19Z" fill={shade} />
      <UI.Path
        d="M-31 -2 -13 -24 14 -26 30 -5 -1 0 -13 -17 -23 -3Z"
        fill={p.tiles ? clay : slate}
        stroke={ink}
        stroke-width="3"
      />
      <UI.Path d="M-13 -23 13 -26 20 -17 -8 -15Z" fill={p.tiles ? peach : blue} />
      <UI.Path d="M-26 -7 -12 -24 10 -25" fill="none" stroke={sun} stroke-width="3" />
      <UI.Path d="M-19 18 -18 6 -10 5 -9 19Z" fill={ink} />
      <UI.Path d="M1 4 7 3 6 11 1 11ZM13 2 19 1 18 9 14 9Z" fill="currentColor" />
    </UI.Layer>
  )
}

function Orchard() {
  return (
    <>
      <Cottage at="translate(9 -6) scale(1.37)" tiles />
      <UI.Path d="M-42 26 -41 -5 -33 -4 -30 24M34 22 35 1 40 1 39 21" fill={ink} />
      <UI.Path
        d="M-55 -4Q-59 -23 -48 -22Q-42 -46 -27 -36Q-12 -35 -17 -18Q-1 -5 -21 4L-43 7ZM24 3Q19 -7 28 -14Q32 -31 45 -22L53 -10Q60 8 39 10Z"
        fill="#355650"
        stroke="#293c45"
        stroke-width="4"
      />
      <UI.Path
        d="M-53 -6Q-55 -21 -46 -20L-41 -32 -28 -34 -22 -23 -30 -18 -33 -4ZM26 -4 34 -20 45 -17 40 -9Z"
        fill="#9caf57"
      />
      <UI.Path
        d="M-51 -12 -45 -19 -39 -16 -42 -9ZM-37 -29 -30 -31 -29 -25 -36 -23ZM-26 -8 -21 -10 -19 -3 -27 0ZM32 -11 38 -13 40 -6 33 -4Z"
        fill="#ffcf66"
      />
      <Cottage at="translate(2 18) scale(.81)" />
    </>
  )
}

// The tall Roman brick pile above Cinq-Mars has four pinnacles.
function Pile() {
  return (
    <>
      <Cottage at="translate(30 6) scale(.8)" />
      <UI.Path
        d="M-33 23 -27 13 -26 -42 -28 -52 -20 -56 -17 -45 -11 -46 -9 -60 -3 -59 -1 -48 7 -46 11 -58 17 -54 14 -41 15 13 22 24 -14 33Z"
        fill={clay}
        stroke={ink}
        stroke-width="4"
      />
      <UI.Path d="M-24 -44 -7 -40 -8 19 -24 15Z" fill={peach} />
      <UI.Path d="M-5 -39 13 -43 14 15 -6 20Z" fill="#813d48" />
      <UI.Path
        d="M-27 -44 -6 -40 13 -44M-25 -27 -6 -23 11 -27M-27 12 -5 17 12 13"
        fill="none"
        stroke={chalk}
        stroke-width="4"
      />
      <UI.Path d="M-21 -15 -14 -14 -14 2 -21 0ZM-1 -12 7 -15 8 1 -1 4Z" fill={ink} />
      <Cottage at="translate(-32 17) scale(.73)" />
    </>
  )
}

function Turret(p: { at: string }) {
  return (
    <UI.Layer transform={p.at}>
      <UI.Path d="M-12 20 -13 -14 12 -17 12 18 4 23 -6 23Z" fill={chalk} stroke={ink} stroke-width="4" />
      <UI.Path d="M2 -15 11 -17 10 18 3 21Z" fill={shade} />
      <UI.Path
        d="M-18 -14 -9 -26 -1 -54 9 -26 17 -16 7 -11 -9 -11Z"
        fill={slate}
        stroke={ink}
        stroke-width="4"
      />
      <UI.Path d="M-14 -16 -2 -46 -5 -25 0 -16Z" fill={blue} />
      <UI.Path d="M-7 0 -1 -2 -1 8 -7 9Z" fill={ink} />
    </UI.Layer>
  )
}

// Luynes château. Two slate caps leave a bright notch against the woods.
function Chateau() {
  return (
    <>
      <UI.Path
        d="M-32 19 -30 -19 -18 -37 18 -34 32 -18 32 19 12 27Z"
        fill={chalk}
        stroke={ink}
        stroke-width="4"
      />
      <UI.Path d="M-31 -16 -19 -37 18 -34 30 -17 12 -11Z" fill={slate} />
      <UI.Path d="M-25 -21 -18 -33 17 -31 23 -24Z" fill={blue} />
      <UI.Path d="M-18 -10 -12 -9 -12 0 -18 -1ZM-5 -8 1 -7 1 1 -5 0ZM7 -7 13 -6 13 2 7 1Z" fill={ink} />
      <UI.Path d="M-9 24V14Q0 -1 9 13V25Z" fill={ink} />
      <Turret at="translate(-33 -2) scale(.94)" />
      <Turret at="translate(29 4) scale(1.09)" />
    </>
  )
}

function Rooftops() {
  return (
    <>
      <Cottage at="translate(-19 -15) scale(1.03)" />
      <Cottage at="translate(24 -8) scale(.97)" tiles />
      <Cottage at="translate(-30 12) scale(.9)" tiles />
      <Cottage at="translate(9 9) scale(1.15)" />
      <UI.Path d="M-11 -9 10 -13M-7 -4 16 -8M20 -24 33 -26" stroke={sun} stroke-width="3" />
    </>
  )
}

function Watermill() {
  return (
    <>
      <UI.Path d="M-54 21 9 16 59 22 53 31 -15 36 -55 32Z" fill="#487a92" />
      <UI.Path d="M-44 27 -18 25M-11 30 5 29M29 27 48 26" stroke="#bce6cf" stroke-width="4" />
      <Cottage at="translate(-10 -10) scale(1.42)" tiles />
      <UI.Path
        d="M23 7V-14M23 7 38 -8M23 7H45M23 7 38 22M23 7V28M23 7 8 22M23 7H2M23 7 8 -8"
        fill="none"
        stroke={ink}
        stroke-width="6"
      />
      <UI.Path
        d="M44 7 40 20 29 28 17 28 6 20 1 7 5 -6 17 -14 30 -14 40 -5Z"
        fill="none"
        stroke={ink}
        stroke-width="8"
      />
      <UI.Path d="M3 9 6 -6 18 -14 30 -14 39 -5M17 7H29" fill="none" stroke={peach} stroke-width="4" />
    </>
  )
}

function Ferry() {
  return (
    <>
      <UI.Path d="M-58 18 -25 12 51 9 60 17 27 29 -41 34Z" fill="#416989" />
      <UI.Path d="M-54 23 -27 21M-17 28 21 25M35 21 55 18" stroke="#9cd6dc" stroke-width="4" />
      <UI.Path d="M-8 9 -7 -53M-40 5 -7 -44 39 3" fill="none" stroke={ink} stroke-width="4" />
      <UI.Path d="M-4 -47Q25 -35 37 -7L28 -3 0 1Z" fill={sun} stroke={ink} stroke-width="4" />
      <UI.Path d="M-2 -40 19 -24 26 -9 6 -6Z" fill="#e1ae78" />
      <UI.Path d="M-15 -28 -12 0 -38 3Z" fill={chalk} stroke={ink} stroke-width="3" />
      <UI.Path d="M-48 5Q-4 12 48 2L33 17 -29 21Z" fill="#753e44" stroke={ink} stroke-width="4" />
      <UI.Path d="M-44 6Q-13 12 43 4" fill="none" stroke={peach} stroke-width="5" />
    </>
  )
}

function Belfry() {
  return (
    <>
      <Cottage at="translate(18 -1) scale(1.25)" tiles />
      <UI.Path d="M-31 22 -32 -22 -10 -41 2 -21 3 23 -14 29Z" fill={chalk} stroke={ink} stroke-width="4" />
      <UI.Path
        d="M-43 -17 -28 -30 -17 -58 -4 -30 9 -19 -14 -12Z"
        fill={slate}
        stroke={ink}
        stroke-width="4"
      />
      <UI.Path d="M-35 -19 -24 -29 -17 -49 -16 -28 -22 -16Z" fill={blue} />
      <UI.Path d="M-27 12V-3Q-16 -21 -5 -3V14Z" fill={ink} />
      <UI.Path d="M-24 8 -21 2Q-17 -12 -12 2L-8 9 -14 10 -17 14 -19 10Z" fill="#f3b35b" />
      <UI.Path d="M-24 23V19Q-17 12 -13 20V26Z" fill={shade} />
    </>
  )
}

function Windmill() {
  return (
    <>
      <Cottage at="translate(-30 8) scale(.81)" tiles />
      <UI.Path d="M-12 21 -4 -28 24 -29 35 22 13 30Z" fill={chalk} stroke={ink} stroke-width="4" />
      <UI.Path d="M13 -19 23 -27 32 20 15 27Z" fill={shade} />
      <UI.Path d="M-13 -22 8 -47 31 -21 14 -17Z" fill={clay} stroke={ink} stroke-width="4" />
      <UI.Path d="M-1 24V15Q5 7 10 15V26Z" fill={ink} />
      <UI.Layer transform="translate(8 -15) rotate(34)">
        {[0, 90, 180, 270].map((angle) => (
          <UI.Path
            transform={"rotate(" + angle + ")"}
            d="M0 1V-47H-11V-19H-3L-2 0Z"
            fill={sun}
            stroke={ink}
            stroke-width="3.5"
          />
        ))}
      </UI.Layer>
    </>
  )
}

const villages = [null, null, Orchard, Pile, Chateau, Rooftops, Watermill, null, Ferry, Belfry, Windmill]

export function Settlement(p: {
  site: number
  name: string
  holder: string
  charted: boolean
  reachable: boolean
  selected: boolean
  px: number
  overview: boolean
}) {
  const Village = villages[p.site]
  if (!Village) return null
  const banner = () => p.holder === "rebel" || p.holder === "ally" || p.holder === "relay"
  return (
    <UI.Layer pointer-events="none" aria-hidden="true" data-settlement={p.site}>
      <UI.Layer
        transform={p.overview ? "scale(.078)" : p.selected ? "scale(.108)" : "scale(.1)"}
        color={p.reachable && p.charted ? "#ffe37d" : "#342e43"}
        stroke-linejoin="round"
        stroke-linecap="round"
      >
        <UI.Path
          d="M-54 15 -31 0 37 -1 67 18 46 27 52 31 16 37 -18 33 -48 28Z"
          fill="#343050"
          opacity=".58"
        />
        <UI.Path d="M-55 18 -32 10 42 13 34 22 12 30 -17 27Z" fill="#bba570" />
        <UI.Path d="M-49 26 -23 29M-3 32 9 33M30 29 39 25" stroke="#f8d195" stroke-width="3" />
        <Village />
        <Show when={banner()}>
          <UI.Layer transform="translate(42 -14)" stroke={ink} stroke-width="4">
            <UI.Path d="M0 18V-44" fill="none" />
            <UI.Path
              d={
                p.holder === "rebel"
                  ? "M0 -43 31 -45 22 -31 28 -22 0 -25Z"
                  : p.holder === "ally"
                    ? "M0 -43 34 -32 0 -20Z"
                    : "M0 -43 28 -43 28 -22 0 -22Z"
              }
              fill={p.holder === "rebel" ? "#ff734d" : p.holder === "ally" ? "#d8bcff" : "#80e9c2"}
            />
          </UI.Layer>
        </Show>
      </UI.Layer>
      <Show when={!p.selected && !p.overview && p.px >= 121}>
        <UI.Lettering class="field-place" transform={"translate(0 6.8) scale(" + 18 / p.px + ")"}>
          {p.name}
        </UI.Lettering>
      </Show>
    </UI.Layer>
  )
}

// A water cooperative. Keep the centre of the hex free when the Hero visits.
export function Waterside(p:{name:string;px:number;hero:boolean}){
  return <UI.Layer pointer-events="none" data-community-pin="" transform={p.hero?"translate(-5 -3)":"translate(0 -1)"}>
    <UI.Description>{p.name}</UI.Description>
    <UI.Layer transform="scale(.106)" stroke-linecap="round" stroke-linejoin="round" color={sun}>
      <UI.Path d="M-61 16Q-15 -6 52 4L60 23Q12 49 -52 28Z" fill={shade} opacity=".7"/>
      <UI.Path d="M-55 14Q-20 1 54 11L43 31L-33 29Z" fill={chalk}/>
      <Cottage at="translate(-29 -8) scale(.8)" tiles/>
      <Watermill/>
      <UI.Path d="M-58 21Q-30 14 -9 24T54 19M-42 29Q-13 25 0 32T41 28" stroke={blue} stroke-width="5" fill="none"/>
      <UI.Path d="M-41 22L-22 21M20 27L35 25" stroke={sun} stroke-width="3"/>
    </UI.Layer>
    <Show when={p.px>=120 && !p.hero}>
      <UI.Lettering class="field-place" transform={"translate(0 7) scale("+17/p.px+")"}>{p.name}</UI.Lettering>
    </Show>
  </UI.Layer>
}
