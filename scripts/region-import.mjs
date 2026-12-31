/**
 * Compile an offline map from the Overpass "out geom" response or equivalent
 * GeoJSON. See docs/campaign-region.md for the bounding box and exact query.
 * The SVG geometry is © OpenStreetMap contributors, ODbL 1.0.
 */
import { readFileSync, writeFileSync } from "node:fs"

const source = JSON.parse(readFileSync(process.argv[2], "utf8"))
const features =
  source.elements?.map(({ tags, geometry }) => ({
    properties: tags,
    geometry: { type: "LineString", coordinates: geometry.map(({ lon, lat }) => [lon, lat]) },
  })) ?? source.features

function project([lon, lat]) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) throw new Error("Missing coordinate")
  return [Math.round(((lon - 0.4) * 800) / 0.35), Math.round(((47.5 - lat) * 600) / 0.18)]
}
function distance([x, y], [a, b], [c, d]) {
  const dx = c - a,
    dy = d - b
  const p = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - a - p * dx, y - b - p * dy)
}
// Simplify to the map scale, preserving junctions and the end of each way.
function simplify(points, first, last, result) {
  let limit = 1,
    split = -1
  for (let i = first + 1; i < last; i++) {
    const d = distance(points[i], points[first], points[last])
    if (d > limit) {
      limit = d
      split = i
    }
  }
  if (split === -1) result.push(points[last])
  else {
    simplify(points, first, split, result)
    simplify(points, split, last, result)
  }
}
function path(points, closed) {
  const reduced = [points[0]]
  simplify(points, 0, points.length - 1, reduced)
  if (closed) reduced.pop()
  if (reduced.length < (closed ? 3 : 2)) return ""
  return "M" + reduced.map(([x, y]) => x + " " + y).join(" ") + (closed ? "Z" : "")
}
const wood = [],
  water = [],
  roads = [],
  lanes = [],
  streams = [],
  valleys = [],
  rivers = [],
  loire = []
for (const { properties: p, geometry: g } of features) {
  const coords = g.type === "Polygon" ? g.coordinates[0] : g.coordinates
  if (coords.length < 2) continue
  const points = coords.map(project)
  const closed = !p.highway && points[0][0] === points.at(-1)[0] && points[0][1] === points.at(-1)[1]
  if (closed) {
    let area = 0
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i],
        [u, v] = points[i - 1]
      area += x * v - u * y
    }
    const forest = p.natural === "wood" || p.landuse === "forest"
    if (Math.abs(area) > (forest ? 44 : 14)) (forest ? wood : water).push(path(points, true))
  } else if (p.highway) {
    const d = path(points, false)
    if (d && (points.length > 2 || distance(points[0], points.at(-1), points.at(-1)) >= 1))
      (p.highway === "tertiary" ? lanes : roads).push(d)
  } else if (p.waterway) {
    const d = path(points, false)
    if (p.name === "La Loire") loire.push(d)
    else if (p.name === "Le Cher") rivers.push(d)
    else if (["La Choisille", "La Bresme"].includes(p.name)) valleys.push(d)
    else if (points.length >= 3) streams.push(d)
  }
}
if (!loire.length || !roads.length || !wood.length)
  throw new Error("Expected Touraine rivers, roads and forest polygons")
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 800 600">
<title>Touraine · 0.40° to 0.75° E, 47.32° to 47.50° N</title>
<desc>Geometry © OpenStreetMap contributors, ODbL 1.0 · https://www.openstreetmap.org/copyright</desc>
<defs>
<radialGradient id="earth" cx=".49" cy=".52" r=".65">
 <stop stop-color="#cab982"/><stop offset=".67" stop-color="#b2a575"/><stop offset="1" stop-color="#796e4c"/>
</radialGradient>
<pattern id="trees" patternUnits="userSpaceOnUse" width="21" height="17">
 <rect width="21" height="17" fill="#586b4c"/>
 <g fill="#435a47" stroke="#859065" stroke-width=".8">
  <path d="M1 10 5 1 9 10 M12 14 16 6 20 14 M6 18 10 10 14 18"/>
 </g>
</pattern>
<pattern id="ruled" patternUnits="userSpaceOnUse" width="80" height="80">
 <path d="M80 0H0V80" stroke="#523922" stroke-opacity=".35" stroke-width="1" fill="none"/>
 <path d="M34 40H46M40 34V46" stroke="#523922" stroke-opacity=".3" fill="none"/>
</pattern>
<filter id="wash" x="0%" y="0%" width="100%" height="100%">
 <feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="5" seed="15" stitchTiles="stitch"/>
 <feColorMatrix type="saturate" values="0"/>
</filter>
<filter id="paper" x="0%" y="0%" width="100%" height="100%">
 <feTurbulence type="fractalNoise" baseFrequency=".56" numOctaves="3" seed="42"/>
 <feColorMatrix type="saturate" values="0"/>
</filter>
<path id="woods" d="${wood.join("")}"/>
<path id="arteries" d="${roads.join("")}"/>
<path id="valleys" d="${valleys.join("")}"/>
<path id="cher" d="${rivers.join("")}"/>
<path id="loire" d="${loire.join("")}"/>
</defs>
<rect width="800" height="600" fill="url(#earth)"/>
<g stroke-linejoin="round" stroke-linecap="round">
 <use href="#woods" fill="#485944" stroke="#808652" stroke-width="6" opacity=".55"/>
 <use href="#woods" fill="url(#trees)" stroke="#4c6145" stroke-width="1.5"/>
 <g fill="none">
  <path d="${lanes.join("")}" stroke="#714b35" stroke-width=".85" opacity=".63"/>
  <use href="#arteries" stroke="#614432" stroke-width="1.5" opacity=".8"/>
  <use href="#arteries" stroke="#f1ca8f" stroke-width=".6" opacity=".72"/>
  <path d="${streams.join("")}" stroke="#456c66" stroke-width="1.2" opacity=".72"/>
  <use href="#valleys" stroke="#386861" stroke-width="3"/>
  <use href="#valleys" stroke="#7ab5a5" stroke-width="1"/>
  <g stroke="#325953">
   <use href="#cher" stroke-width="6"/><use href="#loire" stroke-width="14"/>
  </g>
  <g stroke="#61978c">
   <use href="#cher" stroke-width="4"/><use href="#loire" stroke-width="11"/>
  </g>
  <path d="${water.join("")}" stroke="#335a56" fill="#609489" stroke-width=".7"/>
  <g stroke="#c3e6c6" stroke-dasharray="14 5 3 6" stroke-width=".9" opacity=".8">
    <use href="#cher"/><use href="#loire"/>
  </g>
 </g>
</g>
<rect width="800" height="600" fill="url(#ruled)"/>
<rect width="800" height="600" filter="url(#wash)" style="mix-blend-mode:overlay"/>
<rect width="800" height="600" filter="url(#paper)" style="mix-blend-mode:soft-light"/>
</svg>\n`
const output = new URL("../apps/add-rpg/src/browser/campaign/region-touraine.svg", import.meta.url)
writeFileSync(output, svg)
console.log(`${features.length} ways → ${svg.length} SVG characters`)
