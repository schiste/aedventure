import * as UI from "../design/elements"
// A little painting of the coat, scarf, satchel and brass lantern from
// the cave portrait. The same figure is used at both map scales.
export function Traveller() {
  return (
    <UI.Layer id="field-walker" stroke-linejoin="round" stroke-linecap="round">
      <UI.Gradient id="oiled-canvas" x1="0" x2="1" y1=".4" y2=".6">
        <UI.Stop stop-color="#904324" />
        <UI.Stop offset=".42" stop-color="#d37728" />
        <UI.Stop offset=".8" stop-color="#ffbf52" />
        <UI.Stop offset="1" stop-color="#a55219" />
      </UI.Gradient>
      <UI.Ellipse cx="-.3" rx="4.85" ry="1.25" cy="5.95" fill="#19282a" opacity=".56" />
      <UI.Layer stroke="#1b2725" stroke-width=".58">
        <UI.Layer class="stride-forward">
          <UI.Path fill="#42342e" d="M-1.6 1.8L-.5 2.4 -2.05 5.2 -1.5 5.9 -2.6 6.32 -3.55 5.65Z" />
          <UI.Path d="M-3.1 5.3L-2.1 5.1" stroke="#c0854b" stroke-width=".28" />
        </UI.Layer>
        <UI.Layer class="stride-back">
          <UI.Path fill="#38403b" d="M-.64 2L1.48 2.2 2.48 5 3.38 5.55 3.25 6.22 .97 6.08 .8 4.65Z" />
          <UI.Path d="M1.12 4.65L2.3 4.28" stroke="#cd894e" stroke-width=".38" />
        </UI.Layer>
        <UI.Path
          fill="url(#oiled-canvas)"
          d="M-1.87-2.68L1.4-2.03 2.45-.83 2.33 1.48 3.15 3.16 .38 2.85 -1.21 3.8 -4.48 3.25 -2.78 .1Z"
        />
        <UI.Path d="M-2.34 2.98L-1.33.51M-.68 2.31L.46 2" stroke="#ffe0a2" stroke-width=".35" />
        <UI.Path d="M.36-5.22L2.53-5.33 2.82-4.01 3.27-3.39 2.65-3.17 2.3-2.2 .1-2.18Z" fill="#f3c58b" />
        <UI.Path
          fill="#593626"
          d="M-1.75-2.49Q-2.47-3.54-1.87-5Q-2.08-6.02-.98-6.13Q-.35-7.06.49-6.55Q2.62-6.9 2.87-5.3L1.28-4.94 .63-3.81 .23-3.94 -.25-2.12Z"
        />
        <UI.Path d="M-1.43-4.74L-.98-5.57 .8-6.04M.5-5.16L1.7-5.6" stroke="#c98d5b" stroke-width=".35" />
        <UI.Path
          fill="#a7321f"
          d="M2.21-2.66Q-.26-2.28-1.85-3.49L-5.52-2.14 -6.73-2.6 -6.27-1.42Q-4.1-.6-2.63-1.92L1.41-.72 2.6-1.82Z"
        />
        <UI.Path d="M-.7-1.92L1.25-1.34M-5.6-1.56L-3.44-2.32" stroke="#fc9545" stroke-width=".35" />
        <UI.Path d="M-3.95-2.36Q-3.34-3.12-1.07-2.29L-.86.64 -2.1 1.49 -4.32 1.11Z" fill="#614433" />
        <UI.Path
          d="M-3.86-1.97L-1.45-1.48 -2.28-.62 -3.8-.79ZM-3.35.08L-2.84.63"
          stroke="#cb9c63"
          stroke-width=".38"
          fill="none"
        />
        <UI.Path d="M3.55-1.89L4.41 5.63" stroke="#422b1f" stroke-width=".6" />
        <UI.Path d="M3.49-1.8L4.01 1.91" stroke="#f2bc78" stroke-width=".24" />
        <UI.Path
          d="M.24-.58L1.08 1.21 3.91.91 3.86-.14 2.31-.04 1.51-1.05"
          fill="#d18435"
          stroke-width=".43"
        />
        <UI.Path d="M3.26.18L3.71.2" stroke="#ffe6aa" />
        <UI.Path
          d="M-3.75.1L-3.03.13 -2.99 1.2 -3.85 1.14Z"
          fill="#ffe490"
          stroke="#24332d"
          stroke-width=".24"
        />
      </UI.Layer>
    </UI.Layer>
  )
}
