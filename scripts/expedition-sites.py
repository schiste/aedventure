#!/usr/bin/env python3
"""Build 500 m sections for twelve Loire Valley landmarks.

python3 scripts/expedition-sites.py CACHE
python3 scripts/expedition-sites.py --check

Uses the home disk's clipped 46-section geometry and the atlas compiler's
metre coordinates. No network or tile-server dependency.
"""

import argparse
from collections import Counter, defaultdict
import gzip
import heapq
import json
from math import dist, floor
from pathlib import Path
import runpy

import shapely as geo

HERE = Path(__file__).resolve().parent
ATLAS = runpy.run_path(str(HERE / "expedition-compile.py"))
HOME = runpy.run_path(str(HERE / "compile-touraine.py"))
ROOT = HERE.parent
CONTENT = ROOT / "packages/add-content/src/content"
SITES = ROOT / "apps/add-rpg/public/expedition/sites.geo.gz"
MASKS = CONTENT / "expedition-wet.json"
TARGETS = [24388, 24389, 24390, 24391, 24152, 24153, 24158, 25120, 25106, 25824, 26779, 25811]
KINDS = (
    "zoo",
    "station",
    "castle",
    "abbey",
    "monastery",
    "fort",
    "ruins",
    "bridge",
    "watermill",
    "windmill",
    "cave_entrance",
    "spring",
    "museum",
    "library",
    "marketplace",
    "theatre",
    "cinema",
    "music_venue",
    "townhall",
    "church",
    "place_of_worship",
    "industrial",
    "archaeological_site",
    "fortification",
    "city_gate",
    "lighthouse",
    "tower",
    "water_tower",
    "mill",
    "aqueduct",
    "citywalls",
    "fountain",
    "arts_centre",
    "attraction",
    "gallery",
    "lavoir",
    "wash_house",
    "public_bath",
    "viewpoint",
)
RANK = {kind: i for i, kind in enumerate(KINDS)}


def read(cache, name):
    data = ATLAS["read"](cache / f"site-{name}.json")
    if data.get("remark") or not data.get("elements"):
        raise ValueError(f"Incomplete Overpass response for {name}")
    print(f"{name} OSM snapshot {data['osm3s']['timestamp_osm_base']}")
    return data["elements"]


def layout(i):
    x, y = ATLAS["centre"](i)
    parent = HOME["footprint"](x, y, 3000)
    children = list(HOME["children"](x, y, parent))
    assert len(children) == 46
    assert abs(sum(part.area for _, _, part in children) - parent.area) < 1
    return parent, children


def section(children, point):
    # A boundary belongs to the first section in the shared survey order.
    return next(j for j, (_, _, poly) in enumerate(children) if poly.distance(point) < 0.001)


def reachable(children, wet):
    # Mirror campaign/roam.rs. Start on dry ground immediately west of centre
    # when possible, and keep only connected dry sites in the worker projection.
    axial = [(col - floor((row + 1) / 2) + 1, row) for col, row, _ in children]
    available = {j for j, t in enumerate(wet) if t < 50}

    def start_score(j):
        q, r = axial[j]
        return ((q * 2 + r - 1) ** 2 + 3 * r * r, j)

    queue = [min(available, key=start_score)]
    seen = set(queue)
    for j in queue:
        q, r = axial[j]
        for k in sorted(available - seen):
            a, b = axial[k]
            if max(abs(q - a), abs(r - b), abs(q + r - a - b)) == 1:
                queue.append(k)
                seen.add(k)
    return seen


