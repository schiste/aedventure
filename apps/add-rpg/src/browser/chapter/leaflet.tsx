import { For } from "solid-js"
import { LEAFLET } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

// Two offset inks and an overprint. The house mark is a spinning disc
// trailing the three bands of colour across the top of the prospectus.
export function Prospectus() {
  return (
    <UI.Layer data-print="studio" lang="fr" font-family="Arial, Helvetica, sans-serif" fill="#163e47">
      <UI.Definitions>
        <UI.Pattern
          id="screen-print"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <UI.Circle r=".91" cx="2" cy="2" fill="#244844" />
        </UI.Pattern>
        <UI.Path id="flash" d="M0 -16Q2 -1 10 -1Q2 1 0 15Q-2 2 -11 1Q-2 0 0 -16Z" />
      </UI.Definitions>
      <UI.Layer transform="translate(69 68)">
        <UI.Circle r="48" fill="#d45736" transform="translate(2 2)" />
        <UI.Circle r="47" />
        <For each={[23, 29, 35, 41]}>
          {(r) => <UI.Circle r={r} fill="none" stroke="#f3dfae" stroke-width="1.8" />}
        </For>
        <UI.Circle r="16" fill="#e35432" />
        <UI.Circle r="4" fill="#ffeac1" />
        <UI.Path d="M-39 -22L-18 -9L-10 -18L-21 -39ZM39 22L18 9L10 18L21 39Z" fill="#faeac7" opacity=".39" />
        <UI.Stamp href="#flash" transform="translate(-28 -23)" fill="#fff1c8" />
        <UI.Stamp href="#flash" transform="translate(30 21) scale(.6)" fill="#fff1c8" />
      </UI.Layer>
      <UI.Layer font-weight="1000" font-size="70" letter-spacing="-5" transform="skewX(-10)">
        <UI.Lettering x="138" y="78" textLength="237" lengthAdjust="spacingAndGlyphs">
          STUDIO
        </UI.Lettering>
        <UI.Lettering x="385" y="78" textLength="204" lengthAdjust="spacingAndGlyphs" fill="#c5432d">
          ECHO
        </UI.Lettering>
      </UI.Layer>
      <UI.Path d="M112 87H581V92H109Z" />
      <UI.Path d="M107 94H581V99H102Z" fill="#cc4e30" />
      <UI.Path d="M100 101H581V106H94Z" fill="#e19c31" />
      <UI.Lettering
        x="28"
        y="128"
        font-size="17"
        font-weight="bold"
        letter-spacing="2"
        textLength="546"
        lengthAdjust="spacingAndGlyphs"
      >
        ENREGISTREMENT • MIXAGE • TOURAINE / DEPUIS 1987
      </UI.Lettering>
      <UI.Layer transform="translate(0 561)">
        <UI.Path d="M10 0H590" stroke="#20494b" stroke-dasharray="6 5" stroke-width="2" />
        <UI.Rect x="20" y="12" width="181" height="80" fill="#c74229" />
        <UI.Rect x="20" y="12" width="181" height="80" fill="url(#screen-print)" opacity=".42" />
        <UI.Layer fill="#fdf1ca" text-anchor="middle" font-weight="900">
          <UI.Lettering x="110" y="62" font-size="53" letter-spacing="-3">
            −20 %
          </UI.Lettering>
          <UI.Lettering x="110" y="83" font-size="15" letter-spacing="2">
            1ʳᵉ SESSION
          </UI.Lettering>
        </UI.Layer>
        <UI.Lettering x="216" y="31" font-size="16" letter-spacing="1.2" font-weight="bold">
          BON DE RÉSERVATION
        </UI.Lettering>
        <UI.Lettering x="579" y="31" text-anchor="end" font-family="monospace" font-size="17" fill="#a53422">
          N° 01487
        </UI.Lettering>
        <UI.Path d="M216 39H578M216 90H578" stroke="#163e47" stroke-width="1.5" />
        <UI.Lettering x="218" y="61" font-size="16">
          Signature du client
        </UI.Lettering>
      </UI.Layer>
    </UI.Layer>
  )
}

