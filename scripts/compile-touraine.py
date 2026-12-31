"""Compile the two Touraine downloads into a self-contained ODbL geographical layer.

python3 scripts/compile-touraine.py CACHE_ROOT
Needs Shapely 2.x and the osm/ and places/ subdirectories documented in
docs/living-touraine.md. No network, tile server, or simulation dependencies.
"""
import argparse
import gzip
import json
from collections import Counter
from math import hypot, sqrt
from pathlib import Path

import shapely as geo

PITCH = 3000
LOCAL = PITCH // 6
RADIUS = 6
LAT, LON = 47.4436697, 0.4991485
METRES_EAST, METRES_NORTH = 75300, 111300
STUDIO_Y = 3 * sqrt(3) / 2 * PITCH
OUT = Path(__file__).resolve().parents[1] / "apps/add-rpg/src/browser/campaign/terrain/touraine.geo.gz"

# Metres in the browser's east / south coordinate frame. The existing
# campaign places the Pernay administrative centre on the Studio cell.
def xy(p):
    return ((p["lon"] - LON) * METRES_EAST + 1.5 * PITCH,
            (LAT - p["lat"]) * METRES_NORTH + STUDIO_Y)


def footprint(x, y, pitch):
    a, b = pitch / 2, pitch / sqrt(3)
    return geo.Polygon([(x+a,y-b/2), (x+a,y+b/2), (x,y+b), (x-a,y+b/2), (x-a,y-b/2), (x,y-b)])


def cells():
    for q in range(-RADIUS, RADIUS + 1):
        for r in range(-RADIUS, RADIUS + 1):
            if abs(q+r) <= RADIUS:
                x, y = PITCH*(q+r/2), PITCH*r*sqrt(3)/2
                yield f"{q},{r}", x, y, footprint(x, y, PITCH)


def children(x, y, parent):
    # Shift a half pitch to get six, not seven, centres on the equator.
    # Return clipped boundary pieces as well so no land or water disappears.
    for row in range(-4, 5):
        for col in range(-3, 4):
            u = x + (col + (0 if row % 2 else .5)) * LOCAL
            v = y + row * LOCAL * sqrt(3)/2
            tile = footprint(u, v, LOCAL).intersection(parent)
            if tile.area > 1:
                yield col, row, tile


def parts(g, kind):
    if g.is_empty:
        return
    if isinstance(g, kind):
        yield g
    elif hasattr(g, "geoms"):
        for piece in g.geoms:
            yield from parts(piece, kind)


def rings(ways, relation_id):
    # OSM members can share segments or touch midway along a line (e.g.
    # forest 282360). Split at every junction before forming closed faces.
    lines = [[xy(p) for p in way["geometry"]] for way in ways]
    if not lines:
        return geo.Polygon()
    network = geo.node(geo.MultiLineString(lines))
    faces, cuts, dangles, invalid = geo.polygonize_full(geo.get_parts(network))
    if faces.is_empty or not (cuts.is_empty and dangles.is_empty and invalid.is_empty):
        raise ValueError(f"Incomplete polygon in OSM relation {relation_id}")
    return geo.union_all(geo.get_parts(faces))


def polygons(elements, extent, previous_relations=()):
    """Assemble outer/inner rings by role. Avoid refilling islands with member ways."""
    used = set()
    shapes = []
    for rel in elements:
        if rel["type"] != "relation":
            continue
        # Two ponds in forest 9289044 are inner *relations*, not ways.
        # Their complete geometry already enters via the water layer and
        # is subtracted through occupied. Never silently fill unknown holes.
        for member in rel["members"]:
            if member["type"] == "relation" and not (
                member["role"] == "inner" and member["ref"] in previous_relations
            ):
                raise ValueError(f"Unresolved relation {member['ref']} inside {rel['id']}")
        members = [w for w in rel["members"] if w["type"] == "way"]
        outer = rings((w for w in members if w["role"] in ("outer", "")), rel["id"])
        if outer.is_empty:
            raise ValueError(f"No outer ring in OSM relation {rel['id']}")
        inner = rings((w for w in members if w["role"] == "inner"), rel["id"])
        shapes.append(outer.difference(inner))
        used.update(w["ref"] for w in members if w["role"] != "inner")
    for way in elements:
        if way["type"] != "way" or way["id"] in used:
            continue
        points = way["geometry"]
        if len(points) < 4 or points[0] != points[-1] or way["tags"].get("area") == "no":
            continue
        polygon = geo.Polygon([xy(p) for p in points])
        if not polygon.is_valid:
            polygon = geo.make_valid(polygon)
        if polygon.intersects(extent):
            shapes.extend(parts(polygon, geo.Polygon))
    return geo.union_all(shapes).intersection(extent)


def encode_line(coords):
    return "M" + " ".join(f"{round(x)},{round(y)}" for x, y in coords)