def records(cache, extent, targets, prefix):
    buildings = []
    grounds = []
    labels = defaultdict(list)
    for obj in read(cache, prefix + "places"):
        tags = obj["tags"]
        if tags.get("access") in ("no", "private", "customers", "permit", "residents"):
            continue
        if tags.get("building") in (
            "house",
            "residential",
            "apartments",
            "detached",
            "hut",
            "cabin",
            "bungalow",
            "semidetached_house",
            "terrace",
            "farm",
            "villa",
        ):
            continue
        name = " ".join(tags["name"].split())
        if prefix and (
            name.casefold().startswith(("tombe de ", "maison de retraite "))
            or name.casefold() in {"enclos", "volière"}
        ):
            continue
        types = {
            tags.get(key)
            for key in ("historic", "amenity", "railway", "tourism", "natural", "man_made")
        }
        kind = next((kind for kind in KINDS if kind in types), None)
        if not name or len(name) > 122 or not kind:
            continue
        qid = tags.get("wikidata", "")
        if not ATLAS["QID"].fullmatch(qid):
            qid = ""
        if obj["type"] == "node":
            point = geo.Point(*HOME["xy"](obj))
        elif obj["type"] == "way" and obj["geometry"][0] != obj["geometry"][-1]:
            line = geo.LineString(list(map(HOME["xy"], obj["geometry"])))
            point = geo.line_interpolate_point(line, 0.5, normalized=True)
        else:
            if obj["type"] == "relation" and tags.get("type") != "multipolygon":
                continue
            area = HOME["polygons"]([obj], extent)
            if area.is_empty:
                continue
            if tags.get("building") not in ("no", None):
                buildings.append(area)
            if kind == "zoo" and qid in {"Q3364778", "Q3576007"}:
                grounds.append(area)
            point = geo.point_on_surface(area)
        x, y = round(point.x), round(point.y)
        i = ATLAS["cell"](x, y)
        if i in targets:
            labels[i].append((name, kind, x, y, qid))
    return geo.union_all(buildings), labels, geo.union_all(grounds)


def roads(cache, extent, prefix):
    lines = []
    for obj in read(cache, prefix + "roads"):
        if obj.get("tags", {}).get("access") in (
            "no",
            "private",
            "customers",
            "permit",
            "residents",
        ):
            continue
        lines.append(list(map(HOME["xy"], obj["geometry"])))
    return geo.simplify(geo.line_merge(geo.MultiLineString(lines)), 3.0).intersection(extent)


def vertices(path):
    return [round(c) for xy in path.coords for c in xy]


def outlines(shape):
    result = []
    for part in HOME["parts"](shape, geo.Polygon):
        for ring in [part.exterior, *part.interiors]:
            coords = vertices(ring)
            if len(set(zip(coords[::2], coords[1::2]))) >= 3:
                result.append(coords)
    return sorted(result)


def overlays(cache, extent, prefix):
    features = read(cache, prefix + "cover")
    cover = {}
    for field, categories in (
        ("woods", {"forest", "wood"}),
        ("fields", {"farmland", "meadow"}),
        ("vines", {"vineyard", "orchard"}),
        ("built", {"residential", "industrial"}),
    ):
        layers = [
            f
            for f in features
            if categories.intersection(f["tags"].get(key) for key in ("landuse", "natural"))
        ]
        area = HOME["polygons"](layers, extent)
        cover[field] = HOME["display_areas"](list(HOME["parts"](area, geo.Polygon)), 6, 480)
    return cover


def anchors(children, wet, water, streets):
    """Keep the rendered feet clear of the Loire, in the quoted section.

    On a split bank the centroid itself can be in the water. Prefer a road
    near the centre, otherwise use the nearest point with dry margins.
    """
    result = []
    for j, (_, _, shape) in enumerate(children):
        if wet[j] >= 50:
            result.append([])
            continue
        land = shape.difference(water)
        circle = geo.maximum_inscribed_circle(land, tolerance=2)
        safe = land.buffer(-min(100, circle.length * 0.9))
        centre = shape.centroid
        road = safe.intersection(streets)
        target = road if not road.is_empty and road.distance(centre) < 110 else safe
        point = geo.shortest_line(centre, target).coords[-1]
        x, y = map(round, point)
        assert land.contains(geo.Point(x, y))
        result.append([x, y])
    return result