// All annotations are in the same print coordinate system as the route.
// Never derive a rumoured booking, a tent or new sight from the actual game.
export function Marginalia(p: { fr: boolean }) {
  const t = (pair: readonly [string, string]) => pair[p.fr ? 1 : 0]
  return (
    <UI.Layer
      data-hand="kaylee"
      font-family="Caveat, cursive"
      font-weight="600"
      font-size="29"
      fill="#173785"
    >
      <UI.Layer transform="translate(31 200) rotate(-6)">
        <UI.Lettering font-size="46" textLength="282" lengthAdjust="spacingAndGlyphs">
          {LEAFLET.band}
        </UI.Lettering>
        <UI.Layer
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke="#1b3487"
          fill="none"
          stroke-width="2.8"
        >
          <UI.Path d="M3 11Q185 3 268 10Q170 9 81 17M291 -12l12 -17 -2 14 13 -5 -18 23 3 -17z" />
          <UI.Path d="M95 26l-9 10 5 19q17 16 31 -2l4 -21 -7 -8 -9 3 -7 -6 -3 6ZM128 32l14 -7 17 6 6 12 -5 16 -14 5 -11 -7 -4 -21M92 37q12 4 29 -2M134 39l26 3M103 44l-2 9M110 44l-2 10M145 51l9 1M71 29l-4 -9M74 47l-12 3M166 23l8 -9" />
          <UI.Path d="M6 48Q-13 22 5 32Q24 15 6 48ZM43 40Q25 23 40 27Q56 16 43 40Z" stroke="#be274c" />
          <UI.Path
            d="M185 16Q162 39 186 59Q222 79 272 63Q307 49 286 29Q271 13 218 16Q180 17 173 38M188 68Q229 80 265 67"
            stroke="#b62646"
            stroke-width="3.6"
          />
        </UI.Layer>
        <UI.Lettering x="190" y="54" font-size="34" textLength="87" lengthAdjust="spacingAndGlyphs">
          {t(LEAFLET.rumour)}
        </UI.Lettering>
        <UI.Lettering x="130" y="94" font-size="26">
          {t(LEAFLET.source)}
        </UI.Lettering>
        <UI.Stamp href="#flash" transform="translate(26 33) scale(.65)" />
      </UI.Layer>
      <UI.Layer transform="translate(405 371) rotate(5)">
        <UI.Lettering textLength="157" lengthAdjust="spacingAndGlyphs">
          {t(LEAFLET.tent)}
        </UI.Lettering>
        <UI.Layer
          fill="none"
          stroke="#14348a"
          stroke-width="2.7"
          stroke-linejoin="round"
          stroke-linecap="round"
        >
          <UI.Path d="M122 8Q147 34 107 49L111 37M107 49L122 49" />
          <UI.Path d="M25 14L-2 61L49 56L21 10M12 59L24 36L35 55M22 18L66 8L96 48L49 56M26 21L66 12L75 24M56 59L104 52M6 67L40 63M8 23L-6 39M7 23L-4 19M11 18L10 11M94 41L105 43M63 16l2 9M60 26l8 -2" />
          <UI.Path
            d="M-6 55C-75 87 -177 79 -220 101Q-268 119 -295 79L-296 96M-295 79L-277 86"
            stroke-dasharray="40 3 9 3"
          />
        </UI.Layer>
      </UI.Layer>
      <UI.Layer
        transform="translate(166 494) rotate(-5) scale(1.09 .8)"
        stroke="#af2140"
        stroke-width="3.5"
        stroke-linecap="round"
        fill="none"
      >
        <UI.Path d="M-6 6C-92 -28 -159 13 -130 51C-98 92 25 59 12 22C1 -6 -97 -14 -133 29M-124 60Q-97 83 -29 60" />
      </UI.Layer>
      <UI.Layer transform="translate(216 484) rotate(-3)" font-size="30">
        <UI.Lettering x="0" y="0">
          {t(LEAFLET.plan)}
        </UI.Lettering>
        <UI.Lettering x="3" y="34" textLength="310" lengthAdjust="spacingAndGlyphs">
          {t(LEAFLET.alibi)}
        </UI.Lettering>
        <UI.Lettering x="358" y="67" text-anchor="end" font-size="25">
          — K.J. Lindquist
        </UI.Lettering>
        <UI.Path d="M193 43l120 -9 -86 12" stroke="#173785" stroke-width="2" fill="none" />
      </UI.Layer>
      <UI.Layer stroke="#b8204d" stroke-width="2.8" stroke-linecap="round" fill="none">
        <UI.Path d="M216 618L353 625L223 621L349 613M543 630Q512 601 539 611Q557 591 543 630Z" />
      </UI.Layer>
      <UI.Lettering transform="translate(349 645) rotate(-4)" fill="#a82046" font-size="30">
        {t(LEAFLET.autograph)}
      </UI.Lettering>
    </UI.Layer>
  )
}
