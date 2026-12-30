import * as UI from "../design/elements"
// Quarter-pixel drawing space at the native 32 px scale. The silhouettes use
// a sunlit rim and a cool shadow cast toward the lower right, like the fields.
const light = "#fff0bc"
const chalk = "#f4d493"
const dusk = "#877083"
const ink = "#393549"
const slate = "#485173"
const blue = "#94adb9"
const tile = "#bd553d"
const rust = "#814241"
const ochre = "#ee9951"
const moss = "#93ac4d"
const pine = "#24534e"
const water = "#3186a0"
const shadeRock = "#636079"

function Wheel(p: { at: string; broken?: boolean }) {
  return (
    <UI.Layer transform={p.at} fill="none">
      <UI.Path d="M0 -23V23M-23 0H23M-16 16 16 -16M-16 -16 16 16" stroke={ink} stroke-width="5" />
      <UI.Path
        d={
          p.broken
            ? "M17 -15 7 -23 -9 -22 -21 -12 -23 4 -14 20 2 24 18 17 23 5"
            : "M22 -6 21 9 11 20 -4 23 -18 15 -23 1 -18 -14 -5 -23 12 -20Z"
        }
        stroke={ink}
        stroke-width="9"
      />
      <UI.Path d="M-21 7 -22 -3 -17 -14 -5 -22 8 -21M-4 0H3" stroke={ochre} stroke-width="5" />
    </UI.Layer>
  )
}

function Mill() {
  return (
    <>
      <UI.Path
        d="M-55 19 -46 13 -46 -13 -55 -13 -35 -45 6 -51 39 -22 31 -21 32 -9Q57 -6 57 19L50 35 33 46 -47 41Z"
        fill={slate}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path d="M-55 33 -14 28 20 38 56 34 32 48 -31 45Z" fill={water} />
      <UI.Path d="M-45 26 -45 -18 -23 -37 1 -16 -3 33Z" fill={chalk} />
      <UI.Path d="M-1 -17 29 -23 28 28 0 33Z" fill={dusk} />
      <UI.Path d="M-54 -14 -33 -44 6 -49 39 -21 0 -12 -26 -35 -43 -13Z" fill={rust} />
      <UI.Path d="M-31 -43 4 -49 34 -24 1 -19Z" fill={tile} />
      <UI.Path d="M-46 -25 -33 -44 4 -49 16 -39 -16 -34 -29 -38Z" fill={ochre} />
      <UI.Path d="M-35 28V4L-20 1V30ZM-31 -17H-21V-7H-31ZM-13 -6H-5V8H-13Z" fill={ink} />
      <Wheel at="translate(24 16) scale(1.12)" />
      <UI.Path d="M-52 36 -27 35M-9 40 14 42M32 36 49 33" stroke="#c7fff2" stroke-width="5" />
    </>
  )
}

function Chapel() {
  return (
    <>
      <UI.Path
        d="M-48 18 -38 -3 -43 -11 -28 -34 -22 -48V-57H-17V-44L1 -15 32 -14 53 13 46 15 45 34 -21 44 -42 35 -42 22Z"
        fill={slate}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path d="M-32 -50H-9" stroke={light} stroke-width="8" />
      <UI.Path d="M-30 -50H-10M-20 -58V-38" stroke={ink} stroke-width="4" />
      <UI.Path d="M-38 -8 -21 -12 -14 -9 -15 39 -39 33Z" fill={chalk} />
      <UI.Path d="M-14 -9 -4 -13 -3 33 -17 41Z" fill={dusk} />
      <UI.Path d="M-44 -9 -32 -23 -20 -45 -8 -24 4 -12 -17 -6Z" fill={ink} />
      <UI.Path d="M-38 -13 -28 -24 -20 -41 -23 -17 -16 -12Z" fill={blue} />
      <UI.Path d="M-34 34V22Q-27 4 -21 23V39ZM-34 7V0Q-28 -13 -23 1V8Z" fill={ink} />
      <UI.Path d="M-6 10 43 7 42 32 -6 37Z" fill={chalk} />
      <UI.Path d="M-7 -13 29 -14 51 12 -8 16Z" fill={slate} />
      <UI.Path d="M-6 -12 29 -14 39 -3 -4 0Z" fill={blue} />
      <UI.Path d="M3 32V22Q8 14 12 22V31ZM24 30V20Q29 13 33 20V29Z" fill={slate} />
      <UI.Path d="M-44 34 -29 37M-8 39 27 35" stroke={light} stroke-width="4" />
    </>
  )
}