def display_areas(shapes, tolerance, minimum):
    """Simplify only for drawing. Merge any overlaps created by rounding.

    Snapping individual vertices while writing paths can collapse narrow
    holes or make rings cross. GEOS keeps polygon topology on the metre grid.
    Restore floating precision afterwards for comparisons to exact hexes.
    """
    visible = [item for item in shapes if item.area >= minimum]
    pieces = geo.set_precision(geo.simplify(visible, tolerance, preserve_topology=True), 1)
    return geo.set_precision(geo.union_all(pieces), 0)


def encode_areas(shapes):
    paths = []
    for piece in shapes:
        for ring in [piece.exterior, *piece.interiors]:
            paths.append(encode_line(list(ring.coords)[:-1]) + "Z")
    return "".join(paths)


def encode_lines(ways, extent, tolerance):
    paths = []
    for way in ways:
        line = geo.LineString([xy(p) for p in way["geometry"]])
        for seg in parts(line.intersection(extent), geo.LineString):
            if seg.length > 10:
                paths.append(encode_line(seg.simplify(tolerance).coords))
    return "".join(paths)


class Area:
    def __init__(self, geometry):
        self.items = list(parts(geometry, geo.Polygon))
        self.tree = geo.STRtree(self.items)

    def measure(self, tile):
        return sum(tile.intersection(self.items[i]).area for i in self.tree.query(tile))


def check():
    # Exactly 60% water despite a duplicate, an overlap and an enclosed island.
    # Exercise the actual OSM way + multipolygon path, including an independently
    # tagged outer member that would otherwise fill the hole back in.
    def way(ref, shape, role="outer"):
        coords = [dict(lon=LON+(x-1.5*PITCH)/METRES_EAST,lat=LAT+(STUDIO_Y-y)/METRES_NORTH)
                  for x,y in shape.exterior.coords]
        return dict(type="way", id=ref, ref=ref, geometry=coords, role=role, tags={"natural":"water"})

    tile = footprint(0, 0, PITCH)
    half = geo.box(-2000,-2000,0,2000)
    strip = way(3,geo.box(-100,-500,1000,500))
    island = geo.box(125,-250,125+(1e6-tile.area*.1)/500,250)
    relation = dict(type="relation",id=5,members=[strip,way(4,island,"inner")])
    wet = polygons([way(1,half),way(2,half),strip,relation],tile)
    coverage = Area(wet)
    assert len(wet.interiors) == 1 and coverage.measure(island) < .001
    assert abs(coverage.measure(tile) - .6*tile.area) < .001
    child = list(children(0, 0, tile))
    assert len([r for _,r,_ in child if r == 0]) == 6
    assert abs(sum(c.area for _,_,c in child)-tile.area)<.01
    assert abs(sum(coverage.measure(c) for _,_,c in child)-.6*tile.area)<.01


def mobility(terrain):
    """Use the same clipped footprints for field availability and walking.
    Rust needs a few bits, not a second copy of the cartographic database.
    """
    lines = ["// Generated by scripts/compile-touraine.py from OpenStreetMap contributors (ODbL 1.0).",
             "// See docs/living-touraine.md for sources and reproduction instructions.",
             "pub(super) const SECTIONS: [(i8, i8); 46] = ["]
    layout = [s[:2] for s in terrain["0,3"]["sections"]]
    for col, row in layout:
        # Convert the offset grid to axial coordinates centred at the trailhead.
        lines.append(f"    ({col - (row+1)//2 + 1}, {row}),")
    lines += ["];", "pub(super) const WATERSIDE: &[((i8, i8), u64)] = &["]
    for key, survey in terrain.items():
        assert [s[:2] for s in survey["sections"]] == layout
        mask = sum(1 << i for i, s in enumerate(survey["sections"]) if s[3]*2 >= s[2])
        if mask or survey["area"][0] >= PITCH**2 * sqrt(3)/2 * .03:
            q, r = key.split(",")
            lines.append(f"    (({q}, {r}), {mask}),")
    lines += ["];", ""]
    file = Path(__file__).resolve().parents[1] / "crates/add-core/src/simulation/campaign/shore.rs"
    file.write_text("\n".join(lines))