def bends(children, points, segments):
    """Draw the worker's existing step along a street when a short, connected
    stretch of the surveyed road network stays in that exact pair of sections.
    Do not infer intersections from crossings or grant an extra move.
    """
    edges = defaultdict(list)
    for line in segments:
        nodes = list(zip(line[::2], line[1::2]))
        for a, b in zip(nodes, nodes[1:]):
            length = dist(a, b)
            if length:
                edges[a].append((b, length))
                edges[b].append((a, length))
    nearby = [
        sorted((dist(p, n), n) for n in edges if dist(p, n) < 120)[:4] if p else [] for p in points
    ]
    for i, starts in enumerate(nearby):
        if not starts:
            continue
        for j in range(i + 1, len(points)):
            if not nearby[j] or children[i][2].distance(children[j][2]) > 1:
                continue
            ends = {n: d for d, n in nearby[j]}
            best = 1.55 * dist(points[i], points[j])
            queue = [(d, (n,)) for d, n in starts]
            visited = set()
            turns = None
            while queue:
                length, route = heapq.heappop(queue)
                if length >= best:
                    break
                n = route[-1]
                if n in visited:
                    continue
                visited.add(n)
                if n in ends and length + ends[n] < best:
                    best = length + ends[n]
                    turns = route
                for b, step in edges[n]:
                    if b not in visited and length + step < best:
                        heapq.heappush(queue, (length + step, route + (b,)))
            if not turns:
                continue
            trace = geo.LineString([points[i], *turns, points[j]]).simplify(14)
            corridor = children[i][2].buffer(1).union(children[j][2].buffer(1))
            if len(trace.coords) > 2 and trace.is_simple and corridor.covers(trace):
                yield [i, j, *vertices(trace)[2:-2]]


def survey(cache, targets=TARGETS, prefix="", ocean=None, culture=None, flats=None):
    cells = {i: layout(i) for i in targets}
    extent = geo.union_all([p for p, _ in cells.values()])
    bodies = read(cache, prefix + "water")
    coastlines = [o for o in bodies if o["tags"].get("natural") == "coastline"]
    water = HOME["polygons"]([o for o in bodies if o["tags"].get("natural") != "coastline"], extent)
    if coastlines:
        lines = [geo.LineString(list(map(HOME["xy"], obj["geometry"]))) for obj in coastlines]
        marine = geo.union_all([ocean(p, lines) for p, _ in cells.values()])
        if flats is not None:
            marine = marine.difference(flats)
        water = geo.union_all([water, marine])
    streets = roads(cache, extent, prefix)
    footprints, markers, grounds = records(cache, extent, targets, prefix)
    cover = overlays(cache, extent, prefix)
    if not grounds.is_empty:
        cover["grounds"] = HOME["display_areas"](list(HOME["parts"](grounds, geo.Polygon)), 1, 10)
    if flats is not None:
        cover["shoals"] = HOME["display_areas"](list(HOME["parts"](flats, geo.Polygon)), 2, 12)
    # Simplify paint alone. Measure the exact area even for small ponds,
    # preserve islands, then quantize to 1 m for the two drawing layers.
    visible = HOME["display_areas"](list(HOME["parts"](water, geo.Polygon)), 2.0, 12)
    buildings = HOME["display_areas"](list(HOME["parts"](footprints, geo.Polygon)), 1, 10)
    pages = {}

    def priority(t):
        name, kind, x, y, qid = t
        canon = prefix and qid in {"Q800627", "Q3364778", "Q3576007", "Q651388", "Q20883"}
        monument = (
            prefix and qid and name.startswith(("Château de ", "Cathédrale ", "Musée du Louvre"))
        )
        return (not canon, not monument, RANK[kind], not qid, name, x, y)

    maximum_error = 0.0
    on_water = 0
    for i, (parent, children) in cells.items():
        marks = []
        seen = set()
        for name, kind, x, y, qid in sorted(markers[i], key=priority):
            j = section(children, geo.Point(x, y))
            key = (j, ATLAS["folded"](name))
            if key not in seen:
                marks.append([j, x, y, name, kind, qid])
                seen.add(key)
        wet = []
        for _, _, poly in children:
            pct = 100 * poly.intersection(water).area / poly.area
            painted = 100 * poly.intersection(visible).area / poly.area
            maximum_error = max(maximum_error, abs(painted - pct))
            if pct < 50 and water.covers(poly.centroid):
                on_water += 1
            # 49.8% remains dry. Preserve the authoritative 50% boundary.
            wet.append(min(49, round(pct)) if pct < 50 else round(pct))
        segments = [
            vertices(line)
            for line in HOME["parts"](parent.intersection(streets), geo.LineString)
            if line.length >= 2
        ]
        positions = anchors(children, wet, parent.intersection(water), parent.intersection(streets))
        pages[str(i)] = dict(
            places=marks,
            roads=sorted(segments),
            water=outlines(parent.intersection(visible)),
            buildings=outlines(parent.intersection(buildings)),
            anchors=positions,
            bends=list(bends(children, positions, sorted(segments))),
            **{name: outlines(parent.intersection(layer)) for name, layer in cover.items()},
            wet=wet,
        )
        if culture:
            pages[str(i)]["culture"] = culture(i, marks, children)
    print(f"Maximum simplified water difference {maximum_error:.3f} percentage points")
    print(f"Shifted {on_water} walkable centres out of the water")
    return pages