function Manor() {
  return (
    <>
      <UI.Path
        d="M-51 26 -50 -9 -56 -12 -38 -47 -20 -21 -11 -31 15 -29 23 -21 36 -51 56 -14 50 -11 49 29 24 39 -25 36 -42 39Z"
        fill={slate}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path d="M-39 29 -32 -3 34 -4 39 32 8 38Z" fill={chalk} />
      <UI.Path d="M-29 -2 -12 -31 16 -29 29 1Z" fill={tile} />
      <UI.Path d="M-18 -14 -10 -27 14 -25 17 -18Z" fill={ochre} />
      <UI.Path d="M-9 36V22Q2 7 10 22V37ZM-6 2H5V12H-6Z" fill={ink} />
      <UI.Path d="M-12 -4 0 -16 10 -3Z" fill={light} />
      {[-1, 1].map((side) => (
        <UI.Layer transform={"scale(" + side + " 1)"}>
          <UI.Path d="M21 -11 48 -14 47 30 33 36 21 30Z" fill={light} />
          <UI.Path d="M34 -10 48 -14 46 30 34 35Z" fill={dusk} />
          <UI.Path d="M15 -8 25 -22 36 -48 47 -22 55 -12 35 -7Z" fill={ink} />
          <UI.Path d="M23 -14 35 -42 33 -21 39 -13Z" fill={blue} />
          <UI.Path d="M26 8V-1H32V7ZM27 30V19H33V31ZM12 14V3H18V14Z" fill={slate} />
        </UI.Layer>
      ))}
      <UI.Path d="M-55 31 -47 19 -37 24 -32 38 -51 37ZM33 38 34 27 46 16 56 26 52 35Z" fill={pine} />
    </>
  )
}

function Cottage() {
  return (
    <>
      <UI.Path
        d="M-56 4 -26 -32 7 -36 7 -48 20 -47 20 -34 54 -4 47 2 45 32 -12 43 -46 32 -46 8Z"
        fill={rust}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path d="M-44 29 -44 5 -25 -21 -7 5 -6 39Z" fill={light} />
      <UI.Path d="M-7 6 44 -3 43 30 -6 39Z" fill="#c69478" />
      <UI.Path d="M-55 3 -26 -33 15 -36 54 -4 -6 8 -25 -21 -44 6Z" fill={tile} />
      <UI.Path d="M-46 -4 -25 -32 14 -35 24 -26 -18 -21 -24 -27Z" fill={ochre} />
      <UI.Path d="M-5 3 46 -5M-31 0 -21 -1" stroke={rust} stroke-width="5" />
      <UI.Path d="M-35 33V11L-21 12V37ZM2 26V14L14 12V24ZM24 22V10L36 8V20Z" fill={slate} />
      <UI.Path d="M-55 30 -50 18 -40 20 -38 35ZM7 40 16 28 29 36 40 24 51 33 40 39Z" fill={pine} />
      <UI.Path d="M-52 25 -46 15 -39 22ZM18 30 23 27 31 32ZM35 31 44 20 51 28Z" fill={moss} />
    </>
  )
}

function Spring() {
  return (
    <>
      <UI.Path
        d="M-56 25 -38 10 -42 -10 -25 -24 -19 -39 5 -44 28 -36 32 -16 49 -6 43 10 55 25 31 43 -10 47 -48 38Z"
        stroke={light}
        stroke-width="7"
        fill={slate}
      />
      <UI.Path d="M-52 25 -17 10 24 13 52 25 26 41 -17 44 -48 35Z" fill={water} />
      <UI.Path d="M-39 26 -12 16 38 24 22 33 -19 36Z" fill="#7dddc9" />
      <UI.Path d="M-38 -5 -27 -22 -18 -38 6 -43 27 -34 14 -25 -16 -23 -26 -4Z" fill={blue} />
      <UI.Path
        d="M-38 -9 -29 -26 -22 -29 -12 -32 -25 -19 -26 -12ZM11 -29 25 -35 32 -14 44 -7 25 -3Z"
        fill={pine}
      />
      <UI.Path d="M-29 -21 -20 -39 6 -44 18 -37 3 -33 -15 -33ZM27 -10 40 -17 46 -3 35 -6Z" fill={moss} />
      <UI.Path d="M-10 -25 14 -25Q8 -3 21 18L4 29 -21 20Q-5 1 -10 -25Z" fill="#59bdd2" />
      <UI.Path
        d="M-8 -23 2 -24Q-2 2 2 10L-12 21 -20 16Q-5 4 -8 -23ZM7 -11 14 -3 15 8 20 15 11 12Z"
        fill="#c9fff0"
      />
      <UI.Path d="M-27 25 -13 22 -6 26M11 20 23 17M3 35 21 34" stroke={light} stroke-width="4" />
    </>
  )
}

