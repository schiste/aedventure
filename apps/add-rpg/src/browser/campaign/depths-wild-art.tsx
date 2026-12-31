import { For } from "solid-js"
import type { WildFamily, Wilderness } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

// Silhouette and incised lines for each country on a common 336 × 90 plate.
const marks: Record<WildFamily, [string, string]> = {
  burrow: [
    "M0 64Q55 48 124 69Q208 58 243 64L257 51Q260 46 264 51Q257 21 266 36L269 48Q270 28 274 34L273 52 280 59 274 63Q283 64 295 62L336 58V90H0Z",
    "M15 81 108 66M48 87 121 66M113 88 134 67M163 87 147 67M221 86 165 66M288 85 183 66M272 55H274M251 61 258 55M8 57V40M6 48 17 45M65 55 63 43M56 49 67 48",
  ],
  roots: [
    "M0 0H120L86 13 61 17 65 34Q66 66 137 65L113 69Q270 57 272 41L268 16 237 8 230 0H336V90H0ZM122 71Q155 35 196 70Z",
    "M8 13Q58 27 38 51T96 75M46 1Q58 64 78 63M315 7Q275 23 301 48T244 75M276 3 254 30 242 26M142 66Q159 45 191 68M148 68Q155 56 160 60M39 72 51 77 17 72",
  ],
  pipes: [
    "M0 50H23V32H29V24H32V30H55V41H69V21H76V18H85V23H99V56H108V40L123 32 141 41V68H205L239 61 261 39H295V26H318V20H321V32H336V90H0Z",
    "M4 57H92Q100 57 100 66V87M4 62H91Q96 62 96 66V87M83 29H91V34H83ZM83 40H91V45H83ZM291 50Q254 49 253 87M292 43Q247 44 247 87M281 49V38M271 50V40M257 65 244 55M177 73 195 73",
  ],
  quarry: [
    "M0 0H35L62 13 79 31 130 40 122 51 146 67 203 71 242 50 259 54 278 38 290 33 303 12 336 3V90H0Z",
    "M6 17 59 30 67 49 95 59M10 38 44 46 65 64 82 66M149 74 105 63 82 44M333 19 296 35 283 58 258 62M243 72 298 53 307 41 331 35M142 17Q149 14 153 21Q158 14 163 16M183 22 187 26 194 23",
  ],
  reed: [
    "M0 49 39 63 73 65 90 44 88 67Q184 84 292 69L293 53 297 64 314 46 319 51 336 41V90H0ZM53 45Q48 19 54 23L59 43ZM261 58Q266 31 271 37L268 60Z",
    "M60 75 55 41M32 73 29 34M50 70 40 41M85 76 101 53M79 76 72 33M261 73 265 48M309 68 305 31M275 75 300 25M122 80Q149 76 189 80T249 78M127 68H156",
  ],
  cove: [
    "M0 20 60 17 108 32 116 48 149 60 130 69 189 79 230 82 271 72 283 50 294 52 312 37 336 32V90H0Z",
    "M0 29 72 32 92 64 124 75M8 44 50 46 63 72M278 81 290 64 319 46M293 84 314 59 334 53M154 70H183M196 68H241M221 75H261M210 60H243M221 54H240M272 63H298M270 67H296M265 71H290",
  ],
  press: [
    "M0 69Q22 63 95 65V30H80V23H202V29H187V70L244 68 336 55V90H0ZM106 30V67H122V47H154V30ZM168 30V66H178V30Z",
    "M91 28H186M101 35V61M127 54H151M127 59H151M127 64H151M157 39H168M157 44H168M157 49H168M4 75 84 54M10 45 80 50M271 47 271 73M318 32V64M240 61Q254 51 273 53L336 42",
  ],
  ferry: [
    "M0 50 46 53V17H55V52H129V60H97V81L125 87H0ZM182 64Q209 72 253 62L243 74H191ZM336 89H273L280 76 313 68 328 35 336 26Z",
    "M8 49H139M14 58H101M22 62 42 79 66 62M84 60V79M47 25Q141 80 197 65M166 78H222M181 82H204M233 77H255M181 62 225 68 237 55M49 8 48 46",
  ],
  span: [
    "M0 19H336V76L287 67H271C219 -1 109 1 77 74L45 80H0ZM0 78Q67 96 109 75L89 90H0ZM336 69 274 80 243 90H336Z",
    "M0 23H125M4 28H102M53 73C102 -7 232 -3 279 69M77 46 99 68M94 26 119 51M249 24 231 43M266 45 248 58M221 21H328M250 27H336M158 80H193M104 85H151",
  ],
  relay: [
    "M0 58 32 56V33L83 9 123 26 114 28V62H194L209 63 289 53 334 55V90H0ZM51 62V35H92V62ZM241 24H284L299 31 284 38H241ZM260 38H265V67H260Z",
    "M0 81 145 65 190 64M51 79 130 70M100 85 175 70M174 87 196 70M286 85 211 69M16 33 84 13 118 26M41 39V61M106 36V62M250 31H282",
  ],
}

export function WildEtching(p: { site: Wilderness }) {
  const plate = () => marks[p.site.family]
  const y = () => 19 + (p.site.at % 16)
  return (
    <UI.Drawing class="depths-print wild-plate" viewBox="0 0 336 90" aria-hidden="true">
      <UI.Definitions>
        <UI.Gradient id="wild-dusk" x1="0%" x2="0%" y1="0%" y2="100%">
          <UI.Stop offset="0%" stop-color="var(--tone-night)" />
          <UI.Stop offset="67%" stop-color="currentColor" />
          <UI.Stop offset="100%" stop-color="var(--tone-umber)" />
        </UI.Gradient>
      </UI.Definitions>
      <UI.Rect width="336" height="90" fill="url(#wild-dusk)" />
      <UI.Circle cx={198 + (p.site.at % 40)} cy={y()} r="18" fill="var(--tone-butter)" opacity=".86" />
      <UI.Path
        d="M0 35Q49 21 89 47T158 51Q185 40 206 54T259 45Q287 30 336 45V90H0Z"
        fill="var(--tone-slate)"
        opacity=".3"
      />
      <UI.Path
        d="M0 58Q77 39 104 56T170 60Q199 48 243 64L336 55V90H0Z"
        fill="var(--tone-night)"
        opacity=".56"
      />
      <UI.Layer stroke-width=".8" stroke="var(--tone-wheat)" opacity=".47">
        <For each={Array.from({ length: 16 }, (_, i) => i)}>
          {(i) => (
            <UI.Line
              x1={(i * 59 + p.site.at) % 280}
              x2={((i * 59 + p.site.at) % 280) + 16 + ((i * 7) % 44)}
              y1={6 + i * 3}
              y2={6 + i * 3}
            />
          )}
        </For>
      </UI.Layer>
      <UI.Path fill-rule="evenodd" d={plate()[0]} fill="var(--tone-night)" />
      <UI.Path d={plate()[1]} stroke="var(--tone-sand)" fill="none" stroke-width="1.25" opacity=".8" />
      <UI.Path
        d="M2 80V2H323M5 64V5H58M334 11V88H15M331 36V85H283"
        stroke="var(--tone-wheat)"
        fill="none"
        opacity=".57"
      />
    </UI.Drawing>
  )
}