def verify(pages, targets=TARGETS):
    assert set(pages) == set(map(str, targets))
    authored = {i for i, *_ in ATLAS["read"](CONTENT / "horizon-sites.json")}
    masks = []
    counts = Counter()
    seen = set()
    for i in sorted(targets):
        assert i in authored or i == 25846
        q, r = ATLAS["position"](i)
        assert max(abs(q), abs(r), abs(q + r)) > 6
        parent, children = layout(i)
        page = pages[str(i)]
        wet = page["wet"]
        assert len(wet) == 46 and all(isinstance(v, int) and 0 <= v <= 100 for v in wet)
        dry = reachable(children, wet)
        present = set()
        points = page["anchors"]
        assert len(points) == len(wet)
        for j, p in enumerate(points):
            assert bool(p) == (wet[j] < 50)
            if p:
                assert section(children, geo.Point(*p)) == j
        for a, b, *turns in page["bends"]:
            assert a < b and points[a] and points[b] and len(turns) % 2 == 0
            trace = geo.LineString([points[a], *zip(turns[::2], turns[1::2]), points[b]])
            assert children[a][2].buffer(1).union(children[b][2].buffer(1)).covers(trace)
        counts["bends"] += len(page["bends"])
        for j, x, y, name, kind, qid in page["places"]:
            assert ATLAS["cell"](x, y) == i and section(children, geo.Point(x, y)) == j
            assert name and kind in KINDS and (not qid or ATLAS["QID"].fullmatch(qid))
            present.add(j)
            seen.add(name)
        for field in (
            "water",
            "buildings",
            "roads",
            "fields",
            "woods",
            "vines",
            "built",
            "grounds",
            "shoals",
        ):
            if field in ("grounds", "shoals") and field not in page:
                continue
            for line in page[field]:
                assert len(line) % 2 == 0 and len(line) >= 4
                if field != "roads":
                    assert len(line) >= 8 and line[:2] == line[-2:]
                assert parent.buffer(1).covers(geo.LineString(list(zip(line[::2], line[1::2]))))
            counts[field] += len(page[field])
        viable = sorted(dry & present)
        print(i, "POIs", len(page["places"]), "viable", viable, "water", sum(v >= 50 for v in wet))
        if not viable:
            raise ValueError(f"No connected dry place in survey {i}")
        masks.append([i, wet, viable])
        counts["places"] += len(page["places"])
        counts["viable"] += len(viable)
        counts["blocked"] += sum(v >= 50 for v in wet)
    if 24390 in targets:
        assert "Cathédrale Saint-Gatien" in seen
    print(dict(counts))
    return masks


def write_masks(masks):
    # The two compilers update disjoint sets of rows in the same Rust input.
    combined = {row[0]: row for row in ATLAS["read"](MASKS)} if MASKS.is_file() else {}
    combined.update({row[0]: row for row in masks})
    MASKS.write_text(
        "[\n  "
        + ",\n  ".join(ATLAS["compact"](v).decode() for v in sorted(combined.values()))
        + "\n]\n",
        encoding="utf-8",
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, nargs="?")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.check:
        data = SITES.read_bytes()
        masks = verify(json.loads(gzip.decompress(data)))
        if masks != [v for v in ATLAS["read"](MASKS) if v[0] in TARGETS]:
            raise ValueError("The local map and playable section indices differ")
    elif args.cache:
        pages = survey(args.cache)
        data = ATLAS["compress"](pages)
        masks = verify(pages)
        if len(data) >= 250_000:
            raise ValueError("Check local geometry before updating the mobile survey")
        SITES.parent.mkdir(parents=True, exist_ok=True)
        SITES.write_bytes(data)
        write_masks(masks)
    else:
        parser.error("Supply a source cache from scripts/expedition-fetch.py or --check")
    print("Local survey", len(data), "bytes compressed")
    assert len(data) < 250_000


if __name__ == "__main__":
    main()