function Wood() {
  return (
    <>
      <UI.Path
        d="M-55 26 -49 5 -54 0 -44 -14 -46 -20 -31 -43 -16 -18 -2 -55 20 -23 14 -20 27 -6 22 23 -10 39 -47 38Z"
        fill={pine}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path d="M-54 21 -39 -7 -50 -3 -30 -40 -31 -20 -38 -9 -32 -10 -41 17Z" fill={moss} />
      <UI.Path d="M-29 17 -16 -8 -21 -9 -2 -54 16 -24 11 -23 23 -4 17 -4 31 15Z" fill="#204854" />
      <UI.Path d="M-25 12 -13 -12 -20 -10 -2 -52 -6 -27 0 -23 -9 -16 -2 -12 -12 5Z" fill="#6c9852" />
      <UI.Path d="M-6 -5 1 -9 3 30 -5 32ZM-44 29 -39 15 -35 14 -36 31Z" fill="#623f3e" />
      <UI.Path
        d="M17 1Q7 -19 24 -25Q28 -39 45 -33Q58 -31 55 -12Q63 3 44 12L46 31 34 29 32 10 23 10Z"
        fill={pine}
        stroke={light}
        stroke-width="6"
      />
      <UI.Path d="M39 28 37 1 32 -5M36 8 45 -1" fill="none" stroke="#80523c" stroke-width="6" />
      <UI.Path d="M15 -12 23 -25 34 -33 49 -27 51 -17 40 -20 26 -8Z" fill={moss} />
      <UI.Path
        d="M-36 19 -6 10 21 10 25 20 47 28 47 39 14 51 -21 47Z"
        fill={rust}
        stroke={light}
        stroke-width="6"
      />
      <UI.Path d="M-30 20 -6 12 18 11 29 23 -2 32 -23 32ZM7 39 34 28 43 33 18 47Z" fill={ochre} />
      <UI.Path
        d="M-21 30 -6 25 3 36 -7 47 -19 43ZM-2 15 10 13 15 24 5 31 -4 25Z"
        fill={chalk}
        stroke={rust}
        stroke-width="4"
      />
    </>
  )
}

function Salvage() {
  return (
    <>
      <UI.Path
        d="M-53 -20 -34 -19 -45 -40 -31 -43 -21 -27 -1 -43 21 -34 26 -18 44 -25 39 -5 22 17 56 33 51 41 20 33 -2 31 -24 47 -45 39 -51 21 -42 8Z"
        fill={rust}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path
        d="M-41 -12 -44 -36 -35 -38 -24 -15 -19 -29 1 -42 18 -33 28 -12 42 -27 36 -2 10 15Z"
        fill={slate}
      />
      <UI.Path
        d="M-41 -38 -36 -40 -30 -21 -36 -23ZM-18 -26 0 -41 15 -31 9 -23 -6 -27 -12 -19ZM22 -11 42 -24 35 -7Z"
        fill={blue}
      />
      <UI.Path d="M-52 -20 20 -7 33 -12 18 20 -43 9Z" fill={ochre} />
      <UI.Path d="M-51 -19 12 -9M-47 -7 21 6M-32 -17 -30 11M5 -12 2 17" stroke={rust} stroke-width="4" />
      <UI.Path d="M-39 8 24 20 54 37M23 13 54 17" fill="none" stroke={ink} stroke-width="6" />
      <UI.Path d="M-47 20 -40 3 -23 -3 -5 6 -1 24 -12 41 -34 41Z" fill={chalk} />
      <Wheel at="translate(-24 20)" broken />
      <UI.Path d="M3 32 17 28 34 42 13 46Z" fill={blue} stroke={ink} stroke-width="4" />
      <UI.Path d="M2 32 17 30M44 17 54 18" stroke={light} stroke-width="4" />
    </>
  )
}