def build(root):
    check()
    domain = list(cells())
    assert len(domain) == 127
    extent = geo.union_all([p for _,_,_,p in domain], grid_size=.001).buffer(2)
    sources = {}
    def load(layer):
        data = json.loads((root / "osm" / (layer+".json")).read_text())
        if data.get("remark") or not data["elements"]:
            raise ValueError(f"Incomplete Overpass response for {layer}")
        if len({(e["type"], e["id"]) for e in data["elements"]}) != len(data["elements"]):
            raise ValueError(f"Duplicate OSM object in {layer}")
        sources[layer] = {"timestamp":data["osm3s"]["timestamp_osm_base"],"count":len(data["elements"])}
        return data["elements"]

    places = json.loads((root/"places/places.json").read_text())
    checks = json.loads((root/"places/checks.json").read_text())
    assert xy(places[0]) == (1.5*PITCH, STUDIO_Y)
    if len(places) != len(checks) or {p["qid"] for p in places} != set(checks):
        raise ValueError("Commune and Wikidata identifiers disagree")
    for p in places:
        p["x"],p["y"] = map(round,xy(p))
        p.update(checks[p["qid"]])

    paths = {}
    measures = []
    occupied = geo.Polygon()
    previous_relations = set()
    for layer,tolerance,minimum in [("water",2,75),("woods",16,2500),("residential",15,2400),("vineyards",15,2000),("farms",14,2400)]:
        elements = load(layer)
        area = polygons(elements,extent,previous_relations).difference(occupied)
        previous_relations.update(e["id"] for e in elements if e["type"] == "relation")
        assert area.is_valid, (layer, geo.is_valid_reason(area))
        occupied = geo.union_all([occupied,area])
        coverage = Area(area)
        measures.append(coverage)
        drawing = display_areas(coverage.items,tolerance,minimum)
        assert drawing.is_valid, (layer, geo.is_valid_reason(drawing))
        paths[layer] = encode_areas(parts(drawing, geo.Polygon))
        if layer == "water":
            drawn_water = Area(drawing)
        print(layer, len(coverage.items), round(area.area/1e6,2), "km²", flush=True)

    waterways = load("waterways")
    for major,layer in [(True,"rivers"),(False,"streams")]:
        paths[layer] = encode_lines((w for w in waterways if (w["tags"]["waterway"]!="stream")==major),extent,16)
    paths["roads"] = encode_lines(load("roads"),extent,20)
    paths["lanes"] = encode_lines(load("lanes"),extent,13)
    landmarks = []
    for el in load("landmarks"):
        x,y = map(round,xy(el.get("center",el)))
        if not extent.covers(geo.Point(x,y)):
            continue
        t = el["tags"]
        kind = next((t[k] for k in ("place","historic","man_made","natural","tourism","amenity","bridge") if k in t),"other")
        landmarks.append([x,y,t["name"],kind,el["type"]+"/"+str(el["id"])])
    print("landmarks", len(landmarks), Counter(p[3] for p in landmarks).most_common(10))

    water_errors = {"parent": [], "local": []}
    def measure(tile, scale):
        profile = [layer.measure(tile) for layer in measures]
        assert min(profile) >= 0 and sum(profile) <= tile.area + .001
        # Compare every rendered water ring, including islands, with the
        # reported integer m² for this exact clipped footprint.
        delta = abs(drawn_water.measure(tile) - round(profile[0]))
        water_errors[scale].append(100 * delta / tile.area)
        return profile

    terrain = {}
    worst = [0] * (1 + len(measures))
    for key,x,y,shape in domain:
        profile = measure(shape, "parent")
        landmarks_here = [i for i,(u,v,*_) in enumerate(landmarks) if shape.covers(geo.Point(u,v))]
        nearest = min(range(len(places)),key=lambda i:hypot(places[i]["x"]-x,places[i]["y"]-y))
        sections = []
        exact = []
        for col,row,piece in children(x,y,shape):
            actual = [piece.area, *measure(piece, "local")]
            exact.append(actual)
            sections.append([col,row,*map(round,actual)])
        for k,total in enumerate([shape.area,*profile]):
            assert abs(sum(c[k] for c in exact)-total) < .01, (key,k)
            delta = abs(sum(c[k+2] for c in sections)-round(total))
            worst[k] = max(worst[k],delta)
            assert delta < 25,(key,k,delta)
        terrain[key] = dict(area=list(map(round,profile)),nearest=nearest,marks=landmarks_here,sections=sections)
    print("Maximum rounded subdivision discrepancies in m² (hex, water, woods, residential, vines, farms)", worst)
    for scale, errors in water_errors.items():
        print(len(errors), scale, "water error in percentage points, mean / max",
              round(sum(errors)/len(errors),4), round(max(errors),4))
        assert max(errors) < 1, (scale, max(errors))
    mobility(terrain)
    print("Most water",sorted(((round(t["area"][0]/77942,2),k) for k,t in terrain.items()),reverse=True)[:12])
    data = dict(license="© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright · Wikidata CC0",
                sources=sources,placeSource=json.loads((root/"places/metadata.json").read_text()),
                origin=[LAT,LON],pitch=PITCH,local=LOCAL,places=places,paths=paths,landmarks=landmarks,terrain=terrain)
    content = json.dumps(data,ensure_ascii=False,separators=(",",":")).encode()
    OUT.write_bytes(gzip.compress(content,compresslevel=9,mtime=0))
    print(len(content), "bytes before gzip,", OUT.stat().st_size,"after")


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root",type=Path)
    build(parser.parse_args().root)