function Encounter() {
  return (
    <>
      <UI.Path
        d="M-51 29 -39 0 -36 -16 -44 -25 -36 -30 -26 -47 -6 -43 2 -25 -7 -20 -4 -4 8 14 2 33 -13 40 -37 36Z"
        fill={slate}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path d="M-36 -14 -15 -18 -8 3 -31 27 -49 29Z" fill="#286064" />
      <UI.Path d="M-43 16 -36 -7 -31 -9 -23 -3 -37 17Z" fill="#75ada1" />
      <UI.Path d="M-29 -26 -7 -25 -5 -14 -11 -14 -13 -7 -23 -10Z" fill={chalk} />
      <UI.Path d="M-45 -25 -34 -32 -25 -46 -10 -42 -7 -33 1 -28 -16 -24Z" fill={rust} />
      <UI.Path d="M-32 -36 -25 -45 -10 -42 -6 -34Z" fill={ochre} />
      <UI.Path d="M-16 -21 -13 -21 -13 -17 -17 -17Z" fill={ink} />
      <UI.Path d="M-33 -17 -12 -12 -5 -5 -16 0 -28 -9 -45 1Z" fill={tile} />
      <UI.Path d="M-36 28 -22 6 -3 11 3 30 -9 31 -14 20 -20 34Z" fill={ink} />
      <UI.Path d="M-19 0 -7 9 9 5" stroke={chalk} stroke-width="6" fill="none" />
      <UI.Path d="M8 39 49 21M13 21 48 40" stroke={light} stroke-width="11" />
      <UI.Path d="M8 39 49 21M13 21 48 40" stroke={rust} stroke-width="7" />
      <UI.Path
        d="M11 18Q5 6 20 -7L23 2Q35 -17 26 -31Q49 -18 42 2L50 -5Q59 13 40 25L22 27Z"
        fill="#de5027"
        stroke={light}
        stroke-width="5"
      />
      <UI.Path d="M21 19 29 4 33 11 39 -5 42 14 33 25Z" fill="#ffe36a" />
      <UI.Path d="M12 -18 14 -29M45 -28 49 -35" stroke={ochre} stroke-width="5" />
    </>
  )
}

function Vault() {
  return (
    <>
      <UI.Path
        d="M-56 30 -53 9 -44 -4 -43 -22 -26 -35 -8 -43 9 -39 20 -43 41 -27 45 -10 56 4 56 26 36 32 26 42 -25 42 -35 32Z"
        fill={pine}
        stroke={light}
        stroke-width="7"
      />
      <UI.Path
        d="M-52 14 -45 -10 -42 -23 -23 -35 -8 -41 18 -38 31 -28 1 -30 -30 -11 -36 7ZM38 -15 48 -7 54 11 45 8Z"
        fill={moss}
      />
      <UI.Path d="M-39 28 -37 -6 -22 -24 -4 -32 16 -28 33 -14 40 4 38 28Z" fill={shadeRock} />
      <UI.Path d="M-34 21 -33 -3 -22 -19 -4 -26 15 -23 28 -11 35 4 33 21Z" fill={chalk} />
      <UI.Path d="M-25 25V5Q-20 -15 -2 -17Q21 -17 25 6V25Z" fill="#252436" />
      <UI.Path
        d="M-11 -28 -7 -14 5 -14 10 -28ZM-38 2 -25 1 -24 9 -38 10ZM24 1 36 1 38 9 25 9Z"
        fill={light}
      />
      <UI.Path d="M-14 11H11M-21 19H17M-27 27H23M-33 36H28" stroke={dusk} stroke-width="7" />
      <UI.Path d="M-17 16 11 16M-26 24H16M-32 33H21" stroke={chalk} stroke-width="3" />
      <UI.Path d="M-6 -9 -2 -4 -6 1 -10 -4Z" fill="#ffa848" />
    </>
  )
}

const paintings = {
  mill: Mill,
  chapel: Chapel,
  manor: Manor,
  cottage: Cottage,
  spring: Spring,
  wood: Wood,
  salvage: Salvage,
  encounter: Encounter,
  vault: Vault,
}

export function LandmarkArt(p: { kind: string }) {
  return (
    <UI.Layer
      transform="scale(.25)"
      aria-hidden="true"
      pointer-events="none"
      stroke="none"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <UI.Path
        d="M-57 29 -36 17 10 10 45 18 60 33 47 42 54 48 16 54 -29 49 -51 38Z"
        fill="#313049"
        opacity=".52"
      />
      {paintings[p.kind as keyof typeof paintings]?.()}
    </UI.Layer>
  )
}
